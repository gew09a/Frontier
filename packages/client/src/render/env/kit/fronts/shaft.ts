import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, moved, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/**
 * Griffon Shaft: the mouth of Number Nine in its bluff of slate, set with timber as thick as a man, and above it the headframe with
 * the wheel that turns by itself. Rails come out of the dark and end at a tub. Beside it the hut where the tallies hang, shut.
 * Stands on the walls of shared/src/dungeons/fronts.ts; the doorway is at the origin and looks along +z.
 */
const slate: Paint = { c: (f) => (f.ny > 0.75 ? '#6d7566' : f.g % 5 === 0 ? '#6a727b' : f.g % 3 ? '#555d67' : '#5f6771'), v: 0.09, top: 0.14, surf: 'stone', fade: [-0.4, 4, 0.7] };
const turf: Paint = { c: (f) => (f.ny > 0.35 ? (f.g % 3 ? '#66763f' : '#74844a') : '#5d5a45'), v: 0.1, top: 0.08, surf: 'none' };
const prop: Paint = { c: (f) => (f.g % 4 === 0 ? '#7d6040' : '#8d6c47'), v: 0.08, top: 0.16, surf: 'timber' };
const old: Paint = { c: (f) => (f.g % 4 === 0 ? '#6b6252' : '#7d7463'), v: 0.08, top: 0.16, surf: 'timber' };
const board: Paint = { c: '#4b3a2b', v: 0.05, top: 0.1, surf: 'timber' }, white: Paint = { c: '#e3ddcb', v: 0.04, top: 0, surf: 'none' }, bright: Paint = { c: '#85888b', v: 0.05, top: 0.3, surf: 'metal' };
const DARK: Paint = { c: '#0a0a0c', v: 0, top: 0, surf: 'none' };
const log = (a: V3, b: V3, r: number, n = 8): Poly => tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], [r * 1.05, r, r * 0.95], n);

