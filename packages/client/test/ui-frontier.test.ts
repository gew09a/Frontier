import { describe, expect, it } from 'vitest';
import { INVENTORY_SIZE,
  initialNodeStates, NODE_IDS, NODES, nodeQuests, RUIN_RECLAIM_XP, TIER_XP, tierCap, xpRate,
  type NodeId, type NodeState, type QuestOffer, type WireNode, type WireQuest, raiseStronghold } from '@frontier/shared';
import { isDrag, refusal } from '../src/ui/logic/bank.ts';
import { bearing, headingOf, metres, pipOf, pointOf } from '../src/ui/logic/compass.ts';
import { firstOffer, goalOf, markOf, objective, progressText, promptText, questNews, rewards, statusNow, waitText } from '../src/ui/logic/quests.ts';
import { capReason, condition, emblemOf, growthOf, holdsDown, isHeld, lineUp, newsOf, pressureOf, pushers, readWar, ripeOf, standing, threatText } from '../src/ui/logic/world.ts';
import { along, ashLine, besideSpots, borders, chain, MAP_H, MAP_W, nodePoint, pushArrow, roadBetween, toMap } from '../src/ui/map/geometry.ts';
import { mapOverlay } from '../src/ui/map/overlay.ts';

/** The map as the server would send it, with some nodes changed. */
function war(changes: Partial<Record<NodeId, Partial<NodeState>>> = {}): Map<NodeId, WireNode> {
  const s = initialNodeStates();
  for (const [id, c] of Object.entries(changes)) Object.assign(s[id as NodeId], c);
  return new Map(NODE_IDS.map((id): [NodeId, WireNode] => {
    const n = s[id], cap = tierCap(s, id);
    return [id, { id, owner: n.owner, tier: n.tier, xp: n.xp, need: n.ruined ? RUIN_RECLAIM_XP : n.tier >= 4 ? 0 : TIER_XP[n.tier]!, stronghold: n.stronghold, growth: n.strongholdGrowth, pressure: n.pressure, ruined: n.ruined, cap: cap.cap, capBy: cap.by, rate: xpRate(s, id), damage: 0 }];
  }));
}
const MID = { dawnhold: { tier: 3, xp: 5400 }, millbrook: { tier: 2, xp: 3200 }, amberfield: { tier: 1, xp: 960 }, stonewake: { tier: 1, xp: 300, pressure: 86 }, broken_spire: { stronghold: 2, strongholdGrowth: 72 } } as const;

