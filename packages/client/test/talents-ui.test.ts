import { describe, expect, it } from 'vitest';
import {
  ABILITIES, AURAS, BAR_ROW, BAR_SLOTS, CLASSES, FIELDS, LESSONS, NO_TALENTS, PLAYER_AURAS, TALENTS, TREES, abilitiesForClass, defaultBar, fillTree, knownWith, moved, plainBuild, startingKnown, talentPoints, untaughtKnown,
  type ClassId, type Known,
} from '@frontier/shared';
import { AURA_SOUNDS, FIELD_SOUNDS, soundsFor } from '../src/audio/table.ts';
import { AURA_MOMENTS, ORBITERS, SKILL_DRIPS, WALLS } from '../src/render/vfx/data/skills/auras.ts';
import { FIELD_FX } from '../src/render/vfx/data/skills/fields.ts';
import { fxFor } from '../src/render/vfx/data/index.ts';
import { iconIds, type IconFamily } from '../src/ui/icons/index.ts';
import { auraWords, describe as tell, facts, overTime } from '../src/ui/logic/abilityText.ts';
import { keyOfEntry, selfKeyOfEntry, secondRowUsed } from '../src/ui/logic/barKeys.ts';
import { bookPages, taughtByTalent } from '../src/ui/logic/book.ts';
import { liesThere } from '../src/ui/logic/entry.ts';
import { neighbour, nodeView, pointsLeft, refusalText, spend, unspend } from '../src/ui/logic/talentView.ts';
import { KIT_AURAS } from '@frontier/shared/frontline';

const ALL = Object.keys(CLASSES) as ClassId[];
const everyTalent = Object.values(TALENTS);

describe('every new thing can be seen and heard', () => {
  it('has a picture for every ability, every talent, every tree and every aura of a player', () => {
    const has = (f: IconFamily, ids: string[]): string[] => { const there = new Set(iconIds(f)); return ids.filter((id) => !there.has(id)); };
    expect(has('ab', Object.keys(ABILITIES)), 'abilities').toEqual([]);
    expect(has('tl', everyTalent.map((t) => t.id)), 'talents').toEqual([]);
    expect(has('cr', ALL.flatMap((c) => TREES[c].map((t) => t.id))), 'trees').toEqual([]);
    expect(has('au', PLAYER_AURAS.map((a) => a.id)), 'auras').toEqual([]);
  });

  it('gives every ability its own effect and its own sound', () => {
    for (const a of Object.values(ABILITIES)) {
      const fx = fxFor(a.id)!, s = soundsFor(a.id, a);
      expect(Object.keys(fx).length, a.id).toBeGreaterThan(0);
      if (a.castMs > 0) expect(fx.cast, `${a.id} builds up`).toBeDefined();
      if (a.projectileSpeed > 0) expect(fx.bolt, `${a.id} flies`).toBeDefined();
      if (a.id !== 'defensive_stance') expect(Object.keys(s).length, `${a.id} is heard`).toBeGreaterThan(0);
    }
    const looks = Object.values(ABILITIES).map((a) => JSON.stringify(fxFor(a.id)));
    expect(new Set(looks).size, 'no two look the same').toBe(looks.length);
  });

  it('shows and sounds every field, and names no aura or field that does not exist', () => {
    for (const id of Object.keys(FIELDS)) { expect(FIELD_FX[id], id).toBeDefined(); expect(FIELD_SOUNDS[id], id).toBeDefined(); }
    for (const id of [AURA_MOMENTS, ORBITERS, SKILL_DRIPS, WALLS, AURA_SOUNDS].flatMap((m) => Object.keys(m))) expect(AURAS[id] ?? KIT_AURAS.find((a) => a.id === id), id).toBeDefined();
    for (const id of [FIELD_FX, FIELD_SOUNDS].flatMap((m) => Object.keys(m))) expect(FIELDS[id], id).toBeDefined();
    // Whatever swallows blows for its bearer is seen standing round them.
    for (const a of Object.values(AURAS)) if (a.absorb) expect(WALLS[a.id], a.id).toBeDefined();
  });
});

describe('texts', () => {
  const NONSENSE = /[{}]|NaN|undefined|Infinity|—/;
  it('leave nothing unfilled, with no talents and with any finished tree', () => {
    for (const c of ALL) for (const t of [null, ...TREES[c]]) {
      const talents = t ? fillTree(t, 46) : NO_TALENTS, build = plainBuild(c, knownWith(untaughtKnown(c, 50), 50, talents), talents), view = { power: 240, done: 1.1, maxHp: 2400, build };
      for (const a of abilitiesForClass(c)) {
        const text = tell(a, view);
        expect(text, a.id).not.toMatch(NONSENSE);
        expect(text, a.id).not.toMatch(/(^| )0( |%|\.)/);
        expect(facts(a).join(), a.id).not.toMatch(NONSENSE);
        expect(overTime(a, view) ?? '', a.id).not.toMatch(NONSENSE);
      }
    }
    for (const t of everyTalent) for (let r = 1; r <= t.max; r++) expect(t.text(r), `${t.id} ${r}`).not.toMatch(NONSENSE);
    for (const a of Object.values(AURAS)) expect(auraWords(a, a.maxStacks), a.id).not.toMatch(NONSENSE);
  });

  it('tell the numbers of whoever reads them: a talent for harder shots is in the shot', () => {
    const at = (rank: number): string => { const talents = rank ? { dry_string: rank } : NO_TALENTS; return tell(ABILITIES.aimed_shot!, { power: 100, done: 1, build: plainBuild('ranger', untaughtKnown('ranger', 10), talents) }); };
    const low = (s: string): number => Number(/(\d+)–/.exec(s)![1]);
    expect(low(at(5))).toBeGreaterThan(low(at(0)));
  });
});

