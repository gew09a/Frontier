/**
 * How somebody gets from one spot of the camp to another without walking through a tent: a grid of steps, asked only where somebody wants to go, and the way over it drawn
 * tight. For those who are only there to be seen, so it may be coarse; whoever fights goes by the server's own ways. `solid`: whether somebody would stand in something there.
 */
export interface Foot { readonly x: number; readonly z: number }
export interface Ways { /** From here to there, both ends included; null: there is none. */ find(a: Foot, b: Foot): readonly Foot[] | null; open(x: number, z: number): boolean; /** The nearest spot to this one where somebody can stand. */ near(p: Foot, within?: number): Foot | null }
const CELL = 1.1, NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]] as const;
/** What it costs to brush past something: people keep a little away from ropes and corners. */
const BRUSH = 0.9;
/** Whoever has looked at so many steps gives up: it is for a picture, and nobody waits for it. */
const MOST = 6000;

export function waysOver(mid: Foot, half: number, solid: (x: number, z: number) => boolean): Ways {
  const n = Math.ceil((half * 2) / CELL), x0 = mid.x - half, z0 = mid.z - half, known = new Uint8Array(n * n), cost = new Float64Array(n * n), from = new Int32Array(n * n), round = new Int32Array(n * n), done = new Int32Array(n * n); let turn = 0;
  const free = (i: number, j: number): boolean => { if (i < 0 || j < 0 || i >= n || j >= n) return false; const k = j * n + i; if (!known[k]) known[k] = solid(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL) ? 2 : 1; return known[k] === 1; };
  const cell = (p: Foot): [number, number] => [Math.floor((p.x - x0) / CELL), Math.floor((p.z - z0) / CELL)], at = (k: number): Foot => ({ x: x0 + ((k % n) + 0.5) * CELL, z: z0 + (Math.floor(k / n) + 0.5) * CELL });
  const open = (x: number, z: number): boolean => free(...cell({ x, z }));
  const near = (p: Foot, within = 4): Foot | null => { if (open(p.x, p.z)) return p; for (let r = CELL * 0.8; r <= within; r += CELL * 0.7) for (let k = 0; k < 12; k++) { const a = k * 0.5236 + r, q = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }; if (open(q.x, q.z)) return q; } return null; };
  const clear = (a: Foot, b: Foot): boolean => { const L = Math.hypot(b.x - a.x, b.z - a.z), m = Math.max(1, Math.ceil(L / 0.5)); for (let i = 1; i < m; i++) if (!open(a.x + ((b.x - a.x) * i) / m, a.z + ((b.z - a.z) * i) / m)) return false; return true; };
  // The next one to look at, cheapest first.
  const heap: number[] = [], worth: number[] = [];
  const push = (k: number, w: number): void => { let i = heap.length; heap.push(k); worth.push(w); while (i > 0) { const u = (i - 1) >> 1; if (worth[u]! <= w) break; heap[i] = heap[u]!; worth[i] = worth[u]!; i = u; } heap[i] = k; worth[i] = w; };
  const pop = (): number => { const out = heap[0]!, k = heap.pop()!, w = worth.pop()!, m = heap.length; if (m) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && worth[c + 1]! < worth[c]!) c++; if (worth[c]! >= w) break; heap[i] = heap[c]!; worth[i] = worth[c]!; i = c; } heap[i] = k; worth[i] = w; } return out; };
  return {
    open, near,
    find(a, b) {
      const p = near(a), q = near(b); if (!p || !q) return null; if (clear(p, q)) return [p, q];
      const [pi, pj] = cell(p), [qi, qj] = cell(q), /* From there to here: a pocket nobody gets into is small, and soon known through and through. */ start = qj * n + qi, goal = pj * n + pi, guess = (k: number): number => { const dx = Math.abs((k % n) - pi), dz = Math.abs(Math.floor(k / n) - pj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
      turn++; heap.length = worth.length = 0; round[start] = turn; cost[start] = 0; from[start] = -1; push(start, guess(start)); let found = false, looked = 0;
      while (heap.length) {
        const k = pop(); if (k === goal) { found = true; break; } if (done[k] === turn) continue; done[k] = turn; if (++looked > MOST) return null; const i = k % n, j = Math.floor(k / n), c = cost[k]!;
        for (const [dx, dz, l] of NEXT) {
          if (!free(i + dx, j + dz) || (dx && dz && (!free(i + dx, j) || !free(i, j + dz)))) continue;
          const t = (j + dz) * n + i + dx, tight = !free(i + dx + 1, j + dz) || !free(i + dx - 1, j + dz) || !free(i + dx, j + dz + 1) || !free(i + dx, j + dz - 1), w = c + l + (tight ? BRUSH : 0);
          if (round[t] === turn && cost[t]! <= w) continue; round[t] = turn; cost[t] = w; from[t] = k; push(t, w + guess(t));
        }
      }
      if (!found) return null; const back: Foot[] = []; for (let k = from[goal]!; k >= 0 && k !== start; k = from[k]!) back.push(at(k)); const all = [p, ...back, q], out: Foot[] = [p];
      // Straight on as far as one can see.
      for (let i = 0; i < all.length - 1;) { let j = Math.min(all.length - 1, i + 22); while (j > i + 1 && !clear(all[i]!, all[j]!)) j--; out.push(all[j]!); i = j; }
      return out;
    },
  };
}
/** Where somebody is who has gone so many metres walked it, and which way he looks; `aside`: to the right of it. */
export function walked(way: readonly Foot[], m: number, aside = 0, out = { x: 0, z: 0, yaw: 0, done: false }): { x: number; z: number; yaw: number; done: boolean } {
  let left = Math.max(0, m); out.done = false;
  for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!, b = way[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1e-6) continue; const last = i + 2 >= way.length; if (left <= L || last) { const t = Math.min(1, left / L), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L; out.x = a.x + dx * L * t + dz * aside; out.z = a.z + dz * L * t - dx * aside; out.yaw = Math.atan2(dx, dz); out.done = last && left >= L; return out; } left -= L; }
  const e = way.at(-1)!; out.x = e.x; out.z = e.z; out.done = true; return out;
}
export const lengthOf = (way: readonly Foot[]): number => way.reduce((s, p, i) => (i ? s + Math.hypot(p.x - way[i - 1]!.x, p.z - way[i - 1]!.z) : 0), 0);
