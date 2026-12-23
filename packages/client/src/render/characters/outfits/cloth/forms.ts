import { boot, fist } from '../../parts.ts';
import { bellyForm, block, chestForm, hipsForm, join, limbForm, loft, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../kit.ts';
import { cloth_ } from '../palettes.ts';
import type { Tailor } from '../types.ts';

/** Robes, by the part. Drawn for the slight frame. */

/** Angle round the body, 0 in front, always positive. */
export const round = (f: Facet): number => Math.abs(Math.atan2(f.x, f.z));
/** Upper half of a robe, belt to throat. */
export function bodice(b: Tailor, g: number, belly: Paint, chest: Paint, o: { n?: number; wide?: number } = {}): void {
  const f = b.home;
  b.part('hips', hipsForm(f, g, { low: 0.08 }), belly); b.part('spine', bellyForm(f, g, { n: o.n }), belly); b.part('chest', chestForm(f, g, { n: o.n ?? 12, sq: 0.12, wide: o.wide ?? 0.008, top: 0.98 }), chest);
}
export function sleeves(b: Tailor, upper: Paint, lower: Paint, g = 0.012): void { const f = b.home; b.both('arm', limbForm(f.rig.upperArm, f.arm + g, f.arm * 0.94 + g), upper); b.both('fore', limbForm(f.rig.foreArm, f.fore + g * 0.8, f.fore * 0.86 + g * 0.5), lower); }
/** Sleeve that opens toward the hand: `open` how wide, `drop` how far its lower edge hangs down behind the wrist. */
export const bell = (open: number, drop: number, o: { from?: number; n?: number; deep?: number } = {}): Poly => {
  const y0 = o.from ?? 0.02;
  return warp(loft([{ y: -0.29, rx: 0.075 + open, rz: 0.08 + open * 1.25, z: -open * 0.55 }, { y: -0.262, rx: 0.075 + open, rz: 0.08 + open * 1.2, z: -open * 0.52 }, { y: -0.13, rx: 0.076 + open * 0.42, rz: 0.08 + open * 0.52, z: -open * 0.2 }, { y: y0, rx: 0.08, rz: 0.082 }], { n: o.n ?? 10 }), (x, y, z) => [x, y - Math.max(0, -z - 0.03) * (drop / (open + 0.05)) * Math.min(1, Math.max(0, (-y - 0.06) / 0.2)), z]);
};
export const mitts = (b: Tailor, skin: Paint, back: Paint | undefined, k = 1): void => b.sides((s, n) => fist(b, s, n, b.home.fist * k, skin, back));
export const shoes = (b: Tailor, o: { upper: Paint; sole: Paint; toe?: Paint; cuff?: Paint; shin?: Paint; curl?: number; top?: number }): void => {
  const { w, len, ankle } = b.home.foot, r = b.home.shin;
  b.sides((_s, n) => boot(b, n, { ankle, w, len, upper: o.upper, sole: o.sole, ...(o.toe ? { toe: o.toe } : {}), ...(o.cuff ? { cuff: o.cuff } : {}), toeUp: o.curl ?? 0.06 }));
  b.both('shin', limbForm(b.home.rig.shin, r, r * 0.8), o.shin ?? o.upper);
};
/** A cape round the shoulders: `out` half widths at its lower edge, `low` how far down the chest it reaches (negative: below the lowest rib). */
export const mantle = (o: { low: number; x: number; z: number; n?: number; dip?: number; back?: number; stand?: number; top?: number; open?: number }): Poly => {
  const t = o.top ?? 0.32, st = o.stand ?? 0, rings = [{ y: o.low, rx: o.x, rz: o.z, z: -0.01 }, { y: o.low + 0.034, rx: o.x - 0.004, rz: o.z - 0.004, z: -0.01 }, { y: 0.2 + st * 0.5, rx: 0.29 + st, rz: 0.212, z: -0.004 }, { y: t, rx: 0.13, rz: 0.122, z: 0 }].map((r) => ({ ...r, ...(o.open === undefined ? {} : { open: o.open }) }));
  return warp(loft(rings, { n: o.n ?? 13, ...(o.open === undefined ? {} : { arc: [o.open, Math.PI * 2 - o.open] as const, thick: 0.02 }) }), (x, y, z) => { const low = Math.min(1, Math.max(0, (t - y) / (t - o.low))); return [x, y - low * (z < 0 ? z * z * (o.back ?? 1.3) : -z * z * 0.6) - low * Math.abs(x) * (o.dip ?? 0), z]; });
};
/** Collar standing behind the head, open in front. */
export const fan = (o: { h: number; w: number; lean?: number; open?: number; n?: number; thick?: number; from?: number }): Poly => { const l = o.lean ?? 0.4, a = o.open ?? 0.75, y = o.from ?? 0.26; return loft([{ y, rx: 0.15, rz: 0.14 }, { y: y + o.h * 0.5, rx: 0.17 + o.w * 0.4, rz: 0.17 + o.w * 0.35, tz: -l * 0.6 }, { y: y + o.h, rx: 0.17 + o.w, rz: 0.18 + o.w * 0.9, tz: -l }], { n: o.n ?? 9, arc: [a, Math.PI * 2 - a], thick: o.thick ?? 0.02 }); };
/** Pulled-up hood. `deep` how far it comes over the face, `tail` how far it hangs behind, `peak` how high it rises. */
export const cowl = (o: { deep?: number; tail?: number; peak?: number; low?: number; wide?: number; n?: number; gape?: number }): Poly => {
  const d = o.deep ?? 0, t = o.tail ?? 0.1, p = o.peak ?? 0, w = o.wide ?? 0, low = o.low ?? -0.06, g = o.gape ?? 1;
  return loft([
    { y: low, rx: 0.2 + w, rz: 0.185 + w, z: -0.024, open: 0.5 * g }, { y: 0.07, rx: 0.186 + w, rz: 0.202 + d * 0.3, z: d * 0.2, open: 0.72 * g }, { y: 0.2, rx: 0.194 + w, rz: 0.226 + d * 0.6, z: 0.008 + d * 0.4, open: 0.62 * g },
    { y: 0.305 + p * 0.3, rx: 0.166 + w * 0.6, rz: 0.232 + d * 0.7, z: 0.004 + d * 0.3, open: 0.32 * g, tz: 0.16 }, { y: 0.38 + p * 0.7, rx: 0.108, rz: 0.18, z: -0.036, open: 0.03, tz: 0.12 }, { y: 0.41 + p, rx: 0.045, rz: 0.09, z: -0.13 - t * 0.4, open: 0.03, tz: 0.1 }, { y: 0.38 + p - t * 0.4, rx: 0.008, rz: 0.02, z: -0.22 - t, open: 0.03 },
  ], { n: o.n ?? 12, arc: [0.6, Math.PI * 2 - 0.6], thick: 0.028 });
};
/** Is this facet on the inside of a hood? */
export const inside = (f: Facet): boolean => f.nx * f.x + f.nz * (f.z + 0.02) < 0 && f.y < 0.31;
/** Letters nobody can read any more, set round something at one height. */
export const glyphs = (n: number, at: (a: number) => { p: V3; r: V3 }, k = 1, seed = 3): Poly => join(...Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, t = at(a), v = (i * 7 + seed) % 4, bar = block(0.012 * k, 0.05 * k, 0.008), arm = (y: number, r: number, l = 0.03) => xf(block(0.011 * k, l * k, 0.008), { p: [0.011 * k, y * k, 0], r: [0, 0, r] });
  return xf(v === 0 ? join(bar, arm(0.012, -0.9), arm(-0.008, -0.9)) : v === 1 ? join(bar, arm(0.0, 0.8)) : v === 2 ? join(bar, arm(0.014, -0.8), arm(-0.014, 0.8)) : join(bar, xf(block(0.03 * k, 0.011 * k, 0.008), { p: [0, 0.006 * k, 0] })), t);
}));
export const linen = (c: string): Paint => cloth_(c, { v: 0.035 });
