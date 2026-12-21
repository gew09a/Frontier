import { MAX_BANKED_COMMANDS, type WireCommand } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { consumeCommands, createPlayerControl, enqueueCommands, planCommands, queueAction, takeReadyAction, type PlayerControl } from '../src/sim/control.ts';

const batch = (from: number, n: number): WireCommand[] => Array.from({ length: n }, (_, i) => [from + i, 0, 1, 0, 0]);

/** One 50 ms tick; returns how many commands ran and keeps ackSeq like the movement system does. */
function tick(c: PlayerControl, now: number): number {
  const n = planCommands(c, now);
  if (n > 0) c.ackSeq = c.queue[n - 1]!.seq;
  consumeCommands(c, n);
  return n;
}

describe('command queue and time budget', () => {
  it('runs a steady 60 Hz client at exactly three commands per tick, dropping none', () => {
    const c = createPlayerControl();
    let ran = 0;
    // 2-4-3 is the beat a 60 Hz sender produces against a 20 Hz tick.
    for (let t = 1, seq = 1; t <= 600; t++) {
      const n = [2, 4, 3][t % 3]!;
      enqueueCommands(c, batch(seq, n), t * 50);
      seq += n;
      ran += tick(c, t * 50);
    }
    expect(ran + c.queue.length).toBe(1800);
    expect(c.queue.length).toBeLessThanOrEqual(1);
  });

  it('ignores duplicates and stale commands', () => {
    const c = createPlayerControl();
    enqueueCommands(c, batch(1, 3), 50);
    enqueueCommands(c, batch(2, 3), 50);
    expect(c.queue.map((q) => q.seq)).toEqual([1, 2, 3, 4]);
    tick(c, 50);
    enqueueCommands(c, batch(1, 3), 100);
    expect(c.queue.map((q) => q.seq)).toEqual([4]);
  });

  it('catches up fully after a 200 ms hiccup, at no more than double speed', () => {
    const c = createPlayerControl();
    let seq = 1, ran = 0, t = 0;
    const feed = (n: number): void => { enqueueCommands(c, batch(seq, n), t * 50); seq += n; };
    for (t = 1; t <= 20; t++) { feed(3); ran += tick(c, t * 50); }
    for (; t <= 24; t++) ran += tick(c, t * 50);
    feed(12);
    for (; t <= 40; t++) { feed(3); const n = tick(c, t * 50); expect(n).toBeLessThanOrEqual(6); ran += n; }
    // Every command the player issued was simulated: a short hiccup costs no position error.
    expect(ran + c.queue.length).toBe(seq - 1);
    expect(c.queue.length).toBeLessThanOrEqual(1);
  });

  it('after a long stall keeps the newest input, acks what it dropped, and carries no lasting lag', () => {
    const c = createPlayerControl();
    let t = 1, seq = 1;
    for (; t <= 20; t++, seq += 3) { enqueueCommands(c, batch(seq, 3), t * 50); tick(c, t * 50); }
    for (; t <= 60; t++) tick(c, t * 50);
    enqueueCommands(c, batch(seq, 60), t * 50);
    enqueueCommands(c, batch(seq + 60, 60), t * 50);
    seq += 120;
    tick(c, t * 50);
    expect(c.ackSeq).toBeGreaterThan(seq - 1 - MAX_BANKED_COMMANDS);
    for (let i = 0; i < 10; i++) { t++; enqueueCommands(c, batch(seq, 3), t * 50); seq += 3; tick(c, t * 50); }
    expect(seq - 1 - c.ackSeq).toBeLessThanOrEqual(1);
  });

  it('gives a flooding client no more than real time', () => {
    // A pause under a second may be lag, so that time stays owed; after that the client was idle.
    for (const [idleTicks, owedTicks] of [[0, 0], [10, 10], [100, 0]] as const) {
      const c = createPlayerControl();
      let t = 1, seq = 1, ran = 0;
      for (; t <= idleTicks; t++) tick(c, t * 50);
      for (let i = 0; i < 60; i++, t++) { enqueueCommands(c, batch(seq, 30), t * 50); seq += 30; ran += tick(c, t * 50); }
      expect(ran).toBeLessThanOrEqual((60 + owedTicks) * 3 * 1.05);
      expect(ran).toBeGreaterThanOrEqual(180);
    }
  });

  it('owes players the time the server itself lost', () => {
    const c = createPlayerControl();
    enqueueCommands(c, batch(1, 3), 50);
    tick(c, 50);
    enqueueCommands(c, batch(4, 15), 300);
    let ran = 0;
    for (let i = 0; i < 4; i++) ran += tick(c, 300 + i * 50);
    expect(ran).toBeGreaterThanOrEqual(14);
  });

  it('releases an action exactly when its movement step has run, or after a timeout', () => {
    const c = createPlayerControl();
    queueAction(c, { t: 'cast', req: 1, abil: 'disengage', target: null, seq: 5 }, 0);
    enqueueCommands(c, batch(1, 3), 50);
    tick(c, 50);
    expect(takeReadyAction(c, 50)).toBeNull();
    enqueueCommands(c, batch(4, 3), 100);
    tick(c, 100);
    expect(takeReadyAction(c, 100)?.msg).toMatchObject({ req: 1 });
    queueAction(c, { t: 'cast', req: 2, abil: 'disengage', target: null, seq: 9999 }, 100);
    expect(takeReadyAction(c, 200)).toBeNull();
    expect(takeReadyAction(c, 400)?.msg).toMatchObject({ req: 2 });
  });
});
