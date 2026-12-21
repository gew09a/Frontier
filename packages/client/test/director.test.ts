import { beforeEach, describe, expect, it } from 'vitest';
import type { GameEvent } from '@frontier/shared';
import type { ClientEvent } from '../src/contracts.ts';
import { createEventDirector, timeline, type EventDirector } from '../src/game/combat/EventDirector.ts';
import { createImpactClock, type ImpactClock } from '../src/game/combat/ImpactClock.ts';

const ME = 1, FOE = 2, ALLY = 3, FOE2 = 4;
const TRIP = 60;
type Fire = Extract<GameEvent, { e: 'fire' }>;
const fire = (src: number, abil: string | null, at: number, delay: number, target: number | null = FOE): GameEvent => ({ e: 'fire', src, abil, target, x: 0, z: 0, yaw: 0, at, hitAt: at + delay });
const dmg = (src: number, dst: number, abil: string | null, kind: 'direct' | 'dot' | 'auto' = 'direct'): GameEvent => ({ e: 'dmg', src, dst, abil, amt: 10, crit: false, school: 'physical', kind });
const death = (id: number, by: number): GameEvent => ({ e: 'death', id, by });

describe('ImpactClock', () => {
  it('knows on which tick a cast runs and when its result is back', () => {
    const c = createImpactClock({ uplink: () => 60, downlink: () => 65 });
    c.onSnapshot(1000);
    // 1010 + 60 up + 12 waiting = 1082 → tick 1100.
    expect(c.castTick(1010)).toBe(1100);
    expect(c.arrival(1100 + 130)).toBe(1250 + 65);
    expect(c.arrival(1100)).toBe(1165);
  });

  it('learns how long casts really wait, and prefers being a little late', () => {
    const c = createImpactClock({ uplink: () => 0, downlink: () => 0 });
    c.onSnapshot(0);
    let late = 0;
    // The server needs 45 ms beyond the trip; presses come at every phase.
    for (let i = 0; i < 200; i++) {
      const press = 1000 + i * 337;
      const actual = Math.ceil((press + 45) / 50) * 50;
      const expected = c.castTick(press);
      if (i > 60 && actual > expected + 1) late++;
      c.learn(expected, actual);
    }
    expect(late).toBeLessThan(35);
  });
});

