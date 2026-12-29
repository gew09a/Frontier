import { vi } from 'vitest';
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { beforeAll, describe, expect, it } from 'vitest';
import { ABILITIES, PEOPLE, TALES, abilitiesForClass, talentPoints, type ClassId } from '@frontier/shared';
import { CAMP_FOLK, FIRSTS, FRONT_PEOPLE, FRONT_PLAN, FRONT_TALES, KITS, LESSON_LIST, MARK_LIST, MOST_POINTS, RARES, START, TOGETHER, allOf, foundNow, homeOfPerson, isDone, kitKnown, knownBy, lessonsFor, nodeOf, pointsOf, reckon, taleOfLesson, wayTo, whereFound, type DidLog, type NodeId } from '@frontier/shared/frontline';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';
import { did, learn } from '../src/world/frontline/gear/did.ts';
import { toldOfLearning } from '../src/world/frontline/gear/before.ts';
import { dressForTheWar } from '../src/world/frontline/gear/kit.ts';
import { gearAction } from '../src/sim/combat/gear.ts';

/** What one learns over here, and out of what (shared/src/frontline/gear/learning.ts, firsts.ts, reckon.ts). There are no levels, no ranks and no experience in it. */
const CLASSES3: readonly ClassId[] = ['warrior', 'mage', 'ranger'];
const somebody = (c: ClassId) => { const a = createArena(emptyField([]), 3), s = a.join(c, 0, 0); dressForTheWar(s.p); return { a, s, p: s.p }; };
const atPortal = (who: string): boolean => CAMP_FOLK.some((d) => d.id === who) || nodeOf(FRONT_PLAN, homeOfPerson(who) as NodeId).ring === 0;

describe('what there is to learn', () => {
  it('begins with four for everybody, and everything else of a class is one lesson', () => {
    for (const c of CLASSES3) {
      const pairs = new Set(Object.values(KITS).flatMap((k) => k.pair)), own = abilitiesForClass(c).filter((a) => !a.talent && !(pairs.has(a.id) && !allOf(c).includes(a.id))).map((a) => a.id);
      expect(START[c]).toHaveLength(4);
      expect([...allOf(c)].sort()).toEqual(own.sort());
      expect(new Set(allOf(c)).size).toBe(allOf(c).length);
      expect(Object.keys(knownBy(c, [])).sort()).toEqual([...START[c]].sort());
    }
  });
  it('is taught at the portal, or can be come upon by one alone: nobody needs a land that is won for any of it', () => {
    for (const l of LESSON_LIST) {
      expect(Number(l.teacher !== undefined) + Number(l.found !== undefined), l.abil).toBe(1);
      if (l.teacher) {
        const t = TALES[taleOfLesson(l.abil)]!;
        expect(t, l.abil).toBeDefined(); expect(t).toMatchObject({ giver: l.teacher.who, classId: l.classId, rewards: { learns: l.abil } });
        expect(atPortal(l.teacher.who), l.teacher.who).toBe(true);
        expect(l.teacher.wants.every((a) => !TOGETHER.has(a.what)), l.abil).toBe(true);
        expect(t.goals.length).toBeGreaterThan(0); expect(t.front!.open).toEqual(['theirs', 'taken', 'front', 'peace']);
        if (l.teacher.after) expect(lessonsFor(l.classId).some((o) => o.abil === l.teacher!.after && o.teacher)).toBe(true);
      } else {
        expect(l.found!.ways.some((w) => w.every((a) => !TOGETHER.has(a.what))), l.abil).toBe(true);
        // And whoever has friends finds one that is theirs, or the same.
        expect(whereFound(l.found!), l.abil).toMatch(/^(On|In|At|Where|Behind) .+/);
      }
    }
  });
  it('takes about three hours for the first and forty to fifty for all of it, by the reckoning', () => {
    for (const c of CLASSES3) for (const company of [false, true]) {
      const r = reckon(c, company), at = r.lessons.map(([, t]) => t);
      expect([c, company, at.length]).toEqual([c, company, lessonsFor(c).length]);
      // Bots and the lab of power take them from the top of the list.
      if (!company) expect(r.lessons.map(([abil]) => abil), c).toEqual(lessonsFor(c).map((l) => l.abil));
      expect(at[0], c).toBeGreaterThan(2.5); expect(at[0], c).toBeLessThan(4.5);
      expect(at.at(-1), c).toBeGreaterThan(40); expect(at.at(-1), c).toBeLessThan(50);
      // Never two in one go, and nobody waits for the next one longer than two evenings and a half.
      for (let i = 1; i < at.length; i++) { expect(at[i]! - at[i - 1]!, `${c} ${i}`).toBeGreaterThan(1); expect(at[i]! - at[i - 1]!, `${c} ${i}`).toBeLessThan(11); }
      expect(r.points).toHaveLength(MOST_POINTS); expect(r.points[0]).toBeGreaterThan(1); expect(r.points.at(-1)).toBeGreaterThan(38); expect(r.points.at(-1)).toBeLessThan(60);
    }
  });
  it('gives fifteen points for some thirty things, of which one alone can do enough', () => {
    expect(FIRSTS.length).toBeGreaterThanOrEqual(28); expect(new Set(FIRSTS.map((f) => f.id)).size).toBe(FIRSTS.length);
    expect(FIRSTS.filter((f) => !TOGETHER.has(f.ask.what)).length).toBeGreaterThanOrEqual(MOST_POINTS + 4);
    const all = Object.fromEntries(FIRSTS.flatMap((f) => [[f.ask.what, 5000], ...Array.from({ length: f.ask.n < 20 ? f.ask.n : 0 }, (_, i) => [`${f.ask.what}:${i}`, 1])])) as DidLog;
    expect(pointsOf(all)).toBe(MOST_POINTS); expect(pointsOf({})).toBe(0); expect(talentPoints(7)).toBe(7); expect(talentPoints(99)).toBe(MOST_POINTS);
  });
});

