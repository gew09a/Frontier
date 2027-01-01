import { contHeight, contRoadDistance, waterAt } from '../../../continent/index.ts';
import type { Structure, StructureKind } from '../../../frontier/layout.ts';
import { mulberry32 } from '../../../rng.ts';
import { MOORS_SEATS } from './moorsLaid.ts';
import { before, seatClears, seatSolids, type Put, type Seat, type Sights } from './types.ts';

/**
 * The Western Moors: seven stone giants, buried to the waist, by which everybody finds his way. Each has another bearing (scripts/worldgen/sculpt/sitters.py), from nearly everywhere one sees at least one of them, and nothing else
 * stands up out of this land. Where they sit: SEATS in scripts/worldgen/sculpt/seat.py. Between them stones in long rows, never in a ring, and long low houses in the lee of an arm. The Vhar have put the first giant in chains.
 */
export const SITTERS: readonly Seat[] = MOORS_SEATS;
const of = (id: string): Seat => SITTERS.find((s) => s.id === id)!;

/** The houses before the chest of the first giant: metres to his left and before him, and how they are turned towards him. Look 3: burnt out. */
const HOUSES: readonly (readonly [left: number, ahead: number, turned: number, look: number])[] = [[-14, 30, 2, 0], [13, 31, -4, 1], [-3, 46, 3, 2], [25, 52, 76, 0], [-26, 50, 104, 1], [-15, 66, -14, 3], [66, 14, 78, 2], [72, 44, 97, 0], [-72, 36, 100, 1], [-66, 6, 84, 2], [44, 84, 24, 1], [-50, 84, -20, 0]];
export interface MoorHouse extends Put { readonly look: number }
/** Where people and carts have trodden the heather away round the houses, and out to the road: metres to his left and before him, how wide. */
const TRODDEN: readonly (readonly [left: number, ahead: number, r: number])[] = [[-2, 38, 15], [14, 44, 11], [-18, 41, 10], [8, 58, 13], [-6, 72, 13], [3, 88, 10], [-5, 100, 8], [-9, 112, 9], [-13, 125, 11], [-20, 139, 9], [56, 28, 8], [60, 46, 7], [-58, 24, 8], [-60, 40, 7], [38, 72, 8], [-36, 74, 8]];
export const moorYards = (): { x: number; z: number; r: number }[] => TRODDEN.map(([l, a, r]) => ({ ...before(of('watcher'), l, a), r }));
/** Half as long and half as deep as such a house is, metres. */
export const MOOR_HOUSE = { hx: 8.3, hz: 3.5 } as const;
export const moorHouses = (): MoorHouse[] => { const g = of('watcher'); return HOUSES.map(([l, a, t, look], i) => ({ ...before(g, l, a), yaw: g.yaw + (t * Math.PI) / 180, s: 1.36 + 0.07 * ((i * 7) % 4 - 1.5), seed: i * 97 + 5, look })); };

/** Rows of standing stones: a line over the moor, how far beside it, how far apart, and how high the least and the highest of them. Along the road they stand on both sides of it, all the way to the giant with the raised arm. */
const ROWS: readonly { readonly line: readonly (readonly [number, number])[]; readonly beside: readonly number[]; readonly every: number; readonly high: readonly [number, number] }[] = [
  { line: [[-640, 1740], [-500, 1500], [-180, 1330], [150, 1150], [420, 1100], [690, 1050]], beside: [-11, 11.5], every: 13, high: [2.4, 6.2] },
  { line: [[300, -520], [120, -720], [-40, -960], [-240, -1130]], beside: [-30, -42, -54], every: 15, high: [2.0, 5.4] },
  { line: [[1180, 120], [1360, 60], [1540, -20]], beside: [-14, 0, 14], every: 12, high: [1.8, 4.6] },
  { line: [[-960, 420], [-780, 330], [-640, 120]], beside: [0, 13], every: 14, high: [2.2, 5.0] },
];
const AT = { x: 3520, z: -4800 };
export function moorStones(): Put[] {
  const out: Put[] = [];
  for (const [k, row] of ROWS.entries()) {
    const r = mulberry32(k * 1009 + 71);
    for (const side of row.beside) for (let i = 1; i < row.line.length; i++) {
      const [ax, az] = row.line[i - 1]!, [bx, bz] = row.line[i]!, l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l;
      for (let m = row.every / 2; m < l; m += row.every) {
        const t = (m + (r() - 0.5) * 3.4) / l, off = side + (r() - 0.5) * 2.4, lost = r(), tall = r(), turn = r(), x = AT.x + ax + (bx - ax) * t + nx * off, z = AT.z + az + (bz - az) * t + nz * off;
        if (lost < 0.13 || contRoadDistance(x, z) < 5.5 || waterAt(x, z) || Math.hypot(contHeight(x + 3, z) - contHeight(x - 3, z), contHeight(x, z + 3) - contHeight(x, z - 3)) > 3) continue;
        out.push({ x, z, yaw: Math.atan2(nx, nz) + (turn - 0.5) * 0.7, s: row.high[0] + (row.high[1] - row.high[0]) * tall * tall, seed: Math.floor(turn * 1e6) });
      }
    }
  }
  return out;
}

