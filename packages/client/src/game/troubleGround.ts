import { CELL_M, cellOf, type Structure } from '@frontier/shared';
import { FRONT_PLAN, GATE_REACH, builtOf, gateCamp, gateClears, gateKey, gateLook, wildOf, type WireTrouble } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';

/** What the server has last said of trouble behind the lines, for whoever draws it: he may come later than the news; and the war gates as ground to walk about in, by the same rule as on the server (shared/src/frontline/incidents/gate.ts). One for the whole session, like frontGround. */
let now: readonly WireTrouble[] = [];
const watching = new Set<(list: readonly WireTrouble[]) => void>(), gates = new Map<string, number>(), built = new Map<string, number>();
export const troubleGround = {
  set(list: readonly WireTrouble[]): void {
    now = list; gates.clear();
    for (const t of list) { const look = gateLook(t); if (look !== null) gates.set(t.place, look); }
    for (const w of watching) w(now);
  },
  watch(fn: (list: readonly WireTrouble[]) => void): () => void { watching.add(fn); fn(now); return () => { watching.delete(fn); }; },
  /** Once per frame on the Far Shore, when the ground is there. */
  work(): void {
    for (const place of built.keys()) if (!gates.has(place)) { built.delete(place); landBuilt(gateKey(place), null); }
    for (const [place, look] of gates) { if (built.get(place) === look) continue; built.set(place, look); const p = wildOf(FRONT_PLAN, place); if (p) landBuilt(gateKey(place), builtOf(gateCamp(p, look), gateClears(p, look))); }
  },
  /** What of them stands in one cell of the land, and what has to make way there. */
  cell(cx: number, cz: number): { structures: Structure[]; clears: { x: number; z: number; r: number }[] } {
    const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, structures: Structure[] = [], clears: { x: number; z: number; r: number }[] = [];
    for (const [place, look] of gates) {
      const p = wildOf(FRONT_PLAN, place); if (!p || Math.abs(p.x - x) > CELL_M / 2 + GATE_REACH || Math.abs(p.z - z) > CELL_M / 2 + GATE_REACH) continue;
      for (const s of gateCamp(p, look)) if (cellOf(s.x) === cx && cellOf(s.z) === cz) structures.push(s);
      clears.push(...gateClears(p, look));
    }
    return { structures, clears };
  },
};
