import type { ZoneId } from '@frontier/shared';
import { noise2, smoothstep } from '../env/noise.ts';

export type Surface = 'grass' | 'ash';

/** What is underfoot, for dust colour and footstep sounds. Follows the scorch line the terrain is painted with. */
export function surfaceAt(zone: ZoneId | null, x: number, z: number): Surface {
  if (zone !== 'sandbox') return 'grass';
  return smoothstep(5, -9.5, z + (noise2(x * 0.22 + 4, z * 0.22) - 0.5) * 9) > 0.5 ? 'ash' : 'grass';
}
