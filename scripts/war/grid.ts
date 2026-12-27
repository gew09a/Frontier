import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BOOKS, CONTINENT_BOUNDS, CONTINENT_CLIMB, contHeight, contRoadDistance, onFoot, regionAt, ruled, surveyOf, theLand, waterAt } from '@frontier/shared';

/**
 * Where an army can walk, on a grid of 10 m over the whole continent, and the cheapest way from one place to all
 * others. Only for the scripts that place holds and bake their ways: it takes some seconds and forty megabytes.
 */
export const STEP = 10;
const B = CONTINENT_BOUNDS, N = Math.round((B.maxX - B.minX) / STEP);
export interface Grid { cost: Float32Array; at(x: number, z: number): number; x(i: number): number; z(i: number): number }
/** Half a minute the first time; the second time it comes from /tmp, as long as the land is the same. */
export function layGrid(cache = `/tmp/w-logs/war/grid-${theLand().hash ?? 'stub'}-${BOOKS.map((b) => b.id).filter(ruled).join('-')}.raw`): Grid {
  const high = new Float32Array(N * N), cost = new Float32Array(N * N), X = (i: number): number => B.minX + (i % N + 0.5) * STEP, Z = (i: number): number => B.minZ + (Math.floor(i / N) + 0.5) * STEP;
  const out: Grid = { cost, at: (x, z) => Math.max(0, Math.min(N - 1, Math.floor((z - B.minZ) / STEP))) * N + Math.max(0, Math.min(N - 1, Math.floor((x - B.minX) / STEP))), x: X, z: Z };
  if (existsSync(cache)) { const b = readFileSync(cache); cost.set(new Float32Array(b.buffer, b.byteOffset, N * N)); return out; }
  for (let i = 0; i < N * N; i++) high[i] = contHeight(X(i), Z(i));
  // Where the land has its new shape the Host goes where people go: round every wall (shared/realm/foot.ts).
  const feet = BOOKS.map((b) => b.id).filter(ruled).map((r) => ({ r, s: surveyOf(r)!, f: onFoot(r) })), shut = (x: number, z: number): boolean => feet.some(({ r, s, f }) => x > s.minX && x < s.maxX && z > s.minZ && z < s.maxZ && regionAt(x, z) === r && !f.reach(x, z, 3));
  for (let i = 0; i < N * N; i++) {
    const cx = i % N, cz = Math.floor(i / N);
    if (cx < 3 || cz < 3 || cx >= N - 3 || cz >= N - 3) { cost[i] = Infinity; continue; }
    const x = X(i), z = Z(i), road = contRoadDistance(x, z);
    // A road that only touches the square is a way through all the same.
    if (road < 5.5) { cost[i] = road < 1 ? 0.55 : 0.7; continue; }
    // A brook that runs between two squares is deep water all the same.
    const w = waterAt(x, z);
    let deep = false;
    for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]] as const) { const q = dx || dz ? waterAt(x + dx, z + dz) : w; if (q && (q.kind === 'lava' || q.depth > 1.05)) { deep = true; break; } }
    if (deep) { cost[i] = Infinity; continue; }
    // The steepest step to a neighbour, and a closer look in between: a wall three metres wide stops an army as well.
    let steep = Math.max(Math.abs(high[i + 1]! - high[i - 1]!), Math.abs(high[i + N]! - high[i - N]!)) / (2 * STEP);
    for (const [dx, dz] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]] as const) steep = Math.max(steep, Math.abs(contHeight(x + dx * 1.8, z + dz * 1.8) - contHeight(x + dx * 0.4, z + dz * 0.4)) / 3.5);
    cost[i] = steep > CONTINENT_CLIMB * 0.93 || shut(x, z) ? Infinity : 1 + steep * steep * 11 + (w ? 3 : 0) + (road < 14 ? -0.2 : 0);
  }
  try { mkdirSync(cache.slice(0, cache.lastIndexOf('/')), { recursive: true }); writeFileSync(cache, new Uint8Array(cost.buffer)); } catch { /* only a cache */ }
  return out;
}
export interface Field { far: Float32Array; back: Int32Array }
/** Dijkstra with a heap; `until` stops it early. The unit is metres of easy going. */
export function spread(g: Grid, fromX: number, fromZ: number, until = Infinity): Field {
  const far = new Float32Array(N * N).fill(Infinity), back = new Int32Array(N * N).fill(-1), heap: number[] = [], key: number[] = [];
  const push = (i: number, k: number): void => { let n = heap.length; heap.push(i); key.push(k); while (n > 0) { const p = (n - 1) >> 1; if (key[p]! <= k) break; heap[n] = heap[p]!; key[n] = key[p]!; n = p; } heap[n] = i; key[n] = k; };
  const pop = (): number => { const top = heap[0]!, i = heap.pop()!, k = key.pop()!, len = heap.length; if (len > 0) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= len) break; if (c + 1 < len && key[c + 1]! < key[c]!) c++; if (key[c]! >= k) break; heap[n] = heap[c]!; key[n] = key[c]!; n = c; } heap[n] = i; key[n] = k; } return top; };
  let s = g.at(fromX, fromZ);
  if (!Number.isFinite(g.cost[s]!)) { let best = Infinity; for (let r = -6; r <= 6; r++) for (let q = -6; q <= 6; q++) { const i = s + r * N + q; if (Number.isFinite(g.cost[i]!) && Math.hypot(r, q) < best) { best = Math.hypot(r, q); s = i; } } }
  far[s] = 0; push(s, 0);
  const done = new Uint8Array(N * N);
  while (heap.length > 0) {
    const i = pop();
    if (done[i]) continue;
    done[i] = 1;
    if (far[i]! > until) break;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const j = i + dz * N + dx, c = g.cost[j];
      if (c === undefined || !Number.isFinite(c) || (dx && dz && (!Number.isFinite(g.cost[i + dx]!) || !Number.isFinite(g.cost[i + dz * N]!)))) continue;
      const d = far[i]! + (c + g.cost[i]!) * 0.5 * STEP * (dx && dz ? Math.SQRT2 : 1);
      if (d < far[j]!) { far[j] = d; back[j] = i; push(j, d); }
    }
  }
  return { far, back };
}
/** From a place back to where the field began, as points, both ends included. */
export function wayBack(g: Grid, f: Field, x: number, z: number): { x: number; z: number }[] { const out: { x: number; z: number }[] = []; for (let i = g.at(x, z); i >= 0; i = f.back[i]!) out.push({ x: g.x(i), z: g.z(i) }); return out; }
