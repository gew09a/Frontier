import { biomeMix, contHeight, newBiomeMix } from '@frontier/shared';
import { smoothstep } from '../noise.ts';
import { DEEP, FIELDS, GLOW, PALE, SNOW, mixGround } from './grounds.ts';

const point = new Float32Array(FIELDS), shares = newBiomeMix(), WINTER = [0.80, 0.85, 0.90] as const;
/** Asked at the corners of squares this wide: no country changes faster. */
const EVERY = 12;
/** What the ground is coloured with at a point, on the average of its paler and deeper patches, snow and all (as build.ts paints it): for whatever lies on the land and is made of the same earth. */
function toneAt(x: number, z: number): readonly [number, number, number] {
  mixGround(biomeMix(x, z, shares), point, 0);
  const line = point[SNOW]! - 175 * smoothstep(-2500, -4100, z) * (1 - point[GLOW]!), snow = smoothstep(-26, 34, contHeight(x, z) - line), of = (k: number): number => { const soil = (point[DEEP + k]! + point[PALE + k]!) / 2; return soil + (WINTER[k]! - soil) * snow; };
  return [of(0), of(1), of(2)];
}
/** The same between four corners, for everything of one town: `toneOfLand()` once for each. */
export function toneOfLand(): (x: number, z: number) => readonly [number, number, number] {
  const known = new Map<number, readonly [number, number, number]>(), at = (i: number, k: number): readonly [number, number, number] => { const key = i * 65536 + k; let t = known.get(key); if (!t) known.set(key, t = toneAt(i * EVERY, k * EVERY)); return t; };
  return (x, z) => { const u = x / EVERY, w = z / EVERY, i = Math.floor(u), k = Math.floor(w), a = u - i, b = w - k, p = at(i, k), q = at(i + 1, k), r = at(i, k + 1), s = at(i + 1, k + 1), of = (c: 0 | 1 | 2): number => (p[c] * (1 - a) + q[c] * a) * (1 - b) + (r[c] * (1 - a) + s[c] * a) * b; return [of(0), of(1), of(2)]; };
}
