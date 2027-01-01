import { PLAYER_RADIUS, createCollisionWorld, lineOfSightBlocked, type CollisionWorld } from '@frontier/shared';
import { PIT, PIT_GATES } from '@frontier/shared/proving';
import { isClear } from '../../../sim/ai/steering.ts';

/**
 * How one gets about in the pit: a grid of places one can stand on, and the shortest way over it. People see where they can walk; bots
 * are told. Laid out once, with the gates open, because while they are shut no bot goes anywhere.
 */
export interface Spot { x: number; z: number }
const CELL = 0.75, { minX, maxX, minZ, maxZ } = PIT.bounds, W = Math.ceil((maxX - minX) / CELL), D = Math.ceil((maxZ - minZ) / CELL);
/** Nobody walks up something steeper than this, and half a step is none. */
const STEEP = 0.8, CURB = 0.35;
/** A little more than he is wide, so that he does not scrape along every wall. */
const ROOM = PLAYER_RADIUS + 0.12;
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

interface Ground { readonly world: CollisionWorld; readonly free: Uint8Array; readonly high: Float32Array }
let laid: Ground | null = null;
function ground(): Ground {
  if (laid) return laid;
  const gates = new Set<unknown>(PIT_GATES), world = createCollisionWorld(PIT.bounds, PIT.colliders.filter((c) => !gates.has(c)), PIT.height, PIT.climb), free = new Uint8Array(W * D), high = new Float32Array(W * D);
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = xOf(i), z = zOf(j); free[j * W + i] = isClear(world, x, z, ROOM) ? 1 : 0; high[j * W + i] = PIT.height(x, z); }
  // Outside the rim one could walk as well, and nobody ever gets there: only what hangs together with the middle counts.
  const reached = new Uint8Array(W * D), todo = [indexOf(4, 0)];
  while (todo.length > 0) { const c = todo.pop()!; if (reached[c] || !free[c]) continue; reached[c] = 1; const i = c % W, j = (c - i) / W; if (i > 0) todo.push(c - 1); if (i < W - 1) todo.push(c + 1); if (j > 0) todo.push(c - W); if (j < D - 1) todo.push(c + W); }
  return laid = { world, free: reached, high };
}
const xOf = (i: number): number => minX + (i + 0.5) * CELL, zOf = (j: number): number => minZ + (j + 0.5) * CELL;
const within = (v: number, n: number): number => Math.max(0, Math.min(n - 1, v));
const indexOf = (x: number, z: number): number => within(Math.floor((z - minZ) / CELL), D) * W + within(Math.floor((x - minX) / CELL), W);
const climbs = (from: number, to: number, far: number): boolean => to - from <= Math.max(CURB, far * STEEP);

/** Somebody can stand there. */
export const isFree = (x: number, z: number): boolean => x > minX && x < maxX && z > minZ && z < maxZ && ground().free[indexOf(x, z)] === 1;
/** From here straight to there on one's feet. */
export function straight(x: number, z: number, tx: number, tz: number): boolean {
  const g = ground(), far = Math.hypot(tx - x, tz - z), n = Math.max(1, Math.ceil(far / 0.4));
  let high = PIT.height(x, z);
  for (let i = 1; i <= n; i++) { const px = x + ((tx - x) * i) / n, pz = z + ((tz - z) * i) / n, h = PIT.height(px, pz); if (!g.free[indexOf(px, pz)] || !climbs(high, h, far / n)) return false; high = h; }
  return true;
}
export const sees = (a: Spot, b: Spot): boolean => !lineOfSightBlocked(ground().world, a.x, a.z, b.x, b.z);

/** The free place nearest to this one. */
function nearestFree(c: number): number {
  const { free } = ground();
  if (free[c]) return c;
  const i0 = c % W, j0 = (c - i0) / W;
  for (let r = 1; r < 8; r++) for (let j = Math.max(0, j0 - r); j <= Math.min(D - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(W - 1, i0 + r); i++) if (free[j * W + i]) return j * W + i;
  return c;
}
const cost = new Float32Array(W * D), from = new Int32Array(W * D), stamp = new Uint32Array(W * D), shut = new Uint32Array(W * D);
let run = 0;
/** Where to go next to get there: the farthest point of the way one can walk straight to. Null: there is no way. */
export function wayTo(a: Spot, b: Spot): Spot | null {
  if (straight(a.x, a.z, b.x, b.z)) return b;
  const { free, high } = ground(), start = nearestFree(indexOf(a.x, a.z)), goal = nearestFree(indexOf(b.x, b.z)), gi = goal % W, gj = (goal - gi) / W;
  const rest = (c: number): number => { const di = Math.abs((c % W) - gi), dj = Math.abs(Math.floor(c / W) - gj); return Math.max(di, dj) + 0.414 * Math.min(di, dj); };
  const heap: { c: number; f: number }[] = [], push = (c: number, f: number): void => { let i = heap.push({ c, f }) - 1; while (i > 0) { const up = (i - 1) >> 1; if (heap[up]!.f <= heap[i]!.f) break; [heap[up], heap[i]] = [heap[i]!, heap[up]!]; i = up; } };
  const pop = (): number => { const top = heap[0]!, last = heap.pop()!; if (heap.length > 0) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l]!.f < heap[m]!.f) m = l; if (r < heap.length && heap[r]!.f < heap[m]!.f) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i]!, heap[m]!]; i = m; } } return top.c; };
  run++; cost[start] = 0; stamp[start] = run; from[start] = -1; push(start, rest(start));
  while (heap.length > 0) {
    const c = pop();
    if (shut[c] === run) continue;
    shut[c] = run;
    if (c === goal) {
      const way: number[] = [];
      for (let k = c; k !== -1; k = from[k]!) way.push(k);
      // From the far end: the first that can be walked to straight.
      for (const k of way) { const x = xOf(k % W), z = zOf(Math.floor(k / W)); if (straight(a.x, a.z, x, z)) return { x, z }; }
      const k = way.at(-2) ?? c;
      return { x: xOf(k % W), z: zOf(Math.floor(k / W)) };
    }
    const i = c % W, j = (c - i) / W;
    for (const [di, dj] of AROUND) {
      const ni = i + di, nj = j + dj, k = nj * W + ni, far = di !== 0 && dj !== 0 ? 1.414 : 1;
      if (ni < 0 || nj < 0 || ni >= W || nj >= D || !free[k] || shut[k] === run || !climbs(high[c]!, high[k]!, far * CELL) || (far > 1 && (!free[c + di] || !free[c + dj * W]))) continue;
      const g = cost[c]! + far;
      if (stamp[k] === run && cost[k]! <= g) continue;
      stamp[k] = run; cost[k] = g; from[k] = c; push(k, g + rest(k));
    }
  }
  return null;
}
/** Places within reach of somebody, in rings around him: for whoever looks for cover, or for room. */
export function placesAround(at: Spot, far: number): Spot[] {
  const out: Spot[] = [];
  for (let r = 3; r <= far; r += 3) for (let k = 0, n = 8 + r; k < n; k++) { const a = (k / n) * Math.PI * 2, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r; if (isFree(x, z)) out.push({ x, z }); }
  return out;
}
