import { clamp, swell, swells } from '../../render/env/dungeon/world/dice.ts';
import type { Box3, Solid, V3 } from '../../render/env/dungeon/world/field.ts';
import { landHeight, landSlope, landWalk, type Land } from '../../render/env/dungeon/world/land.ts';
import { chancel, fallenBay, flank, front, hall, steep, type FrontPlan, type HallPlan } from '../../render/env/dungeon/world/hall.ts';
import { PANES, STONES, rubble } from '../../render/env/dungeon/world/gothic.ts';
import type { Lamp } from '../../render/env/dungeon/light.ts';
import type { Mason } from '../../render/env/dungeon/world/mason.ts';
import { groundPaint, ROCK_PAINTS, rockPaint, wetStone } from '../../render/env/dungeon/world/paint.ts';
import { bridge, parapet, pave } from '../../render/env/dungeon/world/pave.ts';
import type { Place } from '../../render/env/dungeon/world/place.ts';
import { ROCKS } from '../../render/env/dungeon/world/rock.ts';
import { dressedUp } from '../../render/env/dungeon/world/settle.ts';
import { frontSolid, hallSolid, placed } from '../../render/env/dungeon/world/solids.ts';
import { inPoly, landOf, type Way } from './shapes.ts';

/**
 * A trial scene, in no dungeon of the game: a hollow of 150 by 120 metres and 42 high under a hill, a stair down its east side, a bridge that
 * has lost an arch, black water, and a church that grows out of the rock on the far bank. Light comes through one hole.
 */
export const BOX: Box3 = { x0: -84, y0: -10, z0: -106, x1: 84, y1: 50, z1: 68 };
export const WATER = 0;
const OUTLINE = [[70, 58], [40, 60], [14, 48], [-18, 56], [-52, 50], [-72, 30], [-76, 2], [-66, -26], [-44, -48], [-26, -60], [22, -62], [44, -46], [66, -34], [75, -4], [72, 26]] as const;
export const HOLE = { x: -30, z: 2, r: 9 } as const;
const STAIR: Way = { line: [[66, 54, 18.5, 3], [56, 46, 18, 7], [49, 38, 18, 5.5], [58, 26, 15, 3.6], [63, 10, 11, 3.4], [61, -6, 7.5, 3.8], [52, -16, 5.2, 6.5]], falls: 3.2 };
const GALLERY: Way = { line: [[-28, -30, 4.6, 5], [-46, -28, 6, 3.6], [-60, -14, 10, 3.2], [-65, 4, 14, 3.2], [-60, 20, 16, 5]], falls: 3.4 };
const SPIT: Way = { line: [[-58, 44, 2.6, 5], [-44, 34, 0.7, 4], [-34, 26, -1.2, 3]], falls: 0.5 };
export const TERRACE = [[-31, -44], [-33, -24], [-20, -15], [-2, -13], [12, -17], [21, -24], [23, -44], [18, -62], [9.4, -63], [9.4, -97], [-17.4, -97], [-17.4, -63], [-26, -62]] as const;

export const LAND: Land = landOf(-84, -106, 84, 68, 1,
  (x, z) => { const s = inPoly(OUTLINE, x, z), deep = -7 + 4 * swell(x / 21, 0.5, z / 21, 5); return Math.min(5.5, Math.max(deep, 4.5 - s * 0.62 + 3 * (swells(x / 11, 0.5, z / 11, 6) - 0.5))); },
  [STAIR, GALLERY, SPIT],
  [{ shape: TERRACE, y: (_x, z) => (z > -34 ? 4.6 : z > -37 ? 4.6 + ((-34 - z) / 3) * 1.8 : 6.4), falls: 2.4 }]);

const ROOF = (x: number, z: number, s: number): number => { const t = clamp(s / 40), dome = Math.sqrt(1 - (1 - t) ** 2); return 9 + 33 * dome - 9 * swells(x / 24, 0.5, z / 24, 9) + 3; };
const smooth = (a: number, b: number, k: number): number => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return b + (a - b) * h - k * h * (1 - h); };

