import { CELL_M, cellOf, type Structure } from '@frontier/shared';
import { FRONT_PLAN, YARD_REACH, builtOf, picketYard, siegeYard, type WarYard, type WireNode, type WirePicket } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';

/** The pickets on the roads and our siege camps, as something to walk about in and to look at: it follows from what the server says of them, by the same rule as there (shared/src/frontline/war/yards.ts). One for the whole session, like frontGround. */
const now = new Map<string, WarYard>(FRONT_PLAN.pickets.map((p) => { const y = picketYard(p, 'them'); return [y.id, y]; })), built = new Map<string, string>(), watching = new Set<(x: number, z: number) => void>(), defs = new Map(FRONT_PLAN.pickets.map((p) => [p.id, p]));
const tell = (y: WarYard): void => { for (const fn of watching) fn(y.x, y.z); };
function put(id: string, y: WarYard | null): void {
  const was = now.get(id); if (was?.look === y?.look && was?.x === y?.x) return;
  if (y) now.set(id, y); else now.delete(id);
  if (was) tell(was); if (y) tell(y);
}
export const warYards = {
  set(nodes: Iterable<WireNode>, pickets: Iterable<WirePicket> = []): void {
    for (const n of nodes) put(`siege:${n.id}`, siegeYard(FRONT_PLAN, n));
    for (const p of pickets) { const d = defs.get(p.id); if (d) put(`picket:${p.id}`, picketYard(d, p.by)); }
  },
  /** Once per frame on the Far Shore, when the ground is there: one of them. */
  work(): void {
    for (const id of built.keys()) if (!now.has(id)) { built.delete(id); landBuilt(id, null); return; }
    for (const [id, y] of now) if (built.get(id) !== y.look) { built.set(id, y.look); landBuilt(id, builtOf(y.structures, y.clears)); return; }
  },
  /** What stands in one cell of the land, and where trees have to make way for it. */
  cell(cx: number, cz: number): Structure[] { return near(cx, cz).flatMap((y) => y.structures.filter((s) => cellOf(s.x) === cx && cellOf(s.z) === cz)); },
  clears(cx: number, cz: number): WarYard['clears'] { return near(cx, cz).flatMap((y) => y.clears); },
  watch(fn: (x: number, z: number) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
  reach: YARD_REACH,
};
const near = (cx: number, cz: number): WarYard[] => { const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, r = CELL_M / 2 + YARD_REACH; return [...now.values()].filter((y) => Math.abs(y.x - x) < r && Math.abs(y.z - z) < r); };
