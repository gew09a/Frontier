import { cloth, join, loft, tube, warp, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { WeightFn } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';

/** What the elements have in common: no feet, no bones, and a shape they have to keep making. */

/** A body that hangs in the air. Legs are there for whoever asks, and carry nothing. */
export const floating = (o: { hip: number; spine: number; chest: number; neck: number; neckZ?: number; shX: number; shY: number; arm: number; fore: number; extras: readonly ExtraBone[] }): RigSpec => ({
  hipY: o.hip, hipW: 0.12, thigh: o.hip * 0.42, shin: o.hip * 0.42, ankle: o.hip * 0.1, toe: 0.1, heel: 0.05,
  spineY: o.spine, chestY: o.chest, neckY: o.neck, neckZ: o.neckZ ?? 0, shoulderX: o.shX, shoulderY: o.shY, upperArm: o.arm, foreArm: o.fore, extras: o.extras,
});

/** Weights for a column drawn in model space on `root`: every bone in charge at its height, sharing the way to the next. */
export function columnWeights(b: Body, stops: readonly (readonly [string, number])[]): WeightFn {
  const at = stops.map(([n, y]) => [b.bone(n), y] as const);
  return (_x, y) => {
    if (y <= at[0]![1]) return [[at[0]![0], 1]];
    for (let i = 1; i < at.length; i++) { const [bone, y1] = at[i]!, [prev, y0] = at[i - 1]!; if (y < y1) { const t = (y - y0) / (y1 - y0), s = t * t * (3 - 2 * t); return [[bone, s], [prev, 1 - s]]; } }
    return [[at[at.length - 1]![0], 1]];
  };
}

/** A sheet bent round a horizontal axis: the lip of a wave, the curl of a flame. `a0`→`a1` in radians, 0 = behind, PI/2 = above, PI = in front. */
export function curl(o: { w: (t: number) => number; r: (t: number) => number; a0: number; a1: number; c: readonly [y: number, z: number]; cols?: number; rows?: number; thick?: number; teeth?: (u: number) => number; /** Sides bend forward. */ cup?: number }): Poly {
  const s = cloth({ w0: 2, w1: 2, len: 1, cols: o.cols ?? 8, rows: o.rows ?? 7, thick: 0 });
  // Both layers of the sheet lie in one plane; the second half of the points is the inside.
  const half = s.p.length / 2; let i = 0;
  return warp(s, (x, y) => {
    const t = Math.min(1.25, -y * (1 + (y < -0.99 ? o.teeth?.(x) ?? 0 : 0))), inner = i >= half; i += 3;
    const a = o.a0 + t * (o.a1 - o.a0), r = o.r(t) - (inner ? o.thick ?? 0.08 : 0) * (1 - 0.7 * t), k = o.cup ?? 0;
    return [x * o.w(t) * (inner ? 0.94 : 1), o.c[0] + Math.sin(a) * r - k * x * x * 0.3, o.c[1] - Math.cos(a) * r + k * x * x];
  });
}

/** A ring of crests lying on the ground, all leaning the way they turn. */
export function whirl(n: number, r: number, h: number, w: number, lean = 0.5, y0 = -0.1): Poly {
  return join(...Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, at = (d: number, q: number, y: number): V3 => [Math.sin(a + d) * r * q, y, Math.cos(a + d) * r * q];
    return tube([at(0, 1.02, y0), at(lean * 0.5, 1.06, h * 0.35), at(lean, 1.02, h * 0.8), at(lean * 1.5, 0.94, h)], [w, w * 0.9, w * 0.5, 0.004], 5, 0.55);
  }));
}

