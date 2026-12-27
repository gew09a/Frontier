import { block, join, loft, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, bronze, dice, linen, oak, oakDark, rust, type Piece, type Where } from './common.ts';

/** What ships are made of, once somebody has started to take them apart. */
const iron: Paint = { c: '#3a3b40', v: 0.07, top: 0.2, surf: 'metal' };
const rope: Paint = { c: '#8a7650', v: 0.08, top: 0.12, surf: 'cloth' };
const paint: Paint = { c: '#9c3d31', v: 0.08, top: 0.14, surf: 'timber' };
const pale: Paint = { c: '#c9b391', v: 0.06, top: 0.12, surf: 'timber' };
const pitch: Paint = { c: '#17161a', v: 0.04, top: 0.3, surf: 'metal' };
const WOOL = ['#6d6a63', '#7c4a40', '#4d5a66', '#8b8069'] as const;
const ring = (r: number, t: number, n = 14): Poly => tube(Array.from({ length: n + 1 }, (_, i): V3 => [Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r, 0]), Array.from({ length: n + 1 }, () => t), 5);

/** Up to the rock and on. Hoops, a fife rail with pins, and a coil that was put away by somebody who meant to come back. */
function mast(_v: number, at: Where): Prop {
  const h = Math.max(4, (at.tall + 2.4) / at.s);
  return [part(loft([{ y: 0, r: 0.52 }, { y: 0.3, r: 0.46 }, { y: h * 0.5, r: 0.41 }, { y: h, r: 0.34 }], { n: 12 }), oak), part(join(...[0.5, 1.9, 3.3].map((y) => loft([{ y, r: 0.485 }, { y: y + 0.13, r: 0.48 }], { n: 12, capTop: false, capBot: false }))), iron),
    part(join(...[0, 1, 2, 3].map((i) => { const a = (i / 4) * TAU + TAU / 8; return xf(block(0.12, 1.05, 0.12, { y0: 0 }), { p: [Math.sin(a) * 0.74, 0, Math.cos(a) * 0.74] }); }), ...[0, 1, 2, 3].map((i) => xf(block(1.2, 0.09, 0.16), { p: [Math.sin((i / 4) * TAU) * 0.53, 1.06, Math.cos((i / 4) * TAU) * 0.53], r: [0, (i / 4) * TAU, 0] }))), oakDark),
    part(join(...[0, 1, 2].map((i) => xf(ring(0.2 + i * 0.03, 0.028, 10), { p: [0.02 * i, 0.72, 0.62 + i * 0.03] }))), rope)];
}
/** On a truck with four small wheels, and nothing under them. */
function gun(): Prop {
  return [part(xf(loft([{ y: 0, r: 0.2 }, { y: 0.12, r: 0.29 }, { y: 0.7, r: 0.27 }, { y: 0.76, r: 0.3 }, { y: 1.9, r: 0.18 }, { y: 2, r: 0.24 }, { y: 2.12, r: 0.22 }], { n: 13 }), { r: [Math.PI / 2 - 0.05, 0, 0], p: [0, 0.78, -0.95] }), iron), part(xf(loft([{ y: 0, r: 0.105 }, { y: 0.02, r: 0.1 }], { n: 9 }), { r: [Math.PI / 2 - 0.05, 0, 0], p: [0, 0.89, 1.165] }), pitch),
    part(join(...[-0.36, 0.36].flatMap((x) => [xf(block(0.13, 0.36, 1.5, { y0: 0.24 }), { p: [x, 0, -0.1] }), xf(block(0.13, 0.22, 0.8, { y0: 0.58 }), { p: [x, 0, -0.3] })]), ...[-0.56, 0.42].map((z) => xf(block(1, 0.14, 0.16), { p: [0, 0.22, z] }))), paint),
    part(join(...[-0.56, 0.42].flatMap((z) => [-0.5, 0.5].map((x) => xf(loft([{ y: -0.06, r: 0.2 }, { y: 0.06, r: 0.2 }], { n: 11 }), { r: [0, 0, Math.PI / 2], p: [x, 0.2, z] })))), oakDark)];
}
/** Twelve bars. The deck round it is worn into a path. */
function capstan(): Prop {
  const bars = Array.from({ length: 6 }, (_, i): Poly => { const a = (i / 6) * TAU; return xf(block(0.1, 0.1, i === 2 ? 0.7 : 1.7), { p: [Math.sin(a) * (i === 2 ? 0.7 : 1.15), 1.2, Math.cos(a) * (i === 2 ? 0.7 : 1.15)], r: [0, a, 0] }); });
  return [part(join(loft([{ y: 0, r: 0.98 }, { y: 0.16, r: 0.95 }, { y: 0.2, r: 0.62 }, { y: 0.6, r: 0.46 }, { y: 0.98, r: 0.58 }, { y: 1.04, r: 0.78 }, { y: 1.36, r: 0.76 }, { y: 1.44, r: 0.5 }], { n: 16 }), ...Array.from({ length: 6 }, (_, i) => xf(block(0.12, 0.72, 0.2, { y0: 0.2 }), { p: [Math.sin((i / 6) * TAU) * 0.52, 0, Math.cos((i / 6) * TAU) * 0.52], r: [0, (i / 6) * TAU, 0] }))), oak), part(join(...bars), pale), part(join(...[0.34, 0.44, 0.54].map((y, i) => xf(ring(0.6 + i * 0.012, 0.05, 16), { r: [Math.PI / 2, 0, 0], p: [0, y, 0] }))), rope), part(loft([{ y: 1.1, r: 0.79 }, { y: 1.17, r: 0.79 }], { n: 16, capTop: false, capBot: false }), iron)];
}
/** Her side, with the planking off. Its back is at the wall. */
function ribs(v: number): Prop {
  const q = dice(v + 211), curve = (x: number, h: number): Poly => tube([[x, 0, 0.3], [x, h * 0.35, 0.02], [x, h * 0.7, -0.08], [x, h, 0.06]], [0.15, 0.14, 0.12, 0.1], 5);
  return [part(join(...[-1.9, -0.95, 0, 0.95, 1.9].map((x) => curve(x, 3.1 + q() * 0.6))), oakDark), part(join(...[0.5, 0.86, 1.22, 2.3].filter(() => q() > 0.2).map((y) => { const l = 2 + q() * 2.2; return xf(block(l, 0.3, 0.07), { p: [(q() - 0.5) * (4.2 - l), y, 0.2 - y * 0.1], r: [0, 0, (q() - 0.5) * 0.06] }); })), oak), part(join(...Array.from({ length: 7 }, () => xf(loft([{ y: 0, r: 0.03 }, { y: 0.07, r: 0.045 }], { n: 5 }), { p: [(q() - 0.5) * 4, 0.4 + q() * 1.6, 0.26], r: [Math.PI / 2, 0, 0] }))), bronze)];
}
/** Taken off her bow and stood up. Whoever carved them never made two alike, so neither are these. */
function lady(v: number): Prop {
  const q = dice(v + 51), lean = 0.16 + q() * 0.08, dress = (['#7f3a34', '#3f5a6b', '#6a6a4a', '#8a7242'] as const)[v]!, up = (p: Poly): Poly => xf(p, { r: [lean, 0, 0], p: [0, 0.5, -0.12] }), arm = (s: number, a: number): Poly => tube([[s * 0.26, 1.42, 0.04], [s * (0.42 + a * 0.1), 1.12, 0.2], [s * (0.1 + a * 0.36), 1.02 + a * 0.32, 0.4]], [0.085, 0.07, 0.05], 6);
  return [part(join(block(0.9, 0.3, 0.9, { y0: 0 }), xf(block(0.34, 0.5, 0.4, { y0: 0.2 }), { p: [0, 0, -0.16] })), oakDark),
    part(up(join(warp(loft([{ y: 0, r: 0.18 }, { y: 0.4, r: 0.36 }, { y: 0.85, r: 0.24 }, { y: 1.2, r: 0.28 }, { y: 1.46, r: 0.2 }], { n: 11 }), (x, y, z) => [x * 1.1, y, z * 0.85 + Math.sin(y * 3) * 0.05]), ...[0, 1, 2, 3].map((i) => tube([[-0.3 + i * 0.2, 0.05, 0.12], [-0.26 + i * 0.17, 0.5, 0.3], [-0.16 + i * 0.1, 0.95, 0.19]], [0.05, 0.05, 0.03], 4)))), { c: dress, v: 0.1, top: 0.16, surf: 'timber' }),
    part(up(join(xf(loft([{ y: 0, r: 0.08 }, { y: 0.1, r: 0.075 }, { y: 0.17, r: 0.14 }, { y: 0.32, r: 0.155 }, { y: 0.44, r: 0.08 }], { n: 9 }), { p: [0, 1.42, 0.03] }), arm(1, v % 2), arm(-1, v < 2 ? 1 : 0))), pale),
    part(up(join(xf(loft([{ y: 0, r: 0.17 }, { y: 0.16, r: 0.19 }, { y: 0.3, r: 0.1 }], { n: 9 }), { p: [0, 1.6, -0.05] }), tube([[0, 1.75, -0.12], [0.06 * (v % 3 - 1), 1.35, -0.26], [0.1, 0.95, -0.24]], [0.14, 0.11, 0.03], 6))), { c: (['#5a3a26', '#8a6a34', '#2f2620', '#73402a'] as const)[v]!, v: 0.08, top: 0.18, surf: 'timber' })];
}
const anchor = (): Prop => [part(join(xf(tube([[0, 0.1, 0], [0, 2.7, 0]], [0.13, 0.09], 7), {}), tube([[-1.05, 0.72, 0], [-0.62, 0.22, 0], [0, 0.06, 0], [0.62, 0.22, 0], [1.05, 0.72, 0]], [0.05, 0.11, 0.15, 0.11, 0.05], 6), ...[-1, 1].map((s) => xf(block(0.36, 0.05, 0.42), { p: [s * 0.92, 0.66, 0], r: [0, 0, s * 0.85] })), xf(ring(0.24, 0.045, 12), { p: [0, 2.95, 0] })), rust), part(xf(block(2.1, 0.17, 0.17), { p: [0, 2.42, 0], r: [0, 0.5, 0] }), oakDark)];
/** Its back is at z = 0. */
const wheel = (): Prop => [part(join(xf(ring(0.62, 0.055, 18), { p: [0, 0, 0.12] }), ...Array.from({ length: 8 }, (_, i): Poly => { const a = (i / 8) * TAU; return tube([[0, 0, 0.12], [Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0.12], [Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.12]], [0.035, 0.03, 0.04], 5); })), oak), part(xf(loft([{ y: 0, r: 0.15 }, { y: 0.2, r: 0.1 }], { n: 9 }), { r: [Math.PI / 2, 0, 0] }), bronze)];
/** Folded, for whoever comes in wet. The top ones are grey with dust. */
function blankets(v: number): Prop {
  const q = dice(v + 33), piles = [0, 1].map((k) => Array.from({ length: 4 + Math.floor(q() * 4) }, (_, i): { p: Poly; c: number } => ({ p: xf(block(0.82 - q() * 0.08, 0.1, 0.56 - q() * 0.06, { bev: 0.03 }), { p: [k * 0.98 - 0.5 + (q() - 0.5) * 0.05, 0.07 + i * 0.105, (q() - 0.5) * 0.06], r: [0, (q() - 0.5) * 0.16, 0] }), c: Math.floor(q() * WOOL.length) }))).flat();
  return WOOL.flatMap((c, i): Prop => { const mine = piles.filter((x) => x.c === i); return mine.length ? [part(join(...mine.map((x) => x.p)), { c, v: 0.07, top: 0.16, surf: 'cloth' })] : []; });
}
/** Rope ladder up into the dark. Its back is at the wall. */
function shrouds(_v: number, at: Where): Prop {
  const h = Math.max(3, (at.tall + 0.6) / at.s), x = (i: number, t: number): number => (-1.35 + i * 0.9) * (1 - t * 0.7);
  return [part(join(...[0, 1, 2, 3].map((i) => tube([[x(i, 0), 0.5, 0.34], [x(i, 1), h, 0.05]], [0.032, 0.026], 4)), ...Array.from({ length: Math.floor((h - 1) / 0.5) }, (_, k): Poly => { const t = (0.6 + k * 0.5) / h; return tube([[x(0, t), 0.5 + (h - 0.5) * t, 0.34 - 0.29 * t], [x(3, t), 0.5 + (h - 0.5) * t, 0.34 - 0.29 * t]], [0.017, 0.017], 3); })), rope), part(join(xf(block(3.1, 0.14, 0.34), { p: [0, 0.42, 0.26] }), ...[0, 1, 2, 3].map((i) => xf(loft([{ y: 0, r: 0.1 }, { y: 0.12, r: 0.1 }], { n: 7 }), { p: [x(i, 0), 0.5, 0.34] }))), oakDark)];
}
const plate = (): Prop => [part(join(xf(block(1.2, 0.025, 0.9), { p: [0, 0.02, 0], r: [0, 0.2, 0] }), xf(block(0.9, 0.025, 0.7), { p: [0.5, 0.05, 0.4], r: [0.03, 0.7, 0] })), bronze)];
const grating = (): Prop => [part(join(...[-1.05, 1.05].flatMap((s) => [xf(block(2.3, 0.07, 0.17), { p: [0, 0.035, s] }), xf(block(0.17, 0.07, 2.3), { p: [s, 0.035, 0] })])), oakDark), part(join(...[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].flatMap((k) => [xf(block(2, 0.045, 0.08), { p: [0, 0.03, k] }), xf(block(0.08, 0.05, 2), { p: [k, 0.025, 0] })])), oak)];
/** For soup, and later for tar. */
const pot = (v: number): Prop => [part(loft([{ y: 0.22, r: 0.42 }, { y: 0.45, r: 0.7 }, { y: 0.85, r: 0.74 }, { y: 1.12, r: 0.62 }, { y: 1.18, r: 0.68 }], { n: 14, capTop: false }), iron), part(loft([{ y: 1, r: 0.6 }, { y: 1.01, r: 0.6 }], { n: 14 }), v === 0 ? { c: '#6b5230', v: 0.05, top: 0.1, surf: 'none' } : pitch), part(join(...[0, 1, 2].map((i) => { const a = (i / 3) * TAU; return tube([[Math.sin(a) * 0.4, 0.4, Math.cos(a) * 0.4], [Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6]], [0.06, 0.05], 5); })), iron), part(xf(tube([[0, 0.7, 0], [0.32, 1.75, 0.12]], [0.03, 0.035], 5), {}), v === 0 ? linen : oak)];

export const WRECK_PIECES: Readonly<Record<string, Piece>> = {
  wreck_mast: { bake: true, build: mast }, wreck_gun: { build: gun }, wreck_capstan: { bake: true, build: capstan }, wreck_ribs: { variants: 3, bake: true, build: ribs }, wreck_lady: { variants: 4, build: lady }, wreck_anchor: { build: anchor }, wreck_wheel: { build: wheel },
  wreck_blankets: { variants: 3, hide: 44, build: blankets }, wreck_shrouds: { bake: true, build: shrouds }, wreck_plate: { hide: 40, build: plate }, wreck_grating: { hide: 44, build: grating }, wreck_pot: { variants: 2, build: pot },
};
