/** Chance that is the same in every session and on every machine: whole numbers in, 0..1 out. No sine: this is asked for a million times while a cavern is made. */
export function dice(x: number, y: number, z: number, salt = 0): number {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x9e3779b1) ^ Math.imul(salt | 0, 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const ease = (t: number): number => t * t * (3 - 2 * t);
/** Smooth, 0..1, one hill to a metre. */
export function swell(x: number, y: number, z: number, salt = 0): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k);
  const e = (a: number, b: number): number => { const p = dice(i, j + a, k + b, salt), q = dice(i + 1, j + a, k + b, salt); return p + (q - p) * u; };
  const a = e(0, 0), b = e(1, 0), c = e(0, 1), d = e(1, 1), f = a + (b - a) * v, g = c + (d - c) * v;
  return f + (g - f) * w;
}
/** Two of them on top of each other, 0..1. */
export const swells = (x: number, y: number, z: number, salt = 0): number => swell(x, y, z, salt) * 0.66 + swell(x * 2.3 + 7.1, y * 2.3 + 3.7, z * 2.3 + 1.9, salt + 1) * 0.34;
/** A roll of the dice in turn, for whoever puts things down one after the other. */
export const rolls = (seed: number): (() => number) => { let n = 0; return () => dice(seed, ++n, 7, 91); };
export const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const step = (a: number, b: number, v: number): number => ease(clamp((v - a) / (b - a)));
