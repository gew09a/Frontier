import { block, join, loft, tube, warp, xf, type Paint, type Poly } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, dice, oak, oakDark, type Piece, type Where } from './common.ts';

/** What an infirmary of spiders has in it, and nobody else: trees done up to the crown, beds with hospital corners, and those who hang. */
const silk: Paint = { c: '#c9c4b4', v: 0.05, top: 0.12, surf: 'cloth' };
const silkOld: Paint = { c: '#a8a393', v: 0.07, top: 0.1, surf: 'cloth' };
const thread: Paint = { c: '#d8d4c6', v: 0.04, top: 0.1, surf: 'none' };
const bark: Paint = { c: '#4b3f36', v: 0.12, top: 0.1, surf: 'timber' };
const sap: Paint = { c: '#7c2a2a', v: 0.08, top: 0.1, surf: 'none' };
const steel: Paint = { c: '#9aa3a3', v: 0.05, top: 0.24, surf: 'metal' };

/** A bleeding tree that has grown in through the wall, wrapped from the root up as one wraps a leg. */
function tree(v: number, at: Where): Prop {
  const q = dice(v + 810), h = Math.max(3, Math.min(at.tall, 8.5)), sway = 0.3 + q() * 0.3, bend = (p: Poly): Poly => warp(p, (x, y, z) => [x + Math.sin(y * 0.5 + v) * sway, y, z + Math.cos(y * 0.42 + v * 2) * sway - sway]);
  const limb = (i: number): Poly => { const a = (i / 5) * TAU + q(), l = 1.5 + q() * 1.1, y = h * (0.72 + q() * 0.18); return tube([[0, y, 0], [Math.sin(a) * l * 0.55, y + 0.5, Math.cos(a) * l * 0.55], [Math.sin(a) * l, y + 0.7 + q() * 0.5, Math.cos(a) * l]], [0.2, 0.13, 0.05], 6); };
  return [
    part(bend(loft([{ y: 0, r: 0.74 }, { y: 0.5, r: 0.54 }, { y: h * 0.5, r: 0.44 }, { y: h, r: 0.34 }], { n: 9 })), { ...bark, fade: [0, 1.4, 0.65] }),
    part(bend(join(...Array.from({ length: 7 }, (_, i): Poly => xf(loft([{ y: 0, r: 0.6 - i * 0.024 }, { y: h * 0.09, r: 0.585 - i * 0.024 }], { n: 9 }), { p: [0, 0.35 + i * h * 0.108, 0], r: [0.12, i * 0.7, 0.1] })))), silk),
    part(bend(join(...[0, 1, 2, 3, 4].map(limb))), silkOld), part(bend(xf(block(0.09, 0.9, 0.05), { p: [0.1, h * 0.8, 0.42] })), sap),
  ];
}
/** Made so tight that nobody gets out of it by accident. */
const bed = (): Prop => [
  part(join(...[-0.5, 0.5].flatMap((x) => [-1, 1].map((z) => xf(block(0.09, z < 0 ? 1.15 : 0.75, 0.09, { y0: 0 }), { p: [x, 0, z] }))), xf(block(1.1, 0.5, 0.06, { y0: 0.55 }), { p: [0, 0, -1] }), xf(block(1.1, 0.12, 2, { y0: 0.26 }), {})), oak),
  part(warp(block(1.12, 0.24, 1.96, { y0: 0.38, bev: 0.06 }), (x, y, z) => [x, y + (y > 0.55 ? 0.05 * Math.cos(x * 2.4) : 0), z]), silk),
  part(join(xf(block(0.72, 0.16, 0.36, { bev: 0.06 }), { p: [0, 0.71, -0.72] }), xf(block(1.16, 0.05, 0.3), { p: [0, 0.65, -0.36] })), thread),
];
/** A mangle: two rollers and a wheel. What comes out is flat. */
const press = (): Prop => [
  part(join(...[-1.4, 1.4].map((x) => xf(block(0.22, 2.5, 0.8, { y0: 0, bev: 0.04 }), { p: [x, 0, 0] })), xf(block(3.2, 0.2, 0.9), { p: [0, 2.5, 0] }), xf(block(3, 0.1, 0.9), { p: [0, 0.8, 0.1] })), oakDark),
  part(join(...[1.35, 1.95].map((y) => xf(loft([{ y: -1.3, r: 0.27 }, { y: 1.3, r: 0.27 }], { n: 11 }), { r: [0, 0, Math.PI / 2], p: [0, y, 0] }))), oak),
  part(join(xf(block(2.3, 0.03, 0.5), { p: [0, 1.65, 0.3] }), warp(xf(block(2.3, 1.1, 0.04, { n: 4 }), { p: [0, 1.15, 0.56] }), (x, y, z) => [x, y, z + 0.05 * Math.sin(x * 4)])), silk),
];
/** The table. There are straps, folded away, for the ones who are nervous. */
const table = (): Prop => [
  part(join(xf(block(1.4, 0.16, 2.9, { bev: 0.04 }), { p: [0, 0.92, 0] }), ...[-0.5, 0.5].flatMap((x) => [-1.15, 1.15].map((z) => xf(block(0.14, 0.9, 0.14, { y0: 0 }), { p: [x, 0, z] })))), oakDark), part(xf(block(1.5, 0.05, 2.6), { p: [0, 1.03, 0] }), silk),
  part(join(...[-0.7, 0, 0.7].map((z) => xf(block(1.54, 0.03, 0.1), { p: [0, 1.07, z] })), ...[0, 1, 2, 3].map((i) => xf(block(0.05, 0.02, 0.42 - i * 0.06), { p: [-0.45 + i * 0.13, 1.08, 1.02] }))), steel),
];
const spool = (v: number): Prop => { const q = dice(v + 5); return [part(join(...[0, 1.36].map((y) => loft([{ y, r: 0.78 }, { y: y + 0.12, r: 0.78 }], { n: 13 }))), oak), part(loft([{ y: 0.12, r: 0.6 }, { y: 0.5, r: 0.66 + q() * 0.06 }, { y: 1, r: 0.64 }, { y: 1.36, r: 0.58 }], { n: 13 }), silk), part(tube([[0.6, 0.3, 0.2], [0.9, 0.05, 0.5], [1.4, 0.03, 0.4 + q() * 0.6]], [0.03, 0.03, 0.02], 5), thread)]; };
/** One of them, hung up by length of stay. The hem runs down the front. Something in it breathes, slowly, but that one has to imagine. */
function patient(v: number): Prop {
  const q = dice(v + 77), k = 0.86 + q() * 0.3, lean = (q() - 0.5) * 0.16, body = loft([{ y: -1.1, r: 0.12 }, { y: -0.95, rx: 0.3, rz: 0.24 }, { y: -0.3, rx: 0.36, rz: 0.28 }, { y: 0.35, rx: 0.44, rz: 0.32 }, { y: 0.72, rx: 0.24, rz: 0.22 }, { y: 0.98, rx: 0.25, rz: 0.24 }, { y: 1.22, r: 0.07 }], { n: 10 });
  return [part(xf(body, { s: k, r: [lean, q() * 6, lean] }), silk), part(join(...[-0.62, -0.2, 0.24, 0.62].map((y) => xf(loft([{ y: 0, rx: 0.42, rz: 0.33 }, { y: 0.07, rx: 0.42, rz: 0.33 }], { n: 10 }), { s: k, p: [0, y * k, 0], r: [0.16, 0, 0.12] }))), silkOld), part(tube([[0, 1.15 * k, 0], [0.03, 2, 0], [0, 3.4, 0]], [0.035, 0.03, 0.03], 5), thread)];
}
/** Sheet behind sheet, and a fold ironed into each. */
const sheet = (v: number): Prop => [part(join(...[0, 1].map((k) => warp(xf(block(2.6 - k * 0.5, 3.2, 0.03, { y0: 0.1, n: 7 }), { p: [k * 0.5 - 0.2, 0, -k * 0.24] }), (x, y, z) => [x, y, z + 0.09 * Math.sin(x * 3.1 + v + k * 2) * (1.2 - y * 0.25)]))), silk), part(xf(block(3, 0.07, 0.07), { p: [0, 3.34, -0.1] }), oak)];
/** Overhead: a few long threads, sagging, with drops running down them. No webs. This is a clean house. */
function threads(v: number): Prop { const q = dice(v + 31); return [part(join(...Array.from({ length: 6 }, (): Poly => { const a = q() * TAU, l = 3 + q() * 3, x = Math.sin(a) * l, z = Math.cos(a) * l, d = 0.5 + q() * 0.7, o = (q() - 0.5) * 1.6; return tube([[x + o, 0, z], [o * 0.4, -d, 0], [-x, 0.1, -z + o]], [0.022, 0.028, 0.022], 4); })), thread)]; }
const folded = (v: number): Prop => { const q = dice(v + 13); return [part(join(...Array.from({ length: 5 + (v % 3) }, (_, i): Poly => xf(block(0.62, 0.1, 0.46, { bev: 0.03 }), { p: [(q() - 0.5) * 0.03, 0.06 + i * 0.11, (q() - 0.5) * 0.03] }))), silk)]; };
/** A long line of stitches on the floor, very even. */
const hem = (): Prop => [part(join(...Array.from({ length: 16 }, (_, i): Poly => xf(block(0.5, 0.015, 0.06), { p: [0, 0.02, -2.4 + i * 0.32], r: [0, 0.3, 0] }))), thread)];

export const SILK_PIECES: Readonly<Record<string, Piece>> = {
  silk_tree: { variants: 4, bake: true, build: tree }, silk_bed: { bake: true, build: bed }, silk_press: { bake: true, build: press }, silk_table: { bake: true, build: table }, silk_spool: { variants: 3, build: spool },
  silk_patient: { variants: 4, bake: true, build: patient }, silk_sheet: { variants: 2, bake: true, build: sheet }, silk_threads: { variants: 4, hide: 46, build: threads }, silk_folded: { variants: 3, hide: 40, build: folded }, silk_hem: { hide: 40, build: hem },
};
