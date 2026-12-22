import type { ZoneId } from '@frontier/shared';
import { groundTypeIn, type GroundType } from '../env/frontier/ground.ts';

export type Surface = GroundType;

/** What is underfoot, for dust colour and footstep sounds. The environment owns the answer. */
export function surfaceAt(zone: ZoneId | null, x: number, z: number): Surface {
  return groundTypeIn(zone, x, z);
}
