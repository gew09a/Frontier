import { FINDS, FIND_SETS, type FindDef, type FindId, type FindState } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';

/**
 * What somebody knows of the finds. By id: 0 told of it, 1 found, 2 done, 3 done and word brought to whoever wanted
 * to know; anything larger is the date (ms) from which it can be done again. `<id>#<n>` is the nth choice there, in
 * the same way. Replaced, never mutated; saved with the character.
 */
export type FindLog = Readonly<Record<string, number>>;
export const NO_FINDS: FindLog = {};

/** Smaller numbers are states, larger ones dates. */
const DATES = 1000;
export const stateOf = (log: FindLog, id: string): FindState | null => { const v = log[id]; return v === undefined ? null : v > DATES ? 2 : v as FindState; };
export const isKnown = (log: FindLog, id: string): boolean => log[id] !== undefined;
export const isDoneWith = (log: FindLog, id: string): boolean => (log[id] ?? 0) >= 2;
/** Milliseconds until it is there again. 0: now. Infinity: never. */
export function restsFor(log: FindLog, key: string): number {
  const v = log[key];
  return v === undefined || v < 2 ? 0 : v > DATES ? Math.max(0, v - Date.now()) : Infinity;
}

/** Sets one of them and tells the client, where it makes a difference there. */
export function mark(p: PlayerEntity, id: string, value: number): void {
  if (p.finds[id] === value) return;
  const before = stateOf(p.finds, id);
  p.finds = { ...p.finds, [id]: value };
  const now = stateOf(p.finds, id)!;
  // What grows again is said again, so that nobody sees it shine while it does.
  if ((now !== before || value > DATES) && !id.includes('#')) p.outbox.push({ t: 'finds', full: false, known: { [id]: now } });
}
/** On joining. */
export function tellFinds(p: PlayerEntity): Extract<PlayerEntity['outbox'][number], { t: 'finds' }> {
  return { t: 'finds', full: true, known: Object.fromEntries(Object.keys(p.finds).filter((k) => !k.includes('#') && FINDS[k as FindId]).map((k) => [k, stateOf(p.finds, k)!])) };
}
/** All parts of its set are there, once this one is. */
export const makesWhole = (log: FindLog, f: FindDef): boolean => f.set !== undefined && FIND_SETS[f.set.id]!.members.every((m) => m.id === f.id || isDoneWith(log, m.id));
