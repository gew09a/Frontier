import { mulberry32 } from '@frontier/shared';
import { block, card, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { extrude, iron, plank, stone, timber, type Detail } from '../carpentry.ts';
import { vine } from '../curve.ts';
import { mask } from '../host/parts.ts';
import { part, type Prop } from '../prop.ts';
import { flames } from '../wreck.ts';

/**
 * One thing to a place that exists nowhere else in the world, large enough to be seen from the next place. Every one of
 * them is somebody's idea, and most of those people regret it.
 */
const TAU = Math.PI * 2;
const polar = (a: number, d: number, y = 0): V3 => [Math.sin(a) * d, y, Math.cos(a) * d];
const STRAW: Paint = { c: (f) => (f.g % 5 === 1 ? '#a07f42' : f.g % 7 === 3 ? '#c9a55c' : '#b5924e'), v: 0.1, top: 0.14, surf: 'thatch' };
const CORD: Paint = { c: '#6a5133', v: 0.08, surf: 'none' };

/**
 * The Straw King of Goldmeadow. They build one every harvest and burn it on the last night, for luck. This year somebody
 * nailed a mask of the Host to him for a face, and since then nobody has quite wanted to be the one with the torch.
 */
export function strawKing(_v: number, d: Detail): Prop {
  const r = mulberry32(4411), n = d ? 8 : 16, out: Prop = [];
  const bulge = (p: Poly): Poly => warp(p, (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.045 * Math.sin(a * 9 + y * 2.1) + 0.03 * Math.sin(a * 5 - y); return [x * k, y, z * k]; });
  // Robe, waist, chest: bundles over a pole, tied where they would otherwise come apart.
  out.push(part(bulge(loft([{ y: -0.2, r: 1.95 }, { y: 0.5, r: 1.72 }, { y: 1.7, r: 1.32 }, { y: 3.0, r: 1.02 }, { y: 3.9, r: 0.72 }, { y: 4.3, rx: 0.86, rz: 0.7 }, { y: 5.3, rx: 1.22, rz: 0.86 }, { y: 5.95, rx: 1.05, rz: 0.74 }, { y: 6.35, r: 0.46 }], { n })), { ...STRAW, fade: [0, 2.6, 0.72] }));
  const bands = [[1.7, 1.38], [3.0, 1.08], [3.95, 0.77]] as const;
  out.push(part(join(...bands.map(([y, q]) => loft([{ y: y - 0.09, r: q }, { y: y + 0.02, r: q + 0.07 }, { y: y + 0.12, r: q }], { n }))), CORD));
  // Arms wide, as if the field were his; the sheaves at their ends hang.
  const arm = (s: number): Poly => tube([[s * 0.6, 5.55, 0], [s * 1.9, 5.8, 0.05], [s * 3.1, 5.55, 0.1], [s * 3.7, 5.25, 0.14]], [0.5, 0.42, 0.34, 0.3], d ? 6 : 10);
  const sheaf = (s: number): Poly => xf(loft([{ y: 0.1, r: 0.2 }, { y: -0.3, r: 0.3 }, { y: -1.0, r: 0.52 }, { y: -1.25, r: 0.3 }], { n: d ? 6 : 10 }), { p: [s * 3.72, 5.35, 0.14], r: [0, 0, s * 0.35] });
  out.push(part(join(arm(-1), arm(1), sheaf(-1), sheaf(1)), STRAW), part(join(...[-1, 1].map((s) => tube([[s * 3.2, 5.52, 0.1], [s * 4.35, 5.05, 0.16]], [0.11, 0.07], 5)), tube([[0, -0.5, -0.2], [0.03, 8.0, -0.1]], [0.16, 0.12], 6)), timber));
  // A sack for a head, and what they nailed to it.
  out.push(part(xf(rock(r, 0.62, { detail: 1, cuts: 0, rough: 0.05, squash: [0.95, 1.16, 0.92] }), { p: [0, 6.95, 0.02] }), { c: '#9a8a68', v: 0.05, top: 0.1, surf: 'cloth' }), ...mask([0, 6.9, 0.52], 1.9, 0, 0.07));
  // Ears of barley and two forks for a crown.
  const crown = Array.from({ length: d ? 7 : 13 }, (_, i) => { const a = (i / (d ? 7 : 13)) * TAU, h = i % 3 ? 0.75 : 1.15; return tube([polar(a, 0.5, 7.4), polar(a, 0.72, 7.4 + h * 0.6), polar(a, 0.98, 7.4 + h)], [0.05, 0.07, 0.012], 4); });
  out.push(part(join(...crown), { c: '#d8b45e', v: 0.08, top: 0.1 }), part(loft([{ y: 7.28, r: 0.6 }, { y: 7.46, r: 0.62 }], { n, arc: [0, TAU], thick: 0.06 }), CORD));
  // Faggots round his feet, stacked with care.
  const wood = Array.from({ length: d ? 9 : 20 }, (_, i) => { const a = (i / (d ? 9 : 20)) * TAU + r() * 0.12, q = 2.5 + r() * 0.25; return tube([polar(a, q, -0.15), polar(a + 0.1, 1.55, 1.25 + r() * 0.5)], [0.13, 0.09], d ? 4 : 6); });
  out.push(part(join(...wood), { c: (f) => (f.ny > 0.7 ? '#a98a5c' : '#5a4734'), v: 0.1, top: 0.1, surf: 'bark' }));
  if (d) return out;
  // Ribbons, one for every farm. Three of them are black.
  const strips = [[-3.3, 5.35, 0], [-2.5, 5.35, 1], [-1.7, 5.3, 2], [1.6, 5.3, 1], [2.4, 5.35, 3], [3.2, 5.3, 0]] as const, dye = ['#7c2f2c', '#c0953c', '#211c1e', '#3d6a68'];
  for (const [x, y, k] of strips) out.push(part(xf(cloth({ w0: 0.17, w1: 0.13, len: 1.5 + r() * 0.9, cols: 1, rows: 6, thick: 0.02 }), { p: [x, y, 0.18] }), { c: dye[k]!, v: 0.05, surf: 'cloth', sway: (_x, h) => Math.max(0, y - h) * 0.2 }));
  const wisps = Array.from({ length: 34 }, (_, i) => { const a = r() * TAU, y = 0.4 + (i % 9) * 0.62, q = y < 4 ? 1.75 - y * 0.27 : 1.02; return tube([polar(a, q, y), polar(a + 0.06, q + 0.22, y - 0.32 - r() * 0.2)], [0.045, 0.004], 3); });
  out.push(part(join(...wisps), { c: '#d2b067', v: 0.1 }));
  return out;
}

/** Ashlar that stands in water: green below, wet for a metre above it, pale where nothing reaches. */
const tide = (wet: number): Paint => ({ c: (f) => (f.y < wet ? '#3d4a38' : f.y < wet + 1.1 ? '#565a4c' : f.g % 3 === 0 ? '#8a8676' : '#9c9785'), v: 0.06, top: 0.16, surf: 'brick' });
/**
 * What the lake left of Old Stillmere: a church tower with its head out of the water.
 * The bell still hangs. When it rings, people on the shore count their children. Water stands 3.2 m over its foot.
 */
export function drownedSpire(_v: number, d: Detail): Prop {
  const out: Prop = [], W = 2.35, wet = 3.6, r = mulberry32(77), lean = (p: Poly): Poly => xf(p, { r: [0.045, 0, -0.075] });
  const course = (y0: number, y1: number, w0: number, w1: number): Poly => loft([{ y: y0, rx: w0, rz: w0, sq: 1 }, { y: y1, rx: w1, rz: w1, sq: 1 }], { n: 4 });
  // Shaft with a string course, then the belfry: four corner piers and air between them.
  const tower: Poly[] = [course(-1.2, 1.2, W * 1.3, W * 1.3), course(1.2, 7.6, W * 1.3, W * 1.24), course(7.6, 8.0, W * 1.36, W * 1.36)];
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) tower.push(xf(block(1.05, 4.1, 1.05, { y0: 0 }), { p: [x * 1.78, 8.0, z * 1.78] }));
  tower.push(course(12.1, 12.7, W * 1.34, W * 1.4)); for (const s of [-1, 1]) tower.push(extrude([[-1.3, 11.2], [-0.8, 11.75], [0, 12.0], [0.8, 11.75], [1.3, 11.2], [1.3, 12.15], [-1.3, 12.15]], s * 1.78 - 0.4, s * 1.78 + 0.4), xf(extrude([[-1.3, 11.2], [-0.8, 11.75], [0, 12.0], [0.8, 11.75], [1.3, 11.2], [1.3, 12.15], [-1.3, 12.15]], s * 1.78 - 0.4, s * 1.78 + 0.4), { r: [0, Math.PI / 2, 0] }));
  out.push(part(lean(join(...tower)), tide(wet)));
  // The spire, slates on three sides and ribs on the fourth.
  const H = 19.6, top: V3 = [0.12, H, 0.1], base = 2.9, face = (a: number, k: number, c: number): Poly => { const p0 = polar(a - Math.PI / 4, base * 1.38, 12.6), p1 = polar(a + Math.PI / 4, base * 1.38, 12.6), at = (p: V3, t: number): V3 => [p[0] + (top[0] - p[0]) * t, p[1] + (top[1] - p[1]) * t, p[2] + (top[2] - p[2]) * t], a0 = at(p0, k), b0 = at(p1, k), a1 = at(p0, c), b1 = at(p1, c); return { p: [...a0, ...b0, ...b1, ...a1, ...a0, ...a1, ...b1, ...b0], f: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7], g: [0, 0, 1, 1] }; };
  out.push(part(lean(join(face(0, 0, 1), face(Math.PI / 2, 0, 1), face(Math.PI, 0, 0.36), face(Math.PI, 0.62, 1), face(-Math.PI / 2, 0, 0.7))), { c: (f) => (f.g % 2 ? '#4c5a66' : '#414e5a'), v: 0.07, top: 0.1, surf: 'slate' }));
  out.push(part(lean(join(...[0, 1, 2, 3].map((i) => tube([polar(i * 1.571 + 0.785, base * 1.36, 12.5), top], [0.13, 0.06], 4)), tube([[0.12, H - 0.2, 0.1], [0.12, H + 1.7, 0.1]], [0.07, 0.04], 4), tube([[-0.42, H + 1.0, 0.1], [0.66, H + 1.12, 0.1]], [0.05, 0.05], 4))), timber));
  // The bell, green, and the beam that has no reason left to hold.
  out.push(part(lean(xf(loft([{ y: 0, r: 0.78 }, { y: 0.14, r: 0.66 }, { y: 0.62, r: 0.46 }, { y: 1.0, r: 0.38 }, { y: 1.16, r: 0.12 }], { n: d ? 8 : 14 }), { p: [0, 9.6, 0], r: [0.1, 0, 0.12] })), { c: (f) => (f.g % 4 === 1 ? '#7a6a3c' : '#5f8272'), v: 0.06, top: 0.2, surf: 'metal' }), part(lean(tube([[-2.0, 10.95, 0], [2.0, 10.85, 0]], [0.15, 0.13], 5)), timber));
  if (d) return out;
  const weed = Array.from({ length: 9 }, (_, i) => { const a = Math.floor(i / 3) * 1.571 + (i % 3) * 0.32 - 0.3, q = 2.62; return vine([polar(a, q + 0.35, 2.4), polar(a + 0.05, q + 0.2, 4.4 + r()), polar(a - 0.04, q + 0.1, 5.6 + r() * 2)], [0.09, 0.06, 0.01], 4); });
  out.push(part(lean(join(...weed)), { c: '#3c5233', v: 0.12, surf: 'bark' }), part(lean(join(...[[0, 4.9], [Math.PI / 2, 5.6], [-Math.PI / 2, 6.2]].map(([a, y]) => xf(block(0.42, 1.5, 0.2), { p: polar(a!, 2.92 * 0.99, y!), r: [0, a!, 0] })))), { c: '#14181a', surf: 'none' }));
  return out;
}

