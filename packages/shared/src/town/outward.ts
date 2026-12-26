import { atan2, cos, sin } from '../exact.ts';
import { Line, far, offPiece, type Pt } from './shape.ts';
import type { Path, Strip, TownLand } from './types.ts';

/**
 * Nobody cuts a gate into a wall for a meadow. Where the land has no road before it the street goes on outside as a track, two
 * wheels wide, and wider before a city: the way people have come from the first day, and from its end to the next road, if one is near enough to walk to.
 * Where none is it gets narrower and loses itself in the grass, among the fields people go out to in the morning.
 */
const STEP = 3, /** Farther than this nobody treads on from where the way ends. */ NEAR_M = 190, /** So far one sees it lead away in any case. */ LEAST_M = 45, /** More than this a cart cannot climb, metres on a metre. */ CLIMB = 0.95;

export function outward(land: TownLand, line: Line, gate: number, way: 1 | -1, strips: readonly Strip[], /** Half of what so many feet and wheels have worn bare. */ half: number, /** Is this the town's own ground? Whoever has gone out does not come in again over the wall. */ own: (p: Pt) => boolean): Path[] {
  const onto = (p: Pt): { d: number; at: Pt } => { let d = Infinity, at = p; for (const w of land.roads) for (let i = 1; i < w.points.length; i++) { const a = w.points[i - 1]!, b = w.points[i]!; if (Math.min(a.x, b.x) - NEAR_M > p.x || Math.max(a.x, b.x) + NEAR_M < p.x || Math.min(a.z, b.z) - NEAR_M > p.z || Math.max(a.z, b.z) + NEAR_M < p.z) continue; const e = offPiece(p.x, p.z, a, b) - w.half; if (e < d) { d = e; const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); at = { x: a.x + dx * t, z: a.z + dz * t }; } } return { d, at }; };
  const long = way > 0 ? line.length - gate : gate, spot = (d: number): Pt => { const p = line.on(gate + way * d); return { x: p.x, z: p.z }; };
  if ([8, 14, 20].filter((d) => onto(spot(d)).d < 1.6).length >= 2) return [];
  const shut = (a: Pt, b: Pt): boolean => land.wet(b.x, b.z) || own(b) || !!land.taken?.(b.x, b.z) || Math.abs(land.height(b.x, b.z) - land.height(a.x, a.z)) > CLIMB * far(a, b) || strips.some((s) => s.points.some((q, i) => i > 0 && offPiece(b.x, b.z, s.points[i - 1]!, q) < s.half + half));
  const pts: Pt[] = [spot(Math.min(1, long))]; let there = false, stuck = false;
  for (let d = 1 + STEP; d <= long && !there && !stuck; d += STEP) { const p = spot(d); if (shut(pts[pts.length - 1]!, p)) { stuck = true; break; } pts.push(p); there = d > 6 && onto(p).d < 0.4; }
  // On from there, whichever way is easiest: a little nearer to the next road with every step, or, where none is near, straight on for a while.
  if (!there) for (let i = 0, p = pts[pts.length - 1]!, goal = onto(p); i < 90 && !there; i++) {
    if (goal.d >= NEAR_M && pts.length * STEP > LEAST_M) break;
    const from = pts[pts.length - 2] ?? spot(-2), t = goal.d < NEAR_M ? atan2(goal.at.x - p.x, goal.at.z - p.z) : atan2(p.x - from.x, p.z - from.z); let best: Pt | null = null, worst = Infinity;
    for (const u of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3]) { const q = { x: p.x + sin(t + u) * STEP, z: p.z + cos(t + u) * STEP }; if (shut(p, q)) continue; const cost = Math.abs(u) * 1.6 + Math.abs(land.height(q.x, q.z) - land.height(p.x, p.z)) * 1.5; if (cost < worst) { worst = cost; best = q; } }
    if (!best) break; pts.push(best); p = best; goal = onto(p); there = goal.d < 0.4;
  }
  if (pts.length < 3) return [];
  const piece = (a: number, b: number, half: number): Path[] => (b - a < 1 ? [] : [{ points: pts.slice(a, b + 1), half, laid: false, track: true }]), last = pts.length - 1;
  return there ? piece(0, last, half) : [...piece(0, Math.max(1, last - 6), half), ...piece(Math.max(1, last - 6), Math.max(1, last - 3), half * 0.72), ...piece(Math.max(1, last - 3), last, half * 0.42)];
}
