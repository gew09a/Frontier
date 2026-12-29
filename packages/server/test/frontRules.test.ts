import { describe, expect, it } from 'vitest';
import { WAR, idsOf, isOurs, isSeat, landOf, whyInside, whyNotPlant, type LandDef, type NodeId, type War } from '@frontier/shared/frontline';
import { HOUR, MIN, game, play, said, type Game } from './frontCrowd.ts';
import { FIELD, ROW } from './frontField.ts';
import { changeOf, warFrom } from '../src/world/frontline/war/save.ts';
import { advance, deed } from '@frontier/shared/frontline';

const clear = (g: Game, id: NodeId): void => { g.war.nodes[id].camps.forEach((c, camp) => { for (let i = 0; i < c.men; i++) g.do({ t: 'camp', node: id, camp }); }); };

describe('a node', () => {
  it('goes from theirs to ours: camps, captain, banner, three waves, wagons, tents', () => {
    const g = game(), n = (): War['nodes'][NodeId] => g.war.nodes['field.1'];
    g.pass(MIN);
    expect(whyNotPlant(FIELD, g.war, 'field.1')).toMatch(/camps/);
    clear(g, 'field.1');
    expect(n().weak).toBe(1); expect(n().captain).toBe('out'); expect(said(g, 'campFell')).toHaveLength(2);
    g.do({ t: 'captain', node: 'field.1' });
    expect(n().phase).toBe('contested'); expect(whyNotPlant(FIELD, g.war, 'field.1')).toBeNull();
    g.do({ t: 'plant', node: 'field.1' });
    const from = g.war.now, theirs = g.war.budget['field.3']! + g.war.budget['field.4']!;
    // Somebody is there and does his work: one of them in eight seconds.
    while (n().phase === 'contested' && g.war.now - from < 10 * MIN) { g.pass(1000, { online: 1, near: { 'field.1': 1 }, acted: { 'field.1': { foes: Math.min(3, Math.ceil(n().contest!.left)), friends: 1 } } }); if ((g.war.now - from) % 8000 === 0 && (n().contest?.left ?? 0) >= 1) g.do({ t: 'foe', node: 'field.1' }); }
    expect(n().phase).toBe('staging'); expect(said(g, 'wave')).toHaveLength(3); expect((g.war.now - from) / MIN).toBeGreaterThan(1); expect((g.war.now - from) / MIN).toBeLessThan(5);
    // Whoever came for the banner is missing elsewhere.
    expect(g.war.budget['field.2']! + g.war.budget['field.3']! + g.war.budget['field.4']!).toBeLessThan(theirs + WAR.troops.most[1]);
    expect(n().loading).toMatchObject({ from: 'field.0', convoy: null });
    const loaded = g.war.now; g.pass(MIN);
    // Twelve pieces of timber, and most of the waiting is over.
    g.do({ t: 'give', node: 'field.0', good: 'timber', n: 12 });
    g.pass(45_000);
    expect(said(g, 'rolling')).toHaveLength(1); expect(g.war.now - loaded).toBeLessThan(WAR.loading.ms[1] / 2.5);
    const c = g.war.convoys.find((o) => o.kind === 'pioneers')!; expect(c.length).toBeGreaterThan(350); expect(c.at).toBeGreaterThan(0);
    g.pass(9 * MIN);
    if (said(g, 'wagonLost').length === 0) { expect(n().phase).toBe('front'); expect(n().growth).toBe(1); expect(said(g, 'front')).toHaveLength(1); }
    g.pass(30 * MIN);
    expect(n().plots.shrine).toBe(1); expect(n().plots.board).toBe(1); expect(n().garrison).toBeGreaterThan(2);
  });

  it('sends its next men soon when nobody is left standing in any of its camps', () => {
    const g = game(), id = idsOf(FIELD).find((o) => FIELD.nodes.find((q) => q.id === o)!.ring === 2)!, n = (): War['nodes'][NodeId] => g.war.nodes[id], up = (): number => n().camps.reduce((m, c) => m + c.men, 0), here = { online: 1, near: { [id]: 1 } };
    g.pass(MIN); const first = n().camps[0]!.men; for (let i = 0; i < first; i++) g.do({ t: 'camp', node: id, camp: 0 });
    // One camp of several: that takes its time.
    g.pass(2 * MIN, here); expect(n().camps[0]!.men).toBe(0);
    clear(g, id); expect(whyInside(FIELD, g.war, id)).toBe('men');
    g.pass(WAR.troops.nextOnes - 5000, here); expect(up()).toBe(0);
    g.pass(10_000, here); expect(up()).toBeGreaterThan(1); expect(n().camps.filter((c) => c.men > 0)).toHaveLength(1);
  });
  it('is theirs again when nobody holds the banner, and they are the weaker for it', () => {
    const g = game(); g.pass(MIN); clear(g, 'field.2'); g.do({ t: 'captain', node: 'field.2' }); g.do({ t: 'plant', node: 'field.2' });
    g.pass(5 * MIN, { online: 1 });
    expect(g.war.nodes['field.2'].phase).toBe('enemy'); expect(said(g, 'bannerDown')).toHaveLength(1); expect(g.war.nodes['field.2'].weak).toBeGreaterThan(0.3); expect(g.war.nodes['field.2'].captain).toBe('hidden');
  });

  it('cannot be had where no wagon would come, and a captain nobody buries is replaced', () => {
    const g = game(); g.pass(MIN); clear(g, 'field.4'); g.do({ t: 'captain', node: 'field.4' });
    expect(whyNotPlant(FIELD, g.war, 'field.4')).toMatch(/wagon/);
    g.pass(11 * MIN); expect(g.war.nodes['field.4'].phase).toBe('enemy');
    // Camps fill again when they are left alone, out of what is there.
    g.pass(3 * HOUR, { online: 0 }, 5000); expect(g.war.nodes['field.4'].weak).toBeLessThan(0.05);
  });

  it('calms down when the war has moved on, and wakes up when it comes back', () => {
    const g = game(); for (const id of ['field.1', 'field.2'] as const) g.do({ t: 'phase', node: id, to: 'front' });
    g.pass(4 * MIN); expect(g.war.nodes['field.0'].phase).toBe('pacified'); expect(g.war.nodes['field.1'].phase).toBe('front');
    g.do({ t: 'phase', node: 'field.1', to: 'enemy' }); g.pass(5000); expect(g.war.nodes['field.0'].phase).toBe('front');
  });

  it('is taken back by those who really marched there, or not', () => {
    const g = game(3); for (const id of ['field.1', 'field.2'] as const) g.do({ t: 'phase', node: id, to: 'front' });
    const before = idsOf(FIELD).reduce((m, id) => m + (g.war.budget[id] ?? 0), 0);
    g.do({ t: 'attack', to: 'field.1', men: 12 });
    const c = g.war.convoys.find((o) => o.hostile)!; expect(c.count).toBe(12); expect(before - idsOf(FIELD).reduce((m, id) => m + (g.war.budget[id] ?? 0), 0)).toBe(12);
    g.pass(MIN); expect(g.war.nodes['field.1'].phase).toBe('front');
    g.pass(13 * MIN); expect(said(g, 'planted')).toHaveLength(1); expect(g.war.nodes['field.1'].phase).toBe('enemy'); expect(said(g, 'lost')).toHaveLength(1);
    // Four of them are not enough for people behind a palisade.
    const h = game(3); h.do({ t: 'phase', node: 'field.1', to: 'front' }); h.war.nodes['field.1'].plots = { board: 1, shrine: 1, palisade: 1, barracks: 1 }; h.pass(6 * MIN); h.do({ t: 'attack', to: 'field.1', men: 4 }); h.pass(15 * MIN);
    expect(said(h, 'held')).toHaveLength(1); expect(h.war.nodes['field.1'].phase).toBe('front');
  });
});

