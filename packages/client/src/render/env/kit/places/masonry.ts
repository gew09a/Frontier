import { mulberry32, type Rng } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';

/** What stone buildings of every people have in common: walls with openings, pointed arches, and the way they fall down. */
export const TAU = Math.PI * 2;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const rnd = (seed: number): Rng => mulberry32(seed);

/**
 * A wall between two lines: from `lo(x)` to `hi(x)`, `z0` to `z1` thick. An arch is a wall whose lower
 * line is the arch; a ruin is a wall whose upper line has had a bad century.
 */
export function wall(x0: number, x1: number, n: number, lo: (x: number) => number, hi: (x: number) => number, z0: number, z1: number): Poly {
  const p: number[] = [], f: number[] = [], g: number[] = []; let id = 0;
  const quad = (a: number, b: number, c: number, d: number): void => { f.push(a, b, c, a, c, d); g.push(id, id); id++; };
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, a = lo(x), b = Math.max(a + 0.01, hi(x)); p.push(x, a, z1, x, b, z1, x, b, z0, x, a, z0); }
  for (let i = 0; i < n; i++) { const a = i * 4, b = a + 4; quad(a, b, b + 1, a + 1); quad(a + 1, b + 1, b + 2, a + 2); quad(a + 2, b + 2, b + 3, a + 3); quad(a + 3, b + 3, b, a); }
  const e = n * 4; quad(0, 1, 2, 3); quad(e, e + 3, e + 2, e + 1);
  return { p, f, g };
}
/** Height of a pointed arch of width `w` over its springing, at `x` from its middle. */
export const pointed = (w: number, x: number): number => { const k = Math.min(w, Math.abs(x) + w / 2); return Math.sqrt(Math.max(0, w * w - k * k)); };
/** Its apex over the springing. */
export const apex = (w: number): number => w * 0.866;
/** The stones of the arch itself, standing out from the wall. */
export function archStones(w: number, y: number, z: number, thick: number, deep: number, n: number, skip: (i: number, side: number) => boolean = () => false): Poly[] {
  const out: Poly[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { if (skip(i, s)) continue; const t = ((i + 0.5) / n) * (Math.PI / 3), q = w + thick / 2; out.push(xf(block(thick, ((w + thick) * (Math.PI / 3)) / n - 0.015, deep), { r: [0, 0, s > 0 ? t : -t], p: [s * (-w / 2 + Math.cos(t) * q), y + Math.sin(t) * q, z] })); }
  return out;
}
/** Shafts standing round a core, with a foot and a head. */
export function shaft(h: number, r: number, n: number, sides: number, o: { foot?: boolean; head?: boolean; at?: V3 } = {}): Poly[] {
  const p = o.at ?? [0, 0, 0], out: Poly[] = [];
  const q = (k: number): Poly => loft([...(o.foot === false ? [{ y: 0, r: k }] : [{ y: -0.3, r: k * 1.6 }, { y: 0.22, r: k * 1.6 }, { y: 0.34, r: k * 1.25 }, { y: 0.44, r: k * 1.35 }, { y: 0.52, r: k }]), ...(o.head === false ? [{ y: h, r: k * 0.96 }] : [{ y: h - 0.7, r: k * 0.94 }, { y: h - 0.6, r: k * 1.1 }, { y: h - 0.5, r: k * 0.98 }, { y: h - 0.12, r: k * 1.5 }, { y: h, r: k * 1.55 }])], { n: sides });
  out.push(xf(q(r * 0.62), { p }));
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.PI / 4; out.push(xf(q(r * 0.34), { p: add(p, [Math.sin(a) * r * 0.62, 0, Math.cos(a) * r * 0.62]) })); }
  return out;
}
/** A top that has crumbled, in whole courses. */
export const ragged = (seed: number, amp: number, course = 0.42) => (x: number): number => Math.round((amp * (0.5 + 0.5 * Math.sin(x * 1.9 + seed * 2.3) * Math.cos(x * 0.8 - seed)) + amp * 0.35 * Math.sin(x * 4.7 + seed)) / course) * course;
/** What fell off it. */
export const fallen = (r: Rng, n: number, spread: readonly [number, number], size: number, clear = 0): Poly[] => Array.from({ length: n }, () => { const x = (r() - 0.5) * 2 * spread[0], z = (r() < 0.5 ? -1 : 1) * (clear + r() * Math.max(0.1, spread[1] - clear)), k = size * (0.5 + r() * 0.7); return xf(block(k * 1.4, k * 0.8, k, { bev: 0.04 }), { p: [x, k * 0.2, z], r: [(r() - 0.5) * 0.8, r() * 6, (r() - 0.5) * 0.8] }); });
/** A soft heap at the foot of something: sand, snow, earth. */
export const drift = (r: Rng, at: V3, s: V3, n = 10): Poly => xf(rock(r, 1, { detail: n > 8 ? 2 : 1, cuts: 0, rough: 0.05 }), { p: at, s });
export const ringOf = (pts: readonly V3[], r: number, n = 5): Poly => tube([...pts, pts[0]!], [r], n);
export const circle = (n: number, r: number, at: V3, from = 0): V3[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * TAU; return [at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r, at[2]]; });
export { block, join, loft, rock, tube, xf };
export type { Paint, Poly, Rng, V3 };

