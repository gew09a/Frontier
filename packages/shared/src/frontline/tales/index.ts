import type { TaleDef } from '../../realm/tale.ts';
import type { NodeId } from '../types.ts';
import type { PersonDef } from '../../vale/people.ts';
import type { LandBook } from './book.ts';
import { settleIn } from './people.ts';
import { SHORE_BOOK } from './shore/index.ts';
import { penOf } from './write.ts';

/** People and quests of the second world, land by land. Everything about them is data; the old tables (realm/tables.ts) take it in where this world is played. */
export const LAND_BOOKS: readonly LandBook[] = [SHORE_BOOK];

const COUNTRIES: Readonly<Partial<Record<NodeId, string>>> = Object.assign({}, ...LAND_BOOKS.map((b) => b.country));
export const countryOfNode = (id: NodeId): string => COUNTRIES[id] ?? Object.values(COUNTRIES)[0]!;
export const FRONT_PEOPLE: readonly PersonDef[] = LAND_BOOKS.flatMap((b) => settleIn(b.people));
const told = LAND_BOOKS.map((b) => ({ b, tales: b.tales(penOf(b.land, countryOfNode)) }));
export const FRONT_TALES: readonly TaleDef[] = told.flatMap((o) => o.tales);
/** What stands over a page. */
export function frontPage(t: Pick<TaleDef, 'page'> & { id?: string }): string {
  const o = told.find((q) => q.tales.some((x) => x.id === t.id)) ?? told[0]!;
  return `${o.b.thread}, ${t.page} of ${o.tales.filter((x) => x.page !== undefined).length}`;
}
export * from './terms.ts';
export * from './view.ts';
export * from './people.ts';
export * from './places.ts';
export * from './told.ts';
export type { LandBook } from './book.ts';
