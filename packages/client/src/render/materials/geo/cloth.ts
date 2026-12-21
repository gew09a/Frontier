import type { Poly, V3 } from './poly.ts';

/** Shapes built from sheets: hanging cloth, and fins (crests, spines, cleaver blades). */

export interface ClothOpts {
  /** Width at the top and bottom, and length downward from y=0. */
  w0: number; w1: number; len: number;
  cols?: number; rows?: number; thick?: number;
  /** Edges curl back by this much at the bottom (wraps a body instead of hanging like a board). */
  curl?: number;
  /** Outward (+z) belly along the length, and offset per row. */
  belly?: number; flare?: number;
  /** Extra length per column position u in -1..1: ragged or pointed hems. */
  hem?: (u: number) => number;
  /** Alternating pleat depth. */
  pleat?: number;
}

/** A thin sheet hanging from y=0, front facing +z. Two layers so it lights and outlines like a solid. */
export function cloth(o: ClothOpts): Poly {
  const c = o.cols ?? 4, r = o.rows ?? 4, th = o.thick ?? 0.018, m = c + 1;
  const out: Poly = { p: [], f: [], g: [] };
  for (const layer of [0, 1]) for (let j = 0; j <= r; j++) for (let i = 0; i <= c; i++) {
    const t = j / r, u = (i / c) * 2 - 1, w = o.w0 + (o.w1 - o.w0) * t;
    const len = o.len + (o.hem?.(u) ?? 0);
    const pleat = (o.pleat ?? 0) * (i % 2 ? 1 : -1) * (0.3 + 0.7 * t);
    out.p.push((u * w) / 2, -len * t, Math.sin(Math.PI * t) * (o.belly ?? 0) + (o.flare ?? 0) * t - (o.curl ?? 0) * u * u * (0.35 + 0.65 * t) + pleat - layer * th);
  }
  let g = 0;
  const off = m * (r + 1);
  const quad = (a: number, b: number, d: number, e: number) => { out.f.push(a, b, d, a, d, e); out.g.push(g, g); g++; };
  for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) {
    const a = j * m + i;
    quad(a + m, a + m + 1, a + 1, a);
    quad(off + a, off + a + 1, off + a + m + 1, off + a + m);
  }
  for (let j = 0; j < r; j++) {
    const a = j * m, b = j * m + c;
    quad(a, off + a, off + a + m, a + m);
    quad(b + m, off + b + m, off + b, b);
  }
  for (let i = 0; i < c; i++) {
    quad(off + i, i, i + 1, off + i + 1);
    const a = r * m + i;
    quad(off + a, off + a + 1, a + 1, a);
  }
  return out;
}
/** Facet index → row (0 = top), for hems and stripes. Only meaningful for the sheet facets. */
export const clothRow = (g: number, cols: number): number => Math.floor(g / 2 / cols);
export const clothCol = (g: number, cols: number): number => Math.floor(g / 2) % cols;

/**
 * Solid strip between two polylines, thickness across x. `inner[i]` pairs with `outer[i]`.
 * Drawn in the YZ plane it makes crests, dorsal plates, axe heads and wings.
 */
export function fin(inner: readonly V3[], outer: readonly V3[], tIn: number, tOut: number): Poly {
  const out: Poly = { p: [], f: [], g: [] }, n = inner.length;
  for (let i = 0; i < n; i++) {
    const a = inner[i]!, b = outer[i]!;
    out.p.push(a[0] - tIn, a[1], a[2], a[0] + tIn, a[1], a[2], b[0] - tOut, b[1], b[2], b[0] + tOut, b[1], b[2]);
  }
  let g = 0;
  // Winding depends on which way the strip runs; settle it with the first cell's signed area.
  const [p0, p1, q0] = [inner[0]!, inner[1]!, outer[0]!];
  const flip = (p1[1] - p0[1]) * (q0[2] - p0[2]) - (p1[2] - p0[2]) * (q0[1] - p0[1]) < 0;
  const quad = (a: number, b: number, c: number, d: number) => { if (flip) out.f.push(a, d, c, a, c, b); else out.f.push(a, b, c, a, c, d); out.g.push(g, g); g++; };
  for (let i = 0; i + 1 < n; i++) {
    const k = i * 4, m = k + 4;
    quad(k + 1, m + 1, m + 3, k + 3);
    quad(k, k + 2, m + 2, m);
    quad(k + 2, k + 3, m + 3, m + 2);
    quad(k, m, m + 1, k + 1);
  }
  const e = (n - 1) * 4;
  quad(0, 1, 3, 2);
  quad(e, e + 2, e + 3, e + 1);
  return out;
}