/** Metres of air: below zero in the hill. */
export const SMOOTH: Solid = (x, y, z) => {
  const s0 = inPoly(OUTLINE, x, z), s = s0 + 5 * (swell(x / 19, y / 26, z / 19, 3) - 0.45), roof = ROOF(x, z, s0);
  // Walls belly out half way up and come together above.
  let d = smooth(s + 2.2 * Math.sin(Math.max(0, y) * 0.16) - Math.max(0, y - 22) * 0.18, (roof - y) * 0.82, 7);
  // The way in, behind the ledge.
  const tx = x - 68, tz = z - 56, tunnel = Math.min(5.2 - Math.hypot((tx * 0.6 - tz * 0.8) * 1, Math.max(0, y - 19.5) * 0.85), 26 - Math.hypot(tx, tz));
  d = Math.max(d, tunnel);
  // The hole, and what it is worn to.
  const hr = HOLE.r + 0.22 * Math.max(0, 40 - y) + 3 * (swell(x / 5, y / 9, z / 5, 14) - 0.5);
  // It leans the way the light falls.
  if (y > 26) d = Math.max(d, Math.min(hr - Math.hypot(x - HOLE.x + (y - 40) * 0.63, z - HOLE.z - (y - 40) * 0.83), y - 26));
  // Room for the church, whose back lies in the rock.
  d = Math.max(d, Math.min(21 - Math.abs(x + 4), z + 60, -38 - z, 37 - y, y - 2), room(x, y, z));
  // Pillars the water has left.
  for (const [px, pz, r] of PILLARS) { const e = Math.hypot(x - px - 0.05 * y, z - pz) - r * (0.8 + 0.0011 * (y - 14) ** 2); if (e < d) d = e; }
  const ground = landHeight(LAND, x, z), lie = (y - ground) / Math.sqrt(1 + Math.min(4, landSlope(LAND, x, z)) ** 2);
  d = Math.min(d, lie);
  return d;
};
/** What the church needs for itself in the rock: its aisles, and higher up its nave. */
const room = (x: number, y: number, z: number): number => Math.min(z + 97, -44 - z, y - 2, Math.max(Math.min(13.1 - Math.abs(x + 4), 18 - y), Math.min(8.6 - Math.abs(x + 4), 35 - y)));
const PILLARS = [[2, 33, 4.4], [40, -36, 3.6], [-52, -4, 3.4]] as const;
/** Where people walk no stone may stand in the way, whatever the breaking of it did: air from under the ground to well over their heads. */
export const FREE: Solid = (x, y, z) => { const w = landWalk(LAND, x, z); const g = landHeight(LAND, x, z); return Math.max(Math.min(w + 0.3, y - g + 0.5, g + 4.4 - y), room(x, y, z) - 0.2); };

/** The church: where it stands, and its plan. */
export const CHURCH = { x: -4, y: 6.4, z: -42 } as const;
export const FRONT: FrontPlan = { wide: 34, tower: 8, up: [44, -25], body: 24.5, stone: STONES.ash, seed: 11, broken: [0.05, 0.22] };
export const NAVE: HallPlan = { bays: 6, bay: 8, half: 6.6, aisle: 5.6, arcade: 10.6, gallery: 15, spring: 16.4, top: 26.5, stone: STONES.ash, glass: PANES.cold!, low: PANES.warm!, seed: 5, fallen: [{ x: 1.5, z: -28, r: 5.2, walls: 14.5 }] };

