import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { extrude } from '../../kit/carpentry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, dice, linen, oak, rust, type Piece } from './common.ts';

/**
 * Inside the oldest tree of the wood. What the Company has carried in is new, sawn and honey-coloured, with iron on it. What
 * was there before is brown or amber, has no straight line in it, and gives its own light.
 */
const sawn: Paint = { c: (f) => (f.g % 4 === 0 ? '#a07a48' : '#8d6a3d'), v: 0.09, top: 0.12, surf: 'timber' };
const heart: Paint = { c: (f) => (f.g % 5 === 0 ? '#5f4329' : f.g % 3 ? '#4a3421' : '#543b25'), v: 0.1, top: 0.12, surf: 'bark' };
const brass: Paint = { c: '#8f6d33', v: 0.07, top: 0.24, surf: 'metal' };
/** Resin that has stood for longer than there have been people. The light is in it. */
const amber = (glow = 0.5): Paint => ({ c: (f) => { const n = Math.sin(f.x * 4.1 + f.y * 2.3) + Math.sin(f.z * 3.7 - f.y * 3.1); return f.ny > 0.75 ? '#f3b552' : n > 0.9 ? '#e8a03a' : n > 0 ? '#c67a1f' : n > -0.9 ? '#a55c14' : '#7f420c'; }, v: 0.16, top: 0.08, glow, surf: 'none' });
const within: Paint = { c: '#4a2408', v: 0.05, top: 0, glow: 0.1, surf: 'none' };
const SHEET: Paint = { c: '#c9bd9b', v: 0.07, top: 0.05, surf: 'none' };

/** Between two chambers of the trunk: grown, not built. It goes up into the roof, and a little askew. */
function rib(v: number, at: { tall: number }): Prop {
  const q = dice(v + 400), H = Math.max(4, at.tall + 1.4), turn = q() * TAU, rings = Array.from({ length: 8 }, (_, i) => { const t = i / 7; return { y: H * t - 0.1, r: 0.46 + 0.34 * (1 - t) ** 3 + 0.5 * Math.max(0, t - 0.62) ** 1.4 }; });
  const trunk = warp(loft(rings, { n: 11 }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.15 * Math.sin(a * 3 + turn + y * 0.24) + 0.07 * Math.sin(a * 7 - y * 0.4); return [x * k + 0.12 * Math.sin(y * 0.5 + turn), y, z * k + 0.1 * Math.cos(y * 0.42 + turn)]; });
  const feet = Array.from({ length: 4 }, (_, i) => { const a = turn + (i / 4) * TAU + q() * 0.5, l = 0.95 + q() * 0.5; return tube([[Math.sin(a) * 0.3, 1.1 + q() * 0.6, Math.cos(a) * 0.3], [Math.sin(a) * 0.66, 0.3, Math.cos(a) * 0.66], [Math.sin(a + 0.2) * l, -0.06, Math.cos(a + 0.2) * l]], [0.24, 0.2, 0.07], 6); });
  return [part(join(trunk, ...feet), { ...heart, fade: [0, 2.2, 0.7] })];
}

