import { VALE_RARES, type EnemyId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { CLASSES3, meet } from '../../../tests/bots/valeBalance.ts';
import { CARELESS, GOOD } from '../../../tests/bots/rotations.ts';

/** Wide bands: they catch a slip of the pen in the data, not a matter of taste. The full table: npx tsx tests/bots/valeBalance.ts */
describe('Briarvale is a fair fight', () => {
  const one: readonly (readonly [EnemyId, number])[] = [['boar', 1], ['wolf', 2], ['bogling', 3], ['burrowkin', 3], ['spinner', 5], ['cutthroat', 5], ['skeleton', 6], ['wight', 6], ['road_wolf', 2], ['levyman', 4], ['levyman', 6], ['levy_bow', 5], ['nailed_captain', 7]];
  it.each(CLASSES3)('%s against one of its own level: wins, and notices', (c) => {
    for (const [e, level] of one) {
      // Hush and Rattling Shot stay in the quiver: they stop the one cast a captain has, and then nobody notices him.
      const o = meet([c], [e], level, level, { ...GOOD, interrupt: c === 'warrior' }, 8);
      expect(o.wins, `${e} ${level}`).toBe(1);
      expect(o.seconds, `${e} ${level}`).toBeGreaterThan(4);
      expect(o.seconds, `${e} ${level}`).toBeLessThan(14);
      expect(o.hpLeft, `${e} ${level}`).toBeGreaterThan(0.4);
      expect(o.hpLeft, `${e} ${level}`).toBeLessThan(0.97);
    }
  });
  it('the first enemy forgives everything, an elite does not', () => {
    for (const c of CLASSES3) {
      expect(meet([c], ['boar'], 1, 1, CARELESS, 8).hpLeft).toBeGreaterThan(0.6);
      // Close for a mage, 0.17 to 0.2: eight fights are too few to tell.
      expect(meet([c], ['barrow_guard'], 7, 7, CARELESS, 40).hpLeft).toBeLessThan(meet([c], ['barrow_guard'], 7, 7, GOOD, 40).hpLeft - 0.15);
    }
  });
  it.each([['greymaw', 3], ['mudwallow', 4], ['tallowick', 5], ['silkmother', 6], ['rusk', 7], ['grole', 5], ['dole', 7]] as const)('%s can be beaten alone two levels late, and lasts longer than a moment against three', (e, level) => {
    for (const c of CLASSES3) expect(meet([c], [e], level + 2, level, GOOD, 6, true).wins, c).toBeGreaterThanOrEqual(0.8);
    const three = meet(CLASSES3, [e], level, level, GOOD, 4, true);
    expect(three.wins).toBe(1);
    expect(three.seconds).toBeGreaterThan(9);
  });
  it.each(Object.values(VALE_RARES).map((d) => [d.id as EnemyId, d.level] as const))('%s, rare, falls to one careful player a level above it, and not in passing', (e, level) => {
    for (const c of CLASSES3) {
      const late = meet([c], [e], level + 1, level, GOOD, 8, true);
      expect(late.wins, `${c} ${level + 1}`).toBeGreaterThanOrEqual(0.75); expect(late.seconds, c).toBeGreaterThan(10);
    }
  }, 60_000);
  it('the Hollow King falls to two who know what they are doing', () => {
    for (const other of ['mage', 'ranger'] as const) expect(meet(['warrior', other], ['hollow_king'], 8, 8, GOOD, 6, true).wins, other).toBe(1);
  });
});