/** The nave beside it: only its back shows, and part of that has gone in. Nobody can walk there, so nothing of it is in anybody's way. */
export function drownedNave(_v: number, d: Detail): Prop {
  const out: Prop = [], r = mulberry32(78);
  const ridge = (x0: number, x1: number, y: number): Poly => xf(extrude([[-2.7, y - 3.0], [0, y], [2.7, y - 3.0]], x0, x1), { r: [0, Math.PI / 2, 0] });
  out.push(part(xf(join(ridge(-7.4, -3.0, 4.5), ridge(-12.4, -9.4, 4.15)), { s: [1, 1, 1] }), { c: (f) => (f.y < 3.7 ? '#3f4c40' : f.g % 2 ? '#4a5660' : '#3f4a54'), v: 0.08, top: 0.14, surf: 'slate' }), part(join(...[8.0, 8.8, 13.4].map((z) => tube([[-2.4, 1.7, z], [0, 4.5 - (z - 7) * 0.06, z], [1.3 + r() * 0.8, 3.0, z]], [0.13, 0.13, 0.09], 5)), tube([[0, 4.4, 7.2], [0.1, 4.2, 9.6]], [0.12, 0.1], 5)), timber));
  return d ? out.slice(0, 1) : out;
}

const PALE: Paint = { c: (f) => (f.g % 6 === 1 ? '#c4bba4' : f.g % 9 === 4 ? '#ded6c0' : '#d2c9b2'), v: 0.06, top: 0.18, surf: 'stone' };
/**
 * Lord Candle, or most of him. He ordered himself nine metres tall for the market square, and paid as far as the chin.
 * The masons put down their chisels in the middle of a word.
 */
