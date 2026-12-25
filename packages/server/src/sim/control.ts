import { appendFileSync } from 'node:fs';
import { MAX_BANKED_COMMANDS, COMMANDS_PER_TICK, INPUT_RATE, PLAYER_SPEED, createPace, type ClientMsg, type MoveCommand, type Pace, type WireCommand } from '@frontier/shared';

/**
 * A player's command stream: what arrived, how much real time they still have to spend on it,
 * and the actions waiting for a specific movement step.
 *
 * Time budget: a command is 1/60 s of movement, so a player may only run as many commands as
 * real time has passed. Unspent time is banked (up to MAX_BANKED_COMMANDS) so a network hiccup
 * is caught up instead of being lost, but nobody can ever out-run the clock.
 */
export type CastIntent = Extract<ClientMsg, { t: 'cast' }>;
export type ActionIntent = Extract<ClientMsg, { t: 'answer' | 'cast' | 'stopCast' | 'auto' | 'target' | 'respawn' | 'loot' | 'equip' | 'unequip' | 'swapWorn' | 'destroyItem' | 'moveItem' | 'sortBag' | 'bank' | 'interact' | 'quest' | 'service' | 'trade' | 'sellJunk' | 'train' | 'useGood' | 'way' | 'find' | 'tool' | 'talents' | 'respec' | 'bar' | 'civic' }>
  /** Dev: up on a mount, or down from it. Comes in as a dev command (see net/intents.ts), and waits for its step like a cast. */
  | { t: 'fly'; on: boolean | null; seq: number };

export interface PendingAction {
  /** Runs right after this movement command, so dashes and casts start on the client's step. */
  afterSeq: number;
  /** Server time it arrived; it stops waiting for its command after ACTION_WAIT_MS. */
  at: number;
  msg: ActionIntent;
}

/** A movement command and when it reached us. */
export interface TimedCommand extends MoveCommand { at: number }

export interface PlayerControl {
  queue: TimedCommand[];
  /** Highest seq accepted from the wire; anything at or below is a duplicate. */
  receivedSeq: number;
  /** Last seq whose effect (or deliberate drop) is included in the player's MoveState. */
  ackSeq: number;
  /** Unspent movement time, in commands. */
  bank: number;
  /** Commands on top of the usual limit that may stay banked, because it was the server that stood still. Fades as they are caught up on. */
  grace: number;
  /** Server time up to which `bank` has been credited; -1 before the first tick. */
  creditedAt: number;
  lastCommandAt: number;
  /** Commands that were never run, because they came later than their time could be saved up. */
  dropped: number;
  /** Consecutive ticks without a command to run. */
  dryTicks: number;
  /** Where the last command was headed (see headingOf). */
  heading: number;
  /** The last command walked, jumped or dashed. This, not velocity, is what interrupts casting. */
  moving: boolean;
  /** Speed the commands run at, and the change announced to the client. Not always getMoveSpeed(): see pace.ts. */
  pace: Pace;
  actions: PendingAction[];
}

/**
 * Allowance everyone may hold without having earned it through missed ticks. Covers a connection
 * that suddenly delivers a tenth of a second sooner than before, and client clocks that run
 * slightly fast; together small enough that a 3 s speed-hack burst stays below 1.05x.
 */
const SOFT_BANK = 6;
const DRIFT_ALLOWANCE = 0.015;
/** After this long without commands the client is idle, not lagging: missed time is not owed. */
const IDLE_MS = 1000;
/** Commands left in the queue on purpose. Absorbs the 2-3-4 beat between 60 Hz and 20 Hz clocks. */
const CUSHION = 1;
/** Fastest catch-up, commands per tick (2x real time), so remote viewers never see a teleport. */
const MAX_DRAIN = COMMANDS_PER_TICK * 2;
/** Memory bound between two ticks; the per-tick trim is what enforces the time budget. */
const HARD_QUEUE_CAP = 64;
/** Longest hiccup of the server that is made good: three quarters of a second. */
const MAX_GRACE = 45;
const ACTION_WAIT_MS = 250;
const MAX_PENDING_ACTIONS = 24;

export function createPlayerControl(speed: number = PLAYER_SPEED): PlayerControl {
  return { queue: [], receivedSeq: 0, ackSeq: 0, bank: SOFT_BANK, grace: 0, creditedAt: -1, lastCommandAt: 0, dropped: 0, dryTicks: 0, heading: 0, moving: false, pace: createPace(speed), actions: [] };
}

/** Accept a validated input message. Duplicate and out-of-date commands are ignored. */
export function enqueueCommands(c: PlayerControl, commands: readonly WireCommand[], now: number): void {
  for (const [seq, mx, mz, yaw, flags, my] of commands) {
    if (seq <= c.receivedSeq) continue;
    c.receivedSeq = seq;
    c.queue.push({ seq, mx, mz, yaw, jump: (flags & 1) !== 0, my: my ?? 0, fast: (flags & 2) !== 0, at: now });
    c.lastCommandAt = now;
  }
  dropOldest(c, c.queue.length - HARD_QUEUE_CAP);
}

