import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../../materials/geo/index.ts';
import { brass, iron, lit, plank, timber, type Detail } from '../../../kit/carpentry.ts';
import { part, type Prop } from '../../../kit/prop.ts';
import { HOST_GREY, HOST_WHITE, TAU, hand, logs, pile, plankOf, pole, rag, rope, rough, stuffOf, type Stuff } from './dress.ts';

/** What says something: pages, stones, graves, notices, shrines, idols, bells. */

const paper: Paint = { c: '#d9cfae', v: 0.08, top: 0, surf: 'none', glow: 0.12 };
const glyphs = (u: Stuff): Paint => ({ c: u.mark, glow: 0.34, v: 0.04, top: 0, surf: 'none' });

/** A page under a stone on a stump, one corner up. */
export function page(v: number, d: Detail): Prop {
  const r = mulberry32(v + 3), out: Prop = [part(loft([{ y: -0.2, r: 0.3 }, { y: 0.1, r: 0.24 }, { y: 0.86, r: 0.2 }, { y: 0.92, r: 0.19 }], { n: d ? 6 : 9 }), { ...timber, surf: 'bark', c: (f) => (f.ny > 0.7 ? '#9b7d55' : '#4f3e2e') })];
  out.push(part(xf(warp(block(0.36, 0.012, 0.46), (x, y, z) => [x, y + (z > 0 ? 0.07 * (0.6 + x * 1.6) : 0), z]), { p: [0.02, 0.945, 0.03], r: [0, 0.3 + r() * 0.5, 0] }), paper));
  if (!d) out.push(part(xf(rock(r, 0.08, { detail: 1, cuts: 3 }), { p: [-0.05, 0.99, -0.1] }), rough(stuffOf(v), 0.4, false)));
  return out;
}

/** A slab somebody has set up and cut words into. They catch the light. */
export function carved(v: number, d: Detail): Prop {
  const u = stuffOf(v), r = mulberry32(v + 17), slab = warp(rock(r, 1, { detail: d ? 1 : 2, cuts: 7, rough: 0.05, depth: 0.62 }), (x, y, z) => [x * 0.62, 1.15 + y * 1.3, z * 0.3]);
  const out: Prop = [part(slab, rough(u, 2.2))], n = d ? 3 : 6, marks: Poly[] = [];
  for (let i = 0; i < n; i++) { const y = 1.95 - i * 0.2, w = 0.62 - Math.abs(i - 2.5) * 0.05; for (let x = -w / 2; x < w / 2; x += 0.09 + r() * 0.05) marks.push(plankOf(0.028, 0.1 + r() * 0.05, 0.02, [x, y, 0.3], [-0.03, 0, (r() - 0.5) * 1.2])); }
  out.push(part(join(...marks), glyphs(u)));
  if (!d) out.push(part(join(...[0, 1, 2, 3].map((i) => xf(rock(r, 0.2 + r() * 0.12, { detail: 0, cuts: 4 }), { p: [Math.sin(i * 1.7) * 0.62, 0.06, Math.cos(i * 1.7) * 0.42] }))), rough(u, 0.4)));
  return out;
}

/** Earth, a border of stones, and what they had for a marker. */
export function loneGrave(v: number, d: Detail): Prop {
  const u = stuffOf(v), r = mulberry32(v + 29), ring: Poly[] = [], n = d ? 6 : 13;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ring.push(xf(rock(r, 0.12 + r() * 0.06, { detail: 0, cuts: 4 }), { p: [Math.sin(a) * 0.52, 0.05, 0.95 + Math.cos(a) * 1.05] })); }
  const out: Prop = [part(xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0.03 }), { s: [0.46, 0.2, 0.98], p: [0, 0, 0.95] }), { c: (f) => (f.g % 4 ? '#5d4a35' : u.top), v: 0.1, surf: 'mud' }), part(join(...ring), rough(u, 0.3))];
  if (v % 3 === 1) out.push(part(join(xf(block(0.12, 1.45, 0.08, { y0: -0.2 }), { r: [0.03, 0, 0.05] }), plankOf(0.72, 0.11, 0.07, [0, 0.95, 0.02], [0, 0, 0.08])), { ...timber, c: u.wood }));
  else out.push(part(xf(loft([{ y: -0.1, rx: 0.34, rz: 0.1 }, { y: 0.75, rx: 0.33, rz: 0.09 }, { y: 1.02, rx: 0.16, rz: 0.07 }], { n: d ? 7 : 11 }), { r: [-0.05, 0, 0.04] }), rough(u, 1)));
  if (!d) out.push(part(join(...[0, 1, 2].map((i) => plankOf(0.34 - i * 0.06, 0.03, 0.02, [0, 0.78 - i * 0.12, 0.1], [-0.05, 0, 0.03]))), glyphs(u)));
  return out;
}

