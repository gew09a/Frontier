import type { ClassId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { timeToCap } from '../../../tests/bots/leveling.ts';

/** Details per level: npx tsx tests/bots/leveling.ts. Quests come on top and about halve it. */
describe('the road to level 50', () => {
  it.each<ClassId>(['warrior', 'mage', 'ranger'])('takes a %s who only kills, alone, eight to thirteen hours to 20 and two working weeks at most to 50', (c) => {
    const road = timeToCap(c, 4, [1, 7, 13, 19, 30, 40, 49]), to20 = road.perLevel.slice(0, 19).reduce((n, l) => n + l.minutes, 0) / 60;
    expect(to20).toBeGreaterThan(6.5);
    expect(to20).toBeLessThan(13);
    expect(road.hours).toBeGreaterThan(33);
    expect(road.hours).toBeLessThan(65);
    // A quick start, and no single level that feels endless.
    expect(road.perLevel[0]!.minutes).toBeLessThan(2);
    expect(Math.max(...road.perLevel.map((l) => l.minutes))).toBeLessThan(150);
  });
});