describe('learning', () => {
  it('comes of doing: a first is told once and is a point, and nothing else is', () => {
    const { a, p } = somebody('warrior');
    did(a.zone, p, 'cave', 'one'); did(a.zone, p, 'cave', 'one'); a.run(50);
    expect(a.events('first').map((e) => [e.id, e.point])).toEqual([['cave', true]]);
    expect(p.front!.did).toEqual({ cave: 2, 'cave:one': 1 }); expect(pointsOf(p.front!.did)).toBe(1); expect(p.self.did).toBe(p.front!.did);
    did(a.zone, p, 'cave', 'two'); did(a.zone, p, 'cave', 'three'); a.run(50);
    expect(a.events('first').map((e) => e.id)).toEqual(['cave', 'caves']); expect(a.events('level')).toEqual([]); expect(a.events('xp')).toEqual([]);
  });
  it('brings what one comes upon the moment one has got all the way to it, whichever way that was', () => {
    for (const l of LESSON_LIST) for (const way of l.found?.ways ?? []) {
      const { a, p } = somebody(l.classId), needs = way.flatMap((x) => Array.from({ length: x.n }, () => x.what));
      needs.forEach((what, i) => { expect(p.front!.learned, `${l.abil} after ${i}`).not.toContain(l.abil); did(a.zone, p, what, `w${i}`); });
      expect(p.front!.learned).toContain(l.abil); a.run(50); expect(a.events('learned').map((e) => e.abil)).toContain(l.abil); expect(p.self.bar).toContain(l.abil);
    }
    const f = LESSON_LIST.find((l) => l.found)!.found!; expect(wayTo(f, {}).have).toBe(0); expect(foundNow('mage', [], {})).toEqual([]);
  });
  it('is for whoever it is for, and once', () => {
    const { a, p } = somebody('mage'); expect(learn(a.zone, p, 'put_down')).toBe(false); expect(learn(a.zone, p, 'meteor')).toBe(true); expect(learn(a.zone, p, 'meteor')).toBe(false); expect(p.build.known.meteor).toBeDefined();
  });
  it('hears of a picket, a place that has held and a ward from the war, and tells one picket from another', async () => {
    await import('../src/world/frontline/settle.ts');
    const { ON_DEED } = await import('../src/world/frontline/war/run.ts'), { a, p } = somebody('ranger'), point = (id: string): boolean => FIRSTS.some((f) => f.id === id && isDone(f, p.front!.did));
    const tell = (deed: string, at: string): void => { for (const fn of ON_DEED) fn(a.zone, p, deed as never, at as never); };
    tell('defended', 'shore.1'); tell('ward', 'shore.1'); for (let i = 0; i < 6; i++) tell('picket', 'shore.p1'); a.run(50);
    expect(p.front!.did).toMatchObject({ defended: 1, ward: 1, picket: 6 }); expect(['defended', 'ward', 'picket', 'pickets'].map(point)).toEqual([true, true, true, false]);
    // Five of them are one way to what a ranger finds on a hide with chalk on it.
    expect(p.front!.learned).toContain('mark_prey');
    for (let i = 2; i < 7; i++) tell('picket', `shore.p${i}`); expect(point('pickets')).toBe(true);
  });
  it('goes with the weapon: the other one has its own two, as far as one has learned them, and what lies on the field asks nobody', () => {
    const { a, p } = somebody('warrior'), axe = () => p.inv.bag.find((i) => i.base === 'greataxe')!;
    gearAction(a.zone, p, { t: 'equip', uid: axe().uid }); expect(Object.keys(p.build.known).sort()).toEqual(['cleave', 'hook_and_haul', 'rush', 'savage_strike']); expect(kitKnown('warrior', p.build.known)).toBe('greataxe');
    learn(a.zone, p, 'shield_slam'); a.run(50); expect(p.build.known.fell).toBeDefined(); expect(p.build.known.shield_slam).toBeUndefined(); expect(a.events('learned').map((e) => e.abil)).toEqual(['fell']);
    expect(knownBy('mage', [], 'brutes_maul')).toMatchObject({ maul_crush: 4, maul_hurl: 4 }); expect(knownBy('mage', [], 'brutes_maul').firebolt).toBeUndefined();
  });
  it('begins anew for whoever was here before, and what he has done counts', () => {
    const { a, p } = somebody('ranger'), said = (): string[] => p.outbox.flatMap((m) => (m.t === 'notice' ? [m.text] : [])); p.outbox.length = 0;
    const mark = p.inv.gear.mainhand!; p.inv = { ...p.inv, gear: { ...p.inv.gear, mainhand: { ...mark, mark: MARK_LIST[0]!.id } } }; p.tales = { ...p.tales, done: ['tale:shore:scales'] };
    p.front = { did: {}, learned: null, mastery: { longbow: 4 * 3_600_000, 'kept:strand_iron': 4 } };
    toldOfLearning(a.zone, p); expect(p.front.learned).toEqual([]); expect(p.front.did).toMatchObject({ marked: 1, hall: 1, 'hall:tally': 1, mastered: 1 }); expect(pointsOf(p.front.did)).toBe(3);
    expect(said()).toHaveLength(1); expect(said()[0]).toContain('3 points'); toldOfLearning(a.zone, p); expect(said()).toHaveLength(1);
  });
});

