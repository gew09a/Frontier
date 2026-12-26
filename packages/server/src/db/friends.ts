import { FRIENDS_MAX, type ClassId } from '@frontier/shared';
import { nameKey } from '@frontier/shared/validation';
import type { Database, Sql } from './database.ts';

/** Somebody as another account knows him. */
export interface Face { /** Which character that is. */ character: string; name: string; classId: ClassId; level: number; /** When he last went, in ms since 1970; null: nobody knows. */ seen: number | null }
type Faces = Map<string, Face>;
/** Everything one account has to do with others, by their account ids. */
export interface Relations { friends: Faces; asks: Faces; asked: Faces; blocked: Faces; listed: boolean }
export interface Named { account: string; character: string; name: string }

export interface FriendRows {
  load(account: string): Promise<Relations>;
  /** Whose character this is. */
  find(name: string): Promise<Named | null>;
  /** `friends`: he had asked as well, so both have what they want. */
  ask(from: { account: string; character: string }, to: { account: string; character: string }): Promise<'asked' | 'again' | 'friends' | 'already' | 'blocked' | 'full' | 'many'>;
  /** `theirs`: it is the other one's list that is full. */
  accept(account: string, other: string): Promise<'friends' | 'gone' | 'full' | 'theirs'>;
  /** Takes back what `from` has asked of `to`. Whoever is asked calls it the other way round. */
  forget(from: string, to: string): Promise<void>;
  part(account: string, other: string): Promise<void>;
  /** Also ends a friendship, and takes back what I have asked of him. */
  block(account: string, other: string, character: string): Promise<'blocked' | 'many'>;
  unblock(account: string, other: string): Promise<void>;
  setListed(account: string, listed: boolean): Promise<void>;
  gone(account: string): Promise<void>;
}

/** More than anybody means, and a limit all the same. */
const OPEN_ASKS = 50, BLOCKS_MAX = 200;

interface Row { kind: 'friends' | 'asks' | 'asked' | 'blocked'; account: string; id: string; name: string; class_id: ClassId; level: number; seen: number | null }

