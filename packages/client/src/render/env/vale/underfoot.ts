import { AREAS, KEEP, NORTHWATCH_SAFE, TOWN, WATER_Y, valeGround, valeHeight, valeRoadDistance } from '@frontier/shared';
import type { GroundType } from '../frontier/ground.ts';

/**
 * Trodden ground: town, camps and yards. The ground shader paints these, grass keeps off them and
 * footsteps sound like them, so all three read the same list.
 */
export interface Yard { x: number; z: number; r: number; /** How finished the surface is: 0 dirt, 0.34 packed, 0.67 cobbles, 1 paving. */ grade: number }

/** The paved square round the fountain, and how far the cobbles reach beyond it. */
export const SQUARE = 19.5;
export const COBBLES = 37;

export const YARDS: readonly Yard[] = [
  { x: AREAS.northwatch.x, z: AREAS.northwatch.z, r: NORTHWATCH_SAFE - 3, grade: 0.34 },
  { x: -150, z: 184, r: 17, grade: 0.34 }, { x: -167, z: 178, r: 11, grade: 0.34 },
  { x: 117, z: 189, r: 8.5, grade: 0.2 }, { x: 173, z: 69, r: 12, grade: 0.34 }, { x: -177, z: 58, r: 8, grade: 0.2 }, { x: -181, z: -53, r: 6.5, grade: 0.1 }, { x: 193, z: -149, r: 5.5, grade: 0.1 }, { x: 288, z: 143, r: 9, grade: 0.34 },
  // Redsash: the ground between the fires and under the tower.
  { x: 72, z: -162, r: 7, grade: 0.15 }, { x: 120, z: -158, r: 7, grade: 0.15 }, { x: 74, z: -198, r: 7, grade: 0.15 }, { x: 134, z: -186, r: 7, grade: 0.15 }, { x: 104, z: -188, r: 9, grade: 0.34 },
  { x: KEEP.x, z: KEEP.z, r: 28, grade: 1 },
];

/** What is underfoot in Briarvale. */
export function valeGroundType(x: number, z: number): GroundType {
  const town = Math.hypot(x - TOWN.x, z - TOWN.z);
  if (town < COBBLES) return 'stone';
  const road = valeRoadDistance(x, z);
  if (road < 0.4) return town < TOWN.wall + 12 ? 'stone' : 'dirt';
  if (town < TOWN.wall - 2) return 'dirt';
  for (const y of YARDS) if (Math.hypot(x - y.x, z - y.z) < y.r) return y.grade > 0.6 ? 'stone' : 'dirt';
  const g = valeGround(x, z);
  if (g.stone > 0.5) return 'stone';
  if (g.blight > 0.5 || g.web > 0.6) return 'ash';
  if (g.shore > 0.5) return valeHeight(x, z) < WATER_Y + 0.4 ? 'dirt' : 'grass';
  return 'grass';
}