/** A bottle in a niche between stones, with a paper in it. */
export function bottle(v: number, d: Detail): Prop {
  const u = stuffOf(v), r = mulberry32(v + 37), out: Prop = [part(join(xf(rock(r, 0.62, { detail: 1, cuts: 6 }), { s: [1, 0.7, 0.8], p: [-0.1, 0.25, -0.25] }), xf(rock(r, 0.34, { detail: 1, cuts: 5 }), { p: [0.5, 0.12, 0.1] })), rough(u, 0.8))];
  const glass = xf(loft([{ y: 0, r: 0.09 }, { y: 0.03, r: 0.105 }, { y: 0.24, r: 0.1 }, { y: 0.32, r: 0.04 }, { y: 0.42, r: 0.038 }], { n: d ? 6 : 10 }), { r: [0.5, 0, -0.35], p: [0.06, 0.6, 0.06] });
  out.push(part(glass, { c: '#5fa38a', glow: 0.3, v: 0.02, top: 0.4, surf: 'metal' }));
  if (!d) out.push(part(xf(loft([{ y: 0.4, r: 0.032 }, { y: 0.48, r: 0.036 }], { n: 7 }), { r: [0.5, 0, -0.35], p: [0.06, 0.6, 0.06] }), { c: '#b08a54' }));
  return out;
}

/** The Host's post: a board under a little roof, a white hand and a good deal of writing. */
export function notice(v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(0.18, 2.9, 0.18, { y0: -0.3 }), { r: [0.02, 0, 0.03] }), plankOf(1.24, 0.1, 0.36, [0.02, 2.62, 0.06], [0.2, 0, 0.03])), { ...timber, c: '#34302e' }), part(plankOf(1.02, 1.25, 0.08, [0.02, 1.82, 0.13], [0, 0, 0.03]), { ...plank, c: HOST_GREY })];
  out.push(part(plankOf(0.78, 0.62, 0.02, [0.02, 1.52, 0.185], [0, 0, 0.01]), { ...paper, glow: 0.06 }), part(hand(0.42, [0.02, 1.95, 0.185], [0, 0, 0.03]), { c: HOST_WHITE, surf: 'none', top: 0, glow: 0.1 }));
  if (!d) out.push(part(join(...[0, 1, 2, 3, 4].map((i) => plankOf(0.6 - (i === 4 ? 0.3 : (i * 7 + v) % 3 * 0.05), 0.03, 0.01, [i === 4 ? -0.12 : 0.02, 1.74 - i * 0.1, 0.2]))), { c: '#3b322b', surf: 'none', top: 0 }), part(join(...[-0.34, 0.38].map((x) => plankOf(0.03, 0.03, 0.03, [x, 1.79, 0.2]))), iron));
  return out;
}

