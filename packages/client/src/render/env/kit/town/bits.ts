import { mulberry32, type StructureKind } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Card } from '../../../materials/surfaces.ts';
import { iron, plank, stone, timber, type Detail } from '../carpentry.ts';
import { card, cards, crown, leaves, polar, puff, soft } from '../biomes/shapes.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/**
 * What stands in gardens, yards and streets. Many small things that every town has by the hundred: they are all one box of
 * models (`townBit`), so a whole town of them is one draw call. Worn, plain and useful; nothing here is a toy.
 */
const TAU = Math.PI * 2;
const SOIL: Paint = { c: (f) => (f.g % 3 ? '#4a3b2d' : '#554534'), v: 0.07, surf: 'earth' }, STONE: Paint = { ...stone(3, '#8b8475', '#776f61'), fade: [-9, -8, 1], surf: 'stone' }, WICKER: Paint = { c: (f) => (f.g % 4 ? '#7a6343' : '#665138'), v: 0.1, surf: 'timber' }, STRAW: Paint = { c: '#94804f', v: 0.1, top: 0.12, surf: 'thatch' }, GREY: Paint = { ...timber, c: (f) => (f.g % 4 ? '#6f6250' : '#5f5343') };
const rail = (a: V3, b: V3, r: number, n = 5): Poly => tube([a, b], [r, r], n);
const board = (w: number, h: number, t: number, p: V3, r: V3 = [0, 0, 0]): Poly => xf(block(w, h, t, { y0: 0 }), { p, r });
/** Leaves or flowers standing in a row or a heap, as cards. */
function growth(kind: Card, seed: number, at: readonly V3[], w: number, h: number, leaf: readonly [string, string], o: { bloom?: string; n?: number; sway?: number } = {}): Prop {
  const r = mulberry32(seed), dark = cards(), light = cards();
  for (const [i, p] of at.entries()) for (let k = 0; k < (o.n ?? 2); k++) { const a = r() * 3.14 + k * 1.57, s = 0.8 + r() * 0.4; card(kind, [p[0] + (r() - 0.5) * 0.06, p[1] - 0.03, p[2] + (r() - 0.5) * 0.06], [(r() - 0.5) * 0.4, 1, (r() - 0.5) * 0.4], [Math.sin(a), 0, Math.cos(a)], w * s, h * s, (i + k) % 2 ? dark : light); }
  const more = { top: 0, flatUp: true, fade: [0, h * 0.7, 0.6] as [number, number, number], sway: soft(o.sway ?? 0.2), ...(o.bloom ? { bloom: o.bloom } : {}) };
  return [part(dark, { c: leaf[0], v: 0.1, ...more }), part(light, { c: leaf[1], v: 0.1, ...more })];
}
const row = (n: number, l: number, z: number, y = 0.14): V3[] => Array.from({ length: n }, (_, i): V3 => [-l / 2 + (l * (i + 0.5)) / n, y, z]);

/** Between two boards of an old door: what one eats, a different thing in every bed. 3.6 by 1.3. */
function vegBed(v: number, d: Detail): Prop {
  const out: Prop = [part(join(...[-0.34, 0.34].map((z) => xf(block(3.4, 0.17, 0.56, { y0: -0.06, tx: 0.98, tz: 0.55 }), { p: [0, 0, z] }))), SOIL), part(xf(block(3.6, 0.09, 1.3, { y0: -0.08 }), {}), SOIL)];
  if (!d) out.push(part(join(...[-1, 1].flatMap((s) => [board(3.62, 0.15, 0.05, [0, -0.04, s * 0.65], [0, s * 0.006, 0]), board(0.05, 0.14, 1.3, [s * 1.8, -0.04, 0])])), GREY));
  const n = d ? 5 : 9, sort = v % 6, rows = [...row(n, 3.3, -0.34), ...row(n, 3.3, 0.34)];
  if (sort === 0) out.push(...cabbages(rows, d, '#5f7550', '#7d9068')); else if (sort === 1) out.push(...growth('frond', v, rows, 0.34, 0.42, ['#56743a', '#6b8745'], { n: d ? 1 : 2 })); else if (sort === 2) out.push(...growth('tussock', v, rows, 0.26, 0.5, ['#6b8050', '#85965e'], { n: d ? 1 : 2 }));
  else if (sort === 3) out.push(...growth('bigleaf', v, d ? rows : [...row(6, 3.2, -0.3), ...row(6, 3.2, 0.32)], 0.62, 0.42, ['#4c6a38', '#668243'], { n: 2 }), ...(d ? [] : [part(join(...[[-1.1, 0.1], [0.5, -0.15], [1.3, 0.4]].map(([x, z], i) => xf(rock(mulberry32(i), 0.17 + i * 0.02, { detail: 1, cuts: 0, rough: 0.04, squash: [1.15, 0.8, 1] }), { p: [x!, 0.2, z!] }))), { c: '#b0713a', v: 0.08, top: 0.14, surf: 'none' })]));
  else if (sort === 4) { out.push(...cabbages(row(n, 3.3, -0.34), d, '#6a5262', '#80697a')); out.push(...growth('tussock', v, row(n, 3.3, 0.34), 0.22, 0.46, ['#71875a', '#8c9c66'], { n: d ? 1 : 2 })); } else out.push(...growth('bigleaf', v, rows, 0.32, 0.3, ['#587a3c', '#76934c'], { n: d ? 1 : 2 }));
  return out;
}
function cabbages(at: readonly V3[], d: Detail, a: string, b: string): Prop { const r = mulberry32(7), hearts: Poly[] = []; for (const p of at) { const s = 0.15 + r() * 0.05; hearts.push(xf(loft([{ y: 0, r: s * 0.55 }, { y: s * 0.5, r: s * 1.05 }, { y: s * 1.05, r: s * 0.8 }, { y: s * 1.35, r: s * 0.2 }], { n: d ? 5 : 8 }), { p: [p[0], p[1] - 0.04, p[2]], r: [0, r() * 3, 0] })); } return [part(join(...hearts), { c: b, v: 0.12, top: 0.16, surf: 'leaf' }), ...growth('bigleaf', 9, at, 0.44, 0.26, [a, b], { n: d ? 1 : 3, sway: 0.03 })]; }

