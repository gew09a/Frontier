import { plainLines, plainTitle } from './jobs.ts';
import type { RegionId } from '../continent/api.ts';
import { regionAt } from '../continent/index.ts';
import { REGIONS } from '../continent/regions.ts';
import { MAX_ACTIVE_TALES } from '../data/quests.ts';
import { VALE_TALES } from '../data/tales.ts';
import type { ClassId } from '../data/types.ts';
import { VALE_PEOPLE, type PersonDef, type PersonId } from '../vale/people.ts';
import { AREAS, AREA_IDS, areaAt, areaReach, type AreaId } from '../vale/terrain.ts';
import { ZONES, type ZoneId } from '../zones.ts';
import { doorBelow } from '../caves/list.ts';
import { PACE, paced } from '../frontline/tales/pace.ts';
import { FRONT_PEOPLE, FRONT_PLACES, FRONT_TALES, countryOfNode, frontNow, frontPage, isTold } from '../frontline/tales/index.ts';
import { AT_HOME } from '../which.ts';
import { BOOKS, bookOf } from './books.ts';
import { placeIn } from './cell.ts';
import { regionOf } from './ids.ts';
import { reachIn } from './outline.ts';
import { planOf, type Place } from './plan.ts';
import { isOutgrown, type PlaceId, type TaleDef } from './tale.ts';

/** Briarvale and all regions in one book each: who there is, what they tell, and what the places are called. */

// ── People ──────────────────────────────────────────────────────────────────────

/** Where somebody of a region stands is worked out from the land when it is first asked for. */
function standing(region: RegionId, row: Omit<PersonDef, 'x' | 'z' | 'yaw'>): PersonDef {
  const at = () => planOf(region)?.people.get(row.id) ?? doorBelow(row.id);
  return Object.defineProperties({ ...row } as PersonDef, { x: { get: () => at()?.x ?? 0, enumerable: true }, z: { get: () => at()?.z ?? 0, enumerable: true }, yaw: { get: () => at()?.yaw ?? 0, enumerable: true } });
}
/** Under the name a job, and nothing else (jobs.ts). Where somebody stands may be worked out late: that is carried over as it is. */
const plain = (p: PersonDef): PersonDef => Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(p), title: { value: plainTitle(p), enumerable: true, writable: false, configurable: true } }) as PersonDef;
/** And in the Crossing a sentence of his own when there is nothing to do for him, whatever the war is like; one that suits his job for whoever has none. */
const ordinary = (p: PersonDef): PersonDef => { const job = plainTitle(p); return Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(p), title: { value: job, enumerable: true }, lines: { value: p.lines.length ? p.lines : plainLines(job), enumerable: true }, after: { value: undefined, enumerable: false } }) as PersonDef; };
export const PEOPLE: Readonly<Record<PersonId, PersonDef>> = Object.fromEntries([
  ...Object.values(VALE_PEOPLE), ...BOOKS.flatMap((b) => Object.values(b.people).map(({ draft: _draft, ...row }) => standing(b.id, row))),
].map((p) => [p.id, plain(p)]).concat(AT_HOME ? [] : FRONT_PEOPLE.map((p) => [p.id, ordinary(p)]))) as Record<PersonId, PersonDef>;
export const PERSON_IDS = Object.keys(PEOPLE) as PersonId[];
/** The zone somebody lives in. */
export const zoneOfPerson = (id: PersonId): ZoneId => (regionOf(id) ? 'continent' : 'briarvale');

// ── Tales ───────────────────────────────────────────────────────────────────────

