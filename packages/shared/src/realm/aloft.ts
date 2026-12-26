import type { RegionId } from '../continent/api.ts';
import { contSlope, regionAt, theLand } from '../continent/index.ts';
import { GRID, nodeOf } from './cell.ts';
import { onFoot } from './foot.ts';
import { dry, surveyOf } from './ground.ts';
import { SHAPED } from './pins.ts';

/**
 * Where the dice of the wild layer (cell.ts) would put somebody on level ground that nobody gets up to: the tops and ledges of a country with
 * walls. Known once the country is laid out, because no server has the time to walk over all of it; two numbers for each such square of the dice.
 */
export function aloftIn(region: RegionId): number[] | null {
  if (!SHAPED.includes(region) || !theLand().sampleGrid) return null;
  const s = surveyOf(region)!, f = onFoot(region), out: number[] = [];
  for (let gx = Math.floor(s.minX / GRID) - 8; gx <= Math.ceil(s.maxX / GRID) + 8; gx++) for (let gz = Math.floor(s.minZ / GRID) - 8; gz <= Math.ceil(s.maxZ / GRID) + 8; gz++) {
    const p = nodeOf(gx, gz); if (regionAt(p.x, p.z) === region && dry(p.x, p.z) && contSlope(p.x, p.z, 3) <= 0.6 && !f.reach(p.x, p.z, 3)) out.push(gx, gz);
  }
  return out;
}
const known = new WeakMap<readonly number[], Set<number>>(), keyOf = (gx: number, gz: number): number => gx * 4096 + gz;
export function isAloft(list: readonly number[] | undefined, gx: number, gz: number): boolean {
  if (!list) return false;
  let s = known.get(list); if (!s) { s = new Set(); for (let i = 0; i < list.length; i += 2) s.add(keyOf(list[i]!, list[i + 1]!)); known.set(list, s); }
  return s.has(keyOf(gx, gz));
}
