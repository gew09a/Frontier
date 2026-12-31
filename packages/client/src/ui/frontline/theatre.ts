import { FRONT_PLAN, bordersOf, groundsFor, landDef, lineHolder, outside, type LandId, type NodeId, type Phases } from '@frontier/shared/frontline';
import { outposts } from '../../game/outpostGround.ts';

/** Whose ground is whose and where their line runs (shared/src/frontline/line), for the map and the round one. */
export interface Grid { n: number; lo: number; step: number }
/** For every point of a square grid over the whole land (`n` along a side, the first at `lo`): the number of the place it belongs to, or -1. Worked out once. */
export function groundsOf(g: Grid): Int16Array {
  const out = new Int16Array(g.n * g.n).fill(-1), own = groundsFor(FRONT_PLAN);
  for (let j = 0; j < g.n; j++) for (let i = 0; i < g.n; i++) { const c = Math.round((g.lo + i * g.step - own.x0) / own.step), r = Math.round((g.lo + j * g.step - own.z0) / own.step); if (c >= 0 && r >= 0 && c < own.n && r < own.n) out[j * g.n + i] = own.owner[r * own.n + c]!; }
  return out;
}
/** 0 nobody's, 1 ours, 2 theirs. */
export type Side = 0 | 1 | 2;
export type Run = readonly (readonly [x: number, z: number])[];
/** The front: every border along which they hold a line against us, over rock and water as well. */
export function frontRuns(of: Phases): Run[] { if (outposts.there()) return [...outposts.lines()]; const out = outside(FRONT_PLAN, of); return bordersOf(FRONT_PLAN).flatMap((b) => (lineHolder(out, b.a, b.b) ? b.runs : [])); }
/** The square round a land's nodes, for whoever wants to see all of it. */
export function boxOf(lands: readonly LandId[]): { x: number; z: number; w: number; h: number } {
  const all = lands.flatMap((id) => landDef(FRONT_PLAN, id).nodes), xs = all.flatMap((n) => [n.x - n.r, n.x + n.r]), zs = all.flatMap((n) => [n.z - n.r, n.z + n.r]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: z1 - z0 };
}
export type { NodeId };
