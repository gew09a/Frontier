import { boot, fist } from '../../parts.ts';
import { bellyForm, block, chestForm, cuff, dome, hipsForm, join, limbForm, loft, skirt, stud, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../kit.ts';
import { hide_, mix, plate_, type Palette } from '../palettes.ts';
import type { Tailor } from '../types.ts';

/** Armour, by the part. Drawn for the broad frame; `kit.ts` has what it is laid over. */

/** Woven rings: neighbouring facets a shade apart, so a sheet of them glitters instead of shining. `n` sides round. */
export const rings = (p: Palette, n: number, o: Partial<Paint> = {}): Paint => { const a = mix(p.metal, p.metalDark, 0.72), c = mix(p.metalDark, '#1d1822', 0.16); return { v: 0.05, top: 0.12, line: 0.8, c: (f: Facet) => ((Math.floor(f.g / n) + (f.g % n)) & 1 ? a : c), ...o }; };
/** Quilted cloth: stitched channels run up and down. */
export const quilt = (poly: Poly, k = 12, d = 0.035): Poly => warp(poly, (x, y, z) => { const m = 1 + d * Math.abs(Math.sin(Math.atan2(x, z) * k * 0.5)) - d * 0.5; return [x * m, y, z * m]; });
/** Cut into points all round. */
export const jagged = (n: number, d: number) => (a: number): number => d * (0.5 + 0.5 * Math.cos(a * n));

/** Mail shirt: trunk, sleeves, and a skirt of it down to mid-thigh. */
export function hauberk(b: Tailor, o: { g?: number; low?: number; sleeve?: number; paint?: Paint; full?: number } = {}): void {
  const f = b.home, g = o.g ?? 0.026, N = 16, p = o.paint ?? rings(b.pal, N);
  b.part('spine', bellyForm(f, g, { n: N }), p);
  b.part('chest', chestForm(f, g, { n: N }), p);
  if (o.low !== 0) skirt(b, { from: 0.13, len: o.low ?? 0.2, full: o.full ?? 0.62, g: g - 0.012, n: N, rows: 3, pleat: 0.02, hem: jagged(9, 0.05), paint: p });
  const s = o.sleeve ?? 1;
  if (s > 0) b.both('arm', loft([{ y: -0.29 * s - 0.02, rx: f.arm + 0.028, rz: f.arm + 0.034 }, { y: -0.29 * s * 0.5, rx: f.arm + 0.022, rz: f.arm + 0.026 }, { y: 0.02, rx: f.arm + 0.014, rz: f.arm + 0.018 }, { y: 0.07, rx: f.arm * 0.7, rz: f.arm * 0.7 }], { n: 10 }), { ...p, ...(o.paint ? {} : { c: rings(b.pal, 10).c }) });
}
/** Breast and back plate over it. `keel` is the ridge down the front. */
export const cuirass = (b: Tailor, g: number, o: { wide?: number; keel?: number; deep?: number; n?: number; sq?: number; top?: number } = {}): Poly => chestForm(b.home, g, { wide: 0.02, keel: 0.05, deep: 0.05, sq: 0.34, top: 0.97, ...o });
/** A band that follows the plate at one height of the chest (0 at the lowest rib, 1 at the neck). */
export function chestBand(b: Tailor, at: number, h: number, g: number, o: { n?: number; wide?: number } = {}): Poly {
  const f = b.home, [x, z] = f.chest, H = f.rig.neckY - f.rig.chestY, w = (t: number): number => (t < 0.1 ? 0.8 + t * 1.5 : t < 0.44 ? 0.95 + (t - 0.1) * 0.15 : 1 - (t - 0.44) * 0.26), y = at * H, wide = o.wide ?? 0.02;
  return loft([-1, 1].map((s) => ({ y: y + s * h * 0.5, rx: x * w(at + (s * h * 0.5) / H) + g + wide, rz: z * (0.9 + 0.14 * Math.min(1, Math.max(0, at) / 0.44)) + g, z: 0.012, sq: 0.32 })), { n: o.n ?? 12 });
}
/** Neck guard. `h` how high it stands above the chest, `flare` how far it opens. */
export const gorget = (b: Tailor, h: number, flare: number, o: { n?: number; back?: number; g?: number } = {}): Poly => { const y = b.home.rig.neckY - b.home.rig.chestY, k = b.home.head, g = o.g ?? 0; return loft([{ y: y - 0.07, rx: 0.205 + g, rz: 0.178 + g, z: -0.006 }, { y: y + h * 0.4, rx: 0.155 * k + g, rz: 0.15 * k + g, z: -0.004, tz: -(o.back ?? 0.14) * 0.6 }, { y: y + h, rx: 0.155 * k + flare + g, rz: 0.15 * k + flare + g, z: -0.002, tz: -(o.back ?? 0.14) }], { n: o.n ?? 10 }); };

/** Plates hanging over the thigh, on the left. */
export const tasset = (w: number, h: number, o: { taper?: number; d?: number; out?: number; low?: number; turn?: number } = {}): Poly => xf(block(w, h, o.d ?? 0.045, { bev: 0.018, tx: o.taper ?? 0.86 }), { p: [0.085 + (o.out ?? 0), -0.075 - (o.low ?? 0), 0.062], r: [-0.14, o.turn ?? 0.75, 0.1] });
/** Knee cop, with or without a fan at the outer side. */
export function knee(b: Tailor, r: number, paint: Paint, o: { fan?: number; point?: number } = {}): void {
  const p = o.point ?? 1;
  b.both('shin', xf(dome([[0, -r * 1.1 * p], [r * 0.85, -r * 0.4], [r * 0.85, r * 0.6], [0, r * 1.1 * p], [-r * 0.85, r * 0.6], [-r * 0.85, -r * 0.4]], [{ s: 1, z: 0 }, { s: 0.72, z: r * 0.5 }, { s: 0.15, z: r * 0.68 }], 0.06), { p: [0, 0.01, b.home.shin * 0.82], r: [-0.1, 0, 0] }), paint);
  if (o.fan) b.both('shin', xf(dome([[0, -o.fan * 0.8], [o.fan, -o.fan * 0.5], [o.fan * 1.15, 0.1 * o.fan], [o.fan * 0.8, o.fan * 0.75], [0, o.fan * 0.7]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.022 }], 0.012), { p: [b.home.shin * 0.95, 0.01, 0.04], r: [0, 1.2, 0] }), paint);
}
export const elbow = (r: number): Poly => xf(dome([[0, -r], [r * 0.9, -r * 0.35], [r * 0.9, r * 0.5], [0, r], [-r * 0.9, r * 0.5], [-r * 0.9, -r * 0.35]], [{ s: 1, z: 0 }, { s: 0.7, z: r * 0.45 }, { s: 0.15, z: r * 0.7 }], 0.05), { p: [0, 0.005, -0.075], r: [0, Math.PI, 0] });
/** Shin plate from the ankle to under the knee. */
export const greave = (b: Tailor, g: number, o: { top?: number; n?: number; keel?: number; flare?: number } = {}): Poly => {
  const r = b.home.shin, t = o.top ?? -0.045, k = o.keel ?? 0.02, p = loft([{ y: -0.31, rx: r * 0.82 + g, rz: r * 0.9 + g, z: 0.01 }, { y: -0.15, rx: r * 1.0 + g, rz: r * 1.06 + g, z: 0.01 }, { y: t, rx: r * 0.98 + g + (o.flare ?? 0), rz: r * 1.04 + g + (o.flare ?? 0), z: 0.012, tz: 0.12 }], { n: o.n ?? 8 });
  return warp(p, (x, y, z) => [x, y, z > 0.05 ? z + k * Math.max(0, 1 - Math.abs(x) / 0.06) : z]);
};
/** Forearm plate: narrow at the wrist, wide at the elbow. */
export const vambrace = (b: Tailor, g: number, o: { from?: number; to?: number; flare?: number; n?: number; sq?: number } = {}): Poly => { const r = b.home.fore, a = o.from ?? -0.25, c = o.to ?? -0.02; return cuff([{ y: a, r: r * 0.96 + g, sq: o.sq }, { y: a + (c - a) * 0.5, r: r * 1.06 + g, sq: o.sq }, { y: c - 0.03, r: r * 1.2 + g + (o.flare ?? 0.015), sq: o.sq }, { y: c, r: r * 1.15 + g + (o.flare ?? 0.015), sq: o.sq }], { n: o.n ?? 8 }); };
/** Flared cuff of a gauntlet, on the hand so that it turns with it. Opens toward the elbow. */
export function gauntlets(b: Tailor, o: { skin: Paint; plate: Paint; cuff?: Paint; flare?: number; knuckles?: Paint; size?: number }): void {
  const k = (o.size ?? 1) * b.home.fist;
  b.sides((s, n) => fist(b, s, n, k, o.skin, o.plate));
  if (o.cuff) b.both('fore', cuff([{ y: -0.275, r: k * 0.5 }, { y: -0.2, r: k * 0.6 + (o.flare ?? 0.03) }, { y: -0.18, r: k * 0.58 + (o.flare ?? 0.03) }], { n: 8 }), o.cuff);
  if (o.knuckles) b.fine(() => { for (const z of [-0.3, 0, 0.3]) b.both('hand', xf(stud(k * 0.13), { p: [k * 0.02, -k * 0.42, z * k], r: [Math.PI / 2, 0, 0] }), o.knuckles!); });
}
/** Boot with an iron shoe over it. `long` is how far the toe runs out. */
export function sabaton(b: Tailor, o: { upper: Paint; sole: Paint; plate?: Paint; cuff?: Paint; long?: number }): void {
  const { w, len, ankle } = b.home.foot;
  b.sides((_s, n) => boot(b, n, { ankle, w, len: len * 1.0, upper: o.upper, sole: o.sole, ...(o.plate ? { toe: o.plate } : {}), ...(o.cuff ? { cuff: o.cuff } : {}) }));
  if (o.long) b.both('foot', xf(loft([{ y: 0, rx: w * 0.92, rz: 0.05 }, { y: o.long * 0.5, rx: w * 0.55, rz: 0.036, z: 0.004 }, { y: o.long, rx: 0.008, rz: 0.012, z: 0.02 }], { n: 6 }), { r: [Math.PI / 2, 0, 0], p: [0, -ankle * 0.62, len * 0.92] }), o.plate ?? o.upper);
}
/** Hose or padded breeches under the plates. */
export function hose(b: Tailor, thigh: Paint, shin: Paint, g = 0.004): void {
  const f = b.home;
  b.part('hips', hipsForm(f, g + 0.006, { sq: 0.3 }), thigh);
  b.both('leg', limbForm(f.rig.thigh, f.thigh + g, f.thigh * 0.76 + g, { bulge: 0.02 }), thigh);
  b.both('shin', limbForm(f.rig.shin, f.shin + g, f.shin * 0.82 + g, { bulge: 0.02 }), shin);
}
/** Cloth sleeves down to the wrist. */
export function sleeves(b: Tailor, upper: Paint, lower: Paint, g = 0.004): void {
  const f = b.home;
  b.both('arm', limbForm(f.rig.upperArm, f.arm + g, f.arm * 0.88 + g), upper);
  b.both('fore', limbForm(f.rig.foreArm, f.fore + g, f.fore * 0.88 + g), lower);
}
/** Rivets along a path, facing outward. */
export const rivets = (at: readonly V3[], r: number, center: V3 = [0, 0, 0]): Poly => join(...at.map((p) => xf(stud(r), { r: [0, Math.atan2(p[0] - center[0], p[2] - center[2]), 0], p })));

