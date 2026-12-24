import { PAL } from '../materials/palette.ts';
import { block, dome, finely, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import { mulberry32 } from '@frontier/shared';
import type { Body } from './body.ts';

/** Shared anatomy and costume pieces. Authored for the left (+x) side; mirrored for the right. */

/**
 * Chunky mitten fist in grip space: the held shaft runs along z through the middle, knuckles face -y.
 * Built centred on the grip so any weapon angle looks held.
 */
export function fist(b: Body, s: -1 | 1, n: 'R' | 'L', size: number, skin: Paint, plate?: Paint): void {
  const k = size, hand = `hand${n}`;
  b.part(hand, loft([{ y: -k * 0.46, rx: k * 0.34, rz: k * 0.32, sq: 0.3 }, { y: -k * 0.28, rx: k * 0.47, rz: k * 0.44, sq: 0.45 }, { y: k * 0.12, rx: k * 0.46, rz: k * 0.42, sq: 0.4 }, { y: k * 0.42, rx: k * 0.37, rz: k * 0.34, sq: 0.25 }, { y: k * 0.5, rx: k * 0.24, rz: k * 0.22 }], { n: 8 }), skin);
  // Finger rolls: two offset slabs give a knuckle line without modelling digits.
  b.part(hand, xf(loft([{ y: -k * 0.19, rx: k * 0.34, rz: k * 0.36, sq: 0.4 }, { y: -k * 0.08, rx: k * 0.48, rz: k * 0.47, sq: 0.5 }, { y: k * 0.12, rx: k * 0.49, rz: k * 0.47, sq: 0.5 }, { y: k * 0.2, rx: k * 0.42, rz: k * 0.4, sq: 0.4 }], { n: 8 }), { p: [0, -k * 0.34, 0], r: [0, 0, -s * 0.12] }), skin);
  b.part(hand, xf(block(k * 0.3, k * 0.58, k * 0.34, { bev: k * 0.08 }), { p: [-s * k * 0.44, -k * 0.12, k * 0.36], r: [0.5, 0, s * 0.35] }), skin);
  if (plate) b.part(hand, xf(block(k * 1.04, k * 0.62, k * 0.98, { bev: k * 0.12, tx: 0.78, tz: 0.8 }), { p: [0, k * 0.2, 0] }), plate);
}

/** Heavy boot around the ankle joint: sole at y=-ankle, toe forward. */
export function boot(b: Body, n: 'R' | 'L', o: { ankle: number; w: number; len: number; back?: number; upper: Paint; sole: Paint; toe?: Paint; cuff?: Paint; toeUp?: number }): void {
  const a = o.ankle, w = o.w, L = o.len, bk = o.back ?? L * 0.32, mid = (L - bk) / 2, hz = (L + bk) / 2, up = o.toeUp ?? 0;
  const f = `foot${n}`;
  b.part(f, loft([
    { y: -a, rx: w * 1.02, rz: hz, z: mid, sq: 0.55, tz: up }, { y: -a + a * 0.24, rx: w * 1.06, rz: hz * 1.03, z: mid, sq: 0.55, tz: up },
  ], { n: 8 }), o.sole);
  b.part(f, loft([
    { y: -a + a * 0.24, rx: w * 0.98, rz: hz * 0.96, z: mid, sq: 0.5, tz: up }, { y: -a * 0.42, rx: w * 1.0, rz: hz * 0.88, z: mid * 0.86, sq: 0.45, tz: -0.12 },
    { y: -a * 0.02, rx: w * 0.9, rz: hz * 0.6, z: mid * 0.3, sq: 0.35, tz: -0.3 }, { y: a * 0.35, rx: w * 0.82, rz: hz * 0.44, z: 0, sq: 0.2 },
  ], { n: 8 }), o.upper);
  if (o.toe) b.part(f, loft([
    { y: -a + a * 0.26, rx: w * 1.05, rz: hz * 0.46, z: mid + hz * 0.56, sq: 0.55 }, { y: -a * 0.5, rx: w * 0.98, rz: hz * 0.42, z: mid + hz * 0.5, sq: 0.5, tz: -0.3 }, { y: -a * 0.22, rx: w * 0.6, rz: hz * 0.24, z: mid + hz * 0.34, sq: 0.3, tz: -0.4 },
  ], { n: 8 }), o.toe);
  if (o.cuff) b.part(f, loft([{ y: a * 0.16, rx: w * 0.94, rz: hz * 0.52, sq: 0.2 }, { y: a * 0.62, rx: w * 1.08, rz: hz * 0.58, sq: 0.2 }], { n: 8 }), o.cuff);
}

/** What the lid leaves of the round of an eye: all but the top third, seen from +z. */
const BELOW_LID: readonly (readonly [number, number])[] = [14, -24, -58, -90, -122, -156, 166].map((d) => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]);
/**
 * Two eyes that have seen the day: small, close under the brow, never the whole round of them. The lid hangs over the top and
 * its lash is the darkest line in a face; it falls a little to the outside. `at` is the left eye, `turn` how far the face bends away there.
 */