/** What is shut up in it: a branch, a deer, a tapper with his mallet. Flat, as one sees things in a window. */
const LEAVES = [[-0.05, -0.5], [0.05, -0.5], [0.05, -0.1], [0.3, 0.05], [0.06, 0.08], [0.05, 0.3], [0.26, 0.5], [0.02, 0.44], [-0.02, 0.66], [-0.07, 0.4], [-0.32, 0.42], [-0.06, 0.24], [-0.05, 0], [-0.3, -0.1], [-0.05, -0.14]] as const;
const DEER: readonly (readonly (readonly [number, number])[])[] = [
  [[-0.42, 0.02], [-0.3, 0.12], [0.2, 0.1], [0.34, 0.3], [0.4, 0.46], [0.56, 0.42], [0.58, 0.36], [0.46, 0.3], [0.4, -0.02], [0.3, -0.14], [-0.34, -0.14]],
  [[-0.4, 0], [-0.34, -0.1], [-0.36, -0.5], [-0.42, -0.5], [-0.44, -0.2]], [[-0.26, -0.1], [-0.18, -0.12], [-0.2, -0.46], [-0.26, -0.46]], [[0.18, -0.1], [0.26, -0.1], [0.2, -0.36], [0.32, -0.5], [0.26, -0.52], [0.14, -0.36]], [[0.3, -0.08], [0.38, -0.06], [0.44, -0.44], [0.38, -0.46]],
  [[0.4, 0.44], [0.44, 0.44], [0.38, 0.62], [0.46, 0.76], [0.42, 0.78], [0.33, 0.64], [0.24, 0.74], [0.22, 0.7], [0.32, 0.6]],
];
const TAPPER: readonly (readonly (readonly [number, number])[])[] = [
  [[-0.12, 0.5], [0.12, 0.5], [0.13, 0.66], [0.06, 0.78], [-0.06, 0.78], [-0.13, 0.66]], [[-0.24, 0.46], [0.22, 0.48], [0.2, -0.12], [-0.18, -0.12]], [[-0.18, -0.1], [0, -0.1], [-0.04, -0.72], [-0.18, -0.72]], [[0.02, -0.1], [0.2, -0.1], [0.24, -0.7], [0.1, -0.72]],
  [[0.18, 0.46], [0.24, 0.36], [0.46, 0.62], [0.42, 0.7]], [[0.34, 0.72], [0.52, 0.56], [0.62, 0.68], [0.44, 0.84]], [[-0.22, 0.44], [-0.16, 0.34], [-0.4, 0.06], [-0.46, 0.12]],
];
function amberLump(v: number): Prop {
  const q = dice(v + 420), body = join(xf(rock(q, 1.0, { detail: 2, cuts: 9, rough: 0.09, depth: 0.7, squash: [1.0, 1.24, 0.74] }), { p: [0, 1.08, 0], r: [0, 0, 0.06 - v * 0.05] }), xf(rock(q, 0.62, { detail: 1, cuts: 6, rough: 0.08, squash: [1.1, 0.9, 0.9] }), { p: [0.66, 0.4, -0.18] }), xf(rock(q, 0.5, { detail: 1, cuts: 6, rough: 0.08, squash: [1, 1.1, 0.9] }), { p: [-0.72, 0.36, -0.1] }));
  const inside = v === 0 ? [LEAVES, LEAVES.map(([x, y]) => [x * 0.7 + 0.42, y * 0.7 + 0.3] as const)] : v === 1 ? DEER : TAPPER;
  const shape = xf(join(...inside.map((p) => extrude(p, -0.03, 0.03))), { r: [0, -Math.PI / 2, 0], p: [0, 1.14, 0.75], s: v === 0 ? 0.9 : v === 1 ? 1.02 : 0.95 });
  return [part(body, amber(0.4)), part(shape, within), part(join(...Array.from({ length: 5 }, (_, i) => { const a = i * 1.3 + q(), d = 0.75 + q() * 0.3; return xf(rock(q, 0.16 + q() * 0.16, { detail: 1, cuts: 0, rough: 0.05, squash: [1.3, 0.5, 1.2] }), { p: [Math.sin(a) * d, 0.04, Math.cos(a) * d * 0.8] }); })), amber(0.5))];
}
/** What the Company left of one: sawn square, and the light gone out of it. */
function amberDull(v: number): Prop {
  const q = dice(v + 430);
  return [
    part(xf(warp(block(1.3, 1.6, 1.0, { y0: 0, bev: 0.05 }), (x, y, z) => [x * (1 - y * 0.08), y, z + (y > 1 ? 0.06 * Math.sin(x * 5) : 0)]), { r: [0, 0.1, 0] }), { c: (f) => (f.nz > 0.7 ? '#4b4038' : f.ny > 0.7 ? '#5a4d42' : '#372f2a'), v: 0.1, top: 0.06, surf: 'none' }),
    part(join(...Array.from({ length: 6 }, (_, i) => xf(block(1.24, 0.015, 0.02), { p: [0, 0.24 + i * 0.22 + q() * 0.04, 0.505], r: [0, 0.1, 0.01 * (i - 3)] }))), { c: '#2c2722', v: 0, top: 0, surf: 'none' }),
    part(xf(rock(q, 0.2, { detail: 1, cuts: 0, squash: [1, 0.9, 0.5] }), { p: [0.1, 0.9, 0.44] }), { ...within, c: '#211a14' }),
  ];
}
/** Where the wood has been hurt and has shut the place. */
function vein(v: number): Prop {
  const q = dice(v + 440), runs: Poly[] = [], beads: Poly[] = [];
  for (let i = 0; i < 5; i++) { const x = -0.7 + i * 0.36 + (q() - 0.5) * 0.2, l = 0.8 + q() * 1.5, y = 0.7 + q() * 0.7; { const w = 0.05 + q() * 0.035, line = Array.from({ length: 6 }, (_, k): V3 => [x + 0.05 * Math.sin(k * 1.7 + i), y - (l * k) / 5, 0.05 + 0.03 * Math.sin(k * 2.1)]); runs.push(tube(line, line.map((_, k) => w * (k === 0 ? 0.5 : 0.8 + 0.6 * q())), 7)); } beads.push(xf(rock(q, 0.09 + q() * 0.06, { detail: 1, cuts: 0, rough: 0.03, squash: [0.9, 1.3, 0.8] }), { p: [x - 0.04, y - l - 0.06, 0.08] })); }
  return [part(join(...runs, ...beads), amber(0.55))];
}