const B0 = [47.5, -17] as const, B1 = [19.5, -27] as const, DECK = 5.0;
const over = (x: number, z: number): number => landHeight(LAND, x, z);
const FIRES: readonly (readonly [kind: 'brazier' | 'candles' | 'candle_stand', x: number, z: number])[] = [
  ['brazier', 52, 37], ['candles', 60.5, 28], ['candles', 55.4, 27.6], ['brazier', 65.2, 13], ['candles', 60, 4], ['brazier', 63.5, -7], ['candles', 57, -12], ['brazier', 50.5, -21.4], ['brazier', 22.5, -30], ['candles', 14, -21],
  ['brazier', -11.5, -37.6], ['brazier', 3.5, -37.6], ['candles', -14, -26], ['candles', -20, -20], ['candles', 6, -24], ['brazier', -31, -28], ['candles', -47, -26.5], ['brazier', -61.5, -14], ['candles', -66, 4], ['brazier', -61, 19],
  ...[0, 1, 2, 3, 4].flatMap((i): ['candle_stand' | 'candles', number, number][] => [['candle_stand', CHURCH.x - 5, CHURCH.z - 9 - i * 8], [i % 2 ? 'candles' : 'candle_stand', CHURCH.x + 5, CHURCH.z - 11 - i * 8]]), ['candles', -5, -88], ['candles', -2, -89], ['candles', -8, -88.5],
];
const SHINE = { brazier: { c: [1.0, 0.5, 0.18], k: 2.3, reach: 17, up: 1.4, flame: 1.3 }, candles: { c: [1.0, 0.64, 0.3], k: 1.3, reach: 9, up: 0.5, flame: 0.55 }, candle_stand: { c: [1.0, 0.64, 0.3], k: 1.6, reach: 13, up: 1.8, flame: 0.7 } } as const;
const lamp = (x: number, y: number, z: number, c: readonly number[], k: number, reach: number, flame = 0): Lamp => ({ x, y, z, r: c[0]! * k, g: c[1]! * k, b: c[2]! * k, reach, flame, room: '' });
const DAY = [0.66, 0.84, 0.95] as const, GLOW = [1.0, 0.55, 0.2] as const;
/** How the great light falls: through the hole and onto the steps before the church. */
const FALLS = { from: [HOLE.x, 43, HOLE.z], to: [-5, 5, -31] } as const, DIR: V3 = [FALLS.to[0] - FALLS.from[0], FALLS.to[1] - FALLS.from[1], FALLS.to[2] - FALLS.from[2]];

