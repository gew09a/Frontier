import { hypot } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import { REGION_IDS } from '../continent/regions.ts';
import { contRoads, regionAt } from '../continent/index.ts';
import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import type { RegionContent } from './author.ts';
import type { Spot } from './ground.ts';
import { evenly, wayBetween } from './ways.ts';

/**
 * The way into a country, for whoever comes there for the first time and is as weak as one may be: from where the road crosses the
 * border, or from a first camp, to the first houses. Nobody beside it is stronger than the country begins, and whoever
 * would attack keeps off the road itself.
 */
export const NEAR_M = 120, RING_M = 240, OFF_ROAD_M = 24;

/** `from`: a hub, or a neighbour whose road comes in here. Points ten metres apart. */
export function entryOf(book: RegionContent, square: (hub: string) => Spot | undefined, complain: (text: string) => void): Spot[] {
  return (book.draft.entry ?? []).flatMap(({ from, to }) => {
    const b = square(to), a = square(from) ?? (b && (REGION_IDS as readonly string[]).includes(from) ? crossing(from as RegionId, book.id, b) : undefined);
    if (!a || !b) { complain(`entry: no way in from "${from}" to "${to}"`); return []; }
    return evenly(wayBetween(a, b), 10).map((p) => ({ x: Math.round(p.x), z: Math.round(p.z) }));
  });
}
function crossing(other: RegionId, mine: RegionId, near: Spot): Spot | undefined {
  let best: Spot | undefined, d = Infinity;
  for (const r of contRoads()) for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1]!, b = r.points[i]!, p = regionAt(a.x, a.z), q = regionAt(b.x, b.z);
    if (!((p === other && q === mine) || (p === mine && q === other))) continue;
    const far = hypot(b.x - near.x, b.z - near.z); if (far < d) { d = far; best = { x: b.x, z: b.z }; }
  }
  return best;
}
/** Metres to the way in; Infinity where that is of no interest. */
export function toEntry(entry: readonly Spot[], x: number, z: number): number {
  let d = Infinity;
  for (const p of entry) { const dx = Math.abs(p.x - x), dz = Math.abs(p.z - z); if (dx < RING_M + WIDE_M && dz < RING_M + WIDE_M) d = Math.min(d, hypot(dx, dz)); }
  return d;
}
const lowest = new WeakMap<RegionContent, number>();
/** The level a country begins with: what it says, or that of its first inhabitants if those are stronger. */
export function lowestOf(book: RegionContent): number {
  let l = lowest.get(book);
  if (l === undefined) lowest.set(book, l = Math.max(book.def.levels[0], Math.min(...book.wild.packs.map((p) => Math.max(...p.who.map((id) => ENEMIES[id]?.level ?? 0))))));
  return l;
}
/** A group stands a few metres to each side of its middle, and steps aside from walls. */
export const WIDE_M = 8;
/** How strong somebody may be at most who stands this far from the way in. */
export const capAt = (book: RegionContent, d: number): number => (d < NEAR_M + WIDE_M ? lowestOf(book) : d < RING_M + WIDE_M ? lowestOf(book) + 1 : Infinity);
export const baseOf = (who: readonly EnemyId[]): number => Math.max(...who.map((id) => ENEMIES[id]?.level ?? 0));

const asked = new WeakMap<RegionContent, ReadonlySet<string>>();
/**
 * Whether a tale of this country sends people to this area for this very kind. Then some of it stays in the outer ring, however strong it is
 * from birth, and lets everybody pass: a quest nobody can finish is worse than a strong elk that looks the other way.
 */
export function askedFor(book: RegionContent, area: string | null | undefined, who: readonly EnemyId[]): boolean {
  let l = asked.get(book);
  if (!l) asked.set(book, l = new Set(book.tales.flatMap((v) => v.goals.flatMap((g) => (g.t === 'kill' || g.t === 'useOn' ? g.enemies : g.t === 'collect' ? g.from : []).map((id) => `${'area' in g ? g.area : ''} ${id}`)))));
  return !!area && who.some((id) => l.has(`${area} ${id}`));
}

/** The same for all ways in there are: at a border the neighbour's newcomers come past as well. Where everybody at home is stronger than they are, nobody may stand there at all. */
export function weakest(own: RegionContent, all: readonly { book: RegionContent; entry: readonly Spot[] }[], x: number, z: number): { cap: number; d: number; shut: boolean } {
  let cap = Infinity, d = Infinity, shut = false;
  for (const p of all) { if (!p.entry.length) continue; const w = toEntry(p.entry, x, z), c = capAt(p.book, w); if (c === Infinity) continue; if (c < lowestOf(own)) { shut ||= w < NEAR_M + WIDE_M; continue; } cap = Math.min(cap, c); d = Math.min(d, w); }
  return { cap, d, shut };
}
