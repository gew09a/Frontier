import { join, loft, tube, xf, type Paint, type Poly, type V3, type WeightFn } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';
import { horn } from '../../parts.ts';
import type { BeastPlan } from '../../plans.ts';
import { beastLeg, type LegLook } from '../beast-kit.ts';
import { ridge } from './head.ts';
import { along, hide, serpent, type Station } from './skin.ts';

/** What all of them share between the head and the wings: hide, plates, blades along the back, legs with hooks on. */

export interface Coat { back: string; flank: string; shade: string; belly: string; scute: string; ridge: string; skin: string; edge: string; under: string; eye: string }

/** The line of joints from the tip of the tail to the skull, each named with the bone that starts there. */
export function spineJoints(plan: BeastPlan): (readonly [string, number, number])[] {
  const f = plan.flyer!, t = f.tail;
  return [...Array.from({ length: t.length - 1 }, (_, k) => { const i = t.length - 2 - k; return [`t${i}`, ...t[i + 1]!] as const; }), ['hips', ...t[0]!], ['spine', (plan.hips[0] + plan.spine[0]) / 2, (plan.hips[1] + plan.spine[1]) / 2], ['chest', ...plan.neck], ...f.neck.map(([y, z], i) => [`n${i + 1}`, y, z] as const), ['head', ...plan.head]];
}

export interface Trunk {
  readonly w: WeightFn;
  /** The section at a place along the body. */
  at(z: number): Station;
  /** Height of the back there. */
  top(z: number): number;
}
/** The hide in one piece, and the means to put things on it. */
export function trunkOf(b: Body, plan: BeastPlan, list: readonly Station[], c: Coat, o: { n?: number; bands?: number; /** Nothing drawn: only the line to hang things on. */ bare?: boolean } = {}): Trunk {
  const n = o.n ?? 10, w = along(b, spineJoints(plan)), band = o.bands ?? 3;
  if (!o.bare) b.part('root', serpent(list, n), hide(n, c.back, c.flank, c.belly, { shade: c.shade, at: [0.3, 0.7], v: 0.09, mark: (f, r) => (r > 0.7 ? (Math.floor(f.g / n) % 2 ? c.scute : c.belly) : r > 0.3 && r < 0.5 && Math.floor(f.g / n) % band === 0 ? c.back : null) }), w);
  const at = (z: number): Station => {
    let i = list.findIndex((s) => s.z > z);
    if (i < 1) i = i === 0 ? 1 : list.length - 1;
    const a = list[i - 1]!, e = list[i]!, t = Math.min(1, Math.max(0, (z - a.z) / (e.z - a.z))), m = (p: number, q: number) => p + (q - p) * t;
    return { z, y: m(a.y, e.y), w: m(a.w, e.w), h: m(a.h, e.h), d: m(a.d ?? 1, e.d ?? 1) };
  };
  return { w, at, top: (z) => { const s = at(z); return s.y + s.h * 0.93; } };
}

/** Plates under throat and breast, each lapping over the next. `glow` for a fire showing in the cracks. */
export function throatPlates(b: Body, t: Trunk, zs: readonly number[], paint: Paint, len = 0.1): void {
  b.part('root', join(...zs.map((z) => {
    const s = t.at(z), a = t.at(z - 0.05), e = t.at(z + 0.05), tilt = Math.atan2(e.y - a.y, e.z - a.z), k = s.d ?? 1;
    return xf(loft([{ y: -len, rx: s.w * 0.86, rz: s.h * k * 1.04 }, { y: len, rx: s.w * 0.98, rz: s.h * k * 1.14 }], { n: 5, arc: [-1.12, 1.12], thick: 0.02 }), { r: [Math.PI / 2 - tilt, 0, 0], p: [0, s.y, z] });
  })), { line: 0.7, ...paint }, t.w);
}

/** Blades from `z0` to `z1`: `h` gives the height for 0..1 along the way. */
export function spineBlades(b: Body, t: Trunk, z0: number, z1: number, count: number, h: (u: number) => number, paint: Paint, lean = 2.1): void {
  b.part('root', ridge(Array.from({ length: count }, (_, i) => { const u = count > 1 ? i / (count - 1) : 0, z = z0 + (z1 - z0) * u, k = h(u); return [t.top(z), z, k, k * lean] as const; })), paint, t.w);
}
/** Pairs of thorns to both sides of the ridge. */
export function sideThorns(b: Body, t: Trunk, zs: readonly number[], k: number, paint: Paint, out = 0.5): void {
  b.part('root', join(...zs.flatMap((z) => { const s = t.at(z); return [-1, 1].map((d) => horn([[d * s.w * out, s.y + s.h * 0.8, z], [d * (s.w * out + k * 0.55), s.y + s.h * 0.8 + k * 0.6, z - k * 0.9], [d * (s.w * out + k * 0.75), s.y + s.h * 0.8 + k * 0.8, z - k * 1.9]], k * 0.32, 4)); })), paint, t.w);
}

