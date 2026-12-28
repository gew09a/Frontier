import pg from 'pg';
import { AT_HOME, WORLD } from '@frontier/shared';
import { DatabaseUnavailable, describeUrl, reason } from './database.ts';

/**
 * Both worlds live in one database. The Aldermark has `public`, as ever; the second world has a schema of its own with the
 * same tables, so that every query, every migration and the rule that one server at a time plays a world hold there
 * without a word changed. Two tables are not its own: accounts and logins are those of the Aldermark. One account, two worlds.
 *
 * How: every connection of the second world looks into its own schema first and into `public` after it (`worldUrl`). The
 * migrations make it a whole set of tables, accounts and logins too, for a later migration may want to change
 * them. Afterwards those two are put aside in a schema nobody looks into, and whatever pointed at them points at the real ones.
 */
const ASIDE = `${WORLD.id}_aside`, SHARED = ['accounts', 'sessions'];
export const WORLD_SCHEMA: string | null = AT_HOME ? null : WORLD.id;

/** The address of the database, with the way this world looks into it. */
export function worldUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const u = WORLD_SCHEMA ? URL.parse(url) : null;
  if (!u) return url;
  u.searchParams.set('options', `-c search_path=${WORLD_SCHEMA},public`);
  return u.href;
}

/** Before anything else, once per start: without its schema everything would be looked for, and found, in the Aldermark's. */
export async function makeSchema(url: string): Promise<void> {
  if (!WORLD_SCHEMA) return;
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000, application_name: 'frontier-schema' });
  client.on('error', () => {});
  try { await client.connect(); } catch (err) { throw new DatabaseUnavailable(`cannot reach the database at ${describeUrl(url)}: ${reason(err)}`, { cause: err }); }
  try { await client.query(`create schema if not exists ${WORLD_SCHEMA}; create schema if not exists ${ASIDE}`); } finally { await client.end().catch(() => {}); }
}

/** On a connection that is about to look at the migrations or run them: its own schema and no other, or it would find those of the Aldermark. */
export const ownPath = async (client: pg.Client): Promise<void> => { if (WORLD_SCHEMA) await client.query(`set search_path to ${WORLD_SCHEMA}`); };

/** Around the migrations of the second world. The Aldermark's run as they always did. */
export async function inOwnSchema<T>(client: pg.Client, work: () => Promise<T>): Promise<T> {
  if (!WORLD_SCHEMA) return work();
  const there = async (schema: string): Promise<string[]> => (await client.query<{ name: string }>('select tablename as name from pg_tables where schemaname = $1 and tablename = any($2)', [schema, SHARED])).rows.map((r) => r.name);
  for (const t of await there(ASIDE)) await client.query(`alter table ${ASIDE}.${t} set schema ${WORLD_SCHEMA}`);
  try { return await work(); } finally {
    for (const t of await there(WORLD_SCHEMA)) await client.query(`alter table ${WORLD_SCHEMA}.${t} set schema ${ASIDE}`);
    // Whatever points at the two that were put aside is to point at the real ones.
    const loose = await client.query<{ tab: string; name: string; def: string }>(
      `select c.conrelid::regclass::text as tab, c.conname as name, pg_get_constraintdef(c.oid) as def
       from pg_constraint c join pg_class f on f.oid = c.confrelid join pg_class t on t.oid = c.conrelid
       where c.contype = 'f' and f.relnamespace = $1::regnamespace and t.relnamespace = $2::regnamespace`, [ASIDE, WORLD_SCHEMA]);
    for (const { tab, name, def } of loose.rows) await client.query(`alter table ${tab} drop constraint "${name}", add constraint "${name}" ${def.replace(`${ASIDE}.`, 'public.')}`);
  }
}
