import { mulberry32 } from '@frontier/shared';
import type { Nature } from '@frontier/shared/frontline';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { blaze } from '../dungeon/pieces/common.ts';
import { part, type Prop } from '../kit/prop.ts';

/** What grows, drips, glows or lies about in a cave of the second world: by the sort of country over it, so that no two sorts are alike. Base at y = 0; what hangs, hangs from there. */
const TAU = Math.PI * 2, q = (n: number) => mulberry32(n * 6151 + 17);
const ring = <T>(n: number, r: () => number, wide: number, f: (p: V3, i: number) => T): T[] => Array.from({ length: n }, (_, i) => { const a = r() * TAU, d = Math.sqrt(r()) * wide; return f([Math.sin(a) * d, 0, Math.cos(a) * d], i); });

/** Spires that lean out of one root. */
const spires = (c: string, surf: Paint['surf'], glow = 0, tall = 1.5) => (v: number): Prop => {
  const r = q(v + 1), one = (): Poly[] => ring(5 + (v % 3), r, 0.42, (p) => { const h = tall * (0.35 + r() * 0.65), w = 0.09 + h * 0.07; return xf(loft([{ y: -0.15, r: w * 0.8 }, { y: h * 0.62, r: w }, { y: h, r: 0.01 }], { n: 6 }), { p, r: [p[2] * 0.9, r() * TAU, -p[0] * 0.9] }); });
  return [part(join(...one()), { c: (f) => (f.g % 3 === 0 ? c : c), v: 0.14, top: 0.24, glow, surf })];
};
/** Blocks as they grow where a sea has dried: none of them quite upright. */
const cubes = (c: string) => (v: number): Prop => { const r = q(v + 30); return [part(join(...ring(9, r, 0.7, (p) => { const s = 0.16 + r() * 0.34; return xf(block(s, s, s), { p: [p[0], s * 0.32, p[2]], r: [r() * 0.5, r() * TAU, r() * 0.5] }); })), { c, v: 0.09, top: 0.16, surf: 'salt' })]; };
/** Caps on stems, the large ones a step high. */
const caps = (c: string, glow: number, tall = 0.5) => (v: number): Prop => {
  const r = q(v + 60), at = ring(7, r, 0.6, (p) => ({ p, h: tall * (0.3 + r() * 0.8), l: (r() - 0.5) * 0.2 }));
  return [part(join(...at.map(({ p, h, l }) => tube([[p[0], -0.05, p[2]], [p[0] + l * 0.5, h * 0.5, p[2]], [p[0] + l, h, p[2]]], [h * 0.12, h * 0.08, h * 0.09], 6))), { c: '#cfc4a2', v: 0.08, surf: 'none' }),
    part(join(...at.map(({ p, h, l }) => xf(loft([{ y: -h * 0.12, r: h * 0.5 }, { y: h * 0.04, r: h * 0.46 }, { y: h * 0.2, r: h * 0.26 }, { y: h * 0.26, r: 0.01 }], { n: 9 }), { p: [p[0] + l, h, p[2]], r: [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3] }))), { c, v: 0.12, top: 0.1, glow, surf: 'none' })];
};
/** Something burnt that has not finished. */
function embers(v: number): Prop {
  const r = q(v + 90), lump = (n: number, wide: number, s: number, up: number): Poly => join(...ring(n, r, wide, (p) => xf(rock(r, s * (0.6 + r() * 0.7), { detail: 1, cuts: 7, rough: 0.06 }), { p: [p[0], up * (1 - Math.hypot(p[0], p[2]) / (wide + 0.2)), p[2]] })));
  return [part(lump(12, 0.75, 0.24, 0.1), { c: '#2b2326', v: 0.1, top: 0.16, surf: 'stone' }), part(lump(9, 0.42, 0.15, 0.24), { c: '#ff6a1e', v: 0.16, glow: 0.85, surf: 'lava' }), ...blaze([0, 0.2, 0], 0.22, 0.4, v + 3)];
}
/** From the roof, or up from the floor: water has made them, a hair's breadth in a lifetime. */
const drips = (c: string, surf: Paint['surf'], down: boolean, glow = 0) => (v: number): Prop => { const r = q(v + 120), k = down ? -1 : 1; return [part(join(...ring(down ? 8 : 5, r, 0.75, (p) => { const h = (down ? 0.35 : 0.3) + r() * r() * (down ? 1.5 : 1.2); return loft([{ y: -0.12 * k, r: 0.12 + h * 0.07, x: p[0], z: p[2] }, { y: h * 0.5 * k, r: 0.05 + h * 0.03, x: p[0], z: p[2] }, { y: h * k, r: 0.012, x: p[0], z: p[2] }].sort((a, b) => a.y - b.y), { n: 7 }); })), { c, v: 0.09, top: 0.14, glow, surf })]; };
const fingers = (c: string, surf: Paint['surf'] = 'bark') => (v: number): Prop => { const r = q(v + 150); return [part(join(...ring(13, r, 0.9, (p) => { const l = 0.4 + r() * 1.5, b = (r() - 0.5) * 0.5; return tube([[p[0], 0.15, p[2]], [p[0] + b * 0.4, -l * 0.35, p[2] + b * 0.3], [p[0] + b, -l * 0.75, p[2]], [p[0] + b * 0.7, -l, p[2] + b * 0.4]], [0.045, 0.032, 0.018, 0.003], 5); })), { c, v: 0.1, top: 0.06, surf })]; };
/** Half a boat, or half of whatever was larger than a boat. */
const ribs = (c: string, surf: Paint['surf'], big: number) => (v: number): Prop => {
  const r = q(v + 180), n = 5; return [part(join(tube([[0, 0.06, -n * 0.22 * big], [0, 0.1, n * 0.22 * big]], [0.08 * big, 0.07 * big], 6), ...Array.from({ length: n * 2 }, (_, i) => { const z = (Math.floor(i / 2) - (n - 1) / 2) * 0.44 * big, s = i % 2 ? 1 : -1, h = big * (0.7 + r() * 0.35) * (1 - Math.abs(z) / (n * 0.5 * big) * 0.5); return tube([[0, 0.08, z], [s * 0.42 * big, h * 0.25, z], [s * 0.55 * big, h * 0.7, z + 0.04], [s * (0.36 + r() * 0.1) * big, h, z]], [0.05 * big, 0.046 * big, 0.034 * big, 0.012], 5); })), { c, v: 0.1, top: 0.14, surf })];
};
/** Tall jars with a lid tied on, one of them on its side. */
function jars(v: number): Prop {
  const r = q(v + 210), jar = (h: number): Poly => loft([{ y: 0, r: h * 0.2 }, { y: h * 0.3, r: h * 0.32 }, { y: h * 0.62, r: h * 0.34 }, { y: h * 0.86, r: h * 0.18 }, { y: h * 0.96, r: h * 0.21 }], { n: 10 }), at = ring(4, r, 0.7, (p, i) => ({ p, h: 0.55 + r() * 0.5, lies: i === 3 }));
  return [part(join(...at.map(({ p, h, lies }) => xf(jar(h), lies ? { p: [p[0], h * 0.3, p[2]], r: [Math.PI / 2, 0, r() * TAU] } : { p, r: [0, r() * TAU, 0] }))), { c: (f) => (f.g % 4 === 0 ? '#7d5a3a' : '#93683f'), v: 0.1, top: 0.12, surf: 'plaster' }), part(join(...at.filter((a) => !a.lies).map(({ p, h }) => xf(loft([{ y: 0, r: h * 0.24 }, { y: 0.05, r: h * 0.22 }], { n: 9 }), { p: [p[0], h * 0.95, p[2]] }))), { c: '#a09468', v: 0.1, surf: 'cloth' })];
}
/** Hide over a hollow log, and the sticks where he left them. */
function drum(v: number): Prop {
  const r = q(v + 240), h = 0.6 + r() * 0.35, w = 0.36 + r() * 0.16;
  return [part(loft([{ y: 0, r: w * 0.86 }, { y: h * 0.5, r: w }, { y: h, r: w * 0.94 }], { n: 12 }), { c: '#5b2f22', v: 0.12, top: 0.05, surf: 'timber' }), part(join(xf(loft([{ y: 0, r: w * 0.97 }, { y: 0.03, r: w * 0.94 }], { n: 12 }), { p: [0, h, 0] }), ...Array.from({ length: 7 }, (_, i) => { const a = (i * TAU) / 7, x = Math.sin(a) * w, z = Math.cos(a) * w; return tube([[x, h, z], [x * 1.04, h * 0.4, z * 1.04]], [0.014, 0.014], 4); })), { c: '#c7ab82', v: 0.08, surf: 'cloth' }), part(join(...[0, 1].map((i) => tube([[-0.24, h + 0.05, i * 0.1], [0.26, h + 0.06, 0.1 - i * 0.16]], [0.018, 0.026], 5))), { c: '#d8ccb0', v: 0.06, surf: 'bone' })];
}
export interface Grows { /** On the floor, along the walls. */ readonly floor: readonly ((v: number) => Prop)[]; readonly roof: readonly ((v: number) => Prop)[]; /** The first of `floor` shines by itself, so far and in this colour. */ readonly shines?: { readonly c: readonly [number, number, number]; readonly reach: number } }
const stoneUp = drips('#b9b19c', 'stone', false), stoneDown = drips('#b9b19c', 'stone', true);
export const GROWS: Readonly<Record<Nature, Grows>> = {
  strand: { floor: [ribs('#4a4236', 'timber', 1.5), drips('#7d8a80', 'stone', false)], roof: [drips('#7d8a80', 'stone', true), fingers('#3f5a3c', 'leaf')] },
  salt: { floor: [cubes('#efe2dc'), spires('#e6cfc8', 'salt', 0.05)], roof: [drips('#efe6de', 'salt', true)] },
  grass: { floor: [ribs('#c9bb98', 'bone', 1.1), caps('#a8794a', 0)], roof: [fingers('#6b4c2c')] },
  fen: { floor: [caps('#9fc46a', 0.5, 0.6), drips('#5f5a40', 'mud', false)], roof: [fingers('#4a4a2c'), fingers('#57683a', 'moss')], shines: { c: [0.42, 0.62, 0.22], reach: 6 } },
  fire: { floor: [embers, spires('#3a2a2c', 'stone', 0, 1.1)], roof: [drips('#4a3634', 'stone', true)], shines: { c: [1.25, 0.42, 0.12], reach: 9 } },
  wood: { floor: [caps('#d08a4a', 0.35, 0.7), caps('#b8c07a', 0.2, 0.3)], roof: [fingers('#5a4628'), fingers('#4d6234', 'moss')], shines: { c: [0.62, 0.42, 0.16], reach: 5.5 } },
  falls: { floor: [spires('#6fb4c4', 'ice', 0.28, 1.3), drips('#8a9aa0', 'stone', false)], roof: [drips('#8a9aa0', 'stone', true)], shines: { c: [0.22, 0.52, 0.66], reach: 7 } },
  steps: { floor: [jars, caps('#d8c860', 0.25, 0.35)], roof: [fingers('#6a5a34')] },
  high: { floor: [spires('#b8dcf0', 'ice', 0.3, 1.7), drips('#cfe0ec', 'ice', false, 0.1)], roof: [drips('#cfe4f2', 'ice', true, 0.12)], shines: { c: [0.36, 0.52, 0.78], reach: 7.5 } },
  drums: { floor: [drum, ribs('#d2c2a0', 'bone', 0.9)], roof: [stoneDown] },
  seat: { floor: [stoneUp, jars], roof: [drips('#8f8a80', 'stone', true)] },
  field: { floor: [jars, caps('#c8a878', 0, 0.4)], roof: [fingers('#5e4a2c')] },
};