/** Hazel poles tied at the top, and beans that have found their way up. */
function beanRow(v: number, d: Detail): Prop {
  const n = d ? 4 : 7, poles: Poly[] = []; for (let i = 0; i < n; i++) { const x = -1.45 + (2.9 * i) / (n - 1); poles.push(rail([x, -0.1, -0.28], [x + 0.05, 1.95, 0.1], 0.022, 4), rail([x, -0.1, 0.28], [x - 0.05, 1.95, -0.1], 0.022, 4)); } poles.push(rail([-1.6, 1.78, 0], [1.6, 1.8, 0], 0.024, 4));
  const c = crown(), r = mulberry32(v + 4); for (let i = 0; i < n; i++) puff(c, r, [-1.4 + (2.8 * i) / (n - 1), 0.88, 0], [0.3, 0.92, 0.26], { card: 'bough', n: d ? 4 : 11, size: d ? 0.7 : 0.42, bloom: ['blossom', v % 2 ? 0.2 : 0.1] });
  return [part(join(...poles), GREY), part(xf(block(3.3, 0.14, 0.7, { y0: -0.08, tz: 0.7 }), {}), SOIL), ...leaves(c, ['#3f5a2c', '#5f7c3c', '#84994f'], { round: [0, 0.4, 0], bloom: v % 2 ? '#b8493a' : '#e4dccb', sway: soft(0.02) })];
}

