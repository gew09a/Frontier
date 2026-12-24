import { AREAS, KEEP, TOWN, WATER_Y, keepDistance, townDistance, valeGround, valeHeight, valeRoadDistance } from '@frontier/shared';
import type { GroundType } from '../frontier/ground.ts';

/**
 * Trodden ground: town, camps and yards. The ground shader paints these, grass keeps off them and
 * footsteps sound like them, so all three read the same list.
 */
export interface Yard { x: number; z: number; r: number; /** How finished the surface is: 0 dirt, 0.34 packed, 0.67 cobbles, 1 paving. */ grade: number; /** Metres outside it, where it has an outline of its own. */ out?(x: number, z: number): number }
/** Metres outside a yard, negative on it. Feet wander: no yard is round. */
export function yardDistance(y: Yard, x: number, z: number): number {
  if (y.out) return y.out(x, z);
  const a = Math.atan2(x - y.x, z - y.z), seed = y.x * 0.7 + y.z;
  return Math.hypot(x - y.x, z - y.z) - y.r * (1 + 0.17 * Math.sin(a * 2 + seed) + 0.12 * Math.sin(a * 3 - seed * 1.3));
}

/** The paved square round the fountain, and how far the cobbles reach beyond it: half its side. */
export const SQUARE = 17.5;
export const COBBLES = 33;
/** How far from the fountain, as squares measure it: this one has corners, and lies a little askew. */
export function squareDistance(x: number, z: number): number {
  const dx = x - TOWN.x, dz = z - TOWN.z, u = Math.abs(dx * 0.985 + dz * 0.174), v = Math.abs(dz * 0.985 - dx * 0.174);
  return (u ** 5 + (v * 0.94) ** 5) ** 0.2;
}

export const YARDS: readonly Yard[] = [
  { x: AREAS.northwatch.x, z: AREAS.northwatch.z, r: 7, grade: 0.34 }, { x: AREAS.northwatch.x + 3, z: AREAS.northwatch.z - 3, r: 8.4, grade: 0.7 }, { x: AREAS.northwatch.x + 14, z: AREAS.northwatch.z + 4, r: 7, grade: 0.4 }, { x: AREAS.northwatch.x - 24, z: AREAS.northwatch.z + 1, r: 7.5, grade: 0.2 }, { x: AREAS.northwatch.x + 4, z: AREAS.northwatch.z - 12, r: 6, grade: 0.2 }, { x: AREAS.northwatch.x - 14, z: AREAS.northwatch.z + 13, r: 6, grade: 0.34 },
  { x: -150, z: 184, r: 13.5, grade: 0.34 }, { x: -167, z: 178, r: 11, grade: 0.34 },
  { x: 117, z: 189, r: 8.5, grade: 0.2 }, { x: 173, z: 69, r: 12, grade: 0.34 }, { x: -87, z: 204, r: 9, grade: 0.2 }, { x: -150, z: 97, r: 9, grade: 0.34 }, { x: 173, z: 40, r: 9, grade: 0.2 }, { x: -177, z: 58, r: 8, grade: 0.2 }, { x: -181, z: -53, r: 6.5, grade: 0.1 }, { x: 193, z: -149, r: 5.5, grade: 0.1 }, { x: 288, z: 143, r: 9, grade: 0.34 },
  // The bottom of Sowhollow, the way between the rails at the Tithe Post, and what the press has made of its yard.
  { x: -234, z: 257, r: 15, grade: 0 }, { x: AREAS.tithepost.x + 2, z: AREAS.tithepost.z + 1, r: 15, grade: 0.12 }, { x: 12, z: 259, r: 8, grade: 0.2 }, { x: -256, z: 146, r: 9, grade: 0.2 }, { x: AREAS.highfold.x + 6, z: AREAS.highfold.z + 1, r: 9, grade: 0.15 },
  // Black ground under the clamps, the pay ground before the counter, and the shingle Moll walks up and down on.
  { x: 236, z: 184, r: 15, grade: 0 }, { x: 250, z: 199, r: 11, grade: 0 }, { x: 262, z: 184, r: 9, grade: 0 }, { x: 242, z: 167, r: 9, grade: 0 }, { x: 146, z: -256, r: 13, grade: 0.12 }, { x: 173, z: -272, r: 9, grade: 0.12 }, { x: 173, z: -252, r: 8, grade: 0.12 }, { x: 271, z: 101, r: 7, grade: 0 },
  // The apron before Thornkeep's gate was paved once, for guests. So were the yard of the mill and Miners' Row, for boots.
  { x: -35, z: -217, r: 9, grade: 0.72 }, { x: -112, z: 180, r: 8.5, grade: 0.34 }, { x: -146, z: 68, r: 8.5, grade: 0.34 },
  // Nobody has ever paved any of this, so the grade stays under the one from which old cobbles show through. Mud in the fold at Highfold and on the way to its arch; the drill ground of the Lookout.
  { x: -224, z: -249, r: 7.5, grade: 0.04 }, { x: -223, z: -240, r: 4.4, grade: 0.04 }, { x: -216, z: -240.4, r: 4, grade: 0.04 }, { x: -210, z: -244, r: 5.5, grade: 0.04 }, { x: 196, z: -91, r: 11, grade: 0.04 }, { x: 188, z: -88, r: 7, grade: 0.04 }, { x: 206, z: -92, r: 7, grade: 0.04 },
  // Redsash: the ground between the fires and under the tower, and what forty pairs of boots have made of the heather inside the gate.
  { x: 99, z: -155, r: 10, grade: 0.04 }, { x: 89, z: -168, r: 8, grade: 0.04 },
  { x: 72, z: -162, r: 7, grade: 0.15 }, { x: 120, z: -158, r: 7, grade: 0.15 }, { x: 74, z: -198, r: 7, grade: 0.15 }, { x: 134, z: -186, r: 7, grade: 0.15 }, { x: 104, z: -188, r: 9, grade: 0.34 },
  { x: KEEP.x, z: KEEP.z, r: 32, grade: 1, out: (x, z) => keepDistance(x, z) + 1 },
];

/** What is underfoot in Briarvale. */
export function valeGroundType(x: number, z: number): GroundType {
  const town = townDistance(x, z);
  if (squareDistance(x, z) < COBBLES) return 'stone';
  const road = valeRoadDistance(x, z);
  if (road < 0.4) return town < 12 ? 'stone' : 'dirt';
  if (town < -2) return 'dirt';
  for (const y of YARDS) if (yardDistance(y, x, z) < 0) return y.grade > 0.6 ? 'stone' : 'dirt';
  const g = valeGround(x, z);
  if (g.stone > 0.5) return 'stone';
  if (g.blight > 0.5 || g.web > 0.6) return 'ash';
  if (g.shore > 0.5) return valeHeight(x, z) < WATER_Y + 0.4 ? 'dirt' : 'grass';
  return 'grass';
}