describe('what is saved', () => {
  it('is the whole war: after a night on paper it goes on as if nothing had been', () => {
    const g = game(5); for (const id of ['field.1', 'field.2'] as const) g.do({ t: 'phase', node: id, to: 'front' });
    g.do({ t: 'phase', node: 'field.4', to: 'staging' }); g.pass(9 * MIN, { online: 2 }); g.do({ t: 'attack', to: 'field.1', men: 7 }); g.pass(MIN, { online: 2 });
    const c = JSON.parse(JSON.stringify(changeOf(g.war, null, []))) as ReturnType<typeof changeOf>, back = warFrom(FIELD, { lands: c.lands, budget: c.budget, now: c.now, next: c.next, nodes: c.nodes!, convoys: [...c.convoys!], more: c.more! });
    expect(Number.isInteger(c.next)).toBe(true); expect(Object.keys(c.nodes!)).toHaveLength(9);
    expect({ ...back, online: 2 }).toEqual(g.war);
    // Only what is different the next time.
    const later = advance(FIELD, g.war, { now: g.war.now + 1000, online: 2 }).war, one = deed(FIELD, later, { t: 'camp', node: 'field.8', camp: 0 }).war;
    expect(Object.keys(changeOf(one, later, []).nodes!)).toContain('field.8'); expect(changeOf(later, later, []).nodes).toEqual({});
  });
  it('takes an older or a broken row for a first morning, and loads for once more what has got lost on the road', () => {
    const g = game(6); g.do({ t: 'phase', node: 'field.1', to: 'staging' }); g.pass(6 * MIN, { online: 1 });
    expect(g.war.nodes['field.1'].loading?.convoy).not.toBeNull();
    const c = changeOf(g.war, null, []), back = warFrom(FIELD, { lands: {}, budget: {}, now: c.now, next: c.next, nodes: { 'field.1': c.nodes!['field.1']! }, convoys: [], more: {} });
    expect(back.nodes['field.1'].loading).toBeNull(); expect(back.nodes['field.5'].phase).toBe('enemy'); expect(back.budget['field.8']).toBe(WAR.troops.most[4]);
    expect(advance(FIELD, back, { now: back.now + 60_000, online: 1 }).war.nodes['field.1'].loading).not.toBeNull();
  });
});

