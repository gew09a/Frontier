import { CONTINENT_BOUNDS as b, contRoadDistance, contSlope, holdOn, waterAt } from '@frontier/shared';

/**
 * How somebody gets from one place to another who does not like to swim: on a grid of ten metres, on the road where there is
 * one, round lakes, cliffs and the walls of the Host. For the scripts that measure what one meets on the way; `wayBetween` goes straight
 * where no road helps, right across a lake. Null: no way round that is worth it.
 */
interface Spot { x: number; z: number }
const G = 10, MOST = 60_000, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const, known = new Map<number, number>();
const dear = (x: number, z: number): number => { const w = waterAt(x, z)?.depth ?? 0; return w > 0.9 ? 14 : contSlope(x, z) > 0.9 ? 9 : holdOn(x, z, 4) ? 6 : w > 0.1 ? 1.6 : contRoadDistance(x, z) < 1 ? 0.6 : 1; };
export function afoot(a: Spot, z: Spot): Spot[] | null {
  const N = 4096, key = (i: number, k: number): number => i * N + k, at = (n: number): Spot => ({ x: b.minX + Math.floor(n / N) * G, z: b.minZ + (n % N) * G }), num = (p: Spot): number => key(Math.round((p.x - b.minX) / G), Math.round((p.z - b.minZ) / G));
  const price = (n: number): number => { let v = known.get(n); if (v === undefined) { const p = at(n); known.set(n, v = dear(p.x, p.z)); } return v; };
  const from = num(a), to = num(z), end = at(to), cost = new Map([[from, 0]]), back = new Map<number, number>(), shut = new Set<number>(), heap: [number, number][] = [[0, from]];
  const push = (e: [number, number]): void => { let i = heap.push(e) - 1; while (i > 0) { const up = (i - 1) >> 1; if (heap[up]![0] <= e[0]) break; heap[i] = heap[up]!; i = up; } heap[i] = e; };
  const pop = (): number => { const top = heap[0]![1], last = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1]![0] < heap[c]![0]) c++; if (heap[c]![0] >= last[0]) break; heap[i] = heap[c]!; i = c; } heap[i] = last; } return top; };
  while (heap.length && shut.size < MOST) {
    const n = pop(); if (shut.has(n)) continue; shut.add(n);
    if (n === to) { const out: Spot[] = [z]; for (let k: number | undefined = back.get(n); k !== undefined && k !== from; k = back.get(k)) out.push(at(k)); out.push(a); return out.reverse(); }
    for (const [di, dk] of DIRS) { const m = n + di * N + dk; if (shut.has(m)) continue; const c = cost.get(n)! + Math.hypot(di, dk) * G * price(m); if (c < (cost.get(m) ?? Infinity)) { const p = at(m); cost.set(m, c); back.set(m, n); push([c + Math.hypot(p.x - end.x, p.z - end.z) * 0.6, m]); } }
  }
  return null;
}