describe('EventDirector', () => {
  let now: number, render: number, out: { at: number; ev: ClientEvent }[], retimed: number[];
  let clock: ImpactClock;
  let d: EventDirector;
  /** Advance in 10 ms frames; other bodies are drawn 110 ms in the past. */
  const run = (to: number) => { while (now < to) { now += 10; render = now - 110; d.update(render); } };
  const names = () => out.map((o) => o.ev.e);

  beforeEach(() => {
    now = 0; render = -110; out = []; retimed = [];
    clock = createImpactClock({ uplink: () => TRIP, downlink: () => TRIP });
    clock.onSnapshot(0);
    d = createEventDirector({ emit: (ev) => { out.push({ at: now, ev }); }, selfId: () => ME, serverNow: () => now, clock, onRetime: (_a, at) => { retimed.push(at); } });
  });

  const press = (abil: string, delayMs: number) =>
    d.predictFire({ abil, target: FOE, x: 0, z: 0, yaw: 0, tick: clock.castTick(now), learn: true, delayMs });

  it('shows my own fire with the key press and swallows the server copy', () => {
    press('shield_slam', 130);
    expect(names()).toEqual(['fire']);
    d.push(fire(ME, 'shield_slam', 100, 130), 100);
    expect(names()).toEqual(['fire']);
    expect(retimed).toEqual([250 + TRIP]);
    expect((out[0]!.ev as Fire).hitAt).toBe(250 + TRIP);
  });

  it('shows the damage exactly when the swing was told it would land', () => {
    press('shield_slam', 130);
    run(160); d.push(fire(ME, 'shield_slam', 100, 130), 100);
    // The tick with the damage gets here 25 ms sooner than usual.
    run(280); d.push(dmg(ME, FOE, 'shield_slam'), 250);
    expect(names()).toEqual(['fire']);
    expect(d.isHeld(FOE)).toBe(true);
    run(400);
    expect(names()).toEqual(['fire', 'dmg']);
    expect(out[1]!.at).toBe(250 + TRIP);
    expect(d.isHeld(FOE)).toBe(false);
  });

  it('never makes late damage wait any longer', () => {
    press('shield_slam', 130);
    run(160); d.push(fire(ME, 'shield_slam', 100, 130), 100);
    run(350); d.push(dmg(ME, FOE, 'shield_slam'), 250);
    expect(out[1]).toMatchObject({ at: 350, ev: { e: 'dmg' } });
  });

  it('keeps stun and death behind the blow that caused them', () => {
    press('shield_slam', 130);
    run(160); d.push(fire(ME, 'shield_slam', 100, 130), 100);
    run(280);
    d.push(dmg(ME, FOE, 'shield_slam'), 250);
    d.push({ e: 'aura', dst: FOE, src: ME, aura: 'taunted', on: true }, 250);
    d.push(death(FOE, ME), 250);
    // Somebody else's death has nothing to do with it.
    d.push(death(ME, FOE2), 250);
    expect(names()).toEqual(['fire', 'death']);
    run(400);
    expect(names()).toEqual(['fire', 'death', 'dmg', 'aura', 'death']);
  });

  it('lets a second blow land on its own moment while the first is still held', () => {
    press('quick_shot', 400);
    d.push(fire(ME, 'quick_shot', 100, 330), 100);
    d.push(fire(ME, null, 100, 350), 100);
    const arrow = (out[0]!.ev as Fire).hitAt;
    expect(arrow).toBe(560);
    // The arrow's damage is early and waits for the arrow; the auto-attack is due and does not.
    run(510); d.push(dmg(ME, FOE, 'quick_shot'), 450);
    run(520); d.push(dmg(ME, FOE, null, 'auto'), 450);
    d.push(death(FOE, ME), 450);
    run(700);
    expect(out.slice(2).map((o) => [o.ev.e, o.at])).toEqual([['dmg', 520], ['dmg', arrow], ['death', arrow]]);
  });

  it('gives a projectile more time but never less', () => {
    press('firebolt', 500);
    const first = (out[0]!.ev as Fire).hitAt;
    d.push(fire(ME, 'firebolt', 100, 420), 100);
    expect((out[0]!.ev as Fire).hitAt).toBe(first);
    press('arcane_blast', 300);
    d.push(fire(ME, 'arcane_blast', 300, 300), 300);
    expect((out[1]!.ev as Fire).hitAt).toBe(600 + TRIP);
  });

  it('matches quick successive shots to their own damage', () => {
    press('quick_shot', 400);
    run(160); d.push(fire(ME, 'quick_shot', 100, 400), 100);
    run(410); press('quick_shot', 400);
    run(560); d.push(fire(ME, 'quick_shot', 500, 400), 500);
    // First arrow lands late; the second one's appointment must not hold it back.
    run(590); d.push(dmg(ME, FOE, 'quick_shot'), 500);
    expect(out.at(-1)).toMatchObject({ at: 590, ev: { e: 'dmg' } });
  });

  it('sends everything about me and every warning at once, and the rest with its bodies', () => {
    expect(timeline(dmg(FOE, ME, null, 'auto'), ME)).toBe('now');
    expect(timeline(dmg(ALLY, FOE, 'cleave'), ME)).toBe('past');
    expect(timeline({ e: 'castStart', src: FOE, abil: 'e_ash_bolt', target: ALLY, start: 0, end: 1 }, ME)).toBe('now');
    expect(timeline({ e: 'teleStop', id: 4 }, ME)).toBe('now');
    // A slam follows its telegraph, whoever it hits.
    expect(timeline(fire(FOE, 'e_ground_slam', 0, 0, null), ME)).toBe('now');
    expect(timeline(dmg(FOE, ALLY, 'e_ground_slam'), ME)).toBe('now');
  });

  it('draws a fight between others on the timeline of their bodies, still in step', () => {
    run(60);
    d.push(fire(ALLY, 'cleave', 0, 150), 0);
    expect(names()).toEqual([]);
    run(210); d.push(dmg(ALLY, FOE, 'cleave'), 150);
    run(400);
    expect(names()).toEqual(['fire', 'dmg']);
    expect(out[0]!.at).toBe(110);
    expect((out[0]!.ev as Fire).hitAt).toBe(out[1]!.at);
  });

  it('does not wait for a refused cast', () => {
    press('shield_slam', 130);
    d.rollback('shield_slam');
    run(300); d.push(dmg(ME, FOE, 'shield_slam'), 250);
    expect(out[1]).toMatchObject({ at: 300 });
  });

  it('drops what a sleeping tab missed instead of replaying it', () => {
    d.push(fire(ALLY, 'cleave', 100, 150), 100);
    d.push(dmg(ALLY, FOE, 'cleave'), 250);
    now = 9000; d.update(9000 - 110);
    expect(names()).toEqual([]);
    expect(d.pending).toBe(0);
  });
});
