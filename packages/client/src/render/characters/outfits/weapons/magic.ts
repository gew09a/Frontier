import { mulberry32 } from '@frontier/shared';
import { block, buckle, feather, jewel, join, loft, plaque, rock, stud, tube, warp, xf, type Poly, type V3 } from '../kit.ts';
import { HEAD_OF_STAFF } from '../frames.ts';
import { toGrip } from '../../body.ts';
import { cloth_, gem_, hide_, mix } from '../palettes.ts';
import type { Piece, Tailor } from '../types.ts';
import { blaze_, cord_, gold_, grip, iron_, letters, light_, oak, right, ring, shaft, steel_, wood_, wrap_ } from './forms.ts';

/** Staves, wands, and what goes with a wand. */

export const staff = (build: (b: Tailor) => void): Piece => ({ home: 'mage', reach: { muzzle: { bone: 'handR', at: [0, 0, 1.02] }, glows: ['glowS', 'glowL'] }, build: (b) => b.own(() => build(b)) });
/** On the joint that floats: it turns and bobs by itself. Drawn round the origin. */
export const afloat = (b: Tailor, p: Poly, paint: Parameters<Tailor['part']>[2]): void => b.part('gem', toGrip(p), paint);
/** The broad side of a staff's head looks ahead and behind, where people are. */
export const face = (b: Tailor, p: Poly, paint: Parameters<Tailor['part']>[2]): void => right(b, xf(p, { r: [0, Math.PI / 2, 0] }), paint);
const H = HEAD_OF_STAFF;
export const root = (path: V3[], r: number): Poly => tube(path, path.map((_, i) => r * Math.max(0.12, 1 - (i / (path.length - 1)) ** 1.4)), 5);
const hoop = (r: number, t: number, o: { n?: number; from?: number; to?: number; flat?: number } = {}): Poly => { const n = o.n ?? 12, a = o.from ?? 0, c = o.to ?? Math.PI * 2; return tube(Array.from({ length: n + 1 }, (_, i): V3 => { const q = a + ((c - a) * i) / n; return [Math.cos(q) * r, 0, Math.sin(q) * r]; }), [t], 4, o.flat ?? 1); };

