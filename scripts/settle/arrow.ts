import { SHAPED, WALLED, planOf, type RegionId } from '@frontier/shared';
import { aldermarkGround } from '../../packages/client/src/ui/logic/route/grounds.ts';
import { createSearch, type Point, type Search } from '../../packages/client/src/ui/logic/route/search.ts';

/**
 * What the arrow on the map makes of a place: the way there from every settlement within a kilometre; tests/integration/reach.test.ts asks the same.
 * On old land that has got walls no way may be half as long again as it was. On land made anew there is no "as it was": whoever measures the way against one
 * over the tops drives the places away from the mountains they are named after, and out of the settlements' neighbourhood, where nobody asks any more. There
 * the arrow has to know a way from every settlement, and from one of them it is no more than twice the straight line, or two minutes; or there is a stone to wake up at within two minutes.
 */
const NEAR = 1000, FEW = 792, TWICE = 2, table = WALLED as Record<string, number>;
const metres = (s: Search, a: Point, b: Point, level: number): number => { s.begin(a, b, level); let w: Point[] | null = null; while (!w) w = s.step(1000); let l = 0; for (let i = 1; i < w.length; i++) l += Math.hypot(w[i]!.x - w[i - 1]!.x, w[i]!.z - w[i - 1]!.z); return w.length ? l : Infinity; };
export interface Arrow { /** Is there a way at all from every settlement round it? */ knows(to: Point, level: number): boolean; /** What is wrong with the way there; null: nothing. `level`: who asks; it leads round what is too strong for him, so for a place somebody it is made for. `slack`: below 1 for more than what is asked. */ wrong(to: Point, level: number, slack?: number): string | null; /** How far it leads. */ metres(from: Point, to: Point, level: number): number }
export function arrowIn(id: RegionId, anew = SHAPED.includes(id)): Arrow {
  const homes = [...planOf(id)!.places.values()].filter((p) => p.hub).map((p) => ({ name: p.row.id.slice(id.length + 1), at: p.hub!.square })), now = createSearch(aldermarkGround()), once = anew ? null : createSearch(aldermarkGround());
  /** As it was before there were walls. Its ground is looked at while it searches, so they are away for just as long. */
  const before = (a: Point, b: Point, level: number): number => { const kept = { ...table }; for (const k of Object.keys(kept)) delete table[k]; try { return metres(once!, a, b, level); } finally { Object.assign(table, kept); } };
  /** Stones one wakes up at or travels to. */
  const stones: Point[] = [...planOf(id)!.wakes, ...Object.values(planOf(id)!.stones)];
  return {
    knows: (to, level) => homes.every((h) => Math.hypot(h.at.x - to.x, h.at.z - to.z) > NEAR || metres(now, h.at, to, level) < Infinity),
    metres: (from, to, level) => metres(now, from, to, level),
    wrong(to, level, slack = 1) {
      const all = homes.map((h) => ({ ...h, straight: Math.hypot(h.at.x - to.x, h.at.z - to.z) })).filter((h) => h.straight <= NEAR), says = (h: { name: string }, what: string): string => `${h.name} > ${Math.round(to.x)}, ${Math.round(to.z)}: ${what}`; let short = !all.length, least = '';
      for (const h of all) {
        const l = metres(now, h.at, to, level);
        if (anew) { if (l === Infinity) return says(h, 'no way'); if (l <= Math.max(FEW, TWICE * h.straight) * slack) short = true; else least ||= says(h, `${Math.round(l)} m for ${Math.round(h.straight)}, and none of them has a shorter one`); continue; }
        short = true; if (l <= Math.max(FEW, 1.6 * h.straight) * slack) continue;
        const o = before(h.at, to, level); if (l === Infinity ? o === Infinity : l <= 1.6 * o * slack) continue;
        return says(h, `${l === Infinity ? 'no way' : `${Math.round(l)} m`}, once ${Math.round(o)}`);
      }
      return short || stones.some((s) => Math.hypot(s.x - to.x, s.z - to.z) < FEW && metres(now, s, to, level) <= FEW) ? null : least;
    },
  };
}
