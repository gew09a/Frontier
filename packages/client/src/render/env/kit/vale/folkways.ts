import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, gableRoof, iron, lit, plank, rope, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/** Fell's Hives and Cobb's Orchard: what two old people have built up round themselves, and who it was meant for. */
const TAU = Math.PI * 2;
const straw: Paint = { c: (f) => (f.g % 4 ? '#b99a55' : '#99793c'), v: 0.09, top: 0.2, surf: 'thatch' }, crepe: Paint = { c: '#26222a', v: 0.05, top: 0.08, surf: 'cloth' }, dark: Paint = { c: '#1d1712', v: 0, surf: 'none' };
const mossy: Paint = { c: (f) => (f.g % 3 ? '#65703c' : '#788246'), v: 0.13, top: 0.24, surf: 'leaf' };
/** A hive of straw rope, coil on coil, with a hole to go in by. `r` at its foot. */
function coils(r: number, h: number, n: number, d: Detail): Poly { const k = d ? 4 : n, rings = Array.from({ length: k * 2 + 1 }, (_, i) => { const t = i / (k * 2), q = Math.sqrt(Math.max(0, 1 - t ** 2.6)); return { y: h * t, r: Math.max(0.02, r * q * (i % 2 || d ? 1 : 0.93)) }; }); return loft(rings, { n: d ? 7 : 13 }); }
/** News is told to the bees first, and then their hive goes into black. */
const ribbon = (r: number, y: number, drop: number, d: Detail, z = 0): Prop => (d ? [part(xf(loft([{ y: -0.05, r: r * 1.03 }, { y: 0.05, r: r * 1.02 }], { n: 7, capTop: false, capBot: false }), { p: [0, y, z] }), crepe)] : [part(xf(loft([{ y: -0.045, r: r * 1.02 }, { y: 0.045, r: r * 1.015 }], { n: 13, capTop: false, capBot: false }), { p: [0, y, z] }), crepe), part(join(...[-1, 1].map((s) => xf(cloth({ w0: 0.1, w1: 0.16, len: drop, cols: 1, rows: 3, thick: 0.012 }), { p: [s * 0.09, y, z + r * 1.05], r: [0.06, 0, s * 0.16] }))), { ...crepe, sway: (_x, yy) => Math.max(0, y - yy) * 0.12 })]);