export const staves: readonly Piece[] = [
  staff((b) => { const w = { ...wood_(b.pal), v: 0.14 }; right(b, tube([[0, -0.98, 0], [0.02, -0.5, 0.01], [-0.012, 0, 0], [0.022, 0.46, -0.01], [-0.01, 0.8, 0], [-0.05, 0.94, 0], [-0.13, 0.99, 0], [-0.18, 0.93, 0]], [0.02, 0.026, 0.027, 0.028, 0.034, 0.038, 0.036, 0.026], 6), w); right(b, join(xf(rock(mulberry32(3), 0.036, { detail: 0, cuts: 0 }), { p: [0.03, 0.36, 0.01] }), xf(rock(mulberry32(4), 0.034, { detail: 0, cuts: 0 }), { p: [-0.005, -0.3, 0.015] })), w); grip(b, right, -0.08, 0.1, 0.03, cord_(b.pal)); }),
  staff((b) => {
    const w = wood_(b.pal); right(b, shaft(-0.94, 0.8, 0.026), w); right(b, loft([{ y: -1.0, r: 0.012 }, { y: -0.96, r: 0.032 }, { y: -0.86, r: 0.031 }], { n: 6 }), iron_(b.pal));
    // A knot of roots on top, as it came out of the ground.
    right(b, join(root([[0, 0.72, 0], [0.075, 0.84, 0.03], [0.055, 0.98, 0.05], [-0.03, 1.05, 0.02]], 0.03), root([[0, 0.72, 0], [-0.075, 0.82, 0.0], [-0.09, 0.95, -0.03], [-0.01, 1.05, -0.05]], 0.03), root([[0, 0.72, 0], [0.01, 0.84, -0.075], [0.055, 0.96, -0.07], [0.055, 1.04, 0.0]], 0.028), xf(rock(mulberry32(5), 0.055, { detail: 0, cuts: 0 }), { p: [0, 0.76, 0] })), w); grip(b, right, -0.1, 0.12, 0.028, wrap_(b.pal));
  }),
  staff((b) => {
    const w = wood_(b.pal); right(b, shaft(-0.94, 0.72, 0.027), w); for (const s of [-1, 1]) face(b, xf(root([[0, 0.68, 0], [0.09, 0.8, 0], [0.13, 0.94, 0.01], [0.105, 1.08, 0.0], [0.06, 1.17, 0]], 0.036), { s: [s, 1, 1] }), w); right(b, xf(rock(mulberry32(9), 0.082, { detail: 1, cuts: 5, squash: [0.95, 1.15, 0.8] }), { p: [0, 0.93, 0] }), { c: mix(b.pal.gem, '#4b4450', 0.35), glow: 0.32, v: 0.12 }); face(b, join(tube([[-0.13, 0.86, 0.02], [0, 0.9, 0.08], [0.13, 0.86, 0.02]], [0.01], 4), tube([[-0.13, 0.98, -0.02], [0, 0.95, -0.08], [0.13, 0.98, -0.02]], [0.01], 4)), cord_(b.pal)); right(b, join(ring(0.7, 0.042, 0.05), ring(0.18, 0.036, 0.03), ring(-0.14, 0.036, 0.03)), gold_(b.pal)); right(b, loft([{ y: -1.0, r: 0.012 }, { y: -0.95, r: 0.036 }, { y: -0.84, r: 0.033 }], { n: 6 }), gold_(b.pal));
  }),
  staff((b) => {
    // Crescent, points up, a cut stone hanging in it.
    right(b, shaft(-0.94, 0.74, 0.027), wood_(b.pal)); const m: V3[] = Array.from({ length: 11 }, (_, i): V3 => { const a = -2.35 + (i / 10) * 4.7 + Math.PI; return [Math.sin(a) * 0.17, H + 0.02 + Math.cos(a) * 0.17, 0]; }); face(b, tube(m, [0.004, 0.014, 0.022, 0.029, 0.034, 0.036, 0.034, 0.029, 0.022, 0.014, 0.004], 6, 0.8), gold_(b.pal)); right(b, loft([{ y: 0.68, r: 0.032 }, { y: 0.72, r: 0.056 }, { y: 0.76, r: 0.05 }, { y: 0.82, r: 0.03 }], { n: 8 }), gold_(b.pal)); right(b, join(ring(0.6, 0.034, 0.02), ring(0.2, 0.036, 0.026), ring(-0.16, 0.036, 0.026)), gold_(b.pal)); afloat(b, jewel(0.068, 1.6), gem_(b.pal, 1)); face(b, join(...[-1, 1].map((s) => xf(jewel(0.02, 1.6), { p: [s * 0.118, H - 0.16, 0] }))), gem_(b.pal)); grip(b, right, -0.14, 0.18, 0.029, hide_(b.pal.main), gold_(b.pal)); right(b, loft([{ y: -1.01, r: 0.01 }, { y: -0.95, r: 0.038 }, { y: -0.82, r: 0.034 }], { n: 7 }), gold_(b.pal));
  }),
  staff((b) => {
    right(b, shaft(-0.94, 0.72, 0.027), { ...wood_(b.pal), c: mix(oak(b.pal), b.pal.dark, 0.6) }); for (const i of [0, 1, 2]) right(b, xf(tube([[0.02, 0.7, 0], [0.075, 0.77, 0], [0.09, 0.84, 0], [0.05, 0.9, 0]], [0.022, 0.024, 0.018, 0.003], 5), { r: [0, i * 2.094, 0] }), steel_(b.pal));
    // Two rings of runes at odds with each other, the stone between them.
    right(b, xf(hoop(0.15, 0.017, { flat: 1.6 }), { r: [0.5, 0, 1.3], p: [0, H + 0.02, 0] }), steel_(b.pal)); right(b, xf(hoop(0.195, 0.015, { flat: 1.6 }), { r: [-0.75, 0, 1.25], p: [0, H + 0.02, 0] }), steel_(b.pal)); right(b, join(...Array.from({ length: 8 }, (_, i) => xf(xf(xf(letters(0, 0, 1, 0.0, 0.95), { p: [0, 0, 0.21] }), { r: [0, i * 0.785, 0] }), { r: [-0.75, 0, 1.25], p: [0, H + 0.02, 0] }))), blaze_(b.pal)); afloat(b, rock(mulberry32(13), 0.072, { detail: 1, cuts: 6, squash: [0.9, 1.3, 0.9], depth: 0.6 }), blaze_(b.pal)); right(b, join(...[0.62, 0.55, 0.48].map((y) => ring(y, 0.034, 0.016))), light_(b.pal)); right(b, join(ring(0.7, 0.045, 0.05), ring(-0.9, 0.038, 0.1)), steel_(b.pal)); grip(b, right, -0.14, 0.18, 0.029, hide_(b.pal.dark), light_(b.pal, 0.8));
  }),
  staff((b) => {
    // Wings held up round a star.
    right(b, shaft(-0.94, 0.72, 0.027), { c: b.pal.metalDark, top: 0.15 }); for (const s of [-1, 1]) face(b, xf(join(...[0, 1, 2, 3].map((i) => xf(warp(feather(0.42 - i * 0.07, 0.072, 0), (x, y, z) => [x - (y * y) * 1.1 + 0.02, y, z * 1.8]), { r: [0, 0, -(0.62 + i * 0.36)], p: [0.02, 0.74 - i * 0.012, 0] }))), { s: [s, 1, 1] }), gold_(b.pal)); right(b, loft([{ y: 0.64, r: 0.03 }, { y: 0.7, r: 0.062 }, { y: 0.75, r: 0.055 }, { y: 0.8, r: 0.02 }], { n: 8 }), gold_(b.pal)); afloat(b, join(rock(mulberry32(17), 0.06, { detail: 1, cuts: 0, rough: 0.04 }), ...Array.from({ length: 6 }, (_, i) => xf(xf(jewel(0.022, 3.2), { p: [0, 0.095, 0] }), { r: [i < 4 ? 0 : i === 4 ? 1.571 : -1.571, 0, i < 4 ? i * 1.571 : 0] }))), blaze_(b.pal)); right(b, join(...[0, 1, 2].map((i) => xf(jewel(0.018, 2.4), { p: [Math.sin(i * 2.09) * 0.03, H + 0.3 + i * 0.05, Math.cos(i * 2.09) * 0.03] }))), blaze_(b.pal)); right(b, join(ring(0.58, 0.036, 0.03), ring(0.21, 0.038, 0.035), ring(-0.17, 0.038, 0.035), ring(-0.9, 0.042, 0.12)), gold_(b.pal)); right(b, join(...[0.52, 0.44].map((y) => ring(y, 0.032, 0.014))), light_(b.pal)); grip(b, right, -0.15, 0.19, 0.029, hide_(b.pal.main), gold_(b.pal)); right(b, xf(jewel(0.024, 1.8), { p: [0, -1.0, 0] }), blaze_(b.pal));
  }),
];

