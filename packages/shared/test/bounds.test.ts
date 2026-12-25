import { describe, expect, it } from 'vitest';
import { AREAS, CLASS_IDS, ENEMIES, PEOPLE, TALES, applyXp, canEquip, enderOf, goalClosed, goalCountOf, isBehind, isMeant, isNext, isPast, taleGear, valeSpawns, xpForKill, type AreaId, type ClassId, type EnemyId, type TaleDef } from '../src/index.ts';

/** "Level scaling needs to be adjusted … the majority of the quests being for higher levels … it should work you through several levels of questing hubs" (the owner, 24 December). */
const vale = Object.values(TALES).filter((t) => t.region === null), pages = vale.filter((t) => t.page).sort((a, b) => a.page! - b.page!), of = (area: string): number[] => valeSpawns().filter((s) => s.area === area && !s.mild).map((s) => s.level!);
const says = (t: TaleDef): string[] => [t.text, t.done, ...Object.values(t.ends ?? {}).map((e) => e.done), ...t.goals.flatMap((g) => (g.t === 'talk' && g.says ? [g.says] : []))];

describe('once round the bounds', () => {
  it('goes page by page, each begun where the one before has ended or in Larkwell, and ends where it began', () => {
    expect(pages.map((t) => t.page)).toEqual(pages.map((_, i) => i + 1)); expect(pages.length).toBeGreaterThan(9);
    expect(pages[0]!.giver).toBe('alda'); expect(enderOf(pages.at(-1)!, 'mage')).toBe('alda'); for (const c of CLASS_IDS) { const boots = taleGear(pages.at(-1)!, c)!; expect(boots).toMatchObject({ name: expect.stringMatching(/^Twice Round/), rarity: 'epic', slot: 'feet' }); expect(canEquip(boots, c)).toBe(true); }
    for (const [i, t] of pages.entries()) {
      if (i === 0) continue;
      const from = PEOPLE[t.giver], was = PEOPLE[enderOf(pages[i - 1]!, 'mage')];
      // The same person, the same place, or whoever of that place one has been sent to.
      expect(from.area === was.area || Math.hypot(from.x - was.x, from.z - was.z) < 60 || vale.some((q) => q.after.includes(pages[i - 1]!.id) && enderOf(q, 'mage') === t.giver) || t.after.some((a) => TALES[a]!.giver === was.id || enderOf(TALES[a]!, 'mage') === t.giver), `${t.name}: from ${was.name} to ${from.name}`).toBe(true);
      expect(t.level, t.name).toBeGreaterThanOrEqual(pages[i - 1]!.level);
      // It goes on once the work of the place is done, and there is some.
      expect(t.after.some((a) => !TALES[a]!.page) || t.after.length > 0, t.name).toBe(true);
    }
    // Everybody in charge of a place has signed.
    const signed = new Set(pages.flatMap((t) => [PEOPLE[enderOf(t, 'mage')].area, ...t.goals.flatMap((g) => (g.t === 'talk' && g.who ? [PEOPLE[g.who].area] : []))]));
    for (const a of ['goldmeadow', 'hives', 'orchard', 'southwood', 'smoulder', 'stillmere', 'candlepit', 'webwood', 'northwatch', 'barrowfield', 'larkwell']) expect(signed.has(a as AreaId), a).toBe(true);
  });
  it('six or seven quests for the first two levels, and most of them for five and above', () => {
    const mine = vale.filter((t) => !t.classId || t.classId === 'mage');
    expect(mine.filter((t) => t.level <= 2).length).toBeLessThanOrEqual(7); expect(mine.filter((t) => t.level >= 5).length / mine.length).toBeGreaterThan(0.65);
  });
  it('sends nobody against anything more than a level below what the quest is meant for, nor more than one above', () => {
    for (const t of vale) for (const g of t.goals) {
      if (g.t === 'defend' || g.t === 'escort') expect(Math.abs(g.level - t.level), `${t.name}: ${g.label}`).toBeLessThanOrEqual(1);
      if (!('area' in g) || !Object.hasOwn(AREAS, g.area) || !AREAS[g.area as AreaId].levels || t.page) continue;
      const foes = g.t === 'kill' || g.t === 'useOn' ? g.enemies : g.t === 'collect' ? g.from : null, there = foes ? valeSpawns().filter((s) => s.area === g.area && foes.includes(s.enemy)).map((s) => s.level!) : of(g.area);
      expect(Math.min(...there), `${t.name}: ${g.label}`).toBeGreaterThanOrEqual(t.level - 1); expect(Math.min(...there), `${t.name}: ${g.label}`).toBeLessThanOrEqual(t.level + 1);
    }
  });
  it('means those of its own level by the golden sign, and no others of the same name', () => {
    const boars = TALES['tale:boars']!, windfalls = TALES['tale:windfalls']!, wax = TALES['tale:wax']!;
    expect([1, 2, 4].every((l) => isMeant(boars, 'boar', l))).toBe(true); expect(isMeant(boars, 'boar', 6), 'the moor above the farm').toBe(false); expect(isMeant(windfalls, 'boar', 1), 'the field of level one').toBe(false); expect(isMeant(wax, 'burrowkin', 7), 'the quarry').toBe(false);
    expect(isMeant(boars, 'greymaw', 9), 'whoever has a name').toBe(true);
    // In the place a quest leads to there are enough of them, and all but a few by the wayside count.
    for (const t of vale) for (const g of t.goals) {
      const foes = g.t === 'kill' || g.t === 'useOn' ? g.enemies : g.t === 'collect' ? g.from : null; if (!foes || !('area' in g) || foes.includes('straw_man')) continue;
      const there = valeSpawns().filter((s) => s.area === g.area && foes.includes(s.enemy)), meant = there.filter((s) => isMeant(t, s.enemy, s.level!));
      expect(meant.length, `${t.name}: ${g.label}`).toBeGreaterThanOrEqual(Math.min(there.length * 0.9, 5));
    }
    // And no grazing pair that looks like the first quest's, but is of level six, in sight of the farm.
    const farm = AREAS.goldmeadow; expect(valeSpawns().filter((s) => s.enemy === 'boar' && s.level! > 3 && Math.hypot(s.x - farm.x, s.z - farm.z) < farm.r + 32)).toEqual([]);
  });
  it('is as short as a person talks', () => { for (const t of pages) for (const w of says(t)) expect(w.split(/\s+/).length, `${t.name}: ${w}`).toBeLessThanOrEqual(46); });

  /** Quest by quest in the order in which they open, with little more fighting than they ask for (in the scripted hour, tests/bots/valeHour.ts, he is a little behind this). */
  const follow = (c: ClassId): { t: TaleDef; at: number }[] => {
    const left = new Set(vale.filter((t) => !t.classId || t.classId === c)), done = new Set<string>(), out: { t: TaleDef; at: number }[] = []; let level = 1, xp = 0;
    const gain = (n: number): void => { const r = applyXp(level, xp, n); level = r.level; xp = r.xp; }, slay = (e: EnemyId, l: number, n: number): void => { for (let i = 0; i < n; i++) gain(xpForKill(ENEMIES[e].xp, l, level, 1)); };
    while (left.size) {
      const t = [...left].filter((x) => isNext(x, (a) => done.has(a), level)).sort((a, b) => a.level - b.level || Number(a.page ?? 0) - Number(b.page ?? 0))[0]!;
      left.delete(t); out.push({ t, at: level }); const parts = t.goals.map(() => 0);
      t.goals.forEach((g, i) => {
        if (goalClosed(t, parts, i)) return; parts[i] = goalCountOf(g);
        if (g.t === 'kill' || g.t === 'useOn' || g.t === 'collect') { const e = (g.t === 'collect' ? g.from : g.enemies)[0]!, l = valeSpawns().find((s) => s.enemy === e && s.area === g.area)?.level ?? ENEMIES[e].level; slay(e, l, g.t === 'collect' ? g.count / g.chance : g.count > 1 ? g.count * 1.1 : 1); }
        if (g.t === 'use' && of(g.area).length) slay(valeSpawns().find((s) => s.area === g.area && !s.mild)!.enemy, of(g.area)[0]!, g.count * 0.45);
        if (g.t === 'defend' || g.t === 'escort') for (const w of g.waves) for (const e of w) slay(e, g.level, 1);
      });
      gain(t.rewards.xp); done.add(t.id);
    }
    return out;
  };
  it('whoever follows it is never offered anything that is past him, and is never sent away for want of a level', () => {
    for (const c of CLASS_IDS) for (const { t, at } of follow(c)) { expect(isPast(t, at, () => false), `${t.name}, ${t.level}, for a ${c} of level ${at}`).toBe(false); expect(at, `${t.name} wants level ${t.minLevel}`).toBeGreaterThanOrEqual(t.minLevel); }
  });
  it('whoever has outgrown a place is let go on to the next', () => {
    const quarry = TALES['tale:quarry']!, none = (): boolean => false;
    expect(isNext(quarry, none, quarry.level - 1)).toBe(false); expect(isNext(quarry, none, 9)).toBe(true);
    expect(isNext(TALES['tale:tallowick']!, none, 10), 'only the bounds, not the work').toBe(false);
    // Red Sashes is behind somebody of level ten, and so is what only comes after it: the way goes on all the same. For level nine it does not.
    expect(isNext(TALES['tale:barrows']!, none, 10)).toBe(true); expect(isNext(TALES['tale:barrows']!, none, 9)).toBe(false); expect(isNext(TALES['tale:birds']!, none, 7), 'and nobody gets ahead of a page that is still to come').toBe(false);
    expect(isBehind(TALES['tale:bees']!, (id) => id === 'tale:trapper', 5)).toBe(true); expect(isBehind(TALES['tale:bees']!, (id) => id === 'tale:trapper', 4)).toBe(false); expect(isBehind(TALES['tale:bees']!, none, 9)).toBe(false);
  });
});
