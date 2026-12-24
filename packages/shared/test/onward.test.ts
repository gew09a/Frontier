import { describe, expect, it } from 'vitest';
import { BOOKS, REGIONS, TALES, applyXp, isNext, isPast, type TaleDef } from '../src/index.ts';

/** Somebody comes into a country at whatever level he happens to have: out of Briarvale at ten or eleven, or because friends are there. */
const errand = (t: TaleDef): boolean => t.goals.every((g) => g.t === 'talk'), none = (): boolean => false;
const open = (all: readonly TaleDef[], done: (id: string) => boolean, level: number): TaleDef[] => all.filter((t) => !done(t.id) && t.minLevel <= level && !isPast(t, level) && isNext(t, done, level));

describe('out in the world', () => {
  it('there is work for whoever comes, at every level a country is for, and none that is two levels below him', () => {
    for (const b of BOOKS) { const [lo, hi] = REGIONS[b.id].levels;
      for (let l = lo; l < hi; l++) { const all = open(b.tales, none, l); expect(all.some((t) => Math.abs(t.level - l) <= 1 || errand(t)), `${b.id} at ${l}`).toBe(true); for (const t of all) if (!errand(t)) expect(t.level, `${t.name} at ${l}`).toBeGreaterThanOrEqual(l - 1); }
    }
  });
  it('whoever begins at the beginning is still told everything in its order', () => {
    const b = BOOKS.find((q) => q.id === 'hollowdown')!, first = open(b.tales, none, 8).filter((t) => !t.repeat);
    expect(first.map((t) => t.id)).toEqual(b.tales.filter((t) => t.after.length === 0 && t.minLevel <= 8 && !t.repeat).map((t) => t.id));
    expect(isNext(TALES['tale:hollowdown:mag']!, none, 10), 'the counterfeit tolls come first').toBe(false); expect(isNext(TALES['tale:hollowdown:mag']!, none, 11), 'unless he is past them').toBe(true);
    expect(isNext(TALES['tale:hollowdown:mag']!, none, 12), 'and what is past is only for whoever has done the rest').toBe(false);
  });
  it('from Briarvale one goes through Hollowdown without ever being sent back below oneself, and never stands there with nothing to do', () => {
    const b = BOOKS.find((q) => q.id === 'hollowdown')!, done = new Set<string>(); let level = 10, xp = 0, n = 0, low = 0;
    while (level < 14) {
      const next = open(b.tales, (id) => done.has(id), level).filter((t) => !t.repeat).sort((p, q) => Math.abs(p.level - level) - Math.abs(q.level - level))[0];
      expect(next, `after ${n} quests, at level ${level}`).toBeDefined();
      if (!errand(next!) && level - next!.level >= 2) low++;
      done.add(next!.id); n++; const r = applyXp(level, xp, next!.rewards.xp * 1.6); level = r.level; xp = r.xp;
    }
    expect(low).toBe(0); expect(n).toBeGreaterThan(15);
  });
});
