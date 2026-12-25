import { INPUT_RATE, PLAYER_SPEED } from './constants.ts';

/**
 * A change of speed that is agreed on before it happens.
 *
 * The client moves a round trip ahead of the server. If a slow took effect the moment it landed,
 * the client would already have run that round trip at full speed and would be pulled back. So the
 * server names a movement command that has not been issued yet, and both sides switch on exactly
 * that one: `next` = [first command at the new speed, new speed].
 */
export interface Pace {
  /** Speed of the commands simulated so far. */
  spd: number;
  next: readonly [seq: number, spd: number] | null;
}

export const createPace = (spd: number = PLAYER_SPEED): Pace => ({ spd, next: null });

/** Speed for one movement command. THE rule: server, prediction, replay and bots all ask here. */
export function paceAt(pace: Pace, seq: number): number {
  return pace.next && seq >= pace.next[0] ? pace.next[1] : pace.spd;
}

/** The server has simulated everything up to `ack`: what was announced for then is now simply the speed. */
export function settlePace(pace: Pace, ack: number): void {
  if (pace.next && ack >= pace.next[0]) { pace.spd = pace.next[1]; pace.next = null; }
}

/** Beyond the round trip: two commands per message, one tick on either side, the server's cushion. */
const NOTICE_MARGIN_MS = 75;
const MIN_NOTICE = 5;
/** 300 ms. However slow a line claims to be, a slow cannot be put off for longer. */
const MAX_NOTICE = 18;

/** Commands of warning a client needs so that it has not yet predicted the one that changes. */
export function paceNotice(oneWayMs: number): number {
  return Math.max(MIN_NOTICE, Math.min(MAX_NOTICE, Math.ceil(((2 * oneWayMs + NOTICE_MARGIN_MS) * INPUT_RATE) / 1000)));
}

/**
 * Server, once per tick after everything that can change a speed: plan the way to `want`.
 * A client that has already run past the announced command cannot be told otherwise without
 * pulling it back, so a change of mind waits for its own announcement after this one. Only in the
 * tick of the announcement itself nobody has heard of it yet: one tick later there are three
 * commands less of notice than a client needs, and at 120 ms every other one was pulled back by
 * the length of a step (2.4 cm, now and then 7).
 */
export function planPace(pace: Pace, want: number, ack: number, notice: number): void {
  settlePace(pace, ack);
  // A stun holds from the instant it lands.
  if (want === 0) { pace.spd = 0; pace.next = null; return; }
  if (!pace.next) { if (want !== pace.spd) pace.next = [ack + notice, want]; return; }
  if (want === pace.next[1] || pace.next[0] - ack < notice) return;
  pace.next = want === pace.spd ? null : [pace.next[0], want];
}
