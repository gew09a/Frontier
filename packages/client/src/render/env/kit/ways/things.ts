import { mulberry32 } from '@frontier/shared';
import { BUILDS, byBuilt, byGrown } from '../../../materials/way.ts';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { ball } from '../../../materials/geo/round.ts';
import { cask, crownTeeth, gableRoof, iron, merlons, pennant, plank, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { standing } from './craft.ts';

/**
 * What stands about, at true measure and made to be used: a wheel has twelve spokes, a sign is as large as a tray, a lantern holds one
 * candle, a stall is a trestle with a sheet over it. The same names, places and colliders as before; only the shapes are others.
 */
const TAU = Math.PI * 2;
const GREY: Paint = { ...timber, c: byBuilt('#6d6354', '#453d34', '#66543e'), v: 0.12, top: 0.05 }, OLD: Paint = { ...plank, c: byBuilt('#75695a', '#4b4238', '#6f5a41'), v: 0.13, top: 0.05 }, LINEN: Paint = { c: byBuilt('#9a917c', '#6d6657', '#ab9c7b'), v: 0.05, top: 0.05, surf: 'cloth' }, SACK: Paint = { c: byBuilt('#82755b', '#5b5140', '#8a764f'), v: 0.07, top: 0.08, surf: 'cloth' }, WICKER: Paint = { c: byBuilt('#77684f', '#50463a', '#7f6845'), v: 0.12, surf: 'thatch' }, BLACK: Paint = { c: '#14110f', v: 0, top: 0, surf: 'none' }, ROPE: Paint = { c: '#7b7059', v: 0.06, surf: 'cloth' };
const board = (w: number, h: number, t: number, p: V3, r: V3 = [0, 0, 0]): Poly => xf(block(w, h, t, { bev: 0.006 }), { p, r });
/** A row of boards side by side along x, no two of one breadth or quite level. */
const boards = (r: () => number, n: number, w: number, long: number, thick: number, gap = 0.006): Poly => join(...Array.from({ length: n }, (_, i) => board(w / n - gap, thick, long * (0.985 + r() * 0.03), [-w / 2 + ((i + 0.5) * w) / n, (r() - 0.5) * 0.008, (r() - 0.5) * 0.03], [0, (r() - 0.5) * 0.008, (r() - 0.5) * 0.01])));

/** A cartwright's wheel about the x axis: fellies, twelve spokes, a turned nave, an iron tyre. */
function wheel(r: number, d: Detail): Prop {
  const n = d ? 12 : 28, ring = (a: number, b: number, w: number): Poly => { const p: number[] = [], f: number[] = [], g: number[] = []; for (let i = 0; i < n; i++) { const q = (i / n) * TAU, s = Math.sin(q), c = Math.cos(q); p.push(-w / 2, s * a, c * a, w / 2, s * a, c * a, w / 2, s * b, c * b, -w / 2, s * b, c * b); } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const A = i * 4 + k, B = i * 4 + ((k + 1) % 4), C = ((i + 1) % n) * 4 + ((k + 1) % 4), E = ((i + 1) % n) * 4 + k; f.push(A, C, B, A, E, C); g.push(k, k); } return { p, f, g, crease: 40 }; };
  const spokes = d ? 6 : 12;
  return [part(join(ring(r * 0.965, r * 0.86, 0.075), ...Array.from({ length: spokes }, (_, i) => xf(tube([[0, 0.05, 0], [0, r * 0.88, 0]], [0.026, 0.019], d ? 3 : 5), { r: [(i / spokes) * TAU, 0, 0] })), xf(loft([{ y: -0.17, r: 0.055 }, { y: -0.1, r: 0.085 }, { y: 0, r: 0.105 }, { y: 0.1, r: 0.085 }, { y: 0.17, r: 0.055 }], { n: d ? 6 : 10 }), { r: [0, 0, Math.PI / 2] })), GREY), part(ring(r, r * 0.962, 0.068), iron)];
}
export function cart(v: number, d: Detail): Prop {
  const r = mulberry32(v + 60), R = 0.63, tip = 0.1, out: Prop = [], rig = (p: Poly): Poly => xf(xf(p, { p: [0, -R, 0.55] }), { r: [tip, 0, 0], p: [0, R, -0.55] }), deck = R + 0.13;
  out.push(part(rig(xf(boards(r, d ? 1 : 6, 1.16, 2.2, 0.035), { p: [0, deck, -0.55] })), OLD));
  const sides: Poly[] = [], frame: Poly[] = [xf(tube([[-0.92, R, -0.55], [0.92, R, -0.55]], [0.045, 0.045], 6), {})];
  for (const s of [-1, 1]) { for (let i = 0; i < (d ? 1 : 2); i++) sides.push(board(0.028, d ? 0.36 : 0.17, 2.2, [s * 0.6, deck + 0.12 + i * 0.185, -0.55], [0, 0, -s * 0.06])); for (const z of [-1.55, -0.55, 0.42]) frame.push(board(0.055, 0.5, 0.06, [s * 0.645, deck + 0.16, z], [0, 0, -s * 0.06])); frame.push(tube([[s * 0.42, deck - 0.05, -1.55], [s * 0.42, deck - 0.05, 0.5], [s * 0.36, deck - 0.06, 1.3], [s * 0.33, deck - 0.02, byBuilt(2.1, 2.1, 1.84)]], [0.042, 0.042, 0.036, 0.028], d ? 4 : 6)); }
  sides.push(board(1.16, 0.34, 0.028, [0, deck + 0.2, -1.64], [-0.08, 0, 0]));
  out.push(part(rig(join(...sides)), OLD), part(rig(join(...frame)), GREY));
  for (const s of [-1, 1]) out.push(...wheel(R, d).map((q) => part(xf(q.poly, { p: [s * 0.78, R, -0.55], r: [0.2 * s, 0, s * 0.02] }), q.paint)));
  if (v === 0) { const heap = (k: number, h: number, dz: number): Poly => warp(rock(r, 1, { detail: d ? 1 : 3, cuts: 0, rough: 0.16 }), (x, y, z) => [x * 0.56 * k + 0.03 * Math.sin(z * 9), Math.max(-0.1, y) * h + 0.02 * Math.sin(x * 14 + z * 11), z * 1.02 * k + dz]); out.push(part(rig(xf(heap(1, 0.44, 0), { p: [0, deck + 0.06, -0.58] })), { c: byBuilt('#85795a', '#5d553f', '#94834f'), v: 0.08, top: 0.08, surf: 'thatch' })); }
  else out.push(part(rig(join(...Array.from({ length: d ? 3 : 6 }, (_, i) => sack(r, [i % 2 ? 0.27 : -0.27, deck + 0.13 + (i > 3 ? 0.21 : 0), -1.2 + Math.floor((i % 4) / 2) * 0.72 + (i > 3 ? 0.3 : 0)], [Math.PI / 2 - 0.15, i * 0.3, 0], 0.95)))), SACK));
  return out;
}
/** Half full, tied at the neck; it stands as sacks stand, broad at the foot. */
function sack(r: () => number, p: V3, turn: V3 = [0, 0, 0], k = 1): Poly {
  const a = r() * 6; return xf(warp(loft([{ y: 0, rx: 0.21, rz: 0.17 }, { y: 0.07, rx: 0.25, rz: 0.2 }, { y: 0.3, rx: 0.235, rz: 0.18 }, { y: 0.5, rx: 0.16, rz: 0.12 }, { y: 0.585, rx: 0.05, rz: 0.045 }, { y: 0.62, rx: 0.055, rz: 0.05 }, { y: 0.69, rx: 0.1, rz: 0.075 }], { n: 12 }), (x, y, z) => { const q = Math.atan2(x, z); return [x * (1 + 0.05 * Math.sin(q * 5 + a + y * 9)), y, z * (1 + 0.06 * Math.sin(q * 4 - a))]; }), { p, r: turn, s: k });
}
export function barrels(v: number, d: Detail): Prop {
  const { wood, hoops } = cask(0.84, 0.255, 0.3, d), spots: readonly { p: V3; r: V3 }[] = v === 0 ? [{ p: [-0.34, 0, -0.16], r: [0, 0, 0] }, { p: [0.36, 0, -0.24], r: [0, 1, 0] }, { p: [0.05, 0.3, byBuilt(0.24, 0.24, 0.06)], r: [Math.PI / 2, 0.42, 0] }] : [{ p: [-0.35, 0, 0.12], r: [0, 0, 0] }, { p: [0.36, 0, 0.16], r: [0, 1, 0.012] }, { p: [0.04, 0, -0.44], r: [0, 2, 0] }], all = (q: Poly): Poly => join(...spots.map((s) => xf(q, s))), out: Prop = [part(all(wood), { ...OLD, v: 0.1 })];
  if (!d) { out.push(part(all(warp(hoops, (x, y, z) => { const q = Math.hypot(x, z) || 1, k = (q - 0.004) / q; return [x * k, y, z * k]; })), iron)); if (v) { const r = mulberry32(9); out.push(part(sack(r, [byBuilt(0.72, 0.72, 0.46), 0, byBuilt(-0.3, -0.3, -0.42)], [0, 0.8, 0.05]), SACK)); } }
  return out;
}
export function crates(v: number, d: Detail): Prop {
  const r = mulberry32(v + 21), out: Prop = [], box = (p: V3, w: number, h: number, q: number, yaw: number): void => {
    if (d) { out.push(part(xf(block(w, h, q, { y0: 0 }), { p, r: [0, yaw, 0] }), OLD)); return; }
    const n = Math.max(3, Math.round(h / 0.15)), all: Poly[] = [], posts: Poly[] = [];
    for (let i = 0; i < n; i++) { const y = ((i + 0.5) * h) / n, t = h / n - 0.008; for (const s of [-1, 1]) all.push(board(w, t, 0.022, [0, y, (s * q) / 2], [0, 0, (r() - 0.5) * 0.008]), board(0.022, t, q, [(s * w) / 2, y, 0])); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) posts.push(board(0.05, h + 0.01, 0.05, [x * (w / 2 - 0.04), h / 2, z * (q / 2 + 0.012)]));
    out.push(part(xf(join(...all, xf(boards(r, 4, w, q, 0.02), { p: [0, h, 0] })), { p, r: [0, yaw, 0] }), OLD), part(xf(join(...posts), { p, r: [0, yaw, 0] }), GREY));
  };
  box([-0.36, -0.02, -0.18], 0.86, 0.56, 0.6, 0.12); box([0.5, -0.02, 0.06], 0.6, 0.48, 0.54, -0.32); box([-0.3, 0.55, -0.16], 0.62, 0.4, 0.46, 0.34);
  out.push(part(join(sack(r, [0.1, 0, 0.5], [0, 0.4, -0.06]), sack(r, [0.56, 0, 0.62], [0, 1.3, 0.05], 0.9)), SACK));
  if (!d) out.push(...basket([-0.42, 0, 0.5], 0.2, 0.24));
  return out;
}
const basket = (p: V3, r: number, h: number): Prop => [part(xf(loft([{ y: 0, r: r * 0.8 }, { y: h * 0.5, r: r * 0.98 }, { y: h, r }, { y: h + 0.02, r: r * 1.04 }, { y: h + 0.02, r: r * 0.92 }, { y: h * 0.75, r: r * 0.88 }], { n: 14, capBot: false }), { p }), WICKER)];

