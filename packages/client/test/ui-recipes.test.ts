import { GOODS } from '@frontier/shared';
import { NO_CRAFTS, RECIPE_LIST, cutsFor, materialOf, patternOf } from '@frontier/shared/crafts';
import { describe, expect, it } from 'vitest';
import { patternsOf, planOf, recipesOf } from '../src/ui/logic/crafts.ts';
import { artOfGood } from '../src/ui/logic/goodArt.ts';
import { useRefusal } from '../src/ui/logic/goods.ts';
import { carried } from '../src/ui/logic/money.ts';

const r = RECIPE_LIST[0]!, p = patternOf(r.pattern)!;
describe('a found recipe in the windows', () => {
  it('is among the patterns only for whoever has it', () => {
    const without = patternsOf('smith', 'warrior'), withIt = patternsOf('smith', 'warrior', { [r.good]: 1 });
    expect(without.some((x) => x.recipe)).toBe(false); expect(withIt).toHaveLength(without.length + 1); expect(withIt).toContain(p);
  });
  it('says how many there are and who has the rest', () => {
    const none = recipesOf('smith', {}), one = recipesOf('smith', { [r.good]: 1 });
    expect([none.have, none.of, one.have]).toEqual([0, 12, 1]); expect(none.words).toContain(r.where); expect(one.words).not.toContain(r.where);
  });
  it('lies in the bag as paper, cannot be eaten, and is told apart from a trade one lacks', () => {
    const def = GOODS[r.good]!;
    expect(carried({ [r.good]: 1 })).toEqual([{ def, n: 1 }]); expect(artOfGood(def, (id) => !id.includes(':'))).toBe('paper');
    expect(useRefusal(def, { level: 9, combat: false, hurt: true, wait: 0 })).toMatch(/by heart/);
    const plan = planOf(p, materialOf('bloom')!, cutsFor(p)[0]!, { crafts: { ...NO_CRAFTS, now: ['smith'], trades: { smith: 0 } }, inv: null, name: 'Hild', near: true, room: 1 }, false);
    expect(plan.why).toBe('recipe'); expect(plan.words).toMatch(/not found/);
  });
});
