import { beforeAll, describe, expect, it } from 'vitest';
import { CONTINENT, FRONTIER } from '@frontier/shared';
import { BUILDINGS, foundingSites, layOf, moveAlong, newSettlement, planOf, type BuildingId, type SettlementState, type Stage } from '@frontier/shared/settlements';
import { createWorld, tickWorld } from '../src/sim/world.ts';
import { installRealLand } from '../src/world/land.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';
import { lotsOn, savedOn, type LandId } from '../src/world/settlements/landLots.ts';
import { keepsNear } from '../src/world/settlements/regions.ts';
import { takeChanges } from '../src/world/settlements/towns.ts';
import type { TownChange, Towns } from '../src/world/settlements/types.ts';

/** The land is worked over, the lots of a town lie elsewhere under their old names, and what somebody has built comes to live next to where it stood: once. */
beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);

const EARLIER = Date.parse('2026-12-27T12:00:00Z'), LATER = Date.parse('2026-12-27T23:00:00Z');
const FULL: readonly (readonly [BuildingId, string])[] = [['well', 'green'], ['inn', 'm.2'], ['storehouse', 'm.1'], ['watch', 's.1'], ['smithy', 'm.4'], ['chapel', 'm.3'], ['drillhall', 'm.5'], ['palisade', 'ring'], ['guildhall', 'l.1'], ['warehouse', 'm.6'], ['seat', 'l.2']];
const town = (id: string, stage: Stage = 7, built = FULL): SettlementState => {
  const site = foundingSites().find((s) => s.id === id)!;
  return { ...newSettlement({ id, origin: 'site', x: site.x, z: site.z, yaw: 0, region: site.region!, name: `Old ${id}`.slice(0, 20) }), stage, peak: stage, xp: 500_000, treasury: 1e6, built: built.map(([kind, lot]) => ({ kind, lot })), works: [{ kind: 'stables', lot: 'm.7', left: 9e9, whole: 9e9 }] };
};
const seat = (s: SettlementState): SettlementState => { const site = foundingSites().find((o) => o.id === s.id)!; return { ...s, yaw: site.yaw, keeps: keepsNear(s.x, s.z) }; };
interface Run { w: Towns; saves: TownChange[]; said: string[] }
/** A server with these towns in its database, and nobody in the world. */
function run(change: Pick<TownChange, 'towns' | 'written'>): Run {
  const saves: TownChange[] = [], said: string[] = [], store = { load: () => Promise.resolve(null), save: () => {}, count: () => {}, saveTowns: (c: TownChange) => { saves.push(JSON.parse(JSON.stringify(c)) as TownChange); } };
  const world = createWorld([FRONTIER, CONTINENT], 7, 0, { start: 'continent', store, snapshot: { day: 0, clockMs: 0, nodes: [], settlements: { gone: [], deeds: [], folk: [], ...change } } }), w = world.zones.get('continent')!.towns!; w.log = (l) => said.push(l);
  let now = 0; const mine = change.towns.map((t) => w.all.get(t.id)!); for (let i = 0; i < 4000 && mine.some((t) => !t.fitted); i++) tickWorld(world, now += 50); for (let i = 0; i < 4; i++) tickWorld(world, now += 50);
  expect(mine.every((t) => t.fitted)).toBe(true); return { w, saves, said };
}
/** What the rule asks: every building on the nearest lot of its size that those before it have left free. */
function nearest(before: SettlementState, after: SettlementState, land: LandId): number {
  const was = lotsOn(land, before.id)!, lots = planOf(seat(after)).lots, taken = new Set<string>(); let far = 0;
  [...before.built, ...before.works].forEach((b, i) => {
    const now = [...after.built, ...after.works][i]!, size = BUILDINGS[b.kind].lot; expect(now.kind).toBe(b.kind); if (size === 'green' || size === 'ring') return expect(now.lot).toBe(b.lot);
    const at = was.get(b.lot)!, m = (l: { x: number; z: number }): number => Math.hypot(l.x - at.x, l.z - at.z), mine = lots.find((l) => l.name === now.lot)!; expect(mine.kind).toBe(size); expect(taken.has(now.lot)).toBe(false);
    for (const l of lots) if (l.kind === size && l.from <= before.stage && !taken.has(l.name)) expect(m(mine), `${before.id}: ${b.kind}`).toBeLessThanOrEqual(m(l) + 1.5);
    taken.add(now.lot); far = Math.max(far, m(mine)); return undefined;
  });
  return far;
}

