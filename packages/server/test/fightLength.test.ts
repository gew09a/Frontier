import { TREES, type ClassId } from '@frontier/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { duel, sample } from '../../../tests/bots/realmBalance.ts';
import { GOOD } from '../../../tests/bots/rotations.ts';

/** An ordinary fight is as long at 50 as at 15. It once grew to twice that, and nobody noticed because nobody had played so far. */
describe('a fight with somebody ordinary, of the same level, in ordinary gear', () => {
  // The lab gives everybody the first tree; a warrior's is the one for guarding others.
  const trees = TREES.warrior as unknown as unknown[], first = trees[0];
  beforeAll(() => { trees.push(trees.shift()!); });
  afterAll(() => { while (trees[0] !== first) trees.push(trees.shift()!); });
  for (const c of ['warrior', 'mage', 'ranger'] as const satisfies readonly ClassId[]) for (const level of [6, 14, 26, 50]) it(`${c}, level ${level}`, () => {
    for (const kind of ['fighter', 'swift', 'archer', 'caster']) {
      const o = duel([c], [sample(kind, level)], level, GOOD, 4), what = `${kind}: ${o.seconds.toFixed(1)} s, ${Math.round(o.hpLeft * 100)} % left`;
      expect(o.wins, what).toBe(1); expect(o.seconds, what).toBeGreaterThan(3.5); expect(o.seconds, what).toBeLessThan(kind === 'caster' ? 19 : 13); expect(o.hpLeft, what).toBeGreaterThan(0.4);
    }
  });
  for (const c of ['warrior'] as const) for (const level of [8, 15, 30]) it(`${c}, level ${level}, against two at once`, () => {
    expect(duel([c], [sample('fighter', level), sample('swift', level)], level, GOOD, 4).wins).toBeGreaterThanOrEqual(0.5);
  });
});
