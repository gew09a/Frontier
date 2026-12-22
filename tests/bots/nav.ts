import { NODES, NODE_IDS, PLAYER_RADIUS, ROADS, neighbors, type CollisionWorld, type NodeId } from '@frontier/shared';
import { isClear, steerToward } from '../../packages/server/src/sim/ai/steering.ts';
import type { Bot } from './client.ts';

/** Finding the way like a player with a map: along the roads between towns, around the houses inside them. */
export interface Spot { x: number; z: number }
const dist = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

const CELL = 0.9, BODY = PLAYER_RADIUS + 0.12, MAX_CELLS = 9000;
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]] as const;

const straight = (world: CollisionWorld, a: Spot, b: Spot): boolean => {
  const n = Math.ceil(dist(a, b) / 0.45);
  for (let i = 1; i <= n; i++) if (!isClear(world, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, BODY)) return false;
  return true;
};

/** A* over a coarse grid, ends within `reach` of the goal. Null if there is no way, or it is too far to be worth looking for. */
export function findPath(world: CollisionWorld, from: Spot, to: Spot, reach = 1.2): Spot[] | null {
  if (straight(world, from, to)) return [to];
  const at = (i: number, j: number): Spot => ({ x: from.x + i * CELL, z: from.z + j * CELL }), key = (i: number, j: number): number => (i + 2000) * 4001 + j + 2000;
  interface Cell { i: number; j: number; g: number; f: number; via: Cell | null }
  const heap: Cell[] = [], best = new Map<number, number>(), free = new Map<number, boolean>();
  const push = (c: Cell): void => { let k = heap.push(c) - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p]!.f <= c.f) break; heap[k] = heap[p]!; k = p; } heap[k] = c; };
  const pop = (): Cell => {
    const top = heap[0]!, end = heap.pop()!;
    if (heap.length > 0) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1]!.f < heap[c]!.f) c++; if (heap[c]!.f >= end.f) break; heap[k] = heap[c]!; k = c; } heap[k] = end; }
    return top;
  };
  push({ i: 0, j: 0, g: 0, f: dist(from, to), via: null });
  for (let seen = 0; heap.length > 0 && seen < MAX_CELLS; seen++) {
    const c = pop(), p = at(c.i, c.j);
    if (dist(p, to) <= reach) {
      const cells: Spot[] = [];
      for (let n: Cell | null = c; n; n = n.via) cells.unshift(at(n.i, n.j));
      // Pull the string tight, or it would look like walking on tiles.
      const out: Spot[] = [];
      for (let k = 0; k < cells.length - 1;) { let far = k + 1; for (let m = Math.min(cells.length - 1, k + 24); m > k + 1; m -= 2) if (straight(world, cells[k]!, cells[m]!)) { far = m; break; } out.push(cells[far]!); k = far; }
      return out.length > 0 ? out : [to];
    }
    for (const [di, dj, cost] of DIRS) {
      const i = c.i + di, j = c.j + dj, k = key(i, j), g = c.g + cost * CELL;
      if (g >= (best.get(k) ?? Infinity)) continue;
      let ok = free.get(k);
      if (ok === undefined) { const q = at(i, j); free.set(k, ok = isClear(world, q.x, q.z, BODY)); }
      if (!ok) continue;
      best.set(k, g);
      push({ i, j, g, f: g + dist(at(i, j), to), via: c });
    }
  }
  return null;
}

export const nearestNode = (p: Spot): NodeId => NODE_IDS.reduce((a, b) => (dist(NODES[b], p) < dist(NODES[a], p) ? b : a));

function roadBetween(a: NodeId, b: NodeId): Spot[] {
  const via = new Map<NodeId, NodeId | null>([[a, null]]), queue: NodeId[] = [a];
  for (let cur = queue.shift(); cur && !via.has(b); cur = queue.shift()) for (const nb of neighbors(cur)) if (!via.has(nb) && NODES[nb].kind !== 'heartland') { via.set(nb, cur); queue.push(nb); }
  const stops: NodeId[] = [];
  for (let n: NodeId | null | undefined = b; n; n = via.get(n)) stops.unshift(n);
  return stops.slice(1).flatMap((n, i) => { const from = stops[i]!, r = ROADS.find((o) => (o.a === from && o.b === n) || (o.b === from && o.a === n))!; return r.a === from ? r.points : [...r.points].reverse(); });
}

/** Walks one bot to a place. `step` is called ten times a second or so. */
export class Walker {
  private goal: Spot | null = null;
  private points: Spot[] = [];
  private side = 0;
  private best = Infinity;
  private bestAt = 0;
  private stuck = 0;
  /** Times the way had to be thought over because it did not work out. */
  replans = 0;

  private plan(bot: Bot, to: Spot): void {
    const me = bot.predicted;
    this.goal = { ...to };
    this.side = 0;
    this.best = Infinity;
    this.bestAt = performance.now();
    if (dist(me, to) < 75) { const p = findPath(bot.world, me, to); if (p) { this.points = p; return; } }
    const road = roadBetween(nearestNode(me), nearestNode(to));
    if (road.length === 0) { this.points = [to]; return; }
    const near = (p: Spot): number => road.reduce((b, q, i) => (dist(q, p) < dist(road[b]!, p) ? i : b), 0);
    const i0 = near(me), i1 = Math.max(i0, near(to));
    this.points = [...(findPath(bot.world, me, road[i0]!, 2.5) ?? [road[i0]!]), ...road.slice(i0 + 1, i1 + 1), to];
  }

  reset(): void { this.goal = null; this.points = []; this.stuck = 0; }

  /** True once within `reach`. */
  step(bot: Bot, to: Spot, reach: number): boolean {
    const me = bot.predicted, now = performance.now();
    if (dist(me, to) <= reach) { bot.stop(); this.reset(); return true; }
    if (!this.goal || dist(this.goal, to) > 1.5) this.plan(bot, to);
    while (this.points.length > 1 && dist(me, this.points[0]!) < (this.points.length > 2 && dist(this.points[0]!, this.points[1]!) > 5 ? 2.5 : 0.9)) { this.points.shift(); this.best = Infinity; }
    const next = this.points[0]!, d = dist(me, next);
    if (this.points.length === 1 && dist(next, to) > 1.5 && d < 1) { this.plan(bot, to); return false; }
    if (d < this.best - 0.2) { this.best = d; this.bestAt = now; }
    else if (now - this.bestAt > 1500) {
      this.replans++;
      // The road itself may be in the way: a waystone stands in the middle of every town.
      if (++this.stuck % 2 === 1 && this.points.length > 1) { this.points = [...(findPath(bot.world, me, this.points[1]!, 2) ?? []), ...this.points.slice(1)]; this.best = Infinity; this.bestAt = now; } else this.plan(bot, to);
    }
    const dir = steerToward(bot.world, me.x, me.z, next.x, next.z, PLAYER_RADIUS, this.side);
    this.side = dir.side;
    bot.input.mx = dir.x;
    bot.input.mz = dir.z;
    if (dir.x !== 0 || dir.z !== 0) bot.input.yaw = Math.atan2(dir.x, dir.z);
    return false;
  }
}
