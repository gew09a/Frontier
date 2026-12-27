import { CONTINENT_CLIMB, type RegionId } from '../continent/api.ts';
import { contHeight, contRoadDistance, theLand, waterAt } from '../continent/index.ts';
import { SPOTS } from '../finds/spots.ts';
import { onFoot } from './foot.ts';
import { SHAPED } from './pins.ts';
import { surveyOf, type Spot } from './ground.ts';

/** Where one can get to on one's own feet from a point, and by swimming a river, on a grid over a whole region. For the validator: it takes a second or two. */
/** Deeper than this one swims, on the surface. */
const SWIM = 1.3;
export const REACH_CELL = 4;
export function walkFrom(region: RegionId, from: Spot): (x: number, z: number, within: number) => boolean {
  // Where the land is laid out by the rule for walls, the finer walk that knows it. Where only feet are held to it, tests/integration/reach.test.ts says who gets where.
  if (SHAPED.includes(region) && theLand().sampleGrid) return onFoot(region, from).reach;
  const s = surveyOf(region)!, m = 160, x0 = s.minX - m, z0 = s.minZ - m, w = Math.ceil((s.maxX - s.minX + 2 * m) / REACH_CELL), h = Math.ceil((s.maxZ - s.minZ + 2 * m) / REACH_CELL);
  // Asked for as the walk gets there: half of the square is some other country, or the sea. NaN: not asked yet.
  const high = new Float32Array(w * h).fill(NaN), seen = new Uint8Array(w * h), at = (x: number, z: number): number => Math.floor((z - z0) / REACH_CELL) * w + Math.floor((x - x0) / REACH_CELL);
  const ground = (i: number): number => {
    if (Number.isNaN(high[i]!)) { const x = x0 + ((i % w) + 0.5) * REACH_CELL, z = z0 + (Math.floor(i / w) + 0.5) * REACH_CELL; const wet = waterAt(x, z); high[i] = !wet || wet.depth <= SWIM || contRoadDistance(x, z) <= 0 ? contHeight(x, z) : wet.kind === 'lava' || wet.kind === 'sea' ? Infinity : wet.level - SWIM; }
    return high[i]!;
  };
  const up = CONTINENT_CLIMB * 0.95 * REACH_CELL, queue = [at(from.x, from.z)];
  seen[queue[0]!] = 1;
  for (let i = queue.pop(); i !== undefined; i = queue.pop()) {
    const c = i % w;
    for (const n of [c > 0 ? i - 1 : -1, c < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (n < 0 || n >= seen.length || seen[n]) continue;
      const d = ground(n) - ground(i);
      // Both ways: what one can only fall into is a trap, not a place.
      if (Math.abs(d) <= up) { seen[n] = 1; queue.push(n); }
    }
  }
  return (x, z, within) => {
    for (let dx = -within; dx <= within; dx += REACH_CELL / 2) for (let dz = -within; dz <= within; dz += REACH_CELL / 2) { const i = at(x + dx, z + dz); if (dx * dx + dz * dz <= within * within && seen[i]) return true; }
    return false;
  };
}

/** The same, and over the chasms in a basket (finds of the kind `rope`): from the far end of every line whose near end one can walk to. */
export function walkAndRide(region: RegionId, from: Spot): (x: number, z: number, within: number) => boolean {
  const parts = [walkFrom(region, from)], any = (x: number, z: number, within: number): boolean => parts.some((p) => p(x, z, within)), ropes = (SPOTS[region] ?? []).filter((r) => r[0] === 'rope'), been = new Set<number>();
  for (let more = true; more;) { more = false; for (const r of ropes) { const to = ropes.find((o) => o[1] === r[6]); if (to && !been.has(to[1]) && any(r[2], r[3], 4) && !any(to[2], to[3], 4)) { been.add(to[1]); parts.push(walkFrom(region, { x: to[2], z: to[3] })); more = true; } } }
  return any;
}
