import { describe, expect, it } from 'vitest';
import { VALE_KEEPERS, VALE_STRUCTURES, besideRoads, clips, courses, doorsOf, doorsToRoads, gatesInWalls, hasDoor, inRoads, lonePieces, onGround, onWater, roomOf, valeRoadDistance, type Drawn, type Ground, type Model, type Structure } from '@frontier/shared';
import { valeDrawn, valeTroubles } from '../src/render/env/vale/sense.ts';

/** A box standing on the ground: half as wide, as high, half as deep. */
const box = (hx: number, h: number, hz: number, y0 = 0): Model => { const p: number[] = []; for (const y of [y0, h]) for (const [x, z] of [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]] as const) p.push(x, y, z); return { p, f: [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7] }; };
const thing = (kind: string, model: Model, x: number, z: number, yaw = 0, y = 0): Drawn => ({ kind, x, y, z, yaw, sx: 1, sy: 1, sz: 1, model });
/** Level land, a road four metres wide along x = 0, a lake beyond x = 20. */
const land: Ground = { height: (x) => (x > 20 ? -1.5 : 0), walk: (x) => (x > 20 ? -1.5 : 0), road: (x) => Math.abs(x) - 2, water: (x) => (x > 20 ? -0.2 : null) };
const rules = (l: readonly { rule: string }[]): string[] => [...new Set(l.map((t) => t.rule))];

