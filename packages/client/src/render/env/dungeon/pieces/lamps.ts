import { join, loft, tube, warp, xf, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, blaze, dice, flame, rust, wax, type Piece } from './common.ts';

/** Whoever lit these is still here. */
const stick = (h: number, r: number): Poly => loft([{ y: 0, r: r * 1.15 }, { y: h * 0.12, r }, { y: h - 0.02, r: r * 0.94 }, { y: h, r: r * 0.7 }], { n: 9 });
const pool = (r: number): Poly => loft([{ y: 0, r }, { y: 0.02, r: r * 0.8 }], { n: 11 });

/** Candles stuck to the floor in their own wax: a crowd, a few, one. */
function candles(v: number): Prop {
  const q = dice(v + 11), n = [9, 5, 2][v]!, sticks: Poly[] = [], out: Prop = [];
  for (let i = 0; i < n; i++) { const a = i * 2.4 + q() * 0.5, d = Math.sqrt(i / n) * [0.5, 0.32, 0.12][v]!, h = 0.1 + q() * 0.34, r = 0.034 + q() * 0.022, x = Math.sin(a) * d, z = Math.cos(a) * d; sticks.push(xf(stick(h, r), { p: [x, 0, z] }), xf(pool(r * 2.6), { p: [x, 0, z] })); if (q() < 0.86) out.push(flame([x, h, z], 0.75 + q() * 0.35)); }
  return [part(join(...sticks), wax), ...out];
}
function stand(): Prop {
  const cups: readonly V3[] = [[0, 1.72, 0], [0.3, 1.5, 0], [-0.3, 1.5, 0], [0, 1.5, 0.3], [0, 1.5, -0.3]];
  return [
    part(join(loft([{ y: 0.12, r: 0.05 }, { y: 0.16, r: 0.075 }, { y: 0.5, r: 0.03 }, { y: 0.9, r: 0.055 }, { y: 0.95, r: 0.028 }, { y: 1.7, r: 0.026 }], { n: 9 }), ...[0, 1, 2].map((i) => { const a = (i / 3) * TAU; return tube([[0, 0.24, 0], [Math.sin(a) * 0.18, 0.2, Math.cos(a) * 0.18], [Math.sin(a) * 0.32, 0.02, Math.cos(a) * 0.32]], [0.03, 0.03, 0.024], 6); }), ...cups.slice(1).map(([x, y, z]) => tube([[0, 1.16, 0], [x * 0.7, 1.12, z * 0.7], [x, y - 0.04, z]], [0.02, 0.02, 0.02], 5)), ...cups.map((p) => xf(loft([{ y: -0.05, r: 0.03 }, { y: 0, r: 0.08 }, { y: 0.012, r: 0.08 }], { n: 9 }), { p }))), rust),
    part(join(...cups.map((p, i) => xf(stick(0.17 - (i % 3) * 0.03, 0.028), { p }))), wax), ...cups.map(([x, y, z], i) => flame([x, y + 0.17 - (i % 3) * 0.03, z], 0.95)),
  ];
}
const brazier = (): Prop => [part(join(loft([{ y: 0.72, r: 0.2 }, { y: 0.8, r: 0.34 }, { y: 1.05, r: 0.44 }, { y: 1.1, r: 0.46 }], { n: 12, capTop: false }), ...[0, 1, 2].map((i) => { const a = (i / 3) * TAU + 0.3; return tube([[Math.sin(a) * 0.36, 1.02, Math.cos(a) * 0.36], [Math.sin(a) * 0.16, 0.6, Math.cos(a) * 0.16], [Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42]], [0.035, 0.03, 0.035], 6); })), rust), part(xf(loft([{ y: 0, r: 0.4 }, { y: 0.06, r: 0.2 }], { n: 9 }), { p: [0, 0.98, 0] }), { c: '#ff7a2a', glow: 0.8, v: 0.2, surf: 'none' }), ...blaze([0, 1.0, 0], 0.26, 0.62, 21)];
/** In an iron ring on the wall. Its back is at z = 0. */
const torch = (v: number): Prop => [part(join(tube([[0, -0.05, 0.02], [0, -0.1, 0.24], [0, 0.12, 0.34]], [0.03, 0.03, 0.03], 6), xf(loft([{ y: -0.42, r: 0.04 }, { y: 0.3, r: 0.055 }, { y: 0.36, r: 0.09 }, { y: 0.5, r: 0.085 }], { n: 8 }), { r: [0.22, 0, 0], p: [0, 0.02, 0.3] })), { ...rust, c: (f) => (f.y > 0.3 ? '#1e1713' : '#443730') }), ...blaze([0, 0.46, 0.42], 0.07, 0.52, 30 + v)];
const lantern = (): Prop => [part(join(tube([[0, 0.3, 0], [0, 0.42, 0.18], [0, 0.32, 0.34]], [0.022, 0.022, 0.022], 5), ...[0, 1, 2, 3].map((i) => { const a = (i / 4 + 0.125) * TAU; return xf(loft([{ y: -0.22, r: 0.012 }, { y: 0.14, r: 0.012 }], { n: 4 }), { p: [Math.sin(a) * 0.12, 0, 0.34 + Math.cos(a) * 0.12] }); }), xf(loft([{ y: 0.14, r: 0.15 }, { y: 0.24, r: 0.06 }, { y: 0.3, r: 0.02 }], { n: 8 }), { p: [0, 0, 0.34] }), xf(loft([{ y: -0.26, r: 0.13 }, { y: -0.21, r: 0.14 }], { n: 8 }), { p: [0, 0, 0.34] })), rust), part(xf(loft([{ y: -0.2, r: 0.085 }, { y: 0.12, r: 0.085 }], { n: 8 }), { p: [0, 0, 0.34] }), { c: '#e8a24a', glow: 0.55, v: 0.04, surf: 'none' }), flame([0, -0.14, 0.34], 1.1)];
/** An iron wheel on chains, half its candles burnt down. */
function chandelier(): Prop {
  const R = 0.95, q = dice(77), ring = (r: number, t: number): Poly => tube(Array.from({ length: 21 }, (_, i): V3 => { const a = (i / 20) * TAU; return [Math.sin(a) * r, 0, Math.cos(a) * r]; }), Array.from({ length: 21 }, () => t), 6), at = Array.from({ length: 10 }, (_, i): V3 => { const a = (i / 10) * TAU; return [Math.sin(a) * R, 0.05, Math.cos(a) * R]; }), lit = at.filter(() => q() < 0.7);
  return [part(join(ring(R, 0.045), ring(0.34, 0.03), ...[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI; return tube([[Math.sin(a) * R, 0, Math.cos(a) * R], [-Math.sin(a) * R, 0, -Math.cos(a) * R]], [0.025, 0.025], 5); }), ...[0, 1, 2, 3].map((i) => { const a = (i / 4 + 0.125) * TAU; return tube([[Math.sin(a) * R, 0, Math.cos(a) * R], [Math.sin(a) * 0.1, 1.25, Math.cos(a) * 0.1]], [0.018, 0.018], 4); }), tube([[0, 1.2, 0], [0.02, 5, 0]], [0.025, 0.025], 5), ...at.map((p) => xf(loft([{ y: -0.03, r: 0.03 }, { y: 0.01, r: 0.085 }], { n: 8 }), { p }))), rust), part(join(...at.map((p, i) => xf(stick(0.09 + ((i * 7) % 5) * 0.026, 0.036), { p }))), wax), ...lit.map(([x, y, z]) => { const i = at.findIndex((p) => p[0] === x && p[2] === z); return flame([x, y + 0.09 + ((i * 7) % 5) * 0.026, z], 1.15); }), part(warp(join(...at.slice(0, 4).map(([x, , z]) => xf(loft([{ y: -0.28, r: 0.002 }, { y: 0, r: 0.022 }], { n: 5 }), { p: [x * 0.98, -0.02, z * 0.98] }))), (x, y, z) => [x, y, z]), wax)];
}
export const LIGHTS: Readonly<Record<string, Piece>> = { candles: { variants: 3, bake: true, build: candles }, candle_stand: { bake: true, build: stand }, brazier: { bake: true, build: brazier }, torch: { variants: 2, bake: true, build: torch }, lamp: { bake: true, build: lantern }, chandelier: { bake: true, build: chandelier } };
