import { describe, expect, it } from 'vitest';
import {
  ABILITIES, ALL_TREES, AURAS, CLASS_IDS, FIELDS, LESSONS, MAX_LEVEL, NO_TALENTS, POINTS_PER_ROW, TALENTS, TREES, abilitiesForClass, buildProblem, canSpend, canTakeBack, empowering, fillTree, grows, knownWith, mainTree,
  onlyAdds, plainBuild, playerStats, pointsIn, pointsSpent, rankIn, ranksOf, resolveAbility, resolveAura, resolveField, respecCost, skillOf, spendRefusal, talentMods, talentPoints, taughtBy, withPoint, type Effect, type TalentInTree, type Talents,
} from '../src/index.ts';

const every = Object.values(TALENTS);
/** The least it takes to have this talent in full: whatever it needs, then the rows above from the top. */
function buildWith(d: TalentInTree, rank = d.max): Talents {
  let t: Talents = NO_TALENTS;
  const chain: TalentInTree[] = [];
  for (let x: TalentInTree | undefined = d.needs ? TALENTS[d.needs] : undefined; x; x = x.needs ? TALENTS[x.needs] : undefined) chain.unshift(x);
  const fill = (upTo: number): void => { for (const o of [...d.tree.talents].sort((a, b) => a.row - b.row)) while (pointsIn(d.tree, t, upTo) < upTo * POINTS_PER_ROW && o.row < upTo && o.id !== d.id && canSpend(d.tree.classId, MAX_LEVEL, t, o.id)) t = withPoint(t, o.id); };
  for (const x of [...chain, d]) { fill(x.row); while (rankIn(t, x.id) < (x === d ? rank : x.max)) t = withPoint(t, x.id); }
  return t;
}

describe('trees', () => {
  it('there are three to a class, one of them a tank and one a healer', () => {
    for (const c of CLASS_IDS) expect(TREES[c]).toHaveLength(3);
    expect(TREES.warrior.map((t) => t.role).sort()).toEqual(['damage', 'damage', 'tank']);
    expect(TREES.mage.map((t) => t.role).sort()).toEqual(['damage', 'damage', 'healer']);
  });
  it.each(ALL_TREES.map((t) => [t.name, t] as const))('%s has a sound shape', (_name, tree) => {
    const rows = Math.max(...tree.talents.map((d) => d.row)) + 1, cells = new Set(tree.talents.map((d) => `${d.row}:${d.col}`));
    expect(rows).toBeGreaterThanOrEqual(7);
    expect(tree.talents.length).toBeGreaterThanOrEqual(18);
    expect(tree.talents.length).toBeLessThanOrEqual(25);
    expect(cells.size, 'two talents in one place').toBe(tree.talents.length);
    // The end of it is one talent with one point.
    const last = tree.talents.filter((d) => d.row === rows - 1);
    expect(last).toHaveLength(1);
    expect(last[0]!.max).toBe(1);
    expect(tree.talents.filter((d) => d.mods(1).some((m) => m.t === 'grant')).length).toBeGreaterThanOrEqual(3);
    for (const d of tree.talents) {
      expect(d.col).toBeGreaterThanOrEqual(0);
      expect(d.col).toBeLessThanOrEqual(3);
      expect(d.max).toBeGreaterThanOrEqual(1);
      expect(d.max).toBeLessThanOrEqual(5);
      if (d.needs) {
        // Arrows run straight down, past nothing.
        const from = tree.talents.find((x) => x.id === d.needs)!;
        expect(from, `${d.id} needs something of its own tree`).toBeDefined();
        expect(from.col, `${d.id} below ${from.id}`).toBe(d.col);
        expect(from.row).toBeLessThan(d.row);
        for (let r = from.row + 1; r < d.row; r++) expect(cells.has(`${r}:${d.col}`), `the arrow to ${d.id} runs through another talent`).toBe(false);
      }
    }
  });
  it('names and ids are used once, and belong to nobody else', () => {
    expect(new Set(every.map((d) => d.id)).size).toBe(ALL_TREES.reduce((n, t) => n + t.talents.length, 0));
    expect(new Set(every.map((d) => d.name)).size).toBe(every.length);
  });
  it.each(ALL_TREES.map((t) => [t.name, t] as const))('%s can be filled to the end, by level 40 and at 50', (_name, tree) => {
    const last = tree.talents.find((d) => d.row === 7)!;
    for (const level of [40, 50]) {
      const t = fillTree(tree, talentPoints(level));
      expect(pointsSpent(t)).toBe(talentPoints(level));
      expect(buildProblem(tree.classId, level, t)).toBeNull();
      expect(rankIn(t, last.id), `${last.id} at ${level}`).toBe(1);
    }
    expect(mainTree(tree.classId, fillTree(tree, 20))?.id).toBe(tree.id);
  });
  it('no talent is out of reach', () => {
    for (const d of every) {
      const t = buildWith(d);
      expect(buildProblem(d.tree.classId, MAX_LEVEL, t), d.id).toBeNull();
      expect(rankIn(t, d.id)).toBe(d.max);
    }
  });
});

