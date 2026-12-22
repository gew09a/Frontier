import type { ClassId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { dps, duel, manaSeconds, raid } from '../../../tests/bots/balance.ts';
import { LEVELS, PARTIES } from '../../../tests/bots/frontierBalance.ts';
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

describe('balance of the frontier, typical gear', () => {
  it.each(CLASSES)('%s takes on-level raiders at 5, 10, 15 and 20 without the fights stretching', (c) => {
    for (const level of LEVELS) {
      for (const enemy of ['skirmisher', 'cultist'] as const) {
        const d = duel(c, enemy, GOOD, 6, level);
        expect(d.kills, `${enemy} at ${level}`).toBe(1);
        expect(d.seconds, `${enemy} at ${level}`).toBeGreaterThan(3);
        expect(d.seconds, `${enemy} at ${level}`).toBeLessThan(10);
      }
      const brute = duel(c, 'brute', GOOD, 6, level);
      expect(brute.kills).toBe(1);
      expect(brute.seconds).toBeGreaterThan(9);
      expect(brute.seconds).toBeLessThan(25);
    }
  });

  it('a commander is a fight of one and a half to two and a half minutes for 3 to 5 careful players', () => {
    for (const level of [11, 20]) for (const party of Object.values(PARTIES)) {
      const good = raid(GOOD, 5, { boss: 'commander', level, party });
      expect(good.wins).toBeGreaterThanOrEqual(0.8);
      expect(good.seconds).toBeGreaterThan(80);
      expect(good.seconds).toBeLessThan(170);
      expect(raid(CARELESS, 4, { boss: 'commander', level, party }).wins).toBeLessThanOrEqual(0.25);
    }
  });
});