describe('wagons for a place further on', () => {
  it('roll sooner for every hand up to a point, and sooner still for what people bring themselves', () => {
    const until = (own: number, hands: number): number => { const g = game(2); for (const n of ['field.1', 'field.2'] as NodeId[]) { g.do({ t: 'phase', node: n, to: 'front' }); Object.assign(g.war.nodes[n], { growth: 2, goods: { timber: 60 } }); } g.do({ t: 'phase', node: 'field.4', to: 'staging' }); const l = g.war.nodes['field.4' as NodeId].loading!; for (let i = 0; i < hands; i++) g.do({ t: 'load', node: l.from, n: 1 }); if (own) g.do({ t: 'give', node: l.from, good: 'iron', n: own }); return 1 - g.war.nodes['field.4' as NodeId].loading!.done; };
    expect(until(0, 12)).toBeCloseTo(WAR.loading.least[2]!, 5); expect(until(0, 40)).toBeCloseTo(WAR.loading.least[2]!, 5); expect(until(12, 12)).toBeCloseTo(WAR.loading.brought, 5); expect(until(24, 0)).toBeCloseTo(WAR.loading.brought, 5); expect(until(90, 12)).toBeCloseTo(WAR.loading.brought, 5);
  });
});

describe('a week of it', () => {
  it('without anybody stays what it was', () => {
    const g = play(0, [0, 0], 7, 1);
    expect(g.ours.every((n) => n === 1)).toBe(true); expect(said(g, 'lost')).toEqual([]); expect(g.war.convoys.filter((c) => c.hostile).length).toBeLessThanOrEqual(WAR.attack.waiting);
    expect(g.war.budget['field.8']).toBe(WAR.troops.most[4]);
  });
  for (const [people, hours, least, most] of [[1, [19, 21], 2, 9], [6, [19, 22], 3, 9], [20, [18, 23], 3, 9]] as const) it(`with ${people} of them neither falls asleep nor falls over`, () => {
    for (const seed of [1, 2, 3]) {
      const g = play(people, hours, 7, seed), won = g.war.lands.field!.wonAt, evening = (d: number): number => g.ours[Math.min(g.ours.length - 1, d * 24 + 23)]!, played = won === null ? Infinity : Math.floor(won / HOUR / 24) * (hours[1] - hours[0]) + ((won / HOUR) % 24) - hours[0];
      expect(evening(0)).toBeGreaterThanOrEqual(3); expect(evening(6)).toBeGreaterThanOrEqual(least); expect(evening(6)).toBeLessThanOrEqual(most);
      // Since there is a horn to blow one alone can win a land, and not in two evenings; six need two or three, twenty at least two. And something comes for them on the way.
      expect(played).toBeGreaterThan(people === 1 ? 5 : hours[1] - hours[0]); expect(won === null ? 0 : won / HOUR / 24).toBeLessThan(people === 1 ? 7 : 4); expect(said(g, 'marching').length + said(g, 'ambush').length + said(g, 'bannerDown').length).toBeGreaterThan(1);
      // Nothing is lost at night.
      for (const n of said(g, 'lost')) { const c = (n.at / HOUR) % 24; expect(c >= hours[0] && c <= hours[1] + 0.01).toBe(true); }
    }
  }, 60_000);
});

