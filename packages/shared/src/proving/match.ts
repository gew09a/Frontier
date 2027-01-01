import type { Side } from './grounds.ts';
import { modeOf, type ModeId } from './modes.ts';

/**
 * One match, from the first who waits to who has won it. Pure: the server tells it what has happened and when, and does what
 * the phase says (gates, places, everybody full of health). It never changes what it is given.
 */
export type Phase = 'waiting' | 'countdown' | 'fighting' | 'pause' | 'over';
/** fell: nobody of theirs stands any more. time: it took too long. left: there is nobody on the other side. */
export type Why = 'fell' | 'time' | 'left';
/** Nobody: both fell in the same moment, or time was up. */
export type Winner = Side | 'draw';

export interface Fighter { readonly id: number; readonly side: Side; readonly up: boolean }
export interface RoundEnd { readonly winner: Winner; readonly why: Why; readonly ms: number }
export interface Match {
  readonly mode: ModeId;
  readonly phase: Phase;
  /** When this phase began, and when it ends by itself. Nothing ends by itself while one waits or when it is over. */
  readonly since: number;
  readonly until: number;
  /** 1 for the first. */
  readonly round: number;
  readonly fighters: readonly Fighter[];
  readonly rounds: readonly RoundEnd[];
  readonly won: readonly [number, number];
  /** Said once it is over. */
  readonly result: { readonly winner: Winner; readonly why: Why } | null;
}

export type MatchEvent =
  | { readonly t: 'join'; readonly id: number; readonly side: Side }
  | { readonly t: 'leave'; readonly id: number }
  /** Somebody has pressed start. */
  | { readonly t: 'start' }
  /** The same one under another number: he has changed his class, and is somebody new in the world. */
  | { readonly t: 'became'; readonly id: number; readonly to: number }
  | { readonly t: 'down'; readonly id: number }
  /** Once in every tick, after everything that happened in it. Only here a round is won or lost: whoever fell in the same tick fell at the same time. */
  | { readonly t: 'tick' }
  /** The same people once more from the beginning, at any time. */
  | { readonly t: 'again' };

export const COUNTDOWN_MS = 5000, /** Between two rounds: time to read what happened. */ PAUSE_MS = 8000;

export const createMatch = (mode: ModeId, now: number): Match => ({ mode, phase: 'waiting', since: now, until: Infinity, round: 1, fighters: [], rounds: [], won: [0, 0], result: null });

const of = (m: Match, side: Side): readonly Fighter[] => m.fighters.filter((f) => f.side === side);
export const standing = (m: Match, side: Side): number => of(m, side).filter((f) => f.up).length;
/** How many of a side there can be: in the pit two sides of the same size, on the field as many enemies as the fight wants. */
export const placesOf = (mode: ModeId, side: Side): number => (side === 1 && modeOf(mode).against !== 'people' ? Infinity : modeOf(mode).people);
export const placesLeft = (m: Match, side: Side): number => placesOf(m.mode, side) - of(m, side).length;
/** In the pit the sides change gates after every round, so that nobody wins by the ground. */
export const gateOf = (m: Match, side: Side): Side => (modeOf(m.mode).against === 'people' && m.round % 2 === 0 ? (1 - side) as Side : side);
/** May they hurt each other now? */
export const isLive = (m: Match): boolean => m.phase === 'fighting';

const phase = (m: Match, to: Phase, now: number, lasts = Infinity): Match => ({ ...m, phase: to, since: now, until: now + lasts });
const begin = (m: Match, round: number, now: number): Match => phase({ ...m, round, fighters: m.fighters.map((f) => ({ ...f, up: true })) }, 'countdown', now, COUNTDOWN_MS);
const over = (m: Match, winner: Winner, why: Why, now: number): Match => ({ ...phase(m, 'over', now), result: { winner, why } });
const fresh = (m: Match): Match => ({ ...m, round: 1, rounds: [], won: [0, 0], result: null });
const both = (m: Match): boolean => of(m, 0).length > 0 && of(m, 1).length > 0;
const running = (m: Match): boolean => m.phase === 'countdown' || m.phase === 'fighting' || m.phase === 'pause';

function endRound(m: Match, winner: Winner, why: Why, now: number): Match {
  const won: [number, number] = [m.won[0] + (winner === 0 ? 1 : 0), m.won[1] + (winner === 1 ? 1 : 0)], next: Match = { ...m, won, rounds: [...m.rounds, { winner, why, ms: now - m.since }] };
  const left = modeOf(m.mode).rounds - next.rounds.length, ahead = Math.abs(won[0] - won[1]);
  if (left > 0 && ahead <= left && Math.max(won[0], won[1]) * 2 <= modeOf(m.mode).rounds) return phase(next, 'pause', now, PAUSE_MS);
  return over(next, ahead === 0 ? 'draw' : won[0] > won[1] ? 0 : 1, why, now);
}

/** Somebody has gone, or nobody is there: whoever is left has won, and where nobody is left nothing is being played. */
function afterLeaving(m: Match, now: number): Match {
  if (!running(m) || both(m)) return m;
  const here = ([0, 1] as const).find((s) => of(m, s).length > 0);
  if (here === undefined) return createMatch(m.mode, now);
  // Nothing has been fought yet: then there is nothing to win either.
  if (m.phase === 'countdown' && m.round === 1) return phase(fresh(m), 'waiting', now);
  return over(m.phase === 'fighting' ? { ...m, rounds: [...m.rounds, { winner: here, why: 'left', ms: now - m.since }] } : m, here, 'left', now);
}

export function stepMatch(m: Match, ev: MatchEvent, now: number): Match {
  switch (ev.t) {
    case 'join': {
      if (m.fighters.some((f) => f.id === ev.id) || placesLeft(m, ev.side) <= 0) return m;
      // In the middle of a round of the pit nobody runs in: he stands up with the others in the next one. Enemies may come in waves.
      const late = m.phase === 'fighting' && placesOf(m.mode, ev.side) !== Infinity;
      return { ...m, fighters: [...m.fighters, { id: ev.id, side: ev.side, up: !late }] };
    }
    case 'leave': return m.fighters.some((f) => f.id === ev.id) ? afterLeaving({ ...m, fighters: m.fighters.filter((f) => f.id !== ev.id) }, now) : m;
    case 'became': return { ...m, fighters: m.fighters.map((f) => (f.id === ev.id ? { ...f, id: ev.to } : f)) };
    case 'start': return (m.phase === 'waiting' || m.phase === 'over') && both(m) ? begin(fresh(m), 1, now) : m;
    case 'again': return both(m) ? begin(fresh(m), 1, now) : phase(fresh(m), 'waiting', now);
    case 'down': return m.phase === 'fighting' ? { ...m, fighters: m.fighters.map((f) => (f.id === ev.id ? { ...f, up: false } : f)) } : m;
    case 'tick': {
      if (m.phase === 'fighting') {
        const a = standing(m, 0), b = standing(m, 1);
        if (a === 0 || b === 0) return endRound(m, a > 0 ? 0 : b > 0 ? 1 : 'draw', 'fell', now);
        return now >= m.until ? endRound(m, 'draw', 'time', now) : m;
      }
      if (now < m.until) return m;
      if (m.phase === 'countdown') return phase(m, 'fighting', now, modeOf(m.mode).longestMs);
      return m.phase === 'pause' ? begin(m, m.round + 1, now) : m;
    }
  }
}