const wand = (len: number, build: (b: Tailor) => void): Piece => ({ home: 'mage', reach: { muzzle: { bone: 'handR', at: [0, 0, len] } }, build: (b) => b.own(() => build(b)) });
export const wands: readonly Piece[] = [
  wand(0.42, (b) => right(b, tube([[0, -0.12, 0], [0.012, 0.04, 0], [-0.008, 0.2, 0.004], [0.012, 0.32, 0], [0, 0.42, 0]], [0.018, 0.019, 0.016, 0.014, 0.007], 5), { ...wood_(b.pal), v: 0.14 })),
  wand(0.46, (b) => { right(b, loft([{ y: -0.14, r: 0.02 }, { y: -0.11, r: 0.027 }, { y: -0.04, r: 0.02 }, { y: 0.07, r: 0.024 }, { y: 0.1, r: 0.017 }, { y: 0.4, r: 0.012 }], { n: 6 }), wood_(b.pal)); right(b, loft([{ y: 0.38, r: 0.015 }, { y: 0.4, r: 0.022 }, { y: 0.46, r: 0.006 }], { n: 6 }), gold_(b.pal)); }),
  wand(0.5, (b) => { const tw = (o: number, r: number): Poly => tube(Array.from({ length: 9 }, (_, i): V3 => [Math.sin(i * 0.85 + o) * 0.014, 0.06 + i * 0.043, Math.cos(i * 0.85 + o) * 0.014]), Array.from({ length: 9 }, (_, i) => r * (1 - i * 0.06)), 4); right(b, tw(0, 0.016), wood_(b.pal)); right(b, tw(Math.PI, 0.016), { ...wood_(b.pal), c: mix(oak(b.pal), '#e0c79a', 0.45) }); grip(b, right, -0.14, 0.06, 0.022, wrap_(b.pal)); right(b, join(ring(0.06, 0.03, 0.02), ring(0.41, 0.022, 0.018)), gold_(b.pal)); right(b, xf(jewel(0.024, 1.4), { p: [0, 0.46, 0] }), gem_(b.pal)); }),
  wand(0.54, (b) => { right(b, loft([{ y: 0.05, r: 0.024 }, { y: 0.2, r: 0.015 }, { y: 0.24, r: 0.021 }, { y: 0.28, r: 0.014 }, { y: 0.42, r: 0.013 }], { n: 6 }), { c: b.pal.pale, v: 0.05 }); grip(b, right, -0.14, 0.05, 0.022, hide_(b.pal.main), gold_(b.pal)); right(b, join(...[0, 1, 2, 3].map((i) => xf(tube([[0.012, 0.4, 0], [0.046, 0.44, 0], [0.044, 0.5, 0], [0.016, 0.545, 0]], [0.01, 0.011, 0.009, 0.002], 4), { r: [0, i * 1.571, 0] }))), gold_(b.pal)); right(b, xf(jewel(0.034, 1.25), { p: [0, 0.49, 0] }), gem_(b.pal, 1)); right(b, join(ring(0.055, 0.032, 0.022), xf(stud(0.02), { r: [Math.PI / 2, 0, 0], p: [0, -0.15, 0] })), gold_(b.pal)); }),
  wand(0.56, (b) => { right(b, loft([{ y: 0.05, r: 0.018 }, { y: 0.44, r: 0.013 }], { n: 6 }), steel_(b.pal)); right(b, join(...([[0.2, 0.052, 0.3], [0.3, 0.064, -0.35], [0.4, 0.05, 0.2]] as const).map(([y, r, t]) => xf(hoop(r, 0.009, { n: 9 }), { p: [0, y, 0], r: [t, 0, t] }))), light_(b.pal)); right(b, xf(jewel(0.03, 1.8), { p: [0, 0.52, 0] }), blaze_(b.pal)); grip(b, right, -0.14, 0.05, 0.022, hide_(b.pal.dark), light_(b.pal, 0.8)); right(b, ring(0.06, 0.03, 0.025), steel_(b.pal)); }),
  wand(0.6, (b) => { grip(b, right, -0.15, 0.06, 0.023, hide_(b.pal.main), gold_(b.pal)); right(b, join(loft([{ y: 0.05, r: 0.026 }, { y: 0.08, r: 0.044 }, { y: 0.12, r: 0.02 }], { n: 7 }), ...[0, 1, 2].map((i) => xf(tube([[0.03, 0.08, 0], [0.066, 0.13, 0], [0.05, 0.2, 0]], [0.013, 0.012, 0.002], 4), { r: [0, i * 2.094, 0] }))), gold_(b.pal)); right(b, join(xf(jewel(0.03, 3.0), { p: [0, 0.27, 0] }), xf(jewel(0.024, 2.8), { p: [0.02, 0.4, 0.012], r: [0, 0, 0.2] }), xf(jewel(0.019, 3.0), { p: [-0.012, 0.52, -0.008], r: [0, 0, -0.15] })), blaze_(b.pal)); right(b, xf(jewel(0.018, 1.2), { p: [0, -0.18, 0] }), blaze_(b.pal)); }),
];