/** A house for a light. Under it a step, worn. */
export function shrine(v: number, d: Detail): Prop {
  const u = stuffOf(v), style = [0, 1, 1, 0, 2, 0, 2, 2, 0, 1, 2][v % 11]!, out: Prop = [part(join(block(1.3, 0.24, 1.2, { y0: -0.05, bev: 0.05 }), xf(block(0.9, 0.14, 0.42, { y0: -0.02, bev: 0.04 }), { p: [0, 0, 0.72] })), rough(u, 0.5))];
  if (style === 0) out.push(part(join(xf(block(0.72, 1.0, 0.62, { y0: 0.18, tx: 0.86, tz: 0.86, bev: 0.04 }), {}), ...[-1, 1].map((s) => plankOf(0.13, 0.78, 0.6, [s * 0.36, 1.55, 0])), plankOf(0.84, 0.76, 0.1, [0, 1.55, -0.26])), rough(u, 2)), part(join(...[-1, 1].map((s) => plankOf(0.78, 0.09, 0.98, [s * 0.3, 2.2, 0], [0, 0, -s * 0.72]))), { c: u.shade, v: 0.07, top: 0.2, surf: 'slate' }));
  else if (style === 1) out.push(part(join(...[-1, 1].flatMap((s) => [xf(block(0.12, 2.0, 0.12, { y0: 0 }), { p: [s * 0.44, 0, 0.3] }), xf(block(0.12, 2.0, 0.12, { y0: 0 }), { p: [s * 0.44, 0, -0.3] })]), plankOf(1.05, 0.1, 0.8, [0, 1.15, 0])), { ...timber, c: u.wood }), part(join(...[-1, 1].map((s) => plankOf(1.5, 0.12, 0.72, [0, 2.2, s * 0.28], [s * 0.6, 0, 0]))), { c: u.top, v: 0.1, top: 0.18, surf: 'thatch' }));
  else out.push(part(join(xf(loft([{ y: 0.18, r: 0.5 }, { y: 1.1, r: 0.34 }, { y: 1.18, r: 0.46 }], { n: d ? 7 : 12 }), {}), ...[0, 1, 2, 3].map((i) => plankOf(0.1, 0.8, 0.1, [Math.sin(i * 1.571 + 0.785) * 0.36, 1.56, Math.cos(i * 1.571 + 0.785) * 0.36])), xf(loft([{ y: 1.94, r: 0.56 }, { y: 2.1, r: 0.5 }, { y: 2.55, r: 0.06 }], { n: d ? 7 : 12 }), {})), rough(u, 2.2)));
  // The light, and whoever it is lit for.
  out.push(part(xf(loft([{ y: 0, r: 0.07 }, { y: 0.1, r: 0.11 }, { y: 0.32, r: 0.01 }], { n: 7 }), { p: [0, 1.28, 0.14] }), { ...lit, glow: 1 }));
  if (!d) out.push(part(xf(join(loft([{ y: 0, r: 0.15 }, { y: 0.28, r: 0.1 }, { y: 0.36, r: 0.05 }], { n: 7 }), xf(rock(mulberry32(3), 0.085, { detail: 1, cuts: 0 }), { p: [0, 0.43, 0] })), { p: [0, 1.22, -0.1] }), { c: u.mark, v: 0.05, top: 0.2, surf: 'stone' }), part(join(...[-0.3, 0.32, 0.12].map((x, i) => xf(loft([{ y: 0, r: 0.035 }, { y: 0.1 + i * 0.03, r: 0.03 }], { n: 6 }), { p: [x, 0.18, 0.62 - i * 0.05] }))), { c: '#cdbb8c', glow: 0.1 }));
  return out;
}

/** Stones round water that is clearer than it ought to be. */
export function basin(v: number, d: Detail): Prop {
  const u = stuffOf(v), r = mulberry32(v + 43), ring: Poly[] = [], n = d ? 7 : 12;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ring.push(xf(rock(r, 0.3, { detail: 1, cuts: 5 }), { s: [1, 0.85 + r() * 0.5, 0.8], p: [Math.sin(a) * 0.92, 0.14, Math.cos(a) * 0.92], r: [0, a, 0] })); }
  const out: Prop = [part(join(...ring), rough(u, 0.7)), part(xf(loft([{ y: 0.18, r: 0.84 }, { y: 0.24, r: 0.84 }], { n: 16 }), {}), { c: '#7fc4c0', glow: 0.22, v: 0.03, top: 0.35, surf: 'none' })];
  if (!d) out.push(part(join(xf(loft([{ y: 0, r: 0.045 }, { y: 0.1, r: 0.06 }], { n: 8 }), { p: [0.98, 0.46, 0.2] }), rope([[0.98, 0.5, 0.2], [1.1, 0.3, 0.5], [0.8, 0.12, 0.85]], 0.014)), brass));
  return out;
}