const BLOOMS = ['#a8495a', '#c9a24a', '#7f6fa6', '#d6cfc0', '#b86a4c', '#8a5f8f'] as const;
/** Along a wall or a path: stones for an edge, and whatever has seeded itself among what was planted. 2.4 by 0.75. */
function flowerBorder(v: number, d: Detail): Prop {
  const r = mulberry32(v * 7 + 3), at: V3[] = [], back: V3[] = [], n = d ? 5 : 11; for (let i = 0; i < n; i++) { at.push([-1.05 + (2.1 * i) / (n - 1), 0.04, 0.1 + (r() - 0.5) * 0.3]); if (i % 2) back.push([-1.05 + (2.1 * i) / (n - 1), 0.04, -0.16]); }
  const out: Prop = [part(xf(block(2.4, 0.13, 0.72, { y0: -0.08, tx: 0.98, tz: 0.9 }), {}), SOIL), ...growth('wildflower', v + 20, at, 0.5, 0.44, ['#5a7040', '#708549'], { bloom: BLOOMS[v % 6]!, n: d ? 1 : 2, sway: 0.25 }), ...growth(v % 2 ? 'spire' : 'bells', v + 30, back, 0.4, v % 2 ? 0.95 : 0.62, ['#566c3e', '#6b8048'], { bloom: BLOOMS[(v + 2) % 6]!, n: d ? 1 : 2, sway: 0.2 })];
  if (!d) out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(rock(r, 0.13 + r() * 0.03, { detail: 1, cuts: 1, squash: [1.25, 0.7, 0.8] }), { p: [-1.1 + i * 0.275, 0.03, 0.38], r: [0, r() * 0.5, 0] }))), STONE));
  return out;
}
function gardenGate(v: number, d: Detail): Prop {
  const posts = [-1, 1].map((s) => xf(block(0.17, 1.35, 0.17, { y0: -0.2, bev: d ? 0 : 0.02 }), { p: [s * 0.74, 0, 0] })), n = 5, leaf = join(...Array.from({ length: n }, (_, i) => board(0.17, 0.92 + (v % 2 ? 0.1 * Math.sin((i / (n - 1)) * Math.PI) : 0), 0.035, [-0.02 + i * 0.26, 0.08, 0])), board(1.2, 0.09, 0.05, [0.52, 0.26, -0.035]), board(1.2, 0.09, 0.05, [0.52, 0.78, -0.035]));
  return [part(join(...posts), timber), part(xf(leaf, { r: [0, 1.12, 0], p: [-0.64, 0, -0.04] }), v % 2 ? plank : GREY), ...(d ? [] : [part(join(...[-1, 1].map((s) => xf(loft([{ y: 0, r: 0.11 }, { y: 0.09, r: 0.1 }, { y: 0.17, r: 0.02 }], { n: 6 }), { p: [s * 0.74, 1.15, 0] }))), timber)])];
}
function roseArch(v: number, d: Detail): Prop {
  const w = 0.82, hoop = (z: number): Poly => tube([[-w, -0.1, z], [-w, 1.55, z], [-w * 0.72, 2.1, z], [0, 2.36, z], [w * 0.72, 2.1, z], [w, 1.55, z], [w, -0.1, z]], [0.035, 0.035, 0.03, 0.03, 0.03, 0.035, 0.035], 5), c = crown(), r = mulberry32(v + 9), at: V3[] = [[-w, 0.5, 0], [-w, 1.1, 0], [-w, 1.65, 0], [-w * 0.6, 2.18, 0], [0, 2.42, 0], [w * 0.6, 2.18, 0], [w, 1.6, 0], [w, 0.9, 0]];
  for (const p of at) puff(c, r, p, [0.26, 0.34, 0.34], { card: 'bough', n: d ? 3 : 8, size: d ? 0.6 : 0.36, bloom: ['blossom', 0.4] });
  return [part(join(hoop(-0.24), hoop(0.24), ...(d ? [] : [0.5, 1, 1.5].flatMap((y) => [-1, 1].map((s) => rail([s * w, y, -0.24], [s * w, y, 0.24], 0.018, 4))))), GREY), ...leaves(c, ['#3d5630', '#567040', '#7c8f52'], { round: [0, 1.2, 0], bloom: ['#b4596a', '#d8cbb4', '#a8505a'][v % 3]!, sway: soft(0.01) })];
}
const lean = (w: number, z: number, h: number, up: number, d: Detail, c = '#5b4a3a'): Prop[number] => part(join(...Array.from({ length: d ? 1 : 4 }, (_, i) => { const n = d ? 1 : 4, l = Math.hypot(z, up) + 0.3; return xf(block(w + 0.24, 0.07, l / n + 0.06), { r: [Math.atan2(up, z), 0, 0], p: [0, h + up / 2 + (d ? 0 : 0.03) + ((i + 0.5) / n - 0.5) * -up * 1.1, ((i + 0.5) / n - 0.5) * z * 1.1] }); })), { c, v: 0.1, top: 0.1, surf: 'timber' });
function shed(v: number, d: Detail): Prop {
  const w = 2.5, z = 1.9, out: Prop = [part(join(...Array.from({ length: d ? 1 : 9 }, (_, i) => { const n = d ? 1 : 9; return xf(block(w / n - (d ? 0 : 0.015), 2, 0.06, { y0: 0 }), { p: [-w / 2 + ((i + 0.5) * w) / n, 0, -z / 2] }); }), ...[-1, 1].flatMap((s) => [xf(block(0.06, 2.1, z, { y0: 0 }), { p: [s * (w / 2), 0, 0] })]), xf(block(w * 0.36, 2.25, 0.06, { y0: 0 }), { p: [-w * 0.32, 0, z / 2] }), xf(block(w * 0.18, 2.25, 0.06, { y0: 0 }), { p: [w * 0.41, 0, z / 2] })), v % 2 ? GREY : plank), lean(w, z, 1.98, 0.42, d, v % 2 ? '#5b4a3a' : '#4e453b'), part(xf(block(0.04, 1.9, 0.86, { y0: 0.04 }), { p: [0.75, 0, z / 2 + 0.4], r: [0, 0.35, 0] }), plank), part(xf(block(w - 0.1, 0.1, z - 0.1, { y0: -0.06 }), {}), SOIL)];
  if (!d) out.push(part(join(...[-0.9, -0.62].map((x, i) => rail([x, 0, z / 2 + 0.2], [x + 0.1, 1.7 - i * 0.2, z / 2 + 0.05], 0.022, 5))), timber), part(join(xf(block(0.24, 0.3, 0.03), { p: [-0.8, 1.68, z / 2 + 0.06], r: [0.1, 0, 0] }), xf(block(0.3, 0.04, 0.12), { p: [-0.53, 1.5, z / 2 + 0.08] })), iron));
  return out;
}
function henHouse(v: number, d: Detail): Prop {
  const out: Prop = [part(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(block(0.09, 0.5, 0.09, { y0: -0.05 }), { p: [x * 0.72, 0, z * 0.5] })))), timber), part(join(xf(block(1.6, 0.82, 1.15, { y0: 0.42 }), {})), v % 2 ? GREY : { ...plank, c: (f) => (f.g % 3 ? '#77654d' : '#665540') })];
  for (const s of [-1, 1]) out.push(part(xf(block(1.86, 0.07, 0.86), { r: [s * 0.62, 0, 0], p: [0, 1.48, s * 0.34] }), STRAW));
  out.push(part(xf(block(0.32, 0.4, 0.04), { p: [0.35, 0.68, 0.59] }), { c: '#1f1a16', surf: 'none' }), part(join(xf(block(0.3, 0.04, 1.1), { p: [0.35, 0.24, 1.02], r: [0.42, 0, 0] }), ...(d ? [] : Array.from({ length: 5 }, (_, i) => xf(block(0.3, 0.03, 0.04), { p: [0.35, 0.09 + i * 0.09, 1.42 - i * 0.2], r: [0.42, 0, 0] })))), plank));
  return out;
}
function compost(v: number, d: Detail): Prop {
  const sides: Poly[] = []; for (const x of [-0.95, 0, 0.95]) sides.push(...(d ? [xf(block(0.07, 0.8, 1, { y0: 0 }), { p: [x, 0, 0] })] : [0, 1, 2, 3].map((i) => board(0.05, 0.15, 1.02, [x, 0.03 + i * 0.2, 0])))); sides.push(...[0, 1, 2, 3].map((i) => board(1.95, 0.15, 0.05, [0, 0.03 + i * 0.2, -0.5])), board(0.95, 0.3, 0.05, [-0.47, 0, 0.5]));
  const r = mulberry32(v + 2), heap = (x: number, h: number, c: string): Prop[number] => part(xf(rock(r, 0.5, { detail: d ? 0 : 2, cuts: 0, rough: 0.16, squash: [0.9, h, 0.9] }), { p: [x, 0.1, 0] }), { c, v: 0.14, top: 0.1, surf: 'earth' });
  return [part(join(...sides), GREY), heap(-0.47, 1.15, '#4b4028'), heap(0.47, 0.8, '#5c5a30')];
}
function washLine(v: number, d: Detail): Prop {
  const w = 1.85, y = 1.95, out: Prop = [part(join(...[-1, 1].map((s) => xf(join(block(0.1, 2.2, 0.1, { y0: -0.2 }), xf(block(0.08, 0.08, 0.62), { p: [0, 1.93, 0] })), { p: [s * w, 0, 0], r: [0, 0, s * 0.03] }))), timber), part(join(...[-0.2, 0.2].map((z) => tube([[-w, y, z], [0, y - 0.1, z], [w, y, z]], [0.008, 0.008, 0.008], 3))), { c: '#b8ac90', surf: 'none' })], r = mulberry32(v + 12);
  const items: [number, number, number, number, string][] = v % 2 ? [[-1.2, 0.8, 1.15, -0.2, '#c9c0aa'], [-0.3, 0.6, 0.7, -0.2, '#8a5f52'], [0.75, 0.95, 1.2, -0.2, '#bdb39b'], [-0.8, 0.5, 0.8, 0.2, '#6d7881'], [0.5, 0.5, 0.6, 0.2, '#a9987a']] : [[-1.0, 1.05, 1.25, 0.2, '#cfc6b0'], [0.3, 0.55, 0.85, 0.2, '#7b6a58'], [1.15, 0.6, 0.7, 0.2, '#98595a'], [-0.4, 0.8, 1.05, -0.2, '#b9b199'], [0.95, 0.5, 0.9, -0.2, '#77806a']];
  for (const [x, iw, h, z, c] of items) out.push(part(xf(cloth({ w0: iw, w1: iw * 0.96, len: h, cols: d ? 1 : 2, rows: d ? 1 : 3, thick: 0.02 }), { p: [x, y - 0.07, z] }), { c, v: 0.05, top: 0, surf: 'cloth', sway: (_x, q) => Math.max(0, y - q) * (0.09 + r() * 0.001) }));
  return out;
}
const barrel = (r: number, h: number, n: number): Poly => loft([{ y: 0, r: r * 0.84 }, { y: h * 0.3, r }, { y: h * 0.7, r }, { y: h, r: r * 0.84 }], { n });
function rainBarrel(_v: number, d: Detail): Prop { return [part(xf(barrel(0.36, 0.95, d ? 8 : 12), { p: [0, 0.14, 0] }), plank), part(join(...[0.3, 0.86].map((y) => loft([{ y: y - 0.03, r: 0.375 }, { y: y + 0.03, r: 0.375 }], { n: d ? 8 : 12, capTop: false, capBot: false }))), iron), part(loft([{ y: 1.02, r: 0.29 }, { y: 1.03, r: 0.29 }], { n: 10 }), { c: '#2b3a3a', surf: 'none' }), part(xf(block(0.62, 0.16, 0.62, { y0: 0, bev: 0.02 }), {}), STONE)]; }
const wheel = (r: number, w: number, d: Detail): Poly => { const n = d ? 8 : 14, out: Poly[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; out.push(tube([[0, Math.sin(a) * r, Math.cos(a) * r], [0, Math.sin(b) * r, Math.cos(b) * r]], [w, w], 4)); } for (let i = 0; i < (d ? 2 : 4); i++) out.push(xf(block(w * 0.9, r * 1.95, w), { r: [(i / (d ? 2 : 4)) * Math.PI, 0, 0] })); return join(...out); };
function handCart(v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(0.8, 0.07, 1.25), { p: [0, 0.5, 0], r: [0.1, 0, 0] }), ...[-1, 1].flatMap((s) => [xf(block(0.05, 0.3, 1.25), { p: [s * 0.4, 0.66, 0], r: [0.1, 0, s * -0.1] }), rail([s * 0.36, 0.5, 0.3], [s * 0.3, 0.78, 1.5], 0.032), xf(block(0.06, 0.45, 0.06, { y0: 0 }), { p: [s * 0.34, 0, 0.55] })]), xf(block(0.8, 0.3, 0.05), { p: [0, 0.72, -0.62] })), plank), part(xf(wheel(0.34, 0.045, d), { p: [0, 0.34, -0.72] }), timber)];
  out.push(part(xf(rock(mulberry32(v), 0.36, { detail: d ? 0 : 1, cuts: 0, rough: 0.2, squash: [1, 0.55, 1.35] }), { p: [0, 0.68, 0] }), v % 2 ? { c: '#5c4b36', v: 0.12, surf: 'earth' } : STRAW)); return out;
}
function planterBox(v: number, d: Detail): Prop { return [part(join(xf(block(1.4, 0.44, 0.54, { y0: 0, bev: d ? 0 : 0.03, tx: 1.04, tz: 1.08 }), {})), STONE), part(xf(block(1.26, 0.05, 0.42), { p: [0, 0.43, 0] }), SOIL), ...growth('wildflower', v + 3, row(d ? 4 : 8, 1.2, 0, 0.42), 0.46, 0.42, ['#556c3e', '#6d8249'], { bloom: BLOOMS[v % 6]!, n: 2, sway: 0.15 })]; }
function bollard(_v: number, d: Detail): Prop { return [part(loft([{ y: -0.2, r: 0.19 }, { y: 0.08, r: 0.18 }, { y: 0.62, r: 0.145 }, { y: 0.66, r: 0.17 }, { y: 0.74, r: 0.17 }, { y: 0.84, r: 0.09 }, { y: 0.86, r: 0.01 }], { n: d ? 6 : 10 }), STONE)]; }
function pump(_v: number, d: Detail): Prop { return [part(join(xf(block(0.3, 1.3, 0.3, { y0: 0, bev: 0.02 }), {}), xf(block(0.4, 0.1, 0.4, { bev: 0.02 }), { p: [0, 1.32, 0] })), timber), part(join(tube([[0, 0.86, 0.1], [0, 0.9, 0.34], [0, 0.78, 0.4]], [0.05, 0.045, 0.04], 6), rail([0.2, 1.1, 0], [0.62, 0.72, 0], 0.024)), iron), part(xf(block(0.8, 0.3, 0.5, { y0: 0, bev: d ? 0 : 0.03 }), { p: [0, 0, 0.5] }), STONE), part(xf(block(0.64, 0.02, 0.34), { p: [0, 0.29, 0.5] }), { c: '#33494a', surf: 'none' })]; }
function trough(_v: number, d: Detail): Prop { return [part(join(xf(block(2.2, 0.56, 0.8, { y0: 0, bev: d ? 0 : 0.04 }), {})), STONE), part(xf(block(1.94, 0.02, 0.54), { p: [0, 0.565, 0] }), { c: '#30474a', surf: 'none' }), ...(d ? [] : [part(join(...[-0.95, 0.95].map((x) => xf(block(0.3, 0.16, 0.9, { y0: -0.02 }), { p: [x, 0, 0] }))), STONE)])]; }
/** A trestle with what came in this morning. */
function produce(v: number, d: Detail): Prop {
  const r = mulberry32(v + 8), out: Prop = [part(join(...[-0.8, 0.8].flatMap((x) => [rail([x, 0, -0.36], [x, 0.7, 0.24], 0.035), rail([x, 0, 0.36], [x, 0.7, -0.24], 0.035)]), xf(block(2.2, 0.06, 0.9), { p: [0, 0.72, 0], r: [0.1, 0, 0] })), plank)], KINDS = [['#a5432f', 0.075], ['#7f8f45', 0.085], ['#c08a35', 0.07], ['#8a5a3a', 0.08], ['#6f4b5e', 0.1], ['#b9ad84', 0.09]] as const;
  for (let i = 0; i < 4; i++) { const x = -0.8 + i * 0.53, [c, s] = KINDS[(i + v * 2) % 6]!; out.push(part(xf(join(block(0.48, 0.05, 0.72), ...[-1, 1].flatMap((q) => [xf(block(0.03, 0.17, 0.72), { p: [q * 0.23, 0.07, 0] }), xf(block(0.48, 0.17, 0.03), { p: [0, 0.07, q * 0.35] })])), { p: [x, 0.79, 0], r: [0.1, 0, 0] }), WICKER)); const heap: Poly[] = []; if (d) heap.push(xf(rock(r, 0.24, { detail: 0, cuts: 0, squash: [0.9, 0.5, 1.3] }), { p: [x, 0.88, 0] })); else for (let k = 0; k < 15; k++) heap.push(xf(rock(r, s, { detail: 0, cuts: 0, rough: 0.05 }), { p: [x - 0.14 + (k % 3) * 0.14, 0.89 + (k > 9 ? 0.09 : 0) - 0.07 * (Math.floor((k % 10) / 3) * 0.24 - 0.3), -0.26 + Math.floor((k % 10) / 3) * 0.17] })); out.push(part(join(...heap), { c, v: 0.14, top: 0.18, surf: 'none' })); }
  return out;
}
function dovecote(_v: number, d: Detail): Prop { const y = 2.7; return [part(join(loft([{ y: -0.3, r: 0.13 }, { y: y, r: 0.1 }], { n: 6 }), xf(block(1.3, 0.07, 1.3, { bev: 0.02 }), { p: [0, y, 0] })), timber), part(loft([{ y, r: 0.48 }, { y: y + 0.95, r: 0.48 }], { n: 8 }), { c: '#a89c82', v: 0.06, surf: 'plaster' }), part(loft([{ y: y + 0.92, r: 0.72 }, { y: y + 1.7, r: 0.03 }], { n: 8 }), { c: '#5c4636', v: 0.09, surf: 'slate' }), ...(d ? [] : [part(join(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * TAU; return xf(block(0.17, 0.22, 0.03, { bev: 0.01 }), { p: polar(a, 0.455, y + (i % 2 ? 0.3 : 0.62)), r: [0, a, 0] }); })), { c: '#1c1712', surf: 'none' })])]; }
function pigSty(v: number, d: Detail): Prop {
  const r = mulberry32(v + 33), wall: Poly[] = [xf(block(3.2, 0.62, 0.28, { y0: -0.1 }), { p: [0, 0, -1.2] }), ...[-1, 1].map((s) => xf(block(0.28, 0.6, 2.5, { y0: -0.1 }), { p: [s * 1.5, 0, 0] })), xf(block(1.9, 0.56, 0.28, { y0: -0.1 }), { p: [-0.6, 0, 1.2] })]; if (!d) for (let i = 0; i < 12; i++) wall.push(xf(rock(r, 0.2, { detail: 1, cuts: 2, squash: [1.3, 0.7, 0.9] }), { p: [i < 6 ? -1.4 + i * 0.55 : (i % 2 ? 1 : -1) * 1.5, 0.56, i < 6 ? -1.2 : -0.8 + (i - 6) * 0.36] }));
  return [part(join(...wall), STONE), part(xf(block(2.9, 0.06, 2.3, { y0: -0.04 }), {}), { c: '#3e3226', v: 0.1, surf: 'mud' }), part(join(xf(block(1.5, 0.07, 1.3), { p: [0.72, 1.15, -0.6], r: [0.22, 0, 0] }), ...[[0.1, -1.1], [1.35, -1.1], [0.1, -0.05], [1.35, -0.05]].map(([x, z]) => xf(block(0.08, 1.15, 0.08, { y0: 0 }), { p: [x!, 0, z!] }))), GREY), part(xf(block(0.9, 0.24, 0.36, { y0: 0 }), { p: [-0.7, 0, 0.6] }), timber)];
}
function chopBlock(_v: number, d: Detail): Prop { return [part(loft([{ y: -0.05, r: 0.36 }, { y: 0.5, r: 0.32 }], { n: d ? 7 : 11 }), { ...timber, c: (f) => (f.ny > 0.5 ? '#8f7a58' : '#54452f') }), part(rail([0.1, 0.52, 0], [0.42, 1.02, 0.12], 0.02), plank), part(xf(block(0.05, 0.2, 0.14), { p: [0.1, 0.56, 0], r: [0, 0, -0.5] }), iron), ...(d ? [] : [part(join(...[[0.55, 0.2, 0.3], [0.62, -0.15, 1.2], [-0.5, 0.35, 2.2], [0.3, 0.6, 0.8]].map(([x, z, a]) => xf(block(0.42, 0.13, 0.13), { p: [x!, 0.06, z!], r: [0, a!, 0] }))), { c: '#86704e', v: 0.1, surf: 'timber' })])]; }
/** Which way: an iron arm on a stone foot, a board on it. Nobody has ever repainted the letters. */
function streetSign(v: number, d: Detail): Prop { return [part(join(xf(block(0.36, 0.34, 0.36, { y0: -0.1, bev: d ? 0 : 0.03 }), {})), STONE), part(join(loft([{ y: 0.2, r: 0.06 }, { y: 2.6, r: 0.045 }], { n: 6 }), xf(block(0.12, 0.12, 0.12), { p: [0, 2.66, 0] })), timber), part(join(xf(block(1.05, 0.26, 0.05, { bev: 0.01 }), { p: [0.56, 2.32, 0], r: [0, 0, 0.02] }), xf(block(0.9, 0.24, 0.05, { bev: 0.01 }), { p: [0, 1.98, 0.5], r: [0, Math.PI / 2 + 0.1 * (v % 3), 0] })), { c: '#7d6f58', v: 0.06, surf: 'timber' })]; }
function stoneBench(_v: number, d: Detail): Prop { return [part(join(xf(block(1.86, 0.13, 0.5, { bev: d ? 0 : 0.03 }), { p: [0, 0.46, 0] }), ...[-0.62, 0.62].map((x) => xf(block(0.26, 0.42, 0.4, { y0: -0.05, bev: d ? 0 : 0.02 }), { p: [x, 0, 0] }))), STONE)]; }
function coldFrame(v: number, d: Detail): Prop { return [part(join(xf(block(2, 0.42, 0.06, { y0: 0 }), { p: [0, 0, -0.58] }), xf(block(2, 0.24, 0.06, { y0: 0 }), { p: [0, 0, 0.58] }), ...[-1, 1].map((s) => xf(block(0.06, 0.33, 1.2, { y0: 0 }), { p: [s, 0, 0] }))), GREY), part(xf(block(1.94, 0.05, 1.1), { p: [0, 0.08, 0] }), SOIL), ...growth('bigleaf', v, [...row(5, 1.7, -0.2, 0.1), ...row(5, 1.7, 0.25, 0.1)], 0.3, 0.22, ['#587a3c', '#76934c'], { n: d ? 1 : 2, sway: 0 }), part(xf(join(...[-0.98, -0.33, 0.33, 0.98].map((x) => xf(block(0.05, 0.04, 1.22), { p: [x, 0, 0] })), ...[-0.6, 0.6].map((z) => xf(block(2, 0.04, 0.05), { p: [0, 0, z] }))), { p: [0, 0.62, -0.36], r: [-0.75, 0, 0] }), plank)]; }
/** Pears trained flat against wires, as somebody's grandfather began it. */
function fruitWall(v: number, d: Detail): Prop { const c = crown(), r = mulberry32(v + 15); for (const y of [0.65, 1.15, 1.65]) for (let i = 0; i < (d ? 3 : 6); i++) puff(c, r, [-1.35 + (2.7 * i) / (d ? 2 : 5), y, 0], [0.3, 0.2, 0.14], { card: 'bough', n: d ? 2 : 5, size: d ? 0.62 : 0.34, bloom: ['berries', 0.22] }); return [part(join(rail([0, -0.1, 0], [0, 1.8, 0], 0.05), ...[0.65, 1.15, 1.65].map((y) => rail([-1.5, y, 0], [1.5, y, 0], 0.026, 4)), ...[-1.55, 1.55].map((x) => xf(block(0.08, 1.95, 0.08, { y0: -0.1 }), { p: [x, 0, 0] }))), GREY), ...leaves(c, ['#40592f', '#5d7840', '#869a55'], { round: [0, 1, -0.5], bloom: v % 2 ? '#b98a3e' : '#a4503c', sway: soft(0.01) })]; }
function toolRack(_v: number, d: Detail): Prop { return [part(join(...[-0.8, 0.8].map((x) => xf(block(0.1, 1.5, 0.1, { y0: -0.05 }), { p: [x, 0, 0] })), ...[0.55, 1.35].map((y) => xf(block(1.8, 0.08, 0.1), { p: [0, y, 0] }))), timber), ...(d ? [] : [part(join(...[-0.5, -0.2, 0.15, 0.45].map((x, i) => rail([x, 0.02, 0.16], [x, 1.5 + i * 0.05, 0.05], 0.02, 4))), plank), part(join(xf(block(0.2, 0.26, 0.03), { p: [-0.5, 0.16, 0.16] }), xf(block(0.32, 0.04, 0.16), { p: [-0.2, 1.52, 0.1] }), xf(block(0.12, 0.16, 0.1), { p: [0.15, 1.56, 0.05] }), xf(block(0.05, 0.3, 0.2), { p: [0.45, 1.6, 0.1] })), iron)])]; }
function anvilBlock(_v: number, d: Detail): Prop { return [part(loft([{ y: -0.05, r: 0.36 }, { y: 0.56, r: 0.33 }], { n: d ? 7 : 11 }), timber), part(join(xf(block(0.3, 0.2, 0.26, { y0: 0.56, tx: 0.7 }), {}), xf(block(0.66, 0.17, 0.26, { bev: 0.02 }), { p: [0, 0.84, 0] }), xf(loft([{ y: 0, r: 0.1 }, { y: 0.3, r: 0.015 }], { n: 6 }), { r: [0, 0, -Math.PI / 2], p: [0.32, 0.86, 0] })), iron), ...(d ? [] : [part(join(rail([-0.2, 0.96, 0.05], [-0.62, 1.05, 0.2], 0.02, 5)), plank)])]; }
function grindStone(_v: number, d: Detail): Prop { return [part(join(...[-0.24, 0.24].flatMap((x) => [rail([x, 0, -0.36], [x, 0.72, 0.02], 0.035), rail([x, 0, 0.36], [x, 0.72, -0.02], 0.035)])), timber), part(xf(loft([{ y: -0.07, r: 0.38 }, { y: 0.07, r: 0.38 }], { n: d ? 9 : 16 }), { r: [0, 0, Math.PI / 2], p: [0, 0.68, 0] }), STONE), part(join(rail([-0.3, 0.68, 0], [0.42, 0.68, 0], 0.024), rail([0.42, 0.68, 0], [0.42, 0.44, 0], 0.02)), iron)]; }
function sackHeap(v: number, d: Detail): Prop { const r = mulberry32(v + 6), one = (p: V3, a: number, lie = false): Poly => xf(loft([{ y: 0, r: 0.2 }, { y: 0.1, r: 0.3 }, { y: 0.42, r: 0.27 }, { y: 0.6, r: 0.1 }, { y: 0.68, r: 0.13 }], { n: d ? 6 : 9 }), { r: [lie ? 1.45 : (r() - 0.5) * 0.24, a, 0], p }); return [part(join(one([-0.35, 0, 0], 0.3), one([0.3, 0, -0.12], 1), one([0.02, 0, 0.42], 2), one([-0.1, 0.55, -0.25], 0.4, true)), { c: (f) => (f.g % 7 ? '#8b7a5a' : '#79694c'), v: 0.08, top: 0.12, surf: 'cloth' })]; }
function gatePost(_v: number, d: Detail): Prop { return [part(join(xf(block(0.54, 1.45, 0.54, { y0: -0.3, bev: d ? 0 : 0.03 }), {}), xf(block(0.68, 0.14, 0.68, { bev: d ? 0 : 0.03 }), { p: [0, 1.22, 0] }), xf(loft([{ y: 1.28, r: 0.2 }, { y: 1.42, r: 0.24 }, { y: 1.62, r: 0.12 }, { y: 1.66, r: 0.01 }], { n: 9 }), {})), STONE)]; }
function terraceStep(_v: number, d: Detail): Prop { return [part(join(...[0, 1, 2].map((i) => xf(block(1.6, 0.18, 0.36, { y0: -0.3, bev: d ? 0 : 0.02 }), { p: [0, 0.18 * i, 0.34 - i * 0.34] }))), STONE)]; }
/** What grows where nobody has asked for the ground. */
function bush(v: number, d: Detail): Prop { const c = crown(), r = mulberry32(v * 5 + 40), h = 0.8 + (v % 3) * 0.28; for (let i = 0; i < (d ? 1 : 3); i++) puff(c, r, polar(i * 2.2 + v, i ? 0.5 : 0, h * 0.48), [0.72, h * 0.58, 0.72], { card: 'bough', n: d ? 7 : i ? 9 : 16, size: d ? 1.1 : 0.62, from: -0.5, heart: 0.34, ...(v % 2 ? { bloom: [v % 4 === 1 ? 'blossom' : 'berries', 0.22] as const } : {}) }); return leaves(c, ([['#33482a', '#4f6838', '#7b8f4c'], ['#3b5230', '#5c7541', '#8a9a55'], ['#40502c', '#66783c', '#98a052'], ['#2f4430', '#4a6340', '#748857']] as const)[v % 4]!, { round: [0, 0.1, 0], bloom: v % 4 === 1 ? '#cfc4ac' : '#9c4038', sway: soft(0.04) }); }