/** Toes with hooks: three before, one behind. */
export function talons(b: Body, bone: string, k: number, y: number, skin: Paint, claw: Paint, toes: readonly number[] = [-0.42, 0, 0.42]): void {
  const at = (a: number, r: number, h: number): V3 => [Math.sin(a) * r * k, h * k + y, (0.05 + Math.cos(a) * r) * k];
  b.part(bone, join(...toes.map((a) => { const l = 1.1 - 0.45 * Math.abs(a); return tube([at(a, 0.05, 0.06), at(a, 0.2 * l, 0.055), at(a, 0.33 * l, 0.03)], [0.062 * k, 0.054 * k, 0.04 * k], 5); })), skin);
  b.part(bone, join(...toes.map((a) => { const l = 1.1 - 0.45 * Math.abs(a); return horn([at(a, 0.32 * l, 0.04), at(a, 0.43 * l, 0.075), at(a, 0.52 * l, 0.002)], 0.042 * k, 5); }), horn([[0, 0.08 * k + y, -0.12 * k], [0, 0.09 * k + y, -0.24 * k], [0, 0.005 * k + y, -0.32 * k]], 0.036 * k, 5)), claw);
}

/** A dragon's leg: beastLeg with hooks. `thick` 1 is the wyvern's hind leg. */
export function dragonLeg(b: Body, n: 'R' | 'L', fore: boolean, plan: BeastPlan, thick: number, c: Coat, claw: Paint, more: Partial<LegLook> = {}): void {
  const l = fore ? plan.fore : plan.hind, q = thick * (fore ? 0.86 : 1), low: Paint = { c: c.shade, v: 0.08 };
  const upper: Paint = { c: (f) => (f.nz < -0.2 || f.ny > 0.4 ? c.back : c.flank), v: 0.09, top: 0.18 };
  beastLeg(b, n, fore, l, { top: [0.19 * q, (fore ? 0.27 : 0.31) * q], knee: [0.12 * q, 0.15 * q], hock: [0.07 * q, 0.09 * q], low: [0.066 * q, 0.072 * q], upper, lower: low, paw: low, foot: [0.25 * q, 0.13 * q, 0.3 * q], rise: 0.2 * q, ...more });
  talons(b, fore ? `toeF${n}` : `toe${n}`, q, -l.ball + 0.004, low, claw);
  // Spur at the elbow or the heel: breaks the straight line of the shank.
  b.part(fore ? `fore${n}` : `foot${n}`, horn([[0, -0.03, -0.06 * q], [0, 0.04 * q, -0.17 * q], [0, 0.13 * q, -0.26 * q]], 0.05 * q, 5), claw);
}

/** Meat between ribs and wing: half on the arm, half on the body. `r` is its size next to the wyvern's. */
export function wingShoulder(b: Body, d: -1 | 1, n: 'R' | 'L', plan: BeastPlan, r: number, c: Coat): void {
  const [x, y, z] = plan.flyer!.wing.at, arm = b.bone(`w0${n}`), rib = b.bone('spine');
  const p: Poly = xf(loft([{ y: -0.3 * r, rx: 0.12 * r, rz: 0.2 * r }, { y: -0.08 * r, rx: 0.17 * r, rz: 0.27 * r }, { y: 0.12 * r, rx: 0.15 * r, rz: 0.24 * r }, { y: 0.22 * r, rx: 0.07 * r, rz: 0.12 * r }], { n: 8 }), { p: [x, y - 0.02, z - 0.02], r: [0.15, 0, 0.35] });
  b.part('root', b.mir(d, p), { c: (f) => (f.ny > 0.3 ? c.back : c.flank), v: 0.09, top: 0.18 }, (px) => { const t = Math.min(1, Math.max(0, (Math.abs(px) - x + 0.07 * r) / (0.26 * r))); return [[arm, t * 0.8], [rib, 1 - t * 0.8]]; });
}
export const HORN: Paint = { c: (f) => (f.g % 3 ? '#cdb891' : '#a8906c'), v: 0.08, top: 0.18 };
export const DARK_HORN: Paint = { c: (f) => (f.g % 4 === 0 ? '#5d4b45' : '#3d3336'), v: 0.1, top: 0.28 };
export const CLAW: Paint = { c: '#2b2528', v: 0.06, top: 0.25 };
