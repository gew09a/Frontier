/** Chance that is the same in every session and on every machine: whole numbers in, 0..1 out. No sine: this is asked for a million times while a cavern is made. */
export function dice(x: number, y: number, z: number, salt = 0): number {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x9e3779b1) ^ Math.imul(salt | 0, 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const ease = (t: number): number => t * t * (3 - 2 * t);
/** Asked for more often than anything else here: chance out of a table, the same hill again after 256 of them. */
const TURNS = new Uint8Array(256), HILLS = new Float32Array(256); { for (let i = 0; i < 256; i++) { TURNS[i] = i; HILLS[i] = dice(i, 5, 11, 77); } for (let i = 255; i > 0; i--) { const j = Math.floor(dice(i, 3, 9, 78) * (i + 1)), t = TURNS[i]!; TURNS[i] = TURNS[j]!; TURNS[j] = t; } }
/** Smooth, 0..1, one hill to a metre. */
export function swell(x: number, y: number, z: number, salt = 0): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k), s = i + salt * 57;
  const p = TURNS[s & 255]!, q = TURNS[(s + 1) & 255]!, p0 = TURNS[(p + j) & 255]!, p1 = TURNS[(p + j + 1) & 255]!, q0 = TURNS[(q + j) & 255]!, q1 = TURNS[(q + j + 1) & 255]!;
  const a0 = HILLS[TURNS[(p0 + k) & 255]!]!, b0 = HILLS[TURNS[(p1 + k) & 255]!]!, c0 = HILLS[TURNS[(p0 + k + 1) & 255]!]!, d0 = HILLS[TURNS[(p1 + k + 1) & 255]!]!;
  const a = a0 + (HILLS[TURNS[(q0 + k) & 255]!]! - a0) * u, b = b0 + (HILLS[TURNS[(q1 + k) & 255]!]! - b0) * u, c = c0 + (HILLS[TURNS[(q0 + k + 1) & 255]!]! - c0) * u, d = d0 + (HILLS[TURNS[(q1 + k + 1) & 255]!]! - d0) * u, f = a + (b - a) * v;
  return f + (c + (d - c) * v - f) * w;
}
/** Two of them on top of each other, 0..1. */
export const swells = (x: number, y: number, z: number, salt = 0): number => swell(x, y, z, salt) * 0.66 + swell(x * 2.3 + 7.1, y * 2.3 + 3.7, z * 2.3 + 1.9, salt + 1) * 0.34;
/** A roll of the dice in turn, for whoever puts things down one after the other. */
export const rolls = (seed: number): (() => number) => { let n = 0; return () => dice(seed, ++n, 7, 91); };
export const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const step = (a: number, b: number, v: number): number => ease(clamp((v - a) / (b - a)));
