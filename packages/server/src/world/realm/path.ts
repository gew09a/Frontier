import { CONTINENT_CLIMB, contRoadDistance, getsUp, resolveCollisions, type CollisionWorld } from '@frontier/shared';

/**
 * A way on foot for people who are walked somewhere: round houses, trees and rocks, over the bridge rather than
 * through the river, on the road where there is one. Whoever plans a quest says from where to where, and the land may
 * change in between. Looking for it takes a tenth of a second or two, so it is done a little every tick.
 */
interface Spot { x: number; z: number }
export interface Search { /** Goes on looking for so many ms. Null: not there yet. */ advance(ms: number): readonly Spot[] | null }

/** Metres between two steps of the search, and how much room somebody needs. */
const GRID = 3, ROOM = 0.45;
/** Metres from one look to the next: a fence with room on both sides of it is a little over one metre thick. */
const LOOK = 0.95;
/** Deeper than this is swimming: only where there is no other way within reason. */
const WADE = 0.9, SWIMMING = 7, ROAD = 0.75;
/** Out of the doorway they stand in they always get. */
const DOOR = 4.5;
/** After so many places it is given up, and they walk straight. */
const MOST = 90_000;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export function searchWay(world: CollisionWorld, a: Spot, b: Spot): Search {
  const free = (x: number, z: number): boolean => { const p = resolveCollisions(world, x, z, ROOM); return Math.hypot(p.x - x, p.z - z) < 0.03; };
  const deep = (x: number, z: number): boolean => { const w = world.water?.(x, z); return w != null && w.level - world.height(x, z) > WADE; };
  /** From one point to another close by without climbing or walking into anything. */
  const open = (p: Spot, q: Spot, dry: boolean): boolean => {
    const l = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.ceil(l / LOOK));
    let h = world.height(p.x, p.z);
    for (let i = 1; i <= n; i++) {
      const x = p.x + ((q.x - p.x) * i) / n, z = p.z + ((q.z - p.z) * i) / n, y = world.height(x, z), wet = deep(x, z);
      if ((dry && wet) || !free(x, z) || (!wet && Math.abs(y - h) > (CONTINENT_CLIMB * 0.92 * l) / n)) return false;
      h = y;
    }
    return getsUp(world, p.x, p.z, q.x, q.z);
  };

  // Places by number: steps from the start, east and south.
  const key = (i: number, k: number): number => (i + 2048) * 4096 + (k + 2048), spot = (n: number): Spot => ({ x: a.x + (Math.floor(n / 4096) - 2048) * GRID, z: a.z + ((n % 4096) - 2048) * GRID });
  const cost = new Map<number, number>([[key(0, 0), 0]]), back = new Map<number, number>(), closed = new Set<number>();
  const guess = (p: Spot): number => Math.hypot(p.x - b.x, p.z - b.z) * ROAD;
  // A heap of [estimate, place], the smallest first.
  const heap: [number, number][] = [[guess(a), key(0, 0)]];
  const push = (e: [number, number]): void => { let i = heap.push(e) - 1; while (i > 0) { const up = (i - 1) >> 1; if (heap[up]![0] <= e[0]) break; heap[i] = heap[up]!; i = up; } heap[i] = e; };
  const pop = (): [number, number] => {
    const top = heap[0]!, last = heap.pop()!;
    if (heap.length > 0) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1]![0] < heap[c]![0]) c++; if (heap[c]![0] >= last[0]) break; heap[i] = heap[c]!; i = c; } heap[i] = last; }
    return top;
  };

  /** Corners only: everything between two of them can be walked straight. */
  const pulled = (way: readonly Spot[]): Spot[] => {
    const out: Spot[] = [way[0]!];
    for (let i = 0; i < way.length - 1;) {
      let far = i + 1;
      for (let k = Math.min(way.length - 1, i + 10); k > far; k--) if (open(way[i]!, way[k]!, true)) { far = k; break; }
      out.push(way[far]!); i = far;
    }
    return out;
  };

  let done: readonly Spot[] | null = null;
  return {
    advance(ms) {
      if (done) return done;
      const until = performance.now() + ms;
      for (let n = 0; heap.length > 0 && closed.size < MOST; n++) {
        if (n % 16 === 15 && performance.now() > until) return null;
        const [, at] = pop();
        if (closed.has(at)) continue;
        closed.add(at);
        const p = spot(at);
        if (Math.hypot(p.x - b.x, p.z - b.z) < GRID * 1.6) {
          // Where they are going there may stand a well: then beside it.
          const way: Spot[] = free(b.x, b.z) && !deep(b.x, b.z) ? [{ x: b.x, z: b.z }] : [];
          for (let k: number | undefined = at; k !== undefined; k = back.get(k)) way.push(spot(k));
          return done = pulled(way.reverse());
        }
        const i = Math.floor(at / 4096) - 2048, k = (at % 4096) - 2048, here = cost.get(at)!;
        for (const [di, dk] of DIRS) {
          const to = key(i + di, k + dk), q = spot(to);
          if (Math.abs(i + di) > 2000 || Math.abs(k + dk) > 2000 || closed.has(to)) continue;
          const c = here + Math.hypot(di, dk) * GRID * (deep(q.x, q.z) ? SWIMMING : contRoadDistance(q.x, q.z) < 0 ? ROAD : 1);
          // The dear question last.
          if (c >= (cost.get(to) ?? Infinity) || (Math.hypot(q.x - a.x, q.z - a.z) > DOOR && !open(p, q, false))) continue;
          cost.set(to, c); back.set(to, at); push([c + guess(q), to]);
        }
      }
      return done = [a, b];
    },
  };
}