// ── In the left hand ────────────────────────────────────────────────────────────

export const off = (build: (b: Tailor) => void): Piece => ({ home: 'mage', build: (b) => b.own(() => build(b)) });
const orb = (b: Tailor, p: Poly, paint: Parameters<Tailor['part']>[2]): void => b.part('orb', p, paint);
export const orbs: readonly Piece[] = [
  // A river stone. It lies in the hand and does nothing.
  off((b) => { b.part('handL', xf(rock(mulberry32(2), 0.088, { detail: 1, cuts: 0, rough: 0.05, squash: [1.05, 0.82, 0.95] }), { p: [0, 0.135, 0.01] }), { c: mix(b.pal.metal, '#8e8a7c', 0.5), v: 0.08 }); b.part('handL', join(xf(hoop(0.088, 0.009, { n: 9 }), { p: [0, 0.135, 0.01], r: [0, 0, 0.3] }), tube([[0.04, 0.09, 0.06], [0.05, -0.02, 0.09], [0.04, -0.1, 0.08]], [0.008, 0.008, 0.01], 4)), cord_(b.pal)); }),
  off((b) => { b.part('handL', xf(rock(mulberry32(3), 0.082, { detail: 1, cuts: 0, rough: 0.0 }), { p: [0, 0.15, 0.01] }), { c: mix(b.pal.trim, '#9fb4b4', 0.6), v: 0.03, glow: 0.18 }); b.part('handL', xf(loft([{ y: 0.05, r: 0.045 }, { y: 0.1, r: 0.078 }, { y: 0.135, r: 0.088 }], { n: 9, capTop: false }), { p: [0, 0, 0.01] }), hide_(b.pal.hide)); }),
  off((b) => { orb(b, rock(mulberry32(4), 0.088, { detail: 1, cuts: 0, rough: 0.0 }), { c: b.pal.gem, v: 0.05, glow: 0.4 }); orb(b, xf(hoop(0.112, 0.012), { r: [0.2, 0, 0.25] }), gold_(b.pal)); orb(b, join(...[0, 1, 2].map((i) => xf(stud(0.016), { p: [Math.sin(i * 2.09) * 0.118, Math.sin(i * 2.09) * 0.028, Math.cos(i * 2.09) * 0.118], r: [0, i * 2.09, 0] }))), gold_(b.pal)); }),
  off((b) => { orb(b, rock(mulberry32(5), 0.1, { detail: 1, cuts: 9, rough: 0.0, depth: 0.7 }), gem_(b.pal, 1)); orb(b, join(...[0, 1, 2, 3, 4].map((i) => xf(tube([[0.02, -0.13, 0], [0.075, -0.1, 0], [0.108, -0.02, 0], [0.09, 0.05, 0]], [0.016, 0.015, 0.012, 0.004], 4), { r: [0, i * 1.257, 0] })), loft([{ y: -0.17, r: 0.014 }, { y: -0.14, r: 0.034 }, { y: -0.115, r: 0.028 }], { n: 7 })), gold_(b.pal)); }),
  off((b) => { orb(b, rock(mulberry32(6), 0.092, { detail: 1, cuts: 0, rough: 0.0 }), { c: b.pal.dark, v: 0.05 }); orb(b, xf(hoop(0.128, 0.014, { flat: 2.2 }), { r: [0.35, 0, 0.3] }), steel_(b.pal)); orb(b, join(...Array.from({ length: 8 }, (_, i) => xf(xf(xf(letters(0, 0, 1, 0, 0.8), { p: [0, 0, 0.138] }), { r: [0, i * 0.785, 0] }), { r: [0.35, 0, 0.3] }))), blaze_(b.pal)); orb(b, join(...[0, 1, 2, 3, 4, 5].map((i) => xf(xf(plaque(0.02, 0.03, 0.004), { p: [0, 0, 0.09] }), { r: [(i % 3) * 0.8 - 0.8, i * 1.05, 0] }))), blaze_(b.pal)); }),
  off((b) => { orb(b, rock(mulberry32(7), 0.082, { detail: 1, cuts: 0, rough: 0.1 }), blaze_(b.pal)); orb(b, join(...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, y = (i / 8) * 1.6 - 0.8, r = Math.sqrt(1 - y * y * 0.8); return xf(jewel(0.018 + (i % 3) * 0.004, 2.2), { p: [Math.sin(a) * r * 0.155, y * 0.15, Math.cos(a) * r * 0.155], r: [a, 0, y * 1.5] }); })), blaze_(b.pal)); orb(b, join(xf(hoop(0.18, 0.009, { from: 0.3, to: 2.6, n: 7 }), { r: [0.5, 0, 0.4] }), xf(hoop(0.2, 0.009, { from: 3.3, to: 5.6, n: 7 }), { r: [-0.4, 0, -0.5] })), gold_(b.pal)); }),
];