describe('spending', () => {
  it('one point per level from 5 on, 46 in the end', () => {
    expect([1, 4, 5, 6, 50].map(talentPoints)).toEqual([0, 0, 1, 2, 46]);
  });
  it('rows, needs, ranks and points are asked for', () => {
    expect(spendRefusal('warrior', 4, {}, 'thick_skin')).toBe('points');
    expect(spendRefusal('warrior', 5, {}, 'thick_skin')).toBeNull();
    expect(spendRefusal('warrior', 50, {}, 'iron_ribs')).toBe('row');
    expect(spendRefusal('mage', 50, {}, 'thick_skin')).toBe('unknown');
    expect(spendRefusal('warrior', 50, {}, 'nothing_of_the_kind')).toBe('unknown');
    expect(spendRefusal('warrior', 50, { thick_skin: 5 }, 'thick_skin')).toBe('full');
    const two = { thick_skin: 5, shield_arm: 5 };
    expect(spendRefusal('warrior', 50, two, 'learn_brace')).toBe('needs');
    expect(spendRefusal('warrior', 50, { ...two, iron_ribs: 5 }, 'learn_brace')).toBeNull();
    // Points in another tree open nothing here.
    expect(spendRefusal('warrior', 50, { deep_cuts: 5 }, 'iron_ribs')).toBe('row');
  });
  it('a build is judged as a whole', () => {
    expect(buildProblem('warrior', 50, {})).toBeNull();
    expect(buildProblem('warrior', 50, { iron_ribs: 1 })).toMatch(/row/);
    expect(buildProblem('warrior', 50, { thick_skin: 6 })).toMatch(/rank/);
    expect(buildProblem('warrior', 50, { thick_skin: 1.5 })).toMatch(/rank/);
    expect(buildProblem('warrior', 50, { hot_hands: 1 })).toMatch(/no such/);
    expect(buildProblem('warrior', 50, { constructor: 1 } as unknown as Talents)).toMatch(/no such/);
    expect(buildProblem('warrior', 6, { thick_skin: 3 })).toMatch(/earned/);
  });
  it('a point can be taken back in the preview only while everything else stands', () => {
    const t = { thick_skin: 5, iron_ribs: 1 };
    expect(canTakeBack('warrior', 50, t, 'thick_skin')).toBe(false);
    expect(canTakeBack('warrior', 50, t, 'iron_ribs')).toBe(true);
    expect(canTakeBack('warrior', 50, { ...t, shield_arm: 1 }, 'thick_skin')).toBe(true);
    expect(onlyAdds({ thick_skin: 2 }, { thick_skin: 3, shield_arm: 1 })).toBe(true);
    expect(onlyAdds({ thick_skin: 2 }, { thick_skin: 1, shield_arm: 3 })).toBe(false);
  });
  it('starting over costs something, and more later', () => {
    expect(respecCost(4)).toBe(0);
    expect(respecCost(20)).toBeGreaterThan(respecCost(10));
    expect(respecCost(50)).toBeLessThan(10_000);
  });
});

