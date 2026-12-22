import { join, loft, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { WeightFn, Weights } from '../../materials/geo/index.ts';
import type { Body } from '../body.ts';
import { horn } from '../parts.ts';
import type { BeastLeg } from '../plans.ts';

/** Shared anatomy of things on four legs. Bodies are skinned as one hide from rump to skull, so a running back bends instead of folding. */

/** One section of a trunk lying along +z: centre height, half width, half height. */
export interface Rib { z: number; y: number; w: number; h: number; sq?: number; /** Leans the section: extra z per unit of height. */ lean?: number }
export const trunk = (ribs: readonly Rib[], n = 9): Poly =>
  xf(loft(ribs.map((r) => ({ y: r.z, z: -r.y, rx: r.w, rz: r.h, sq: r.sq ?? 0, tz: -(r.lean ?? 0) })), { n, phase: 0 }), { r: [Math.PI / 2, 0, 0] });

/** Weights for a hide drawn in model space on `root`: each bone is in full charge at its own z and shares the way to the next. */
export function hideWeights(b: Body, stops: readonly (readonly [string, number])[]): WeightFn {
  const at = stops.map(([n, z]) => [b.bone(n), z] as const);
  return (_x, _y, z): Weights => {
    if (z <= at[0]![1]) return [[at[0]![0], 1]];
    for (let i = 1; i < at.length; i++) {
      const [bone, z1] = at[i]!, [prev, z0] = at[i - 1]!;
      if (z < z1) { const t = (z - z0) / (z1 - z0), s = t * t * (3 - 2 * t); return [[bone, s], [prev, 1 - s]]; }
    }
    return [[at[at.length - 1]![0], 1]];
  };
}

/** Three-tone coat: dark along the back, pale underneath. The line between them is what the eye follows when it runs. */
export const coat = (back: string, flank: string, belly: string, o: { up?: number; down?: number; v?: number } = {}): Paint =>
  ({ v: o.v ?? 0.09, top: 0.18, c: (f: Facet) => (f.ny > (o.up ?? 0.42) ? back : f.ny < (o.down ?? -0.5) ? belly : flank) });

export interface LegLook {
  /** Half widths [across, along] at the top, the knee, the hock, and above the paw. */
  top: readonly [number, number]; knee: readonly [number, number]; hock: readonly [number, number]; low: readonly [number, number];
  upper: Paint; lower: Paint; paw: Paint; claw?: Paint;
  /** Paw: width, height, length; `hoof` splits it in two. */
  foot: readonly [number, number, number]; hoof?: boolean;
  /** How far the muscle climbs over the joint. */
  rise?: number;
}

/** Leg of a beast from hip or shoulder down to the claws, on the bones of that corner. */
export function beastLeg(b: Body, n: 'R' | 'L', fore: boolean, l: BeastLeg, k: LegLook): void {
  const names = fore ? [`arm${n}`, `fore${n}`, `hand${n}`, `toeF${n}`] : [`leg${n}`, `shin${n}`, `foot${n}`, `toe${n}`];
  const [tx, tz] = k.top, [kx, kz] = k.knee, [hx, hz] = k.hock, [lx, lz] = k.low, rise = k.rise ?? tz * 0.7;
  // Knees sit forward, elbows back: the muscle belly leans that way.
  const lean = fore ? -1 : 1;
  b.part(names[0]!, loft([
    { y: -l.a - kz * 0.5, rx: kx * 0.7, rz: kz * 0.75 }, { y: -l.a * 0.86, rx: kx, rz: kz, z: lean * kz * 0.15 }, { y: -l.a * 0.42, rx: (tx + kx) * 0.54, rz: (tz + kz) * 0.55, z: -lean * tz * 0.08 },
    { y: 0, rx: tx, rz: tz }, { y: rise, rx: tx * 0.55, rz: tz * 0.6 },
  ], { n: 7 }), k.upper);
  b.part(names[1]!, loft([
    { y: -l.b - hz * 0.4, rx: hx * 0.75, rz: hz * 0.8 }, { y: -l.b * 0.9, rx: hx, rz: hz }, { y: -l.b * 0.3, rx: (kx + hx) * 0.55, rz: (kz + hz) * 0.58, z: -kz * 0.12 }, { y: kz * 0.35, rx: kx * 0.8, rz: kz * 0.85 },
  ], { n: 6 }), k.lower);
  b.part(names[2]!, loft([{ y: -l.c - 0.01, rx: lx, rz: lz }, { y: -l.c * 0.5, rx: lx * 0.95, rz: lz }, { y: hz * 0.4, rx: hx * 0.9, rz: hz * 0.95 }], { n: 6 }), k.lower);
  const [w, h, len] = k.foot, y0 = -l.ball;
  if (k.hoof) {
    for (const d of [-1, 1]) b.part(names[3]!, xf(loft([{ y: 0, rx: w * 0.3, rz: len * 0.5, z: len * 0.06, sq: 0.4 }, { y: h, rx: w * 0.24, rz: len * 0.36, z: -len * 0.04, sq: 0.3 }], { n: 6 }), { p: [d * w * 0.27, y0, 0], r: [0, d * 0.1, 0] }), k.paw);
    return;
  }
  b.part(names[3]!, loft([
    { y: y0, rx: w * 0.46, rz: len * 0.48, z: len * 0.16, sq: 0.5 }, { y: y0 + h * 0.45, rx: w * 0.5, rz: len * 0.5, z: len * 0.14, sq: 0.45, tz: -0.12 }, { y: y0 + h, rx: w * 0.36, rz: len * 0.3, z: 0, sq: 0.2 },
  ], { n: 8 }), k.paw);
  if (k.claw) for (const x of [-0.3, 0, 0.3]) b.part(names[3]!, horn([[x * w, y0 + h * 0.32, len * 0.55], [x * w * 1.08, y0 + h * 0.3, len * 0.72], [x * w * 1.1, y0 + 0.004, len * 0.84]], h * 0.2, 4), k.claw);

}

/** The same body with everything on the skull drawn `k` times as big: heads carry the character, and at 25 m a true-to-life one is a pebble. */
export const bigHead = (b: Body, k: number): Body => ({
  ...b, get triangles() { return b.triangles; },
  part(bone, poly, paint, w) { b.part(bone, bone === 'head' || bone === 'jaw' || bone.startsWith('ear') ? xf(poly, { s: k }) : poly, paint, w); },
});
/** Rest position of something on the skull, given for a head of normal size. */
export const onHead = (head: readonly [number, number], k: number, x: number, y: number, z: number): readonly [number, number, number] => [x * k, head[0] + y * k, head[1] + z * k];

/** Tufts of coat standing off the hide: [base, tip, thickness][]. */
export const tufts = (list: readonly (readonly [V3, V3, number])[], n = 4): Poly =>
  join(...list.map(([a, c, r]) => horn([a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + r * 0.3, (a[2] + c[2]) / 2], c], r, n)));