const RIBBONS = ['#a8402f', '#c08a2c', '#cfc6ae', '#3f6d86', '#7a4f8c', '#5b7a43'] as const;
/** A small bare tree with everybody's sleeves on it. */
export function ribbonTree(v: number, d: Detail): Prop {
  const r = mulberry32(v + 53), boughs: Poly[] = [], tips: V3[] = [];
  for (let i = 0; i < (d ? 5 : 8); i++) { const a = (i / (d ? 5 : 8)) * TAU + r(), h = 2.6 + r() * 1.6, l = 1.5 + r() * 0.9, tip: V3 = [Math.sin(a) * l, h + 1.0 + r() * 0.9, Math.cos(a) * l]; boughs.push(tube([[0.05, 1.7 + r() * 0.7, 0], [Math.sin(a) * l * 0.5, h, Math.cos(a) * l * 0.5], tip], [0.13, 0.08, 0.02], d ? 4 : 6)); tips.push(tip, [Math.sin(a) * l * 0.55, h, Math.cos(a) * l * 0.55], [Math.sin(a) * l * 0.8, h + 0.45, Math.cos(a) * l * 0.8]); }
  const out: Prop = [part(join(tube([[0, -0.3, 0], [0.12, 1.0, 0.05], [0, 2.3, 0], [-0.1, 3.4, 0.1], [0.05, 4.8, 0]], [0.36, 0.27, 0.21, 0.13, 0.03], d ? 6 : 9), ...boughs), { ...timber, surf: 'bark', c: '#5c5046' })];
  RIBBONS.forEach((c, k) => {
    const mine = tips.filter((_, i) => i % RIBBONS.length === k);
    if (!mine.length) return;
    out.push(part(join(...mine.map((p, i) => xf(cloth({ w0: 0.12, w1: 0.1, len: 0.75 + (i % 3) * 0.3, cols: 1, rows: d ? 2 : 4, thick: 0.01 }), { p, r: [0, i * 1.3 + k, 0] }))), { ...rag(c), sway: (x, y) => 0.05 + Math.max(0, 5 - y) * 0.1 + Math.abs(x) * 0.02, glow: 0.05 }));
  });
  return out;
}