export function facelessLord(_v: number, d: Detail): Prop {
  const n = d ? 8 : 14, out: Prop = [], r = mulberry32(909);
  // Out of the block he was meant to leave: steps where the wedges went in, then cloth, then a man.
  const raw = join(block(4.6, 1.5, 4.0, { y0: -0.5, bev: d ? 0 : 0.18 }), xf(block(4.0, 1.5, 3.4, { bev: d ? 0 : 0.16 }), { p: [-0.12, 1.6, -0.08], r: [0, 0.05, 0] }), xf(block(2.9, 1.7, 2.6, { bev: d ? 0 : 0.14 }), { p: [-0.35, 2.7, -0.32], r: [0, -0.06, 0] }), xf(block(1.1, 2.6, 1.7, { bev: d ? 0 : 0.1 }), { p: [-1.25, 3.9, -0.5], r: [0, 0.05, 0.03] }));
  out.push(part(raw, { ...PALE, c: (f) => (f.g % 4 === 1 ? '#8f8876' : '#9e9683'), fade: [0, 2, 0.74] }));
  const fold = (p: Poly): Poly => (d ? p : warp(p, (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.05 * Math.sin(a * 8) * Math.max(0, Math.min(1, (5.8 - y) / 2)); return [x * k, y, z * k]; }));
  out.push(part(fold(loft([{ y: 2.6, rx: 1.35, rz: 1.1, z: 0.1 }, { y: 4.2, rx: 1.12, rz: 0.88 }, { y: 5.2, rx: 0.98, rz: 0.72 }, { y: 6.3, rx: 1.3, rz: 0.82 }, { y: 6.95, rx: 1.42, rz: 0.74 }, { y: 7.35, rx: 0.72, rz: 0.52 }, { y: 7.5, r: 0.42 }], { n: n + 4 })), PALE));
  // Both hands on a sword that ends in the raw stone.
  const arm = (s: number): Poly => tube([[s * 1.28, 6.75, 0.05], [s * 1.5, 5.75, 0.3], [s * 0.95, 5.0, 0.95], [s * 0.14, 5.05, 1.22]], [0.42, 0.36, 0.3, 0.24], d ? 6 : 9);
  out.push(part(join(arm(-1), arm(1), xf(block(0.42, 3.4, 0.16, { bev: 0.05 }), { p: [0, 3.2, 1.24] }), xf(block(1.5, 0.22, 0.24, { bev: 0.05 }), { p: [0, 4.78, 1.24] }), tube([[0, 4.8, 1.24], [0, 5.55, 1.24]], [0.11, 0.1], 6), xf(rock(r, 0.2, { detail: 0, cuts: 0 }), { p: [0, 5.65, 1.24] })), PALE));
  // A crown, hair, ears; and where the face goes, the flat they left for it.
  out.push(part(join(loft([{ y: 7.35, r: 0.4 }, { y: 7.7, rx: 0.56, rz: 0.6 }, { y: 8.3, rx: 0.62, rz: 0.66 }, { y: 8.75, rx: 0.56, rz: 0.6 }, { y: 9.0, r: 0.3 }], { n }), xf(block(0.86, 1.12, 0.3), { p: [0, 8.1, 0.52] })), { ...PALE, c: (f) => (f.nz > 0.9 ? '#cfc7b1' : f.g % 6 === 1 ? '#a9a18e' : '#b8af9a') }));
  const teeth = d ? 5 : 9; out.push(part(join(loft([{ y: 8.62, r: 0.72 }, { y: 8.98, r: 0.75 }], { n, arc: [0, TAU], thick: 0.1 }), ...Array.from({ length: teeth }, (_, i) => xf(block(0.2, 0.5, 0.12), { p: polar((i / teeth) * TAU, 0.72, 9.14), r: [0, (i / teeth) * TAU, 0] }))), PALE));
  // The scaffold on his left, which nobody has come back for.
  const post = (x: number, z: number, h: number): Poly => tube([[x, -0.5, z], [x + (r() - 0.5) * 0.12, h, z]], [0.1, 0.075], d ? 4 : 5), poles = [post(2.4, -1.5, 9.2), post(2.4, 1.7, 8.7), post(3.7, -1.4, 7.0), post(3.7, 1.6, 9.6)];
  const rails = [2.6, 5.2, 7.6].flatMap((y) => [tube([[2.4, y, -1.8], [2.4, y, 2.0]], [0.06], 4), tube([[3.7, y - 0.03, -1.7], [3.7, y, 1.9]], [0.06], 4), tube([[2.1, y, 1.65], [3.95, y, 1.65]], [0.06], 4), tube([[2.1, y, -1.45], [3.95, y, -1.45]], [0.06], 4)]);
  out.push(part(join(...poles, ...(d ? rails.slice(0, 8) : rails), tube([[2.4, 0, 1.75], [3.7, 5.0, 1.75]], [0.055], 4)), timber), part(join(...[2.7, 5.3, 7.7].flatMap((y, i) => [-0.55, 0.05, 0.6].map((x, k) => (i === 2 && k === 1 ? block(0.01, 0.01, 0.01) : xf(block(0.5, 0.07, 3.5 - i * 0.5), { p: [3.05 + x * 0.9, y, 0.1 + (r() - 0.5) * 0.3], r: [0, (r() - 0.5) * 0.04, 0] }))))), plank));
  if (d) return out;
  // Ladder, a bucket on its rope, chips, and the chalk line down the middle of nothing.
  const rungs = Array.from({ length: 9 }, (_, i) => tube([[3.95, 0.3 + i * 0.58, 0.6 + i * 0.05], [3.95, 0.3 + i * 0.58, 1.15 + i * 0.05]], [0.035], 3)); rungs.push(tube([[3.95, -0.1, 0.56], [3.95, 5.5, 1.06]], [0.05], 4), tube([[3.95, -0.1, 1.11], [3.95, 5.5, 1.61]], [0.05], 4));
  out.push(part(join(...rungs), timber), part(tube([[2.3, 7.6, 1.9], [2.28, 4.1, 1.95]], [0.02], 3), CORD), part(xf(loft([{ y: 0, r: 0.17 }, { y: 0.34, r: 0.23 }], { n: 8 }), { p: [2.28, 3.78, 1.95] }), plank));
  out.push(part(xf(join(block(0.025, 0.92, 0.012), xf(block(0.56, 0.025, 0.012), { p: [0, 0.12, 0] })), { p: [0, 8.1, 0.68] }), { c: '#6a4034', surf: 'none' }));
  out.push(part(join(...Array.from({ length: 16 }, () => { const a = r() * TAU, q = 2.5 + r() * 1.2, s = 0.12 + r() * 0.26; return xf(rock(r, s, { detail: 0, cuts: 3, squash: [1.2, 0.7, 1] }), { p: polar(a, q, s * 0.2) }); })), PALE));
  return out;
}