describe('several lands in a row', () => {
  const [first, second, third] = ROW.lands as [LandDef, LandDef, LandDef], all = (g: Game, l: LandDef, to: 'front' | 'pacified'): void => { for (const n of l.nodes) g.do({ t: 'phase', node: n.id, to }); }, seat = (l: LandDef): NodeId => l.nodes.find(isSeat)!.id, mode = (g: Game, l: LandDef): string => g.war.lands[l.id]!.mode;
  it('one wakes up when we stand before it, and the one behind comes to rest', () => {
    const g = game(1, ROW); g.pass(5000); expect([mode(g, first), mode(g, second), mode(g, third)]).toEqual(['war', 'far', 'far']);
    all(g, first, 'front'); g.war.lands[first.id]!.wonAt = g.war.now; g.pass(MIN); expect([mode(g, first), mode(g, second), mode(g, third)]).toEqual(['war', 'war', 'far']); expect(g.war.lands[second.id]!.alert).toBeGreaterThan(0); expect(g.war.lands[third.id]!.alert).toBe(0);
    // The front is where the two meet: the main place of the first is next to it, what lies further back is at peace after a while.
    g.pass(4 * MIN); expect(g.war.nodes[seat(first)].phase).toBe('front'); expect(g.war.nodes[first.nodes[0]!.id].phase).toBe('pacified');
    g.do({ t: 'phase', node: second.nodes[0]!.id, to: 'front' }); g.pass(5000); expect(mode(g, first)).toBe('rest'); g.pass(5 * MIN); expect(g.war.nodes[seat(first)].phase).toBe('pacified'); g.do({ t: 'phase', node: second.nodes[1]!.id, to: 'front' });
    // And it is woken again by whoever breaks through.
    g.do({ t: 'phase', node: second.nodes[0]!.id, to: 'enemy' }); g.pass(5000); expect(mode(g, first)).toBe('war'); expect(said(g, 'land').at(-1)).toMatchObject({ land: first.id, mode: 'war', was: 'rest' });
    // Before a main place lie the places of its own land; what is behind its gate does not keep its lord inside.
    expect(whyInside(ROW, g.war, seat(second))).toBe('fed'); const h = game(1, ROW); all(h, first, 'front'); h.do({ t: 'phase', node: seat(first), to: 'enemy' }); for (const n of first.nodes) h.war.nodes[n.id].plots.workshop = 1; expect(whyInside(ROW, h.war, seat(first))).toBe('ward');
  });
  it('the next one feeds the main place of the one we fight in, by columns one can meet on the road', () => {
    const g = game(2, ROW), at = seat(first), sum = (): number => second.nodes.reduce((m, n) => m + g.war.budget[n.id]!, 0), was = sum();
    g.war.budget[at] = 40; g.pass(MIN, { online: 1 }); const c = g.war.convoys.find((o) => landOf(o.from) === second.id)!;
    expect(c).toMatchObject({ ours: false, hostile: false, count: WAR.troops.party }); expect(c.via.at(-1)).toBe(at); expect(was - sum()).toBeCloseTo(WAR.troops.party, 0);
    // Whoever cuts the road starves him: with the first place behind the gate ours nobody comes through any more.
    g.do({ t: 'phase', node: second.nodes[0]!.id, to: 'front' }); g.war.convoys = []; const left = g.war.budget[at]!; g.pass(2 * HOUR, { online: 1 }); expect(g.war.convoys.filter((o) => landOf(o.from) === second.id && landOf(o.via.at(-1)!) === first.id && !o.hostile)).toEqual([]); expect(g.war.budget[at]!).toBeLessThanOrEqual(left);
  });
  it('what lies far behind still feeds the front, although nobody sees a wagon there', () => {
    const g = game(3, ROW); all(g, first, 'pacified'); all(g, second, 'pacified'); for (const l of [first, second]) g.war.lands[l.id]!.wonAt = g.war.now; g.do({ t: 'phase', node: third.nodes[0]!.id, to: 'front' });
    g.pass(10 * HOUR, { online: 1, near: { [third.nodes[0]!.id]: 1 } }, 20_000); expect([mode(g, first), mode(g, second), mode(g, third)]).toEqual(['rest', 'rest', 'war']);
    // Only wagons that go through a gate to the front are on the road, and what they bring grows two lands away.
    const from = new Set(said(g, 'supplied').flatMap((n) => (n.t === 'supplied' ? [n.from] : []))); expect([...from].filter((id) => landOf(id) !== third.id)).toEqual([seat(second)]); expect(Object.keys(g.war.nodes[third.nodes[0]!.id].goods).length).toBeGreaterThan(3);
  });
  it('whoever still sits in a land whose main place has fallen runs away by and by, and nobody marches out of it', () => {
    const g = game(4, ROW), left = first.nodes[3]!.id; for (const n of first.nodes) if (n.id !== left) g.do({ t: 'phase', node: n.id, to: 'front' }); g.war.lands[first.id]!.wonAt = g.war.now;
    g.pass(6 * HOUR, { online: 1 }); expect(g.war.budget[left]!).toBeLessThan(8); expect(said(g, 'marching').filter((n) => n.t === 'marching' && landOf(n.from) === first.id)).toEqual([]);
  });
  it('a week of it: without anybody nothing moves; one gets on slowly, six and twenty go through', () => {
    const none = play(0, [0, 0], 7, 1, ROW); expect(none.ours.every((n) => n === 1)).toBe(true); expect(ROW.lands.map((l) => mode(none, l))).toEqual(['war', 'far', 'far']);
    for (const [people, hours, first_, least] of [[1, [19, 22], 14, 1], [6, [19, 22], 5, 2], [20, [18, 23], 4, 2]] as const) {
      // One alone hangs on a banner deep in the land now and then for days: whether he gets through is luck, about every second time. So the first of eight games in which he does.
      const games = people === 1 ? [1, 2, 3, 4, 5, 6, 7, 8] : [1]; let g = play(people, hours, people === 1 ? 14 : 7, games[0]!, ROW); for (const seed of games.slice(1)) { if (said(g, 'won').length) break; g = play(people, hours, 14, seed, ROW); }
      const won = said(g, 'won').map((n) => n.at / HOUR / 24);
      expect(won.length, `${people}`).toBeGreaterThanOrEqual(least); expect(won[0]!, `${people}`).toBeLessThan(first_); expect(won[0]!, `${people}`).toBeGreaterThan(1);
      expect(mode(g, first), `${people}`).toBe('rest');
      for (const n of said(g, 'lost')) { const c = (n.at / HOUR) % 24; expect(c >= hours[0] && c <= hours[1] + 0.01).toBe(true); }
    }
  }, 120_000);
  it('comes back from paper as it was, also when there is one land more than last time', () => {
    const g = game(5, ROW); all(g, first, 'front'); g.war.lands[first.id]!.wonAt = g.war.now; g.pass(20 * MIN, { online: 2 });
    const c = JSON.parse(JSON.stringify(changeOf(g.war, null, []))) as ReturnType<typeof changeOf>, saved = { lands: c.lands, budget: c.budget, now: c.now, next: c.next, nodes: c.nodes!, convoys: [...c.convoys!], more: c.more! };
    expect({ ...warFrom(ROW, saved), online: 2 }).toEqual(g.war);
    const old = game(6); all(old, FIELD.lands[0]!, 'front'); old.pass(MIN); const p = JSON.parse(JSON.stringify(changeOf(old.war, null, []))) as ReturnType<typeof changeOf>, grown = warFrom(ROW, { lands: p.lands, budget: p.budget, now: p.now, next: p.next, nodes: p.nodes!, convoys: [...p.convoys!], more: p.more! });
    expect(mode({ ...old, war: advance(ROW, grown, { now: grown.now + 1000, online: 1 }).war }, second)).toBe('war'); expect(isOurs(grown.nodes[seat(first)])).toBe(true); expect(grown.nodes[third.nodes[2]!.id].phase).toBe('enemy');
  });
});
