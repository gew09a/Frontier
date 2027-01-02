import type { TaleDef } from '../../realm/tale.ts';
import { landAt } from '../theatre.ts';
import { landOf, type NodeId } from '../types.ts';
import type { PersonDef } from '../../vale/people.ts';
import type { LandBook } from './book.ts';
import { FRONT_PLAN } from '../plan.ts';
import { castOf, chainOf } from './chain.ts';
import { counterNote, tradeOf } from '../trade.ts';
import { settleIn, type PersonRow } from './people.ts';
export { folkAt } from './people.ts';
import { SHORE_BOOK } from './shore/index.ts';
import { boardsOf, workOf } from './work.ts';
import { penOf } from './write.ts';

/** People and quests of the second world, land by land. Everything about them is data; the old tables (realm/tables.ts) take it in where this world is played. */
const WRITTEN: readonly LandBook[] = [SHORE_BOOK];
/** A land nobody has written about yet gets an empty book, and what every land gets (chain.ts, work.ts). */
export const LAND_BOOKS: readonly LandBook[] = FRONT_PLAN.lands.map((l) => WRITTEN.find((b) => b.land === l.id) ?? { land: l.id, thread: l.name, country: {}, people: [], tales: () => [] });

const ANY: Readonly<Partial<Record<NodeId, string>>> = Object.assign({}, ...LAND_BOOKS.map((b) => b.country));
export const countryOfNode = (id: NodeId): string => ANY[id] ?? landAt(FRONT_PLAN, id).countries[0]!.id;
const laid = LAND_BOOKS.map((b) => { const nodes = FRONT_PLAN.nodes.filter((n) => landOf(n.id) === b.land); return { b, nodes, people: [...b.people, ...castOf(b, nodes), ...boardsOf(b, nodes)] }; });
/** Of all lands: whoever sends one on may live in the one before. */
const everybody = laid.flatMap((o) => o.people);
const told = laid.map(({ b, nodes }) => { const pen = penOf(b.land, countryOfNode); return { b, tales: [...b.tales(pen), ...nodes.flatMap((d) => [...chainOf(b, FRONT_PLAN, d, everybody, pen), ...workOf(b, FRONT_PLAN, d, pen)])] }; });
/** Who trades and who keeps things for people stands in trade.ts, and nobody has to be written down twice for it. */
const trading = (p: PersonRow): PersonRow => { const t = tradeOf(p, FRONT_PLAN.nodes.find((n) => n.id === p.node)!.ring === 0), note = counterNote(t?.vendor); return t ? { ...p, ...t, ...(note ? { lines: p.lines.map((l) => `${l} ${note}`) } : {}) } : p; };
export const FRONT_PEOPLE: readonly PersonDef[] = settleIn(everybody.map(trading));
export const FRONT_TALES: readonly TaleDef[] = told.flatMap((o) => o.tales);
/** What stands over a page. */
export function frontPage(t: Pick<TaleDef, 'page'> & { id?: string }): string {
  const o = told.find((q) => q.tales.some((x) => x.id === t.id)) ?? told[0]!;
  return `${o.b.thread}, ${t.page} of ${o.tales.filter((x) => x.page !== undefined).length}`;
}
export * from './terms.ts';
export * from './view.ts';
export * from './mood.ts';
export * from './people.ts';
export * from './places.ts';
export * from './told.ts';
export * from './size.ts';
export { COUNTER } from './outlaws.ts';
export { COUNTERS } from './shore/nodes.ts';
export type { LandBook } from './book.ts';