/** Shields of the ones who held the wall, in the order in which they did not. Flat: hung on something else. */
export function shields(v: number, d: Detail): Prop {
  const r = mulberry32(330 + v), dye = ['#5e2b2b', '#2f5350', '#8a6a35', '#3d4048', '#75705f', '#4a3a55'], out: Prop = [];
  for (let i = 0; i < 5; i++) {
    const x = -1.9 + i * 0.95, y = 1.65 + (r() - 0.5) * 0.26, turn = (r() - 0.5) * 0.7, to = (p: Poly): Poly => xf(p, { p: [x, y, 0.06 + r() * 0.03], r: [Math.PI / 2, 0, 0] }), c = dye[(i * 5 + v * 2) % 6]!, c2 = dye[(i * 3 + v + 1) % 6]!;
    out.push(part(to(loft([{ y: 0, r: 0.42 }, { y: 0.07, r: 0.4 }, { y: 0.12, r: 0.12 }, { y: 0.2, r: 0.1 }], { n: d ? 8 : 14 })), { c: (f) => (Math.sin(Math.atan2(f.x - x, f.y - y) + turn) > 0 ? c : c2), v: 0.07, top: 0.08, surf: 'timber' }));
    if (!d && r() > 0.4) out.push(part(xf(block(0.05, 0.5 + r() * 0.3, 0.02), { p: [x + (r() - 0.5) * 0.3, y, 0.2], r: [0, 0, r() * 2] }), { c: '#17120f', surf: 'none' }));
  }
  return out;
}

