/** Numbers over a plan, a point every so many metres. */
export interface Sheet { readonly x0: number; readonly z0: number; readonly cell: number; readonly cols: number; readonly rows: number; readonly v: Float32Array }
export const sheet = (x0: number, z0: number, x1: number, z1: number, cell: number, of?: (x: number, z: number, k: number) => number): Sheet => {
  const cols = Math.ceil((x1 - x0) / cell) + 1, rows = Math.ceil((z1 - z0) / cell) + 1, v = new Float32Array(cols * rows);
  if (of) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) v[j * cols + i] = of(x0 + i * cell, z0 + j * cell, j * cols + i);
  return { x0, z0, cell, cols, rows, v };
};
/** Between the points; beyond the edge what the edge says. */
export function on(s: Sheet, x: number, z: number): number {
  const u = Math.max(0, Math.min(s.cols - 1.001, (x - s.x0) / s.cell)), w = Math.max(0, Math.min(s.rows - 1.001, (z - s.z0) / s.cell)), i = u | 0, j = w | 0, p = u - i, q = w - j, k = j * s.cols + i, { v } = s, a = v[k]! + (v[k + 1]! - v[k]!) * p, b = v[k + s.cols]! + (v[k + s.cols + 1]! - v[k + s.cols]!) * p;
  return a + (b - a) * q;
}
/** The least of parabolas that stand on every point of a row: how far it is, squared, to the nearest one that counts. */
function row(f: Float64Array, n: number, out: Float64Array, at: Int32Array, edge: Float64Array): void {
  let k = 0; at[0] = 0; edge[0] = -Infinity; edge[1] = Infinity;
  for (let q = 1; q < n; q++) { let s: number; do { const r = at[k]!; s = (f[q]! + q * q - (f[r]! + r * r)) / (2 * q - 2 * r); } while (s <= edge[k]! && --k > -1); k++; at[k] = q; edge[k] = s; edge[k + 1] = Infinity; }
  for (let q = 0, i = 0; q < n; q++) { while (edge[i + 1]! < q) i++; const r = at[i]!; out[q] = (q - r) ** 2 + f[r]!; }
}
function squared(mask: Uint8Array, want: number, cols: number, rows: number): Float64Array {
  const d = new Float64Array(cols * rows), n = Math.max(cols, rows), f = new Float64Array(n), out = new Float64Array(n), at = new Int32Array(n), edge = new Float64Array(n + 1), FAR = 1e9;
  for (let i = 0; i < cols; i++) { for (let j = 0; j < rows; j++) f[j] = mask[j * cols + i] === want ? 0 : FAR; row(f, rows, out, at, edge); for (let j = 0; j < rows; j++) d[j * cols + i] = out[j]!; }
  for (let j = 0; j < rows; j++) { for (let i = 0; i < cols; i++) f[i] = d[j * cols + i]!; row(f, cols, out, at, edge); for (let i = 0; i < cols; i++) d[j * cols + i] = out[i]!; }
  return d;
}
/** Metres to the edge of what is marked: above zero in it, below zero outside. */
export function depthOf(like: Sheet, mask: Uint8Array): Sheet {
  const into = squared(mask, 0, like.cols, like.rows), off = squared(mask, 1, like.cols, like.rows), v = new Float32Array(mask.length);
  for (let k = 0; k < v.length; k++) v[k] = (mask[k] ? Math.sqrt(into[k]!) - 0.5 : 0.5 - Math.sqrt(off[k]!)) * like.cell;
  return { ...like, v };
}
/** Heights that run on level for `steps` cells beyond where they are known: always those of whoever is nearest, and of two the lower. (`flanks` would let the highest far and wide win.) */
export function nearest(h: Sheet, known: Uint8Array, steps: number): Sheet {
  const { cols, rows } = h, v = h.v.slice(), has = known.slice(); for (let k = 0; k < v.length; k++) if (!has[k]) v[k] = -99;
  for (let s = 0; s < steps; s++) { const now = has.slice(); for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) { const k = j * cols + i; if (now[k]) continue; let y = Infinity; for (const e of [k - 1, k + 1, k - cols, k + cols, k - cols - 1, k - cols + 1, k + cols - 1, k + cols + 1]) if (now[e] && v[e]! < y) y = v[e]!; if (y < Infinity) { v[k] = y; has[k] = 1; } } }
  return { ...h, v };
}
/** Heights that run on beyond where they are known, falling by `falls` for each metre: the flank of whatever they belong to. */
export function flanks(h: Sheet, known: Uint8Array, falls: number, least: number): Sheet {
  const { cols, rows, cell } = h, v = new Float32Array(h.v.length); for (let k = 0; k < v.length; k++) v[k] = known[k] ? h.v[k]! : least;
  const a = falls * cell, b = a * Math.SQRT2, take = (k: number, q: number, by: number): void => { const y = v[q]! - by; if (!known[k] && y > v[k]!) v[k] = y; };
  for (let turn = 0; turn < 2; turn++) {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; if (i) take(k, k - 1, a); if (j) { take(k, k - cols, a); if (i) take(k, k - cols - 1, b); if (i < cols - 1) take(k, k - cols + 1, b); } }
    for (let j = rows - 1; j >= 0; j--) for (let i = cols - 1; i >= 0; i--) { const k = j * cols + i; if (i < cols - 1) take(k, k + 1, a); if (j < rows - 1) { take(k, k + cols, a); if (i) take(k, k + cols - 1, b); if (i < cols - 1) take(k, k + cols + 1, b); } }
  }
  return { ...h, v };
}
