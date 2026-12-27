import { describe, expect, it } from 'vitest';
import { BOOKS, REGIONS, TALES, applyXp, closedDungeon, isNext, isPast, type TaleDef } from '../src/index.ts';

/** Somebody comes into a country at whatever level he happens to have: out of Briarvale at ten or eleven, or because friends are there. The first page of a thread costs nobody a blow either. */
const errand = (t: TaleDef): boolean => t.goals.every((g) => g.t === 'talk' || (t.page === 1 && g.t === 'use')), none = (): boolean => false;
/** What has a golden mark. `has`: done, or under way. */
const open = (all: readonly TaleDef[], done: (id: string) => boolean, level: number, has = done): TaleDef[] => all.filter((t) => !has(t.id) && t.minLevel <= level && !closedDungeon(t) && !isPast(t, level, has) && isNext(t, done, level, has));
/** Everything that is told after it, however far on. Not over a page: that leads from one story to the next (thread.test.ts). */
const rest = (all: readonly TaleDef[], t: TaleDef): TaleDef[] => { const on = new Set([t.id]), out: TaleDef[] = []; for (let n = -1; n !== out.length;) { n = out.length; for (const q of all) if (!on.has(q.id) && !q.repeat && q.page === undefined && q.after.some((a) => on.has(a))) { on.add(q.id); out.push(q); } } return out; };
const shut = (t: TaleDef): boolean => !!closedDungeon(t) || t.after.some((a) => shut(TALES[a]!));

describe('out in the world', () => {
  it('there is work for whoever comes, at every level a country is for, and none that is two levels below him', () => {
    for (const b of BOOKS) { const [lo, hi] = REGIONS[b.id].levels;
      for (let l = lo; l < hi; l++) { const all = open(b.tales, none, l); expect(all.some((t) => Math.abs(t.level - l) <= 1 || errand(t)), `${b.id} at ${l}`).toBe(true); for (const t of all) if (!errand(t)) expect(t.level, `${t.name} at ${l}`).toBeGreaterThanOrEqual(l - 1); }
    }
  });
  it('whoever begins at the beginning is still told everything in its order', () => {
    const b = BOOKS.find((q) => q.id === 'hollowdown')!, first = open(b.tales, none, 8).filter((t) => !t.repeat);
    expect(first.map((t) => t.id)).toEqual(b.tales.filter((t) => t.after.length === 0 && t.minLevel <= 8 && !t.repeat).map((t) => t.id));
    expect(isNext(TALES['tale:hollowdown:mag']!, none, 12), 'the counterfeit tolls come first').toBe(false); expect(isNext(TALES['tale:hollowdown:mag']!, none, 13), 'unless he is past them').toBe(true);
    expect(isNext(TALES['tale:hollowdown:mag']!, none, 14), 'and what is past is only for whoever has done the rest').toBe(false);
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
  it('in a country that is above him nothing is different', () => {
    for (const b of BOOKS) { const lo = REGIONS[b.id].levels[0], done = new Set<string>(), is = (id: string): boolean => done.has(id);
      const plain = (l: number): string[] => b.tales.filter((t) => !is(t.id) && t.minLevel <= l && !closedDungeon(t) && t.after.every(is)).map((t) => t.id);
      for (const now of [null, ...b.tales]) { if (now) done.add(now.id); for (const l of [lo - 6, lo - 2, lo - 1]) expect(open(b.tales, is, l).map((t) => t.id), `${b.id} at ${l}, after ${now?.name}`).toEqual(plain(l)); }
    }
  });
  it('whoever has begun a story is told it to its end and in its order, however much he grows meanwhile', () => {
    let stories = 0;
    for (const b of BOOKS) for (const first of b.tales) { const on = rest(b.tales, first).filter((t) => !shut(t)); if (errand(first) || first.repeat || first.page || shut(first) || !on.length) continue;
      stories++;
      for (const grown of [first.level + 2, 60]) {
        const done = new Set<string>([first.id]), is = (id: string): boolean => done.has(id), mine = new Set<string>([first.id, ...on.map((t) => t.id)]); let level = grown;
        for (let n = 0; n < 400 && !on.every((t) => is(t.id)); n++) {
          const all = open(b.tales, is, level).filter((t) => !t.repeat), next = all.find((t) => mine.has(t.id));
          for (const t of all) if (mine.has(t.id)) expect(t.after.filter((a) => mine.has(a) && !is(a)), `${t.name} at ${level}, begun with ${first.name}`).toEqual([]);
          // What else has to be done first, he can do; and what is too high for him comes with the levels.
          const t = next ?? all[0]; if (t) done.add(t.id); else { level++; expect(level, `the rest of ${first.name}`).toBeLessThanOrEqual(62); }
        }
        expect(on.filter((t) => !is(t.id)).map((t) => t.name), `begun with ${first.name} at ${grown}`).toEqual([]);
      }
    }
    expect(stories).toBeGreaterThan(400);
  });
  it('having carried a word is no beginning: nobody is held to the first half for it', () => {
    const b = BOOKS.find((q) => q.id === 'hollowdown')!, is = (id: string): boolean => id === 'tale:hollowdown:arrivals', at = (l: number): string[] => open(b.tales, is, l).map((t) => t.id);
    expect(at(12)).toContain('tale:hollowdown:tollgate'); expect(at(13)).not.toContain('tale:hollowdown:tollgate');
  });
  it('nobody hears the second half while he is still at the first, nor what comes after a door nobody can open', () => {
    for (const b of BOOKS) for (const t of b.tales) for (const l of [t.level, t.level + 1, t.level + 2, 60]) {
      expect(open(b.tales.filter((q) => q.after.includes(t.id) && (q.page === undefined || t.page !== undefined)), none, l, (id) => id === t.id).map((q) => q.name), `still at ${t.name}, at ${l}`).toEqual([]);
      if (shut(t)) expect(open([t], none, l), `${t.name} at ${l}`).toEqual([]);
    }
  });
});