/** Column with ridges winding up it. */
export function twisted(rings: readonly { y: number; r: number; z?: number }[], o: { n?: number; ribs?: number; turn?: number; deep?: number } = {}): Poly {
  const n = o.n ?? 14, ribs = o.ribs ?? 5, turn = o.turn ?? 1.6, deep = o.deep ?? 0.1;
  return warp(loft(rings.map((q) => ({ y: q.y, r: q.r, z: q.z ?? 0 })), { n }), (x, y, z) => {
    let j = 0; while (j < rings.length - 2 && rings[j + 1]!.y < y) j++;
    const p = rings[j]!, q = rings[j + 1]!, t = Math.min(1, Math.max(0, (y - p.y) / (q.y - p.y))), cz = (p.z ?? 0) + ((q.z ?? 0) - (p.z ?? 0)) * t, a = Math.atan2(x, z - cz), k = 1 + deep * Math.cos(ribs * (a + y * turn));
    return [x * k, y, cz + (z - cz) * k];
  });
}

const dice = (f: Facet): number => { const s = Math.sin(f.g * 12.9898 + f.x * 78.2 + f.y * 37.7) * 43758.5453; return s - Math.floor(s); };
/** Four tones of one stuff, laid by light and chance: deep below, bright above, foam only where the facet looks up. */
export const stuff = (deep: string, mid: string, light: string, foam: string, o: { glow?: number; up?: number; v?: number; line?: number } = {}): Paint => ({
  v: o.v ?? 0.08, top: 0.16, line: o.line ?? 1,
  c: (f) => { const d = dice(f); return f.ny > (o.up ?? 0.62) && d > 0.35 ? foam : f.ny > 0.1 && d > 0.5 ? light : f.ny < -0.25 || d < 0.22 ? deep : mid; },
  glow: o.glow ?? 0,
});

/** One tongue of flame, `h` tall, standing on y=0 and bent like an S. For a bone with the `fire` drive. */
export function tongue(h: number, r: number, bend = 0.3, n = 5): Poly {
  return loft([{ y: -h * 0.06, r: r * 0.5 }, { y: h * 0.18, r, x: -bend * r * 0.5 }, { y: h * 0.45, r: r * 0.78, x: bend * r * 0.6, z: -bend * r * 0.4 }, { y: h * 0.74, r: r * 0.36, x: bend * r * 1.1, z: -bend * r }, { y: h, r: 0.004, x: bend * r * 0.2, z: -bend * r * 1.8 }], { n });
}
/** Yellow at the root, red at the tip. `h` as given to tongue(), `y0` where it stands. */
export const fire = (h: number, y0 = 0): Paint => ({ c: (f) => { const t = (f.y - y0) / h; return t < 0.2 ? '#ffe58c' : t < 0.42 ? '#ffb63a' : t < 0.68 ? '#fb7a20' : '#dd3f18'; }, glow: 1, v: 0.05, top: 0, line: 0.35 });
/** Jagged line of lightning from `a` to `b`: never the same corner twice, always the same bolt for the same seed. */
export function bolt(a: V3, b: V3, r: number, seed: number, kinks = 5, wild = 0.16): Poly {
  const rnd = (i: number): number => { const s = Math.sin(seed * 91.7 + i * 37.3) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }, len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const p: V3[] = Array.from({ length: kinks + 1 }, (_, i) => { const t = i / kinks, k = i === 0 || i === kinks ? 0 : wild * len; return [a[0] + (b[0] - a[0]) * t + rnd(i * 3) * k, a[1] + (b[1] - a[1]) * t + rnd(i * 3 + 1) * k * 0.5, a[2] + (b[2] - a[2]) * t + rnd(i * 3 + 2) * k]; });
  return tube(p, p.map((_, i) => r * (1 - (i / kinks) * 0.75)), 3);
}
/** Crystal, one end buried at y=0, pointed at `len`. */
export const crystal = (len: number, r: number, n = 5): Poly => loft([{ y: -len * 0.04, r: r * 0.55 }, { y: len * 0.22, r }, { y: len * 0.7, r: r * 0.8, x: r * 0.06 }, { y: len, r: 0.004, x: r * 0.12 }], { n });
/** Basalt, as it comes: six-sided columns, each its own height. `[x, z, bottom, top, radius]`. */
export const columns = (list: readonly (readonly [number, number, number, number, number])[]): Poly => join(...list.map(([x, z, y0, y1, r]) => loft([{ y: y0, r: r * 0.97, x, z }, { y: y1, r, x, z }], { n: 6, phase: 0.2 })));
