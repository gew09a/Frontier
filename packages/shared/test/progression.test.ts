import { describe, expect, it } from 'vitest';
import { ENEMIES, MAX_LEVEL, applyXp, xpForKill, xpToNext } from '../src/index.ts';

describe('experience curve', () => {
  it('asks for whole numbers and for more with every level, up to the cap', () => {
    for (let level = 1; level < MAX_LEVEL; level++) {
      expect(Number.isInteger(xpToNext(level))).toBe(true);
      if (level > 1) expect(xpToNext(level)).toBeGreaterThan(xpToNext(level - 1));
    }
    expect(xpToNext(MAX_LEVEL)).toBe(0);
  });

  it('gives the first level within a handful of kills', () => {
    const kills = xpToNext(1) / xpForKill(ENEMIES.skirmisher.xp, 1, 1, 1);
    expect(kills).toBeGreaterThan(4);
    expect(kills).toBeLessThan(8);
  });

  it('adds up the same way in one step and in many', () => {
    let state = { level: 1, xp: 0 }, total = 0;
    while (state.level < 12) { state = applyXp(state.level, state.xp, 137); total += 137; }
    const once = applyXp(1, 0, total);
    expect({ level: once.level, xp: once.xp }).toEqual({ level: state.level, xp: state.xp });
    expect(once.levelsGained).toBe(11);
    expect(applyXp(MAX_LEVEL - 1, 0, 1e9)).toEqual({ level: MAX_LEVEL, xp: 0, levelsGained: 1 });
  });
});
