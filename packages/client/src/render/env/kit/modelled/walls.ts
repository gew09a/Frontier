import type { Map3, Heap } from './heap.ts';
import type { V3 } from '../../../materials/geo/index.ts';
import type { Style } from '../city/culture.ts';

/**
 * What the walls of a house are made of, by whose house it is. Everybody builds the same rooms (HouseSpec); but in the north one lays logs over each
 * other, in the marsh one weaves hazel, by the volcano one bakes bricks. `at` leads onto the wall: x along it, y up, z out of it.
 */
export type WallKind = 'daub' | 'logs' | 'boards' | 'planks' | 'cane' | 'wattle' | 'field' | 'ashlar' | 'brick';
export const WALL_OF: Readonly<Record<string, WallKind>> = { north: 'logs', wood: 'boards', jungle: 'cane', marsh: 'wattle', steppe: 'planks', highland: 'field', storm: 'ashlar', drake: 'brick', ash: 'brick', ice: 'field' };
export type Gap = readonly [x0: number, x1: number, y0: number, y1: number];
interface Piece { x0: number; x1: number; y0: number; y1: number; gaps: readonly Gap[]; /** Where it ends at x: under a gable. */ hi?: (x: number) => number }
const { abs, ceil, max, min, round, PI } = Math;

/** What is left of a span between holes. */
const spans = (a: number, b: number, holes: readonly (readonly [number, number])[], least: number): [number, number][] => { let l: [number, number][] = [[a, b]]; for (const [p, q] of holes) l = l.flatMap(([u, v]): [number, number][] => (v <= p || u >= q ? [[u, v]] : ([[u, p], [q, v]] as [number, number][]))); return l.filter(([u, v]) => v - u > least); };