describe('reading the war', () => {
  const nodes = war(MID), at = (id: NodeId) => nodes.get(id)!;
  it('says plainly who holds a node down, and why', () => {
    expect(isHeld(at('millbrook'))).toBe(true);
    expect(condition(nodes, at('millbrook'))).toBe('Held at Town by Dawnhold');
    expect(capReason(nodes, at('millbrook'))).toBe('Dawnhold is a City, and Cities must stand two roads apart.');
    expect(holdsDown(nodes, 'dawnhold')).toEqual(['millbrook']);
  });
  it('mentions slow growth only when nothing worse is going on', () => {
    expect(condition(nodes, at('amberfield'))).toMatch(/^Grows at 50% speed beside Dawnhold$/);
    expect(condition(nodes, at('dawnhold'))).toBe('');
    expect(condition(nodes, at('cinder_throne'))).toMatch(/never falls/);
  });
  it('sorts what needs somebody', () => {
    const w = readWar(nodes);
    expect([w.ours, w.open, w.theirs]).toEqual([5, 2, 2]);
    expect(w).toMatchObject({ threatened: ['stonewake'], held: ['millbrook'], rising: ['broken_spire'], growing: ['amberfield', 'dawnhold'] });
    expect(pressureOf(at('stonewake'))).toBe('dire');
    expect(w.young).toEqual(['highmoor']);
    expect(readWar(war({ amberfield: { xp: 40 } })).young).toEqual(['amberfield', 'dawnhold', 'millbrook', 'stonewake', 'highmoor']);
    expect(pushers(nodes, 'stonewake')).toEqual(['broken_spire']);
  });
  it('keeps my mark off the pictures, and otherwise exactly where I am', () => {
    const spots = [{ x: 100, y: 100, r: 30 }, { x: 300, y: 100, r: 0 }];
    expect(besideSpots({ x: 200, y: 100 }, spots)).toEqual({ x: 200, y: 100 });
    expect(besideSpots({ x: 110, y: 100 }, spots)).toEqual({ x: 139, y: 100 });
    const mid = besideSpots({ x: 100, y: 100 }, spots);
    expect(Math.hypot(mid.x - 100, mid.y - 100)).toBeCloseTo(39, 0);
    expect(besideSpots({ x: 300, y: 100 }, spots)).toEqual({ x: 300, y: 100 });
  });
  it('keeps the note on the plate to one line', () => {
    const w = war({ broken_spire: { owner: 'neutral', stronghold: 0, strongholdGrowth: 0 }, stonewake: { tier: 1 }, highmoor: { tier: 2 } });
    expect(condition(w, w.get('broken_spire')!)).toMatch(/^Grows at \d+% speed beside Stonewake and Highmoor$/);
    expect(condition(w, w.get('broken_spire')!, true)).toMatch(/^Slowed to \d+% by bigger neighbours$/);
    for (const all of [w, nodes, war({ millbrook: { ruined: true } })]) for (const n of all.values()) expect(condition(all, n, true).length).toBeLessThan(41);
  });
  it('says when the enemy is ready, exactly where the rules would let it build', () => {
    for (const change of [{ broken_spire: { stronghold: 1, strongholdGrowth: 100 } }, { broken_spire: { stronghold: 3, strongholdGrowth: 100 } }, { ashen_ford: { pressure: 100 } }, { stonewake: { pressure: 100 } }, { ashen_ford: { pressure: 100, owner: 'player', tier: 1 } }, { grimwatch: { pressure: 99 } }] as const) {
      const w = war(change), s = initialNodeStates();
      for (const [id, c] of Object.entries(change)) Object.assign(s[id as NodeId], c);
      for (const id of NODE_IDS) {
        const full = s[id].owner === 'ai' ? s[id].strongholdGrowth >= 100 : s[id].pressure >= 100;
        expect(ripeOf(w, w.get(id)!) !== null, `${id} ${JSON.stringify(change)}`).toBe(full && raiseStronghold(structuredClone(s), id));
      }
    }
    const w = war({ broken_spire: { stronghold: 1, strongholdGrowth: 100 }, ashen_ford: { pressure: 100 } });
    expect(condition(w, w.get('broken_spire')!)).toBe('Ready to become a Keep. It waits for orders');
    expect(threatText(w, w.get('ashen_ford')!)).toMatch(/ready to build here/);
  });
  it('gives every state of a node its own picture', () => {
    const kinds = [war({ dawnhold: { tier: 0 } }), ...[1, 2, 3, 4].map((tier) => war({ dawnhold: { tier: tier as 1 } })), war({ dawnhold: { ruined: true } })].map((w) => emblemOf(w.get('dawnhold')!));
    const holds = [1, 2, 3].map((stronghold) => emblemOf(war({ broken_spire: { stronghold: stronghold as 1 } }).get('broken_spire')!));
    expect(new Set([...kinds, ...holds, emblemOf(war().get('ashen_ford')!)]).size).toBe(10);
  });
  it('fills the bar toward the right next step', () => {
    expect(growthOf(at('amberfield'))).toEqual({ tone: 'growing', fill: 0.8, next: 'Town' });
    expect(growthOf(at('broken_spire'))).toEqual({ tone: 'theirs', fill: 0.72, next: 'Citadel' });
    expect(growthOf(war({ highmoor: { ruined: true, xp: 150 } }).get('highmoor')!)).toMatchObject({ tone: 'ruin', fill: 0.5 });
    expect(growthOf(war({ dawnhold: { tier: 4 } }).get('dawnhold')!)).toEqual({ tone: 'full', fill: 1, next: '' });
    expect(standing(at('cinder_throne'))).toBe('Citadel');
  });
});

