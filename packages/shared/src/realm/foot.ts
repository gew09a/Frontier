import { hypot } from '../exact.ts';
import { contHeight, contRoadDistance, rimAt, theLand, WATER_KINDS } from '../continent/index.ts';
import { CONTINENT_CLIMB, type RegionId } from '../continent/api.ts';
import { WALLED } from '../continent/walls.ts';
import { siteNamed, surveyOf, type Spot } from './ground.ts';
import { WALL } from '../world.ts';
import { SHAPED, SHUNNED } from './pins.ts';

/**
 * Where one gets to in a country on foot under the rule for walls: on ground steeper than 0.84 nobody gets higher, whichever way he goes
 * (movement.ts). Asked of the land itself, which is laid in triangles of two metres; so the walk goes from the middle of one square of two
 * metres to the next, and only over squares that are no wall. What one could only slide down to does not count: it has to be a way back as
 * well. For whoever lays a country out; it takes a second, and no game waits for it: what comes of it is baked. Where that is done by this
 * rule a tenth is kept to spare (SURE): nothing is laid behind a gap a hand wide.
 */
const CELL = 2, SURE = 0.9, SWIM = 1.3, BURNS = 0.15, ANKLE = 0.2, LAVA = WATER_KINDS.indexOf('lava'), SEA = WATER_KINDS.indexOf('sea');
export interface Foot { /** Can somebody from the country's town stand within so many metres of there? */ reach(x: number, z: number, within: number): boolean; /** One more place from which people set out: the far end of a basket's line. */ open(x: number, z: number): void; /** Rise over run of the land over a metre. */ steep(x: number, z: number): number; /** How many metres one walks from there, on foot; Infinity where one does not get. */ walk(from: Spot): (x: number, z: number) => number; /** A way there on foot, a point every two metres; null where there is none. */ way(from: Spot, to: Spot): Spot[] | null }