/** Somebody squat with a bowl in the lap. */
export function idol(v: number, d: Detail): Prop {
  const u = stuffOf(v), n = d ? 8 : 14, out: Prop = [
    part(join(block(1.5, 0.3, 1.4, { y0: -0.05, bev: 0.06 }), xf(warp(loft([{ y: 0.24, rx: 0.66, rz: 0.56 }, { y: 0.75, rx: 0.7, rz: 0.55 }, { y: 1.35, rx: 0.55, rz: 0.42 }, { y: 1.6, rx: 0.3, rz: 0.26 }], { n }), (x, y, z) => [x, y, z]), {}), xf(rock(mulberry32(v + 2), 0.48, { detail: 1, cuts: 4, rough: 0.03 }), { s: [1, 1.1, 0.9], p: [0, 2.05, 0.03] }), ...[-1, 1].map((s) => tube([[s * 0.55, 1.35, 0.05], [s * 0.72, 0.95, 0.35], [s * 0.28, 0.78, 0.62]], [0.17, 0.15, 0.12], 7)), ...[-1, 1].map((s) => xf(block(0.15, 0.32, 0.1, { bev: 0.04 }), { p: [s * 0.5, 2.05, 0], r: [0, 0, s * 0.2] }))), rough(u, 2.4)),
    part(xf(loft([{ y: 0, r: 0.12 }, { y: 0.1, r: 0.27 }, { y: 0.14, r: 0.24 }, { y: 0.05, r: 0.08 }], { n }), { p: [0, 0.78, 0.62] }), brass),
    part(join(...[-1, 1].map((s) => xf(loft([{ y: 0, r: 0.075 }, { y: 0.03, r: 0.05 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [s * 0.17, 2.14, 0.42] }))), { c: u.mark, glow: 0.9, surf: 'none' }),
  ];
  if (!d) out.push(part(join(plankOf(0.34, 0.05, 0.06, [0, 1.84, 0.43]), plankOf(0.1, 0.2, 0.1, [0, 2.0, 0.46])), rough(u, 0.4, false)), part(join(...[0, 1, 2, 3].map((i) => xf(loft([{ y: 0, r: 0.045 }, { y: 0.012, r: 0.045 }], { n: 8 }), { p: [Math.sin(i * 2) * 0.11, 0.9 + i * 0.012, 0.62 + Math.cos(i * 2) * 0.1] }))), { c: '#d8b04a', glow: 0.25, surf: 'metal' }));
  return out;
}

/** Mostly a mouth. */
export function askingStone(v: number, d: Detail): Prop {
  const u = stuffOf(v), r = mulberry32(v + 71), head = warp(rock(r, 1, { detail: 2, cuts: 6, rough: 0.05, depth: 0.7 }), (x, y, z) => [x * 1.2, 1.4 + y * 1.55, z * 0.85 + (z > 0 && y < 0.05 && y > -0.42 && Math.abs(x) < 0.52 ? -0.32 : 0)]);
  const out: Prop = [part(head, rough(u, 2.8)), part(join(xf(warp(loft([{ y: 0, rx: 0.62, rz: 0.24 }, { y: 0.06, rx: 0.56, rz: 0.2 }], { n: 14 }), (x, y, z) => [x, y, z]), { r: [Math.PI / 2, 0, 0], p: [0, 1.12, 0.62] })), { c: '#1b1716', surf: 'none', top: 0 })];
  out.push(part(join(...[-1, 1].map((s) => plankOf(0.4, 0.07, 0.1, [s * 0.42, 1.92, 0.68], [0, 0, s * 0.16])), xf(block(0.26, 0.55, 0.22, { bev: 0.06 }), { p: [0, 1.62, 0.74] }), xf(tube([[-0.66, 1.16, 0.6], [-0.35, 1.36, 0.74], [0, 1.4, 0.78], [0.35, 1.36, 0.74], [0.66, 1.16, 0.6]], [0.06, 0.09, 0.1, 0.09, 0.06], 6), {}), xf(tube([[-0.62, 1.06, 0.6], [-0.3, 0.88, 0.76], [0.3, 0.88, 0.76], [0.62, 1.06, 0.6]], [0.06, 0.1, 0.1, 0.06], 6), {})), rough(u, 2.6, false)));
  if (!d) { const m: Poly[] = []; for (let i = 0; i < 9; i++) m.push(plankOf(0.03, 0.16, 0.03, [-0.48 + i * 0.12, 2.42 + Math.sin(i) * 0.04, 0.52 - Math.abs(i - 4) * 0.02], [-0.3, 0, (r() - 0.5)])); out.push(part(join(...m), glyphs(u))); }
  return out;
}

export function alarmBell(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(0.2, 3.9, 0.2, { y0: -0.4 }), { p: [-0.5, 0, 0] }), plankOf(1.5, 0.16, 0.18, [0.1, 3.4, 0]), tube([[-0.5, 2.6, 0], [0.2, 3.35, 0]], [0.07, 0.07], 5)), timber)];
  out.push(part(xf(loft([{ y: 0, r: 0.36 }, { y: 0.1, r: 0.29 }, { y: 0.42, r: 0.22 }, { y: 0.56, r: 0.08 }], { n: d ? 9 : 16, thick: 0.03 }), { p: [0.5, 2.68, 0], r: [0.05, 0, 0.04] }), { ...brass, glow: 0.04 }));
  out.push(part(join(rope([[0.5, 3.35, 0], [0.5, 3.22, 0]], 0.03), xf(rock(mulberry32(2), 0.09, { detail: 1, cuts: 0 }), { p: [0.5, 2.62, 0], s: [1, 1.5, 1] })), { c: '#8d6b72', surf: 'cloth' }));
  if (!d) out.push(part(rope([[0.5, 2.55, 0], [0.52, 1.9, 0.05], [0.44, 1.2, 0.1]], 0.018), { c: '#8a7750' }), part(plankOf(0.62, 0.4, 0.05, [-0.5, 1.5, 0.14], [0, 0, 0.05]), plank), part(join(...[0, 1, 2].map((i) => plankOf(0.44 - i * 0.05, 0.03, 0.02, [-0.5, 1.6 - i * 0.1, 0.18], [0, 0, 0.05]))), { c: '#2f2722', surf: 'none' }));
  return out;
}

/** Turf over stones, with a door for somebody short. */
export function mound(v: number, d: Detail): Prop {
  const u = stuffOf(v), r = mulberry32(v + 83), hill = warp(rock(r, 1, { detail: 2, cuts: 0, rough: 0.05 }), (x, y, z) => [x * 2.7, Math.max(-0.1, y) * 2.0, z * 2.6]);
  const out: Prop = [part(hill, { c: (f) => (f.ny > 0.35 ? (f.g % 5 ? u.top : '#6d6545') : u.shade), v: 0.1, top: 0.14, surf: 'moss' })];
  out.push(part(join(...[-1, 1].map((s) => xf(rock(r, 0.5, { detail: 1, cuts: 6, depth: 0.7 }), { s: [0.55, 1.6, 0.6], p: [s * 0.78, 0.7, 2.35] })), xf(rock(r, 0.6, { detail: 1, cuts: 6, depth: 0.7 }), { s: [1.9, 0.42, 0.7], p: [0, 1.55, 2.3] })), rough(u, 1.6)), part(xf(rock(r, 0.62, { detail: 1, cuts: 7, depth: 0.75 }), { s: [0.95, 1.12, 0.32], p: [0.06, 0.62, 2.52], r: [0, 0.05, 0.04] }), rough(u, 1.2, false)));
  if (!d) out.push(part(join(...[0, 1, 2, 3, 4].map((i) => plankOf(0.03, 0.18, 0.03, [-0.24 + i * 0.13, 0.78, 2.74], [0, 0, (r() - 0.5) * 1.2]))), glyphs(u)));
  return out;
}

