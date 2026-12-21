import type { ClassId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { dps, duel, manaSeconds, raid } from '../../../tests/bots/balance.ts';
import { CARELESS, GOOD } from '../../../tests/bots/rotations.ts';

/**
 * The feel of a level 1 fight, pinned down. Wide bands on purpose: tuning is welcome, accidents
 * are not. Details: npx tsx tests/bots/balance.ts
 */
const CLASSES: ClassId[] = ['warrior', 'mage', 'ranger'];
const RUNS = 15;

describe('balance at level 1 without gear', () => {
  it.each(CLASSES)('%s beats a skirmisher in 6-10 s with health to spare, and a cultist in 5-9 s', (c) => {
    const skirmisher = duel(c, 'skirmisher', GOOD, RUNS);
    expect(skirmisher.kills).toBe(1);
    expect(skirmisher.seconds).toBeGreaterThan(5.5);
    expect(skirmisher.seconds).toBeLessThan(10);
    expect(skirmisher.hpLeft).toBeGreaterThan(0.45);
    const cultist = duel(c, 'cultist', GOOD, RUNS);
    expect(cultist.kills).toBe(1);
    expect(cultist.seconds).toBeGreaterThan(5);
    expect(cultist.seconds).toBeLessThan(9);
  });

  it.each(CLASSES)('%s beats a brute only by dodging', (c) => {
    const careful = duel(c, 'brute', GOOD, RUNS);
    expect(careful.kills).toBeGreaterThan(0.9);
    expect(careful.seconds).toBeGreaterThan(17);
    expect(careful.seconds).toBeLessThan(30);
    expect(duel(c, 'brute', CARELESS, RUNS).kills).toBeLessThan(0.3);
  });

  it('the champion kills every soloist, falls to a careful trio, and wipes a careless one', () => {
    for (const c of CLASSES) expect(duel(c, 'champion', GOOD, 8).kills).toBe(0);
    const careful = raid(GOOD, RUNS);
    expect(careful.wins).toBeGreaterThan(0.7);
    expect(careful.seconds).toBeGreaterThan(45);
    expect(careful.seconds).toBeLessThan(90);
    expect(raid(CARELESS, RUNS).wins).toBe(0);
  });

  it('ranger and mage deal about 30% more than the warrior; mana lasts 25-40 s', () => {
    const [w, m, r] = CLASSES.map((c) => dps(c, 30, 10)) as [number, number, number];
    for (const ratio of [m / w, r / w]) { expect(ratio).toBeGreaterThan(1.15); expect(ratio).toBeLessThan(1.45); }
    expect(manaSeconds()).toBeGreaterThan(25);
    expect(manaSeconds()).toBeLessThan(40);
  });
});