/** What a hard life leaves on a hide. Everything lies on the surface and carries no ink, so it reads as skin, not as a thing glued on. */
export const SCAR: Paint = { c: '#a8685c', v: 0.06, top: 0.1, line: 0 };
/** Old claw marks: `n` parallel weals from `a` to `b`, spread along `d`. */
export const weals = (a: V3, b: V3, d: V3, n = 3, w = 0.012): Poly =>
  join(...Array.from({ length: n }, (_, i) => { const k = i - (n - 1) / 2, at = (p: V3): V3 => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k], p = at(a), q = at(b); return tube([p, [(p[0] + q[0]) / 2 + d[0] * 0.15, (p[1] + q[1]) / 2 + 0.01, (p[2] + q[2]) / 2 + d[2] * 0.15], q], [w * 0.3, w, w * 0.2], 4); }));
/** Ribs under a starved flank, both sides: `half` gives the half width of the body at a height. */
export const ribs = (zs: readonly number[], y0: number, y1: number, half: (z: number, y: number) => number, r = 0.014): Poly =>
  join(...zs.flatMap((z) => [-1, 1].map((s) => tube([0, 0.35, 0.7, 1].map((t): V3 => { const y = y0 + (y1 - y0) * t, zz = z - 0.05 * t; return [s * half(zz, y), y, zz]; }), [r * 0.4, r, r, r * 0.3], 5))));
/** Somebody tried. A snapped arrow, standing out of the hide at `p` along `d`. */
export const oldArrow = (p: V3, d: V3, len = 0.24): { shaft: Poly; feathers: Poly } => {
  const at = (k: number): V3 => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  return { shaft: tube([at(-0.05), at(len)], [0.012, 0.011], 5), feathers: tube([at(len * 0.62), at(len * 0.8), at(len * 0.98)], [0.006, 0.034, 0.026], 4, 0.22) };
};

/** Round or pointed ear standing on y=0, open to +z. */
export const ear = (w: number, h: number, pointed: boolean): { outer: Poly; inner: Poly } => ({
  outer: pointed ? loft([{ y: -0.02, rx: w * 0.5, rz: w * 0.24 }, { y: h * 0.4, rx: w * 0.46, rz: w * 0.18, z: -0.008 }, { y: h, r: 0.004, z: -0.01 }], { n: 5, phase: 0.3 }) : loft([{ y: -0.02, rx: w * 0.4, rz: w * 0.2 }, { y: h * 0.45, rx: w * 0.55, rz: w * 0.2 }, { y: h * 0.85, rx: w * 0.4, rz: w * 0.16 }, { y: h, rx: w * 0.12, rz: w * 0.08 }], { n: 7 }),
  inner: xf(pointed ? loft([{ y: 0.01, rx: w * 0.3, rz: 0.008 }, { y: h * 0.75, rx: w * 0.06, rz: 0.004 }], { n: 4 }) : loft([{ y: 0.01, rx: w * 0.28, rz: 0.01 }, { y: h * 0.7, rx: w * 0.3, rz: 0.008 }], { n: 5 }), { p: [0, 0, w * (pointed ? 0.17 : 0.19)] }),
});

