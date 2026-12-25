import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, plank, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { creeper, planted } from '../greens.ts';
import { part, type Prop } from '../prop.ts';

/** What people hang up, put out and grow against a wall when they mean to stay: lines across a street, lanterns in a tree, a sign. */
const TAU = Math.PI * 2;
const dye = ['#8f3a35', '#c39a45', '#35605c', '#b9ac8c', '#5b6b8a'] as const;
const linen: Paint = { c: PAL.creamShade, v: 0.05, surf: 'none' };
const sagging = (span: number, y: number, sag: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [(t - 0.5) * span, y - sag * 4 * t * (1 - t), 0]; });
const swing = (y0: number, k: number) => (_x: number, y: number): number => Math.max(0, y0 - y) * k;

/** Little flags on a line between two houses: twelve metres along x, its ends six metres up. */
export function bunting(v: number, d: Detail): Prop {
  const pts = sagging(12.4, 6.1, 0.85, 14), out: Prop = [part(tube(pts, pts.map(() => 0.018), 3), linen)], by: Poly[][] = dye.map(() => []);
  const n = d ? 12 : 26;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = (t - 0.5) * 12.4, y = 6.1 - 0.85 * 4 * t * (1 - t), w = d ? 0.3 : 0.17, h = 0.42 + ((i * 7) % 3) * 0.04; by[(i * 3 + v) % dye.length]!.push({ p: [x - w, y, 0.004, x + w, y, 0.004, x, y - h, 0.03, x - w, y, -0.004, x + w, y, -0.004, x, y - h, -0.03], f: [0, 2, 1, 3, 4, 5], g: [0, 1] }); }
  by.forEach((list, k) => { if (list.length) out.push(part(join(...list), { c: dye[k]!, v: 0.06, top: 0, glow: 0.08, surf: 'cloth', sway: swing(6.1, 0.12) })); });
  return out;
}
/** Somebody's washing over the street, and it has been there since Tuesday. */
export function washing(v: number, d: Detail): Prop {
  const pts = sagging(12.4, 5.3, 0.6, 12), out: Prop = [part(tube(pts, pts.map(() => 0.016), 3), linen)], r = mulberry32(v + 60);
  const items = v ? [[-3.6, 1.0, 1.5], [-2.2, 0.8, 0.9], [-0.9, 1.3, 1.6], [1.2, 0.6, 1.0], [2.4, 1.1, 1.3], [3.9, 0.5, 0.8]] : [[-4.1, 1.4, 1.2], [-2.0, 0.7, 1.4], [-0.6, 0.7, 1.35], [1.3, 1.5, 1.7], [3.4, 0.9, 1.0]];
  for (const [i, [x, w, h]] of items.entries()) { const t = x! / 12.4 + 0.5, y = 5.3 - 0.6 * 4 * t * (1 - t); out.push(part(xf(cloth({ w0: w!, w1: w! * 0.96, len: h!, cols: d ? 1 : 2, rows: d ? 1 : 4, thick: 0.02 }), { p: [x!, y, 0] }), { c: ['#c9bfa4', '#8a6f5a', '#b7ab90', '#77818a', '#a3564c', '#d3cab2'][(i + v * 2) % 6]!, v: 0.05, top: 0, surf: 'cloth', sway: swing(y, 0.1 + r() * 0.05) })); }
  return out;
}
/** Lanterns on long cords, for a crown that begins nine metres up. */
export function treeLights(_v: number, d: Detail): Prop {
  const cords: Poly[] = [], caps: Poly[] = [], glass: Poly[] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, q = 3.0 + ((i * 5) % 4) * 1.15, y = 3.9 + ((i * 7) % 5) * 0.62, p: V3 = [Math.sin(a) * q, y, Math.cos(a) * q]; cords.push(tube([[p[0], y + 0.25, p[2]], [p[0] * 0.96, 11.5, p[2] * 0.96]], [0.012, 0.012], 3)); caps.push(xf(join(loft([{ y: 0.13, r: 0.17 }, { y: 0.3, r: 0.03 }], { n: 6 }), loft([{ y: -0.2, r: 0.12 }, { y: -0.15, r: 0.13 }], { n: 6 })), { p })); glass.push(xf(loft([{ y: -0.16, r: 0.1 }, { y: 0.13, r: 0.13 }], { n: 6 }), { p })); }
  return [part(join(...glass), { c: '#ffc070', glow: 1, v: 0, surf: 'none' }), ...(d ? [] : [part(join(...cords), linen), part(join(...caps), iron)])];
}
/** A bench all the way round a trunk, worn where people like to sit. */
export function treeRing(_v: number, d: Detail): Prop {
  const n = 10, seat: Poly[] = [], legs: Poly[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = 2 * 2.25 * Math.tan(Math.PI / n); for (const [q, k] of (d ? [[2.05, 1]] : [[1.9, 0.86], [2.1, 0.94], [2.3, 1.02]]) as [number, number][]) seat.push(xf(block(w * k, 0.07, d ? 0.6 : 0.18), { p: [Math.sin(a) * q, 0.5, Math.cos(a) * q], r: [0, a, 0] })); if (!d) legs.push(xf(block(0.12, 0.5, 0.5, { y0: -0.1 }), { p: [Math.sin(a + Math.PI / n) * 2.1, 0, Math.cos(a + Math.PI / n) * 2.1], r: [0, a + Math.PI / n, 0] }), xf(block(w * 0.82, 0.3, 0.06, { y0: 0.62 }), { p: [Math.sin(a) * 1.72, 0, Math.cos(a) * 1.72], r: [-0.1, a, 0] })); }
  const kerb = loft([{ y: -0.2, r: 2.95 }, { y: 0.12, r: 2.9 }, { y: 0.14, r: 2.6 }, { y: 0.05, r: 2.55 }], { n: 20, capTop: false });
  return [part(kerb, stone(0.4)), part(loft([{ y: 0.02, r: 2.6 }, { y: 0.09, r: 2.5 }], { n: 16 }), { c: '#6d6a3c', v: 0.1, surf: 'turf' }), part(join(...seat), plank), ...(d ? [] : [part(join(...legs), timber)])];
}
/**
 * What is done here, for those who cannot read: a boot, a loaf, shears, a fish; hammer and anvil, a helmet, mortar and leaf, a
 * key, a candle, a ledger with a seal, a tankard. Hangs square to a wall, three metres up, and is cut out large enough to be read from
 * across a street: pale shape, dark board.
 */