/** One of the four mains: a pipe as thick as a thigh out of the wall, a flange, a wheel, and what comes out of it when it opens. */
function mainTap(): Prop {
  const ring = (y: number, r: number, t: number): Poly => loft([{ y: y - t, r }, { y: y + t, r }], { n: 14 });
  return [
    part(join(xf(join(loft([{ y: -0.3, r: 0.24 }, { y: 0.62, r: 0.24 }, { y: 0.66, r: 0.3 }, { y: 0.86, r: 0.3 }, { y: 0.9, r: 0.22 }], { n: 14 }), ring(0.02, 0.42, 0.05), ring(0.44, 0.32, 0.05)), { r: [Math.PI / 2, 0, 0] }), tube([[0, 0, 0.32], [0, 0.42, 0.32]], [0.1, 0.07], 8), tube([[-0.02, 0.1, 0.02], [-0.02, 1.6, 0.05], [-0.3, 3.4, 0.05]], [0.13, 0.13, 0.13], 8), tube([[0.34, -0.05, 0.05], [1.5, -0.12, 0.06], [2.6, -0.9, 0.05]], [0.09, 0.09, 0.09], 7)), brass),
    part(join(xf(tube(Array.from({ length: 17 }, (_, i): V3 => { const a = (i / 16) * TAU; return [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3]; }), Array.from({ length: 17 }, () => 0.03), 6), { p: [0, 0.46, 0.32] }), ...[0, 1].map((i) => xf(block(0.6, 0.035, 0.045), { p: [0, 0.46, 0.32], r: [0, i * Math.PI / 2, 0] })), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return xf(block(0.07, 0.07, 0.05), { p: [Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0.08] }); })), rust),
    part(xf(loft([{ y: 0, r: 0.17 }, { y: 0.01, r: 0.16 }], { n: 12 }), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.905] }), amber(0.7)), part(join(tube([[0.02, -0.16, 0.86], [0.03, -0.6, 0.9]], [0.05, 0.015], 5), xf(loft([{ y: 0, r: 0.34 }, { y: 0.02, r: 0.26 }], { n: 11 }), { p: [0.04, -0.99, 0.92] })), amber(0.5)),
  ];
}
/** A coil of it, or a length across the floor. */
const hose = (v: number): Prop => { const q = dice(v + 450), line = v ? Array.from({ length: 12 }, (_, i): V3 => [0.35 * Math.sin(i * 0.9 + 1), 0.09, -2.4 + i * 0.44]) : Array.from({ length: 34 }, (_, i): V3 => { const a = i * 0.62, r = 0.62 - (i % 11) * 0.012; return [Math.sin(a) * r, 0.09 + i * 0.012, Math.cos(a) * r * (0.92 + q() * 0.05)]; }); return [part(tube(line, line.map(() => 0.085), 6), { c: (f) => (f.g % 7 === 0 ? '#6b5836' : '#3d3222'), v: 0.08, top: 0.12, surf: 'cloth' })]; };
function pump(): Prop {
  const can = (x: number, h: number): Poly => xf(loft([{ y: 0.12, r: 0.34 }, { y: 0.2, r: 0.3 }, { y: h, r: 0.3 }, { y: h + 0.06, r: 0.36 }, { y: h + 0.14, r: 0.36 }], { n: 14 }), { p: [x, 0, 0] });
  return [
    part(join(xf(block(2.3, 0.14, 1.5, { y0: 0, bev: 0.02 }), {}), ...[-1, 1].map((z) => xf(block(0.16, 2.0, 0.16, { y0: 0.1 }), { p: [0, 0, z * 0.4], r: [z * -0.1, 0, 0] })), xf(block(3.0, 0.16, 0.14, { bev: 0.02 }), { p: [0, 2.0, 0], r: [0, 0, 0.16] })), sawn),
    part(join(can(-0.62, 1.05), can(0.62, 1.05), tube([[-0.62, 0.3, 0.3], [-0.62, 0.3, 0.9], [0.62, 0.3, 0.9], [0.62, 0.3, 0.3]], [0.09, 0.09, 0.09, 0.09], 7), tube([[0, 0.3, 0.9], [0, 0.3, 1.6]], [0.11, 0.11], 7)), brass),
    part(join(tube([[-0.62, 1.1, 0], [-0.62, 1.92, 0]], [0.045, 0.045], 6), tube([[0.62, 1.1, 0], [0.62, 2.08, 0]], [0.045, 0.045], 6), xf(block(0.08, 0.5, 0.08), { p: [-1.46, 1.68, 0] }), xf(block(0.08, 0.08, 0.7), { p: [-1.46, 1.46, 0] })), rust),
  ];
}
const tub = (): Prop => [part(loft([{ y: 0, r: 0.62 }, { y: 0.4, r: 0.72 }, { y: 0.86, r: 0.74 }], { n: 16, capTop: false }), sawn), part(join(...[0.16, 0.68].map((y) => loft([{ y: y - 0.04, r: 0.7 + y * 0.09 }, { y: y + 0.04, r: 0.705 + y * 0.09 }], { n: 16, capTop: false, capBot: false }))), rust), part(xf(loft([{ y: 0, r: 0.7 }, { y: 0.02, r: 0.66 }], { n: 16 }), { p: [0, 0.74, 0] }), amber(0.55)), part(xf(block(0.12, 1.5, 0.05), { p: [0.2, 1.1, 0.1], r: [0.2, 0.4, 0.34] }), oak)];
/** Two above each other. Somebody has not made his. */
function bunk(v: number): Prop {
  const bed = (y: number, k: number): Prop => [part(xf(cloth({ w0: 1.9, w1: 1.96, len: 0.72, cols: 7, rows: 4, thick: 0.05, belly: 0.05, pleat: 0.02 }), { r: [-Math.PI / 2 + 0.03, 0, k], p: [0.12, y + 0.16, 0.36] }), { c: k ? '#3f5a5c' : '#5b4a3a', v: 0.08, surf: 'cloth' }), part(xf(rock(dice(v + y * 10), 0.24, { detail: 1, cuts: 0, squash: [1.3, 0.45, 0.9] }), { p: [-0.78, y + 0.18, 0] }), linen)];
  return [part(join(...[-1.06, 1.06].flatMap((x) => [-0.46, 0.46].map((z) => xf(block(0.1, 1.9, 0.1, { y0: 0 }), { p: [x, 0, z] }))), ...[0.42, 1.34].flatMap((y) => [xf(block(2.1, 0.08, 0.92), { p: [0, y, 0] }), xf(block(2.2, 0.16, 0.05), { p: [0, y + 0.04, 0.47] })]), ...[0.8, 1.1, 1.62].map((y) => xf(block(0.05, 0.05, 0.9), { p: [1.1, y, 0] }))), sawn), ...bed(0.46, 0), ...bed(1.38, v ? 0.05 : 0.02)];
}
/** Kindly. */
function notice(v: number): Prop {
  const q = dice(v + 460), line = (x: number, y: number, w: number): Poly => xf(block(w, 0.022, 0.006), { p: [x, y, 0.085] }), sheets = v ? [[0, 0, 0.62, 0.8]] as const : [[-0.62, 0.1, 0.42, 0.56], [-0.08, 0.16, 0.44, 0.5], [0.5, 0.06, 0.48, 0.66], [-0.36, -0.42, 0.5, 0.3], [0.3, -0.42, 0.42, 0.26]] as const;
  return [
    part(join(xf(block(v ? 0.8 : 1.9, v ? 1.0 : 1.3, 0.06, { bev: 0.015 }), { p: [0, 0, 0.04] }), xf(block(v ? 0.9 : 2.0, 0.08, 0.1), { p: [0, v ? 0.52 : 0.68, 0.05] })), sawn), part(join(...sheets.map(([x, y, w, h]) => xf(block(w, h, 0.01), { p: [x, y, 0.076], r: [0, 0, (q() - 0.5) * 0.08] }))), SHEET),
    part(join(...sheets.flatMap(([x, y, w, h]) => Array.from({ length: Math.floor(h / 0.1) - 1 }, (_, i) => line(x - (i % 3) * 0.02, y + h / 2 - 0.12 - i * 0.09, w * (0.8 - (i % 3) * 0.14))))), { c: '#2b2219', v: 0, surf: 'none' }), ...(v ? [part(join(xf(loft([{ y: -0.12, r: 0.06 }, { y: 0.06, r: 0.09 }, { y: 0.14, r: 0.03 }], { n: 8 }), { s: [1, 1, 0.2], p: [0, -0.1, 0.09] }), xf(block(0.5, 0.05, 0.01), { p: [0, -0.1, 0.105], r: [0, 0, 0.7] })), { c: '#7a2a20', v: 0, surf: 'none' })] : []),
  ];
}
/** Pegs, and what hangs on them. There are more coats than men. */
function coats(v: number): Prop {
  const q = dice(v + 470), coat = (x: number, c: string): Prop => [part(xf(cloth({ w0: 0.36, w1: 0.62, len: 1.05 + q() * 0.16, cols: 6, rows: 6, thick: 0.05, belly: 0.1, pleat: 0.06 }), { p: [x, 0, 0.14], r: [0, 0, (q() - 0.5) * 0.06] }), { c, v: 0.08, surf: 'cloth' })];
  return [part(join(xf(block(2.0, 0.12, 0.05), { p: [0, 0.06, 0.03] }), ...[-0.8, -0.27, 0.27, 0.8].map((x) => xf(loft([{ y: 0, r: 0.022 }, { y: 0.16, r: 0.03 }], { n: 6 }), { r: [1.25, 0, 0], p: [x, 0.06, 0.05] }))), sawn), ...coat(-0.8, '#3f6a6e'), ...coat(-0.24, '#3a6064'), ...coat(0.8, '#4a4438'), part(xf(join(loft([{ y: 0, r: 0.2 }, { y: 0.02, r: 0.2 }], { n: 14 }), loft([{ y: 0.02, r: 0.12 }, { y: 0.14, r: 0.1 }], { n: 12 })), { r: [1.35, 0, 0], p: [0.27, 0.06, 0.18] }), { c: '#3a342a', v: 0.05, surf: 'cloth' })];
}
const saw = (): Prop => [part(xf(extrude([[-0.95, 0.14], [0.95, 0.14], [1.0, 0.0], ...Array.from({ length: 19 }, (_, i): [number, number] => [0.95 - i * 0.1, -0.12 - 0.03 * Math.sin((i / 18) * Math.PI) * 3 + (i % 2) * 0.05]), [-1.0, 0.0]], -0.008, 0.008), { r: [0, Math.PI / 2, 0.42], p: [0, 0.62, 0.2] }), rust), part(join(...[-1, 1].map((s) => xf(loft([{ y: -0.05, r: 0.03 }, { y: 0.32, r: 0.035 }], { n: 7 }), { p: [s * 0.92, 0.62 + s * 0.42, 0.2], r: [0, 0, 0.42] }))), oak)];
/** What is left over from three hundred years when one makes a stair of them. */
function chips(v: number): Prop {
  const q = dice(v + 480);
  return [part(xf(rock(q, 0.95, { detail: 2, cuts: 0, rough: 0.12, squash: [1, 0.52, 0.95] }), { p: [0, 0.02, 0] }), { c: '#9c7a49', v: 0.12, top: 0.18, surf: 'earth' }), part(join(...Array.from({ length: 16 }, () => { const a = q() * TAU, d = Math.sqrt(q()) * 1.25, w = 0.05 + q() * 0.06, y = Math.max(0.03, 0.46 * (1 - d * d)); return xf(tube(Array.from({ length: 6 }, (_, i): V3 => { const b = i * 0.9; return [Math.sin(b) * w, i * 0.02, Math.cos(b) * w]; }), [0.02, 0.03, 0.03, 0.03, 0.03, 0.015], 4), { p: [Math.sin(a) * d, y, Math.cos(a) * d], r: [q() * 2, q() * 5, 0] }); })), { c: '#c29a5c', v: 0.1, surf: 'none' })];
}
/** It was to be stirred every hour. */
const stirrer = (): Prop => [part(join(xf(loft([{ y: -0.4, r: 0.07 }, { y: 4.6, r: 0.06 }], { n: 8 }), { r: [0.16, 0, 0.1] }), xf(block(0.52, 1.0, 0.07, { bev: 0.02 }), { p: [-0.46, 4.4, 0.72], r: [0.16, 0, 0.1] }), xf(block(0.7, 0.08, 0.08), { p: [0, 0.98, 0.16], r: [0.16, 0.6, 0.1] })), oak), part(join(xf(rock(dice(9), 0.36, { detail: 1, cuts: 0, squash: [1, 0.7, 1] }), { p: [0.02, 0, 0] }), tube([[-0.5, 4.0, 0.7], [-0.5, 3.4, 0.72]], [0.05, 0.012], 5)), amber(0.5))];
const fungus = (v: number): Prop => { const q = dice(v + 490), one = (x: number, y: number, r: number): Poly => xf(warp(loft([{ y: -0.12, rx: r * 0.3, rz: r * 0.4 }, { y: -0.02, rx: r, rz: r * 0.85 }, { y: 0.05, rx: r * 0.8, rz: r * 0.6 }], { n: 12 }), (px, py, pz) => [px, py + 0.04 * Math.sin(px * 9), Math.max(-0.02, pz + r * 0.3)]), { p: [x, y, 0], r: [0.12, 0, (q() - 0.5) * 0.2] }); return [part(join(...Array.from({ length: 6 }, (_, i) => one((q() - 0.5) * 1.3, -0.7 + i * 0.3 + q() * 0.1, 0.2 + q() * 0.26))), { c: (f) => (f.ny > 0.4 ? (v ? '#6b5f4c' : '#7a5230') : v ? '#a3967c' : '#b5874e'), v: 0.1, top: 0.1, surf: 'none' })]; };
/** Hundreds of holes, all of one size, all quite straight. */
function borings(v: number): Prop {
  const q = dice(v + 500), at = Array.from({ length: 34 }, (): V3 => { const a = q() * TAU, d = Math.sqrt(q()); return [Math.sin(a) * d * 1.8, Math.cos(a) * d * 1.5, 0]; });
  return [part(join(...at.map(([x, y]) => xf(loft([{ y: 0, r: 0.075 }, { y: 0.012, r: 0.07 }], { n: 9 }), { r: [Math.PI / 2, 0, 0], p: [x, y, 0.015] }))), { c: '#0e0906', v: 0, top: 0, surf: 'none' }), part(join(...at.filter((_, i) => i % 3 === 0).map(([x, y]) => xf(rock(q, 0.07, { detail: 0, cuts: 0, squash: [1, 0.7, 0.6] }), { p: [x, y - 0.13, 0.03] }))), { c: '#a5834f', v: 0.1, surf: 'none' })];
}
/** A knot that has fallen out: a lip of wood as thick as a man, and behind it a hollow with a breath of daylight from somewhere. */
function knothole(v: number): Prop {
  const q = dice(v + 510), lip = (r: number, t: number, z: number): Poly => tube(Array.from({ length: 21 }, (_, i): V3 => { const a = (i / 20) * TAU, k = 1 + 0.09 * Math.sin(a * 3 + v * 2) + 0.05 * Math.sin(a * 5); return [Math.sin(a) * r * k, 1.55 + Math.cos(a) * r * 1.02 * k, z]; }), Array.from({ length: 21 }, (_, i) => t * (1 + 0.2 * Math.sin((i / 20) * TAU * 4))), 8);
  return [part(join(lip(1.72, 0.36, -0.1), lip(1.36, 0.24, -0.34)), heart), part(xf(loft([{ y: 0, rx: 1.4, rz: 1.42 }, { y: 0.02, rx: 1.38, rz: 1.4 }], { n: 20 }), { r: [Math.PI / 2, 0, 0], p: [0, 1.55, -0.52] }), { c: '#120d08', v: 0, top: 0, surf: 'none' }), part(xf(rock(q, 0.12, { detail: 1, cuts: 0, squash: [0.6, 2.4, 0.3] }), { p: [0.3 - v * 0.24, 1.9, -0.47] }), { c: '#e9dcae', glow: 0.9, v: 0, top: 0, surf: 'none' })];
}
const dust = (v: number): Prop => { const q = dice(v + 520); return [part(join(...Array.from({ length: 4 }, (_, i) => xf(rock(q, 0.8 - i * 0.12, { detail: 2, cuts: 0, rough: 0.05, squash: [1.4, 0.26, 1.1] }), { p: [(q() - 0.5) * 1.4, -0.02, (q() - 0.5) * 1.2] }))), { c: '#8a7350', v: 0.07, top: 0.16, surf: 'sand' })]; };
/** Notices to quit, the way landlords write them. */
const twigs = (v: number): Prop => { const q = dice(v + 530); return [part(join(...Array.from({ length: 7 + v * 5 }, () => { const a = q() * TAU, d = Math.sqrt(q()) * 0.8, l = 0.16 + q() * 0.12; return xf(tube([[-l, 0.02, 0], [-0.02, 0.05, l * 0.3], [0, 0.07, l * 0.4], [0.02, 0.05, l * 0.3], [l * 0.7, 0.02, -l * 0.4]], [0.012, 0.018, 0.022, 0.018, 0.009], 5), { p: [Math.sin(a) * d, 0, Math.cos(a) * d], r: [0, q() * 6, 0] }); })), { c: '#7d6540', v: 0.12, surf: 'bark' })]; };
/** Where a block of light has been taken out of the wall. They were neat about it. */
const socket = (v: number): Prop => { const q = dice(v + 540); return [part(join(xf(block(2.2, 1.7, 0.03), { p: [0, 0, 0.02] })), { c: '#070608', v: 0, top: 0, surf: 'none' }), part(join(xf(block(2.5, 0.14, 0.16), { p: [0, 0.92, 0.05] }), xf(block(2.5, 0.16, 0.22), { p: [0, -0.92, 0.07] }), ...[-1, 1].map((s) => xf(block(0.15, 1.9, 0.14), { p: [s * 1.17, 0, 0.05] }))), { c: '#2f2620', v: 0.08, top: 0.06, surf: 'timber' }), part(join(...Array.from({ length: 4 }, () => xf(rock(q, 0.05 + q() * 0.05, { detail: 0, cuts: 2 }), { p: [(q() - 0.5) * 2, -0.82, 0.12] }))), { ...amber(0.25), c: '#7a4a18' })]; };