export function wallOf(h: Heap, kind: WallKind, w: Piece, at: Map3, st: Style | null, o: { /** Which of two walls that meet at a corner this is: their logs take turns. */ turn?: number } = {}): void {
  const { x0, x1, y0, y1, gaps } = w, hi = w.hi ?? (() => y1), c = st?.wall ?? ['#a2977f', '#8c7c62', '#6b5a46'], across = (y: number, r: number): (readonly [number, number])[] => gaps.filter((g) => y + r > g[2] && y - r < g[3]).map((g) => [g[0], g[1]] as const), up = (x: number, r: number): (readonly [number, number])[] => gaps.filter((g) => x + r > g[0] && x - r < g[1]).map((g) => [g[2], g[3]] as const);
  /** How far a row at y reaches under a gable. */
  const under = (y: number): [number, number] => { if (!w.hi) return [x0, x1]; let a = x0, b = x1; const d = (x1 - x0) / 60; while (a < b && hi(a) < y) a += d; while (b > a && hi(b) < y) b -= d; return [a, b]; };
  const back = (out: number, tone: string): void => { for (const [a, b] of spans(x0, x1, gaps.filter((g) => g[2] <= y0 + 0.05).map((g) => [g[0], g[1]] as const), 0.02)) h.sheet('plaster', a, b, y0, y1, tone, (x, y, z) => at(x, y, z + out), { top: w.hi ?? null, mute: true, k: 0.7, step: w.hi ? 0.6 : 3 }); };
  if (h.far) { h.sheet(kind === 'field' ? 'rubble' : kind === 'ashlar' || kind === 'brick' ? 'masonry' : 'plaster', x0, x1, y0, y1, c[0]!, at, { top: w.hi ?? null, step: w.hi ? 0.8 : 3, mute: kind !== 'field' && kind !== 'ashlar' && kind !== 'brick', k: 1.08 }); if (kind === 'logs') for (let y = y0 + 0.4; y < y1; y += 0.8) { const [a, b] = under(y); if (b - a > 0.4) h.lay('beam', { to: [b - a, 0.30, 0.16], c: c[1]!, by: (p, r, d) => at((a + b) / 2 + p, y + r, d) }); } return; }
  if (kind === 'logs') {
    back(-0.10, '#3b2f25'); const R = 0.155, step = 0.285, shift = o.turn ? step / 2 : 0;
    for (let y = y0 + step / 2 - shift, i = 0; y < y1 + 0.02; y += step, i++) { const [a, b] = under(y + 0.05); if (b - a < 0.3) continue; const wild = w.hi ? 0 : 0.30; for (const [p, q] of spans(a - wild, b + wild, across(y, R * 0.8), 0.14)) { const n = max(1, round((q - p) / 4.2)); for (let j = 0; j < n; j++) { const l = (q - p) / n, mid = p + (j + 0.5) * l, t = h.dice(0.94, 1.07), turned = (i + j) % 2 ? -1 : 1, roll = h.dice(0, 6), co = Math.cos(roll), si = Math.sin(roll); h.lay('pole', { to: [l + 0.02, null, null], c: c[i % 3]!, k: h.dice(0.95, 1.2), by: (x, u, v) => at(mid + turned * x, y + (u * co - v * si) * 1.55 * t, (u * si + v * co) * 1.55 * t) }); } } }
    return;
  }
  if (kind === 'boards' || kind === 'cane') {
    back(-0.05, kind === 'cane' ? '#4a3d28' : '#2f2720'); const B = kind === 'cane' ? 0.20 : 0.27, R = B / 0.121, n = max(1, round((x1 - x0) / B)), b = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * b, top = min(hi(x - b / 2), hi(x + b / 2), y1), t0 = hi(x - b / 2), t1 = hi(x + b / 2); for (const [p, q] of spans(y0 - (kind === 'boards' ? h.dice(0, 0.05) : 0), w.hi ? max(t0, t1) : top, up(x, b * 0.3), 0.08)) { const l = q - p, m = (p + q) / 2, tilt = h.dice(-0.006, 0.006); if (kind === 'cane') { h.lay('cane', { to: [l, null, null], c: c[i % 3]!, k: h.dice(0.9, 1.2), by: (u, v, d) => at(x + v * R, m + u, d * R + 0.02) }); continue; } h.lay('plank', { to: [l, b - 0.012, 0.055], c: c[(i * 7 + round(m)) % 3]!, k: h.dice(0.86, 1.2), by: (u, v, d) => at(x + v + tilt * u, w.hi ? min(m + u, hi(x + v)) : m + u, 0.02 + d) }); h.lay('plank', { to: [l, 0.075, 0.035], c: c[(i * 5) % 3]!, k: h.dice(0.8, 1.1), by: (u, v, d) => at(x + b / 2 + v, w.hi ? min(m + u, hi(min(x1, x + b / 2 + v))) : m + u, 0.058 + d) }); } }
    if (kind === 'cane') for (const y of [y0 + 0.35, (y0 + y1) / 2, y1 - 0.30]) { const [a, q0] = under(y); for (const [p, q] of spans(a, q0, across(y, 0.06), 0.3)) h.lay('cane', { to: [q - p, null, null], c: '#8a7340', by: (u, v, d) => at((p + q) / 2 + u, y + v, 0.115 + d) }); }
    return;
  }
  if (kind === 'planks') {
    back(-0.04, '#2f2720'); const n = max(1, round((y1 - y0) / 0.30)), b = (y1 - y0) / n;
    for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * b, [a, e] = under(y + b * 0.3); if (e - a < 0.2) continue; for (const [p, q] of spans(a, e, across(y, b * 0.35), 0.1)) { const m = max(1, round((q - p) / 3)); for (let j = 0; j < m; j++) { const l = (q - p) / m, x = p + (j + 0.5) * l, out = h.dice(0, 0.012); h.lay('plank', { to: [l - 0.006, b + 0.035, 0.05], c: c[(i + j) % 3]!, k: h.dice(0.88, 1.18), by: (u, v, d) => at(x + u, y + v, 0.03 + out + d - v * 0.10) }); } } } return;
  }
  if (kind === 'wattle') {
    // Hazel between stakes, and the loam has stayed on it only in places.
    h.sheet('plaster', x0, x1, y0, y1, c[0]!, (x, y, z) => at(x, y, z - 0.015), { top: w.hi ?? null, step: 0.6, k: 1.1 }); const nx = max(1, round((x1 - x0) / 1.55)), ny = max(1, round((y1 - y0) / 0.80)), a = (x1 - x0) / nx, b = (y1 - y0) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + (i + 0.5) * a, y = y0 + (j + 0.5) * b; if (gaps.some((g) => x + a * 0.42 > g[0] && x - a * 0.42 < g[1] && y + b * 0.4 > g[2] && y - b * 0.4 < g[3]) || hi(x - a / 2) < y + b / 2 || hi(x + a / 2) < y + b / 2 || h.r() < (j > 0 ? 0.34 : 0.12)) continue; h.lay('wattle', { to: [a + 0.04, b + 0.03, null], c: '#7d6a4d', k: h.dice(0.85, 1.15), by: (u, v, d) => at(x + u, y + v, 0.03 + d) }); }
    for (let i = 0; i <= nx; i++) { const x = x0 + i * a, t = hi(min(x1 - 0.05, max(x0 + 0.05, x))); for (const [p, q] of spans(y0, t, up(x, 0.05), 0.2)) h.lay('pole', { to: [q - p, null, null], c: '#6b5a44', by: (u, v, d) => at(x + v * 0.55, (p + q) / 2 + u, 0.055 + d * 0.55) }); } return;
  }
  // Stone, in rows. Bricks are small, field stones are what the field gave. Above the heads of people in the street a sheet, and only what stands out of it by itself.
  const field = kind === 'field', brick = kind === 'brick', small = brick ? 0.26 : field ? 0.35 : 0.38, broad = brick ? [0.42, 0.72] as const : field ? [0.38, 0.86] as const : [0.45, 1.0] as const, high = Math.max(y0, 4.3), one = (mid: number, y: number, l: number, rh: number, out: number): void => { const turned = h.r() < 0.5 ? -1 : 1, tone = c[Math.floor(h.r() * 3)]!; h.lay(field ? 'stone' : 'ashlar', { to: [l - 0.012, field ? rh * 1.05 : rh - 0.012, 0.24], c: tone, k: h.dice(0.95, 1.2), by: (u, v, d) => at(mid + turned * u, w.hi ? min(hi(min(x1, max(x0, mid + turned * u))), y + v) : y + v, d - 0.07 + out) }); };
  if (y1 > high + 0.6) {
    const col = c[0]!; for (const [a, b] of spans(x0, x1, gaps.filter((g) => g[3] > high && g[2] < y1).map((g) => [g[0], g[1]] as const), 0.02)) h.sheet(field ? 'rubble' : 'masonry', a, b, high, y1, col, at, { top: w.hi ?? null, step: w.hi ? 0.6 : 3, k: 1.1 }); for (const g of gaps) if (g[3] > high && g[2] < y1) { if (g[2] > high) h.sheet(field ? 'rubble' : 'masonry', g[0], g[1], high, g[2], col, at, { k: 1.1 }); if (g[3] < y1) h.sheet(field ? 'rubble' : 'masonry', g[0], g[1], g[3], y1, col, at, { k: 1.1, top: w.hi ?? null, step: 0.3 }); }
    for (let n = round((x1 - x0) * (y1 - high) * 0.8); n > 0; n--) { const x = h.dice(x0 + 0.4, x1 - 0.4), y = h.dice(high + 0.1, y1 - 0.2), l = h.dice(broad[0], broad[1]), rh = small * h.dice(0.85, 1.15); if (y + rh / 2 > min(hi(x - l / 2), hi(x + l / 2)) || gaps.some((g) => x + l / 2 > g[0] && x - l / 2 < g[1] && y + rh / 2 > g[2] && y - rh / 2 < g[3])) continue; one(x, y, l, rh, h.dice(0.0, 0.045)); }
    // Its corners are stones all the way up.
    if (!w.hi) for (let y = high + small / 2, i = 0; y < y1 - small * 0.3; y += small, i++) for (const e of [-1, 1]) { const l = i % 2 ? 0.45 : 0.72; one(e < 0 ? x0 + l / 2 : x1 - l / 2, y, l, small, 0.035); }
  }
  const top = y1 > high + 0.6 ? high : y1; if (top > y0 + 0.05) {
    const rows = max(1, round((top - y0) / small)), rh = (top - y0) / rows; back(-0.07, '#4b4336');
    for (let i = 0; i < rows; i++) { const y = y0 + (i + 0.5) * rh, [a, e] = under(y - rh * 0.3); if (e - a < 0.15) continue; for (const [p, q] of spans(a, e, across(y, rh * 0.35), 0.10)) for (let x = p; x < q - 0.01;) { let l = h.dice(broad[0], broad[1]); if (q - x - l < broad[0] * 0.7) l = q - x; one(x + l / 2, y, l, rh, h.dice(-0.02, 0.022)); x += l; } }
  }
  void abs; void ceil; void PI;
}
/** A carved board along a wall, piece by piece. */
export function band(h: Heap, part: 'fret' | 'frieze', x0: number, x1: number, y: number, high: number, c: string, at: Map3, gaps: readonly Gap[] = []): void {
  if (h.far) return; const natural = part === 'fret' ? 1.6 : 2.0; for (const [a, b] of spans(x0, x1, gaps.filter((g) => y + high / 2 > g[2] && y - high / 2 < g[3]).map((g) => [g[0], g[1]] as const), 0.3)) { const n = max(1, round((b - a) / natural)), l = (b - a) / n; for (let i = 0; i < n; i++) h.lay(part, { to: [l, high, null], c, k: 1.1, by: (u, v, d): V3 => at(a + (i + 0.5) * l + u, y + v, d) }); }
}
