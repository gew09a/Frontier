import { mulberry32 } from '@frontier/shared';
import { cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';
import { horn } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { FOLK_RIG } from '../npcs.ts';

/** Costume pieces for the peoples of the Aldermark: what does not come off the peg in Briarvale. */

/** The townsfolk's frame without their lantern, plus whatever this one carries. */
export const personRig = (more: readonly ExtraBone[] = [], o: Partial<RigSpec> = {}): RigSpec => ({ ...FOLK_RIG, ...o, extras: [...FOLK_RIG.extras!.filter((e) => e.name !== 'lamp'), ...more] });
/** Hanging strip on one or two bones. */
export const strip = (name: string, parent: string, pos: V3, o: { stiff?: number; back?: number; lift?: number; side?: number; flutter?: number; max?: number } = {}): ExtraBone => ({ name, parent, pos, drive: { k: 'cloth', stiff: o.stiff ?? 26, lift: o.lift ?? 0.09, back: o.back ?? 0.05, min: -0.35, max: o.max ?? 1.2, side: o.side ?? 0, flutter: o.flutter ?? 1.6 } });

/** A row of blades hanging round the body: reed mats, straw, grass, long feathers. */
export function fringe(n: number, y: number, r: readonly [number, number], len: number, w: number, o: { from?: number; to?: number; flare?: number; seed?: number; z?: number; rag?: number; flat?: number } = {}): Poly {
  const q = mulberry32(o.seed ?? 3), a0 = o.from ?? 0, a1 = o.to ?? Math.PI * 2, full = a1 - a0 > 6.2, fl = o.flare ?? 0.16;
  return join(...Array.from({ length: n }, (_, i) => {
    const a = a0 + (a1 - a0) * (full ? i / n : i / (n - 1)) + (q() - 0.5) * 0.1, l = len * (1 + (q() - 0.5) * (o.rag ?? 0.5)), s = Math.sin(a), c = Math.cos(a), at = (k: number, d: number): V3 => [s * (r[0] + d), y - l * k, c * (r[1] + d) + (o.z ?? 0)];
    return tube([at(0, 0), at(0.5, fl * 0.6), at(1, fl)], [w * 0.7, w, 0.004], 4, o.flat ?? 0.5);
  }));
}
/** Straw or stuffing bursting out of a cuff that ends at y = 0. */
export const burst = (n: number, r: number, len: number, w: number, seed = 1, down = 1): Poly => { const q = mulberry32(seed); return join(...Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + q() * 0.5, s = Math.sin(a), c = Math.cos(a), l = len * (0.7 + q() * 0.6); return horn([[s * r * 0.6, 0.02 * down, c * r * 0.6], [s * r * 1.15, -l * 0.5 * down, c * r * 1.15], [s * r * (1.3 + q() * 0.5), -l * down, c * r * (1.3 + q() * 0.5)]], w, 3); })); };
/** Coat tails, skirts, aprons: a panel facing `yaw`, hung from its own bone. */
export const panel = (w0: number, w1: number, len: number, yaw: number, o: { hem?: number; pleat?: number; curl?: number; cols?: number; rows?: number; seed?: number; flare?: number } = {}): Poly =>
  xf(cloth({ w0, w1, len, cols: o.cols ?? 5, rows: o.rows ?? 5, thick: 0.022, curl: o.curl ?? 0.06, flare: o.flare ?? 0.05, pleat: o.pleat ?? 0.01, hem: (u) => (o.hem ?? 0.04) * Math.sin(u * 8 + (o.seed ?? 1)) }), { r: [0, yaw, 0] });
/** Beads, teeth, coins on a string from shoulder to shoulder. */
export const necklace = (n: number, drop: number, r: number, o: { x?: number; y?: number; z?: number; long?: number } = {}): Poly => join(...Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * 2 - 1; return xf(rock(mulberry32(i + 1), r, { detail: 0, cuts: 0, rough: 0.1, squash: [0.8, o.long ?? 1, 0.7] }), { p: [u * (o.x ?? 0.14), (o.y ?? 0.24) - drop * (1 - u * u), (o.z ?? 0.17) - u * u * 0.07] }); }));
/** Tail for upright folk: links on their own bones, thick at the root. */
export const tailBones = (n: number, at: V3, len: number, o: { back?: number; stiff?: number; wag?: number } = {}): ExtraBone[] => Array.from({ length: n }, (_, i): ExtraBone => ({ name: `tail${i}`, parent: i === 0 ? 'hips' : `tail${i - 1}`, pos: [at[0], at[1] - i * len, at[2]], drive: { k: 'cloth', stiff: (o.stiff ?? 60) - i * 7, lift: i === 0 ? 0.05 : -0.015, back: i === 0 ? o.back ?? 0.85 : 0.14, min: i === 0 ? 0.35 : -0.5, max: i === 0 ? 1.5 : 0.8, flutter: 0.5, wag: (o.wag ?? 0.12) * (1 + i * 0.35) } }));
export function tailParts(b: Body, n: number, len: number, r0: number, r1: number, paint: Paint, o: { fin?: Paint; tip?: Paint } = {}): void {
  for (let i = 0; i < n; i++) {
    const a = r0 + ((r1 - r0) * i) / n, c = r0 + ((r1 - r0) * (i + 1)) / n, last = i === n - 1;
    b.part(`tail${i}`, loft([{ y: -len * (last ? 1.15 : 1.06), r: last ? 0.006 : c * 0.9 }, { y: -len * 0.5, rx: (a + c) * 0.5, rz: (a + c) * 0.52 }, { y: 0.04, rx: a, rz: a * 1.02 }], { n: 7 }), last && o.tip ? o.tip : paint);
    if (o.fin) b.part(`tail${i}`, join(...[0.15, 0.5, 0.85].map((t) => horn([[0, -len * t, -a * 0.8], [0, -len * t - 0.03, -a * 1.5], [0, -len * t - 0.09, -a * 1.9]], a * 0.42, 4))), o.fin);
  }
}
