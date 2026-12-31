import { describe, expect, it } from 'vitest';
import { SHORE } from '../src/frontline/lands/shore.ts';
import { FRONT_ON } from '../src/frontline/outposts/switch.ts';
import { FRONT_PLAN } from '../src/frontline/plan.ts';
import type { LandBook } from '../src/frontline/tales/book.ts';
import { before, castOf, chainOf } from '../src/frontline/tales/chain.ts';
import { SHORE_BOOK } from '../src/frontline/tales/shore/index.ts';
import { boardId, boardsOf, workOf } from '../src/frontline/tales/work.ts';
import { penOf } from '../src/frontline/tales/write.ts';
import { theatre } from '../src/frontline/theatre.ts';
import { nodeId, numberOf, type LandDef, type NodeId } from '../src/frontline/types.ts';

/** Behind the shore a second land, about which nobody has written a word: the same ground once more, four kilometres on, with its first place behind the last one of ours. */
const over = (id: NodeId): NodeId => nodeId('elsewhere', numberOf(id));
const SECOND: LandDef = {
  ...SHORE, id: 'elsewhere', name: 'Elsewhere', nodes: SHORE.nodes.filter((n) => n.ring > 0).map((n) => ({ ...n, id: over(n.id), x: n.x + 4000 })),
  ways: SHORE.ways.filter((w) => numberOf(w.a) > 0 && numberOf(w.b) > 0).map((w) => ({ ...w, a: over(w.a), b: over(w.b) })), wilds: [], wayside: [], gates: [],
};
const PLAN = theatre([{ ...SHORE, gates: [{ a: nodeId('shore', 8), b: nodeId('elsewhere', 1), points: [[735, -130], [2900, -190]] }] }, SECOND], FRONT_PLAN.start, FRONT_PLAN.portal);
const BARE: LandBook = { land: 'elsewhere', thread: 'Orders', country: {}, people: [], tales: () => [] };

describe('a land with an empty book', () => {
  const pen = penOf(BARE.land, () => 'f_strand'), shore = [...SHORE_BOOK.people, ...castOf(SHORE_BOOK, SHORE.nodes)], mine = [...castOf(BARE, SECOND.nodes), ...boardsOf(BARE, SECOND.nodes)], people = [...shore, ...mine], ids = new Set(people.map((p) => p.id));
  it('has somebody who lies before every place, somebody who runs it, and a board', () => {
    for (const n of SECOND.nodes) { const here = mine.filter((p) => p.node === n.id); expect(here.filter((p) => p.leads)).toHaveLength(1); expect(here.filter((p) => p.scout)).toHaveLength(1); expect(here.some((p) => p.id === boardId(BARE, n.id))).toBe(true); }
    expect(ids.size).toBe(people.length);
  });
  it('has the whole way from theirs to ours for each of them, with nothing left to fill in and nobody missing', () => {
    for (const n of SECOND.nodes) {
      const tales = [...chainOf(BARE, PLAN, n, people, pen), ...workOf(BARE, PLAN, n, pen)];
      expect(tales.filter((t) => !t.front!.board)).toHaveLength(7 - /* With the front there is no line of ditches to be taken. */ Number(FRONT_ON) + Number(n.ring !== 4) + Number(n.place !== 'post')); expect(tales.filter((t) => /:(camps|captain|line)_/.test(t.id)).every((t) => (t.group ?? 0) >= 5)).toBe(true); expect(tales.filter((t) => t.front!.board).length).toBeGreaterThan(5);
      for (const t of tales) { expect(t.id).toMatch(/^tale:elsewhere:/); expect(ids.has(t.giver) && ids.has(t.ender as string), t.id).toBe(true); expect([t.name, t.text, t.wait, t.done, ...t.goals.map((g) => g.label)].join(' '), t.id).not.toMatch(/[{}]|undefined/); }
    }
  });
  it('is entered from the land before: whoever runs its last place sends one on', () => {
    const first = SECOND.nodes[0]!, go = chainOf(BARE, PLAN, first, people, pen)[0]!;
    expect(before(PLAN, first).id).toBe('shore.8'); expect(go.giver).toBe(shore.find((p) => p.node === 'shore.8' && p.leads)!.id);
  });
});
