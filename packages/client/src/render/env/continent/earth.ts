import { biomeMix, contHeight, newBiomeMix } from '@frontier/shared';
import { smoothstep } from '../noise.ts';
import { DEEP, FIELDS, GLOW, PALE, SNOW, driftFar, driftNear, mixGround } from './grounds.ts';

const point = new Float32Array(FIELDS), shares = newBiomeMix(), WINTER = [0.80, 0.85, 0.90] as const;
/** Asked at the corners of squares this wide: no country changes faster. */
const EVERY = 6;
/** What the ground is coloured with at a point, snow and all (as build.ts paints it): for whatever lies on the land and is made of the same earth. */
function toneAt(x: number, z: number): readonly [number, number, number] {
  mixGround(biomeMix(x, z, shares), point, 0);
  const d0 = driftNear(x, z), d1 = driftFar(x, z), t = smoothstep(0.30, 0.70, d0 * 0.62 + d1 * 0.38), line = point[SNOW]! - 175 * smoothstep(-2500, -4100, z) * (1 - point[GLOW]!) + (d0 - 0.5) * 70 + (d1 - 0.5) * 60, snow = smoothstep(-26, 34, contHeight(x, z) - line);
  const of = (k: number): number => { const soil = (point[DEEP + k]! + (point[PALE + k]! - point[DEEP + k]!) * t) * (0.93 + 0.14 * d1); return soil + (WINTER[k]! - soil) * snow; };
  return [of(0), of(1), of(2)];
}
/** Does snow lie here? Asked of the colour the ground is painted with, once for a square of a few metres. */
export function newWhite(): (x: number, z: number) => boolean { const known = new Map<number, boolean>(); return (x, z) => { const i = Math.round(x / EVERY), k = Math.round(z / EVERY), key = i * 65536 + k; let w = known.get(key); if (w === undefined) { const [r, g, b] = toneAt(i * EVERY, k * EVERY); known.set(key, (w = r * 0.3 + g * 0.56 + b * 0.14 > 0.40 && Math.min(r, g, b) > 0.72 * Math.max(r, g, b))); } return w; }; }
/** The same between four corners, for everything of one town: `toneOfLand()` once for each. */
export function toneOfLand(): (x: number, z: number) => readonly [number, number, number] {
  const known = new Map<number, readonly [number, number, number]>(), at = (i: number, k: number): readonly [number, number, number] => { const key = i * 65536 + k; let t = known.get(key); if (!t) known.set(key, t = toneAt(i * EVERY, k * EVERY)); return t; };
  return (x, z) => { const u = x / EVERY, w = z / EVERY, i = Math.floor(u), k = Math.floor(w), a = u - i, b = w - k, p = at(i, k), q = at(i + 1, k), r = at(i, k + 1), s = at(i + 1, k + 1), of = (c: 0 | 1 | 2): number => (p[c] * (1 - a) + q[c] * a) * (1 - b) + (r[c] * (1 - a) + s[c] * a) * b; return [of(0), of(1), of(2)]; };
}