/** Four metres of fence. Riven oak, pegged; or what is left of it; or, in the harsh way, stakes and whatever could be woven between them. */
export function railFence(v: number, d: Detail): Prop {
  const r = mulberry32(v + 8), posts: Poly[] = [], rails: Poly[] = [], woven = byBuilt(false, true, false);
  if (woven) {
    const n = d ? 5 : 9; for (let i = 0; i < n; i++) { const x = -1.94 + (i * 3.88) / (n - 1); posts.push(xf(loft([{ y: -0.3, r: 0.034 }, { y: 0.95 + r() * 0.28, r: 0.024 }, { y: 1.05 + r() * 0.25, r: 0.006 }], { n: 5 }), { p: [x, 0, 0], r: [(r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.16] })); }
    const m = d ? 3 : 11; for (let k = 0; k < m; k++) { const y = 0.1 + (k * 0.78) / m, gone = v === 2 && k > m * 0.55, a = gone ? -2 : -2, b = gone ? -0.3 + r() * 0.7 : 2, line: V3[] = []; for (let i = 0; i <= 9; i++) { const t = i / 9; line.push([a + (b - a) * t, y + (r() - 0.5) * 0.045 - (v === 1 ? 0.12 * Math.sin(t * 3.1) * (k / m) : 0), (i % 2 ? 1 : -1) * (k % 2 ? 1 : -1) * 0.034]); } rails.push(tube(line, [d ? 0.05 : 0.017], d ? 3 : 4)); }
    return [part(join(...posts), { ...GREY, surf: 'bark' }), part(join(...rails), { ...GREY, c: '#514739', v: 0.16, surf: 'bark' })];
  }
  for (const x of [-1.9, 0, 1.9]) posts.push(xf(block(byBuilt(0.105, 0.105, 0.15), 1.42 + r() * 0.12, byBuilt(0.085, 0.085, 0.12), { y0: -0.3, tx: 0.86, tz: 0.86, bev: 0.012 }), { p: [x, 0, 0], r: [(r() - 0.5) * 0.09, (r() - 0.5) * 0.3, (r() - 0.5) * 0.09] }));
  const rail = (y: number, x0: number, x1: number, dy: number): void => { const l = x1 - x0; rails.push(xf(warp(block(l, byBuilt(0.085, 0.085, 0.115), byBuilt(0.036, 0.036, 0.05), { bev: byBuilt(0.008, 0.008, 0.013) }), (x, yy, z) => [x, yy * (1 + 0.16 * Math.sin(x * 2.1 + y * 9)) - 0.02 * Math.sin(((x + l / 2) / l) * Math.PI), z + 0.012 * Math.sin(x * 1.7 + y * 5)]), { p: [(x0 + x1) / 2, y + dy / 2, byBuilt(0.055, 0.055, 0.08)], r: [0, 0, Math.atan2(dy, l)] })); };
  for (const [i, y] of [1.0, 0.68, 0.36].entries()) if (v === 1 && i === 1) rail(y, -2.0, 0.06, -0.02), rail(y - 0.3, 0.0, 2.0, -0.26); else if (v === 2 && i === 2) rail(0.16, -1.9, 1.9, -0.12); else { rail(y, -2.0, 0.03, (r() - 0.5) * 0.05); rail(y + (r() - 0.5) * 0.03, -0.03, 2.0, (r() - 0.5) * 0.06); }
  return [part(join(...posts), GREY), part(join(...rails), OLD)];
}

/** A ring of stone to the hip, a windlass, a little roof over the rope. */
export function well(_v: number, d: Detail): Prop {
  const n = d ? 10 : 22, out: Prop = [part(warp(loft([{ y: -0.2, r: 1.0 }, { y: 0.66, r: 0.95 }, { y: 0.67, r: 1.0 }, { y: 0.8, r: 0.99 }, { y: 0.8, r: 0.7 }, { y: 0.2, r: 0.7 }], { n, capTop: false, capBot: false }), (x, y, z) => { const a = Math.atan2(x, z); return [x * (1 + 0.018 * Math.sin(a * 7)), y + (y > 0.6 ? 0.018 * Math.sin(a * 5 + 1) : 0), z * (1 + 0.018 * Math.sin(a * 6 + 2))]; }), { ...stone(1.4, '#7d776a', '#666054'), surf: 'brick' }), part(loft([{ y: 0.24, r: 0.7 }, { y: 0.25, r: 0.7 }], { n: 12 }), { c: '#0f1314', v: 0, top: 0, surf: 'none' })];
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.13, 2.35, 0.13, { y0: 0, bev: 0.01 }), { p: [s * 0.84, 0, 0] })), ...(d ? [] : [-1, 1].map((s) => xf(block(0.07, 0.6, 0.07), { p: [s * 0.84, 2.05, 0.2], r: [0.7, 0, 0] })))), GREY), part(join(xf(loft([{ y: -0.7, r: 0.075 }, { y: 0.7, r: 0.075 }], { n: 9 }), { r: [0, 0, Math.PI / 2], p: [0, 1.32, 0] }), ...(d ? [] : [tube([[0.84, 1.32, 0], [1.0, 1.32, 0], [1.0, 1.08, 0.08], [1.14, 1.08, 0.08]], [0.018, 0.018, 0.018, 0.018], 4)])), OLD), ...gableRoof({ len: 1.95, span: 1.35, eave: 2.3, rise: 0.52, kind: 'shingle', color: '#584636', over: 0.28, ends: 0.18 }, d));
  if (!d) out.push(part(join(tube([[0.12, 1.32, 0.07], [0.12, 0.98, 0.07]], [0.011, 0.011], 4), xf(loft([{ y: -0.12, r: 0.088 }, { y: 0.12, r: 0.088 }], { n: 9 }), { r: [0, 0, Math.PI / 2], p: [0.1, 1.32, 0] })), ROPE), part(xf(loft([{ y: 0, r: 0.115 }, { y: 0.24, r: 0.15 }, { y: 0.24, r: 0.13 }, { y: 0.16, r: 0.125 }], { n: 11 }), { p: [0.12, 0.72, 0.07] }), OLD), part(join(...[0.05, 0.19].map((y) => xf(loft([{ y, r: 0.127 + y * 0.12 }, { y: y + 0.022, r: 0.13 + y * 0.12 }], { n: 11, capTop: false, capBot: false }), { p: [0.12, 0.72, 0.07] }))), iron));
  return out;
}
const HEAPS = ['#8a5a34', '#5d3a3a', '#686a45', '#8d7c55', '#6e4f38'] as const;
/** Two trestles, four boards, four poles and a sheet somebody has patched. */
export function market(v: number, d: Detail): Prop {
  const r = mulberry32(v + 40), out: Prop = [], H = [byBuilt(2.05, 2.05, 2.2), byBuilt(2.45, 2.45, 2.55)], pole = (x: number, z: number, h: number): Poly => tube([[x, -0.1, z], [x * 1.005, h, z]], byBuilt([0.036, 0.028], [0.036, 0.028], [0.056, 0.048]), d ? 4 : 7);
  out.push(part(join(...[-1, 1].flatMap((s) => [pole(s * 1.62, 1.0, H[0]!), pole(s * 1.62, -0.95, H[1]!)]), tube([[-1.75, H[0]!, 1.0], [1.75, H[0]! + 0.02, 1.0]], [0.026, 0.026], 5), tube([[-1.75, H[1]!, -0.95], [1.75, H[1]! - 0.02, -0.95]], [0.026, 0.026], 5)), { ...GREY, surf: 'bark' }));
  // The sheet hangs between its poles and is drawn out over the front.
  const m = d ? 3 : 14, k = d ? 3 : 9, p: number[] = [], f: number[] = [], g: number[] = [], stripe = byBuilt(0, 0, 1), dye = [PAL.crimson, PAL.teal, PAL.brassDark][v]!;
  for (const under of [0, 0.012]) for (let i = 0; i <= m; i++) for (let j = 0; j <= k; j++) { const u = (i / m) * 2 - 1, t = j / k, z = -1.05 + t * 2.4, y = t < 0.845 ? H[1]! + (H[0]! - H[1]!) * (t / 0.845) : H[0]! - (t - 0.845) * 1.55, sag = 0.1 * (1 - u * u) * Math.sin(Math.min(1, t / 0.845) * Math.PI) + 0.022 * Math.sin(u * 9 + t * 5) + 0.035 * (1 - Math.abs(u)) * Math.max(0, t - 0.845) * 6; p.push(u * 1.78, y + 0.035 - sag - under, z - (t > 0.845 ? (t - 0.845) * 1.1 : 0)); }
  const w = k + 1, off = w * (m + 1); for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const a = i * w + j, b = a + w; f.push(a, a + 1, b + 1, a, b + 1, b, off + a, off + b + 1, off + a + 1, off + a, off + b, off + b + 1); g.push(i, i, i, i); }
  out.push(part({ p, f, g, crease: 60 }, { ...LINEN, c: (q) => (stripe && Math.floor(q.g / 2) % 2 ? dye : q.ny < -0.2 ? '#655d4e' : q.g === 4 && byBuilt(true, true, false) ? '#847a66' : byBuilt('#9a917c', '#6d6657', '#ab9c7b')), sway: (_x, y, z) => (z > 1.0 ? 0.02 : 0) * (2.2 - y) }));
  if (d) { out.push(part(xf(block(3.3, 0.06, 0.9), { p: [0, 0.82, 0.4] }), OLD)); return out; }
  out.push(part(xf(boards(r, 4, 0.86, 3.35, 0.035), { r: [0, Math.PI / 2, 0], p: [0, 0.84, 0.42] }), OLD), part(join(...[-1.25, 1.25].flatMap((x) => [...[-1, 1].flatMap((s) => [tube([[x, -0.02, 0.42 + s * 0.4], [x, 0.8, 0.42 + s * 0.1]], [0.028, 0.028], 5)]), board(0.05, 0.05, 0.55, [x, 0.3, 0.42]), board(0.07, 0.06, 0.8, [x, 0.79, 0.42])])), GREY));
  // Baskets, a crock or two, a cloth over what flies should not find.
  const spots: V3[] = [[-1.3, 0.86, 0.5], [-0.78, 0.86, 0.34], [-0.26, 0.86, 0.52], [0.32, 0.86, 0.36]]; for (const [i, q] of spots.entries()) { out.push(...basket(q, 0.19 + r() * 0.04, 0.13)); out.push(part(join(...Array.from({ length: 26 }, () => { const a = r() * TAU, t = Math.sqrt(r()) * 0.15; return xf(rock(r, 0.032 + r() * 0.012, { detail: 1, cuts: 0, rough: 0.05 }), { p: [q[0] + Math.sin(a) * t, q[1] + 0.13 + (0.15 - t) * 0.32, q[2] + Math.cos(a) * t] }); })), { c: HEAPS[(i + v) % 5]!, v: 0.18, top: 0.05, surf: 'none' })); }
  out.push(part(join(...[[0.86, 0.5, 1], [1.12, 0.34, 0.8], [1.34, 0.52, 0.9]].map(([x, z, s]) => xf(loft([{ y: 0, r: 0.06 }, { y: 0.09, r: 0.105 }, { y: 0.19, r: 0.09 }, { y: 0.235, r: 0.055 }, { y: 0.26, r: 0.066 }, { y: 0.25, r: 0.05 }], { n: 12 }), { p: [x!, 0.86, z!], s: s! }))), { c: byBuilt('#6d5442', '#4d4038', '#7d5a41'), v: 0.12, surf: 'plaster' }), part(join(sack(r, [-1.35, 0, 0.35]), sack(r, [-0.92, 0, 0.3], [0, 1, 0.08], 0.92)), SACK), ...basket([1.0, 0, 0.35], 0.24, 0.3));
  return out;
}
/** One post, two boards nailed on, the names burnt in and nearly gone. */
export function signpost(v: number, d: Detail): Prop {
  const r = mulberry32(v + 4), arms = [0.3, 2.2, -1.9].slice(0, v === 1 ? 2 : 3), out: Prop = [part(xf(block(0.125, 2.75, 0.115, { y0: -0.35, tx: 0.88, tz: 0.88, bev: 0.014 }), { r: [0.015, 0.2, byBuilt(0.02, 0.07, 0.01)] }), GREY)], marks: Poly[] = [], arrow = (a: number, y: number): Poly => { const pts: [number, number][] = [[-0.08, -0.07], [0.62, -0.075], [0.72, 0], [0.62, 0.07], [-0.08, 0.075]], p: number[] = [], f: number[] = [], g: number[] = []; for (const z of [-0.013, 0.013]) for (const [x, yy] of pts) p.push(x, yy, z); for (let i = 1; i < 4; i++) { f.push(0, i + 1, i, 5, 5 + i, 6 + i); g.push(0, 1); } for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; f.push(i, j, 5 + j, i, 5 + j, 5 + i); g.push(2 + i, 2 + i); } return xf({ p, f, g, crease: 20 }, { p: [Math.sin(a) * 0.07, y, Math.cos(a) * 0.07], r: [0, a, (r() - 0.5) * byBuilt(0.06, 0.28, 0.05)] }); };
  out.push(part(join(...arms.map((a, i) => arrow(a + (r() - 0.5) * 0.3, 2.12 - i * 0.24))), OLD));
  if (!d) { arms.forEach((a, i) => { for (let k = 0; k < 5; k++) marks.push(xf(xf(board(0.052, 0.055, 0.002, [0.1 + k * 0.095, 0, 0.0145]), {}), { p: [Math.sin(a) * 0.07, 2.12 - i * 0.24, Math.cos(a) * 0.07], r: [0, a, 0] })); }); out.push(part(join(...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return xf(rock(r, 0.13 + r() * 0.05, { detail: byBuilt(1, 1, 0), cuts: 5 }), { p: [Math.sin(a) * 0.2, 0.0, Math.cos(a) * 0.2] }); })), { ...stone(0.3), surf: 'stone' })); if (byBuilt(false, true, false) && v === 0) out.push(part(xf(rock(r, 0.11, { detail: 2, cuts: 2, rough: 0.05, squash: [0.8, 1, 1.05] }), { p: [0.03, 2.46, 0.02] }), { c: PAL.boneShade, v: 0.06, surf: 'bone' })); }
  return out;
}
/** A horn lantern, `k` times as large as one that a hand carries, and the chain it hangs by. */
const lantern = (x: number, y: number, z: number, from: number, k: number, d: Detail): Prop => {
  const n = 6, at = (p: Poly): Poly => xf(p, { p: [x, y, z], s: k });
  return [part(join(at(join(loft([{ y: 0.12, r: 0.1 }, { y: 0.15, r: 0.1 }, { y: 0.24, r: 0.03 }, { y: 0.26, r: 0.012 }], { n }), loft([{ y: -0.135, r: 0.085 }, { y: -0.115, r: 0.088 }], { n }), ...(d ? [] : Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * TAU; return tube([[Math.sin(a) * 0.082, -0.12, Math.cos(a) * 0.082], [Math.sin(a) * 0.082, 0.13, Math.cos(a) * 0.082]], [0.007, 0.007], 3); })))), tube([[x, from, z], [x, y + 0.25 * k, z]], [0.009, 0.007], 3)), iron), part(at(loft([{ y: -0.115, r: 0.072 }, { y: 0.12, r: 0.076 }], { n })), { c: '#ffb457', glow: 1, v: 0.02, surf: 'none' })];
};
/** Post, arm and light: how high the post is, how far out the lantern hangs, how high, how large. */
const [LH, LX, LY, LK] = byBuilt([2.55, 0.36, 2.19, 1], [2.55, 0, 2.71, 1], [3.35, 0.42, 2.84, 1.55]) as [number, number, number, number];
/** On an arm of iron; in the harsh way a basket for a fire that nobody has lit. */
export function lampPost(_v: number, d: Detail): Prop {
  const cresset = byBuilt(false, true, false), h = LH, w = byBuilt(0.13, 0.13, 0.175), post = part(xf(block(w, h + 0.4, w, { y0: -0.35, tx: 0.82, tz: 0.82, bev: byBuilt(0.014, 0.014, 0.022) }), { r: [0, 0.1, byBuilt(0.008, 0.035, 0)] }), GREY);
  if (cresset) return [post, part(join(...Array.from({ length: d ? 4 : 7 }, (_, i) => { const a = (i / (d ? 4 : 7)) * TAU; return tube([[0, h, 0], [Math.sin(a) * 0.1, h + 0.06, Math.cos(a) * 0.1], [Math.sin(a) * 0.15, h + 0.32, Math.cos(a) * 0.15]], [0.012, 0.012, 0.009], 4); }), ...[0.12, 0.3].map((y) => loft([{ y: h + y, r: 0.115 + y * 0.12 }, { y: h + y + 0.022, r: 0.118 + y * 0.12 }], { n: 10, capTop: false, capBot: false }))), iron), part(xf(rock(mulberry32(3), 0.1, { detail: 1, cuts: 3 }), { p: [0, h + 0.16, 0] }), { c: '#1c1816', v: 0.1, surf: 'none' })];
  const q = byBuilt(1, 1, 1.7);
  return [post, part(join(tube([[0.03, h - 0.02, 0], [LX * 0.66, h + 0.05, 0], [LX, h - 0.02, 0]], [0.014 * q, 0.013 * q, 0.011 * q], 4), tube([[0.04, h - 0.34, 0], [LX * 0.7, h + 0.02, 0]], [0.011 * q, 0.011 * q], 4)), iron), ...lantern(LX, LY, 0, h - 0.02, LK, d)];
}
/** Where a flame is that today stands elsewhere: whoever hangs a glow on it, or lights the ground under it, has to know. */
const FLAME: Readonly<Record<string, readonly [number, number, number]>> = BUILDS ? { lamp_post: [LX, LY, 0], campfire: [0, 0.45, 0], ember_brazier: [0, byBuilt(1.45, 1.45, 1.7), 0] } : {};
export const lights = <T extends { readonly at: readonly [number, number, number] }>(all: Readonly<Partial<Record<string, T>>>): Readonly<Partial<Record<string, T>>> => (BUILDS ? Object.fromEntries(Object.entries(all).map(([k, l]) => [k, FLAME[k] && l ? { ...l, at: FLAME[k] } : l])) : all);
/** Painted, things stand half way between their true measure and the size they have today: the people beside them have large hands. */
export const handy = (build: (v: number, d: Detail) => Prop, x: number, y = x, z = x): ((v: number, d: Detail) => Prop) => byBuilt(build, build, (v: number, d: Detail) => build(v, d).map((q) => part(xf(q.poly, { s: [x, y, z] }), q.paint)));
/** A board no larger than a tray, on two hooks, its picture painted once and rained on since. */
export function shopSign(v: number, d: Detail): Prop {
  const y = 2.86, z = 0.52, w = 0.56, h = 0.44, out: Prop = [part(join(tube([[0, y + 0.36, 0], [0, y + 0.37, 0.88]], [0.015, 0.012], 4), tube([[0, y + 0.02, 0], [0, y + 0.2, 0.22], [0, y + 0.36, 0.5]], [0.011, 0.011, 0.01], 4), ...(d ? [] : [-1, 1].map((s) => tube([[0, y + h / 2, z + s * 0.2], [0, y + 0.36, z + s * 0.2]], [0.006, 0.006], 3)))), iron), part(xf(join(...[0, 1, 2].map((i) => board(0.03, h / 3 - 0.004, w, [0, y - h / 3 + (i * h) / 3, z], [0, 0, 0]))), {}), { ...OLD, c: byBuilt('#5d5243', '#3d352c', '#5a4632') })];
  if (d) return out;
  const b = (bw: number, bh: number, x = 0, yy = 0, r = 0): Poly => xf(block(bw, bh, 0.006, { bev: 0 }), { p: [x, yy, 0], r: [0, 0, r] }), disc = (rx: number, ry: number, x = 0, yy = 0): Poly => xf(loft([{ y: -0.003, rx, rz: ry }, { y: 0.003, rx, rz: ry }], { n: 12 }), { p: [x, yy, 0], r: [Math.PI / 2, 0, 0] });
  const shapes: Poly[][] = [[b(0.09, 0.22, -0.04, 0.04), b(0.22, 0.08, 0.03, -0.1)], [disc(0.15, 0.08)], [b(0.03, 0.28, 0, 0.02, 0.35), b(0.03, 0.28, 0, 0.02, -0.35), disc(0.04, 0.05, 0.06, -0.12), disc(0.04, 0.05, -0.06, -0.12)], [disc(0.15, 0.06, -0.02), b(0.1, 0.1, 0.14, 0, Math.PI / 4)], [b(0.3, 0.07, 0, 0.0), b(0.1, 0.09, 0, -0.07), b(0.2, 0.05, 0, -0.13), b(0.14, 0.06, 0.03, 0.14, 0.6)], [disc(0.12, 0.14, 0, 0.02), b(0.24, 0.03, 0, -0.02)], [b(0.2, 0.13, 0, -0.08), b(0.24, 0.03, 0, 0), b(0.03, 0.2, 0.06, 0.08, -0.5)], [disc(0.075, 0.075, 0, 0.1), b(0.035, 0.24, 0, -0.05), b(0.09, 0.035, 0.05, -0.14)], [b(0.06, 0.2, 0, -0.07), disc(0.035, 0.08, 0, 0.1)], [b(0.13, 0.2, -0.07, 0, 0.05), b(0.13, 0.2, 0.07, 0, -0.05)], [b(0.17, 0.22, -0.02, -0.02), b(0.03, 0.14, 0.13, -0.02), b(0.06, 0.03, 0.1, 0.05), b(0.06, 0.03, 0.1, -0.08)]];
  return [...out, ...[-1, 1].map((s) => part(xf(join(...shapes[v]!), { p: [s * 0.018, y, z], r: [0, (s * Math.PI) / 2, 0] }), { c: byBuilt('#a59a7d', '#857b65', '#bda673'), v: 0.05, top: 0, surf: 'none' }))];
}
/** Twelve metres of line. Sober: a few faded strips left from the last feast. Harsh: the line. Painted: half as many, half as large, in colours that have been washed. */
export function bunting(v: number, d: Detail): Prop {
  if (byBuilt(true, true, false)) return [part(xf(block(0.01, 0.01, 0.01, { bev: 0 }), { p: [0, -3, 0] }), ROPE)];
  const N = 14, pts = Array.from({ length: N + 1 }, (_, i): V3 => { const t = i / N; return [(t - 0.5) * 12.4, 6.1 - 0.62 * 4 * t * (1 - t), 0]; }), out: Prop = [part(tube(pts, pts.map(() => 0.011), 3), ROPE)], n = byBuilt(11, 4, 16), r = mulberry32(v + 5), dye = byBuilt(['#8c8370', '#7a6a55', '#6f6f62'], ['#4f473c', '#5a4a3c', '#4a4a44'], ['#8a5148', '#a8905a', '#54706a']);
  dye.forEach((c, k) => { const list: Poly[] = []; for (let i = k; i < n; i += 3) { const t = (i + 0.35 + r() * 0.4) / n, x = (t - 0.5) * 12.4, y = 6.1 - 0.62 * 4 * t * (1 - t), l = byBuilt(0.34, 0.5, 0.28) * (0.7 + r() * 0.6), w = byBuilt(0.055, 0.05, 0.09), tip = byBuilt(0.8, 0.6, 0.12); list.push(xf(cloth({ w0: w * 2, w1: w * 2 * tip, len: l, cols: 1, rows: d ? 1 : 3, thick: 0.004 }), { p: [x, y, 0] })); } if (list.length) out.push(part(join(...list), { c, v: 0.08, top: 0, surf: 'cloth', sway: (_x, y) => Math.max(0, 6.1 - y) * 0.16 })); });
  return out;
}
/** A crock with a herb in it. */
export function pot(v: number, d: Detail, was: (v: number, d: Detail) => Prop): Prop {
  const k = byBuilt(0.62, 0.66, 0.74), p = was(v, d).map((q) => part(xf(q.poly, { s: k }), q.paint.bloom && byBuilt(true, true, false) ? { ...q.paint, bloom: undefined } : q.paint));
  return byBuilt(false, true, false) ? p.slice(0, 1) : p;
}
/** Flames that lick instead of standing about like tulips, over logs that have burnt through in the middle. */
export function campfire(_v: number, d: Detail): Prop {
  const r = mulberry32(12), logs = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + r() * 0.4, l = 0.5 + r() * 0.22; return tube([[Math.sin(a) * l, 0.05, Math.cos(a) * l], [Math.sin(a) * 0.08, 0.1 + i * 0.035, Math.cos(a) * 0.08]], [0.05, 0.034], d ? 4 : 7); }), tongues = Array.from({ length: d ? 4 : 11 }, (_, i) => { const a = i * 2.4, q = 0.03 + 0.16 * Math.sqrt(i / 11), k = 0.75 + r() * 0.5 - q; return xf(loft([{ y: 0, rx: 0.045, rz: 0.03 }, { y: 0.14 * k, rx: 0.055, rz: 0.035, x: 0.01 }, { y: 0.34 * k, rx: 0.03, rz: 0.02, x: 0.035 }, { y: 0.62 * k, r: 0.003, x: 0.01 }], { n: 6 }), { p: [Math.sin(a) * q, 0.12, Math.cos(a) * q], r: [0, a, 0] }); });
  return [part(join(...Array.from({ length: 11 }, (_, i) => { const a = i * 0.571; return xf(rock(r, 0.12 + r() * 0.05, { detail: 1, cuts: 5 }), { p: [Math.sin(a) * 0.66, 0.02, Math.cos(a) * 0.66], r: [r(), r() * 3, 0] }); })), { ...stone(0.4), c: '#5a554d', surf: 'stone' }), part(loft([{ y: -0.02, r: 0.62 }, { y: 0.03, r: 0.5 }, { y: 0.05, r: 0.15 }], { n: 14 }), { c: '#2c2826', v: 0.1, surf: 'earth' }), part(join(...logs), { c: (f) => (f.x * f.x + f.z * f.z < 0.07 ? '#1b1715' : '#4f4335'), v: 0.1, surf: 'bark' }), part(xf(rock(r, 0.2, { detail: 1, squash: [1, 0.35, 1] }), { p: [0, 0.08, 0] }), { c: '#d8571c', glow: 0.9 }), part(join(...tongues), { c: (f) => (f.y > 0.42 ? '#e0661e' : '#ffb04a'), glow: 1, sway: (_x, y) => 10 + Math.max(0, y - 0.12) * 0.1 })];
}
/** Canvas over a ridge pole, pegged down, that has been slept in for a year. */
export function camp(v: number, d: Detail): Prop {
  const c = byBuilt(['#a2967c', '#948b72', '#a08d70'], ['#8a8069', '#7d755f', '#867459'], ['#a8946a', '#8e8a68', '#9a7257'])[v % 3]!, L = 3.1, H = 1.85, W = 1.5, m = d ? 2 : 10, k = d ? 2 : 7, out: Prop = [];
  for (const s of [-1, 1]) { const p: number[] = [], f: number[] = [], g: number[] = []; for (const u of [0, 0.02]) for (let i = 0; i <= m; i++) for (let j = 0; j <= k; j++) { const a = i / m, t = j / k, z = (a - 0.5) * L, sag = 0.1 * Math.sin(a * Math.PI) * (1 - t), drape = 0.06 * Math.sin(a * 13 + s) * t * t; p.push(s * (W * t ** 0.93 - u * 0.7 - 0.12 * Math.sin(t * Math.PI) + drape), H * (1 - t) - sag - u + 0.02, z * (1 + 0.05 * t)); } const w = k + 1, off = w * (m + 1); for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const a = i * w + j, b = a + w, q = s > 0 ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1]; f.push(q[0]!, q[2]!, q[1]!, q[3]!, q[5]!, q[4]!, ...q.map((x) => x + off)); g.push(0, 0, 1, 1); } out.push(part({ p, f, g, crease: 60 }, { c: (q) => (q.g ? '#26211c' : c), v: 0.05, top: 0.05, fade: [0, 0.8, 0.6], surf: 'cloth' })); }
  out.push(part(join(tube([[0, H + 0.02, -L / 2 - 0.12], [0, H - 0.03, 0], [0, H + 0.02, L / 2 + 0.22]], [0.035, 0.035, 0.03], 5), ...[-1, 1].flatMap((e) => [-1, 1].map((s) => tube([[s * 0.62, -0.1, (e * L) / 2], [-s * 0.08, H + 0.16, (e * L) / 2]], [0.032, 0.026], 5)))), { ...GREY, surf: 'bark' }), part({ p: [-W * 0.92, 0, -L / 2 + 0.1, W * 0.92, 0, -L / 2 + 0.1, 0, H - 0.05, -L / 2 + 0.1], f: [0, 1, 2, 0, 2, 1], g: [0, 0] }, { c, v: 0, surf: 'cloth' }));
  if (d) return out;
  out.push(part(join(...[-1, 1].flatMap((s) => [-1, 0, 1].map((e) => tube([[s * W * 0.99, 0.05, e * L * 0.5], [s * (W + 0.36), -0.03, e * L * 0.53]], [0.009, 0.009], 3))), tube([[0, H, L / 2 + 0.1], [0, 0, L / 2 + 1.25]], [0.01, 0.01], 3)), ROPE), part(join(...[-1, 1].flatMap((s) => [-1, 0, 1].map((e) => xf(tube([[0, -0.08, 0], [0, 0.13, 0]], [0.018, 0.013], 4), { p: [s * (W + 0.36), 0, e * L * 0.53], r: [0, 0, -s * 0.4] })))), GREY), part(xf(warp(block(0.72, 0.13, 1.75, { bev: 0.05 }), (x, y, z) => [x, y + 0.02 * Math.sin(z * 6) * Math.sin(x * 5), z]), { p: [-0.55, 0.07, -0.2] }), SACK), ...basket([0.6, 0, 0.5], 0.17, 0.22));
  return out;
}