export function gaze(b: Body, at: V3, w: number, paint: Paint, o: { lash: string; lid: Paint; h?: number; turn?: number; white?: string }): void {
  const r = w / 2, h = (o.h ?? w) / 2, still: Paint = { v: 0, line: 0, top: 0, c: o.lash }, cut = h * 0.24;
  for (const s of [-1, 1]) {
    const set = (poly: Poly, x: number, y: number, z: number, roll = 0): Poly => xf(xf(poly, { p: [s * x, y, z], r: [0, 0, s * roll] }), { p: [s * at[0], at[1], at[2]], r: [0, s * (o.turn ?? 0.35), 0] });
    if (o.white) b.part('head', set(finely('plain', () => block(w * 1.5, h * 0.8, 0.006)), 0, -h * 0.3, -0.001, -0.06), { ...still, c: o.white });
    b.part('head', set(finely('plain', () => dome(BELOW_LID.map(([x, y]) => [x * r, y * h] as const), [{ s: 1, z: 0 }, { s: 0.9, z: 0.012 }])), 0, 0, 0), { ...still, ...paint });
    b.part('head', set(finely('plain', () => block(w * 1.7, w * 0.24, 0.02, { tx: 0.9 })), r * 0.12, cut + w * 0.1, 0.004, -0.09), still);
    b.part('head', set(finely('plain', () => block(w * 1.75, w * 0.5, 0.018, { tx: 0.86 })), r * 0.06, cut + w * 0.45, 0.001, -0.07), { ...o.lid, line: 0, v: 0 });
  }
}
/** Broad at the wings, narrow between the eyes. */
export const nose = (w: number, h: number, d: number): Poly => loft([{ y: -h * 0.5, rx: w * 0.34, rz: d * 0.4, z: -d * 0.04 }, { y: -h * 0.3, rx: w * 0.5, rz: d * 0.56, z: d * 0.02 }, { y: h * 0.06, rx: w * 0.35, rz: d * 0.42, z: 0 }, { y: h * 0.5, rx: w * 0.24, rz: d * 0.24, z: -d * 0.12 }], { n: 8 });
/** A shell of flesh, on the side of a head. */
export const ear = (w: number, h: number, d: number): Poly => loft([{ y: -h * 0.5, rx: w * 0.24, rz: d * 0.22, z: d * 0.08 }, { y: -h * 0.1, rx: w * 0.42, rz: d * 0.42, z: d * 0.03 }, { y: h * 0.28, rx: w * 0.5, rz: d * 0.54 }, { y: h * 0.5, rx: w * 0.3, rz: d * 0.34, z: -d * 0.05 }], { n: 8 });

