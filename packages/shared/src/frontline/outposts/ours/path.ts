import { hypot } from '../../../exact.ts';
import { contHeight, contRoadDistance, contSlope } from '../../../continent/index.ts';
import { depthAt } from '../../../realm/ground.ts';
import { OURS } from './tuning.ts';
import type { Spot, WallPlan } from './ring.ts';

/**
 * How a stretch lies on the land: not as somebody draws it with a ruler, but on the ground that holds best, along a crest, over a bank, before the edge of what falls away towards the
 * enemy. Where rock, a cliff or deep water stops everybody anyway there is nothing (`shut`).
 */
export interface Pace { readonly x: number; readonly z: number; /** Out, towards them. */ readonly nx: number; readonly nz: number; readonly shut: boolean; /** Metres to the edge of the nearest road, negative on it. */ readonly road: number }
/** From one of these to the next. */
export const PACE_M = 1;
const STEP_M = 7, LANES = 9, STEEP = 0.95, DEEP_M = 0.9;
export function pathOf(p: WallPlan): Pace[] {
  const l = hypot(p.to.x - p.from.x, p.to.z - p.from.z) || 1, ux = (p.to.x - p.from.x) / l, uz = (p.to.z - p.from.z) / l, ox = uz, oz = -ux, n = Math.max(2, Math.round(l / STEP_M)), most = Math.min(OURS.wander, l * 0.22), side = (k: number): number => ((k - (LANES - 1) / 2) / ((LANES - 1) / 2)) * most;
  const at = (i: number, k: number): Spot => ({ x: p.from.x + ux * ((l * i) / n) + ox * side(k), z: p.from.z + uz * ((l * i) / n) + oz * side(k) }), mid = (LANES - 1) / 2;
  // What a spot costs: steep and wet ground, a road alongside; and what it gives: whoever stands there looks down on those who come.
  const cost = (q: Spot): number => {
    const h = contHeight(q.x, q.z), down = Math.max(-3, Math.min(4, h - contHeight(q.x + ox * 16, q.z + oz * 16))), up = Math.max(0, Math.min(5, contHeight(q.x + ox * 40, q.z + oz * 40) - h - 1)), s = contSlope(q.x, q.z, 3), wet = depthAt(q.x, q.z), road = contRoadDistance(q.x, q.z);
    return 3 - down * 0.55 + up * 0.3 + Math.max(0, s - 0.3) * 7 + (wet > 0.15 ? 2.5 + Math.min(3, wet * 2) : 0) + (road < 3.5 ? 2.2 : 0);
  };
  let best = new Array<number>(LANES).fill(Infinity); best[mid] = 0; const came: Int8Array[] = [];
  for (let i = 1; i <= n; i++) {
    const next = new Array<number>(LANES).fill(Infinity), from = new Int8Array(LANES).fill(mid), room = Math.min(i, n - i) * 1.4;
    for (let k = 0; k < LANES; k++) { if (Math.abs(k - mid) > room || (i === n && k !== mid)) continue; const c = i === n ? 0 : cost(at(i, k)) + Math.abs(k - mid) * 0.06; for (let j = Math.max(0, k - 2); j <= Math.min(LANES - 1, k + 2); j++) { const v = best[j]! + c + (k - j) ** 2 * 0.5; if (v < next[k]!) { next[k] = v; from[k] = j; } } }
    best = next; came.push(from);
  }
  const lane = new Array<number>(n + 1).fill(mid); for (let i = n; i > 0; i--) lane[i - 1] = came[i - 1]![lane[i]!]!;
  let pts: Spot[] = lane.map((k, i) => at(i, k)); for (let r = 0; r < 3; r++) pts = pts.map((q, i) => { const a = pts[i - 1], b = pts[i + 1]; return a && b ? { x: (a.x + 2 * q.x + b.x) / 4, z: (a.z + 2 * q.z + b.z) / 4 } : q; });
  // An end at the shore goes on until nobody wades round it.
  for (const [end, a, b] of [[0, pts[0]!, pts[1]!], [1, pts[n]!, pts[n - 1]!]] as const) { if (!p.open[end]) continue; const d = hypot(a.x - b.x, a.z - b.z) || 1, x = (a.x - b.x) / d, z = (a.z - b.z) / d; for (let m = 4; m <= 36; m += 4) { const q = { x: a.x + x * m, z: a.z + z * m }, last = depthAt(a.x + x * (m - 4), a.z + z * (m - 4)); if (last > DEEP_M || contSlope(q.x, q.z, 3) > STEEP) break; if (end) pts.push(q); else pts.unshift(q); } }
  const out: Pace[] = []; let left = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, d = hypot(b.x - a.x, b.z - a.z), x = (b.x - a.x) / (d || 1), z = (b.z - a.z) / (d || 1); for (; left <= d; left += PACE_M) { const q = { x: a.x + x * left, z: a.z + z * left }; out.push({ ...q, nx: z, nz: -x, shut: contSlope(q.x, q.z, 2) > STEEP || depthAt(q.x, q.z) > DEEP_M, road: contRoadDistance(q.x, q.z) }); } left -= d; }
  return out;
}
