import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';

/**
 * What the Gloam is made of. Not black: black has no shape. Deep indigo that pales to lilac where it
 * comes apart, and one light, the colour of a moon nobody has seen there for a hundred years.
 */
export const GLOAM = { deep: '#2c2840', dark: '#3e3860', mid: '#5c5490', pale: '#8f86c4', wisp: '#bdb4ec', moon: '#f3ecff', violet: '#9a6cff' } as const;
/** Darkness that thins along y: solid above `full`, wisps below `gone` (both in the part's own space). */
export const thinning = (full: number, gone: number): Paint => ({
  v: 0.1, top: 0.24,
  c: (f) => { const t = (full - f.y) / (full - gone); return t > 0.86 ? GLOAM.wisp : t > 0.62 ? GLOAM.pale : t > 0.34 ? GLOAM.mid : f.g % 5 === 2 ? GLOAM.dark : f.g % 5 === 4 ? GLOAM.deep : '#353052'; },
  glow: (f) => { const t = (full - f.y) / (full - gone); return t > 0.86 ? 0.55 : t > 0.62 ? 0.28 : 0; },
});
export const solid: Paint = { v: 0.12, top: 0.32, c: (f) => (f.g % 6 === 1 ? GLOAM.dark : f.g % 6 === 4 ? '#4a4374' : '#353052') };
export const moon: Paint = { c: GLOAM.moon, glow: 1, v: 0, top: 0, line: 0 };
export const violet: Paint = { c: GLOAM.violet, glow: 0.9, v: 0, top: 0, line: 0 };
/** Flat splinter of something that used to be whole. */
export const flake = (r: number, seed: number): Poly => xf(rock(mulberry32(seed), r, { detail: 0, cuts: 0, rough: 0.24, squash: [1, 0.7, 0.32] }), { r: [seed, seed * 1.7, seed * 0.6] });
/** Streamer of smoke hanging from y=0: broad, wavering, ending in nothing. */
export const streamer = (w: number, len: number, seed: number, flat = 0.4): Poly => { const r = mulberry32(seed), a = (r() - 0.5) * 0.22, b = (r() - 0.5) * 0.26; return tube([[0, 0.04, 0], [a * len * 0.5, -len * 0.3, 0.0], [b * len * 0.5, -len * 0.62, 0.02], [a * len, -len, 0]], [w * 0.8, w, w * 0.62, 0.002], 5, flat); };
/** Long hand of darkness: four hooks and a thumb. */
export const hooks = (s: -1 | 1, k: number, long: number): Poly => join(...[-0.36, -0.12, 0.13, 0.38].map((z, i) => { const l = long * (i % 3 ? 1 : 0.82); return tube([[0, -k * 0.1, z * k], [s * k * 0.24, -k * (0.1 + 0.5 * l), z * k * 1.5], [s * k * 0.1, -k * (0.1 + 1.0 * l), z * k * 1.8], [-s * k * 0.3, -k * (0.1 + 1.34 * l), z * k * 1.9]], [k * 0.17, k * 0.14, k * 0.09, 0.002], 5); }), tube([[-s * k * 0.1, 0, k * 0.34], [-s * k * 0.3, -k * 0.5, k * 0.6], [-s * k * 0.5, -k * 0.9 * long, k * 0.56]], [k * 0.15, k * 0.1, 0.002], 5), loft([{ y: -k * 0.42, rx: k * 0.2, rz: k * 0.42 }, { y: k * 0.12, rx: k * 0.22, rz: k * 0.34 }], { n: 6 }));
export const at3 = (a: number, r: number, y: number, rz = r): V3 => [Math.sin(a) * r, y, Math.cos(a) * rz];
