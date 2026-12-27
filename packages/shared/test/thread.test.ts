import { describe, expect, it } from 'vitest';
import { BOOKS, CLASS_IDS, REGIONS, TALES, applyXp, isBehind, isNext, isPast, pageLine, pagesOf, type TaleDef } from '../src/index.ts';

/** The thread through a country (`page` on a tale, `thread` on a region): from its first door to its last, and nobody is sent below himself for it. */
const threads = BOOKS.filter((b) => pagesOf(b.id).length > 0);
const offered = (t: TaleDef, is: (id: string) => boolean, level: number, has = is): boolean => !has(t.id) && t.minLevel <= level && !isPast(t, level, has) && !isBehind(t, has, level) && isNext(t, is, level, has);

describe('the book of the bounds', () => {
  it('has a page for every place, and none of them grows old', () => {
    const pages = pagesOf(null); expect(pages.map((t) => t.page)).toEqual(pages.map((_, i) => i + 1));
    expect(pageLine(pages[2]!)).toBe(`The book of the bounds, page 3 of ${pages.length}`); expect(pageLine(TALES['tale:boars']!)).toBeNull();
    for (const t of pages) expect(isPast(t, 60, () => false), t.name).toBe(false);
  });
});

describe.each(threads.map((b) => [b.id, b] as const))('the thread of %s', (id, b) => {
  const pages = pagesOf(id), [lo, hi] = REGIONS[id].levels, none = (): boolean => false;
  it('says over every page which it is, in the words of the country', () => {
    expect(pages.map((t) => t.page)).toEqual(pages.map((_, i) => i + 1)); expect(b.draft.thread).toBeTruthy();
    for (const t of pages) { expect(pageLine(t)).toContain(String(t.page)); expect(pageLine(t)).not.toMatch(/[{}]/); }
  });
  it('whoever comes later begins further on: nothing two levels below him, and there is always a page for him', () => {
    for (let l = lo; l <= hi; l++) {
      const done = new Set<string>([pages[0]!.id]), is = (x: string): boolean => done.has(x), at = b.tales.filter((t) => t.page && t.page > 1 && offered(t, is, l) || (t.page && t.page > 1 && !isPast(t, l, is)));
      expect(at.length, `at ${l}`).toBeGreaterThan(0); for (const t of at) if (t !== pages.at(-1)) expect(t.level, `${t.name} at ${l}`).toBeGreaterThanOrEqual(l - 1);
    }
    expect(offered(pages[0]!, none, hi), 'the first is for everybody').toBe(true); expect(offered(pages[0]!, none, pages.at(-1)!.level + 2), 'but for whoever is past them all').toBe(false);
    expect(offered(pages.at(-1)!, (x) => x === pages[0]!.id, hi + 4), 'whoever has begun is told the end').toBe(true);
  });
  it('can be followed from the first to the last with the work it waits for, at the pace of the country, and always has a next one', () => {
    for (const from of [lo, lo + 2]) for (const c of CLASS_IDS) {
      const done = new Set<string>(), is = (x: string): boolean => done.has(x), seen: number[] = []; let level = from, xp = 0;
      for (let n = 0; n < 400 && !is(pages.at(-1)!.id); n++) {
        const open = b.tales.filter((t) => !t.repeat && !t.group && (!t.classId || t.classId === c) && !t.goals.some((g) => g.t === 'hold' || 'inside' in g && g.inside) && offered(t, is, level)), next = open.filter((t) => t.level <= level + 1).sort((x, y) => x.level - y.level || Number(!x.page) - Number(!y.page))[0] ?? open[0];
        expect(next, `${c} at ${level} after ${done.size} quests, page ${seen.at(-1)}`).toBeDefined();
        if (next!.page) { seen.push(next!.page); if (next !== pages.at(-1) && next !== pages[0]) expect(level - next!.level, next!.name).toBeLessThan(2); }
        done.add(next!.id); const r = applyXp(level, xp, next!.rewards.xp * 1.5); level = r.level; xp = r.xp;
      }
      expect(seen).toEqual([...seen].sort((x, y) => x - y)); expect(seen[0]).toBe(1); expect(seen.at(-1)).toBe(pages.length); expect(level, 'the last page comes at the end').toBeGreaterThanOrEqual(hi - 2);
    }
  });
});

describe('the way to the Sunken Mill', () => {
  const [coats, measure] = ['tale:sallowfen:unclaimed', 'tale:sallowfen:short_measure'].map((id) => TALES[id]!) as [TaleDef, TaleDef], thread = pagesOf('sallowfen').map((t) => t.id as string), upTo = (n: number) => (id: string): boolean => thread.indexOf(id) >= 0 && thread.indexOf(id) < n;
  it('opens at the Stilts, with the page that stands there, and whoever walks in at seventeen begins one page before it', () => {
    const shutters = TALES['tale:sallowfen:shutters']!, page = shutters.page!;
    expect(shutters.giver).toBe(coats.giver); expect(offered(coats, upTo(page - 1), 16)).toBe(false); expect(offered(coats, upTo(page), 16)).toBe(true);
    const late = (...ids: string[]) => (id: string): boolean => id === thread[0] || ids.includes(id), before = thread[page - 2]!;
    expect(offered(TALES[before]!, late(), 17)).toBe(true); expect(offered(shutters, late(before), 17)).toBe(true); expect(offered(coats, late(before, shutters.id), 17)).toBe(true);
    expect(offered(measure, (id) => id === coats.id, 17)).toBe(true);
  });
});
