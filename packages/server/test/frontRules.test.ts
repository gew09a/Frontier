import { describe, expect, it } from 'vitest';
import { PLACE_SIZE, WAR, advance, campNeeds, deed, hoursLeft, idsOf, isCut, isOurs, isSeat, landOf, linksOf, menAt, nodeOf, onFeet, partyOf, picketsOn, picketsRound, placeSize, quartersOf, restOf, whyInside, whyNotCamp, whyNotMan, whyNotPlant, type LandDef, type NodeId, type War } from '@frontier/shared/frontline';
import { changeOf, warFrom } from '../src/world/frontline/war/save.ts';
import { HOUR, MIN, game, said, type Game } from './frontCrowd.ts';
import { FIELD, ROW } from './frontField.ts';

/** The war by its rules: every fight is made for a size of group, and nothing goes by how many are online. */
const POST = 'field.1' as NodeId, VILLAGE = 'field.4' as NodeId, SEAT = 'field.8' as NodeId;
const there = (id: NodeId, online = 5): { online: number; near: Partial<Record<NodeId, number>> } => ({ online, near: { [id]: online } });
/** Camps and quarters fall, officers with them. */
function clear(g: Game, id: NodeId): void { const n = (): War['nodes'][NodeId] => g.war.nodes[id]; n().camps.forEach((c, camp) => g.do({ t: 'camp', node: id, camp, worth: c.men })); n().quarters.forEach((c, quarter) => { if (c.officer) g.do({ t: 'quarter', node: id, quarter, officer: true }); g.do({ t: 'quarter', node: id, quarter, worth: c.men }); }); }
const own = (g: Game, ...ids: NodeId[]): void => { for (const id of ids) { g.do({ t: 'phase', node: id, to: 'front' }); Object.assign(g.war.nodes[id], { growth: 2, garrison: 26, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 }, goods: { timber: 150 } }); } };
const besiege = (g: Game, id: NodeId): void => { g.war.nodes[id].before = { from: linksOf(FIELD, id).find((l) => isOurs(g.war.nodes[l.to]))?.to ?? 'field.4', given: 99, need: 99, built: 1, engines: 9, rolling: 0, making: 0, wagonAt: 1e15 }; };

