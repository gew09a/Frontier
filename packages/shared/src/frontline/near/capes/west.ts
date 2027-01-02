import { contHeight, contRoadDistance } from '../../../continent/index.ts';
import { atan2, cos, hypot, sin } from '../../../exact.ts';
import type { Structure } from '../../../frontier/layout.ts';
import { mulberry32 } from '../../../rng.ts';
import { neighborHere, onNear } from '../here.ts';

/**
 * The Western Cape when the sea has gone a mile out: more than a hundred ships on the sand, from boats for two to one with three masts, as they have lain there for a hundred years; and the port whose houses are hulls turned over. Nought of the
 * zone lies at `WEST_AT` on the map of the coast. Where each ship lies is worked out from the ground, the same on both sides; what they look like is the page's affair (client render/frontline/capes/west.ts).
 */
export const WEST_AT = [-5120, -4800] as const;
export type Hulk = 'dinghy' | 'smack' | 'cog' | 'brig' | 'great';
/** Length, half the breadth, from keel to rail: as the page draws them (ships.ts). */
export const HULKS: Readonly<Record<Hulk, readonly [length: number, half: number, deep: number]>> = { dinghy: [5.6, 1.05, 0.95], smack: [13, 2.3, 2.5], cog: [25, 4.4, 5.2], brig: [40, 6, 7.6], great: [66, 9.2, 12] };
/** One ship, or one half of her: which part of her length, where the middle of that part is, how it has come to lie. */
export interface Part { readonly from: number; readonly to: number; readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly heel: number; readonly pitch: number }
export interface Wreck { readonly id: number; readonly kind: Hulk; readonly size: number; readonly x: number; readonly z: number; readonly seed: number; /** How much of her sides is gone, and of what stood on her. */ readonly strip: number; readonly holes: number; readonly rig: number; readonly parts: readonly Part[]; /** Only ribs are left: one walks through her. */ readonly bones: boolean; /** Keel to the sky. */ readonly over: boolean }
/** Where she stands upright on the reef before the island: larger than any other, and hardly touched. */
export const KING = { x: -2085, z: 1085, yaw: 0.62, size: 1.42 } as const;
/** And one the great flood has left on a hill, seen from the whole of the shore: nobody knows how high the water stood. */
export const HIGH_AND_DRY = { x: -985, z: 372, yaw: 0.2, size: 1.55 } as const;
/** And those one walks between: a lane of them on the way to the island, and round the pool behind the king's. What, x, z, yaw, size, and how she lies (see `put`). */
const LANE: readonly (readonly [Hulk, x: number, z: number, yaw: number, size: number, how: number])[] = [
  ['brig', -2241, 1116, 1.3, 1.1, 0.7], ['great', -2290, 1098, 1.14, 1.05, 0.3], ['cog', -2222, 1082, 1.1, 1.15, 0.9], ['great', -2268, 1064, 1.34, 1.0, 0.1], ['brig', -2330, 1052, 4.3, 1.2, 0.6], ['dinghy', -2212, 1104, 0.5, 1, 0.7],
  ['brig', -2016, 1212, 0.2, 1.15, 0.12], ['dinghy', -1966, 1186, 0.9, 1.1, 0.7], ['smack', -1998, 1152, 2.4, 1.2, 0.3], ['cog', -2004, 1262, 1.0, 1.1, 0.6],
];
export const PORT = { x: -1775, z: 815 } as const;
/** The sand: circles in which ships lie, and how many tries each gets. */
const SAND: readonly (readonly [x: number, z: number, r: number])[] = [[-2450, 650, 560], [-2250, 1500, 620], [-2950, 1150, 520], [-1850, 1250, 340], [-2450, -150, 430], [-1900, 1950, 420]];
const MANY: readonly (readonly [Hulk, number])[] = [['great', 20], ['brig', 32], ['cog', 32], ['smack', 26], ['dinghy', 16]];
let here: { wrecks: readonly Wreck[]; houses: readonly HullHouse[]; lamps: readonly (readonly [number, number, number])[]; goods: readonly Structure[] } | null = null, listens = false;