// ── Stone ───────────────────────────────────────────────────────────────────────
/** Rock as it breaks: along its beds and across them. Planes meet in edges that a few winters have blunted, never in a curve. */
export function crag(seed: number, s: V3, at: V3, turn: number, d: Detail, fine = 3): Poly {
  const r = mulberry32(seed), { v, f } = ball(d ? 1 : fine), tilt = (r() - 0.5) * 0.5, bed: V3 = [Math.sin(tilt), Math.cos(tilt), (r() - 0.5) * 0.24], cuts = Array.from({ length: 11 }, (_, i) => { const a = i * 2.4 + r(), y = i < 3 ? 0.75 + r() * 0.3 : (r() - 0.62) * 0.9, q = Math.sqrt(Math.max(0.05, 1 - Math.min(1, y * y))); return { n: [Math.sin(a) * q, y, Math.cos(a) * q] as V3, d: 0.6 + r() * 0.26 }; }), p: number[] = [], beds = 5 + Math.floor(r() * 3);
  for (let i = 0; i < v.length; i += 3) {
    let k = 1; const x = v[i]!, y = v[i + 1]!, z = v[i + 2]!; for (const c of cuts) { const q = x * c.n[0] + y * c.n[1] + z * c.n[2]; if (q > 0) k = Math.min(k, c.d / q); }
    // Harder and softer layers: every bed stands out or back by a finger.
    const h = (x * bed[0] + y * bed[1] + z * bed[2]) * k * beds + seed, b = Math.floor(h), step = ((Math.sin(b * 127.1) * 43758.5) % 1) * 0.055 - (h - b < 0.12 ? 0.03 : 0); k *= 1 + step + 0.02 * Math.sin(x * 13 + seed) * Math.sin(z * 11 + y * 7);
    p.push(x * k * s[0], y * k * s[1], z * k * s[2]);
  }
  return xf({ p, f: f.slice(), g: Array.from({ length: f.length / 3 }, (_, i) => i), crease: byGrown(24, 18, 32) }, { p: at, r: [0, turn, 0] });
}
const ROCK: Paint = { c: (f) => (f.ny > 0.62 && f.g % 5 < byGrown(2, 1, 3) ? byGrown('#6e7058', '#4f5242', '#6f7449') : f.g % 7 === 2 ? byGrown('#85827a', '#64625e', '#8d877a') : byGrown('#75726a', '#565451', '#7a7468')), v: 0.05, top: 0.1, fade: [-0.1, 0.55, 0.58], surf: 'stone' };
export function boulder(v: number, d: Detail): Prop {
  const s = 900 + v * 17, out = v === 1 ? [crag(s, [1.05, 0.95, 0.85], [-0.35, 0.3, 0], 0.4, d), crag(s + 3, [0.7, 0.55, 0.62], [0.78, 0.12, 0.35], 1.7, d, 2)] : v === 2 ? [crag(s, [1.35, 0.6, 1.0], [0, 0.12, 0], 0.9, d), crag(s + 5, [0.8, 0.45, 0.7], [-0.2, 0.55, 0.05], 0.2, d, 2)] : [crag(s, [1.2, 1.0, 0.95], [0, 0.28, 0], 0.2, d)];
  if (!d) { const r = mulberry32(s); for (let i = 0; i < 3; i++) { const a = r() * TAU, z = 0.1 + r() * 0.2, q = 1.15 + r() * 0.6; out.push(crag(s + 20 + i, [z * 1.3, z * 0.7, z], [Math.sin(a) * q, z * 0.15, Math.cos(a) * q], r() * 6, 1)); } }
  return [part(join(...out), ROCK)];
}
export function stones(v: number, d: Detail): Prop {
  const r = mulberry32(700 + v * 31), n = d ? 2 : 6, out: Poly[] = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), q = i ? 0.25 + r() * 0.6 : 0, z = i ? 0.09 + r() * 0.17 : 0.34 + r() * 0.1; out.push(crag(740 + v * 9 + i, [z * 1.25, z * 0.8, z], [Math.sin(a) * q, z * 0.18, Math.cos(a) * q], r() * 6, d || i > 2 ? 1 : 0)); } return [part(join(...out), { ...ROCK, fade: [-0.05, 0.25, 0.6] })];
}

