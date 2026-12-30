import { afterAll, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const g = globalThis as { frontierWorld?: string }, was = g.frontierWorld; g.frontierWorld = 'frontline'; return was; });
afterAll(() => { (globalThis as { frontierWorld?: string }).frontierWorld = before; });

import { CLASS_IDS, TALES } from '@frontier/shared';
import { PATTERN_LIST, billOf, lineName, materialOf, patternOf, scrapsOf, madeItem, stuffOf } from '@frontier/shared/crafts';
import { PACE, leftOf, lastsMs, stepFor, strengthFor } from '@frontier/shared/frontline';
import { firstWeapon, hourOf, income, upkeep, walked } from '../../../tests/bots/frontPace.ts';

/** The owner's hours (DESIGN-3, section 2), reckoned as tests/bots/frontPace.ts says. Red after a new land? Lay the materials again, look at the numbers there, and set gear/pace.ts by them. */
describe('how long it takes to be dressed', () => {
  it('a first weapon within the first evening, before anything else', () => {
    for (const w of ['axe', 'wand', 'staff', 'bow', 'crossbow']) { const { minutes } = firstWeapon(w); expect([w, minutes > 20 && minutes < 45, minutes]).toEqual([w, true, minutes]); }
  });
  it('a plain outfit in some evenings, and each step after it takes longer than the one before', () => {
    for (const c of CLASS_IDS) {
      const h = [118, 130, 150].map((p) => hourOf(c, p));
      expect([c, h[0]! > 4 && h[0]! < 8, h[1]! > 12 && h[1]! < 18, h[2]! > 33 && h[2]! < 48, h]).toEqual([c, true, true, true, h]);
      for (const s of [0, 1, 2] as const) { const u = upkeep(c, s); expect([c, s, u > 0.05 && u < 0.3, u]).toEqual([c, s, true, u]); }
    }
  }, 60_000);
  it('made, not found: what theirs have on them is a tenth of it at most, and nobody runs out of veins', () => {
    for (const s of [0, 1, 2] as const) { const i = income(s); expect(i.spoils / (i.gathered + i.hides + i.spoils)).toBeLessThan(0.12); expect(walked(s)).toBeGreaterThan(40); }
    expect(PACE.spoils.normal.gear).toBeLessThan(0.01);
  });
});

describe('what a thing takes', () => {
  const at = (id: string, have: Record<string, number>) => billOf(patternOf('smith:sword')!, materialOf(id)!, have);
  it('is more of it the better it is, and from the third step on a little of the rarest', () => {
    const need = (id: string): number => at(id, {}).reduce((n, l) => n + l.need, 0);
    expect(need('strand_iron')).toBeLessThan(need('bellows_iron')); expect(need('bellows_iron')).toBeLessThan(need('gate_iron'));
    expect(at('bellows_iron', {}).length).toBe(2); const l = at('gate_iron', {}); expect(l.length).toBe(3); expect(l[2]!.need).toBe(PACE.rare.large); expect(lineName(l[2]!, materialOf('gate_iron')!, 2)).toMatch(/material of the same quality/);
  });
  it('and nothing is counted twice: what holds it together is not the rare thing as well', () => {
    // Hide enough for the grip only of the rarest kind, and two pieces of it more: only then is there something left over.
    const grip = at('gate_iron', {})[1]!.need, iron = { gate_iron: 999 };
    expect(at('gate_iron', { ...iron, horned_hide: grip }).map((l) => l.have >= l.need)).toEqual([true, true, false]);
    const all = at('gate_iron', { ...iron, horned_hide: grip + 2 }); expect(all.map((l) => l.have >= l.need)).toEqual([true, true, true]); expect(stuffOf(all).horned_hide).toBe(grip + 2);
  });
  it('gives a third back when it is worn through, and lasts longer the better it is', () => {
    const sword = (id: string) => madeItem(patternOf('smith:sword')!, materialOf(id)!, 'quarry', 1, 'x');
    for (const id of ['strand_iron', 'bellows_iron', 'gate_iron']) { const i = sword(id), first = at(id, {})[0]!.need; expect(scrapsOf(i)[id]).toBe(Math.round(first / 3)); expect(leftOf({ ...i, worn: lastsMs(i) / 2 })).toBeCloseTo(0.5); }
    expect(lastsMs(sword('gate_iron'))).toBeGreaterThan(lastsMs(sword('strand_iron')));
  });
  it('the first weapon of every class takes oak and iron and nothing else, and what the smith asks for is enough for any of them', () => {
    const have = Object.fromEntries(TALES['tale:shore:first']!.goals.flatMap((g) => (g.t === 'gather' ? [[g.of[0]!, g.count] as const] : [])));
    for (const id of ['woodwright:axe', 'woodwright:staff', 'woodwright:wand', 'woodwright:bow', 'woodwright:crossbow']) { const p = PATTERN_LIST.find((x) => x.id === id)!; expect([id, billOf(p, materialOf('wreck_oak')!, have).every((l) => l.have >= l.need)]).toEqual([id, true]); }
  });
});

it('whoever has stuff on him has some that makes things as good as he is', () => {
  expect([85, 100, 115, 125].map((p) => stepFor(strengthFor(p)))).toEqual([0, 0, 0, 0]); expect([130, 140, 145].map((p) => stepFor(strengthFor(p)))).toEqual([1, 1, 1]); expect([150, 165].map((p) => stepFor(strengthFor(p)))).toEqual([2, 2]);
});