const all: readonly TaleDef[] = [...VALE_TALES, ...BOOKS.flatMap((b) => b.tales), ...(AT_HOME ? [] : FRONT_TALES)];
export const TALES: Readonly<Record<string, TaleDef>> = Object.fromEntries(all.map((t) => [t.id, t]));
export const TALE_IDS = all.map((t) => t.id);
const byPerson = new Map<PersonId, TaleDef[]>();
for (const t of all) for (const who of new Set([t.giver, ...(typeof t.ender === 'string' ? [t.ender] : Object.values(t.ender)), ...t.goals.flatMap((g) => ((g.t === 'talk' || g.t === 'escort') && g.who ? [g.who] : []))])) { const l = byPerson.get(who); if (l) l.push(t); else byPerson.set(who, [t]); }
/** Where one has to be to get on with it. */
export const zoneOfTale = (t: Pick<TaleDef, 'region'>): ZoneId => (t.region ? 'continent' : 'briarvale');
/** The dungeon a quest leads into and nobody can walk into yet: such a quest is not told, and neither is what comes after it. Null: nothing in the way. */
export function closedDungeon(t: Pick<TaleDef, 'goals'>): string | null {
  for (const g of t.goals) if ('inside' in g && g.inside && !Object.hasOwn(ZONES, g.inside)) return g.inside;
  return null;
}
type Is = (id: string) => boolean;
/**
 * Briarvale moves on quickly (asked for by the owner on 2026-12-24: "I was level 4 and still getting quests to kill lvl1
 * creatures"). What is meant for somebody two levels below is still there for whoever asks; nobody calls it after him.
 * On the continent likewise: whoever comes out of Briarvale at ten is not sent back to eight. Two things never grow old
 * there: an errand, which costs nobody a blow and shows the way, and the rest of a story he is in the middle of.
 * `has`: done, or under way. In the second world the number beside a name is what somebody wears, and nobody has outgrown anything by being handed a good coat.
 */
export const isPast = (t: TaleDef, level: number, has: Is): boolean => AT_HOME && (t.page !== undefined ? isTurned(t, level, has) : isOutgrown(t, level) && (t.region === null || !isWord(t) && !isBegun(t, has)));
/**
 * Out in the world one begins on the page for one's level. The first is where one hears what it is about, and the last where it ends:
 * those two are for everybody, but for whoever has outgrown the whole of it and never begun.
 */
const isTurned = (t: TaleDef, level: number, has: Is): boolean => {
  if (t.region === null || !isOutgrown(t, level)) return false;
  const pages = pagesOf(t.region), last = pages.at(-1)!;
  return t.page! > 1 && t !== last || isOutgrown(last, level) && !pages.some((q) => has(q.id));
};
/** It goes on, near or far, from something he has taken a hand in. Having carried a word there is not that, nor is work that is posted again and again. */
const isBegun = (t: TaleDef, has: Is): boolean => t.repeat === undefined && story(t).some((a) => !isWord(a) && has(a.id));
const isWord = (t: TaleDef): boolean => t.goals.every((g) => g.t === 'talk');
/** What comes before it is behind him. The bounds go on also for whoever has outgrown the work of a place, and nobody who has is sent back for a page. */
export const isNext = (t: TaleDef, done: Is, level: number, has: Is = done): boolean => t.front ? isTold(t, frontNow(), (id) => TALES[id], done, has) : t.after.every((a) => done(a) || fallsAway(TALES[a]!, t, done, level, has));
/**
 * In the second world: may this be offered to him now, of all that could be told (frontline/tales/pace.ts)? Worked out once for everything and kept for `owner` until his log changes, two seconds at most:
 * the war goes on meanwhile. In the first world always.
 */
export function mayOffer(owner: object, c: ClassId, done: Is, has: Is, stamp: string, /** What he can do already without the quest that teaches it. */ learned?: readonly string[]): (t: TaleDef) => boolean {
  if (!PACE.on) return () => true;
  let l = offered.get(owner); const now = Date.now();
  if (!l || l.stamp !== stamp || now > l.until) offered.set(owner, l = { stamp, until: now + 2000, ids: paced(FRONT_TALES, (t) => (!t.classId || t.classId === c) && !(t.rewards.learns && learned?.includes(t.rewards.learns)) && !closedDungeon(t) && isNext(t, done, t.level, has), done, has) });
  const { ids } = l; return (t) => !t.front || ids.has(t.id);
}
export { PACE as QUEST_PACE };
const offered = new WeakMap<object, { stamp: string; until: number; ids: ReadonlySet<string> }>();
/** What has to come before it, and need not any more. */
const fallsAway = (a: TaleDef, t: TaleDef, done: Is, level: number, has: Is): boolean =>
  // Out in the world every tale can be told by itself: whoever is past the first half is told the second. Not somebody who is past both, nor while he is still at the first, nor when nobody can have been there yet.
  // The thread goes on also for whoever has outgrown the work of a place, whether it still stands in his log or not.
  (t.region !== null && t.page !== undefined && a.page === undefined ? isGone(a, done, level) && !isUntold(a) : t.region !== null ? !has(a.id) && isPast(a, level, has) && !isPast(t, level, has) && !isUntold(a) : t.page !== undefined ? isGone(a, done, level) : a.page !== undefined && isOutgrown(a, level));
