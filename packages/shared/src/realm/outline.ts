import { atan2, cos, hypot, sin } from '../exact.ts';
import { hashString } from '../rng.ts';
import type { Compass } from './draft.ts';
import type { Spot } from './ground.ts';

/** North is -z. Angles are atan2(x, z): 0 is south, a quarter turn is east, as everywhere. */
export const COMPASS: Readonly<Record<Compass, number>> = { s: 0, se: Math.PI / 4, e: Math.PI / 2, ne: 3 * Math.PI / 4, n: Math.PI, nw: -3 * Math.PI / 4, w: -Math.PI / 2, sw: -Math.PI / 4 };

/**
 * The natural outline of a place: longer than wide, turned some way, and ragged. Nobody draws a circle
 * round a moor. What the author leaves open follows from the name, so two places never have the same shape.
 */
export interface Outline extends Spot { r: number; long: number; turn: number; ragged: number; seed: number; /** How far it has spread in each direction, from the south round by the east, compared with `r` (grow.ts). */ grow?: readonly number[]; /** And what `r` was before that. */ heart?: number }
export function outlineOf(id: string, at: Spot, r: number, o: { long?: number; turn?: Compass; ragged?: number } = {}): Outline {
  const h = hashString(id), f = (n: number): number => ((h >>> n) & 255) / 255;
  return { x: at.x, z: at.z, r, long: o.long ?? 1.12 + f(0) * 0.4, turn: o.turn ? COMPASS[o.turn] : f(8) * Math.PI, ragged: o.ragged ?? 0.15 + f(16) * 0.11, seed: (h % 997) * 0.13 };
}
const lobes = (a: number, seed: number): number => 0.42 * sin(a * 2 + seed) + 0.34 * sin(a * 3 + seed * 2.3) + 0.24 * sin(a * 5 - seed * 1.7);
/** Metres from the middle to the edge in this direction. */
export function edgeAt(o: Outline, angle: number): number {
  const c = cos(angle - o.turn), s = sin(angle - o.turn), k = Math.sqrt(o.long);
  return (o.r / hypot(c / k, s * k)) * (1 + o.ragged * lobes(angle, o.seed)) * (o.grow ? between(o.grow, angle) : 1);
}
/** The place as its author drew it: everything that has a name stands in there. */
export function heartOf(o: Outline): Outline { const { grow: _grow, heart, ...rest } = o; return { ...rest, r: heart ?? o.r }; }
/** From one sector into the next without a corner. */
function between(g: readonly number[], angle: number): number {
  const n = g.length, t = ((((angle / (Math.PI * 2)) % 1) + 1) % 1) * n, i = Math.floor(t) % n, u = t - Math.floor(t), k = u * u * (3 - 2 * u);
  return g[i]! * (1 - k) + g[(i + 1) % n]! * k;
}
const widest = new WeakMap<readonly number[], number>();
/** No outline goes further than this. */
export function farthest(o: Outline): number {
  if (!o.grow) return o.r * 2;
  let m = widest.get(o.grow);
  if (m === undefined) widest.set(o.grow, m = Math.max(1, ...o.grow));
  return o.r * 2 * m;
}
/** 0 in the middle, 1 at the edge. */
export function reachIn(o: Outline, x: number, z: number): number {
  const dx = x - o.x, dz = z - o.z, d = hypot(dx, dz);
  // Most questions end here.
  return d > farthest(o) ? 2 : d / edgeAt(o, atan2(dx, dz));
}
