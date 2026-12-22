import type { ZoneId } from '@frontier/shared';
import { groundTypeIn } from '../env/frontier/ground.ts';

export type Surface = 'grass' | 'ash';

/** What is underfoot, for dust colour and footstep sounds. The environment owns the answer; stone and dirt still sound like grass. */
export function surfaceAt(zone: ZoneId | null, x: number, z: number): Surface {
  return groundTypeIn(zone, x, z) === 'ash' ? 'ash' : 'grass';
}