describe('the words', () => {
  let texts: [string, string][] = [];
  beforeAll(() => {
    const more = (at: string, ...t: (string | undefined)[]) => { for (const x of t) if (x) texts.push([at, x]); };
    for (const t of FRONT_TALES) more(t.id, t.name, t.text, t.wait, t.done, t.calls, t.cheers, t.front?.late, t.front?.over, ...t.goals.flatMap((g) => [g.label, 'says' in g ? g.says : undefined]));
    for (const d of FRONT_PEOPLE) more(d.id, d.title, ...d.lines);
    for (const f of FIRSTS) more(f.id, f.name, f.text, f.said);
    for (const l of LESSON_LIST) if (l.found) more(l.abil, l.found.text, whereFound(l.found));
    for (const r of RARES) more(r.id, r.desc, r.said);
  });
  it('know no levels, no ranks, no experience and no deeds', () => { expect(texts.length).toBeGreaterThan(900); expect(texts.filter(([, t]) => /\b(level|levels|rank|ranks|experience|deeds?|xp)\b/i.test(t))).toEqual([]); });
  it('are short: a teacher needs no more than forty-eight of them', () => { for (const l of LESSON_LIST) if (l.teacher) { const t = TALES[taleOfLesson(l.abil)]!; expect(t.text.split(/\s+/).length, t.name).toBeLessThanOrEqual(48); expect(t.done.split(/\s+/).length, t.name).toBeLessThanOrEqual(60); expect(PEOPLE[t.giver]).toBeDefined(); expect(ABILITIES[l.abil]!.name.length).toBeGreaterThan(2); } });
});
