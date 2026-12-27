import { block, join, loft, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, dice, oak, oakDark, rust, type Piece, type Where } from './common.ts';

/** What stands in a mill, and nowhere else: posts, sacks, bins, scales, a hoist, a wheel, and two stones. */
const sacking: Paint = { c: '#94835f', v: 0.12, top: 0.14, surf: 'cloth' };
const flour: Paint = { c: '#cfc6b0', v: 0.05, top: 0.1, surf: 'none' };
const hemp: Paint = { c: '#8d7a55', v: 0.08, top: 0.12, surf: 'cloth' };
const wetOak: Paint = { c: '#3b3a31', v: 0.1, top: 0.2, surf: 'timber' };
const millstoneGrit: Paint = { c: '#8b8778', v: 0.08, top: 0.16, surf: 'stone' };
const Q = Math.PI / 2;

/** A squared trunk with braces to the beams. 1: one that has stood in water. */
function post(v: number, at: Where): Prop {
  const h = Math.max(2.4, Math.min(at.tall, 12)), brace = (a: number): Poly => xf(xf(block(0.2, 1.7, 0.22, { bev: 0.03 }), { r: [0, 0, 0.75], p: [0.62, h - 0.72, 0] }), { r: [0, a, 0] });
  return [
    part(block(0.62, h, 0.62, { y0: 0, bev: 0.06 }), { ...(v ? wetOak : oak), fade: [0, 1.6, 0.6] }),
    part(join(xf(block(0.92, 0.3, 0.92, { y0: 0, bev: 0.05 }), {}), brace(0), brace(Q), brace(2 * Q), brace(3 * Q)), v ? wetOak : oakDark),
    part(join(...[0.9, 0.62].map((t) => xf(block(0.68, 0.08, 0.68), { p: [0, h * t * 0.6, 0] }))), rust),
  ];
}
/** One sack, lying or leaning, tied at the neck. */
const sack = (q: () => number, p: V3, lean: number, turn: number): Poly => { const k = 0.9 + q() * 0.2; return xf(warp(loft([{ y: 0, rx: 0.3, rz: 0.24 }, { y: 0.12, rx: 0.4, rz: 0.32 }, { y: 0.55, rx: 0.38, rz: 0.3 }, { y: 0.86, rx: 0.24, rz: 0.2 }, { y: 0.95, r: 0.08 }, { y: 1.06, r: 0.15 }], { n: 9 }), (x, y, z) => [x + 0.05 * Math.sin(y * 7 + turn), y, z + 0.04 * Math.cos(y * 6)]), { s: k, r: [lean, turn, 0], p }); };
function sackHeap(v: number): Prop {
  const q = dice(v + 610), low = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + q() * 0.7, d = 0.55 + q() * 0.25; return sack(q, [Math.sin(a) * d, 0, Math.cos(a) * d], 0.1 + q() * 0.2, a); });
  return [part(join(...low, sack(q, [-0.45, 0.62, 0.1], Q * 0.92, q() * 6), sack(q, [0.4, 0.66, -0.2], Q * 0.9, q() * 6)), sacking), part(xf(loft([{ y: 0, r: 1.5 }, { y: 0.03, r: 0.9 }], { n: 9 }), {}), flour)];
}
/** Flour that has run out of something. */
const drift = (v: number): Prop => [part(warp(loft([{ y: 0, r: 1.7 }, { y: 0.05, r: 1.25 }, { y: 0.16, r: 0.55 }, { y: 0.2, r: 0.08 }], { n: 13 }), (x, y, z) => [x * (1 + 0.22 * Math.sin(z * 2.3 + v)), y, z * (0.8 + 0.2 * Math.cos(x * 1.9 + v))]), flour)];
const bin = (): Prop => [
  part(join(...[0, 1, 2, 3].map((i) => xf(block(3.3, 0.36, 0.08), { p: [0, 0.32 + i * 0.38, 0.74] })), ...[-1.62, 1.62].map((x) => xf(block(0.1, 1.55, 1.5, { y0: 0.12 }), { p: [x, 0, 0] })), xf(block(3.3, 1.55, 0.08, { y0: 0.12 }), { p: [0, 0, -0.74] })), oak),
  part(join(...[-1.6, -0.02, 1.6].map((x) => xf(block(0.14, 1.7, 0.12, { y0: 0 }), { p: [x, 0, 0.82] })), xf(block(3.44, 0.09, 1.0, { bev: 0.02 }), { p: [0, 1.86, -0.32], r: [0.42, 0, 0] })), oakDark),
  part(warp(block(3.1, 0.12, 1.36, { y0: 1.42, n: 4 }), (x, y, z) => [x, y + 0.12 * Math.cos(x * 1.1), z]), flour),
];
/** A long six-sided sieve of cloth in a frame. */
const bolter = (): Prop => [
  part(join(...[-1, 1].flatMap((s) => [...[-1, 1].map((z) => xf(block(0.14, 2.0, 0.14, { y0: 0 }), { p: [s * 2.3, 0, z * 0.78] })), xf(block(0.12, 0.14, 1.8), { p: [s * 2.3, 1.94, 0] }), xf(block(0.12, 0.14, 1.8), { p: [s * 2.3, 0.6, 0] })]), ...[-1, 1].map((z) => xf(block(4.7, 0.12, 0.12), { p: [0, 0.6, z * 0.8] }))), oakDark),
  part(xf(loft([{ y: -2.1, r: 0.66 }, { y: 0, r: 0.6 }, { y: 2.1, r: 0.66 }], { n: 6 }), { r: [0, 0, Q], p: [0, 1.26, 0] }), { c: '#b3a88c', v: 0.05, top: 0.08, surf: 'cloth' }),
  part(join(xf(loft([{ y: -2.6, r: 0.07 }, { y: 2.6, r: 0.07 }], { n: 8 }), { r: [0, 0, Q], p: [0, 1.26, 0] }), xf(block(0.06, 0.6, 0.08), { p: [2.6, 1.0, 0] })), rust), part(xf(block(4.2, 0.1, 1.2, { y0: 0 }), {}), flour),
];
/** Upside-down steeple of boards. What goes in at the top comes out over the stones. */
const hopper = (): Prop => [
  part(warp(block(1, 1.7, 1, { y0: 0, n: 1 }), (x, y, z) => { const k = 0.7 + (y / 1.7) * 2.1; return [x * k, y + 1.7, z * k * 0.85]; }), oak),
  part(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(block(0.17, 3.0, 0.17, { y0: 0 }), { p: [x * 1.3, 0, z * 1.05] }))), ...[-1, 1].map((z) => xf(block(2.9, 0.16, 0.16), { p: [0, 2.9, z * 1.1] })), xf(block(0.5, 0.1, 1.5), { p: [0, 1.5, 0.5], r: [0.4, 0, 0] })), oakDark), part(xf(block(2.2, 0.06, 1.8), { p: [0, 3.3, 0] }), flour),
];
/** A pan as big as a cart: boards in an iron rim, its chains let down on it. */
function pan(v: number): Prop {
  const rim: readonly (readonly [number, number])[] = [[-3.4, -2.6], [3.0, -3.1], [3.6, 2.5], [-3.0, 3.0]];
  return [
    part(join(...rim.map(([ax, az], i) => { const [bx, bz] = rim[(i + 1) % 4]!; return tube([[ax, 0.1, az], [(ax + bx) / 2, 0.12, (az + bz) / 2], [bx, 0.1, bz]], [0.09, 0.09, 0.09], 6); })), rust),
    part(join(...rim.map(([x, z], i) => tube([[x, 0.12, z], [x * 0.72, 0.1, z * 0.6 + (v ? 0.4 : -0.3)], [x * 0.5 + (i % 2) * 0.6, 0.08, z * 0.3]], [0.05, 0.05, 0.05], 5))), rust),
  ];
}
/** The beam both pans once hung from, against the wall over their heads. */
const beamOfScale = (): Prop => [part(join(xf(block(11, 0.42, 0.34, { bev: 0.05 }), { p: [0, 4.3, -0.5], r: [0, 0, 0.06] }), xf(block(0.5, 4.4, 0.46, { y0: 0, bev: 0.05 }), { p: [0, 0, -0.7] })), oakDark), part(join(xf(loft([{ y: 0, r: 0.42 }, { y: 0.5, r: 0.36 }, { y: 0.7, r: 0.1 }], { n: 7 }), { p: [0, 4.4, -0.3] }), ...[-5.2, 5.2].map((x) => tube([[x, 4.2 + x * 0.06, -0.5], [x, 3.2, -0.4], [x * 0.98, 2.4, -0.4]], [0.05, 0.05, 0.05], 5))), rust)];
/** Drum and rope over the shaft, and the trap one floor up that never quite shuts. */
function hoist(_v: number, at: Where): Prop {
  const h = Math.min(at.tall, 12.4);
  return [
    part(join(xf(loft([{ y: -2.2, r: 0.5 }, { y: 2.2, r: 0.5 }], { n: 12 }), { r: [0, 0, Q], p: [0, h - 1.2, 0] }), ...[-2.5, 2.5].map((x) => xf(block(0.3, 1.9, 0.4), { p: [x, h - 0.9, 0] })), xf(block(5.8, 0.34, 0.4), { p: [0, h - 0.1, 0] })), oakDark),
    part(join(tube([[-1.4, h - 1.6, 0.5], [-1.5, h * 0.5, 0.52], [-1.4, 0.6, 0.5]], [0.05, 0.05, 0.05], 5), tube([[1.4, h - 1.6, -0.5], [1.5, h * 0.72, -0.5], [1.4, h * 0.45, -0.5]], [0.05, 0.05, 0.05], 5)), hemp),
    part(xf(tube([[0, 0.5, 0], [0.16, 0.2, 0], [0, 0.04, 0], [-0.16, 0.16, 0]], [0.05, 0.05, 0.05, 0.02], 6), { p: [1.4, h * 0.45 - 0.5, -0.5] }), rust), part(sack(dice(5), [-1.4, 0, 0.5], 0.05, 1), sacking),
  ];
}
/** The wheel as one sees it from the pit: the lower half of it, and it is enough. */
function waterWheel(): Prop {
  const R = 6.4, spokes = Array.from({ length: 12 }, (_, i): Poly => xf(block(0.26, R, 0.24, { y0: 0 }), { r: [0, 0, (i / 12) * TAU], p: [0, 4.6, 0] })), ring = (r: number, z: number): Poly => tube(Array.from({ length: 25 }, (_, i): V3 => { const a = (i / 24) * TAU; return [Math.sin(a) * r, 4.6 + Math.cos(a) * r, z]; }), Array.from({ length: 25 }, () => 0.17), 5);
  return [part(join(...spokes, ring(R, -0.4), ring(R, 0.4), ring(R * 0.55, 0)), wetOak), part(join(...Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU; return xf(block(1.3, 0.09, 1.3), { r: [0, 0, -a + Q], p: [Math.sin(a) * (R + 0.4), 4.6 + Math.cos(a) * (R + 0.4), 0] }); })), oakDark), part(xf(loft([{ y: -0.9, r: 0.6 }, { y: 0.9, r: 0.6 }], { n: 10 }), { r: [Q, 0, 0], p: [0, 4.6, 0] }), rust)];
}
/** The bed stone, let into the floor, with its furrows. He walks on it, so may anybody. */
const millstone = (): Prop => [
  part(loft([{ y: 0.0, r: 6.1 }, { y: 0.035, r: 6.0 }], { n: 40 }), millstoneGrit),
  part(join(...Array.from({ length: 16 }, (_, i): Poly => xf(xf(block(0.16, 0.012, 4.6), { p: [0.9, 0.042, 3.2] }), { r: [0, (i / 16) * TAU, 0] }))), { c: '#5a574c', v: 0.04, top: 0, surf: 'stone' }),
];
/** Over it the runner stone hangs on its spindle, high enough to walk under. For now. */
function spindle(_v: number, at: Where): Prop {
  const h = Math.min(at.tall, 7);
  return [part(join(loft([{ y: h - 1.5, r: 5.3 }, { y: h - 1.42, r: 5.5 }, { y: h - 0.62, r: 5.5 }, { y: h - 0.55, r: 5.2 }], { n: 36 })), millstoneGrit), part(join(...[0, 1, 2, 3].map((i) => { const a = i * Q + 0.4; return tube([[Math.sin(a) * 4.6, h - 0.6, Math.cos(a) * 4.6], [Math.sin(a) * 2, h + 0.3, Math.cos(a) * 2], [0, h + 0.9, 0]], [0.08, 0.08, 0.08], 5); }), loft([{ y: h - 0.8, r: 0.24 }, { y: h + 1.4, r: 0.24 }], { n: 8 })), rust)];
}
const rope = (v: number): Prop => [part(join(...Array.from({ length: 4 }, (_, k) => tube(Array.from({ length: 13 }, (_q, i): V3 => { const a = (i / 12) * TAU, r = 0.42 - k * 0.035; return [Math.sin(a) * r, 0.05 + k * 0.085, Math.cos(a) * r * (0.94 + v * 0.05)]; }), Array.from({ length: 13 }, () => 0.045), 5))), hemp)];

export const MILL_PIECES: Readonly<Record<string, Piece>> = {
  mill_post: { variants: 2, bake: true, build: post }, sack_heap: { variants: 3, build: sackHeap }, flour_drift: { variants: 3, hide: 45, build: drift }, flour_bin: { bake: true, build: bin }, bolter: { bake: true, build: bolter }, hopper: { bake: true, build: hopper },
  scale_pan: { variants: 2, bake: true, build: pan }, scale_beam: { bake: true, build: beamOfScale }, hoist: { bake: true, build: hoist }, water_wheel: { bake: true, build: waterWheel }, millstone: { bake: true, build: millstone }, stone_spindle: { bake: true, build: spindle }, rope: { variants: 2, hide: 34, build: rope },
};