/**
 * The watch fire of Northwatch: stone as far as there was stone, oak from there on, and an iron basket that has not been
 * out since the snow went. As long as it burns, somebody is still up there. That is all it says, and it is enough.
 */
export function watchBeacon(_v: number, d: Detail): Prop {
  const n = d ? 9 : 16, out: Prop = [], r = mulberry32(61);
  out.push(part(join(loft([{ y: -1.5, r: 3.05 }, { y: 1.0, r: 2.75 }, { y: 5.4, r: 2.4 }, { y: 5.7, r: 2.6 }, { y: 6.1, r: 2.55 }], { n }), ...(d ? [] : Array.from({ length: 7 }, (_, i) => xf(rock(r, 0.42, { detail: 0, cuts: 4 }), { p: polar(i * 0.9 + r(), 2.95, 0.05) })))), stone(6)));
  // Four legs that lean on one another, braces, and a floor one should not look through.
  const foot = (i: number, y: number, q: number): V3 => polar(i * 1.571 + 0.785, q, y), legs = [0, 1, 2, 3].map((i) => tube([foot(i, 5.8, 2.15), foot(i, 11.4, 1.75), foot(i, 12.6, 1.95)], [0.19, 0.16, 0.14], d ? 4 : 6));
  const brace = [0, 1, 2, 3].flatMap((i) => [tube([foot(i, 6.2, 2.1), foot(i + 1, 8.8, 1.9)], [0.085], 4), tube([foot(i + 1, 6.2, 2.1), foot(i, 8.8, 1.9)], [0.085], 4), tube([foot(i, 8.9, 1.92), foot(i + 1, 8.9, 1.92)], [0.11], 4), ...(d ? [] : [tube([foot(i, 9.0, 1.9), foot(i + 1, 11.2, 1.78)], [0.075], 4)])]);
  out.push(part(join(...legs, ...brace), timber));
  out.push(part(join(xf(block(4.6, 0.2, 4.6), { p: [0, 11.35, 0], r: [0, 0.785, 0] }), ...[0, 1, 2, 3].map((i) => { const a = i * 1.571 + 1.571; return xf(block(3.5, 0.75, 0.09), { p: polar(a, 2.05, 11.9), r: [0, a, 0] }); })), plank));
  // The basket.
  const ribs = Array.from({ length: d ? 6 : 10 }, (_, i) => { const a = (i / (d ? 6 : 10)) * TAU; return tube([polar(a, 0.45, 12.2), polar(a, 0.95, 12.8), polar(a, 1.15, 13.7)], [0.06], 4); });
  out.push(part(join(...ribs, loft([{ y: 13.5, r: 1.16 }, { y: 13.64, r: 1.18 }], { n, arc: [0, TAU], thick: 0.07 }), loft([{ y: 12.75, r: 0.97 }, { y: 12.87, r: 1.0 }], { n, arc: [0, TAU], thick: 0.06 }), tube([[0, 11.4, 0], [0, 12.3, 0]], [0.24, 0.42], 6)), iron));
  out.push(part(join(...Array.from({ length: d ? 4 : 8 }, (_, i) => { const a = i * 2.4; return tube([polar(a, 0.75, 12.7 + (i % 3) * 0.2), polar(a + 2.6, 0.7, 13.3 + (i % 2) * 0.24)], [0.12, 0.1], 5); })), { c: '#2a201b', v: 0.1, surf: 'bark' }), ...flames([0, 13.1, 0], 2.5, 9, d));
  // Two storeys of banner: a white tower on blue, sewn from bed linen and somebody's best coat.
  const flag = xf(cloth({ w0: 1.9, w1: 1.7, len: 5.2, cols: d ? 2 : 4, rows: d ? 4 : 9, thick: 0.03, hem: (u) => 0.3 * Math.abs(Math.sin(u * 9)) }), { p: [0, 11.1, 2.25], r: [0.03, 0, 0] });
  out.push(part(flag, { c: '#2f5a78', v: 0.05, surf: 'cloth', sway: (_x, y) => Math.max(0, 11 - y) * 0.06 }), part(tube([[-1.15, 11.15, 2.2], [1.15, 11.15, 2.2]], [0.07], 5), timber));
  out.push(part(join(xf(block(0.66, 1.7, 0.03), { p: [0, 8.55, 2.42] }), xf(block(1.0, 0.3, 0.03), { p: [0, 9.5, 2.4] }), ...[-0.36, 0, 0.36].map((x) => xf(block(0.22, 0.28, 0.03), { p: [x, 9.78, 2.4] })), xf(block(0.95, 0.16, 0.03), { p: [0, 7.66, 2.44] })), { c: '#d9d2c0', v: 0.03, top: 0, surf: 'cloth', sway: (_x, y) => Math.max(0, 11 - y) * 0.06 }));
  // The way up, which is outside, because it was cheaper.
  const steps = d ? 9 : 17; out.push(part(join(...Array.from({ length: steps }, (_, i) => { const t = i / (steps - 1), a = 2.2 + t * 3.4; return xf(block(0.95, d ? 0.3 : 0.12, 0.62), { p: polar(a, 3.0 - t * 0.35, 0.3 + t * 5.4), r: [0, a + Math.PI / 2 + Math.PI / 2, 0] }); })), plank));
  out.push(part(join(xf(block(1.05, 1.9, 0.2), { p: [0, 0.95, 2.72] }), xf(block(0.24, 0.75, 0.3), { p: polar(1.9, 2.42, 3.9), r: [0, 1.9, 0] }), xf(block(0.24, 0.75, 0.3), { p: polar(-0.9, 2.42, 3.6), r: [0, -0.9, 0] })), { c: '#1d1714', surf: 'none' }));
  return out;
}