/** Where wild horses run: round after round, in metres of the zone's own grid. Smooth ground, clear of water and of everything that stands. */
export const MOOR_HERDS: readonly { readonly way: readonly (readonly [number, number])[]; readonly many: number; readonly speed: number }[] = [
  { way: [[-420, 1790], [-250, 1580], [-420, 1230], [-900, 1250], [-1150, 1500], [-1080, 1800], [-780, 1850]], many: 22, speed: 10.5 },
  { way: [[420, -120], [700, -420], [480, -1250], [180, -1500], [-260, -900], [-130, -380], [150, -60]], many: 28, speed: 11 },
];
export const MOOR_AT = AT;

/** Of the Vhar: banners where the road comes out of the pass and under the first giant, stakes, fires, cages. Metres to his left, before him, turned. */
const THEIRS: readonly (readonly [StructureKind, number, number, number])[] = [
  ['vhar_banner', -16, 84, 180], ['vhar_banner', 16, 86, 180], ['vhar_torch', -8, 84, 0], ['vhar_torch', 9, 85, 0], ['vhar_mast', 46, 62, 200], ['vhar_mast', -47, 62, 160], ['vhar_mask', 30, 78, 185], ['vhar_mask', -30, 77, 175], ['vhar_cages', 36, 66, 240], ['vhar_shackles', -36, 64, 150],
  ['vhar_spikes', 24, 84, 180], ['vhar_spikes', -24, 83, 180], ['vhar_pyre', 8, 74, 0], ['campfire', 11, 42, 0], ['campfire', -18, 42, 0], ['campfire', 60, 30, 0], ['campfire', -58, 22, 0], ['vhar_burnt_banner', -20, 70, 170], ['cart', 34, 60, 40], ['log_pile', -19, 56, 80],
];
/** Pens of loose stone beside the houses: from corner to corner, with a gap. */
const PENS: readonly (readonly (readonly [number, number])[])[] = [[[76, 52], [100, 48], [104, 74], [78, 78], [76, 58]], [[-78, 44], [-104, 40], [-110, 70], [-82, 74], [-79, 52]], [[24, 96], [60, 92], [64, 118], [30, 122]]];
function houseAndYard(): Structure[] {
  const g = of('watcher'), turned = (d: number): number => g.yaw + (d * Math.PI) / 180, out: Structure[] = THEIRS.map(([kind, l, a, t], i) => ({ kind, ...before(g, l, a), yaw: turned(t), s: 1, seed: i * 31 + 7 })), PIECE = 3.9;
  for (const pen of PENS) for (let i = 1; i < pen.length; i++) { const a = before(g, ...pen[i - 1]!), b = before(g, ...pen[i]!), l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / PIECE)); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; out.push({ kind: 'low_wall', x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(-(b.z - a.z), b.x - a.x), s: 1, seed: i * 50 + q }); } }
  // Where the road comes out of the pass.
  for (const [x, z, yaw] of [[-774, 1985, 20], [-748, 1990, 20], [-690, 1830, 60]] as const) out.push({ kind: 'vhar_banner', x: AT.x + x, z: AT.z + z, yaw: (yaw * Math.PI) / 180, s: 1, seed: x & 255 });
  return out;
}
export function moorSights(): Sights {
  const houses = moorHouses(), stones = moorStones(), yard = houseAndYard();
  return {
    structures: yard, clears: [...SITTERS.flatMap(seatClears), ...houses.map(({ x, z }) => ({ x, z, r: 12.5 })), ...yard.map(({ x, z }) => ({ x, z, r: 2.5 })), ...stones.map(({ x, z }) => ({ x, z, r: 2 }))],
    solids: [...SITTERS.flatMap((s) => seatSolids(s)), ...houses.map((h) => ({ k: 'box' as const, x: h.x, z: h.z, hx: MOOR_HOUSE.hx * h.s, hz: MOOR_HOUSE.hz * h.s, yaw: h.yaw, h: 6 })), ...stones.map((q) => ({ k: 'circle' as const, x: q.x, z: q.z, r: 0.30 + 0.16 * q.s, h: q.s }))],
  };
}