export function skep(v: number, d: Detail): Prop {
  const y = 0.62, r = 0.36 + v * 0.03, out: Prop = [part(join(xf(block(0.95, 0.07, 0.85), { p: [0, y - 0.04, 0] }), ...[[-0.34, -0.3], [0.34, -0.3], [-0.34, 0.3], [0.34, 0.3]].map(([x, z]) => xf(block(0.08, y + 0.2, 0.08, { y0: -0.2 }), { p: [x!, 0, z!], r: [0, 0, x! * -0.12] }))), plank), part(xf(coils(r, 0.66, 6, d), { p: [0, y, 0] }), straw), part(xf(block(0.13, 0.08, 0.06), { p: [0, y + 0.05, r - 0.01] }), dark)];
  out.push(...ribbon(r * 0.95, y + 0.3, 0.42, d)); if (v === 1) out.push(part(xf(block(0.8, 0.05, 0.7), { p: [0, y + 0.72, 0], r: [0.06, 0, 0.08] }), plank), part(xf(rock(mulberry32(3), 0.13, { detail: 0 }), { p: [0.1, y + 0.8, 0] }), stone(2)));
  return out;
}
/** A stretch of terrace wall with three recesses in it, and somebody at home in each. The wall holds the ground behind it. */
export function beeBole(v: number, d: Detail): Prop {
  const r = mulberry32(v * 5 + 2), s = stone(2.4, '#c4b99f', '#9f957f'), w = 4.8, h = 1.85, out: Prop = [part(join(block(w, h + 0.7, 0.36, { y0: -0.7 }), ...[-1.95, -0.65, 0.65, 1.95].map((x) => xf(block(x === -1.95 || x === 1.95 ? 0.9 : 0.36, h + 0.7, 0.66, { y0: -0.7 }), { p: [x + (x === -1.95 ? 0 : 0), 0, 0.34] })), xf(block(w, 0.95, 0.66, { y0: -0.7 }), { p: [0, 0, 0.34] }), xf(block(w, 0.42, 0.72, { y0: h - 0.42 }), { p: [0, 0, 0.32] })), s)];
  if (!d) out.push(part(join(...Array.from({ length: 11 }, (_, i) => xf(rock(r, 0.27, { detail: 0, cuts: 3, squash: [1, 0.55, 1.25] }), { p: [-2.2 + i * 0.44, h + 0.06 + r() * 0.05, 0.22 + (r() - 0.5) * 0.14], r: [0, r() * 3, 0] }))), { ...s, c: '#cbbfa4' }), part(join(...Array.from({ length: 4 }, () => xf(rock(r, 0.24 + r() * 0.15, { detail: 1, cuts: 0, rough: 0.2, squash: [1.4, 0.5, 0.7] }), { p: [(r() - 0.5) * 4.4, h + 0.04, 0.4] }))), mossy));
  for (const [i, x] of [-1.3, 0, 1.3].entries()) { if (v === 1 && i === 1) { out.push(part(xf(loft([{ y: 0, r: 0.16 }, { y: 0.2, r: 0.1 }], { n: 6 }), { p: [x, 0.27, 0.4] }), { ...lit, glow: 0.9 })); continue; } out.push(...[...[part(coils(0.31, 0.58, 5, d), straw), part(xf(block(0.11, 0.07, 0.05), { p: [0, 0.05, 0.3] }), dark)], ...(d ? [] : ribbon(0.3, 0.28, 0.3, d))].map((q) => part(xf(q.poly, { p: [x, 0.26, 0.4] }), q.paint))); }
  return out;
}
/** The first hive, which is older than the house. Six metres, under a roof of its own; they say the queen in it is the same one. */
export function motherHive(_v: number, d: Detail): Prop {
  const out: Prop = [part(loft([{ y: -0.5, r: 2.3 }, { y: 0.34, r: 2.15 }, { y: 0.42, r: 1.95 }], { n: d ? 8 : 12 }), stone(1.4, '#a0977f', '#7c7462')), part(xf(coils(1.52, 3.5, 11, d), { p: [0, 0.42, 0] }), straw), part(xf(loft([{ y: 0, rx: 0.34, rz: 0.1 }, { y: 0.4, rx: 0.34, rz: 0.1 }, { y: 0.62, rx: 0.1, rz: 0.08 }], { n: 7 }), { p: [0, 0.46, 1.47] }), dark)];
  out.push(part(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => tube([[x * 1.72, 0.2, z * 1.42], [x * 1.62, 4.3, z * 1.3]], [0.13, 0.1], d ? 4 : 6))), ...[-1, 1].map((z) => xf(block(3.9, 0.18, 0.18), { p: [0, 4.3, z * 1.3] })), ...(d ? [] : [-1, 1].flatMap((x) => [-1, 1].map((z) => xf(block(0.1, 1.0, 0.1), { p: [x * 1.32, 3.95, z * 1.3], r: [0, 0, x * 0.8] }))))), timber));
  out.push(...gableRoof({ len: 3.9, span: 3.0, eave: 4.35, rise: 1.7, over: 0.45, ends: 0.35, kind: 'thatch', color: '#78633f' }, d));
  out.push(...ribbon(1.47, 1.95, 1.5, d), part(join(...[-1, 1].map((s) => rope([[s * 1.62, 4.2, 1.34], [s * 0.8, 3.72, 1.5], [0, 4.1, 1.42]], 0.05))), crepe));
  // A ladder for whoever has to listen at the top, and what drips out at the bottom.
  if (!d) out.push(part(join(...[-0.22, 0.22].map((x) => tube([[1.5 + x * 0.3, 0.3, 1.25 - x], [1.02 + x * 0.3, 3.5, 0.72 - x]], [0.04, 0.035], 4)), ...Array.from({ length: 8 }, (_, i) => { const t = (i + 0.6) / 8; return xf(block(0.06, 0.05, 0.5), { p: [1.5 - 0.48 * t, 0.3 + 3.2 * t, 1.25 - 0.53 * t] }); })), plank), part(join(tube([[0.1, 0.62, 1.56], [0.16, 0.42, 1.72], [0.2, 0.2, 1.98]], [0.05, 0.08, 0.04], 5), xf(rock(mulberry32(8), 0.24, { detail: 1, cuts: 0, squash: [1.2, 0.3, 1] }), { p: [0.24, 0.12, 2.12] })), { c: '#c98a24', v: 0.05, top: 0.35, glow: 0.12, surf: 'none' }), part(xf(loft([{ y: 0.18, r: 0.03 }, { y: 0.12, r: 0.12 }, { y: -0.08, r: 0.17 }, { y: -0.13, r: 0.2 }], { n: 9 }), { p: [0, 4.02, 1.42] }), brass));
  return out;
}
/** Rows of lavender, for the honey and for the look of it. Five metres by three. */
export function lavender(v: number, d: Detail): Prop {
  const r = mulberry32(v + 77), green: Poly[] = [], bloom: Poly[] = [], spikes: Poly[] = [];
  for (let i = 0; i < 3; i++) for (let k = 0; k < (d ? 4 : 8); k++) { const n = d ? 4 : 8, x = -2.3 + (k * 4.6) / (n - 1) + (r() - 0.5) * 0.2, z = -1.1 + i * 1.1 + (r() - 0.5) * 0.12, s = (0.34 + r() * 0.1) * (d ? 1.5 : 1); green.push(xf(rock(r, s, { detail: 0, cuts: 0, rough: 0.18, squash: [1, 0.72, 1] }), { p: [x, 0.16, z] })); bloom.push(xf(rock(r, s * 0.94, { detail: 0, cuts: 0, rough: 0.3, squash: [1.05, 0.55, 1.05] }), { p: [x, 0.42, z] })); if (!d) for (let j = 0; j < 3; j++) { const a = r() * TAU, q = s * (0.3 + r() * 0.6), h = 0.62 + r() * 0.22; spikes.push(xf(loft([{ y: 0, r: 0.045 }, { y: 0.1, r: 0.055 }, { y: 0.26, r: 0.008 }], { n: 4 }), { p: [x + Math.sin(a) * q, h - 0.12, z + Math.cos(a) * q], r: [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3] })); } }
  return [part(join(...green), { c: '#6f7d5c', v: 0.1, top: 0.12, surf: 'leaf' }), part(join(...bloom, ...spikes), { c: (f) => (f.g % 3 ? '#7d63a4' : '#9a7fc0'), v: 0.14, top: 0.24, surf: 'leaf', sway: (_x, y) => Math.max(0, y - 0.3) * 0.1 })];
}
/** The way in: two posts with a hive on each, an arch of hazel between them, and a bell to say that you are coming. */
export function hiveGate(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(...[-1, 1].map((s) => xf(block(0.62, 1.75, 0.62, { y0: -0.5, tx: 0.9, tz: 0.9 }), { p: [s * 1.55, 0, 0] })), ...[-1, 1].map((s) => xf(block(0.86, 0.12, 0.86, { bev: 0.03 }), { p: [s * 1.55, 1.3, 0] }))), stone(1.6, '#a39a84', '#7f7766'))];
  for (const s of [-1, 1]) out.push(...[part(coils(0.36, 0.64, 6, d), straw), part(xf(block(0.13, 0.08, 0.05), { p: [0, 0.05, 0.35] }), dark), ...ribbon(0.35, 0.3, 0.5, d)].map((q) => part(xf(q.poly, { p: [s * 1.55, 1.36, 0] }), q.paint)));
  const arch = Array.from({ length: d ? 7 : 13 }, (_, i): V3 => { const a = Math.PI * (i / (d ? 6 : 12)); return [Math.cos(a) * 1.22, 1.3 + Math.sin(a) * 1.75, 0]; });
  out.push(part(join(tube(arch, [0.06], 4), ...(d ? [] : [tube(arch.map(([x, y], i): V3 => [x * 0.97, y - 0.02, Math.sin(i * 1.7) * 0.12]), [0.035], 4), tube(arch.map(([x, y], i): V3 => [x * 1.04, y + 0.03, Math.cos(i * 1.9) * 0.12]), [0.03], 4)])), { ...timber, c: '#6b533a' }), part(join(...arch.filter((_, i) => i % 2 === 1).map(([x, y], i) => xf(rock(mulberry32(i + 9), 0.24, { detail: d ? 0 : 1, cuts: 0, rough: 0.25, squash: [1.2, 0.8, 0.8] }), { p: [x, y, 0.02] }))), mossy), part(xf(loft([{ y: 0.24, r: 0.03 }, { y: 0.16, r: 0.12 }, { y: -0.06, r: 0.16 }, { y: -0.12, r: 0.2 }], { n: 8 }), { p: [0, 2.72, 0] }), brass));
  return out;
}