/** It leads into a dungeon nobody can walk into yet, or comes after something that does. */
const isUntold = (t: TaleDef): boolean => closedDungeon(t) !== null || before(t).some((a) => closedDungeon(a) !== null);
/** The whole story up to there, back to where it begins. */
const before = (t: TaleDef): readonly TaleDef[] => { let l = stories.get(t.id); if (!l) stories.set(t.id, l = [...new Set(t.after.flatMap((a) => [TALES[a]!, ...before(TALES[a]!)]))]); return l; };
const stories = new Map<string, readonly TaleDef[]>();
/** The same as far as the last page: a page leads from one story to the next and belongs to neither. */
const story = (t: TaleDef): readonly TaleDef[] => { let l = strands.get(t.id); if (!l) strands.set(t.id, l = [...new Set(t.after.flatMap((a) => (TALES[a]!.page !== undefined ? [] : [TALES[a]!, ...story(TALES[a]!)])))]); return l; };
const strands = new Map<string, readonly TaleDef[]>();
/** Nobody will be sent to do this any more: he has outgrown it, or some other work that has to come before it. A page is always still to be had. */
const isGone = (t: TaleDef, done: Is, level: number): boolean => isOutgrown(t, level) || (t.page === undefined && t.after.some((a) => !done(a) && TALES[a]!.page === undefined && isGone(TALES[a]!, done, level)));
/** The pages of a country's thread, in order. Null: the book of the bounds, in Briarvale. */
export const pagesOf = (region: RegionId | null): readonly TaleDef[] => threads.get(region) ?? [];
const threads = new Map<RegionId | null, TaleDef[]>();
for (const t of all) if (t.page !== undefined && !t.front) threads.set(t.region, [...(threads.get(t.region) ?? []), t].sort((a, b) => a.page! - b.page!));
/** What stands over a page: which it is, and of what. Null: it is none. */
export const pageLine = (t: Pick<TaleDef, 'id' | 'region' | 'page' | 'front'>): string | null => (t.page === undefined ? null : t.front ? frontPage(t) : (t.region ? bookOf(t.region)!.draft.thread ?? 'Page {n} of {of}' : 'The book of the bounds, page {n} of {of}').replace('{n}', String(t.page)).replace('{of}', String(pagesOf(t.region).length)));
/** A page somebody has left out on his way, and has outgrown since: it leads back to where he has no business any more. `has`: done, or under way. */
export const isBehind = (t: TaleDef, has: (id: string) => boolean, level: number): boolean => t.page !== undefined && level >= t.level + 2 && pagesOf(t.region).some((q) => q.page! > t.page! && has(q.id));
/**
 * How many of the quests in a log count against its room (MAX_ACTIVE_TALES). What he has outgrown can stay in it and takes up none: whoever
 * comes into the next country has seven or eight of the last one with him, and with those in the way nobody had anything for him there.
 * Up to as many again: somebody may collect old ones, but not without end.
 */
export const roomTaken = (log: readonly { readonly id: string }[], level: number): number => Math.max(log.length - MAX_ACTIVE_TALES, log.reduce((n, { id }) => n + (TALES[id] && isOutgrown(TALES[id]!, level) ? 0 : 1), 0));
/** The next page of a thread has room in the fullest log: whoever comes into a country with his hands full would never hear what it is about. Up to as many again, as above. */
export const fitsAlways = (t: Pick<TaleDef, 'page'>, carried: number): boolean => t.page !== undefined && carried < MAX_ACTIVE_TALES * 2;
/** Everything this person has a part in, in the order it is told. */
export const talesOf = (who: PersonId): readonly TaleDef[] => byPerson.get(who) ?? [];

