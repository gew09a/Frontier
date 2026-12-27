import { ACCOUNTS_A_PAGE, type AccountFilter, type AccountQuestion, type AccountSort, type ClassId, type DevAccounts } from '@frontier/shared';
import { nameKey } from '@frontier/shared/validation';
import type { Database } from './database.ts';

/**
 * Every account there is, for the one who runs the game (dev/accounts.ts). One question for a page of them, asked aside: it holds up
 * nobody, and when it takes too long it is dropped. Columns are named one by one, so that nothing gets out because a table has grown.
 */
export interface RollCharacter { name: string; class_id: ClassId; level: number; zone: string; x: number | null; z: number | null; gone: boolean; entered: boolean }
/** `id` is for laying over it who is here, and goes no further than that. */
export interface RollAccount { id: string; name: string; created: number; last: number | null; played: number; many: number; characters: RollCharacter[] }
export interface RollPage { counts: DevAccounts['counts']; hits: number; since: number | null; rows: RollAccount[] }
export interface Roll {
  /** `here`: the accounts that are in the world. Only the server knows them, not the database. */
  ask(to: AccountQuestion, here: readonly string[]): Promise<RollPage>;
}

/** Long enough for tens of thousands on a busy machine. */
const PATIENCE_MS = 2500;
/** More characters than this are only counted. An account has a few that live, and as many deleted ones as somebody likes. */
const CHARACTERS = 12;
/** The migration that began to count time played. */
const COUNTED_BY = 22;

const SORT: Readonly<Record<AccountSort, string>> = { last: 'here desc, last desc nulls last', created: 'created_at desc', played: 'played desc', level: 'top desc' };
const FILTER: Readonly<Record<AccountFilter, string>> = {
  all: 'true', now: 'here', day: "(here or last > now() - interval '1 day')", week: "(here or last > now() - interval '7 days')", never: '(not here and last is null)',
};
const ms = (what: string): string => `(extract(epoch from ${what}) * 1000)::float8`;

export function createRoll(db: Database): Roll {
  return {
    ask: ({ q, sort, filter, page }, here) => db.aside(PATIENCE_MS, async (sql) => {
      // When somebody was last here: with every save of one of his characters, also of one deleted since, or when he went, whichever
      // is later. Not when he last logged in: a login lasts for a month, and whoever has one never types his password again.
      const { rows: [r] } = await sql<{ counts: RollPage['counts']; hits: number; since: number | null; rows: RollAccount[] }>(
        `with c as (
           select account_id, max(last_played_at) as last, sum(played_ms)::float8 as played, max(level) filter (where deleted_at is null) as top from characters group by account_id
         ), a as (
           select a.id, a.username, a.username_key, a.created_at, a.id = any($1::uuid[]) as here, greatest(c.last, f.seen_at) as last, coalesce(c.played, 0) as played, coalesce(c.top, 0) as top
           from accounts a left join c on c.account_id = a.id left join friend_accounts f on f.account_id = a.id
         ), hit as (
           select * from a where ${FILTER[filter]} and ($2 = '' or position($2 in username_key) > 0 or exists (select 1 from characters x where x.account_id = a.id and position($3 in x.name_key) > 0))
         ), shown as (
           select *, row_number() over (order by ${SORT[sort]}, created_at desc, id) as place from hit order by place limit $4 offset $5
         )
         select
           (select json_build_object('all', count(*), 'now', count(*) filter (where ${FILTER.now}), 'day', count(*) filter (where ${FILTER.day}), 'week', count(*) filter (where ${FILTER.week}),
             'never', count(*) filter (where ${FILTER.never}), 'made', count(*) filter (where created_at > now() - interval '7 days')) from a) as counts,
           (select count(*)::int from hit) as hits,
           (select ${ms('applied_at')} from schema_migrations where version = ${COUNTED_BY}) as since,
           (select coalesce(json_agg(json_build_object('id', s.id, 'name', s.username, 'created', ${ms('s.created_at')}, 'last', ${ms('s.last')}, 'played', s.played / 1000,
             'many', (select count(*) from characters x where x.account_id = s.id),
             'characters', (select coalesce(json_agg(k), '[]') from (
               select name, class_id, level, zone, x, z, deleted_at is not null as gone, last_played_at is not null as entered from characters x
               where x.account_id = s.id order by deleted_at is not null, last_played_at desc nulls last, created_at limit ${CHARACTERS}) k)
           ) order by s.place), '[]') from shown s) as rows`,
        [here, q.trim().toLowerCase(), nameKey(q), ACCOUNTS_A_PAGE, page * ACCOUNTS_A_PAGE]);
      return r!;
    }),
  };
}