describe('the talent window', () => {
  it('moves from node to node with the arrow keys and reaches every one of them', () => {
    for (const c of ALL) {
      const trees = TREES[c], first = trees[0]!.talents[0]!.id, seen = new Set([first]), todo = [first];
      while (todo.length) { const from = todo.pop()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const to = neighbour(trees, from, dx, dy); if (to && !seen.has(to)) { seen.add(to); todo.push(to); } } }
      expect(seen.size, c).toBe(trees.reduce((n, t) => n + t.talents.length, 0));
    }
  });

  it('lays points out, takes them back, and never touches what is learned', () => {
    const top = TREES.warrior[0]!.talents.find((t) => t.row === 0)!, deep = TREES.warrior[0]!.talents.find((t) => t.row === 1 && !t.needs)!;
    let draft = NO_TALENTS;
    expect(unspend('warrior', 20, draft, NO_TALENTS, top.id), 'nothing to take back yet').toBeNull();
    for (let i = 0; i < 5; i++) draft = spend('warrior', 20, draft, TREES.warrior[0]!.talents.filter((t) => t.row === 0)[i % 2]!.id)!;
    expect(unspend('warrior', 20, draft, NO_TALENTS, top.id)![top.id]).toBe(draft[top.id]! - 1);
    expect(pointsLeft(20, draft)).toBe(talentPoints(20) - 5);
    const further = spend('warrior', 20, draft, deep.id)!;
    expect(further[deep.id]).toBe(1);
    // The row below stands on it.
    expect(unspend('warrior', 20, further, NO_TALENTS, top.id)).toBeNull();
    expect(unspend('warrior', 20, further, further, deep.id)).toBeNull();
    expect(unspend('warrior', 20, further, draft, deep.id)).toEqual(draft);
    const node = TALENTS[deep.id]!;
    expect(nodeView('warrior', 20, NO_TALENTS, NO_TALENTS, node)).toMatchObject({ look: 'locked', why: 'row', fresh: 0 });
    expect(refusalText(node, 'row', NO_TALENTS)).toMatch(/5/);
    expect(nodeView('warrior', 20, further, draft, node)).toMatchObject({ rank: 1, fresh: 1 });
  });
});

describe('the spellbook', () => {
  it('lists every ability of the class exactly once, those of a tree under their tree', () => {
    for (const c of ALL) {
      const pages = bookPages(c, startingKnown(c), 1), ids = pages.flatMap((p) => p.lines.map((l) => l.def.id));
      expect(ids.toSorted(), c).toEqual(abilitiesForClass(c).map((a) => a.id).toSorted());
      for (const p of pages.filter((x) => x.tree)) for (const l of p.lines) expect(taughtByTalent(l.def.id)?.tree.id).toBe(p.tree!.id);
    }
  });
  it('says why something is missing, and that a trainer has it when he does', () => {
    const lines = (known: Known, level: number) => new Map(bookPages('mage', known, level).flatMap((p) => p.lines).map((l) => [l.def.id, l]));
    const lesson = LESSONS.mage.find((l) => l.abil === 'arcane_blast' && l.rank === 1)!;
    expect(lines(startingKnown('mage'), 1).get('arcane_blast')).toMatchObject({ rank: 0, ready: false, missing: `Level ${lesson.level}` });
    expect(lines(startingKnown('mage'), lesson.level).get('arcane_blast')).toMatchObject({ rank: 0, ready: true });
    expect(lines(startingKnown('mage'), 1).get('firebolt')).toMatchObject({ rank: 1, missing: '' });
  });
});

describe('the action bar', () => {
  it('knows the key of whatever lies on it, and shows the second row only when it is used', () => {
    const bar = defaultBar(startingKnown('mage')), key = (a: string): string => a;
    expect(bar).toHaveLength(BAR_SLOTS);
    expect(keyOfEntry(bar, 'firebolt', key)).toBe('slot1');
    expect(keyOfEntry(bar, 'meteor', key)).toBe('');
    expect([selfKeyOfEntry(bar, 'firebolt', key), selfKeyOfEntry(bar, 'meteor', key)]).toEqual(['self1', '']);
    expect(secondRowUsed(bar)).toBe(false);
    const far = moved(bar, 'firebolt', 0, BAR_ROW + 2);
    expect(keyOfEntry(far, 'firebolt', key)).toBe('slot15');
    expect(secondRowUsed(far)).toBe(true);
    expect(moved(far, 'firebolt', BAR_ROW + 2, null)).not.toContain('firebolt');
  });
  it('puts the best draught I carry and may drink on the place for draughts', () => {
    expect(liesThere('quick:potion', { potion: 2 }, 1)).toMatchObject({ k: 'good', quick: 'potion', def: { id: 'potion' } });
    expect(liesThere('quick:potion', {}, 1)).toMatchObject({ k: 'good', quick: 'potion', def: null });
    expect(liesThere('firebolt', {}, 1)).toEqual({ k: 'ability', id: 'firebolt' });
    expect(liesThere(null, {}, 1)).toEqual({ k: 'none' });
  });
});