// ── Cobb's Orchard ──────────────────────────────────────────────────────────────
const apple: Paint = { c: (f) => (f.g % 11 === 0 ? '#b98a34' : f.g % 3 === 0 ? '#7e2720' : '#962f24'), v: 0.12, top: 0.25, surf: 'none' };
const heap = (seed: number, n: number, r: number, y: number, k: number): Poly => { const q = mulberry32(seed); return join(...Array.from({ length: n }, (_, i) => { const t = i / n, a = i * 2.4, m = r * Math.sqrt(1 - t); return xf(rock(q, 0.085 * k, { detail: 0, cuts: 0 }), { p: [Math.sin(a) * m, y + t * 0.3 * k + q() * 0.04, Math.cos(a) * m] }); })); };
const basket = (d: Detail): Prop => [part(loft([{ y: 0, r: 0.22 }, { y: 0.32, r: 0.31 }, { y: 0.36, r: 0.33 }, { y: 0.33, r: 0.27 }], { n: d ? 6 : 10 }), { c: '#8a6b42', v: 0.1, surf: 'timber' }), part(d ? xf(rock(mulberry32(1), 0.28, { detail: 0, cuts: 0, squash: [1, 0.5, 1] }), { p: [0, 0.34, 0] }) : heap(4, 14, 0.22, 0.34, 1), apple)];
/** A ladder on three legs, a coat on it, and two baskets: she says that he has only gone for his pipe. */
export function appleLadder(v: number, d: Detail): Prop {
  const h = 3.4, out: Prop = [part(join(...[-1, 1].map((s) => tube([[s * 0.44, -0.1, 0.5], [s * 0.13, h, -0.12]], [0.045, 0.035], 4)), tube([[0, -0.1, -1.25], [0, h, -0.14]], [0.045, 0.035], 4), ...Array.from({ length: d ? 5 : 10 }, (_, i) => { const t = (i + 1) / (d ? 6 : 11); return xf(block(0.88 - 0.62 * t, 0.055, 0.07), { p: [0, h * t, 0.5 - 0.62 * t] }); })), plank)];
  for (const [x, z] of (v ? [[0.8, 0.5]] : [[0.75, 0.2], [-0.85, 0.75]]) as [number, number][]) out.push(...basket(d).map((q) => part(xf(q.poly, { p: [x, 0, z] }), q.paint)));
  if (v && !d) out.push(part(xf(cloth({ w0: 0.62, w1: 0.8, len: 1.0, cols: 3, rows: 4, thick: 0.05 }), { p: [0, 2.2, 0.17], r: [-0.12, 0, 0] }), { c: '#4a4a3c', v: 0.07, surf: 'cloth', sway: (_x, y) => Math.max(0, 2.2 - y) * 0.05 }));
  return out;
}
/** Laid for six. One of the chairs is used. */
export function longTable(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(5.6, 0.09, 1.15), { p: [0, 0.86, 0], r: [0, 0, 0.006] }), ...[-2.2, 0, 2.2].map((x) => join(xf(block(0.12, 0.9, 0.9, { y0: -0.08, tz: 0.85 }), { p: [x, 0, 0] }), xf(block(0.5, 0.1, 0.12), { p: [x, 0.1, 0] })))), plank)];
  const chair = (x: number, z: number, turn: number, out_: number): Poly => xf(join(xf(block(0.5, 0.06, 0.48), { p: [0, 0.5, 0] }), ...[[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].map(([a, b]) => xf(block(0.06, b! < 0 ? 1.18 : 0.52, 0.06, { y0: -0.04 }), { p: [a!, 0, b!] })), xf(block(0.46, 0.22, 0.05), { p: [0, 0.98, -0.2] }), xf(block(0.46, 0.08, 0.05), { p: [0, 0.72, -0.2] })), { r: [0, turn, 0], p: [x, 0, z + out_] });
  // Five husbands along the sides, and hers at the end, pulled out.
  const seats: readonly (readonly [number, number, number])[] = [[-1.9, -0.92, 0], [0, -0.92, 0], [1.9, -0.92, 0], [-1, 0.92, Math.PI], [1, 0.92, Math.PI]];
  out.push(part(join(...seats.map(([x, z, a]) => chair(x, z, a, 0)), chair(3.35, 0.12, -Math.PI / 2 + 0.3, 0)), { ...timber, c: '#5c432d' }));
  // A hat on every chair, and no two of them would have been seen with each other.
  const hat = (k: number): Poly => join(loft([{ y: 0, r: 0.24 + (k % 2) * 0.06 }, { y: 0.03, r: 0.23 + (k % 2) * 0.06 }], { n: d ? 6 : 10 }), loft([{ y: 0.03, r: 0.13 }, { y: 0.14 + k * 0.035, r: 0.12 - (k === 3 ? 0.05 : 0) }], { n: d ? 5 : 9 })); const felt = ['#3a3230', '#5a4a34', '#6b2f2a', '#3f4a3a', '#77694a'];
  seats.forEach(([x, z, a], k) => out.push(part(xf(hat(k), { p: [x + (a ? -0.2 : 0.2), 1.14, z + (a ? 0.2 : -0.2)], r: [0.12, 0, 0.2 * (k % 2 ? 1 : -1)] }), { c: felt[k]!, v: 0.05, surf: 'cloth' })));
  if (!d) out.push(part(join(...[...seats, [2.45, 0, 0] as const].map(([x, z]) => xf(loft([{ y: 0, r: 0.13 }, { y: 0.03, r: 0.17 }], { n: 9 }), { p: [x > 2.2 ? x : x * 0.98, 0.91, z * 0.42] })), ...seats.map(([x, z]) => xf(loft([{ y: 0, r: 0.05 }, { y: 0.15, r: 0.06 }], { n: 6 }), { p: [x + 0.26, 0.91, z * 0.3] }))), { c: '#a89c84', v: 0.05, top: 0.15 }), part(xf(heap(6, 20, 0.24, 0.98, 1), { p: [0.5, 0, 0] }), apple), part(join(...[-1.5, 1.4].map((x) => xf(loft([{ y: 0, r: 0.045 }, { y: 0.22, r: 0.035 }], { n: 5 }), { p: [x, 0.91, 0.02] }))), { c: PAL.cream, v: 0.03 }), part(join(...[-1.5, 1.4].map((x) => xf(loft([{ y: 0, r: 0.03 }, { y: 0.12, r: 0.004 }], { n: 4 }), { p: [x, 1.13, 0.02] }))), { c: '#ffc860', glow: 1.3, v: 0, surf: 'none' }));
  return out;
}
/** The press: a screw as thick as a man, and a stone trough that has been red for sixty years. */
export function ciderPress(_v: number, d: Detail): Prop {
  const s = stone(1.4, '#8f8671', '#6b6353'), out: Prop = [part(join(block(3.0, 0.5, 2.3, { y0: -0.2, bev: 0.05 }), xf(loft([{ y: 0.3, r: 1.02 }, { y: 0.62, r: 1.08 }, { y: 0.6, r: 0.9 }], { n: d ? 8 : 14 }), {})), s), part(xf(loft([{ y: 0.5, r: 0.9 }, { y: 0.52, r: 0.88 }], { n: 12 }), {}), { c: '#6e2a20', v: 0.06, top: 0.3, surf: 'none' })];
  out.push(part(join(...[-1, 1].map((x) => xf(block(0.34, 3.9, 0.36, { y0: 0.1 }), { p: [x * 1.25, 0, 0] })), xf(block(3.3, 0.46, 0.5, { bev: 0.04 }), { p: [0, 3.55, 0] }), xf(block(2.2, 0.26, 0.42), { p: [0, 1.62, 0] }), ...(d ? [] : [-1, 1].map((x) => xf(block(0.18, 0.9, 0.2), { p: [x * 0.98, 3.15, 0], r: [0, 0, x * 0.8] })))), timber));
  const turns = d ? 5 : 11; out.push(part(join(...Array.from({ length: turns }, (_, i) => xf(loft([{ y: 0, r: 0.15 }, { y: 1.9 / turns / 2, r: 0.2 }, { y: 1.9 / turns, r: 0.15 }], { n: d ? 6 : 9 }), { p: [0, 1.75 + (i * 1.9) / turns, 0] }))), { ...plank, c: '#7d5f3e' }), part(xf(block(2.9, 0.11, 0.13), { p: [0.3, 2.2, 0.0], r: [0, 0.62, 0.03] }), plank));
  // The cheese: straw and pulp in layers.
  out.push(part(join(...[0, 1, 2, 3].map((i) => xf(block(1.15, 0.18, 1.1, { bev: 0.04 }), { p: [0, 0.68 + i * 0.22, 0], r: [0, i * 0.12, 0] }))), { c: (f) => (f.g % 2 ? '#a8895a' : '#7c4a30'), v: 0.1, surf: 'thatch' }));
  if (!d) out.push(...basket(d).map((q) => part(xf(q.poly, { p: [1.9, 0, 0.9] }), q.paint)), ...basket(d).map((q) => part(xf(q.poly, { p: [1.6, 0, 1.45] }), q.paint)));
  return out;
}
/** What was his, on a post before his tree: a coat, a hat, a pair of boots, and his name cut into a board. */
export function husbandPost(v: number, d: Detail): Prop {
  const coat = ['#4a4038', '#36424a', '#5a3230', '#4c4f3a', '#3f3546'][v]!, hat = ['#2f2825', '#5a4a34', '#28282c', '#5b5338', '#4a2f2a'][v]!, out: Prop = [part(join(xf(block(0.1, 2.15, 0.1, { y0: -0.3 }), {}), xf(block(0.95, 0.08, 0.08), { p: [0, 1.5, 0] })), timber)];
  out.push(part(xf(cloth({ w0: 0.86, w1: 1.0, len: 1.05 + (v % 3) * 0.12, cols: 4, rows: 4, thick: 0.1, hem: (u) => 0.06 * Math.sin(u * 5 + v) }), { p: [0, 1.52, 0.03] }), { c: coat, v: 0.08, surf: 'cloth', sway: (_x, y) => Math.max(0, 1.5 - y) * 0.06 }), part(xf(join(loft([{ y: 0, r: 0.24 + (v % 2) * 0.07 }, { y: 0.03, r: 0.23 + (v % 2) * 0.07 }], { n: d ? 6 : 10 }), loft([{ y: 0.03, r: 0.14 }, { y: 0.16 + (v === 2 ? 0.2 : 0), r: v === 2 ? 0.14 : 0.11 }], { n: d ? 5 : 9 })), { p: [0, 1.84, 0], r: [0.08, 0, v % 2 ? 0.14 : -0.1] }), { c: hat, v: 0.05, surf: 'cloth' }));
  if (!d) out.push(part(xf(block(0.62, 0.26, 0.05), { p: [0, 0.42, 0.12], r: [-0.16, 0, v % 2 ? 0.05 : -0.06] }), { c: '#8a7350', v: 0.06, surf: 'timber' }), part(join(...[-0.12, 0.13].map((x) => xf(join(loft([{ y: 0, rx: 0.08, rz: 0.15, z: 0.06 }, { y: 0.1, rx: 0.075, rz: 0.1 }, { y: 0.34, r: 0.085 }], { n: 7 })), { p: [x + 0.42, 0, 0.16 + x * 0.3], r: [0, x * 2, 0] }))), { c: '#3b2d22', v: 0.06 }));
  return out;
}
/** This year's, and nobody to eat them. */
export function appleHeap(v: number, d: Detail): Prop {
  const r = mulberry32(v + 21), out: Prop = [part(d ? xf(rock(r, 0.8, { detail: 1, cuts: 0, rough: 0.05, squash: [1, 0.55, 1] }), { p: [0, 0.12, 0] }) : join(xf(rock(r, 0.72, { detail: 2, cuts: 0, rough: 0.05, squash: [1, 0.55, 1] }), { p: [0, 0.08, 0] }), ...Array.from({ length: 60 }, (_, i) => { const t = i / 60, a = i * 2.4, q = 0.92 * Math.sqrt(1 - t); return xf(rock(r, 0.085, { detail: 0, cuts: 0 }), { p: [Math.sin(a) * q, 0.06 + t * 0.46, Math.cos(a) * q] }); }), ...Array.from({ length: 9 }, () => { const a = r() * TAU, q = 1 + r() * 0.7; return xf(rock(r, 0.08, { detail: 0, cuts: 0 }), { p: [Math.sin(a) * q, 0.05, Math.cos(a) * q] }); })), apple)];
  if (v) out.push(part(xf(join(block(0.5, 0.05, 0.36), xf(block(0.05, 1.3, 0.05, { y0: 0 }), { p: [0, 0, -0.16] })), { p: [0.5, 0.42, 0.3], r: [0.9, 0.6, 0.2] }), plank));
  return out;
}