describe('news', () => {
  it('lines news up: here first, one per place, and never a long tail', () => {
    const line = (...of: [NodeId | null, string][]) => { const q: { node: NodeId | null; text: string }[] = []; for (const [node, text] of of) lineUp(q, { node, text }, 'broken_spire', 3); return q.map((m) => m.text); };
    expect(line(['millbrook', 'mill'], ['amberfield', 'amber'], ['broken_spire', 'spire'])).toEqual(['spire', 'mill', 'amber']);
    expect(line(['millbrook', 'city'], ['amberfield', 'amber'], ['millbrook', 'gone'])).toEqual(['amber', 'gone']);
    expect(line(['millbrook', 'mill'], ['broken_spire', 'spire'], [null, 'quest'])).toEqual(['spire', 'quest', 'mill']);
    expect(line(['millbrook', 'mill'], ['broken_spire', 'spire'], [null, 'q1'], [null, 'q2'])).toEqual(['spire', 'q1', 'q2']);
    expect(line([null, 'q1'], [null, 'q2'], [null, 'q3'], [null, 'q4'])).toEqual(['q2', 'q3', 'q4']);
  });
  const news = (id: NodeId, a: Partial<NodeState>, b: Partial<NodeState>, rest = {}) => { const before = war({ ...rest, [id]: a }), now = war({ ...rest, [id]: b }); return newsOf(before.get(id)!, now.get(id)!, now); };
  it('announces towns growing and falling', () => {
    expect(news('millbrook', { tier: 1 }, { tier: 2 })).toMatchObject({ tone: 'good', title: 'Millbrook is now a Town' });
    expect(news('millbrook', { tier: 2 }, { tier: 1 })).toMatchObject({ tone: 'bad', title: 'Millbrook is only a Village now' });
    expect(news('millbrook', { tier: 1 }, { tier: 0, ruined: true })?.title).toBe('Millbrook lies in ruins');
  });
  it('does not promise a next step to a town that is held down', () => {
    expect(news('millbrook', { tier: 1 }, { tier: 2 }, { dawnhold: { tier: 3 } })?.text).toBe('Dawnhold keeps it from growing any further for now.');
  });
  it('announces strongholds rising, breaking and gone', () => {
    expect(news('broken_spire', { stronghold: 1 }, { stronghold: 2 })).toMatchObject({ tone: 'bad', title: 'Broken Spire is now a Keep' });
    expect(news('broken_spire', { stronghold: 2 }, { stronghold: 1 })).toMatchObject({ tone: 'good', title: 'The Keep at Broken Spire is broken', text: 'An Outpost still stands. Strike again to free the ground.' });
    expect(news('broken_spire', { stronghold: 1 }, { owner: 'neutral', stronghold: 0 })?.title).toBe('Broken Spire is free');
    expect(news('grimwatch', {}, { owner: 'ai', stronghold: 1 })?.title).toBe('Grimwatch has fallen');
  });
  it('stays quiet about numbers', () => {
    expect(news('millbrook', { tier: 1, xp: 10 }, { tier: 1, xp: 600, pressure: 40 })).toBeNull();
    expect(news('broken_spire', { strongholdGrowth: 10 }, { strongholdGrowth: 60 })).toBeNull();
  });
});

describe('compass', () => {
  it('knows north from the ground and from the camera', () => {
    expect([bearing(0, -1), bearing(1, 0), bearing(0, 1)].map((a) => Math.round((a * 180) / Math.PI))).toEqual([0, 90, 180]);
    // Column 2 of a camera matrix points backwards: looking north it is +z.
    const m = new Array<number>(16).fill(0);
    m[10] = 1;
    expect(headingOf(m)).toBeCloseTo(0);
    m[8] = -1; m[10] = 0;
    expect(headingOf(m)).toBeCloseTo(Math.PI / 2);
    expect([0, 0.8, Math.PI, -Math.PI / 2, -0.7].map(pointOf)).toEqual(['north', 'north-east', 'south', 'west', 'north-west']);
  });
  it('parks what is behind me on the side to turn to', () => {
    const p = { at: 0, off: 0 as const };
    expect(pipOf(0.3, 0.3, { ...p })).toEqual({ at: 0, off: 0 });
    expect(pipOf(Math.PI * 0.75, 0, { ...p })).toEqual({ at: 1, off: 1 });
    // Across the seam: heading just west of south, goal just east of it.
    expect(pipOf(Math.PI - 0.1, -Math.PI + 0.1, { ...p }).off).toBe(0);
    expect(pipOf(-2, 0, { ...p })).toEqual({ at: -1, off: -1 });
  });
  it('rounds distances more the farther they are', () => {
    expect([0.2, 7.4, 43, 387].map(metres)).toEqual(['1 m', '7 m', '45 m', '390 m']);
  });
});

