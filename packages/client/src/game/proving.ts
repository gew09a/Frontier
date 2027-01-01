import { PIT_GATES, type Side } from '@frontier/shared/proving';
import type { CollisionWorld, MutableCollisionWorld, ProvingPerson, ProvingServerMsg, ProvingState } from '@frontier/shared';

/** What everybody did in one round that is over. */
export type RoundReport = Omit<Extract<ProvingServerMsg, { t: 'provingReport' }>, 't'>;
/** The match as last heard, and the reports of the rounds of it so far, the newest last. A new object after every change. */
export interface ProvingView { readonly s: ProvingState; readonly reports: readonly RoundReport[] }

/** The reports stay until somebody begins anew: that is when the first round counts down again. */
export function heard(old: ProvingView | null, m: ProvingServerMsg): ProvingView | null {
  if (m.t === 'provingReport') return old && { ...old, reports: [...old.reports, { round: m.round, end: m.end, people: m.people, foes: m.foes, reports: m.reports }] };
  if (m.t === 'provingRooms') return old;
  const anew = m.s.rounds.length === 0 && m.s.phase === 'countdown';
  return { s: m.s, reports: anew ? [] : old?.reports ?? [] };
}

/** Whoever has been in the room longest may always begin anew, everybody else when nothing is being fought. The server asks the same. */
export const mayBegin = (s: ProvingState, me: number): boolean => s.host === me || s.phase === 'waiting' || s.phase === 'over';
export const personOf = (v: ProvingView | null, id: number): ProvingPerson | undefined => v?.s.people.find((p) => p.id === id);
/** The side I fight on in what is going on now. Null: I watch. */
export const mySide = (v: ProvingView | null, me: number): Side | null => { const p = personOf(v, me); return p?.in ? p.side : null; };
/**
 * Are these two against each other? Also while it counts down and between two rounds, so that one can choose whom to go for
 * before the gates open. Whether anybody can be hurt the server says.
 */
export function areRivals(v: ProvingView | null, a: number, b: number): boolean {
  if (!v || a === b || v.s.phase === 'waiting' || v.s.phase === 'over') return false;
  const x = mySide(v, a), y = mySide(v, b);
  return x !== null && y !== null && x !== y;
}

/** What the page draws of the gates (render/env/proving/). */
export const pitGates = { shut: true };
/** The gates of the pit as somebody walks into them: the server opens its own at the same moment. Every visit has a collision world of its own, with both of them shut. */
export function createGates(world: CollisionWorld): { set(shut: boolean): boolean } {
  const mine = world as MutableCollisionWorld; let now = true;
  return { set(shut) { if (shut === now) return false; now = shut; if (shut) mine.swap([], PIT_GATES); else mine.swap(PIT_GATES, []); return true; } };
}