let known = new Map<string, Foot>(), knownFor: unknown = null;
export function onFoot(region: RegionId, from?: Spot): Foot {
  if (knownFor !== theLand()) { known = new Map(); knownFor = theLand(); }
  const key = `${region} ${from ? `${from.x} ${from.z}` : ''}`, was = known.get(key); if (was) return was;
  const wall = SHAPED.includes(region) ? WALL * SURE : WALL, s = surveyOf(region)!, x0 = s.minX - 160, z0 = s.minZ - 160, n = Math.ceil((Math.max(s.maxX - s.minX, s.maxZ - s.minZ) + 320) / CELL) + 1;
  // Corners of the squares; the middle of a square has the mean of its four corners, near enough.
  const height = new Float32Array(n * n), waterLevel = new Float32Array(n * n), waterKind = new Uint8Array(n * n), seen = new Uint8Array(n * n);
  theLand().sampleGrid!(x0, z0, CELL, n, { height, waterLevel, waterKind });
  const mid = (i: number): number => (height[i]! + height[i + 1]! + height[i + n]! + height[i + n + 1]!) / 4;
  const slope = (i: number): number => hypot(height[i + 1]! + height[i + n + 1]! - height[i]! - height[i + n]!, height[i + n]! + height[i + n + 1]! - height[i]! - height[i + 1]!) / (2 * CELL);
  const paved = (i: number): boolean => contRoadDistance(x0 + ((i % n) + 0.5) * CELL, z0 + (Math.floor(i / n) + 0.5) * CELL) <= 0;
  /** How high one goes there, NaN where nobody can. A road counts as level ground: over water it is a bridge. */
  const foot = (i: number): number => {
    const c = i % n, r = Math.floor(i / n); if (c < 1 || r < 1 || c >= n - 2 || r >= n - 2) return NaN;
    const h = mid(i), kind = waterKind[i]!, deep = kind ? waterLevel[i]! - h : 0;
    if (deep > BURNS && (kind === LAVA || deep > SWIM) && contRoadDistance(x0 + (c + 0.5) * CELL, z0 + (r + 0.5) * CELL) > 0) return kind === LAVA || kind === SEA ? NaN : waterLevel[i]! - SWIM;
    // In water over the ankles nobody slides, however the bed falls away.
    if (deep > ANKLE) return h;
    return slope(i) > wall && contRoadDistance(x0 + (c + 0.5) * CELL, z0 + (r + 0.5) * CELL) > 0 ? NaN : h;
  };
  const high = new Float32Array(n * n).fill(-9999), feet = (i: number): number => (high[i] === -9999 ? (high[i] = foot(i)) : high[i]!), at = (x: number, z: number): number => Math.floor((z - z0) / CELL) * n + Math.floor((x - x0) / CELL);
  const open = (x: number, z: number): void => {
    let start = -1, best = Infinity; const c = at(x, z);
    for (let k = -5; k <= 5; k++) for (let j = -5; j <= 5; j++) if (k * k + j * j < best && !Number.isNaN(feet(c + k * n + j))) { best = k * k + j * j; start = c + k * n + j; }
    if (start < 0 || seen[start]) return;
    const queue = [start]; seen[start] = 1;
    for (let i = queue.pop(); i !== undefined; i = queue.pop()) for (const q of [i - 1, i + 1, i - n, i + n]) if (!seen[q]) { const d = Math.abs(feet(q) - feet(i)); /* Out of the water one gets on to a ledge as one always has. */ if (d <= (waterKind[i] || waterKind[q] ? CONTINENT_CLIMB : wall) * CELL + 0.05 || (d <= WALL * CELL + 0.05 && paved(i) && paved(q))) { seen[q] = 1; queue.push(q); } }
  };
  const town = from ?? siteNamed(region, 'town')!;
  open(town.x, town.z);
  /** Fifths of a metre from there, by square; -1 where one does not get. */
  const NEXT = [[-1, 10, 0, 0], [1, 10, 0, 0], [-n, 10, 0, 0], [n, 10, 0, 0], [-n - 1, 14, -n, -1], [-n + 1, 14, -n, 1], [n - 1, 14, n, -1], [n + 1, 14, n, 1]] as const;
  const spread = (from: Spot): Int32Array => {
    // By rings of a fifth of a metre: straight on ten of them, across a corner fourteen, and across it only where both squares beside it are open. No more than fifteen rings are ever in use.
    const far = new Int32Array(n * n).fill(-1), rings: number[][] = Array.from({ length: 15 }, () => []); let start = -1, best = Infinity, left = 1; const c = at(from.x, from.z);
    for (let k = -5; k <= 5; k++) for (let j = -5; j <= 5; j++) if (k * k + j * j < best && seen[c + k * n + j]) { best = k * k + j * j; start = c + k * n + j; }
    if (start < 0) return far;
    far[start] = 0; rings[0]!.push(start);
    for (let d = 0; left > 0; d++) {
      const ring = rings[d % 15]!; left -= ring.length;
      for (const i of ring) { if (far[i] !== d) continue; for (const [o, l, p, q] of NEXT) { const to = i + o, v = d + l; if (!seen[to] || (l === 14 && !(seen[i + p] && seen[i + q])) || (far[to]! >= 0 && far[to]! <= v)) continue; far[to] = v; rings[v % 15]!.push(to); left++; } }
      ring.length = 0;
    }
    return far;
  };
  const walk = (from: Spot): ((x: number, z: number) => number) => {
    const far = spread(from);
    return (x, z) => { let m = Infinity; for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) { const v = far[at(x, z) + k * n + j]!; if (v >= 0 && v * 0.2 < m) m = v * 0.2; } return m; };
  };
  const way = (from: Spot, to: Spot): Spot[] | null => {
    const far = spread(from), c = at(to.x, to.z), out: Spot[] = [to]; let i = -1, best = Infinity;
    for (let k = -5; k <= 5; k++) for (let j = -5; j <= 5; j++) if (k * k + j * j < best && far[c + k * n + j]! >= 0) { best = k * k + j * j; i = c + k * n + j; }
    if (i < 0) return null;
    while (far[i]! > 0) {
      let to = -1, least = far[i]!; for (const q of [i - 1, i + 1, i - n, i + n, i - n - 1, i - n + 1, i + n - 1, i + n + 1]) if (far[q]! >= 0 && far[q]! < least && (Math.abs(q - i) === 1 || Math.abs(q - i) === n || (seen[q > i ? i + n : i - n] && seen[(q - i + n + 1) % n === 0 ? i - 1 : i + 1]))) { least = far[q]!; to = q; }
      if (to < 0) break; i = to; out.push({ x: x0 + ((i % n) + 0.5) * CELL, z: z0 + (Math.floor(i / n) + 0.5) * CELL });
    }
    return [...out, from].reverse();
  };
  const out: Foot = {
    open, walk, way,
    reach: (x, z, within) => { for (let dx = -within; dx <= within; dx += CELL / 2) for (let dz = -within; dz <= within; dz += CELL / 2) if (dx * dx + dz * dz <= within * within && seen[at(x + dx, z + dz)]) return true; return false; },
    steep: (x, z) => hypot(contHeight(x + 0.5, z) - contHeight(x - 0.5, z), contHeight(x, z + 0.5) - contHeight(x, z - 0.5)),
  };
  // Tens of megabytes each: whoever goes through all countries keeps the last few.
  if (known.size > 4) known.delete(known.keys().next().value!);
  known.set(key, out); return out;
}
/** Is the country laid out by the rule for walls, or are feet held to it there already? */
export const ruled = (region: RegionId): boolean => (SHAPED.includes(region) || WALLED[region] !== undefined) && theLand().sampleGrid !== undefined;
/** Metres round a spot that is shunned (pins.ts). */
const SHUN_M = 9;
/** Where a country is laid out by the rule, only what can be reached that way is ground for anything; elsewhere nobody asks yet. */
export const afootIn = (region: RegionId): ((x: number, z: number) => boolean) => { if (!SHAPED.includes(region) || !theLand().sampleGrid) return () => true; const f = onFoot(region), not = SHUNNED[region] ?? []; return (x, z) => f.reach(x, z, 1.5) && !not.some((s) => hypot(s[0] - x, s[1] - z) < SHUN_M) && !rimAt(x, z); };