describe('a place of theirs', () => {
  it('has as many men as its size says, whoever is online, in camps, quarters or streets', () => {
    for (const online of [0, 1, 40]) { const g = game(); g.pass(5 * MIN, { online }); for (const d of FIELD.nodes) if (d.ring > 0) { expect(menAt(g.war, d.id)).toBe(placeSize(d).stands); expect(Math.abs(onFeet(g.war.nodes[d.id]) - placeSize(d).stands), d.name).toBeLessThanOrEqual(4); } }
    expect(quartersOf(nodeOf(FIELD, VILLAGE)).filter((q) => q.officer)).toHaveLength(2); expect(quartersOf(nodeOf(FIELD, SEAT))).toEqual([]);
  });
  it('a post falls to an assault: what is down stays down while somebody is there, its captain comes, three waves, and it is ours', () => {
    const g = game(), n = (): War['nodes'][NodeId] => g.war.nodes[POST]; g.pass(MIN, there(POST)); expect(campNeeds(FIELD, POST)).toBe(0); expect(whyInside(FIELD, g.war, POST)).toBe('men');
    g.do({ t: 'camp', node: POST, camp: 0, worth: 99 }); g.pass(HOUR, there(POST)); expect(n().camps[0]!.men).toBe(0);
    // An officer keeps his quarter from breaking; without him the last few run.
    const last = n().quarters.length - 1, q = n().quarters[last]!; expect(q.officer).toBe(true); g.do({ t: 'quarter', node: POST, quarter: last, worth: 99 }); expect(n().quarters[last]!.men).toBe(1); g.do({ t: 'quarter', node: POST, quarter: last, officer: true }); expect(n().quarters[last]!.men).toBe(0); expect(said(g, 'officer')).toHaveLength(1);
    clear(g, POST); expect(n().captain).toBe('out'); g.do({ t: 'captain', node: POST }); expect(whyNotPlant(FIELD, g.war, POST)).toBeNull(); g.do({ t: 'plant', node: POST });
    for (let i = 0; i < 900 && n().phase === 'contested'; i++) { g.pass(1000, { ...there(POST), acted: { [POST]: { foes: Math.min(6, n().contest!.left), friends: 5 } } }); if (i % 6 === 5) g.do({ t: 'foe', node: POST }); }
    expect(said(g, 'wave')).toHaveLength(WAR.waves.men.post.length); expect(n().phase).toBe('staging');
    g.pass(25 * MIN, there('field.0' as NodeId)); if (!said(g, 'wagonLost').length) expect(n().phase).toBe('front');
  });
  it('is manned again after a group has given up: by the road, column by column, and not by a road we hold', () => {
    const run = (cut: boolean): number => {
      const g = game(2); own(g, POST, 'field.2'); g.pass(MIN); clear(g, VILLAGE); expect(menAt(g.war, VILLAGE)).toBeLessThan(20);
      // Whoever holds them eats out of our siege camp.
      besiege(g, VILLAGE); if (cut) for (const p of picketsRound(FIELD, VILLAGE)) Object.assign(g.war.pickets[p.id]!, { by: 'ours', guard: 4, men: 0, since: g.war.now });
      g.pass(20 * MIN, { online: 5 }); expect(menAt(g.war, VILLAGE)).toBeLessThan(25); g.pass(12 * HOUR, { online: 0 }, 60_000); const came = said(g, 'joined').filter((n) => n.t === 'joined' && n.node === VILLAGE); if (cut) expect(came).toEqual([]); else expect(came.length).toBeGreaterThan(1); return menAt(g.war, VILLAGE) / placeSize(nodeOf(FIELD, VILLAGE)).stands;
    };
    expect(run(false)).toBeGreaterThan(0.9); expect(run(true)).toBeLessThan(0.45);
  });
  it('wants a siege camp and rams if ten are meant for it, and a town wants its feeders ours or besieged', () => {
    const g = game(3); g.war.lands.field!.restUntil = 1e15; expect(whyNotCamp(FIELD, g.war, VILLAGE)).toMatch(/settlement next to/); own(g, POST); expect(whyInside(FIELD, g.war, VILLAGE)).toBe('camp');
    expect(whyNotCamp(FIELD, g.war, VILLAGE)).toMatch(/checkpoint/); const way = linksOf(FIELD, VILLAGE).find((l) => l.to === POST)!.way; for (const p of picketsOn(FIELD, way)) g.do({ t: 'picket', picket: p.id, worth: 99 }); expect(whyNotCamp(FIELD, g.war, VILLAGE)).toBeNull();
    g.do({ t: 'dig', node: VILLAGE }); g.do({ t: 'bring', node: VILLAGE, n: 12 }); g.pass(HOUR, there(POST)); const b = g.war.nodes[VILLAGE].before!; expect(b.given).toBe(campNeeds(FIELD, VILLAGE)); expect(b.built).toBe(1); expect(said(g, 'campUp')).toHaveLength(1);
    g.pass(30 * MIN, there(POST)); expect(g.war.nodes[VILLAGE].before!.engines + (said(g, 'wagonLost').length ? 1 : 0)).toBeGreaterThanOrEqual(1);
    own(g, ...idsOf(FIELD).filter((o) => ![SEAT, 'field.6', 'field.7'].includes(o) && nodeOf(FIELD, o).ring > 0)); besiege(g, SEAT); expect(whyInside(FIELD, g.war, SEAT)).toBe('fed'); own(g, 'field.6'); besiege(g, 'field.7'); expect(whyInside(FIELD, g.war, SEAT)).toBe('ward');
  });
  it('a town goes stage by stage, each with an officer, and the land with whoever sits at the end of it', () => {
    const g = game(4); own(g, ...idsOf(FIELD).filter((o) => o !== SEAT && nodeOf(FIELD, o).ring > 0)); besiege(g, SEAT); g.do({ t: 'ward', node: SEAT }); const n = (): War['nodes'][NodeId] => g.war.nodes[SEAT]; g.pass(MIN, there(SEAT, 20)); expect(whyInside(FIELD, g.war, SEAT)).toBe('streets');
    for (const k of [0, 1, 2] as const) { g.do({ t: 'thing', node: SEAT, key: (['pitch', 'beacon', 'bell'] as const)[k] }); g.do({ t: 'street', node: SEAT, stage: k, worth: 999 }); expect(n().siege!.won).toBe(k); g.do({ t: 'street', node: SEAT, stage: k, officer: true }); expect(n().siege!.won).toBe(k + 1); for (let i = 0; i < 40 && n().siege!.push; i++) { g.pass(15_000, there(SEAT, 20)); g.do({ t: 'push', node: SEAT, worth: 5 }); } }
    expect(n().captain).toBe('out'); for (const who of ['guard.0', 'guard.1', 'captain']) g.do({ t: 'captain', node: SEAT, who }); expect(g.war.lands.field!.wonAt).not.toBeNull(); expect(said(g, 'won')).toHaveLength(1);
  });
});

