import { BOOKS, ENEMIES, PEOPLE, PLACES, aggroReach, forgetLayouts, holdDef, holdLayout, spotOf, type HoldDef, type PersonId, type RegionId } from '@frontier/shared';
import { aldermarkGround } from '../../packages/client/src/ui/logic/route/grounds.ts';
import { createSearch, type Point } from '../../packages/client/src/ui/logic/route/search.ts';

/**
 * Where the pages of the threads lead, and past which holds of the Host. Whoever is on a page keeps to the arrow, and a garrison lets him by only as
 * long as he is on the road. So nobody of a hold that is more than HIGHER levels above a page may see him a few steps beside his way. A gate across a road goes
 * further along it, or to the next one (settle/holds.ts); tests/integration/threads.test.ts asks the same.
 */
export const HIGHER = 3;
/** So far beside the way one still walks: round a cart, after a flower. */
const ASIDE_M = 8;
/** No garrison sees further than this from the middle of its hold: what is further off is not looked at. */
const OUT_M = 70;
export interface Leg { readonly region: RegionId; readonly page: number; readonly level: number; readonly name: string; readonly way: readonly Point[] }
let legs: Leg[] | null = null;
/** Every stretch of every page as the arrow leads: from whoever gives it to its goals, one after the other, and on to whoever waits at the end. */
export function pageLegs(): readonly Leg[] {
  if (legs) return legs;
  const all: Leg[] = [], s = createSearch(aldermarkGround()), way = (a: Point, b: Point, level: number): Point[] => { s.begin(a, b, level); let w: Point[] | null = null; while (!w) w = s.step(1000); return w; };
  for (const b of BOOKS) for (const t of b.tales) {
    if (!t.page) continue;
    const stops: Point[] = [PEOPLE[t.giver]], ender = PEOPLE[(typeof t.ender === 'string' ? t.ender : t.ender.warrior) as PersonId];
    for (const g of t.goals) { const p = g.t === 'hold' ? holdDef(g.id) : g.t === 'explore' && g.at ? spotOf(b.id, g.at) : g.t === 'talk' ? g.who && PEOPLE[g.who] : g.t === 'escort' ? PLACES[g.to] : 'area' in g ? PLACES[g.area] : null; if (p) stops.push(p); }
    stops.push(ender);
    for (let i = 1; i < stops.length; i++) { const p = stops[i - 1]!, q = stops[i]!; if (Math.hypot(p.x - q.x, p.z - q.z) > 5) all.push({ region: b.id, page: t.page, level: t.level, name: t.name, way: way(p, q, t.level) }); }
  }
  return legs = all;
}
const far = (x: number, z: number, way: readonly Point[]): number => {
  let least = Infinity;
  for (let i = 1; i < way.length; i++) { const a = way[i - 1]!, dx = way[i]!.x - a.x, dz = way[i]!.z - a.z, u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); least = Math.min(least, Math.hypot(x - a.x - dx * u, z - a.z - dz * u)); }
  return least;
};
/** The page that leads past a hold which is too strong for it; null: none does. */
export function tooStrong(h: HoldDef): Leg | null {
  const close = pageLegs().filter((l) => h.level > l.level + HIGHER && far(h.x, h.z, l.way) < h.r + OUT_M); if (!close.length) return null;
  forgetLayouts(); const { spawns } = holdLayout(h, 'host', 3);
  return close.find((l) => spawns.some((s) => far(s.x, s.z, l.way) < aggroReach(ENEMIES[s.enemy], s.level, l.level) + s.roam + ASIDE_M)) ?? null;
}