export function shopSign(v: number, d: Detail): Prop {
  const y = 3.3, z = 0.76, big = v > 3, k = big ? 1.18 : 1, out: Prop = [part(join(xf(block(0.07, 0.07, 1.35), { p: [0, y + 0.62 * k, 0.62] }), xf(block(0.05, 0.05, 0.86), { p: [0, y + 0.36 * k, 0.34], r: [0.72, 0, 0] }), ...(d ? [] : [-1, 1].map((s) => tube([[0, y + 0.42 * k, z + s * 0.26], [0, y + 0.6 * k, z + s * 0.26]], [0.02, 0.02], 3)))), iron), part(big ? xf(loft([{ y: -0.05, r: 0.56 }, { y: 0.05, r: 0.56 }], { n: d ? 9 : 18 }), { p: [0, y, z], r: [0, 0, Math.PI / 2] }) : xf(block(0.09, 0.84, 0.92, { bev: 0.03 }), { p: [0, y, z] }), { c: ['#5e2a27', '#33504c', '#4c3d25', '#2f3b50', '#3b2a22', '#33424e', '#2f4a35', '#4a3a26', '#3a2f45', '#4e2b2b', '#5a3d1f'][v]!, v: 0.05, surf: 'timber' })];
  if (d) return out;
  const b = (w: number, h: number, x = 0, yy = 0, r = 0, tx = 1): Poly => xf(block(w, h, 0.06, { tx }), { p: [x, yy, 0], r: [0, 0, r] }), disc = (rx: number, ry: number, x = 0, yy = 0): Poly => xf(loft([{ y: -0.03, rx, rz: ry }, { y: 0.03, rx, rz: ry }], { n: 12 }), { p: [x, yy, 0], r: [Math.PI / 2, 0, 0] });
  const shape: Poly[] = [
    [b(0.2, 0.46, -0.08, 0.08), b(0.46, 0.17, 0.06, -0.2), b(0.24, 0.06, -0.08, 0.32)], [disc(0.31, 0.17), b(0.03, 0.24, -0.12, 0.02, 0.3), b(0.03, 0.26, 0, 0.02, 0.3), b(0.03, 0.24, 0.12, 0.02, 0.3)], [b(0.07, 0.6, 0, 0.06, 0.3), b(0.07, 0.6, 0, 0.06, -0.3), disc(0.09, 0.11, 0.12, -0.27), disc(0.09, 0.11, -0.12, -0.27)], [disc(0.3, 0.13, -0.04), b(0.2, 0.26, 0.29, 0, Math.PI / 2, 0.3)],
    // The smith: an anvil, and the hammer over it.
    [b(0.62, 0.15, 0.02, 0.0), b(0.2, 0.16, 0.36, 0.01, -Math.PI / 2, 0.25), b(0.2, 0.18, 0, -0.16), b(0.42, 0.1, 0, -0.29), b(0.05, 0.36, -0.12, 0.28, 0.75), b(0.24, 0.13, 0.03, 0.37, 0.75)],
    // The armourer: a helmet with its slit left out.
    [b(0.44, 0.2, 0, 0.2, 0, 0.5), b(0.44, 0.1, 0, 0.05), b(0.17, 0.09, -0.135, -0.05), b(0.17, 0.09, 0.135, -0.05), b(0.44, 0.24, 0, -0.22, Math.PI, 0.8), b(0.05, 0.16, 0, 0.36)],
    // Herbs: a mortar, its pestle, and a leaf.
    [b(0.42, 0.28, 0, -0.18, Math.PI, 0.66), b(0.5, 0.07, 0, 0.0), b(0.3, 0.07, 0, -0.35), b(0.07, 0.4, 0.15, 0.16, -0.5), disc(0.08, 0.17, -0.12, 0.2)],
    // The storehouse: a key.
    [disc(0.17, 0.17, 0, 0.24), b(0.08, 0.5, 0, -0.1), b(0.2, 0.08, 0.1, -0.31), b(0.15, 0.08, 0.08, -0.17)],
    // The chandler, and whoever lights things that are not candles: a flame on a stick.
    [b(0.13, 0.4, 0, -0.16), b(0.36, 0.07, 0, -0.38), disc(0.085, 0.17, 0, 0.2), b(0.1, 0.12, 0, 0.4, 0, 0.05)],
    // The hall: a book, and a seal on it.
    [b(0.27, 0.42, -0.15, 0.03, 0.06), b(0.27, 0.42, 0.15, 0.03, -0.06), disc(0.1, 0.1, 0, -0.26), b(0.06, 0.16, -0.05, -0.38, 0.3), b(0.06, 0.16, 0.05, -0.38, -0.3)],
    // The inn: a tankard with the froth running over.
    [b(0.34, 0.46, -0.05, -0.08), b(0.4, 0.12, -0.05, 0.2), disc(0.09, 0.07, -0.18, 0.28), disc(0.1, 0.08, 0.0, 0.3), b(0.07, 0.3, 0.27, -0.06), b(0.14, 0.07, 0.2, 0.09), b(0.14, 0.07, 0.2, -0.2)],
  ][v]!;
  return [...out, ...[-1, 1].map((s) => part(xf(join(...shape), { p: [s * 0.075, y, z], r: [0, (s * Math.PI) / 2, 0], s: k }), { c: '#e3c57c', v: 0.04, glow: 0.24, surf: 'none' }))];
}
/** Up a wall and round a window: grows flat, faces +z. */
export function ivy(v: number, d: Detail): Prop {
  const r = mulberry32(v * 7 + 90), out: Poly[] = [];
  if (!d) return creeper(r, 112, (t) => [Math.sin(t * 4 + v) * 0.45, t * 4.7, 1.25 - t * 0.6 + 0.5 * Math.sin(t * 5 + v * 2)], ['#3d5230', '#52693a', '#6d7f45']);
  for (let i = 0; i < 16; i++) { const t = r() ** 0.8, y = t * 4.6, w = 1.25 - t * 0.6 + 0.5 * Math.sin(t * 5 + v * 2); out.push(xf(rock(r, 0.42 + r() * 0.16, { detail: 0, cuts: 0, rough: 0.3, squash: [1.1, 1, 0.34] }), { p: [(r() - 0.5) * 2 * w + Math.sin(t * 4 + v) * 0.45, y, 0.03 + r() * 0.05], r: [0, 0, r() * 3] })); }
  return [part(join(...out), { c: (f) => (f.ny > 0.25 ? '#6d8246' : f.g % 6 === 2 ? '#8a7a3c' : '#4d6338'), v: 0.12, surf: 'leaf' })];
}
/** For whoever comes home late: a horn lantern on a crooked stick, or on an iron hook, leaning against whatever stands beside the way. It burns on the side of the way, +z. */
export function crookLight(v: number, d: Detail): Prop {
  const y = 1.98, z = 0.36, hook: V3[] = v ? [[0, -0.3, 0], [0, 2.2, 0.01], [0, 2.36, 0.12], [0, 2.34, 0.3], [0, 2.26, z]] : [[0.03, -0.3, 0.02], [-0.03, 0.9, 0], [0.02, 1.9, 0.01], [0, 2.3, 0.08], [0.01, 2.46, 0.22], [0, 2.36, 0.36], [0, 2.27, z]];
  const out: Prop = [part(tube(hook, hook.map((_, i) => (v ? 0.022 : 0.04 - i * 0.0035)), d ? 3 : 5), v ? iron : timber), part(xf(loft([{ y: -0.14, r: 0.075 }, { y: 0.1, r: 0.1 }], { n: d ? 4 : 6 }), { p: [0, y, z] }), { c: '#ffc070', glow: 1, v: 0, surf: 'none' })];
  if (!d) out.push(part(join(xf(loft([{ y: 0.1, r: 0.14 }, { y: 0.23, r: 0.02 }], { n: 6 }), { p: [0, y, z] }), xf(loft([{ y: -0.17, r: 0.1 }, { y: -0.14, r: 0.1 }], { n: 6 }), { p: [0, y, z] }), tube([[0, y + 0.22, z], [0, 2.28, z]], [0.012, 0.012], 3)), iron));
  return out;
}
/** A tub with something in it that has been watered. */
export function planter(v: number, d: Detail): Prop {
  const r = mulberry32(v + 17), out: Prop = [part(loft([{ y: 0, r: 0.3 }, { y: 0.42, r: 0.38 }, { y: 0.42, r: 0.33 }, { y: 0.36, r: 0.32 }], { n: 10 }), plank)];
  if (d) return [...out, part(join(...Array.from({ length: 3 }, (_, i) => xf(rock(r, 0.17 + r() * 0.1, { detail: 0, cuts: 0, rough: 0.25 }), { p: [Math.sin(i * 2.4) * 0.2, 0.5 + (i % 3) * 0.11, Math.cos(i * 2.4) * 0.2] }))), { c: (f) => (f.ny > 0.2 ? '#6f8a46' : '#4d6636'), v: 0.12, surf: 'leaf' })];
  const spots = Array.from({ length: 11 }, (_, i): V3 => { const a = i * 2.39996, q = 0.27 * Math.sqrt((i + 0.5) / 11); return [Math.sin(a) * q, 0.36, Math.cos(a) * q]; });
  out.push(...planted(r, spots, (['wildflower', 'blossom', 'bells'] as const)[v % 3]!, 0.52, ['#3f5530', '#54703a', '#6f8a46'], ['#d8696a', '#e0b85a', '#c9b7e0'][v % 3]!));
  return out;
}
/** A table in front of an inn, two benches, and what the last ones left on it. Stays inside 1.1 by 0.85. */
export function tavernTable(v: number, d: Detail): Prop {
  const legs = [-0.8, 0.8].flatMap((x) => [xf(block(0.1, 0.86, 0.1, { y0: 0 }), { p: [x, -0.05, 0.16], r: [0.22, 0, 0] }), xf(block(0.1, 0.86, 0.1, { y0: 0 }), { p: [x, -0.05, -0.16], r: [-0.22, 0, 0] })]);
  const out: Prop = [part(join(xf(block(2.1, 0.08, 0.66), { p: [0, 0.8, 0], r: [0, 0, v ? 0.012 : -0.01] }), ...[-0.64, 0.64].map((z) => xf(block(2.0, 0.07, 0.26), { p: [0, 0.44, z] }))), plank), part(join(...legs, ...[-0.75, 0.75].flatMap((x) => [-0.64, 0.64].map((z) => xf(block(0.09, 0.46, 0.22, { y0: -0.04 }), { p: [x, 0, z] })))), timber)];
  if (d) return out;
  out.push(part(join(...(v ? [[-0.5, 0.1], [0.2, -0.16], [0.62, 0.12]] : [[-0.2, 0.14], [0.45, -0.1]]).map(([x, z]) => xf(loft([{ y: 0, r: 0.065 }, { y: 0.16, r: 0.06 }], { n: 7 }), { p: [x!, 0.84, z!] })), xf(loft([{ y: 0, r: 0.17 }, { y: 0.03, r: 0.2 }], { n: 10 }), { p: [v ? -0.1 : -0.62, 0.84, 0.02] })), { c: '#8f8876', v: 0.08, top: 0.2, surf: 'metal' }), part(xf(rock(mulberry32(v + 2), 0.12, { detail: 1, cuts: 0, squash: [1.4, 0.7, 0.9] }), { p: [v ? -0.1 : -0.62, 0.93, 0.02] }), { c: '#b98549', v: 0.1, surf: 'none' }));
  return out;
}
/** Paving laid in a pattern round the fountain: three rings of pale and dark slabs, and eight rays. It is said to be a map. Nobody says of what. */
export function rosette(_v: number, d: Detail): Prop {
  const r = mulberry32(88), pale: Poly[] = [], dark: Poly[] = [];
  const slab = (a0: number, a1: number, q0: number, q1: number, into: Poly[]): void => { const g = 0.035, y = 0.055 + r() * 0.012, at = (a: number, q: number, up: number): V3 => [Math.sin(a) * q, up, Math.cos(a) * q], m = g / q0; into.push({ p: [...at(a0 + m, q0 + g, y), ...at(a1 - m, q0 + g, y), ...at(a1 - m, q1 - g, y), ...at(a0 + m, q1 - g, y)], f: [0, 2, 1, 0, 3, 2], g: [0, 0] }); };
  const ring = (q0: number, q1: number, n: number, turn: number, into: (i: number) => Poly[]): void => { for (let i = 0; i < n; i++) slab(((i + turn) / n) * TAU, ((i + turn + 1) / n) * TAU, q0, q1, into(i)); };
  ring(3.0, 3.7, d ? 16 : 26, 0, () => pale); ring(3.7, 4.05, d ? 16 : 40, 0.5, () => dark);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, long = i % 2 ? 7.4 : 9.2; for (let q = 4.05, k = 0; q < long; q += 0.86, k++) { const w = (0.62 * (1 - (q - 4.05) / (long - 3.2))) / q; slab(a - w, a, q, Math.min(long, q + 0.84), k % 2 ? pale : dark); slab(a, a + w, q, Math.min(long, q + 0.84), k % 2 ? dark : pale); } }
  ring(7.0, 7.42, d ? 24 : 56, 0.25, (i) => (i % 7 === 3 ? dark : pale));
  return [part(join(...pale), { c: (f) => (f.g % 5 === 2 ? '#b3a88f' : f.g % 3 ? '#c2b79c' : '#cdc3a8'), v: 0.07, top: 0, surf: 'stone' }), part(join(...dark), { c: (f) => (f.g % 3 ? '#5f6468' : '#6d6a62'), v: 0.08, top: 0, surf: 'stone' })];
}
