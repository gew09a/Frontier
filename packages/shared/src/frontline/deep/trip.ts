import { DEEP } from './tuning.ts';

/**
 * What one may lose out there. A trip begins when somebody crosses their line and is over when he is back with ours. Whoever falls on it loses a third of the raw
 * materials he has gathered since: dug, cut or skinned with his own hands. Never gear, never a thing of a quest, never anything that was in his bag before, and what
 * he uses up on the way counts as the first of what he has gathered. Pure.
 */
export interface Trip { /** When he crossed over, and since when he has not been behind it any more; null: he is. */ readonly since: number; readonly outAt: number | null; /** By material: what was there before, and what has come in since and is still there. */ readonly base: Readonly<Record<string, number>>; readonly got: Readonly<Record<string, number>> }
type Goods = Readonly<Record<string, number>>;
export const newTrip = (now: number): Trip => ({ since: now, outAt: null, base: {}, got: {} });
/** What is still there of what he has gathered of one thing, with so many of it in the bag now. */
const left = (t: Trip, id: string, have: number): number => Math.max(0, Math.min(t.got[id] ?? 0, have - (t.base[id] ?? 0)));
/** He has gathered `n` of it; `had`: so many lay in the bag just before. */
export function gathered(t: Trip, id: string, n: number, had: number): Trip {
  // The first of its kind on this trip: whatever is there is from before. Later: if less than that is left, he has been into his old stock.
  const still = id in t.got ? left(t, id, had) : 0; return { ...t, base: { ...t.base, [id]: had - still }, got: { ...t.got, [id]: still + n } };
}
/** What falls out of the bag: a third of all of it together, rounded down, and of every kind its part of that. `keeps`: what a quest of his still asks for stays. */
export function lostOn(t: Trip, goods: Goods, keeps: (id: string) => boolean = () => false): Record<string, number> {
  const all = Object.keys(t.got).filter((id) => !keeps(id)).map((id) => ({ id, n: left(t, id, goods[id] ?? 0) })).filter((q) => q.n > 0).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
  const share = DEEP.loss.share, total = Math.floor(all.reduce((m, q) => m + q.n, 0) * share + 1e-9), out: Record<string, number> = {}; let given = 0;
  for (const q of all) { const n = Math.floor(q.n * share + 1e-9); if (n > 0) out[q.id] = n; given += n; }
  // What the rounding has left over: one each, where most of it has been rounded away.
  for (const q of [...all].sort((a, b) => rest(b.n, share) - rest(a.n, share) || b.n - a.n || (a.id < b.id ? -1 : 1))) { if (given >= total) break; out[q.id] = (out[q.id] ?? 0) + 1; given++; }
  return out;
}
const rest = (n: number, share: number): number => n * share - Math.floor(n * share + 1e-9);
/** Is the trip over? `behind`: he is behind their line; `home`: on ground of ours. Along the border one is in and out of it all the time: that does not end it at once. */
export function tripGoesOn(t: Trip, now: number, behind: boolean, home: boolean): Trip | null {
  if (behind) return t.outAt === null ? t : { ...t, outAt: null };
  if (home) return null;
  return t.outAt === null ? { ...t, outAt: now } : now - t.outAt >= DEEP.loss.overMs ? null : t;
}
/** "3 Iron, 2 Oak and 1 Flax". */
export function listed(lost: Goods, name: (id: string) => string): string { const l = Object.entries(lost).filter(([, n]) => n > 0).map(([id, n]) => `${n} ${name(id)}`); return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] ?? ''; }
/** What people are told: once a trip when they cross over, and when it has happened. */
export const TRIP_WORDS = {
  over: 'If you die here, you lose a third of the raw materials you gather on this trip.',
  lost: (what: string): string => `You died behind enemy lines. You lost ${what}.`,
} as const;