/** Skullcap of a helm: `rx`,`rz` at the brow, `h` its height above. */
export const skull = (o: { y: number; h: number; rx?: number; rz?: number; point?: number; n?: number; z?: number; low?: number }): Poly => {
  const rx = o.rx ?? 0.172, rz = o.rz ?? 0.19, z = o.z ?? -0.006, p = o.point ?? 0, low = o.low ?? 0;
  return loft([...(low ? [{ y: o.y - low, rx: rx * 0.99, rz: rz * 0.99, z }] : []), { y: o.y, rx, rz, z }, { y: o.y + o.h * 0.42, rx: rx * (0.94 - p * 0.14), rz: rz * (0.94 - p * 0.14), z: z - 0.002 }, { y: o.y + o.h * 0.8, rx: rx * (0.62 - p * 0.24), rz: rz * (0.64 - p * 0.24), z: z - 0.006 }, { y: o.y + o.h, rx: rx * 0.17, rz: rz * 0.17, z: z - 0.008 }], { n: o.n ?? 10 });
};
/** Mail or cloth falling from a helm over neck and shoulders, open for the face. */
export const curtain = (o: { top?: number; low: number; out?: number; open?: number; n?: number; thick?: number }): Poly => {
  const t = o.top ?? 0.2, a = o.open ?? 0.85, out = o.out ?? 0.03;
  return loft([{ y: o.low, rx: 0.172 + out, rz: 0.168 + out, z: -0.018 }, { y: 0.02, rx: 0.17, rz: 0.17, z: -0.014 }, { y: 0.12, rx: 0.17, rz: 0.178, z: -0.01 }, { y: t, rx: 0.172, rz: 0.186, z: -0.006 }], { n: o.n ?? 12, arc: [a, Math.PI * 2 - a], thick: o.thick ?? 0.016 });
};
/** Dark opening of a visor and what looks out of it. */
export function slit(b: Tailor, o: { y: number; z: number; w: number; h: number; glow?: number; eyes?: string; tilt?: number }): void {
  b.part('head', xf(block(o.w, o.h, 0.04), { p: [0, o.y, o.z], r: [o.tilt ?? 0, 0, 0] }), { c: '#1d1519', v: 0, line: 0, top: 0 });
  for (const s of [-1, 1]) b.part('head', xf(block(0.045, 0.018, 0.012), { p: [s * o.w * 0.27, o.y + 0.002, o.z + 0.018], r: [0, 0, s * 0.2] }), { c: o.eyes ?? b.pal.pale, glow: o.glow ?? 0.7, v: 0, line: 0, top: 0 });
}
export const leather = (p: Palette, dark = false): Paint => hide_(dark ? p.hideDark : p.hide);
export const steel = (p: Palette, dark = false): Paint => plate_(dark ? p.metalDark : p.metal);