describe('quests', () => {
  const def = (giver: NodeId, kind: string) => nodeQuests(giver, { ruined: false, owner: 'player' }).find((q) => q.kind === kind)!;
  const q = (kind: string, progress = 0, status: WireQuest['status'] = 'active'): WireQuest => ({ def: def('dawnhold', kind), progress, status, goal: null });
  it('follows the crate', () => {
    const s = q('supply');
    expect(objective(s, null)).toBe('Take a crate in Dawnhold');
    expect(objective(s, s.def.id)).toMatch(/^Bring the crate to the storehouse in /);
    expect(progressText(s)).toBe('');
  });
  it('counts, never past the goal', () => {
    expect(progressText(q('cull', 4))).toBe('4 of 6');
    expect(progressText(q('cull', 9))).toBe('6 of 6');
    expect(objective(q('cull', 6, 'ready'), null)).toBe('Return to Dawnhold');
    expect(rewards(def('dawnhold', 'cull')).join(' ')).toMatch(/experience .* growth for Dawnhold/);
  });
  it('sends me to the node when the server names no point', () => {
    expect(goalOf(q('cull'))).toEqual({ x: NODES.dawnhold.x, z: NODES.dawnhold.z, r: NODES.dawnhold.influence });
    expect(goalOf({ ...q('cull'), goal: { x: 1, z: 2, r: 3 } })).toEqual({ x: 1, z: 2, r: 3 });
  });
  it('opens the dialog on what can be done', () => {
    expect(firstOffer(['cooldown', 'available', 'ready'])).toBe(2);
    expect(firstOffer(['level', 'active', 'available'])).toBe(2);
    expect(firstOffer([])).toBe(0);
  });
  it('trusts my log over an older answer from the elder', () => {
    const o: QuestOffer = { def: def('dawnhold', 'cull'), status: 'available' };
    expect(statusNow(o, [], false)).toBe('available');
    expect(statusNow(o, [q('cull', 2)], true)).toBe('active');
    expect(statusNow({ ...o, status: 'ready' }, [], true)).toBe('cooldown');
    // The fresh answer after accepting can overtake the log.
    expect(statusNow({ ...o, status: 'active' }, [], false)).toBe('active');
    expect([30, 61, 4000].map(waitText)).toEqual(['in 30 sec', 'in 2 min', 'in 2 h']);
  });
  it('turns changes in the log into news', () => {
    const none = { log: [], carrying: null }, s = q('supply');
    const kinds = (a: Parameters<typeof questNews>[0], b: Parameters<typeof questNews>[1], gaveUp: string[] = []) => questNews(a, b, new Set(gaveUp)).map((n) => n.t);
    expect(kinds(none, { log: [q('cull')], carrying: null })).toEqual(['taken']);
    expect(kinds({ log: [q('cull', 1)], carrying: null }, { log: [q('cull', 2)], carrying: null })).toEqual(['progress']);
    expect(kinds({ log: [q('cull', 5)], carrying: null }, { log: [q('cull', 6, 'ready')], carrying: null })).toEqual(['ready']);
    expect(kinds({ log: [q('cull', 6, 'ready')], carrying: null }, none)).toEqual(['done']);
    // Delivered: the log never shows it as ready. Given up: no congratulations.
    expect(kinds({ log: [s], carrying: s.def.id }, none)).toEqual(['done']);
    expect(kinds({ log: [q('cull', 3)], carrying: null }, none, [def('dawnhold', 'cull').id])).toEqual([]);
    expect(kinds({ log: [s], carrying: s.def.id }, { log: [s], carrying: null })).toEqual(['dropped']);
    expect(kinds({ log: [s], carrying: s.def.id }, { log: [{ ...s, progress: 1, status: 'ready' }], carrying: null })).toEqual(['ready']);
  });
  it('sends me to any elder when the one who asked is gone', () => {
    expect(objective(q('cull', 6, 'ready'), null, new Map([['dawnhold' as const, { owner: 'ai' }]]))).toBe('Report to any elder');
  });
  it('marks people and things, and names what F does', () => {
    const e = (def: string, name: string, meta: object, lootable = false) => ({ kind: def === 'elder' ? 'npc' : 'object', def, name, lootable, meta: meta as Record<string, unknown> });
    const elder = (mark: string | null) => e('elder', 'Elder Maren', { use: 'talk', ms: 0, mark });
    expect([markOf(elder('!'), false, false), markOf(elder('?'), false, true), markOf(elder(null), false, true), markOf(elder(null), false, false)]).toEqual(['offer', 'ready', 'active', '']);
    const crate = e('supply_crate', 'Supply Crate', { use: 'take', ms: 2000, mark: null });
    expect([markOf(crate, false, false), markOf(crate, true, false), markOf(e('supply_crate', 'x', { use: null }), false, false)]).toEqual(['crate', '', '']);
    expect([elder(null), crate, e('waystone', 'Waystone to Dawnhold', { use: 'travel' }), e('brute', 'Slagback Brute', {}, true)].map(promptText))
      .toEqual(['Talk to Elder Maren', 'Lift the crate', 'Travel to Dawnhold', 'Loot Slagback Brute']);
  });
});

