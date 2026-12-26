import { WALLED, planOf, type RegionId } from '@frontier/shared';
import { aldermarkGround } from '../../packages/client/src/ui/logic/route/grounds.ts';
import { createSearch, type Point, type Search } from '../../packages/client/src/ui/logic/route/search.ts';

/** What the arrow on the map makes of a place: the way there from every settlement within a kilometre, by the same measure as tests/integration/reach.test.ts. */
const NEAR = 1000, FEW = 792, table = WALLED as Record<string, number>;
const metres = (s: Search, a: Point, b: Point): number => { s.begin(a, b, 30); let w: Point[] | null = null; while (!w) w = s.step(1000); let l = 0; for (let i = 1; i < w.length; i++) l += Math.hypot(w[i]!.x - w[i - 1]!.x, w[i]!.z - w[i - 1]!.z); return w.length ? l : Infinity; };
export interface Arrow { /** What is wrong with the way there; null: nothing. `slack`: below 1 for more than what is asked; `sure`: settlements for which one knows already. */ wrong(to: Point, slack?: number, sure?: (from: Point) => boolean): string | null; /** How far it leads. */ metres(from: Point, to: Point): number }
export function arrowIn(id: RegionId): Arrow {
  const homes = [...planOf(id)!.places.values()].filter((p) => p.hub), now = createSearch(aldermarkGround()), once = createSearch(aldermarkGround());
  /** As it was before there were walls. Its ground is looked at while it searches, so they are away for just as long. */
  const before = (a: Point, b: Point): number => { const kept = { ...table }; for (const k of Object.keys(kept)) delete table[k]; try { return metres(once, a, b); } finally { Object.assign(table, kept); } };
  return {
    metres: (from, to) => metres(now, from, to),
    wrong(to, slack = 1, sure) {
      for (const h of homes) {
        const from = h.hub!.square, straight = Math.hypot(from.x - to.x, from.z - to.z); if (straight > NEAR + 10 || sure?.(from)) continue;
        const l = metres(now, from, to); if (l <= Math.max(FEW, 1.6 * straight) * slack) continue;
        const o = before(from, to); if (l === Infinity ? o === Infinity : l <= 1.6 * o * slack) continue;
        return `${h.row.id.slice(id.length + 1)} > ${Math.round(to.x)}, ${Math.round(to.z)}: ${l === Infinity ? 'no way' : `${Math.round(l)} m`}, once ${Math.round(o)}`;
      }
      return null;
    },
  };
}