describe('common sense', () => {
  it('keeps roads free, as high as a rider, and half a metre beside them', () => {
    const crate = box(0.5, 1, 0.5);
    expect(rules(inRoads([thing('crates', crate, 1.5, 0)], land))).toEqual(['road']);
    expect(rules(inRoads([thing('crates', crate, 2.8, 0)], land))).toEqual(['road']);
    expect(inRoads([thing('crates', crate, 3.2, 0), thing('awning', box(3, 4, 3, 2.9), 0, 5), thing('rails', crate, 0, 9)], land)).toEqual([]);
    // Whoever lays things out does not have to look: they step back by themselves, and a fence has a gap where the road is.
    const lay = (kind: Structure['kind'], x: number): Structure => ({ kind, x, z: 0, yaw: 0, s: 1, seed: 1 });
    const [moved] = besideRoads([lay('crates', 1)], land.road); expect(moved!.x).toBeGreaterThan(3); expect(besideRoads([lay('fence', 0)], land.road)).toEqual([]);
  });
  it('wants a house to stand back from the road, with its door to it, and a gate where a road goes through a wall', () => {
    const house = box(3, 4, 2.5);
    expect(rules(inRoads([thing('cottage', house, 5.2, 0)], land))).toEqual(['house']); expect(inRoads([thing('cottage', house, 7, 0)], land)).toEqual([]);
    expect(doorsToRoads([thing('cottage', house, 7, 0, -Math.PI / 2)], land)).toEqual([]); expect(rules(doorsToRoads([thing('cottage', house, 7, 0, Math.PI / 2)], land))).toEqual(['door']);
    const wall = box(3, 3, 0.3), way = [{ points: [{ x: 0, z: -9 }, { x: 0, z: 9 }] }], both = [thing('palisade', wall, -6, 0), thing('palisade', wall, 6, 0)];
    expect(rules(gatesInWalls(both, way))).toEqual(['gate']); expect(gatesInWalls([...both, thing('palisade_gate', box(3, 5, 0.4, 4), 0, 0)], way)).toEqual([]);
  });
  it('has docks and boats in the water, and nothing else', () => {
    const planks = box(3, 0.7, 1, -2.4), boat = box(1, 0.6, 2, -0.2);
    expect(onWater([thing('dock', planks, 23, 0), thing('rowboat', boat, 30, 0, 0, -0.2)], land)).toEqual([]);
    expect(rules(onWater([thing('dock', planks, 0, 0), thing('rowboat', boat, 5, 0)], land))).toEqual(['dry']); expect(rules(onWater([thing('cottage', box(3, 4, 3, -2), 30, 0, 0, -1.5)], land))).toEqual(['wet']);
  });
  it('lets a brook run from its spring into the lake, downhill and between its banks', () => {
    const points = (...l: [number, number][]) => l.map(([x, y]) => ({ x, z: 0, y })), o = { spring: (x: number) => x < 1, still: (x: number) => (x > 20 ? -0.2 : null), edge: () => false, into: { x: 60, z: 0 } }, bed: Ground = { ...land, height: (_x, z) => (Math.abs(z) < 2 ? -9 : 9) };
    expect(courses([{ name: 'b', half: 2, points: points([0, 3], [10, 1], [21, -0.2]) }], bed, o)).toEqual([]);
    for (const way of [points([0, 3], [10, 1]), points([5, 3], [21, -0.2]), points([0, 1], [10, 2], [21, -0.2])]) expect(rules(courses([{ name: 'b', half: 2, points: way }], bed, o))).toEqual(['river']);
    // A pool at its end that the lake does not reach.
    const pool: Ground = { ...bed, height: (x, z) => (x > 23 && x < 30 ? 1 : bed.height(x, z) > 0 ? 9 : -0.7), water: (x) => (x > 23 && x < 30 ? null : land.water(x, 0)) };
    expect(rules(courses([{ name: 'b', half: 2, points: points([0, 3], [10, 1], [21, -0.2]) }], pool, o))).toEqual(['river']);
  });
  it('lets nothing run into anything, hang in the air or sink in', () => {
    const crate = box(0.5, 1, 0.5);
    expect(rules(clips([thing('crates', crate, 0, 0), thing('barrels', crate, 0.6, 0)]))).toEqual(['clip']); expect(clips([thing('crates', crate, 0, 0), thing('barrels', crate, 0.8, 0), thing('palisade', crate, 5, 0), thing('palisade_gate', crate, 5.2, 0)])).toEqual([]);
    expect(onGround([thing('crates', crate, 0, 0)], land)).toEqual([]); expect(rules(onGround([thing('crates', crate, 0, 0, 0, 0.3)], land))).toEqual(['floats']); expect(rules(onGround([thing('crates', crate, 0, 0, 0, -0.5)], land))).toEqual(['sunk']);
  });
  it('has no fence of a single piece', () => {
    const piece = (x: number): Structure => ({ kind: 'fence', x, z: 0, yaw: 0, s: 1, seed: 1 });
    expect(lonePieces([piece(0), piece(4), piece(30)]).map((s) => s.x)).toEqual([30]);
  });
  it('opens a door for somebody behind it, and hangs a sign only where one can buy', () => {
    const at = (kind: Structure['kind'], x: number): Structure => ({ kind, x, z: 0, yaw: 0, s: 1, seed: 1 }), town = [at('smithy', 0), at('cottage', 20), at('cottage', 40), at('cottage', 60), at('cottage', 80), at('cottage', 100), at('inn', 130)];
    const d = doorsOf(town, [{ x: 0, z: 5, sign: 'weapons' }, { x: 41, z: 5, sign: 'fish' }], () => 'town');
    expect([...d.signs].map(([s, q]) => `${s.x} ${q}`)).toEqual(['0 weapons', '40 fish']); expect(d.open.has(town[2]!)).toBe(true); expect(d.open.has(town[6]!)).toBe(true); expect(town.filter((s) => d.open.has(s)).length).toBeLessThan(6);
  });
});

describe('Briarvale makes sense', () => {
  it('in every rule there is', () => {
    expect(valeTroubles(valeDrawn()).map((t) => `${t.rule}: ${t.what} at ${t.x.toFixed(0)}, ${t.z.toFixed(0)} ${t.say}`)).toEqual([]);
  }, 400_000);
  it('has most of its doors shut, a sign over every merchant\'s, and behind every sign somebody who sells', () => {
    const houses = VALE_STRUCTURES.filter((s) => hasDoor(s.kind) && s.kind !== 'burnt_frame'), signs = VALE_STRUCTURES.filter((s) => s.sign);
    expect(houses.filter((s) => roomOf(s)).length).toBeLessThan(houses.length * 0.62);
    for (const k of VALE_KEEPERS) if (k.sign) expect(signs.filter((s) => s.sign === k.sign && Math.hypot(s.x - k.x, s.z - k.z) < 13), k.sign).toHaveLength(1);
    expect(signs).toHaveLength(VALE_KEEPERS.filter((k) => k.sign).length); for (const s of signs) { expect(roomOf(s), s.kind).not.toBeNull(); expect(valeRoadDistance(s.x, s.z)).toBeGreaterThan(1.5); }
  });
});
