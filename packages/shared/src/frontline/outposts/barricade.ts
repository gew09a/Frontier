import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoads } from '../../continent/index.ts';
import { lieAt } from './field.ts';
import type { OutpostDef } from './types.ts';

/** What an outpost blocks, if there is anything near it that can be blocked: the road, a bridge or a ford it watches, or a pass. Short, and across the way; never along the front. */
export interface Barricade { readonly what: 'road' | 'bridge' | 'pass'; readonly x: number; readonly z: number; /** Which way it looks: along the way it shuts. */ readonly yaw: number; /** Metres across. */ readonly wide: number }
/** So near a way has to be, and so wide a pass may be at most for a few men to shut it. */
const NEAR_M = 62, PASS_M = 34;
const known = new WeakMap<OutpostDef, Barricade | null>();
export function barricadeOf(p: OutpostDef): Barricade | null { let b = known.get(p); if (b === undefined) known.set(p, b = work(p)); return b; }
function work(p: OutpostDef): Barricade | null {
  let best = Infinity, at: { x: number; z: number; dx: number; dz: number; half: number; line: readonly { x: number; z: number }[]; i: number } | null = null;
  for (const r of contRoads()) for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1]!, b = r.points[i]!, dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz) || 1, n = Math.max(1, Math.ceil(l / 8)); if (Math.abs(a.x - p.x) > NEAR_M + l || Math.abs(a.z - p.z) > NEAR_M + l) continue;
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a.x + dx * t, z = a.z + dz * t, d = hypot(x - p.x, z - p.z); if (d > NEAR_M) continue; const deep = lieAt(x + (dz / l) * (r.half + 5), z - (dx / l) * (r.half + 5)).deep > 0.7 && lieAt(x - (dz / l) * (r.half + 5), z + (dx / l) * (r.half + 5)).deep > 0.7, v = deep ? d + 200 : Math.abs(d - 14); if (v < best) { best = v; at = { x, z, dx: dx / l, dz: dz / l, half: r.half, line: r.points, i }; } }
  }
  if (at) {
    // The way over water begins where it does not lie on both sides any more: there, on this side, it is shut.
    let { x, z, dx, dz } = at, bridge = false; const wet = (q: number, s: number): boolean => lieAt(q, s).deep > 0.7, side = (p.x - x) * dx + (p.z - z) * dz >= 0 ? 1 : -1, { line } = at, o = at.half + 5;
    // Along the road and not straight on: before a bridge it often bends.
    const been = [{ x, z, dx, dz }]; let next = side > 0 ? at.i - 1 : at.i, left = 4, from = { x, z };
    while (been.length <= 12 && next >= 0 && next < line.length) {
      const to = line[next]!, l = hypot(to.x - from.x, to.z - from.z); if (l < left) { left -= l; from = to; next -= side; continue; }
      from = { x: from.x + ((to.x - from.x) * left) / l, z: from.z + ((to.z - from.z) * left) / l }; left = 4; been.push({ ...from, dx: ((from.x - to.x) / (l || 1)) * side, dz: ((from.z - to.z) / (l || 1)) * side });
      const q = been[been.length - 1]!; if (wet(q.x + q.dz * o, q.z - q.dx * o) && wet(q.x - q.dz * o, q.z + q.dx * o)) { bridge = true; ({ x, z, dx, dz } = been[Math.max(0, been.length - 3)]!); break; }
    }
    return { what: bridge ? 'bridge' : 'road', x: cm(x), z: cm(z), yaw: atan2(dx, dz), wide: Math.round(at.half * 2 + 7) };
  }
  if (p.lie !== 'pass') return null;
  // Between two slopes: the direction in which they come nearest to each other.
  const h = lieAt(p.x, p.z).h; let wide = Infinity, turn = 0, off = 0;
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 12, reach = (s: number): number => { for (let m = 4; m <= PASS_M; m += 2) if (lieAt(p.x + sin(a) * s * m, p.z + cos(a) * s * m).h - h > m * 0.34 + 0.6) return m; return Infinity; }, l = reach(1), r = reach(-1); if (l + r < wide) { wide = l + r; turn = a; off = (l - r) / 2; } }
  return wide > PASS_M ? null : { what: 'pass', x: cm(p.x + sin(turn) * off), z: cm(p.z + cos(turn) * off), yaw: turn + Math.PI / 2, wide: Math.round(wide) };
}
const cm = (v: number): number => Math.round(v * 100) / 100;