export function createFriendRows(db: Database): FriendRows {
  /** Both accounts are the queue, always in the same order: two who ask each other in the same moment come one after the other. */
  const between = <T>(a: string, b: string, work: (sql: Sql) => Promise<T>): Promise<T> => db.tx(async (sql) => {
    await sql('select 1 from accounts where id = any($1::uuid[]) order by id for no key update', [[a, b]]);
    return work(sql);
  });
  const count = async (sql: Sql, text: string, params: readonly unknown[]): Promise<number> => (await sql<{ n: number }>(`select count(*)::int as n from ${text}`, params)).rows[0]!.n;
  const isFull = async (sql: Sql, account: string): Promise<boolean> => await count(sql, 'friendships where a = $1 or b = $1', [account]) >= FRIENDS_MAX;
  const join = async (sql: Sql, a: string, b: string): Promise<void> => {
    await sql('delete from friend_requests where (from_account = $1 and to_account = $2) or (from_account = $2 and to_account = $1)', [a, b]);
    await sql('insert into friendships (a, b) values (least($1::uuid, $2::uuid), greatest($1::uuid, $2::uuid)) on conflict do nothing', [a, b]);
  };

  return {
    async load(account) {
      const [rows, own] = await Promise.all([
        db.query<Row>(
          `select 'friends' as kind, f.other as account, c.id, c.name, c.class_id, c.level, extract(epoch from greatest(c.last_played_at, s.seen_at)) * 1000 as seen
             from (select case when a = $1 then b else a end as other from friendships where a = $1 or b = $1) f
             join lateral (select id, name, class_id, level, last_played_at from characters where account_id = f.other and deleted_at is null order by last_played_at desc nulls last, created_at desc limit 1) c on true
             left join friend_accounts s on s.account_id = f.other
           union all
           select 'asks', r.from_account, c.id, c.name, c.class_id, c.level, null from friend_requests r join characters c on c.id = r.from_character
             where r.to_account = $1 and not exists (select 1 from friend_blocks b where b.account_id = $1 and b.blocked_id = r.from_account)
           union all
           select 'asked', r.to_account, c.id, c.name, c.class_id, c.level, null from friend_requests r join characters c on c.id = r.to_character where r.from_account = $1
           union all
           select 'blocked', b.blocked_id, c.id, c.name, c.class_id, c.level, null from friend_blocks b join characters c on c.id = b.character_id where b.account_id = $1
           order by 4`, [account]),
        db.query<{ listed: boolean }>('select listed from friend_accounts where account_id = $1', [account]),
      ]);
      const r: Relations = { friends: new Map(), asks: new Map(), asked: new Map(), blocked: new Map(), listed: own.rows[0]?.listed ?? true };
      for (const x of rows.rows) r[x.kind].set(x.account, { character: x.id, name: x.name, classId: x.class_id, level: x.level, seen: x.seen === null ? null : Number(x.seen) });
      return r;
    },

    async find(name) {
      const r = await db.query<{ id: string; account_id: string; name: string }>('select id, account_id, name from characters where name_key = $1 and deleted_at is null', [nameKey(name)]);
      const c = r.rows[0];
      return c ? { account: c.account_id, character: c.id, name: c.name } : null;
    },

    ask: (from, to) => between(from.account, to.account, async (sql) => {
      const me = from.account, other = to.account;
      if (await count(sql, 'friend_blocks where account_id = $1 and blocked_id = $2', [me, other])) return 'blocked';
      if (await count(sql, 'friendships where a = least($1::uuid, $2::uuid) and b = greatest($1::uuid, $2::uuid)', [me, other])) return 'already';
      if (await isFull(sql, me)) return 'full';
      if (await count(sql, 'friend_requests where from_account = $2 and to_account = $1', [me, other]) && !(await isFull(sql, other))) { await join(sql, me, other); return 'friends'; }
      const open = await sql<{ to_character: string }>('select to_character from friend_requests where from_account = $1 and to_account = $2', [me, other]);
      // By another of his names: whoever asks is not told that the two are one.
      if (open.rows[0]) return open.rows[0].to_character === to.character ? 'again' : 'asked';
      if (await count(sql, 'friend_requests where from_account = $1', [me]) >= OPEN_ASKS) return 'many';
      await sql('insert into friend_requests (from_account, to_account, from_character, to_character) values ($1, $2, $3, $4)', [me, other, from.character, to.character]);
      return 'asked';
    }),

    accept: (account, other) => between(account, other, async (sql) => {
      if (!(await count(sql, 'friend_requests where from_account = $1 and to_account = $2', [other, account]))) return 'gone';
      if (await isFull(sql, account)) return 'full';
      if (await isFull(sql, other)) return 'theirs';
      await join(sql, account, other);
      return 'friends';
    }),

    async forget(from, to) { await db.query('delete from friend_requests where from_account = $1 and to_account = $2', [from, to]); },
    async part(account, other) { await db.query('delete from friendships where a = least($1::uuid, $2::uuid) and b = greatest($1::uuid, $2::uuid)', [account, other]); },

    block: (account, other, character) => between(account, other, async (sql) => {
      if (await count(sql, 'friend_blocks where account_id = $1', [account]) >= BLOCKS_MAX) return 'many';
      await sql('insert into friend_blocks (account_id, blocked_id, character_id) values ($1, $2, $3) on conflict do nothing', [account, other, character]);
      await sql('delete from friendships where a = least($1::uuid, $2::uuid) and b = greatest($1::uuid, $2::uuid)', [account, other]);
      await sql('delete from friend_requests where from_account = $1 and to_account = $2', [account, other]);
      return 'blocked';
    }),
    async unblock(account, other) { await db.query('delete from friend_blocks where account_id = $1 and blocked_id = $2', [account, other]); },

    async setListed(account, listed) { await db.query('insert into friend_accounts (account_id, listed) values ($1, $2) on conflict (account_id) do update set listed = excluded.listed', [account, listed]); },
    async gone(account) { await db.query('insert into friend_accounts (account_id, seen_at) values ($1, now()) on conflict (account_id) do update set seen_at = excluded.seen_at', [account]); },
  };
}