// ── Faces ──
const G = (x: number, m: number, s: number): number => Math.exp(-(((x - m) / s) ** 2));
const ROWS = [0, 0.04, 0.08, 0.12, 0.16, 0.185, 0.205, 0.225, 0.24, 0.255, 0.275, 0.3, 0.33, 0.36, 0.385, 0.42, 0.46, 0.5, 0.54, 0.562, 0.585, 0.61, 0.64, 0.67, 0.7, 0.73, 0.78, 0.86, 0.93, 1], FEW_ROWS = [0, 0.1, 0.22, 0.3, 0.4, 0.5, 0.59, 0.7, 0.86, 1];
const COLS = [0, 0.07, 0.14, 0.21, 0.3, 0.4, 0.5, 0.61, 0.74, 0.88], FEW_COLS = [0, 0.16, 0.42, 0.8];
export interface Visage {
  /** Half width, half depth, height from the chin to the top of the skull, in metres. */
  w: number; d: number; h: number;
  /** 1: as it was made. 0: somebody has been at it with a hammer. */
  nose?: number;
  /** How full lips and cheeks are. */
  full?: number;
  far?: boolean;
}
/**
 * A carved head, chin on y = 0, looking along +z: one skin round a skull, pushed out and in where a
 * mason would have left more stone or less. The same function shapes a king in the desert and a sleeper in the jungle.
 */
export function visage(o: Visage): Poly {
  const nose = o.nose ?? 1, full = o.full ?? 1, rows = o.far ? FEW_ROWS : ROWS, half = (o.far ? FEW_COLS : COLS).map((x) => Math.asin(x)), back = o.far ? [2.1, Math.PI] : [1.4, 1.85, 2.5, Math.PI], ring = [...half, ...back], angles = [...ring, ...ring.slice(1, -1).reverse().map((a) => TAU - a)], n = angles.length;
  const skull = (t: number): number => (t < 0.1 ? 0.62 + t * 1.6 : t < 0.55 ? 0.78 + 0.22 * Math.sin(((t - 0.1) / 0.45) * (Math.PI / 2)) : t < 0.8 ? 1 : Math.sqrt(Math.max(0.12, 1 - ((t - 0.8) / 0.215) ** 2)));
  const relief = (x: number, t: number): number => {
    const e = Math.abs(x), y = t - 0.05 * x * x * (t < 0.33 ? 1 : 0), ridge = t > 0.375 && t < 0.72 ? 0.13 + 0.21 * Math.max(0, Math.min(1, (0.7 - t) / 0.27)) : 0;
    return nose * (ridge * G(e, 0, 0.1 + 0.05 * Math.max(0, 0.55 - t) * 4) + 0.13 * G(e, 0.15, 0.08) * G(t, 0.415, 0.035)) + 0.12 * G(t, 0.705 - 0.05 * (e - 0.4) ** 2, 0.03) * G(e, 0.42, 0.34) - 0.15 * G(e, 0.42, 0.25) * G(t, 0.6, 0.07) + 0.13 * G(e, 0.42, 0.2) * G(t, 0.585, 0.034)
      + full * (0.07 * G(e, 0.52, 0.25) * G(t, 0.42, 0.1) + 0.17 * G(e, 0, 0.33) * G(y, 0.278, 0.024) + 0.17 * G(e, 0, 0.27) * G(y, 0.203, 0.027)) - 0.05 * G(e, 0, 0.42) * G(y, 0.24, 0.011) + 0.11 * G(e, 0, 0.27) * G(t, 0.08, 0.055);
  };
  const out: Poly = { p: [], f: [], g: [], crease: 62 };
  for (const t of rows) for (const a of angles) { const k = skull(t), s = Math.sin(a), c = Math.cos(a), push = c > 0 ? relief(s, t) * Math.min(1, c * 2.2) * o.w : 0; out.p.push(s * k * o.w, t * o.h, c * k * o.d + push); }
  let g = 0; const m = rows.length;
  for (let j = 0; j + 1 < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); out.f.push(a, b, b + n, a, b + n, a + n); out.g.push(g, g); g++; }
  for (let i = 1; i + 1 < n; i++) { const t = (m - 1) * n; out.f.push(t, t + i, t + i + 1, 0, i + 1, i); out.g.push(g, g + 1); }
  return out;
}
/** Where the closed lids meet, on such a head: two lines to be painted dark. */
export const lidLines = (o: Visage, r = 0.02): Poly[] => [-1, 1].map((s) => tube([0.2, 0.31, 0.42, 0.53, 0.64].map((x, i): V3 => { const a = Math.asin(x); return [s * x * o.w, (0.566 - [0, 0.012, 0.015, 0.01, -0.006][i]!) * o.h, Math.cos(a) * o.d * 0.995 + o.w * (0.015 + 0.055 * G(x, 0.42, 0.2))]; }), [r * 0.5, r, r, r, r * 0.4], 4));