/** Closed book standing in the fist, spine to the palm. */
export const book = (b: Tailor, w: number, h: number, d: number, cover: string, o: { metal?: string; edge?: number } = {}): { at: { p: V3; r: V3 } } => {
  const at = { p: [0.03, 0.1, 0.07] as V3, r: [-0.22, 0.5, 0.12] as V3 };
  b.part('handL', xf(join(xf(block(w, h, 0.02, { bev: 0.005 }), { p: [0, 0, d / 2] }), xf(block(w, h, 0.02, { bev: 0.005 }), { p: [0, 0, -d / 2] }), xf(block(0.02, h, d, { bev: 0.004 }), { p: [-w / 2 + 0.005, 0, 0] })), at), hide_(cover)); b.part('handL', xf(xf(block(w * 0.92, h * 0.92, d * 0.86), { p: [0.004, 0, 0] }), at), cloth_(b.pal.pale, { v: 0.03 }));
  return { at };
};
/** Open book lying on the hand, its pages up. */
const open = (b: Tailor, k: number, lift: number): { at: { p: V3; r: V3 }; leafAt: (s: number, x: number, z: number, y?: number) => V3 } => {
  const at = { p: [0, 0.1 + lift, 0.07] as V3, r: [-0.35, 0.1, 0] as V3 }, W = 0.17 * k, D = 0.25 * k, y = (x: number) => 0.03 * Math.sin(Math.min(1, x / W) * 2.6) + x * 0.1;
  for (const s of [-1, 1]) { b.part('handL', xf(xf(warp(loft([{ y: 0, rx: W / 2, rz: D / 2, sq: 1 }, { y: 0.032, rx: W / 2, rz: D / 2, sq: 1 }], { n: 8 }), (x, q, z) => { const u = x + W / 2; return [u * s, y(u) + q, z]; }), {}), at), { ...cloth_(b.pal.pale, { v: 0.03 }), glow: 0.12 }); b.part('handL', xf(xf(block(W * 1.06, 0.016, D * 1.07), { p: [s * W * 0.52, -0.005, 0], r: [0, 0, s * 0.12] }), at), hide_(b.pal.main)); }
  b.part('handL', xf(block(0.03, 0.03, D * 1.08, { bev: 0.008 }), { ...at, p: [at.p[0], at.p[1] - 0.01, at.p[2]] }), hide_(b.pal.dark));
  return { at, leafAt: (s, x, z, up = 0) => [s * x * k, y(x * k) + 0.036 + up, z * k] };
};
export const tomes: readonly Piece[] = [
  off((b) => { const { at } = book(b, 0.2, 0.26, 0.06, oak(b.pal)); b.part('handL', join(...[-0.06, 0.05].map((y) => xf(xf(block(0.215, 0.016, 0.084), { p: [0, y, 0], r: [0, 0, y * 1.2] }), at))), cord_(b.pal)); b.part('handL', join(...[0.02, -0.03].map((z, i) => xf(xf(block(0.18, 0.05, 0.004), { p: [0.03, 0.13 + i * 0.012, z], r: [0, 0, 0.12 - i * 0.3] }), at))), cloth_(b.pal.pale, { v: 0.1 })); }),
  off((b) => { const { at } = book(b, 0.19, 0.25, 0.066, b.pal.hide); b.part('handL', xf(xf(block(0.034, 0.262, 0.094), { p: [0.05, 0, 0] }), at), hide_(b.pal.hideDark)); b.part('handL', xf(xf(buckle(0.022, 0.026), { p: [0.05, 0, 0.044] }), at), iron_(b.pal)); }),
  off((b) => { const { at } = book(b, 0.22, 0.28, 0.092, b.pal.main); const corner = (sx: number, sy: number, z: number) => xf(xf(block(0.055, 0.055, 0.026, { bev: 0.008 }), { p: [sx * 0.092, sy * 0.122, z] }), at); b.part('handL', join(...[0.047, -0.047].flatMap((z) => [corner(1, 1, z), corner(1, -1, z), corner(-1, 1, z), corner(-1, -1, z)])), gold_(b.pal)); b.part('handL', xf(xf(plaque(0.036, 0.046, 0.016), { p: [0, 0, 0.055] }), at), gold_(b.pal)); }),
  off((b) => { const { at } = book(b, 0.23, 0.3, 0.1, b.pal.main); b.part('handL', join(...[0, 1, 2, 3, 4, 5].flatMap((i) => [xf(xf(hoop(0.019, 0.007, { n: 6 }), { r: [i % 2 ? 1.571 : 0, 0, 0.9], p: [-0.095 + i * 0.038, -0.12 + i * 0.048, 0.07] }), at), xf(xf(hoop(0.019, 0.007, { n: 6 }), { r: [i % 2 ? 1.571 : 0, 0, -0.9], p: [0.095 - i * 0.038, -0.12 + i * 0.048, 0.07] }), at)])), steel_(b.pal)); b.part('handL', xf(xf(plaque(0.05, 0.06, 0.024), { p: [0, 0, 0.062] }), at), gold_(b.pal)); b.part('handL', xf(xf(jewel(0.03, 1.1), { p: [0, 0.004, 0.094] }), at), gem_(b.pal, 1)); b.part('handL', join(...[-0.1, 0.1].map((y) => xf(xf(block(0.03, 0.03, 0.125, { bev: 0.006 }), { p: [0.11, y, 0] }), at))), gold_(b.pal)); }),
  off((b) => { const { at, leafAt } = open(b, 1.05, 0); const line = [-1, 1].flatMap((s) => [0, 1, 2, 3, 4].flatMap((r) => [0, 1, 2].filter((c) => (r * 3 + c + s) % 4 !== 1).map((c) => xf(xf(block(0.028, 0.006, 0.012), { p: leafAt(s, 0.035 + c * 0.045, -0.085 + r * 0.04) }), at)))); b.part('handL', join(...line), blaze_(b.pal)); b.part('handL', xf(xf(join(...[0, 1, 2].map((i) => xf(letters(0, 0, 1, 0, 1), { p: [(i - 1) * 0.07, 0.05 + (i % 2) * 0.045, 0] }))), { p: [0, 0.09, 0] }), at), blaze_(b.pal)); }),
  off((b) => {
    const { at, leafAt } = open(b, 1.2, 0); b.part('handL', join(...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((r) => xf(xf(block(0.11, 0.006, 0.013), { p: leafAt(s, 0.085, -0.075 + r * 0.048) }), at)))), blaze_(b.pal));
    // Pages that got up and left. They keep close.
    const page = xf(warp(block(0.11, 0.15, 0.005), (x, y, z) => [x, y, z + x * x * 5]), { r: [0, 0, 0] }); b.part('orb', join(xf(page, { p: [0.05, 0.1, 0], r: [0.4, 0.6, 0.4] }), xf(page, { p: [-0.09, 0.19, 0.03], r: [-0.3, -0.7, -0.5] }), xf(page, { p: [0.08, 0.29, -0.04], r: [0.2, 1.6, 0.9], s: 0.85 })), { ...cloth_(b.pal.pale), glow: 0.35 }); b.part('orb', join(...[0, 1, 2, 3, 4].map((i) => xf(letters(0, 0, 1, 0, 0.9), { p: [Math.sin(i * 2.2) * 0.12, 0.06 + i * 0.07, Math.cos(i * 2.2) * 0.12], r: [0, i * 2.2, 0] }))), blaze_(b.pal)); b.part('handL', join(...[-1, 1].flatMap((s) => [-1, 1].map((z) => xf(xf(block(0.05, 0.026, 0.05, { bev: 0.006 }), { p: [s * 0.19, 0.012, z * 0.135], r: [0, 0, s * 0.12] }), at)))), gold_(b.pal));
  }),
];