// ── Places ──────────────────────────────────────────────────────────────────────

/** A part of a country with a name: what the sign says when one comes there, and what the map writes on it. */
export interface PlaceDef {
  id: PlaceId; name: string; blurb: string;
  zone: ZoneId; region: RegionId | null;
  /** Levels of what lives there. Null: nothing hostile. */
  levels: readonly [number, number] | null;
  hub: boolean;
  readonly x: number; readonly z: number;
  /** How far it reaches, more or less. */
  readonly r: number;
}
const placeOfRegion = (id: PlaceId): Place | undefined => { const r = regionOf(id); return r ? planOf(r)?.places.get(id) : undefined; };
const HUBS: readonly AreaId[] = ['larkwell', 'northwatch'];
export const PLACES: Readonly<Record<PlaceId, PlaceDef>> = Object.fromEntries([
  ...AREA_IDS.map((id): PlaceDef => ({ ...AREAS[id], zone: 'briarvale', region: null, hub: HUBS.includes(id) })),
  ...BOOKS.flatMap((b) => Object.values(b.places).map((p): PlaceDef => {
    const at = () => placeOfRegion(p.id)?.outline;
    return Object.defineProperties({ id: p.id, name: p.name, blurb: p.blurb, zone: 'continent', region: b.id, levels: p.levels, hub: p.hub !== null } as PlaceDef, { x: { get: () => at()?.x ?? 0, enumerable: true }, z: { get: () => at()?.z ?? 0, enumerable: true }, r: { get: () => at()?.r ?? p.r, enumerable: true } });
  })),
  ...(AT_HOME ? [] : FRONT_PLACES).map((p): PlaceDef => ({ ...p, id: p.id as PlaceId, region: countryOfNode(p.node) as RegionId, zone: 'continent', levels: null, hub: false })),
].map((p) => [p.id, p])) as Record<PlaceId, PlaceDef>;
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];

/** The place somebody is in, the one they are deepest in. Null: open country. */
export function placeAt(zone: ZoneId, x: number, z: number): PlaceId | null {
  if (zone === 'briarvale') return areaAt(x, z);
  const region = zone === 'continent' ? regionAt(x, z) : null, plan = region ? planOf(region) : null;
  return plan ? placeIn(plan, x, z)?.row.id ?? null : null;
}
/** What people are sent to around here: the levels of the nearest place that has any. */
export function levelsNear(x: number, z: number): readonly [number, number] | null {
  const region = regionAt(x, z), plan = region ? planOf(region) : null; let best: readonly [number, number] | null = null, least = Infinity;
  for (const p of plan?.places.values() ?? []) { if (!p.row.levels) continue; const dx = p.outline.x - x, dz = p.outline.z - z, d = Math.sqrt(dx * dx + dz * dz) - p.outline.r; if (d < least) { least = d; best = p.row.levels; } }
  return best;
}
/** 0 in the middle of a place, 1 at its edge. */
export function placeReach(id: PlaceId, x: number, z: number): number {
  const p = placeOfRegion(id);
  return p ? reachIn(p.outline, x, z) : Object.hasOwn(AREAS, id) ? areaReach(id as AreaId, x, z) : Infinity;
}
/** The country a quest or a place belongs to, by the name people use. */
export const countryOf = (region: RegionId | null): string => (region ? REGIONS[region].name : 'Briarvale');
export const levelsOfCountry = (region: RegionId | null): readonly [number, number] => (region ? REGIONS[region].levels : [1, 8]);
export const isWritten = (region: RegionId): boolean => bookOf(region) !== undefined;

// ── Who has a lesson for whom ───────────────────────────────────────────────────
export const teaches = (p: Pick<PersonDef, 'trainer'>, c: ClassId): boolean => p.trainer === 'all' || p.trainer === c;