/** Everything a talent can change, as text: whatever it does shows up somewhere in here. */
function look(classId: TalentInTree['tree']['classId'], t: Talents): string {
  const build = plainBuild(classId, knownWith(taughtBy(classId, 50), 50, t), t), m = talentMods(t);
  const shown = abilitiesForClass(classId).map((a) => { const { by: _, ...rest } = resolveAbility(a.id, build)!; return rest; });
  return JSON.stringify([
    playerStats(classId, 50, { talents: t }), m.self, m.pet, m.vs, m.grants, m.procs, shown, Object.keys(AURAS).map((id) => resolveAura(id, build)),
    abilitiesForClass(classId).flatMap((a) => a.effects.flatMap((f) => (f.t === 'field' ? [resolveField(f.field, build, a.id)] : []))),
  ]);
}

describe('what talents do', () => {
  it('every point of every talent changes something', () => {
    for (const d of every) {
      let before = look(d.tree.classId, {});
      for (let r = 1; r <= d.max; r++) {
        const after = look(d.tree.classId, { [d.id]: r });
        expect(after, `${d.id} rank ${r}`).not.toBe(before);
        before = after;
      }
    }
  });
  it('every rank reads differently, without leftovers', () => {
    for (const d of every) {
      const texts = Array.from({ length: d.max }, (_, i) => d.text(i + 1));
      expect(new Set(texts).size, d.id).toBe(d.max);
      for (const t of texts) { expect(t, d.id).not.toMatch(/NaN|undefined|\{|—|\d\.\d{3}/); expect(t).toMatch(/\.$/); }
    }
  });
  it('they speak only of things that exist, and of their own class', () => {
    const effects = (list: readonly Effect[], id: string): void => { for (const f of list) {
      if ('aura' in f && f.aura !== undefined) expect(AURAS[f.aura], `${id}: aura ${f.aura}`).toBeDefined();
      if (f.t === 'cooldown') for (const a of f.of) expect(ABILITIES[a], `${id}: ${a}`).toBeDefined();
      if (f.t === 'field') expect(FIELDS[f.field]).toBeDefined();
    } };
    for (const d of every) for (const m of d.mods(d.max)) {
      const mine = (ids: readonly string[]): void => { for (const a of ids) expect(ABILITIES[a]?.classId, `${d.id}: ${a}`).toBe(d.tree.classId); };
      if (m.t === 'grant') mine([m.abil]);
      if (m.t === 'also') { mine([m.of]); effects(m.effects, d.id); }
      if ((m.t === 'ability' || m.t === 'vs') && m.of && 'includes' in m.of) mine(m.of);
      if (m.t === 'aura') for (const a of m.of) expect(AURAS[a], `${d.id}: aura ${a}`).toBeDefined();
      if (m.t === 'proc') {
        effects(m.proc.then, d.id);
        expect(m.proc.chance).toBeGreaterThan(0);
        expect(m.proc.chance).toBeLessThanOrEqual(1);
        for (const a of m.proc.of ?? []) expect(ABILITIES[a] ?? AURAS[a], `${d.id}: ${a}`).toBeDefined();
      }
    }
  });
  it('every ability that is said to come from a talent does, from exactly one', () => {
    const given = every.flatMap((d) => d.mods(1).flatMap((m) => (m.t === 'grant' ? [m.abil] : [])));
    expect([...given].sort()).toEqual(Object.values(ABILITIES).filter((a) => a.talent).map((a) => a.id).sort());
  });
  it('healing is nobody\'s business but the Hearthkeeper\'s', () => {
    const heals = Object.values(ABILITIES).filter((a) => a.classId === 'mage' && a.effects.some((f) => f.t === 'heal')).map((a) => a.id);
    expect(heals.every((id) => ABILITIES[id]!.talent)).toBe(true);
    expect(LESSONS.mage.some((l) => heals.includes(l.abil))).toBe(false);
  });
});

describe('resolveAbility', () => {
  const at = (classId: 'warrior' | 'mage' | 'ranger', talents: Talents = {}, level = 50) => plainBuild(classId, knownWith(taughtBy(classId, level), level, talents), talents);
  it('gives the same object for the same question, and nothing for somebody else\'s ability', () => {
    const b = at('mage');
    expect(resolveAbility('firebolt', b)).toBe(resolveAbility('firebolt', b));
    expect(resolveAbility('cleave', b)).toBeNull();
    expect(resolveAbility('toString', b)).toBeNull();
  });
  it('adds rank, talents and auras', () => {
    const plain = resolveAbility('firebolt', at('mage'))!, hot = resolveAbility('firebolt', at('mage', { hot_hands: 5, dry_tinder: 5 }))!;
    expect(plain.castMs).toBe(ABILITIES.firebolt!.castMs);
    expect(hot.castMs).toBe(ABILITIES.firebolt!.castMs - 150);
    expect(hot.crit).toBe(0.05);
    expect(plain.skill).toBeCloseTo(1.63, 2);
    const now = resolveAbility('firebolt', at('mage'), ['stoked'])!;
    expect(now.castMs).toBe(0);
    expect(now.agreed).toEqual(['stoked']);
    expect(now.skill).toBeCloseTo(1.63 * (1 + AURAS.stoked!.empowers!.might!), 2);
    expect(empowering('firebolt', ['rested', 'stoked', 'backdraft'])).toEqual(['stoked']);
  });
  it('never makes a cast shorter than half a second, a price or a cooldown negative', () => {
    for (const tree of ALL_TREES) {
      const b = at(tree.classId, Object.fromEntries(tree.talents.map((d) => [d.id, d.max])));
      for (const a of abilitiesForClass(tree.classId)) for (const using of [[], empowering(a.id, Object.keys(AURAS))]) {
        const r = resolveAbility(a.id, b, using)!;
        expect(r.cost).toBeGreaterThanOrEqual(0);
        expect(r.cooldownMs).toBeGreaterThanOrEqual(0);
        if (r.castMs > 0) expect(r.castMs).toBeGreaterThanOrEqual(500);
      }
    }
  });
  it('a plain build changes nothing but the strength', () => {
    for (const a of Object.values(ABILITIES)) {
      const r = resolveAbility(a.id, plainBuild(a.classId, {}))!;
      expect({ cast: r.castMs, cd: r.cooldownMs, cost: r.cost, range: r.range, area: r.area, effects: r.effects }).toEqual({ cast: a.castMs, cd: a.cooldownMs, cost: a.cost, range: a.range, area: a.area, effects: a.effects });
    }
  });
});

describe('lessons to level 50', () => {
  it.each(CLASS_IDS)('%s: something to learn at every level, everything ends at the same strength', (c) => {
    for (let level = 2; level <= 49; level++) expect(LESSONS[c].some((l) => l.level === level), `level ${level}`).toBe(true);
    const known = taughtBy(c, 50);
    for (const a of abilitiesForClass(c)) if (!a.talent) {
      expect(known[a.id], a.id).toBe(ranksOf(a));
      if (grows(a)) expect(skillOf(a, known[a.id]!), a.id).toBeCloseTo(1.63, 2);
    }
    // Ranks come in order.
    for (const a of new Set(LESSONS[c].map((l) => l.abil))) { const mine = LESSONS[c].filter((l) => l.abil === a); mine.forEach((l, i) => { if (i > 0) { expect(l.rank).toBe(mine[i - 1]!.rank + 1); expect(l.level).toBeGreaterThan(mine[i - 1]!.level); } }); }
  });
  it('there are 14 to 20 or a few more abilities to a class', () => {
    for (const c of CLASS_IDS) { const n = abilitiesForClass(c).length; expect(n).toBeGreaterThanOrEqual(18); expect(n).toBeLessThanOrEqual(24); }
  });
});
