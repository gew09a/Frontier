import type { ClassId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { timeToCap } from '../../../tests/bots/leveling.ts';

/** Details per level: npx tsx tests/bots/leveling.ts */
describe('the road to level 20', () => {
  it.each<ClassId>(['warrior', 'mage', 'ranger'])('takes a %s who only kills, alone, about 8 to 10 hours', (c) => {
    const road = timeToCap(c, 4, [1, 7, 13, 19]);
    expect(road.hours).toBeGreaterThan(7.5);
    expect(road.hours).toBeLessThan(10.5);
    // A quick start, and no single level that feels endless.
    expect(road.perLevel[0]!.minutes).toBeLessThan(2);
    expect(Math.max(...road.perLevel.map((l) => l.minutes))).toBeLessThan(80);
  });
});