export function shaftFront(_v = 0, d: Detail = 0): Prop {
  const q = mulberry32(909), out: Prop = [], fine = d === 0;
  // The bluff: ledges of slate, one leaning on the other, and the hill they stick out of.
  const ledge = (x: number, y: number, z: number, w: number, h: number, dp: number, turn: number, lean = 0): Poly => xf(warp(block(w, h, dp, { bev: Math.min(w, h, dp) * 0.16, n: fine ? 3 : 1 }), (px, py, pz) => [px * (1 - 0.1 * (py / h + 0.5)) + 0.12 * Math.sin(py * 2.1 + x), py + 0.1 * Math.sin(px * 1.7 + z), pz * (1 - 0.14 * (py / h + 0.5)) + 0.1 * Math.sin(px * 2.3 + py)]), { p: [x, y, z], r: [lean, turn, 0.05 * Math.sin(x * 3)] });
  const side = (m: number): Poly[] => [ledge(m * 3.5, 1.7, -1.7, 2.7, 4.4, 2.6, m * 0.12), ledge(m * 5.7, 1.1, -2.3, 2.6, 3.4, 2.9, m * -0.24), ledge(m * 4.5, 4.1, -3.1, 3.4, 2.3, 2.8, m * 0.3, -0.06), ledge(m * 7.6, 0.8, -3.6, 2.8, 2.6, 3, m * 0.36), ledge(m * 2.9, 5.2, -2.6, 2.4, 1.6, 2.2, m * -0.2), ...(fine ? [ledge(m * 6.2, 3.1, -3.3, 1.8, 1.2, 2, m * 0.5), ledge(m * 9.3, 0.4, -4.4, 2.2, 1.7, 2.4, m * -0.3), ledge(m * 3.1, 0.3, -0.35, 1.1, 0.9, 0.9, m * 0.7)] : [])];
  out.push(part(join(...side(-1), ...side(1), ledge(0, 5, -2.7, 4.4, 2.6, 2.6, 0.04), ledge(0.5, 6.7, -3.9, 4.2, 1.7, 2.6, -0.16)), slate));
  out.push(part(xf(warp(loft([{ y: -0.6, rx: 11.4, rz: 6.4 }, { y: 1.6, rx: 10.4, rz: 5.6 }, { y: 4, rx: 7.6, rz: 4.3 }, { y: 5.8, rx: 4.8, rz: 2.9 }, { y: 6.6, rx: 2, rz: 1.2 }], { n: fine ? 26 : 12 }), (x, y, z) => [x + 0.35 * Math.sin(z * 0.9 + y), y + 0.22 * Math.sin(x * 0.8), z]), { p: [0.2, 0, -7.6] }), turf));
  // The mouth. The timber is the best there is, and somebody has hammered every wedge of it.
  out.push(part(join(...[-1, 1].flatMap((s) => [log([s * 1.75, -0.3, 0.05], [s * 1.55, 3.3, 0.05], 0.27), log([s * 1.7, -0.3, -1.5], [s * 1.5, 3.2, -1.5], 0.24), log([s * 1.55, 2.3, 0.05], [s * 0.75, 3.35, 0.05], 0.13)]), log([-2.35, 3.55, 0.05], [2.35, 3.55, 0.05], 0.3), log([-2.1, 3.42, -1.5], [2.1, 3.42, -1.5], 0.25), ...(fine ? [-1.4, -0.7, 0, 0.7, 1.4].map((x) => xf(block(0.5, 0.09, 1.9), { p: [x, 3.76, -0.8], r: [0, 0.05 * x, 0] })) : [])), prop));
  out.push(part(xf(block(3.3, 3.5, 0.1, { y0: -0.2 }), { p: [0, 0, -1.75] }), DARK));
  // Number nine, in white, on a board. Nine strokes would have done as well.
  out.push(part(xf(block(1.5, 0.72, 0.09, { bev: 0.02 }), { p: [0, 4.28, 0.36], r: [0.06, 0, 0.02] }), board));
  if (fine) out.push(part(join(xf(tube(Array.from({ length: 15 }, (_, i): V3 => { const a = (i / 14) * Math.PI * 2; return [0.42 + Math.sin(a) * 0.13, 4.38 + Math.cos(a) * 0.13, 0.42]; }), Array.from({ length: 15 }, () => 0.03), 5), {}), tube([[0.55, 4.36, 0.42], [0.54, 4.16, 0.42], [0.42, 4.05, 0.43]], [0.03, 0.03, 0.025], 5), xf(block(0.05, 0.42, 0.03), { p: [-0.5, 4.28, 0.42] }), xf(block(0.05, 0.48, 0.03), { p: [-0.36, 4.28, 0.42], r: [0, 0, 0.55] }), xf(block(0.05, 0.42, 0.03), { p: [-0.22, 4.28, 0.42] }), xf(tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI * 2; return [0.04 + Math.sin(a) * 0.06, 4.24 + Math.cos(a) * 0.07, 0.42]; }), Array.from({ length: 9 }, () => 0.02), 4), {})), white));
  // The headframe, over the shaft behind: four legs, two of them leaning back against the pull, and the wheel.
  const top = 13.4, foot = 5.6;
  out.push(part(join(...[-1, 1].flatMap((s) => [log([s * 1.6, foot, -4.4], [s * 0.75, top, -5.4], 0.2), log([s * 1.9, foot - 0.6, -8.4], [s * 0.75, top, -5.7], 0.2), ...(fine ? [log([s * 1.35, 8, -4.75], [-s * 1.1, 10.4, -5], 0.09), log([s * 1.62, 7.6, -7.1], [s * 1.3, 8.4, -4.8], 0.1)] : [])]), ...[7.4, 9.6, 11.8].map((y) => { const w = 1.6 - (y - foot) * 0.11; return log([-w, y, -4.4 - (y - foot) * 0.13], [w, y, -4.4 - (y - foot) * 0.13], 0.11); }), xf(block(2.2, 0.26, 1.2), { p: [0, top, -5.55] })), prop));
  const wheel = (r: number): V3[] => Array.from({ length: fine ? 23 : 11 }, (_, i): V3 => { const a = (i / (fine ? 22 : 10)) * Math.PI * 2; return [0, top + 1 + Math.sin(a) * r, -5.55 + Math.cos(a) * r]; });
  out.push(part(join(tube(wheel(1.25), wheel(1.25).map(() => 0.09), 6), ...[0, 1, 2, 3].map((i) => xf(block(0.06, 2.4, 0.08), { p: [0, top + 1, -5.55], r: [(i / 4) * Math.PI + 0.2, 0, 0] })), tube([[0, top + 1 + 1.25, -5.5], [0, 9, -7.4], [0, 5.4, -8.6]], [0.035, 0.035, 0.035], 4), tube([[0, top + 1, -4.3], [0, 6, -4.35]], [0.035, 0.035], 4)), iron));
  // The tally hut. The shutter is down.
  const hut = (p: Poly): Poly => xf(p, { p: [8.2, 0, -0.9], r: [0, -0.24, 0] });
  out.push(part(hut(join(xf(block(3, 2.5, 2.6, { y0: -0.3, bev: 0.03 }), {}), xf(block(1.5, 0.95, 0.08), { p: [-0.3, 1.35, 1.32] }))), old), part(hut(join(...[-1, 1].map((s) => xf(block(3.5, 0.12, 1.75), { p: [0, 2.62, s * 0.72], r: [s * 0.42, 0, 0] })))), slate));
  if (fine) out.push(part(hut(join(...Array.from({ length: 6 }, (_, i) => xf(loft([{ y: -0.01, r: 0.07 }, { y: 0.01, r: 0.07 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [-0.85 + i * 0.22, 2.02, 1.34] })))), { c: '#b08a48', v: 0.05, top: 0.3, surf: 'metal' }));
  // Rails, a tub nobody has come back for, and a heap that was going to be tipped on the Monday.
  if (fine) out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(block(1.5, 0.1, 0.2, { y0: -0.02 }), { p: [0.02 * (i % 3), 0.02, -1.2 + i * 0.78], r: [0, 0.03 * ((i % 3) - 1), 0] }))), old), part(join(...[-0.48, 0.48].map((x) => xf(block(0.06, 0.1, 7), { p: [x, 0.13, 1.9] }))), bright));
  const tub = (p: Poly): Poly => xf(p, { p: [2.75, 0, 3.6], r: [0, 0.3, 0] });
  out.push(part(tub(join(...[-1, 1].flatMap((s) => [xf(block(0.07, 0.8, 1.7, { y0: 0 }), { p: [s * 0.56, 0.42, 0], r: [0, 0, s * -0.12] }), xf(block(1.16, 0.8, 0.07, { y0: 0 }), { p: [0, 0.42, s * 0.84], r: [s * 0.08, 0, 0] })]), xf(block(1.1, 0.08, 1.7), { p: [0, 0.44, 0] }))), prop), part(tub(join(...Array.from({ length: fine ? 7 : 3 }, () => xf(rock(q, 0.3 + q() * 0.14, { detail: 1, cuts: 5 }), { p: [(q() - 0.5) * 0.7, 1.12 + q() * 0.14, (q() - 0.5) * 1.1] })), ...(fine ? [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => xf(loft([{ y: -0.05, r: 0.2 }, { y: 0.05, r: 0.2 }], { n: 9 }), { r: [0, 0, Math.PI / 2], p: [x, 0.2, z] }))) : []))), slate));
  out.push(part(join(xf(rock(q, 1.5, { detail: fine ? 2 : 1, cuts: 0, rough: 0.14, squash: [1.15, 0.66, 1] }), { p: [-5.5, 0.2, 2.3] }), ...Array.from({ length: fine ? 9 : 2 }, () => { const a = q() * 6.28, r = 1 + q() * 0.7; return xf(rock(q, 0.2 + q() * 0.22, { detail: 1, cuts: 5 }), { p: [-5.5 + Math.sin(a) * r, 0.12, 2.3 + Math.cos(a) * r] }); })), slate));
  return moved(out, {});
}
