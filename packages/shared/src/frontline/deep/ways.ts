import { hypot } from '../../exact.ts';
import { contRoadDistance, theLand } from '../../continent/index.ts';

/**
 * A way on foot across country, from the coarse land alone: no square of it is laid out for that, so it may lead anywhere. Round cliffs and deep water, by the
 * road where there is one. Trees, houses and fences are not in it: whoever walks it steers round those himself. Some milliseconds for half a kilometre.
 */
export interface Pt { readonly x: number; readonly z: number }
/** Metres between two points of the grid; room round the two ends; and so many points at the most on a side. */
const STEP = 8, ROOM = 120, SIDE = 260;
/** Rise over run on which nobody keeps his feet, whichever way he goes over it, and how deep one still wades. */
const STEEP = 0.66, WADES = 0.7, /** Where there is no other way: over what one just gets up. */ HARD = 1.05;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Null: there is none, or it is too far to ask. */
export const footWay = (a: Pt, b: Pt): Pt[] | null => search(a, b, STEEP) ?? search(a, b, HARD);
function search(a: Pt, b: Pt, most: number): Pt[] | null {
  const l = theLand(); if (!l.sampleGrid) return [a, b];
  const far = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)), step = STEP * Math.max(1, Math.ceil((far + 2 * ROOM) / STEP / SIDE)), n = Math.ceil((far + 2 * ROOM) / step) + 1;
  const x0 = Math.floor(((a.x + b.x) / 2 - ((n - 1) * step) / 2) / step) * step, z0 = Math.floor(((a.z + b.z) / 2 - ((n - 1) * step) / 2) / step) * step, N = n * n, height = new Float32Array(N), waterLevel = new Float32Array(N);
  l.sampleGrid(x0, z0, step, n, { height, waterLevel });
  const at = (p: Pt): number => Math.min(n - 1, Math.max(0, Math.round((p.z - z0) / step))) * n + Math.min(n - 1, Math.max(0, Math.round((p.x - x0) / step)));
  const tilt = (i: number): number => { const c = i % n, r = (i - c) / n, at_ = (cc: number, rr: number): number => height[Math.min(n - 1, Math.max(0, rr)) * n + Math.min(n - 1, Math.max(0, cc))]!; return hypot(at_(c + 1, r) - at_(c - 1, r), at_(c, r + 1) - at_(c, r - 1)) / (2 * step); };
  const road = new Float32Array(N).fill(NaN), costOf = (i: number): number => { let r = road[i]!; if (r !== r) { const x = x0 + (i % n) * step, z = z0 + Math.floor(i / n) * step; road[i] = r = contRoadDistance(x, z) < step * 0.6 ? 0.8 : 1; } const deep = waterLevel[i]! > height[i]! ? waterLevel[i]! - height[i]! : 0; const steep = r === 1 ? tilt(i) : 0; return (deep > WADES && r === 1) || steep > most ? 0 : deep > 0.25 && r === 1 ? 1.7 : r * (1 + 1.5 * steep * steep); };
  const from = at(a), to = at(b), g = new Float32Array(N).fill(Infinity), back = new Int32Array(N).fill(-1), shut = new Uint8Array(N), heap: number[] = [], f = new Float32Array(N);
  const guess = (i: number): number => hypot((i % n) - (to % n), Math.floor(i / n) - Math.floor(to / n)) * step * 0.8;
  const less = (p: number, q: number): boolean => f[p]! < f[q]!;
  const push = (i: number): void => { let k = heap.push(i) - 1; while (k > 0) { const u = (k - 1) >> 1; if (!less(i, heap[u]!)) break; heap[k] = heap[u]!; k = u; } heap[k] = i; };
  const pop = (): number => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && less(heap[c + 1]!, heap[c]!)) c++; if (!less(heap[c]!, last)) break; heap[k] = heap[c]!; k = c; } heap[k] = last; } return top; };
  g[from] = 0; f[from] = guess(from); push(from);
  while (heap.length) {
    const i = pop(); if (shut[i]) continue; shut[i] = 1; if (i === to) break;
    const c = i % n, r = (i - c) / n;
    for (const [dc, dr] of DIRS) {
      const cc = c + dc, rr = r + dr; if (cc < 0 || rr < 0 || cc >= n || rr >= n) continue; const j = rr * n + cc; if (shut[j]) continue;
      const m = (dc && dr ? 1.4142135623730951 : 1) * step, slope = Math.abs(height[j]! - height[i]!) / m, k = costOf(j); if ((slope > most || k === 0) && j !== to && i !== from) continue;
      const e = g[i]! + m * (k || 4) * (1 + slope * 1.6); if (e >= g[j]!) continue; g[j] = e; f[j] = e + guess(j); back[j] = i; push(j);
    }
  }
  if (back[to] === -1 && to !== from) return null;
  const cells: number[] = []; for (let i = to; i !== -1; i = back[i]!) cells.push(i); cells.reverse();
  // Straight where one can go straight: the corners are kept, and nothing further apart than some steps, so that whoever walks it keeps to it.
  const pt = (i: number): Pt => ({ x: x0 + (i % n) * step, z: z0 + Math.floor(i / n) * step }), open = (i: number, j: number): boolean => { const p = pt(i), q = pt(j), l = hypot(q.x - p.x, q.z - p.z), s = Math.max(1, Math.ceil(l / (step * 0.7))); let h = height[i]!; for (let k = 1; k <= s; k++) { const o = at({ x: p.x + ((q.x - p.x) * k) / s, z: p.z + ((q.z - p.z) * k) / s }); if (costOf(o) === 0 || Math.abs(height[o]! - h) > (most * 0.8 * l) / s + 0.4) return false; h = height[o]!; } return true; };
  const out: Pt[] = [{ x: a.x, z: a.z }]; for (let i = 0; i < cells.length - 1;) { let k = i + 1; for (let j = Math.min(cells.length - 1, i + 6); j > k; j--) if (open(cells[i]!, cells[j]!)) { k = j; break; } i = k; if (i < cells.length - 1) out.push(pt(cells[i]!)); }
  out.push({ x: b.x, z: b.z }); return out;
}
export const wayLengthOf = (p: readonly Pt[]): number => p.reduce((m, q, i) => (i ? m + hypot(q.x - p[i - 1]!.x, q.z - p[i - 1]!.z) : 0), 0);
/** Where one is after so many metres of it, which way one looks, and which point comes next. */
export function onWay(p: readonly Pt[], m: number, out = { x: 0, z: 0, yaw: 0, next: 1 }): typeof out {
  for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!, l = hypot(b.x - a.x, b.z - a.z); if (m <= l || i === p.length - 1) { const k = l ? Math.max(0, Math.min(1, m / l)) : 1; out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k; out.yaw = Math.atan2(b.x - a.x, b.z - a.z); out.next = i; return out; } m -= l; }
  const q = p[p.length - 1]!; out.x = q.x; out.z = q.z; out.next = p.length - 1; return out;
}
/** Metres along it that lie nearest to a spot. */
export function alongWay(p: readonly Pt[], x: number, z: number): number {
  let best = 0, d = Infinity, gone = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!, l = hypot(b.x - a.x, b.z - a.z) || 1, k = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (l * l))), e = hypot(a.x + (b.x - a.x) * k - x, a.z + (b.z - a.z) * k - z); if (e < d) { d = e; best = gone + l * k; } gone += l; } return best;
}