// ── A gate that is meant to be shut ─────────────────────────────────────────────
/** The same opening and the same feet as the old one: two square towers, a wall walk between them, a pointed arch, a grating drawn up. */
export function stoneGate(_v: number, d: Detail): Prop {
  const out: Prop = [], S: Paint = { ...stone(9, '#7f7869', '#696256'), surf: 'brick', fade: [0, 3.2, 0.72] }, bare: Paint = { ...S, fade: [-9, -8, 1] }, T = byBuilt(8.2, 7.6, 8.8);
  for (const s of [-1, 1]) {
    const x = s * byBuilt(3.95, 3.95, 4.06), h = byBuilt(0, s * 0.5, 0) + T, big = byBuilt(1.94, 1.94, 2.16);
    out.push(part(join(xf(block(big, h + 0.4, big * 1.6, { y0: -0.4, bev: byBuilt(0.02, 0.02, 0.05) }), { p: [x, 0, 0] }), xf(block(big + 0.16, 1.1, big * 1.6 + 0.2, { y0: -0.4, tx: 0.94, tz: 0.95 }), { p: [x, 0, 0] })), S), part(join(xf(block(big + 0.22, 0.2, big * 1.6 + 0.22, { y0: h - 0.2, bev: 0.02 }), { p: [x, 0, 0] }), xf(block(big + 0.08, 0.12, big * 1.6 + 0.08, { y0: 4.5, bev: 0.02 }), { p: [x, 0, 0] })), { c: '#6a6458', v: 0.05, surf: 'stone' }));
    for (const z of [-1, 1]) out.push(part(xf(merlons(2.1, h, z * 1.45, d, 0.62), { p: [x, 0, 0] }), bare)); out.push(part(xf(merlons(3.0, h, 0.92 * s, d, 0.62), { r: [0, Math.PI / 2, 0], p: [x, 0, 0] }), bare));
    out.push(part(join(...[1.56, -1.56].flatMap((z) => [2.6, 6.1].map((y) => xf(block(0.13, 0.95, 0.03), { p: [x, y, z] })))), BLACK));
    if (!d && byBuilt(true, false, false)) out.push(part(xf(cloth({ w0: 0.62, w1: 0.6, len: 2.3, cols: 3, rows: 6, thick: 0.02, hem: (u) => 0.12 * Math.sin(u * 5) }), { p: [x, 5.75, 1.62] }), { c: '#5d3a36', v: 0.06, sway: (_x, y) => (5.75 - y) * 0.02, surf: 'cloth' }));
    if (byBuilt(false, false, true)) {
      // Banners towards the road and towards the town, a brass band across each; on one side a roof over the watch, on the other the pole it is called to.
      const face = big * 0.8 + 0.07; for (const z of [-1, 1]) if (!d || z > 0) out.push(part(xf(tube([[-0.62, 0, 0], [0.62, 0, 0]], [0.03, 0.03], 5), { p: [x, 6.32, z * (face + 0.03)] }), { ...GREY, c: PAL.woodDark }), part(xf(cloth({ w0: 1.06, w1: 1.0, len: z > 0 ? 3.1 : 2.6, cols: d ? 2 : 4, rows: d ? 3 : 7, thick: 0.02, hem: (u) => 0.42 * (1 - Math.abs(u)) }), { p: [x, 6.3, z * (face + 0.04)], ...(z < 0 ? { r: [0, Math.PI, 0] as V3 } : {}) }), { c: (f) => (f.y > 5.72 && f.y < 6.05 ? '#b98a35' : z > 0 ? '#9c3a32' : '#2f6478'), v: 0.05, sway: (_x, y) => Math.max(0, 6.3 - y) * 0.018, surf: 'cloth' }));
      if (s > 0) {
        const a = big / 2 + 0.34, b = big * 0.8 + 0.34, k = Math.SQRT2;
        out.push(part(join(...[-1, 1].flatMap((q) => [-1, 1].map((w) => xf(block(0.2, 1.7, 0.2, { y0: 0, bev: 0.018 }), { p: [x + q * (a - 0.5), h, w * (b - 0.5)] })))), timber), part(xf(loft([{ y: 0, rx: a * k, rz: b * k }, { y: 0.13, rx: a * k, rz: b * k }, { y: 0.75, rx: a * k * 0.72, rz: b * k * 0.72 }, { y: 3.1, rx: 0.1, rz: 0.55 }], { n: 4, phase: Math.PI / 4 }), { p: [x, h + 1.6, 0] }), { c: '#8a4636', v: 0.09, top: 0.08, surf: 'slate' }));
        out.push(...pennant([x, h + 4.5, 0], 1.9, 1.5, PAL.teal, d));
      } else out.push(...pennant([x, h, 0], 4.4, 1.9, PAL.crimson, d));
    }
  }
  // The arch: two arcs that meet in a point, each stone cut to its place, and the wall over it. It rises from half a man's height, so that nobody rides into it.
  const N = 9, R = 4.0, foot = 1.5, end = Math.acos(1 / R), at = (t: number, k: number): [number, number] => [-1 + (R + k) * Math.cos(end * t), foot + (R + k) * Math.sin(end * t)], ring: Poly[] = [], fill: Poly[] = [];
  for (const s of [-1, 1]) {
    ring.push(...[0.25, 0.75, 1.22].map((y) => xf(block(0.34, 0.46, 2.24, { bev: 0.015 }), { p: [s * 3.12, y, 0] })));
    for (let i = 0; i < N; i++) { const [mx, my] = at((i + 0.5) / N, 0.17); ring.push(xf(block(0.34, ((R * end) / N) * 0.98, 2.24, { bev: 0.015 }), { p: [s * mx, my, 0], r: [0, 0, s * end * ((i + 0.5) / N)] })); }
  }
  const half = (s: number): [number, number, number][] => [[s * 3.2, foot, 7.02], ...Array.from({ length: N + 1 }, (_, i): [number, number, number] => { const [x, y] = at(i / N, 0.1); return [s * Math.max(0, x), y, 7.02]; })];
  fill.push(standing([...half(-1), ...half(1).reverse()], 2.06));
  out.push(part(join(...ring), { c: '#77705f', v: 0.09, surf: 'stone' }), part(join(...fill), bare), part(xf(block(6.0, 0.18, 2.3, { y0: 7.0, bev: 0.02 }), {}), { c: '#6a6458', v: 0.05, surf: 'stone' }), part(join(merlons(5.9, 7.18, 0.98, d, 0.62), merlons(5.9, 7.18, -0.98, d, 0.62)), bare));
  if (byBuilt(false, false, true)) out.push(part(xf(loft([{ y: 0, rx: 0.62, rz: 0.72 }, { y: 0.1, rx: 0.6, rz: 0.7 }], { n: 5, phase: Math.PI }), { r: [Math.PI / 2, 0, 0], p: [0, 6.28, 1.03] }), { c: '#2f6478', v: 0.04, surf: 'timber' }), part(xf(loft([{ y: 0, rx: 0.71, rz: 0.81 }, { y: 0.07, rx: 0.7, rz: 0.8 }], { n: 5, phase: Math.PI }), { r: [Math.PI / 2, 0, 0], p: [0, 6.28, 1.0] }), { c: '#b98a35', v: 0.04, surf: 'metal' }));
  if (d) return out;
  out.push(...lantern(0, 4.1, -0.45, 5.4, byBuilt(1.2, 1, 1.7), d));
  out.push(part(join(...Array.from({ length: 9 }, (_, i) => { const x = -2.4 + i * 0.6; return xf(block(0.05, 0.9, 0.05, { y0: 0 }), { p: [x, 4.75 - 0.32 * x * x * 0.36, 0.62] }); })), iron));
  for (const s of [-1, 1]) { const r = mulberry32(5 + s); out.push(part(xf(boards(r, 9, 2.6, 4.3, 0.06), { r: [Math.PI / 2, Math.PI / 2, 0], p: [s * 2.86, 2.2, -2.45] }), { ...OLD, c: byBuilt('#5a4e40', '#3a322a', '#57442f') }), part(join(...[0.7, 2.2, 3.7].map((y) => xf(block(0.035, 0.09, 2.5), { p: [s * 2.81, y, -2.45] }))), iron)); }
  return out;
}
/** A drum tower with a head for four men, under a low roof of shingles; or without it. */
export function drumTower(_v: number, d: Detail): Prop {
  const n = d ? 10 : 26, S: Paint = { ...stone(9, '#7f7869', '#696256'), surf: 'brick', fade: [0, 3.2, 0.72] }, out: Prop = [part(loft([{ y: -0.4, r: 2.35 }, { y: 1.0, r: 2.16 }, { y: 8.3, r: 2.05 }], { n, straight: true }), S), part(loft([{ y: 8.25, r: 2.05 }, { y: 8.45, r: 2.2 }, { y: 8.75, r: 2.2 }], { n, straight: true }), { c: '#6a6458', v: 0.05, surf: 'stone' }), part(crownTeeth(2.02, 8.7, n, 0.6), { ...S, fade: [-9, -8, 1] }), part(join(...[0.4, 2.5, 4.6].flatMap((a) => [3.0, 6.1].map((y) => xf(block(0.13, 0.95, 0.1), { p: [Math.sin(a + y) * 2.12, y, Math.cos(a + y) * 2.12], r: [0, a + y, 0] })))), BLACK)];
  if (byBuilt(true, false, true)) out.push(part(loft([{ y: 9.7, r: 2.15 }, { y: 9.78, r: 2.12 }, { y: 11.5, r: 0.05 }], { n }), { c: '#54493d', v: 0.08, surf: 'slate' }), part(join(...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return xf(block(0.12, 1.2, 0.12, { y0: 0 }), { p: [Math.sin(a) * 1.8, 8.6, Math.cos(a) * 1.8] }); })), GREY));
  return out;
}
/** Four legs, a deck, a parapet of split logs, a roof just wide enough to keep a bow dry. */
export function lookout(_v: number, d: Detail): Prop {
  const legs: Poly[] = [], r = mulberry32(3); for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push(tube([[sx * 1.12, -0.4, sz * 1.12], [sx * 0.86, 6, sz * 0.86]], [0.125, 0.1], d ? 4 : 7), tube([[sx * 1.2, 5.9, sz * 1.2], [sx * 1.2, 8.0, sz * 1.2]], [0.06, 0.055], d ? 3 : 6));
  if (!d) for (let i = 0; i < 4; i++) for (const [k, y] of [0.6, 3.3].entries()) legs.push(xf(tube([[-0.98 + y * 0.03, y, 1.04 - y * 0.036], [0.9 - y * 0.03, y + 2.4, 0.96 - y * 0.036]], [0.05, 0.045], 5), { r: [0, (i * Math.PI) / 2 + (k ? Math.PI : 0), 0] }));
  const out: Prop = [part(join(...legs), { ...GREY, surf: 'bark' }), part(xf(boards(r, d ? 1 : 13, 2.7, 2.7, 0.06), { p: [0, 6, 0] }), OLD), part(join(...[0, 1, 2, 3].flatMap((q) => Array.from({ length: d ? 1 : 14 }, (_, i) => xf(board(d ? 2.6 : 0.17, 0.95 + (r() - 0.5) * 0.1, 0.045, [d ? 0 : -1.24 + i * 0.19, 6.5, 1.28]), { r: [0, (q * Math.PI) / 2, 0] })))), OLD)];
  out.push(...gableRoof({ len: 2.9, span: 2.6, eave: 8.0, rise: 0.95, kind: 'shingle', color: '#54493d', over: 0.35, ends: 0.2 }, d));
  if (!d) out.push(part(join(...[-0.22, 0.22].map((x) => tube([[x, 0, 1.72], [x, 6.6, 1.3]], [0.035, 0.032], 5)), ...Array.from({ length: 18 }, (_, i) => tube([[-0.24, 0.3 + i * 0.34, 1.7 - i * 0.0218], [0.24, 0.3 + i * 0.34, 1.7 - i * 0.0218]], [0.018, 0.018], 4))), GREY));
  return out;
}