describe('a picket', () => {
  it('has the road: theirs keep our pioneers from it, ours their columns, and burnt it is manned again', () => {
    const g = game(5), p = picketsRound(FIELD, POST).find((q) => q.way!.includes('field.0' as NodeId))!, q = (): War['pickets'][string] => g.war.pickets[p.id]!; expect(q().men).toBe(PLACE_SIZE.picket.stands); expect(whyNotMan(FIELD, g.war, p.id)).toMatch(/Vhar/);
    g.do({ t: 'picket', picket: p.id, worth: 5 }); g.pass(20 * MIN, { online: 1, round: { [p.id]: 1 } }); expect(q().men).toBe(PLACE_SIZE.picket.stands - 5); g.pass(HOUR); expect(q().men).toBe(PLACE_SIZE.picket.stands);
    g.do({ t: 'picket', picket: p.id, worth: 99 }); expect(q().by).toBe('none');
    // The camp at the portal has built with what it had: whoever is to stay out there needs something in the stores.
    expect(whyNotMan(FIELD, g.war, p.id)).toMatch(/empty/); g.do({ t: 'give', node: 'field.0' as NodeId, good: 'grain', n: 12 }); g.do({ t: 'man', picket: p.id }); expect(q()).toMatchObject({ by: 'ours', guard: 4 }); const way = linksOf(FIELD, POST).find((l) => l.to === 'field.0')!.way; expect(isCut(FIELD, g.war, way)).toBe(true);
    const h = game(5); h.do({ t: 'picket', picket: p.id, worth: 99 }); h.pass(WAR.picket.mannedAfter + MIN, { online: 0 }, 60_000); expect(h.war.pickets[p.id]!.by).toBe('them');
  });
  it('of ours is lost when nobody comes, and held when somebody does; never while nobody is on', () => {
    const g = game(6); own(g, POST); const p = picketsRound(FIELD, POST).find((q) => !isOurs(g.war.nodes[q.near]))!; Object.assign(g.war.pickets[p.id]!, { by: 'ours', guard: 4, men: 0, since: 0, fight: { left: 8, came: 8, hold: 1, from: p.near } });
    const start = g.war; g.pass(5 * HOUR, { online: 0 }, 60_000); expect(g.war.pickets[p.id]!.by).toBe('ours'); g.pass(HOUR); expect(g.war.pickets[p.id]!.by).toBe('them');
    const h: Game = game(6); h.war = start; h.do({ t: 'picket', picket: p.id, worth: 8 }); h.pass(MIN); expect(h.war.pickets[p.id]!.by).toBe('ours'); expect(said(h, 'picketHeld')).toHaveLength(1);
  });
});

