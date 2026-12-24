import type { Poly, V3 } from './poly.ts';
import { isFine } from './round.ts';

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

/** A line of points with one more between each two, on the curve that runs through them. Sharp turns stay sharp. */
function through(line: readonly V3[]): V3[] {
  const out: V3[] = [line[0]!];
  for (let i = 0; i + 1 < line.length; i++) {
    const p = line[i - 1], a = line[i]!, b = line[i + 1]!, q = line[i + 2], bent = (x: V3 | undefined, y: V3, z: V3 | undefined): boolean => { if (!x || !z) return false; const u = [y[0] - x[0], y[1] - x[1], y[2] - x[2]] as const, v = [z[0] - y[0], z[1] - y[1], z[2] - y[2]] as const, l = Math.hypot(...u) * Math.hypot(...v); return l > 1e-9 && (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / l > 0.45; };
    const s = bent(p, a, b) ? p! : null, e = bent(a, b, q) ? q! : null, mid = (k: 0 | 1 | 2): number => { const m = (a[k] + b[k]) / 2, d = b[k] - a[k]; return m + ((s ? (b[k] - s[k]) / 2 : d) - (e ? (e[k] - a[k]) / 2 : d)) / 8; };
    out.push([mid(0), mid(1), mid(2)], b);
  }
  return out;
}

/**
 * Solid strip between two polylines, thickness across x. `inner[i]` pairs with `outer[i]`.
 * Drawn in the YZ plane it makes crests, dorsal plates, axe heads and wings.
 */
export function fin(innerLine: readonly V3[], outerLine: readonly V3[], tIn: number, tOut: number): Poly {
  // Close by, both lines run in a curve through the points they were given.
  const m = innerLine.length, drawn = isFine() && m > 2, inner = drawn ? through(innerLine) : innerLine, outer = drawn ? through(outerLine) : outerLine;
  const out: Poly = { p: [], f: [], g: [], ...(drawn ? { h: [] } : {}) }, n = inner.length;
  for (let i = 0; i < n; i++) {
    const a = inner[i]!, b = outer[i]!;
    out.p.push(a[0] - tIn, a[1], a[2], a[0] + tIn, a[1], a[2], b[0] - tOut, b[1], b[2], b[0] + tOut, b[1], b[2]);
  }
  let g = 0;
  // Winding depends on which way the strip runs; settle it with the first cell's signed area.
  const [p0, p1, q0] = [inner[0]!, inner[1]!, outer[0]!];
  const flip = (p1[1] - p0[1]) * (q0[2] - p0[2]) - (p1[2] - p0[2]) * (q0[1] - p0[1]) < 0;
  const quad = (a: number, b: number, c: number, d: number, paint = g) => { if (flip) out.f.push(a, d, c, a, c, b); else out.f.push(a, b, c, a, c, d); out.g.push(paint, paint); out.h?.push(g, g); g++; };
  for (let i = 0; i + 1 < n; i++) {
    const k = i * 4, m = k + 4, was = (drawn ? i >> 1 : i) * 4;
    quad(k + 1, m + 1, m + 3, k + 3, was);
    quad(k, k + 2, m + 2, m, was + 1);
    quad(k + 2, k + 3, m + 3, m + 2, was + 2);
    quad(k, m, m + 1, k + 1, was + 3);
  }
  const e = (n - 1) * 4, last = (m - 1) * 4;
  quad(0, 1, 3, 2, last);
  quad(e, e + 2, e + 3, e + 1, last + 1);
  return out;
}