/**
 * The thorns at Thornkeep have learned to be a gate. They came up on both sides of the road in one night, met overhead, and
 * have been getting thicker since; there is a cart in them, and it was not there first. Fits a road of 6.8 m.
 */
export function thornArch(v: number, d: Detail): Prop {
  const r = mulberry32(540 + v), stems: Poly[] = [], thorns: Poly[] = [], twigs: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, N = d ? 6 : 9;
  for (let i = 0; i < N; i++) {
    const s = i % 2 ? 1 : -1, off = (i / N - 0.5) * 2.0, H = 6.8 + r() * 2.6 + (i < 2 ? 1.4 : 0), thick = 0.52 * (1 - (i / N) * 0.62), end = s * -(1.6 + r() * 3.6), z = off + (r() - 0.5) * 0.6, twist = (r() - 0.5) * 1.6;
    const pts: V3[] = [[s * (5.2 + r()), -0.8, z * 1.6], [s * (4.9 + r() * 0.5), H * 0.3, z * 1.2 + twist * 0.3], [s * (4.2 + r() * 0.5), H * 0.68, z + twist * 0.6], [s * 2.2, H * 0.97, z + twist * 0.4], [end * 0.25, H * 1.02, z * 0.6], [end, H * (0.8 + r() * 0.1), -z * 0.5], [end * 1.55, H * (0.52 + r() * 0.14), -z * 0.8 + twist * 0.3], [end * 1.5, H * 0.4, -z + 0.4]];
    stems.push(vine(pts, [thick * 1.45, thick, thick * 0.88, thick * 0.74, thick * 0.6, thick * 0.42, thick * 0.22, 0.01], d ? 5 : 8, d ? 2 : 3));
    for (let k = 0; k + 1 < pts.length; k++) for (let j = 0; j < (d ? 1 : 3); j++) {
      const p = pts[k]!, e = pts[k + 1]!, t = (j + 0.3 + r() * 0.4) / (d ? 1 : 3), at: V3 = [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t, p[2] + (e[2] - p[2]) * t], c = r() * TAU, l = (0.5 + r() * 0.5) * (1.1 - k * 0.09), up = (r() - 0.3) * 0.7;
      if (at[1] > 0.4) thorns.push(tube([at, [at[0] + Math.sin(c) * l * 0.6, at[1] + up * 0.6, at[2] + Math.cos(c) * l * 0.6], [at[0] + Math.sin(c + 0.25) * l * 1.3, at[1] + up * 1.5 + 0.12, at[2] + Math.cos(c + 0.25) * l * 1.3]], [0.17, 0.09, 0.004], d ? 3 : 5));
      if (at[1] > 2.4 && r() > 0.35) { const k2 = 1.5 + r() * 0.9; card('twigs', [at[0], at[1], at[2]], [Math.sin(c), 0.2 + r() * 0.5, Math.cos(c)], [r() - 0.5, r() * 0.4, r() - 0.5], k2, k2, twigs); }
    }
  }
  const out: Prop = [part(join(...stems), { c: (f) => (f.g % 6 === 1 ? '#594a52' : '#43383f'), v: 0.09, top: 0.24, fade: [0, 2.4, 0.7], surf: 'bark' }), part(join(...thorns), { c: '#9a8a8c', v: 0.08, top: 0.1, surf: 'bone' })];
  if (twigs.p.length) out.push(part(twigs, { c: '#7d3438', v: 0.18, top: 0, round: [0, 4, 0], sway: (_x, y) => Math.max(0, y) * 0.004 }));
  return out;
}