describe('what we hold', () => {
  it('is wanted back by parties made for five or ten, one after the other, sooner the more of the land is ours, and never at night', () => {
    const land = FIELD.lands[0]!, g = game(7); expect([partyOf(FIELD, POST), partyOf(FIELD, VILLAGE)].sort()).toEqual([WAR.press.five, WAR.press.ten].sort()); own(g, POST); const rest = restOf(g.war, land); own(g, 'field.2', 'field.3', VILLAGE); expect(restOf(g.war, land)).toBeLessThan(rest);
    const before = said(g, 'marching').length; g.pass(12 * HOUR, { online: 0 }, 60_000); expect(said(g, 'marching').length).toBe(before); expect(said(g, 'lost')).toEqual([]);
    g.pass(3 * HOUR, { online: 30 }); const thirty = said(g, 'marching').length; expect(thirty).toBeGreaterThan(1); expect(thirty).toBeLessThan(9);
    for (const n of said(g, 'marching')) if (n.t === 'marching') expect([WAR.press.five, WAR.press.ten]).toContain(n.men);
  });
  it('holds out longer the more soldiers, walls and stores it has, and is lost in the end if nobody comes', () => {
    const n = (garrison: number, walls: boolean): Parameters<typeof hoursLeft>[0] => ({ garrison, growth: walls ? 2 : 1, plots: walls ? { palisade: 1 } : {} }) as Parameters<typeof hoursLeft>[0];
    expect(hoursLeft(n(3, false), 48)).toBeLessThan(0.6); expect(hoursLeft(n(26, true), 24)).toBeGreaterThan(hoursLeft(n(9, false), 24) * 1.5);
    const g = game(8); g.war.lands.field!.restUntil = 1e15; g.do({ t: 'phase', node: POST, to: 'front' }); g.pass(HOUR); g.do({ t: 'attack', to: POST, men: 18 }); g.pass(12 * MIN); expect(g.war.nodes[POST].contest?.why).toBe('keeping'); const hold = g.war.nodes[POST].contest!.hold; g.pass(8 * HOUR, { online: 0 }, 60_000); expect(g.war.nodes[POST].contest!.hold).toBe(hold); g.pass(3 * HOUR); expect(said(g, 'lost').length).toBe(1); expect(g.war.nodes[POST].phase).toBe('enemy'); expect(isOurs(g.war.nodes['field.0'])).toBe(true);
  });
  it('does not stay empty because nobody carries: the wagons set out after twenty minutes at the latest, and nobody at night', () => {
    const g = game(9); own(g, POST); for (const id of ['field.0', POST] as NodeId[]) { g.war.nodes[id].goods = {}; } g.war.lands.field!.restUntil = 1e15; g.do({ t: 'phase', node: VILLAGE, to: 'staging' }); const n = (): War['nodes'][NodeId] => g.war.nodes[VILLAGE];
    const empty = (min: number, online: number): void => { for (let i = 0; i < min; i++) { for (const id of ['field.0', POST] as NodeId[]) g.war.nodes[id].goods = {}; g.pass(MIN, { online }); } };
    empty(12, 1); expect(n().loading!.convoy).toBeNull(); empty(60, 0); expect(n().loading!.convoy).toBeNull(); empty(9, 1); expect(n().loading!.convoy).not.toBeNull();
  });
  it('eats little, and goes hungry when it is far out and nobody brings anything', () => {
    const g = game(9); own(g, POST, 'field.3', 'field.6'); g.war.nodes['field.6'].goods = {}; g.war.nodes['field.6'].supplyAt = 1e15; g.war.nodes['field.3'].goods = {}; g.war.nodes[POST].goods = {}; g.war.nodes['field.0'].goods = {}; g.pass(HOUR, { online: 0 }); expect(said(g, 'hungry').length).toBeGreaterThan(0); g.do({ t: 'give', node: 'field.6', good: 'timber', n: 40 }); expect(g.war.nodes['field.6'].goods.timber).toBeGreaterThan(39);
  });
  it('calms down when the war has moved on, and wakes up when it comes back', () => {
    const g = game(); own(g, POST, 'field.2'); g.pass(WAR.calm + MIN); expect(g.war.nodes['field.0'].phase).toBe('pacified'); expect(g.war.nodes[POST].phase).toBe('front'); g.do({ t: 'phase', node: POST, to: 'enemy' }); g.pass(5000); expect(g.war.nodes['field.0'].phase).toBe('front');
  });
});