// ── What the enemy puts up ──────────────────────────────────────────────────────
/** Trunks as one man can carry them, sharpened with four strokes of an axe, rammed in side by side, and a rail lashed behind. */
export function palisade(v: number, d: Detail): Prop {
  const r = mulberry32(v + 60), W = 5, n = d ? 9 : 23, out: Poly[] = []; for (let i = 0; i < n; i++) { const w = W / n, H = 2.95 + (r() - 0.5) * 0.7, k = (w / 2) * (0.96 + r() * 0.16); out.push(xf(loft([{ y: -0.4, r: k * 1.06 }, { y: H - 0.34 - r() * 0.12, r: k * 0.95, x: (r() - 0.5) * 0.03 }, { y: H, r: 0.012 }], { n: d ? 4 : 7, capBot: false, straight: true }), { p: [-W / 2 + (i + 0.5) * w, 0, (r() - 0.5) * 0.07], r: [(r() - 0.5) * 0.045, r() * 3, (r() - 0.5) * 0.04] })); }
  const prop: Prop = [part(join(...out), { ...GREY, c: (f) => (f.y > 2.72 ? byBuilt('#8d8069', '#6d6250', '#8a7350') : f.g % 5 ? byBuilt('#6a5e4e', '#4c4338', '#63503a') : byBuilt('#5b5144', '#40382f', '#54432f')), v: 0.14, fade: [0, 1.2, 0.6], surf: 'bark' })];
  if (!d) prop.push(part(join(...[0.95, 2.1].map((y) => tube([[-W / 2, y, -0.17], [0, y + 0.03, -0.2], [W / 2, y, -0.17]], [0.06, 0.066, 0.058], 6)), ...[-1.7, 1.5].map((x) => tube([[x, 2.0, -0.2], [x + 0.1, -0.1, -1.25]], [0.06, 0.066], 6))), { ...GREY, surf: 'bark' }), part(join(...[-2.0, -0.7, 0.6, 1.9].flatMap((x) => [0.95, 2.1].map((y) => xf(loft([{ y: -0.05, r: 0.085 }, { y: 0.05, r: 0.085 }], { n: 7, capTop: false, capBot: false }), { r: [0, 0, Math.PI / 2], p: [x, y, -0.19] })))), ROPE));
  return prop;
}
/** Two pairs of posts, a beam, a walk with a breastwork; the leaves are hurdles of split logs. The way through is as wide as before. */
export function palisadeGate(_v: number, d: Detail): Prop {
  const r = mulberry32(8), out: Prop = [], posts: Poly[] = [];
  for (const s of [-1, 1]) for (const z of [-0.55, 0.55]) posts.push(xf(loft([{ y: -0.5, r: 0.17 }, { y: 5.0, r: 0.145 }, { y: 5.15, r: 0.1 }], { n: d ? 5 : 9, straight: true }), { p: [s * 2.9, 0, z] }), ...(d ? [] : [tube([[s * 2.9, 2.6, z], [s * 2.1, 3.72, z]], [0.075, 0.07], 6)]));
  for (const z of [-0.55, 0.55]) posts.push(tube([[-3.35, 3.82, z], [3.35, 3.86, z]], [0.135, 0.125], d ? 5 : 8));
  out.push(part(join(...posts), { ...GREY, surf: 'bark' }), part(xf(boards(r, d ? 1 : 28, 6.4, 1.35, 0.05), { p: [0, 4.0, 0] }), OLD), part(join(...Array.from({ length: d ? 5 : 26 }, (_, i, q = d ? 5 : 26) => xf(loft([{ y: 0, r: 2.9 / q }, { y: 0.95 + r() * 0.2, r: 2.7 / q }, { y: 1.25 + r() * 0.15, r: 0.01 }], { n: 5, straight: true }), { p: [-2.95 + ((i + 0.5) * 5.9) / q, 4.0, 0.6] }))), { ...GREY, surf: 'bark' }));
  if (byBuilt(false, false, true)) out.push(...pennant([-2.9, 5.1, 0.55], 2.6, 1.5, PAL.teal, d), ...pennant([2.9, 5.1, 0.55], 2.6, 1.5, PAL.crimson, d));
  if (d) return out;
  out.push(...lantern(0, 3.2, 0, 3.98, byBuilt(1.2, 1, 1.55), d));
  for (const s of [-1, 1]) out.push(part(xf(boards(r, 9, 2.3, 3.3, 0.07), { r: [Math.PI / 2, Math.PI / 2, 0], p: [s * 2.72, 1.75, -1.75] }), OLD), part(join(...[0.7, 1.75, 2.8].map((y) => xf(block(0.05, 0.13, 2.25), { p: [s * 2.66, y, -1.75] })), xf(tube([[0, 0.7, -0.9], [0, 2.75, 0.9]], [0.05, 0.05], 5), { p: [s * 2.63, 0, -1.75] })), GREY));
  return out;
}
/** Sharpened trunks raked outward over a bank of earth, crossed where one can still climb, with what was found on those who tried. */
export function abatis(v: number, d: Detail): Prop {
  const r = mulberry32(v + 210), n = d ? 6 : 15, up: Poly[] = [], out: Poly[] = [];
  for (let i = 0; i < n; i++) { const x = -2.5 + ((i + 0.5) * 5) / n, H = 2.5 + r() * 0.9, k = 0.1 + r() * 0.035, stake = (h: number): Poly => loft([{ y: -0.5, r: k * 1.1 }, { y: h - 0.42, r: k }, { y: h, r: 0.01 }], { n: d ? 4 : 7, straight: true }); up.push(xf(stake(H), { p: [x, 0, -0.16 + (r() - 0.5) * 0.16], r: [(r() - 0.5) * 0.12, r() * 3, (r() - 0.5) * 0.2] })); if (i % 2 === 0) out.push(xf(stake(2.0 + r() * 0.5), { p: [x + 0.1, 0.05, 0.02], r: [0.72 + r() * 0.24, 0, (r() - 0.5) * 0.4] })); }
  const wood: Paint = { ...GREY, c: (f) => (f.g % 4 ? byBuilt('#5e5345', '#463d34', '#5b4936') : byBuilt('#51473b', '#3b332b', '#4c3c2c')), v: 0.14, surf: 'bark' }, prop: Prop = [part(join(...up), { ...wood, fade: [0, 1.1, 0.6] }), part(join(...out), wood), part(tube([[-2.6, 1.25, 0.03], [0, 1.31, 0.05], [2.6, 1.22, 0.03]], [0.085, 0.09, 0.08], d ? 4 : 7), wood)];
  if (d) return prop;
  prop.push(part(warp(loft([{ y: -0.2, rx: 2.62, rz: 0.75 }, { y: 0.18, rx: 2.55, rz: 0.5 }, { y: 0.36, rx: 2.4, rz: 0.16 }], { n: 18 }), (x, y, z) => [x, y * (1 + 0.3 * Math.sin(x * 3 + v)), z * (1 + 0.14 * Math.sin(x * 5))]), { c: '#4c4236', v: 0.08, surf: 'earth' }), part(join(...[-1.9, -0.5, 0.9, 2.1].map((x) => xf(loft([{ y: -0.05, r: 0.125 }, { y: 0.05, r: 0.125 }], { n: 7, capTop: false, capBot: false }), { r: [0, 0, Math.PI / 2], p: [x, 1.27, 0.03] }))), ROPE));
  if (v === 1) prop.push(part(xf(cloth({ w0: 0.62, w1: 0.4, len: 1.25, cols: 3, rows: 5, thick: 0.015, hem: (u) => 0.22 * Math.sin(u * 9) }), { p: [0.5, 1.9, 0.16], r: [0.1, 0.1, 0.12] }), { c: byBuilt('#5a3a34', '#4b332f', '#6b3530'), v: 0.08, sway: (_x, y) => Math.max(0, 1.9 - y) * 0.08, surf: 'cloth' }));
  if (v === 2) prop.push(part(xf(rock(r, 0.115, { detail: 2, cuts: 2, rough: 0.05, squash: [0.8, 1, 1.05] }), { p: [-0.8, 2.78, -0.1], r: [0.2, 0.3, 0] }), { c: PAL.boneShade, v: 0.06, surf: 'bone' }));
  return prop;
}
/** Two whole trunks a side, leaning in, a third laid over them, the hides of the last who asked to be let in. Clear width six metres. */
export function abatisGate(_v: number, d: Detail): Prop {
  const r = mulberry32(31), n = d ? 5 : 9, logs: Poly[] = [], out: Prop = [];
  for (const s of [-1, 1]) logs.push(tube([[s * 3.75, -0.5, 0.35], [s * 3.5, 2.6, 0.3], [s * 3.05, 5.7, 0.1]], [0.24, 0.21, 0.13], n), tube([[s * 3.75, -0.5, -0.4], [s * 3.62, 2.6, -0.34], [s * 3.4, 5.3, -0.14]], [0.23, 0.2, 0.13], n), tube([[s * 4.7, -0.4, 0], [s * 3.42, 3.7, 0]], [0.13, 0.1], d ? 4 : 7));
  logs.push(tube([[-4.3, 4.72, 0.02], [0, 4.86, 0.04], [4.25, 4.68, 0.02]], [0.17, 0.18, 0.15], n));
  out.push(part(join(...logs), { ...GREY, c: byBuilt('#5e5345', '#463d34', '#5b4936'), v: 0.12, surf: 'bark' })); if (d) return out;
  out.push(part(join(...[-3.3, 3.3].map((x) => xf(loft([{ y: -0.2, r: 0.27 }, { y: 0.2, r: 0.27 }], { n: 9, capTop: false, capBot: false }), { r: [0, 0, Math.PI / 2 + 0.03], p: [x, 4.74, 0.03] }))), ROPE));
  for (const [x, w, l] of [[-2.1, 0.8, 1.35], [0.2, 0.5, 0.95], [1.9, 0.9, 1.2]] as const) out.push(part(xf(cloth({ w0: w, w1: w * 0.6, len: l, cols: 4, rows: 6, thick: 0.02, hem: (u) => 0.26 * Math.cos(u * 7 + x) }), { p: [x, 4.72, 0.24], r: [0, (r() - 0.5) * 0.2, 0] }), { c: x > 1 ? byBuilt('#5a3a34', '#4b332f', '#6b3530') : '#4d4337', v: 0.07, sway: (_x, y) => Math.max(0, 4.7 - y) * 0.04, surf: 'cloth' }));
  return out;
}
/** An iron basket on three legs, and a fire that is mostly smoke and coals. */
export function basketFire(_v: number, d: Detail): Prop {
  const n = d ? 5 : 9, h = 1.0, cage: Poly[] = [...[0, 1, 2].map((i) => { const a = i * 2.094; return tube([[Math.sin(a) * 0.42, -0.1, Math.cos(a) * 0.42], [Math.sin(a) * 0.17, h, Math.cos(a) * 0.17]], [0.024, 0.02], 5); }), ...Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return tube([[0, h - 0.04, 0], [Math.sin(a) * 0.2, h + 0.04, Math.cos(a) * 0.2], [Math.sin(a) * 0.3, h + 0.46, Math.cos(a) * 0.3]], [0.016, 0.016, 0.012], 4); }), ...[0.12, 0.42].map((y) => loft([{ y: h + y, r: 0.22 + y * 0.18 }, { y: h + y + 0.03, r: 0.225 + y * 0.18 }], { n: 12, capTop: false, capBot: false }))];
  return [part(join(...cage), iron), part(xf(rock(mulberry32(3), 0.23, { detail: 1, cuts: 3, squash: [1, 0.7, 1] }), { p: [0, h + 0.2, 0] }), { c: (f) => (f.g % 3 ? '#c8481a' : '#2a1d18'), glow: (f) => (f.g % 3 ? 0.9 : 0) }), ...flames(d ? 3 : 9, 0.16, h + 0.26, 0.95)];
}
const flames = (n: number, wide: number, y: number, k0: number): Prop => { const r = mulberry32(12); return [part(join(...Array.from({ length: n }, (_, i) => { const a = i * 2.4, q = wide * Math.sqrt((i + 0.3) / n), k = k0 * (0.75 + r() * 0.5) - q; return xf(loft([{ y: 0, rx: 0.045, rz: 0.03 }, { y: 0.14 * k, rx: 0.055, rz: 0.035, x: 0.01 }, { y: 0.34 * k, rx: 0.03, rz: 0.02, x: 0.035 }, { y: 0.62 * k, r: 0.003, x: 0.01 }], { n: 6 }), { p: [Math.sin(a) * q, y, Math.cos(a) * q], r: [0, a, 0] }); })), { c: (f) => (f.y > y + 0.3 ? '#e0661e' : '#ffb04a'), glow: 1, sway: (_x, yy) => 10 + Math.max(0, yy - y) * 0.1 })]; };
/** The same canvas, larger and of hides, for whoever gives the orders. */
export const hideTent = (v: number, d: Detail): Prop => camp(v, d).map((q) => part(xf(q.poly, { s: [1.3, 1.36, 1.28] }), q.paint.surf === 'cloth' && typeof q.paint.c === 'function' ? { ...q.paint, c: (f) => (f.g ? '#221d19' : byBuilt('#74624c', '#5f5142', '#74573d')) } : q.paint));
/** A pole one man can carry, and a rag on it that used to have a sign. */
export function rag(_v: number, d: Detail): Prop {
  return [part(join(tube([[0, -0.4, 0], [0.03, 2, 0], [-0.02, 4.4, 0]], [0.05, 0.045, 0.03], d ? 4 : 7), tube([[-0.5, 4.02, 0.05], [0.5, 4.06, 0.05]], [0.022, 0.02], 5)), { ...GREY, surf: 'bark' }), part(xf(cloth({ w0: 0.86, w1: 0.7, len: 1.75, cols: 4, rows: 7, thick: 0.015, hem: (u) => 0.3 * Math.abs(Math.sin(u * 4.4 + 1)) }), { p: [0, 4.02, 0.08] }), { c: byBuilt('#5a2f2b', '#472a28', '#6d2c2a'), v: 0.07, sway: (_x, y) => Math.max(0, 4 - y) * 0.05, surf: 'cloth' })];
}