describe('map geometry', () => {
  it('puts the Heartland at the top and everything on the sheet', () => {
    expect(nodePoint('cinder_throne').y).toBeLessThan(nodePoint('dawnhold').y);
    for (const id of NODE_IDS) { const p = nodePoint(id); expect(p.x > 0 && p.x < MAP_W && p.y > 0 && p.y < MAP_H).toBe(true); }
    expect(toMap(NODES.grimwatch.x, 0).x).toBeGreaterThan(MAP_W / 2);
  });
  it('gives neighbours the same border, drawn from both sides', () => {
    for (const id of NODE_IDS) {
      for (const b of borders[id]) {
        if (!b.with) continue;
        const twin = borders[b.with].find((o) => o.with === id)!;
        expect(twin).toBeDefined();
        const a = b.points[0]!, z = twin.points[twin.points.length - 1]!;
        expect(Math.hypot(a.x - z.x, a.y - z.y)).toBeLessThan(0.01);
      }
    }
  });
  it('knows the road between neighbours in both directions', () => {
    const there = roadBetween('dawnhold', 'millbrook')!, back = roadBetween('millbrook', 'dawnhold')!;
    expect(there[0]).toEqual(back[back.length - 1]);
    expect(roadBetween('dawnhold', 'cinder_throne')).toBeNull();
    expect(along(there, 0)).toEqual(there[0]);
  });
  it('draws only finite numbers', () => {
    const road = roadBetween('broken_spire', 'stonewake')!;
    const all = [pushArrow(road, 0), pushArrow(road, 1), chain('dawnhold', 'millbrook', 30, 25).d, mapOverlay(war(MID)), mapOverlay(war()), JSON.stringify(ashLine(0.5))].join('');
    expect(all).not.toMatch(/NaN|Infinity|undefined/);
  });
  it('draws a front only where they meet us', () => {
    const everything = Object.fromEntries(NODE_IDS.map((id) => [id, { owner: 'player' as const, stronghold: 0 as const }]));
    expect(mapOverlay(war(everything))).not.toContain('#ff6a24');
    expect(mapOverlay(war())).toContain('#ff6a24');
  });
});

describe('the storehouse', () => {
  it('knows what has no room, before asking the server', () => {
    expect([refusal('deposit', 3, 47, 48), refusal('deposit', 3, 48, 48), refusal('withdraw', INVENTORY_SIZE - 1, 48, 48), refusal('withdraw', INVENTORY_SIZE, 1, 48)]).toEqual(['', 'Your storehouse is full', '', 'Your bag is full']);
  });
  it('tells a trembling click from a drag', () => expect([isDrag(3, 4), isDrag(0, -6), isDrag(5, 5)]).toEqual([false, false, true]));
});