function wrecks(): Wreck[] {
  const r = mulberry32(1883), out: Wreck[] = [], put = (kind: Hulk, x: number, z: number, yaw: number, size: number, how: number): void => {
    const [L0, B0, D0] = HULKS[kind], L = L0 * size, B = B0 * size, D = D0 * size, seed = out.length * 13 + 5, side = r() < 0.5 ? -1 : 1, ground = (a: number, b: number): number => Math.min(contHeight(a, b), contHeight(a + sin(yaw) * L * 0.3, b + cos(yaw) * L * 0.3), contHeight(a - sin(yaw) * L * 0.3, b - cos(yaw) * L * 0.3)), lie = (heel: number): number => 0.1 * D - Math.max(0, B * sin(Math.abs(heel)) * 0.62 - 0.1 * D), base = { id: out.length, kind, size, x, z, seed };
    const whole = (heel: number, pitch: number, sunk: number): Part[] => [{ from: 0, to: 1, x, y: ground(x, z) - sunk, z, yaw, heel: heel * side, pitch }];
    if (how < 0.24 && L > 20) {
      // Broken in two: each half has come to lie in its own way.
      const cut = 0.42 + r() * 0.16, gap = L * (0.05 + r() * 0.07), parts = [[0, cut, -1], [cut, 1, 1]].map(([from, to, s]): Part => { const mid = ((from! + to!) / 2 - 0.5) * L + s! * gap, off = (r() - 0.5) * B * 1.2, turned = yaw + (r() - 0.5) * 0.7, heel = (s! > 0 ? 0.15 : 0.42) + r() * 0.35, px = x + sin(yaw) * mid + cos(yaw) * off, pz = z + cos(yaw) * mid - sin(yaw) * off; return { from: from!, to: to!, x: px, y: ground(px, pz) - lie(heel), z: pz, yaw: turned, heel: heel * (r() < 0.75 ? side : -side), pitch: s! * (0.03 + r() * 0.1) }; });
      out.push({ ...base, strip: 0.12 + r() * 0.3, holes: 0.25 + r() * 0.35, rig: 0.25 + r() * 0.6, parts, bones: false, over: false });
    } else if (how < 0.44) out.push({ ...base, strip: 0.95, holes: 0.5, rig: 0, parts: whole(r() * 0.16, (r() - 0.5) * 0.05, D * 0.16), bones: true, over: false });
    else if (how < 0.53) out.push({ ...base, strip: 0.05 + r() * 0.2, holes: 0.3, rig: 0, parts: whole(0.1 + r() * 0.2, 0, -D * (kind === 'dinghy' ? 0.92 : 0.74)), bones: false, over: true });
    else if (how < 0.64 && L > 12) out.push({ ...base, strip: 0.15, holes: 0.35, rig: 0.5, parts: whole(0.2 + r() * 0.3, -(0.3 + r() * 0.28), L * 0.13 + D * 0.1), bones: false, over: false });
    else { const heel = how < 0.86 ? 0.35 + r() * 0.5 : 0.06 + r() * 0.14; out.push({ ...base, strip: r() * 0.3, holes: 0.1 + r() * 0.35, rig: 0.35 + r() * 0.75, parts: whole(heel, (r() - 0.5) * 0.06, lie(heel)), bones: false, over: false }); }
  };
  const [ox, oz] = WEST_AT; put('great', KING.x + ox, KING.z + oz, KING.yaw, KING.size, 0.99); put('great', HIGH_AND_DRY.x + ox, HIGH_AND_DRY.z + oz, HIGH_AND_DRY.yaw, HIGH_AND_DRY.size, 0.8); for (const [kind, x, z, yaw, size, how] of LANE) put(kind, x + ox, z + oz, yaw, size, how);
  for (const [kind, many] of MANY) for (let n = 0, tries = 0; n < many && tries < 4000; tries++) {
    const c = SAND[Math.floor(r() * SAND.length)]!, a = r() * 6.2832, d = Math.sqrt(r()) * c[2], x = ox + c[0] + sin(a) * d, z = oz + c[1] + cos(a) * d, yaw = r() * 6.2832, size = (kind === 'great' ? 1 : 0.9) + r() * 0.34, how = r(), L = HULKS[kind][0] * size; if (hypot(x - ox - PORT.x, z - oz - PORT.z) < 190 + L / 2 || hypot(x - ox - PIER.x - sin(PIER.yaw) * 50, z - oz - PIER.z - cos(PIER.yaw) * 50) < 62 + L / 2) continue;
    if (out.some((w) => hypot(w.x - x, w.z - z) < (HULKS[w.kind][0] * w.size + L) * 0.47 + 4)) continue; const y = contHeight(x, z); if (y < -0.55 || y > 1.9) continue;
    // All of her on the sand, no half in a runnel.
    const e = [0.45, -0.45].map((k) => contHeight(x + sin(yaw) * L * k, z + cos(yaw) * L * k)); if (e.some((v) => v < -1.3 || v > 3)) continue; put(kind, x, z, yaw, size, how); n++;
  }
  return out;
}
/** A house whose roof is a hull: keel to the sky, on walls of stone. */
export interface HullHouse { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly size: number; readonly big: boolean; readonly seed: number; readonly foot: number }
export const HULL_ROOF = { small: [17, 3.9], big: [27, 5.5] } as const;
/** Would a hull so long and half so wide, laid here, lie against this house? Asked along the middle of both. */
function touch(h: HullHouse, x: number, z: number, yaw: number, L: number, B: number): boolean {
  const [l, b] = HULL_ROOF[h.big ? 'big' : 'small'], room = b * h.size + B + 1.5; if (hypot(h.x - x, h.z - z) > (l * h.size + L) / 2 + 3) return false;
  for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const u = i * 0.24 * L, v = k * 0.24 * l * h.size; if (hypot(x + sin(yaw) * u - h.x - sin(h.yaw) * v, z + cos(yaw) * u - h.z - cos(h.yaw) * v) < room) return true; } return false;
}
function port(): { houses: HullHouse[]; lamps: [number, number, number][]; goods: Structure[] } {
  const r = mulberry32(77), houses: HullHouse[] = [], lamps: [number, number, number][] = [], goods: Structure[] = [], [ox, oz] = WEST_AT, road: readonly (readonly [number, number])[] = [[-1480, 700], [-1640, 790], [-1790, 870], [-1900, 960]];
  const toRoad = (x: number, z: number): number => { let d = Infinity; for (let i = 1; i < road.length; i++) { const [ax, az] = road[i - 1]!, [bx, bz] = road[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
  const LOOSE = ['fish_rack', 'barrels', 'crates', 'rowboat', 'drying_sail', 'fish_rack', 'log_pile', 'barrels', 'rowboat'] as const;
  for (let tries = 0; tries < 1500 && houses.length < 58; tries++) {
    const u = r(), i = Math.min(2, Math.floor(u * 3)), t = u * 3 - i, [ax, az] = road[i]!, [bx, bz] = road[i + 1]!, l = hypot(bx - ax, bz - az), s = r() < 0.5 ? -1 : 1, off = (11 + Math.floor(r() * 3) * 21 + r() * 4) * s, x = ax + (bx - ax) * t - ((bz - az) / l) * off, z = az + (bz - az) * t + ((bx - ax) / l) * off, big = r() < 0.3, [L, B] = HULL_ROOF[big ? 'big' : 'small'], size = 0.9 + r() * 0.25;
    // Her stern to the lane, as a house turns its gable to the street.
    const yaw = atan2(-((bz - az) / l) * s, ((bx - ax) / l) * s) + Math.PI + (r() - 0.5) * 0.36, mx = x, mz = z; if (toRoad(mx, mz) < (L * size) / 2 + 3.4 || houses.some((h) => touch(h, mx + ox, mz + oz, yaw, L * size, B * size))) continue;
    const c = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([p, q]) => contHeight(mx + ox + cos(yaw) * B * p! + sin(yaw) * L * 0.42 * q!, mz + oz - sin(yaw) * B * p! + cos(yaw) * L * 0.42 * q!)), low = Math.min(...c), top = Math.max(...c); if (low < 0.9 || top - low > 4.4) continue;
    houses.push({ x: mx + ox, y: (low + top) / 2 + 0.2, z: mz + oz, yaw, size, big, seed: Math.floor(r() * 1e6), foot: top - low + 1.4 });
    const side = r() < 0.5 ? -1 : 1, px = mx + ox - sin(yaw) * (L * size * 0.5 + 1.2) + cos(yaw) * side * (B + 0.6), pz = mz + oz - cos(yaw) * (L * size * 0.5 + 1.2) - sin(yaw) * side * (B + 0.6); if (toRoad(px - ox, pz - oz) < 3.6) continue; if (r() < 0.35) lamps.push([px, contHeight(px, pz), pz]); else goods.push({ kind: LOOSE[Math.floor(r() * LOOSE.length)]!, x: px, z: pz, yaw: yaw + r(), s: 1, seed: Math.floor(r() * 1e6) });
  }
  // Shepherds live the same way, each by himself on his hill.
  for (let tries = 0, n = 0; tries < 400 && n < 15; tries++) { const x = ox - 1950 + r() * 2300, z = oz - 2500 + r() * 5000, y = contHeight(x, z), yaw = r() * 6.28, size = 0.85 + r() * 0.2; if (y < 12 || y > 150 || hypot(x - ox - PORT.x, z - oz - PORT.z) < 420 || contRoadDistance(x, z) < 14 || hypot(x - ox - HIGH_AND_DRY.x, z - oz - HIGH_AND_DRY.z) < 90 || houses.slice(-n || houses.length).some((h) => hypot(h.x - x, h.z - z) < 260)) continue; const c = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([p, q]) => contHeight(x + cos(yaw) * 3.5 * p! + sin(yaw) * 7 * q!, z - sin(yaw) * 3.5 * p! + cos(yaw) * 7 * q!)), low = Math.min(...c), top = Math.max(...c); if (top - low > 2.6) continue; n++; houses.push({ x, y: (low + top) / 2 + 0.2, z, yaw, size, big: false, seed: Math.floor(r() * 1e6), foot: top - low + 1.4 }); }
  // Who holds it now.
  const vhar = (kind: Structure['kind'], x: number, z: number, yaw: number): void => { goods.push({ kind, x: x + ox, z: z + oz, yaw, s: 1, seed: goods.length }); };
  vhar('vhar_firetower', -1862, 905, 2.4); vhar('vhar_banner', -1890, 938, 2.2); vhar('vhar_banner', -1903, 922, 2.2); vhar('vhar_banner', -1502, 722, 5.2); vhar('vhar_banner', -1512, 704, 5.2); vhar('vhar_hide', -1850, 922, 2.2); vhar('vhar_cages', -1838, 912, 2.3); vhar('vhar_torch', -1896, 946, 2.2);
  return { houses, lamps, goods };
}
const all = () => { if (!listens) { listens = true; onNear((_t, n) => { if (n.id === 'westcape') here = null; }); } return here ??= { wrecks: wrecks(), ...port() }; };
/** None while the ground of the cape is not here. */
export const capeWrecks = (): readonly Wreck[] => (neighborHere('westcape') ? all().wrecks : []);
export const capePort = (): { readonly houses: readonly HullHouse[]; readonly lamps: readonly (readonly [number, number, number])[]; readonly goods: readonly Structure[] } => (neighborHere('westcape') ? all() : { houses: [], lamps: [], goods: [] });
/** The horn that once called everybody off the sand, on the head beside the port; and ships of the Vhar out where the water is. x, z, which way. */
export const HORN = { x: -1640, z: 905, yaw: 3.9 } as const;
export const OFF_SHORE: readonly (readonly [x: number, z: number, yaw: number])[] = [[-3720, 900, 2.1], [-3820, 1500, 0.5], [-3600, 250, 4.4]];
/** Old masts along the roads, so many metres from one to the next. */
export const WAY_MASTS = { apart: 105, off: 6.5, high: 15 } as const;
/** The pier the port once had its ships at: out over the sand from its last house, as long as half of it still stands. Its boards are floor for feet (boards.ts). */
export const PIER = { x: -1936, z: 1002, yaw: -0.92, long: 96, half: 1.9, up: 2.3 } as const;