/**
 * Dropping the OLDEST keeps the newest intent, so controls feel live right after a lag spike.
 * The dropped seq counts as acked: the state "after" it is simply the current state, and the
 * client reconciles from there.
 */
function dropOldest(c: PlayerControl, n: number): void {
  if (n <= 0) return;
  c.ackSeq = c.queue[n - 1]!.seq;
  c.dropped += n;
  c.queue.splice(0, n);
}

/**
 * Credit elapsed time, trim backlog that could never be paid for, and return how many commands
 * to run this tick. The caller reports what it ran through `consumeCommands`. `lateMs`: how far
 * behind its schedule this tick runs; nobody may lose their steps to a hiccup of the server.
 */
export function planCommands(c: PlayerControl, now: number, lateMs = 0): number {
  // Credit by clock, not by tick: after a server hitch that skipped ticks, players keep the time.
  const elapsed = c.creditedAt < 0 ? COMMANDS_PER_TICK : ((now - c.creditedAt) * INPUT_RATE) / 1000;
  c.creditedAt = now;
  c.bank += elapsed;
  if (c.bank < SOFT_BANK + COMMANDS_PER_TICK) c.bank += elapsed * DRIFT_ALLOWANCE;
  const idle = c.queue.length === 0 && now - c.lastCommandAt > IDLE_MS;
  // Ticks that are being caught up on, and those that were left out altogether.
  const lost = Math.max((lateMs * INPUT_RATE) / 1000, elapsed) - COMMANDS_PER_TICK;
  c.grace = Math.min(MAX_GRACE, Math.max(c.grace - COMMANDS_PER_TICK, lost, 0));
  c.bank = Math.min(c.bank, idle ? SOFT_BANK : MAX_BANKED_COMMANDS + c.grace);

  const affordable = Math.floor(c.bank + 1e-6);
  // Anything beyond the budget would sit in the queue as permanent input lag. Except in a tick that
  // runs late: these commands were sent in time that the next ticks are about to pay out.
  const coming = Math.floor(Math.min(MAX_GRACE, (lateMs * INPUT_RATE) / 1000));
  (c as any).log ??= [];
  (c as any).log.push(`${now.toFixed(0)} q${c.queue.length} bank${c.bank.toFixed(1)} grace${c.grace.toFixed(0)} late${lateMs.toFixed(0)} el${elapsed.toFixed(1)} lastcmd${(now - c.lastCommandAt).toFixed(0)}`); if ((c as any).log.length > 14) (c as any).log.shift();
  if (c.queue.length - affordable - coming - CUSHION > 0) appendFileSync('/tmp/drops.txt', `DROP ${c.queue.length - affordable - coming - CUSHION}\n  ${(c as any).log.join('\n  ')}\n`);
  dropOldest(c, c.queue.length - affordable - coming - CUSHION);

  const backlog = c.queue.length - COMMANDS_PER_TICK - CUSHION;
  const limit = backlog > 0 ? Math.min(MAX_DRAIN, COMMANDS_PER_TICK + Math.ceil(backlog / 3)) : COMMANDS_PER_TICK;
  // A key press must not sit out a tick behind the cushion: run up to the command it waits for.
  return Math.min(c.queue.length, affordable, Math.max(limit, Math.min(MAX_DRAIN, commandsBeforeActions(c))));
}

function commandsBeforeActions(c: PlayerControl): number {
  if (c.actions.length === 0) return 0;
  const last = c.actions[c.actions.length - 1]!.afterSeq;
  let n = 0;
  while (n < c.queue.length && c.queue[n]!.seq <= last) n++;
  return n;
}

export function consumeCommands(c: PlayerControl, n: number): void {
  c.bank -= n;
  c.dryTicks = n > 0 ? 0 : c.dryTicks + 1;
  if (n > 0) c.queue.splice(0, n);
}

/** Forget queued movement (teleport, zone change, respawn) and carry on at `speed`. Seqs stay monotonic. */
export function resetControl(c: PlayerControl, speed: number): void {
  c.queue.length = 0;
  c.moving = false;
  c.pace = createPace(speed);
  // The client forgets its own casts at the same moment; other actions still make sense.
  c.actions = c.actions.filter((a) => a.msg.t !== 'cast');
  c.ackSeq = c.receivedSeq;
}

/** Actions run in the order they were sent. Returns false when too many are already waiting. */
export function queueAction(c: PlayerControl, msg: ActionIntent, now: number): boolean {
  if (c.actions.length >= MAX_PENDING_ACTIONS) return false;
  // Only casts, and taking off, name their step. Everything else happens where the player was when it was sent.
  c.actions.push({ afterSeq: msg.t === 'cast' || msg.t === 'fly' ? msg.seq : c.receivedSeq, at: now, msg });
  return true;
}

/** Next action whose movement step has been simulated (or that has waited long enough), in order. */
export function takeReadyAction(c: PlayerControl, now: number): PendingAction | null {
  const head = c.actions[0];
  if (!head || (head.afterSeq > c.ackSeq && now - head.at < ACTION_WAIT_MS)) return null;
  return c.actions.shift()!;
}