const GOLD = [1.0, 0.62, 0.2] as const, PALE = [0.86, 0.8, 0.6] as const;
export const TREE: Readonly<Record<string, Piece>> = {
  rib: { variants: 4, bake: true, build: rib }, amber: { variants: 3, bake: true, light: { c: GOLD, k: 1.5, reach: 9, up: 1.3, flame: 0, out: 1.2 }, build: amberLump }, amber_dull: { variants: 2, build: amberDull }, amber_vein: { variants: 3, wall: true, light: { c: GOLD, k: 0.95, reach: 7, up: 0, flame: 0, out: 0.6 }, build: vein },
  main_tap: { bake: true, wall: true, light: { c: GOLD, k: 0.6, reach: 5, up: 0, flame: 0, out: 1.2 }, build: mainTap }, hose: { variants: 2, hide: 45, build: hose }, pump: { bake: true, build: pump }, tub: { light: { c: GOLD, k: 0.8, reach: 5, up: 1, flame: 0 }, build: tub }, bunk: { variants: 2, bake: true, build: bunk }, notice: { variants: 2, hide: 40, wall: true, build: notice }, coats: { variants: 2, hide: 45, wall: true, build: coats }, saw: { hide: 40, build: saw }, chips: { variants: 2, build: chips },
  stirrer: { build: stirrer }, fungus: { variants: 2, hide: 55, wall: true, build: fungus }, borings: { variants: 3, hide: 60, wall: true, build: borings }, knothole: { variants: 3, bake: true, light: { c: PALE, k: 1.1, reach: 8, up: 1.7, flame: 0, out: 0.7 }, build: knothole }, dust: { variants: 2, build: dust }, twigs: { variants: 2, hide: 36, build: twigs }, socket: { variants: 2, hide: 60, wall: true, build: socket },
};
