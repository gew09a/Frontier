import { linksOf } from '../paths.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import type { Gifts } from './gifts.ts';
import { hallById } from './list.ts';
import { HALL } from './tuning.ts';
import type { Gift, HallDef, HallNews, HallState, Halls } from './types.ts';

/** How it stands with the halls: pure functions on plain data. The time is the war's clock and comes in, and so does how many people have been about this week. */
const FRESH: HallState = { done: 0, of: null, coldUntil: 0, brokenAt: null, by: {}, ever: 0 };
export const newHalls = (halls: readonly HallDef[]): Halls => Object.fromEntries(halls.map((h) => [h.id, { ...FRESH, by: {} }]));
const count = (v: unknown, or = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : or);
/** What was saved, as far as it makes sense; a hall that is new since then is whole. */
export function hallsFrom(halls: readonly HallDef[], saved: unknown): Halls {
  const all = (saved && typeof saved === 'object' ? saved : {}) as Record<string, Partial<HallState> | undefined>;
  return Object.fromEntries(halls.map((h): [string, HallState] => {
    const s = all[h.id]; if (!s || typeof s !== 'object') return [h.id, { ...FRESH, by: {} }];
    return [h.id, { done: count(s.done), of: s.of == null ? null : count(s.of, HALL.least), coldUntil: count(s.coldUntil), brokenAt: s.brokenAt == null ? null : count(s.brokenAt), by: Object.fromEntries(Object.entries(s.by ?? {}).filter(([, at]) => Number.isFinite(at))), ever: count(s.ever) }];
  }));
}

/** A day as a number, by the world's clock. */
export const dayOf = (now: number): number => Math.floor(now / 86_400_000);
/** Clears it takes with so many people about. */
export const clearsFor = (active: number): number => Math.max(HALL.least, Math.min(HALL.most, Math.round(active * HALL.each)));
/** And for this one: what was said with the first clear holds, unless so many have gone since that nobody could do it any more. */
export const neededFor = (s: Pick<HallState, 'of' | 'done'>, active: number): number => Math.max(s.of === null ? clearsFor(active) : Math.min(s.of, clearsFor(active)), Math.min(s.done + 1, s.of ?? Infinity));
/** Which life it is in: 0 theirs, 1 whoever has moved in since. */
export const lifeOf = (s: Pick<HallState, 'brokenAt'>): 0 | 1 => (s.brokenAt === null ? 0 : 1);
export const isCold = (s: HallState, now: number): boolean => s.brokenAt === null && s.coldUntil > now;
const againAfter = (active: number): number => (active <= HALL.few ? HALL.cold : HALL.again);

/** Somebody has cleared it. It gives them nothing for some hours, whoever it was; it counts when at least half of them have not been counted lately. */
export function clearHall(halls: Halls, id: string, o: { who: readonly string[]; active: number; now: number; /** Which of its lives they were in: they may have been inside when it was broken. */ life: 0 | 1 }): { halls: Halls; news: HallNews[] } {
  const s = halls[id]; if (!s || o.who.length === 0) return { halls, news: [] };
  const { now, active } = o;
  if (s.brokenAt !== null || o.life === 1) return { halls: { ...halls, [id]: { ...s, ever: s.ever + 1 } }, news: [{ t: 'quiet', hall: id }] };
  const wait = againAfter(active), by = Object.fromEntries(Object.entries(s.by).filter(([, at]) => now - at < HALL.again)), fresh = o.who.filter((w) => now - (by[w] ?? -Infinity) >= wait), counted = fresh.length * 2 >= o.who.length, of = neededFor(s, active), done = s.done + (counted ? 1 : 0);
  if (counted) for (const w of o.who) by[w] = now;
  if (counted && done >= of) return { halls: { ...halls, [id]: { done, of, coldUntil: 0, brokenAt: now, by: {}, ever: s.ever + 1 } }, news: [{ t: 'cleared', hall: id, counted, done, of }, { t: 'broken', hall: id }] };
  return { halls: { ...halls, [id]: { done, of: counted ? s.of ?? of : s.of, coldUntil: now + HALL.cold, brokenAt: null, by, ever: s.ever + 1 } }, news: [{ t: 'cleared', hall: id, counted, done, of }] };
}
/** Time passes: which of them have got warm again. The others are the same objects as before. */
export function tendHalls(halls: Halls, now: number): { halls: Halls; news: HallNews[] } {
  const warm = Object.entries(halls).filter(([, s]) => s.coldUntil > 0 && s.coldUntil <= now);
  if (warm.length === 0) return { halls, news: [] };
  return { halls: { ...halls, ...Object.fromEntries(warm.map(([id, s]) => [id, { ...s, coldUntil: 0 }])) }, news: warm.flatMap(([id, s]) => (s.brokenAt === null ? [{ t: 'warm' as const, hall: id }] : [])) };
}

export function giftsNow(halls: Halls, now: number): Gifts {
  const out: Partial<Record<Gift, NodeId[]>> = {};
  for (const [id, s] of Object.entries(halls)) { const h = hallById(id); if (h && s.brokenAt === null && !isCold(s, now)) (out[h.gift] ??= []).push(...h.serves); }
  return out;
}
/** Whether a place is near enough for its board to speak of it: the one beside it, one road from there, or one that has something of it. */
export const isAbout = (plan: FrontPlan, h: Pick<HallDef, 'near' | 'serves'>, node: NodeId): boolean => h.near === node || h.serves.includes(node) || linksOf(plan, h.near).some((l) => l.to === node);
