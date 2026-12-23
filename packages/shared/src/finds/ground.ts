import type { RegionId } from '../continent/api.ts';
import { REGIONS } from '../continent/regions.ts';
import { wildLevel } from '../continent/wild.ts';
import { wildLevelOf } from '../realm/cell.ts';
import { planOf } from '../realm/plan.ts';

/** How strong things are here between the places: what the find asks of one, and what it pays. */
export function wildLevelAt(region: RegionId, x: number, z: number): number {
  const plan = planOf(region), [lo, hi] = REGIONS[region].levels;
  return Math.max(lo, Math.min(hi, plan ? wildLevelOf(plan, x, z, 0.5) : wildLevel(x, z, region)));
}