describe('a town that was saved on another land', () => {
  it('knows which land that was', () => {
    expect(savedOn(EARLIER, {})).toBe('b61f596cd'); expect(savedOn(LATER, {})).toBe('78691067d'); expect(savedOn(undefined, {})).toBe('b61f596cd');
    // Online the old land has been there until today, whenever it was saved.
    expect(savedOn(LATER, { RAILWAY_PROJECT_ID: 'x' })).toBe('b61f596cd'); expect(savedOn(LATER, { RAILWAY_PROJECT_ID: 'x', TOWNS_SAVED_ON: '78691067d' })).toBe('78691067d');
    for (const s of foundingSites()) for (const land of ['b61f596cd', '78691067d'] as const) expect(lotsOn(land, s.id)?.size ?? 0, s.id).toBeGreaterThan(9);
  });
  it('has every building next to where it stood, says so in one line, and does that once', () => {
    const ids = ['sunscar_founding_2', 'gloamwood_founding_1', 'amberveldt_founding_3', 'skerrow_founding_1', 'hollowdown_founding'], towns = ids.map((id) => town(id)), a = run({ towns, written: Object.fromEntries(ids.map((id) => [id, EARLIER])) });
    for (const t of towns) { const s = a.w.all.get(t.id)!.s; nearest(t, s, 'b61f596cd'); expect(s.built.some((b) => b.shut), t.id).toBe(false); expect(s.treasury).toBeCloseTo(t.treasury, -3); expect(a.said.filter((l) => l.includes(`(${t.id})`)), a.said.join('\n')).toHaveLength(1); }
    expect(a.said.find((l) => l.includes('sunscar_founding_2'))).toMatch(/\d+ of its buildings stand elsewhere now/); expect(a.said.find((l) => l.includes('(hollowdown_founding)'))).toMatch(/every building stands on its lot|stand elsewhere/);
    // It is written down at once, with where the lots lie now.
    const kept = new Map(a.saves.flatMap((c) => c.towns).map((t) => [t.id, t])); for (const id of ids) { const s = a.w.all.get(id)!.s; expect(kept.get(id)!.built).toEqual(s.built); expect(kept.get(id)!.lay).toEqual(layOf(s)); }
    // The next start finds everything where it is, whatever the clock says.
    const all = takeChanges(a.w, true).towns.filter((t) => ids.includes(t.id)).map((t) => JSON.parse(JSON.stringify({ ...t, keeps: undefined })) as SettlementState), b = run({ towns: all, written: Object.fromEntries(ids.map((id) => [id, LATER])) });
    for (const id of ids) { expect(b.w.all.get(id)!.s.built).toEqual(a.w.all.get(id)!.s.built); expect(b.w.all.get(id)!.s.works.map((q) => q.lot)).toEqual(a.w.all.get(id)!.s.works.map((q) => q.lot)); } expect(b.said).toEqual([]);
  }, 300_000);
  it('that was the one before this, goes by its lots there; and one that carries its own of today stays as it is', () => {
    const t = town('sunscar_founding_2'), a = run({ towns: [t], written: { [t.id]: LATER } }); nearest(t, a.w.all.get(t.id)!.s, '78691067d'); expect(a.said).toHaveLength(1);
    const own = { ...t, lay: layOf(seat(t)) }, b = run({ towns: [own], written: { [t.id]: LATER } }); expect(b.w.all.get(t.id)!.s.built).toEqual(t.built); expect(b.said).toEqual([]);
  }, 200_000);
  it('goes along when the ground itself has been moved, and not only its lots', () => {
    // Saved eighty metres away from where the land has its place today: the row still says the old spot, and its lots lay round that.
    const id = 'skerrow_founding_2', now = town(id), by = { x: 16, z: 76 }, lots = planOf(seat(now)).lots, lay = Object.fromEntries([...now.built, ...now.works].flatMap((b) => { const l = lots.find((q) => q.name === b.lot); return l ? [[b.lot, [Math.round(l.x + by.x), Math.round(l.z - by.z)] as [number, number]]] : []; }));
    const t: SettlementState = { ...now, x: now.x + by.x, z: now.z - by.z, lay }, a = run({ towns: [t], written: { [id]: LATER } }), s = a.w.all.get(id)!.s, taken = new Set<string>();
    expect([s.x, s.z]).toEqual([now.x, now.z]); expect(s.built.map((b) => b.kind)).toEqual(t.built.map((b) => b.kind)); expect(s.built.some((b) => b.shut)).toBe(false); expect(a.said).toHaveLength(1); expect(a.said[0]).toMatch(/stand elsewhere now/);
    [...t.built, ...t.works].forEach((b, i) => { const to = [...s.built, ...s.works][i]!, from = lay[b.lot]; if (!from) return; const m = (l: { x: number; z: number }): number => Math.hypot(l.x - from[0], l.z - from[1]), mine = lots.find((l) => l.name === to.lot)!; for (const l of lots) if (l.kind === mine.kind && l.from <= 7 && !taken.has(l.name)) expect(m(mine), b.kind).toBeLessThanOrEqual(m(l) + 1.5); taken.add(to.lot); });
    const b = run({ towns: [JSON.parse(JSON.stringify({ ...s, keeps: undefined, x: t.x, z: t.z })) as SettlementState], written: { [id]: LATER } }); expect(b.said).toEqual([]); expect(b.w.all.get(id)!.s.built).toEqual(s.built);
  }, 200_000);
  it('founded by charter, keeps the lots of its names, for nobody knows where they lay', () => {
    const site = foundingSites().find((s) => s.id === 'sunscar_founding_2')!, t: SettlementState = { ...town('sunscar_founding_2'), id: 'c_test', origin: 'charter', x: site.x, z: site.z }, a = run({ towns: [t], written: { c_test: EARLIER } });
    expect(a.w.all.get('c_test')!.s.built.filter((b) => !b.shut).map((b) => b.lot)).toEqual(t.built.map((b) => b.lot)); expect(a.said[0]).toMatch(/keeps the lot of its name/);
  }, 200_000);
  it('loses nothing when there are fewer lots than buildings: a larger lot will do, and then the steward is told', () => {
    // At this size there are six lots for a house and one for a hall; seven houses have been built and no hall, as if the land had taken a lot.
    const s = seat(town('sunscar_founding_2', 5, [...FULL.filter(([k]) => k !== 'guildhall' && k !== 'seat')])), lots = planOf(s).lots, was = lotsOn('b61f596cd', s.id)!; s.peak = 5;
    const open = (k: string): number => lots.filter((l) => l.kind === k && l.from <= 5).length, houses = [...s.built, ...s.works].filter((b) => BUILDINGS[b.kind].lot === 'm').length; expect(houses).toBeGreaterThan(open('m'));
    const kinds = s.built.map((b) => b.kind), out = moveAlong(s, (n) => was.get(n) ?? null); expect(s.built.map((b) => b.kind)).toEqual(kinds); expect(s.works).toHaveLength(1);
    const on = [...s.built, ...s.works].filter((b) => BUILDINGS[b.kind].lot === 'm').map((b) => lots.find((l) => l.name === b.lot)?.kind ?? 'none'); expect(on.filter((k) => k === 'm')).toHaveLength(open('m')); expect(on.filter((k) => k === 'l').length + on.filter((k) => k === 'none').length).toBe(houses - open('m')); expect(on).toContain('l');
    // Whoever has no ground is shut and waits, with the spot kept where it stood.
    for (const b of s.built) if (b.lot.startsWith('-')) { expect(b.shut).toBe(true); expect(s.lay![b.lot]).toBeDefined(); } expect(out.filter((q) => q.m === null)).toHaveLength([...s.built, ...s.works].filter((b) => b.lot.startsWith('-')).length);
    // Twice is once: from what is written down now nobody moves again.
    const lay = s.lay!, first = JSON.stringify([s.built, s.works]); expect(moveAlong(s, (n) => (lay[n] ? { x: lay[n][0], z: lay[n][1] } : null)).filter((q) => q.m !== null)).toEqual([]); expect(JSON.stringify([s.built, s.works])).toBe(first);
  });
});
