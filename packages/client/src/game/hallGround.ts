import { CELL_M, cellOf, type Structure } from '@frontier/shared';
import { HALLS, builtOf, hallById, hallYard, hallYardKey, lookOf, type HallLook, type WireHall } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';

/** What stands before the doors of the halls, as something to walk about in and to look at: it follows from how it stands with each, by the same rule as on the server (shared/src/frontline/halls/yard.ts). One for the whole session, like frontGround. */
const now = new Map<string, HallLook>(HALLS.map((h) => [h.id, 'works'])), built = new Map<string, HallLook>(), watching = new Set<(x: number, z: number) => void>(), REACH_M = 20;
export const hallGround = {
  set(list: readonly WireHall[]): void { for (const w of list) { const h = hallById(w.id), look = lookOf(w); if (!h || now.get(w.id) === look) continue; now.set(w.id, look); for (const fn of watching) fn(h.at.x, h.at.z); } },
  /** Once per frame on the Far Shore, when the ground is there. */
  work(): void { for (const [id, look] of now) if (built.get(id) !== look) { built.set(id, look); landBuilt(hallYardKey(id), builtOf(hallYard(hallById(id)!, look))); return; } },
  /** What stands in one cell of the land. */
  cell(cx: number, cz: number): Structure[] {
    const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M;
    return HALLS.flatMap((h) => (Math.abs(h.at.x - x) < CELL_M / 2 + REACH_M && Math.abs(h.at.z - z) < CELL_M / 2 + REACH_M ? hallYard(h, now.get(h.id)!).filter((s) => cellOf(s.x) === cx && cellOf(s.z) === cz) : []));
  },
  watch(fn: (x: number, z: number) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
  reach: REACH_M,
};