type Entry = readonly [variants: number, build: (v: number, d: Detail) => Prop];
export const BITS = {
  garden_gate: [2, gardenGate], rose_arch: [3, roseArch], veg_bed: [6, vegBed], bean_row: [2, beanRow], flower_border: [6, flowerBorder], hen_house: [2, henHouse], shed: [2, shed], compost: [2, compost], wash_line: [2, washLine], rain_barrel: [1, rainBarrel], hand_cart: [2, handCart], planter_box: [3, planterBox], bollard: [1, bollard], pump: [1, pump], trough: [1, trough],
  produce: [3, produce], dovecote: [1, dovecote], pig_sty: [2, pigSty], chop_block: [1, chopBlock], street_sign: [3, streetSign], stone_bench: [1, stoneBench], cold_frame: [2, coldFrame], fruit_wall: [2, fruitWall], tool_rack: [1, toolRack], anvil_block: [1, anvilBlock], grind_stone: [1, grindStone], sack_heap: [2, sackHeap], gate_post: [1, gatePost], terrace_step: [1, terraceStep], garden_bush: [4, bush],
} satisfies Partial<Record<StructureKind, Entry>>;
export type BitKind = keyof typeof BITS;
const LIST = (Object.keys(BITS) as BitKind[]).flatMap((k) => Array.from({ length: BITS[k][0] }, (_, v) => [k, v] as const));
const FIRST = new Map<string, number>(); LIST.forEach(([k], i) => { if (!FIRST.has(k)) FIRST.set(k, i); });
/** Which model of the box stands for this kind and look, or -1. */
export const bitOf = (kind: string, look: number): number => { const at = FIRST.get(kind); return at === undefined ? -1 : at + (look % BITS[kind as BitKind][0]); };
export const BIT_LOOKS = LIST.length;
export const townBit = (i: number, d: Detail): Prop => { const [k, v] = LIST[i % LIST.length]!; return BITS[k][1](v, d); };