export function hollow(o: { cell: number; mirror: number; key: number }): Place {
  const wet = wetStone(over, WATER, 4), dry = wetStone(() => CHURCH.y, WATER, 6, 0.45), at = (m: Mason, job: () => void): void => m.at(CHURCH.x, CHURCH.y, CHURCH.z, 0, job), inner = (m: Mason, job: () => void): void => m.at(CHURCH.x, CHURCH.y, CHURCH.z - 4, 0, job), yaw = Math.atan2(-(B1[1] - B0[1]), B1[0] - B0[0]), long = Math.hypot(B1[0] - B0[0], B1[1] - B0[1]);
  const steps = STAIR.line.slice(1).map((p): [number, number] => [p[0], p[1]]);
  return {
    box: BOX, cell: o.cell, land: LAND,
    rock: { shape: SMOOTH, free: FREE, kind: ROCKS.vault, seed: 3, paint: rockPaint(ROCK_PAINTS.hollow, WATER, 2), floor: -2.5 },
    ground: groundPaint(WATER, 8, { stone: '#77736a', earth: '#5b5140', moss: '#4f5a35', wet: '#2b332f' }),
    water: { y: WATER, inside: (x, z) => inPoly(OUTLINE, x, z) > -3, mirror: o.mirror },
    solids: [{ solid: placed(hallSolid(NAVE), CHURCH.x, CHURCH.y, CHURCH.z - 4), box: { x0: -18, x1: 10, y0: 4, y1: 36, z0: -98, z1: -46 } }, { solid: placed(frontSolid(FRONT), CHURCH.x, CHURCH.y, CHURCH.z), box: { x0: -22, x1: 14, y0: 4, y1: 52, z0: -54, z1: -40 } }],
    built: [
      { name: 'front', paint: wet, lod: 60, make: (m) => at(m, () => front(m, FRONT)) },
      { name: 'nave', paint: dry, lod: 60, make: (m) => inner(m, () => { hall(m, NAVE); chancel(m, NAVE); fallenBay(m, NAVE, NAVE.fallen[0]!, 3); }) },
      { name: 'flanks', paint: wet, lod: 60, make: (m) => inner(m, () => { flank(m, NAVE, 1, 0, 2); flank(m, NAVE, -1, 0, 2); steep(m, NAVE, 0, 2); }) },
      { name: 'stair', paint: wet, make: (m) => { pave(m, steps, 2.7, over, { stone: STONES.ash, keep: 0.86, slab: 1.25, seed: 3 }); parapet(m, steps, 3.0, over, STONES.ash, 7, 1.05, 0.6); } },
      { name: 'court', paint: wet, make: (m) => { pave(m, [[-4, -13.5], [-4, -24], [-4, -33], [-4, -41.5]], (s) => (s > 24 ? 6.5 : 4.2 + s * 0.14), over, { stone: STONES.ash, keep: 0.8, slab: 1.5, seed: 9 }); pave(m, [[20, -27], [10, -26], [0, -26]], 2.6, over, { stone: STONES.ash, keep: 0.72, slab: 1.3, seed: 5 }); } },
      { name: 'floor', paint: dry, make: (m) => pave(m, [[-4, -45], [-4, -60], [-4, -75], [-4, -93]], 6.2, over, { stone: STONES.ash, keep: 0.93, slab: 1.6, seed: 12 }) },
      { name: 'bridge', paint: wetStone((x, z) => Math.min(over(x, z), -4), WATER, 5), make: (m) => m.at(B0[0], DECK, B0[1], yaw, () => bridge(m, { long, half: 2.4, foot: 11, arches: 3, fallen: 1, planks: true, stone: STONES.ash, seed: 21 })) },
      { name: 'fallen', paint: wet, make: (m) => { rubble(m, 14, -39.5, over, 5, 1.8, STONES.ash, 31); rubble(m, 34, -22, () => -1.6, 4.5, 1.6, STONES.ash, 33); rubble(m, -25, -41, over, 3, 1, STONES.ash, 35); } },
    ],
    things: function* (light) { yield 0; return FIRES.map(([kind, x, z], i) => dressedUp({ kind, x, y: over(x, z) + 0.03, z, yaw: i * 1.7, v: i % 2 }, light)); },
    lamps: [
      ...FIRES.map(([kind, x, z]) => { const s = SHINE[kind]; return lamp(x, over(x, z) + s.up, z, s.c, s.k, s.reach, s.flame); }),
      // The hole, what comes back from where its light lands, and what the church lets out.
      lamp(HOLE.x, 37, HOLE.z, DAY, 3.4, 100), lamp(-5, 8.5, -30, DAY, 3.0, 60), lamp(-4, 11, -39, GLOW, 1.5, 24), lamp(-4, 25, -39.5, GLOW, 0.9, 16), lamp(CHURCH.x + 1.5, CHURCH.y + 27, CHURCH.z - 32, DAY, 2.4, 50), lamp(CHURCH.x, CHURCH.y + 7, CHURCH.z - 20, GLOW, 0.8, 30), lamp(CHURCH.x, CHURCH.y + 7, CHURCH.z - 46, GLOW, 1.6, 30),
    ],
    air: (_x, y, z, a) => { const k = 0.75 + 0.35 * Math.min(1, Math.max(0, y / 32)), in0 = z < -46 ? 0.8 : 1; a[0] = 0.40 * k * in0; a[1] = 0.48 * k * in0; a[2] = 0.54 * k * in0; a[3] = 0.25 * k; a[4] = 0.32 * k; a[5] = 0.375 * k; a[6] = 0.20 * k; a[7] = 0.27 * k; a[8] = 0.29 * k; },
    key: { dir: DIR, hue: [3.0, 3.4, 3.45], mid: [-16, 18, -16], half: 46, size: o.key, shaft: { from: FALLS.from, to: [FALLS.from[0] + DIR[0] * 1.12, FALLS.from[1] + DIR[1] * 1.12, FALLS.from[2] + DIR[2] * 1.12], radius: 11.5, hue: [0.42, 0.52, 0.56], thick: 0.06, steps: 16 } },
    haze: { hue: '#4d646d', thick: 0.0058, low: 0.010, thins: 0.16, top: 2, glow: { dir: [-86, 10, -70], hue: '#87a3a6', much: 0.85 } },
  };
}
