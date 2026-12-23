import { mulberry32 } from '@frontier/shared';
import { block, clump, join, loft, rock, shard, tube, warp, xf, type Poly, type V3 } from '../../../../materials/geo/index.ts';
import { plank, timber, type Detail } from '../../../kit/carpentry.ts';
import { part, type Prop } from '../../../kit/prop.ts';
import { TAU, plankOf, rough, stuffOf } from './dress.ts';

/** What grows, hangs, swims or lies in the ground, and comes again. */

/** Stem, leaf, bloom: tall spikes, bells, stars. */
const HERBS = [['#6f7d3c', '#8d9b4a', '#c9a640'], ['#4e6a3e', '#6c8a50', '#a06bb0'], ['#3f6a55', '#5d8f74', '#7fc0e0'], ['#7d7a44', '#a09a58', '#e07b45'], ['#46543e', '#6a7a5a', '#e8e4d0'], ['#4a4458', '#6d6488', '#b79bff']] as const;
export function herb(v: number, d: Detail): Prop {
  const [stem, leaf, bloom] = HERBS[v % 6]!, r = mulberry32(v + 7), stems: Poly[] = [], leaves: Poly[] = [], heads: Poly[] = [], n = d ? 3 : 6;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), h = 0.5 + r() * 0.35, x = Math.sin(a) * 0.3, z = Math.cos(a) * 0.3;
    stems.push(tube([[x * 0.25, 0, z * 0.25], [x * 0.7, h * 0.6, z * 0.7], [x, h, z]], [0.022, 0.018, 0.01], 4));
    for (let k = 0; k < (d ? 1 : 3); k++) leaves.push(xf(warp(block(0.09, 0.015, 0.34), (px, py, pz) => [px * (1 - Math.abs(pz) * 2.4), py - pz * pz * 0.9, pz]), { p: [x * (0.4 + k * 0.2), h * (0.2 + k * 0.22), z * (0.4 + k * 0.2)], r: [-0.4, a + k * 2.2, 0] }));
    if (v % 3 === 0) heads.push(xf(loft([{ y: -0.04, r: 0.03 }, { y: 0.06, r: 0.055 }, { y: 0.24, r: 0.012 }], { n: 6 }), { p: [x, h, z] }));
    else if (v % 3 === 1) heads.push(...[0, 1, 2].slice(0, d ? 1 : 3).map((k) => xf(loft([{ y: 0, r: 0.055 }, { y: 0.05, r: 0.04 }, { y: 0.09, r: 0.01 }], { n: 6 }), { p: [x + Math.sin(k * 2.1) * 0.05, h - k * 0.09, z + Math.cos(k * 2.1) * 0.05], r: [2.6, k * 2, 0] })));
    else heads.push(...[0, 1, 2, 3, 4].slice(0, d ? 2 : 5).map((k) => xf(block(0.05, 0.012, 0.12, { bev: 0.01 }), { p: [x + Math.sin(k * 1.257) * 0.06, h + 0.01, z + Math.cos(k * 1.257) * 0.06], r: [-0.25, k * 1.257, 0] })));
  }
  return [part(join(...stems), { c: stem, v: 0.06 }), part(join(...leaves), { c: leaf, v: 0.1, top: 0.14 }), part(join(...heads), { c: bloom, v: 0.06, glow: 0.34, top: 0.2 })];
}

/** Rock with something in it: iron, flint, jet, amber, ice blue, ember. */
const VEINS = [['#c8743a', 0.12], ['#e8e2cf', 0.1], ['#2a2a36', 0.02], ['#eba93a', 0.45], ['#7fc8e6', 0.4], ['#ff7a3a', 0.6]] as const;
export function ore(v: number, d: Detail): Prop {
  const [c, glow] = VEINS[v % 6]!, r = mulberry32(v + 13), out: Prop = [part(join(xf(rock(r, 0.95, { detail: 1, cuts: 8, rough: 0.06, depth: 0.6 }), { s: [1.05, 0.95, 0.9], p: [0, 0.48, 0] }), xf(rock(r, 0.45, { detail: 1, cuts: 5 }), { p: [0.75, 0.16, 0.35] })), { ...rough(stuffOf(v), 1.2), c: (f) => (f.ny > 0.8 ? '#7d7768' : f.g % 3 ? '#6d675c' : '#544f47') })];
  const bits: Poly[] = [];
  for (let i = 0; i < (d ? 5 : 13); i++) { const a = r() * TAU, y = 0.25 + r() * 0.85, q = 0.92 - Math.abs(y - 0.5) * 0.55; bits.push(xf(v % 6 === 0 || v % 6 === 2 ? rock(r, 0.13 + r() * 0.08, { detail: 0, cuts: 5 }) : shard(r, 0.3 + r() * 0.22, 0.09, 5, 0.1), { p: [Math.sin(a) * q * 0.95, y, Math.cos(a) * q * 0.85], r: [Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1] })); }
  out.push(part(join(...bits), { c, glow, v: 0.1, top: 0.3, surf: 'metal' }));
  if (!d) out.push(part(join(...[0, 1, 2].map((i) => xf(rock(r, 0.1, { detail: 0, cuts: 4 }), { p: [0.6 + i * 0.22, 0.05, 0.8 - i * 0.24] }))), { c, glow: glow * 0.7, surf: 'metal' }));
  return out;
}