/** Tapered limb segment hanging from the joint. */
export function limb(len: number, r0: number, r1: number, o: { bulge?: number; at?: number; n?: number; zs?: number; over?: number } = {}): Poly {
  const n = o.n ?? 7, at = o.at ?? 0.35, bulge = o.bulge ?? 0.08, zs = o.zs ?? 1.06, ov = o.over ?? 0.03;
  const mid = r0 + (r1 - r0) * at + bulge * r0;
  return loft([
    { y: -len - ov, rx: r1 * 0.85, rz: r1 * 0.85 * zs }, { y: -len * 0.92, rx: r1, rz: r1 * zs },
    { y: -len * at, rx: mid, rz: mid * zs, z: r0 * 0.05 }, { y: 0, rx: r0, rz: r0 * zs }, { y: r0 * 0.6, rx: r0 * 0.55, rz: r0 * 0.55 },
  ], { n });
}

/** Two glowing or glinting wedges. Slanted inner corners read as a glare even at a handful of pixels. */
export function eyes(b: Body, p: V3, gap: number, w: number, h: number, paint: Paint, slant = 0.3): void {
  for (const s of [-1, 1]) b.part('head', xf(block(w, h, 0.02, { bev: h * 0.3, tx: 0.7 }), { p: [p[0] + s * gap, p[1], p[2]], r: [0, s * 0.25, s * slant] }), { v: 0, top: 0, line: 0, ...paint });
}

/** Belt with a proud buckle, centred on the bone. */
export function belt(b: Body, bone: string, y: number, rx: number, rz: number, h: number, strap: Paint, buckle?: Paint, z = 0): void {
  b.part(bone, loft([{ y: y - h / 2, rx, rz, z, sq: 0.25 }, { y: y - h * 0.2, rx: rx * 1.04, rz: rz * 1.04, z, sq: 0.25 }, { y: y + h / 2, rx: rx * 1.0, rz: rz * 1.0, z, sq: 0.25 }], { n: 10 }), strap);
  if (buckle) b.part(bone, xf(dome([[0, -h * 0.85], [h * 0.75, 0], [0, h * 0.85], [-h * 0.75, 0]], [{ s: 1, z: 0 }, { s: 0.95, z: h * 0.25 }, { s: 0.5, z: h * 0.45 }], h * 0.2), { p: [0, y, z + rz * 1.0] }), buckle);
}

/** Curved horn/tusk/claw. `path` is authored for the left side. */
export const horn = (path: readonly V3[], r: number, n = 5): Poly => tube(path, path.map((_, i) => r * (1 - i / (path.length - 1)) ** 0.8), n);

/** The orb that grows in a casting hand or on a staff. Colour and intensity come from the shader state. */
export function castGlow(b: Body, bone: string, r: number, at: V3 = [0, 0, 0]): void {
  const spikes: Poly[] = [];
  for (let i = 0; i < 3; i++) spikes.push(xf(loft([{ y: -r * 1.6, r: 0.001 }, { y: 0, r: r * 0.3 }, { y: r * 1.6, r: 0.001 }], { n: 4 }), { r: [i * 1.05, 0.4 * i, i * 2.1] }));
  b.part(bone, xf(join(rock(mulberry32(7), r, { detail: 1, cuts: 0, rough: 0.04 }), ...spikes), { p: at }), { c: PAL.cream, cast: 1, line: 0, v: 0, top: 0 });
}

/** Rounded buckler/kite/tower outlines, counter-clockwise seen from the front. */
export const OUTLINES = {
  kite: (w: number, h: number): [number, number][] => [[0, -h * 0.56], [w * 0.34, -h * 0.3], [w * 0.5, 0.02 * h], [w * 0.46, h * 0.36], [w * 0.2, h * 0.44], [-w * 0.2, h * 0.44], [-w * 0.46, h * 0.36], [-w * 0.5, 0.02 * h], [-w * 0.34, -h * 0.3]],
  round: (r: number, n = 10): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2 + Math.PI / n; return [Math.cos(a) * r, Math.sin(a) * r]; }),
};
