import { describe, expect, it } from 'vitest';
import { FRONT_PLAN } from '../src/frontline/plan.ts';
import type { LandBook } from '../src/frontline/tales/book.ts';
import { castOf, chainOf } from '../src/frontline/tales/chain.ts';
import { boardId, boardsOf, workOf } from '../src/frontline/tales/work.ts';
import { penOf } from '../src/frontline/tales/write.ts';

/** A land about which nobody has written a word yet. */
const BARE: LandBook = { land: 'elsewhere', thread: 'Orders', country: Object.fromEntries(FRONT_PLAN.nodes.map((n) => [n.id, 'f_strand'])), people: [], tales: () => [] };

describe('a land with an empty book', () => {
  const pen = penOf(BARE.land, () => 'f_strand'), people = [...castOf(BARE, FRONT_PLAN.nodes), ...boardsOf(BARE, FRONT_PLAN.nodes)], ids = new Set(people.map((p) => p.id));
  it('has somebody who lies before every place, somebody who runs it, and a board', () => {
    for (const n of FRONT_PLAN.nodes) { const here = people.filter((p) => p.node === n.id); expect(here.filter((p) => p.leads)).toHaveLength(1); expect(here.filter((p) => p.scout)).toHaveLength(n.ring ? 1 : 0); expect(here.some((p) => p.id === boardId(BARE, n.id))).toBe(true); }
    expect(ids.size).toBe(people.length);
  });
  it('has the whole way from theirs to ours for each of them, with nothing left to fill in and nobody missing', () => {
    for (const n of FRONT_PLAN.nodes) {
      const tales = [...chainOf(BARE, FRONT_PLAN, n, people, pen), ...workOf(BARE, FRONT_PLAN, n, pen)];
      expect(tales.filter((t) => !t.front!.board)).toHaveLength(n.ring ? 6 : 0); expect(tales.filter((t) => t.front!.board).length).toBeGreaterThan(5);
      for (const t of tales) { expect(t.id).toMatch(/^tale:elsewhere:/); expect(ids.has(t.giver) && ids.has(t.ender as string), t.id).toBe(true); expect([t.name, t.text, t.wait, t.done, ...t.goals.map((g) => g.label)].join(' '), t.id).not.toMatch(/[{}]|undefined/); }
    }
  });
});