const FRUITS = [['#56663a', '#3c3a5e'], ['#5d6b34', '#d88a2a'], ['#4c5a30', '#a8742e'], ['#5a6a48', '#b03a34'], ['#77803c', '#8a2f4a']] as const;
export function fruit(v: number, d: Detail): Prop {
  const [leaf, berry] = FRUITS[v % 5]!, r = mulberry32(v + 27), berries: Poly[] = [], twigs: Poly[] = [];
  for (let i = 0; i < (d ? 3 : 7); i++) { const a = i * 0.9 + r(); twigs.push(tube([[0, 0, 0], [Math.sin(a) * 0.3, 0.6, Math.cos(a) * 0.3], [Math.sin(a) * 0.72, 1.05 + r() * 0.3, Math.cos(a) * 0.72]], [0.045, 0.03, 0.01], 4)); }
  for (let i = 0; i < (d ? 10 : 30); i++) { const a = r() * TAU, t = r(), y = 0.35 + t * 0.95, q = 0.82 * Math.sqrt(1 - ((y - 0.75) / 0.8) ** 2) + 0.06; berries.push(xf(rock(r, 0.055, { detail: 1, cuts: 0 }), { p: [Math.sin(a) * q, y, Math.cos(a) * q] })); }
  const leaves = clump(r, 'broadleaf', [0, 0.78, 0], [0.78, 0.62, 0.78], d ? 14 : 46, 0.42);
  return [part(join(...twigs), { ...timber, surf: 'bark' }), part(leaves, { c: leaf, v: 0.14, top: 0.2, round: [0, 0.7, 0] }), part(join(...berries), { c: berry, glow: 0.18, v: 0.08, top: 0.3 })];
}

/** A dead trunk with a hole in it, and gold running out of the hole. */
export function hive(_v: number, d: Detail): Prop {
  const n = d ? 8 : 14, trunk = warp(loft([{ y: -0.3, r: 0.62 }, { y: 0.2, r: 0.5 }, { y: 1.8, r: 0.42 }, { y: 3.4, r: 0.38 }, { y: 4.1, r: 0.3 }], { n }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.07 * Math.cos(a * 5 + y); return [x * k + 0.05 * Math.sin(y * 1.3), y + (y > 3.9 ? 0.35 * Math.sin(a * 2 + 1) : 0), z * k]; });
  const out: Prop = [part(join(trunk, tube([[0.2, 2.9, 0], [0.9, 3.4, 0.2], [1.3, 4.1, 0.1]], [0.16, 0.11, 0.03], 6)), { ...timber, surf: 'bark', c: '#5a4c3e' }), part(xf(warp(loft([{ y: 0, rx: 0.2, rz: 0.34 }, { y: 0.05, rx: 0.17, rz: 0.3 }], { n: 12 }), (x, y, z) => [x, y, z]), { r: [Math.PI / 2, 0, 0], p: [0, 1.7, 0.42] }), { c: '#1f1713', surf: 'none', top: 0 })];
  out.push(part(join(...[-0.1, 0.02, 0.12].map((x, i) => tube([[x, 1.62, 0.47], [x * 1.2, 1.2 - i * 0.1, 0.5], [x * 1.1, 0.8 - i * 0.14, 0.5]], [0.07, 0.05, 0.02], 5)), ...[0, 1, 2].slice(0, d ? 1 : 3).map((i) => xf(rock(mulberry32(i), 0.16, { detail: 1, cuts: 0 }), { s: [1, 0.8, 0.5], p: [-0.12 + i * 0.13, 1.84 - i * 0.13, 0.43] }))), { c: '#e0a02e', glow: 0.4, v: 0.06, top: 0.3, surf: 'none' }));
  return out;
}

/** A rod in a forked stick, a basket, a flat stone to sit on. */
export function rod(v: number, d: Detail): Prop {
  const line: V3[] = [[0.1, 1.55, 2.5], [0.12, 0.8, 2.75], [0.12, 0.05, 2.9]], out: Prop = [
    part(join(tube([[-0.1, 0.35, -0.6], [0, 0.9, 0.9], [0.1, 1.55, 2.5]], [0.035, 0.025, 0.008], 5), tube([[0, -0.2, 0.75], [0, 0.72, 0.78], [-0.1, 0.98, 0.8]], [0.035, 0.03, 0.015], 5), tube([[0, 0.72, 0.78], [0.1, 0.98, 0.8]], [0.025, 0.012], 5)), { ...timber, surf: 'bark' }),
    part(tube(line, [0.006, 0.006, 0.006], 3), { c: '#d8d4c4', surf: 'none' }), part(xf(rock(mulberry32(1), 0.07, { detail: 1, cuts: 0 }), { p: [0.12, 0.06, 2.9] }), { c: '#c0392b', glow: 0.2 }),
    part(xf(loft([{ y: 0, r: 0.2 }, { y: 0.26, r: 0.26 }, { y: 0.3, r: 0.25 }], { n: d ? 7 : 12, thick: 0.03 }), { p: [0.75, 0, -0.1] }), { c: '#8f7647', v: 0.12, surf: 'thatch' }),
    part(xf(rock(mulberry32(v + 4), 0.42, { detail: 1, cuts: 5 }), { s: [1.2, 0.55, 0.9], p: [-0.65, 0.1, -0.35] }), rough(stuffOf(v), 0.4)),
  ];
  if (!d) out.push(part(join(plankOf(0.5, 0.05, 0.05, [0.75, 0.42, -0.1], [0, 0.5, 0]), ...[0, 1].map((i) => xf(loft([{ y: 0, rx: 0.06, rz: 0.025 }, { y: 0.24, rx: 0.045, rz: 0.02 }, { y: 0.34, rx: 0.08, rz: 0.01 }], { n: 7 }), { p: [0.72 + i * 0.1, 0.18, -0.1], r: [0.3, i, 0.3] }))), { ...plank, c: '#8fa3a8' }));
  return out;
}