/** A board on two barrels, a lamp, a cup and four dice. */
export function diceTable(_v: number, d: Detail): Prop {
  const out: Prop = [part(plankOf(1.5, 0.07, 0.85, [0, 0.82, 0]), plank), part(join(...[-0.5, 0.5].map((x) => xf(loft([{ y: 0, r: 0.24 }, { y: 0.4, r: 0.3 }, { y: 0.78, r: 0.24 }], { n: d ? 7 : 11 }), { p: [x, 0, 0] }))), logs('#5c4630')), part(xf(loft([{ y: 0, r: 0.08 }, { y: 0.16, r: 0.09 }, { y: 0.24, r: 0.04 }], { n: 8 }), { p: [-0.55, 0.86, -0.2] }), { ...lit, glow: 1 })];
  if (!d) out.push(part(join(...([[0.1, 0.1, 0.2], [0.24, 0.16, 1.1], [-0.12, 0.2, 0.6], [0.36, -0.08, 2]] as const).map(([x, z, a]) => plankOf(0.075, 0.075, 0.075, [x, 0.895, z], [0, a, 0]))), { c: '#e4dcc4', v: 0.02, surf: 'bone' }), part(xf(loft([{ y: 0, r: 0.07 }, { y: 0.16, r: 0.085 }], { n: 9 }), { p: [0.45, 0.93, 0.2], r: [1.45, 0.4, 0] }), { c: '#5b3a26', surf: 'cloth' }), part(plankOf(1.2, 0.01, 0.6, [0.05, 0.86, 0.03]), { c: '#35523c', surf: 'cloth' }));
  return out;
}

export function nest(v: number, d: Detail): Prop {
  const r = mulberry32(v + 97), sticks: Poly[] = [];
  for (let i = 0; i < (d ? 14 : 34); i++) { const a = (i / (d ? 14 : 34)) * TAU * 3 + r() * 0.4, q = 0.85 + r() * 0.35, y = 0.12 + (i / (d ? 14 : 34)) * 0.6; sticks.push(xf(tube([[-0.6 - r() * 0.3, 0, 0], [0, 0.06, 0.05], [0.6 + r() * 0.3, 0, 0]], [0.035, 0.05, 0.02], 4), { p: [Math.sin(a) * q, y, Math.cos(a) * q], r: [(r() - 0.5) * 0.5, a + (r() - 0.5) * 0.6, (r() - 0.5) * 0.4] })); }
  const out: Prop = [part(join(...sticks), { ...timber, surf: 'bark', c: (f) => (f.g % 5 ? '#6a5842' : '#8f8268') }), part(xf(loft([{ y: 0.05, r: 0.95 }, { y: 0.3, r: 0.85 }], { n: 12 }), {}), { c: '#8a7a55', v: 0.12, surf: 'thatch' })];
  out.push(part(join(...[0, 1, 2].slice(0, d ? 1 : 3).map((i) => xf(rock(mulberry32(i + 5), 0.24, { detail: 2, cuts: 0, rough: 0 }), { s: [0.8, 1.1, 0.8], p: [Math.sin(i * 2.1) * 0.32, 0.5, Math.cos(i * 2.1) * 0.32], r: [0.3 * i, i, 0.2] }))), { c: ['#d8d2b8', '#9fb7b0', '#c9a884'][v % 3]!, v: 0.05, top: 0.2, surf: 'none', glow: 0.05 }));
  if (!d) out.push(part(xf(cloth({ w0: 0.4, w1: 0.3, len: 0.8, cols: 2, rows: 4, thick: 0.02 }), { p: [0.9, 0.7, 0.5], r: [0.2, 0.9, 0] }), rag('#8a3b34', 0.7, 0.2)));
  return out;
}
