import { hypot } from '../exact.ts';
import { contRoadDistance, contRoads, contSlope, waterAt } from '../continent/index.ts';
import { holdOn } from '../war/defs.ts';
import type { Spot } from './ground.ts';
import { TOO_DEEP } from './spans.ts';
import { evenly } from './ways.ts';

/**
 * Cart tracks a country keeps up by itself, where people go every day and no road of the land does: an author names both ends
 * (`lanes` in a draft), and the way is looked for here. It keeps out of the enemy's holds and off steep ground, goes
 * through a brook only where it is shallow and over a river where it is narrow (spans.ts), and takes to a road where one goes the same way. On it the grass is gone, nobody lies in wait beside it, and it is on the map.
 */
const STEP = 8, /** Metres it may go round about, beyond the box both ends span. */ ROUND = 300;
/** Metres from the middle of the track within which no group has its middle (they stand four to each side of it), and within which nobody attacks. */
export const LANE_CLEAR_M = 12, LANE_CALM_M = 24;

/** How deep it is here or a few paces off: a brook is narrower than a step of the search. */
const wet = (x: number, z: number): number => Math.max(...[[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].map(([dx, dz]) => waterAt(x + dx!, z + dz!)?.depth ?? 0));
/** What a metre of bridge costs, in metres of track: whoever has to build one looks for the narrowest place first. */
const BOARDS = 16;

/** From a to b, four metres from point to point; null if there is no way on foot. `free`: whether one may go there. */
export function laneBetween(a: Spot, b: Spot, free: (x: number, z: number) => boolean): Spot[] | null {
  const x0 = Math.min(a.x, b.x) - ROUND, z0 = Math.min(a.z, b.z) - ROUND, w = Math.ceil((Math.abs(a.x - b.x) + 2 * ROUND) / STEP), h = Math.ceil((Math.abs(a.z - b.z) + 2 * ROUND) / STEP), n = w * h;
  const at = (i: number): Spot => ({ x: x0 + (i % w) * STEP, z: z0 + Math.floor(i / w) * STEP }), of = (p: Spot): number => Math.round((p.z - z0) / STEP) * w + Math.round((p.x - x0) / STEP);
  const cost = new Float64Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), shut = new Int8Array(n), dear = new Float32Array(n), from = of(a), to = of(b), open = new Set<number>([from]);
  const price = (i: number): number => { if (!dear[i]) { const p = at(i), ends = i === from || i === to || hypot(p.x - a.x, p.z - a.z) < 14 || hypot(p.x - b.x, p.z - b.z) < 14; dear[i] = ends || (free(p.x, p.z) && !holdOn(p.x, p.z, 26) && contSlope(p.x, p.z, 4) < 0.6) ? 1 + contSlope(p.x, p.z, 6) * 5 + (wet(p.x, p.z) > TOO_DEEP ? BOARDS : wet(p.x, p.z) * 25) - (contRoadDistance(p.x, p.z) < 5 ? 0.35 : 0) : 1e6; } return dear[i]!; };
  cost[from] = 0;
  while (open.size) {
    let i = -1, low = Infinity; const goal = at(to);
    for (const k of open) { const p = at(k), v = cost[k]! + hypot(p.x - goal.x, p.z - goal.z) * 0.65; if (v < low) { low = v; i = k; } }
    open.delete(i); shut[i] = 1;
    if (i === to) break;
    const cx = i % w, cz = Math.floor(i / w);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const nx = cx + dx, nz = cz + dz, k = nz * w + nx; if ((dx === 0 && dz === 0) || nx < 0 || nz < 0 || nx >= w || nz >= h || shut[k]) continue;
      const c = cost[i]! + hypot(dx, dz) * STEP * price(k); if (c < cost[k]! && c < 1e6) { cost[k] = c; back[k] = i; open.add(k); }
    }
  }
  if (back[to] === -1) return null;
  let way: Spot[] = []; for (let i = to; i !== -1; i = back[i]!) way.push(at(i));
  way = [a, ...way.reverse().slice(1, -1), b];
  // Nobody walks along a grid: three times each corner is cut.
  for (let r = 0; r < 3; r++) way = [way[0]!, ...way.slice(1).flatMap((q, i) => { const p = way[i]!; return [{ x: p.x * 0.75 + q.x * 0.25, z: p.z * 0.75 + q.z * 0.25 }, { x: p.x * 0.25 + q.x * 0.75, z: p.z * 0.25 + q.z * 0.75 }]; }), way.at(-1)!];
  return evenly(way, 4).map((p) => ({ x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 }));
}
/** Points of the land's roads near here, the nearest first and no two within ninety metres, since the nearest is often on the other bank: ends for a track that only has to reach a road. */
export function roadEnds(from: Spot, most: number): Spot[] {
  const all = contRoads().flatMap((r) => evenly(r.points, 20)).map((p) => ({ x: p.x, z: p.z, d: hypot(p.x - from.x, p.z - from.z) })).filter((p) => p.d < most).sort((a, b) => a.d - b.d), out: Spot[] = [];
  for (const p of all) if (out.length < 14 && !out.some((q) => hypot(q.x - p.x, q.z - p.z) < 90)) out.push({ x: p.x, z: p.z });
  return out;
}
/** Metres to the nearest track, no further than `most`. */
export function laneDistance(lanes: readonly (readonly Spot[])[], x: number, z: number, most = 40): number {
  let d = most;
  for (const l of lanes) for (const p of l) { const dx = Math.abs(p.x - x), dz = Math.abs(p.z - z); if (dx < d && dz < d) d = Math.min(d, hypot(dx, dz)); }
  return d;
}