describe('what is saved', () => {
  it('is the whole war: after a night on paper it goes on as if nothing had been, and one by other rules begins anew', () => {
    const g = game(5); own(g, POST, 'field.2'); g.do({ t: 'phase', node: VILLAGE, to: 'staging' }); g.do({ t: 'picket', picket: FIELD.pickets[2]!.id, worth: 3 }); g.do({ t: 'share', node: 'field.3', who: 'x', men: 2 }); g.pass(9 * MIN, { online: 2 }); g.do({ t: 'attack', to: POST, men: 24 }); g.pass(MIN, { online: 2 });
    const c = JSON.parse(JSON.stringify(changeOf(g.war, null, []))) as ReturnType<typeof changeOf>, saved = { lands: c.lands, budget: c.budget, now: c.now, next: c.next, nodes: c.nodes!, convoys: [...c.convoys!], more: c.more! }; expect({ ...warFrom(FIELD, saved), online: 2 }).toEqual(g.war);
    const later = advance(FIELD, g.war, { now: g.war.now + 1000, online: 2 }).war, one = deed(FIELD, later, { t: 'camp', node: SEAT, camp: 0 }).war; expect(Object.keys(changeOf(one, later, []).nodes!)).toContain(SEAT); expect(changeOf(later, later, []).nodes).toEqual({});
    const old = warFrom(FIELD, { ...saved, more: {} }); expect(isOurs(old.nodes[POST])).toBe(false); expect(old.now).toBe(g.war.now);
  });
});

describe('several lands in a row', () => {
  const [first, second, third] = ROW.lands as [LandDef, LandDef, LandDef], seat = (l: LandDef): NodeId => l.nodes.find(isSeat)!.id, mode = (g: Game, l: LandDef): string => g.war.lands[l.id]!.mode, all = (g: Game, l: LandDef): void => { for (const n of l.nodes) g.do({ t: 'phase', node: n.id, to: 'front' }); };
  it('one wakes up when we stand before it, and the one behind comes to rest', () => {
    const g = game(1, ROW); g.pass(5000); expect([mode(g, first), mode(g, second), mode(g, third)]).toEqual(['war', 'far', 'far']); all(g, first); g.war.lands[first.id]!.wonAt = g.war.now; g.pass(MIN); expect([mode(g, first), mode(g, second), mode(g, third)]).toEqual(['war', 'war', 'far']);
    g.do({ t: 'phase', node: second.nodes[0]!.id, to: 'front' }); g.pass(5000); expect(mode(g, first)).toBe('rest'); g.do({ t: 'phase', node: second.nodes[0]!.id, to: 'enemy' }); g.pass(5000); expect(mode(g, first)).toBe('war');
  });
  it('the next one mans the main place of the one we fight in, by columns through the gate one can meet and cut', () => {
    const run = (cut: boolean): Game => { const g = game(2, ROW), at = seat(first); g.war.budget[at] = 100; if (cut) for (const p of ROW.pickets) if (p.way!.some((o) => landOf(o) === second.id) && p.way!.some((o) => landOf(o) === first.id)) Object.assign(g.war.pickets[p.id]!, { by: 'ours', guard: 4, men: 0 }); g.pass(4 * HOUR, { online: 0 }, 60_000); return g; };
    const from = (g: Game): number => said(g, 'sends').filter((n) => n.t === 'sends' && landOf(n.from) === second.id && n.node === seat(first)).length; expect(from(run(false))).toBeGreaterThan(0); expect(from(run(true))).toBe(0);
  });
});
