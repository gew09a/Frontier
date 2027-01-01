#!/usr/bin/env node
/**
 * A copy of the first world's tables inside the same database, made once, before something large goes online. For a host that keeps no backups of its own. It guards against a mistake of ours,
 * not against a lost disk.
 *
 *   node scripts/keep-copy.mjs keep <name>     every table of `public` as it is at one moment, into the schema kept_<name>; a copy of that name that is there already is never touched
 *   node scripts/keep-copy.mjs look            which copies there are, and how many rows
 *   node scripts/keep-copy.mjs back <name> --yes   the tables of `public` as they were then: all of them or none. Stop the game first; what has been played since is lost
 *   node scripts/keep-copy.mjs drop <name> --yes
 *
 * Anything that goes wrong ends with 1 and changes nothing, so that a deploy that runs it first stops there.
 */
import pg from 'pg';

/** A copy may not fill the disk: no more than this for everything there is. */
const MOST_MB = Number(process.env.KEEP_COPY_MOST_MB || 150);
const [, , what, name, yes] = process.argv, q = (s) => `"${String(s).replaceAll('"', '""')}"`, fail = (m) => { console.error(`[keep-copy] ${m}`); process.exit(1); };
if (!process.env.DATABASE_URL) fail('DATABASE_URL is not set.');
if (!['keep', 'look', 'back', 'drop'].includes(what)) fail('say keep, look, back or drop.');
if (what !== 'look' && !/^[a-z0-9_]{1,40}$/.test(name ?? '')) fail('the name of a copy is small letters, digits and _.');
if ((what === 'back' || what === 'drop') && yes !== '--yes') fail(`this overwrites or deletes. Say it with --yes: node scripts/keep-copy.mjs ${what} ${name} --yes`);

const db = new pg.Client({ connectionString: process.env.DATABASE_URL, application_name: 'keep-copy' }), schema = `kept_${name}`;
const tablesOf = async (s) => (await db.query(`select c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = $1 and c.relkind in ('r', 'p') and not c.relispartition order by 1`, [s])).rows.map((r) => r.name);
const columnsOf = async (s, t) => (await db.query(`select a.attname as name from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = $1 and c.relname = $2 and a.attnum > 0 and not a.attisdropped and a.attgenerated = '' order by a.attnum`, [s, t])).rows.map((r) => r.name);
const rowsIn = async (s, t) => Number((await db.query(`select count(*) as n from ${q(s)}.${q(t)}`)).rows[0].n);

async function keep() {
  const mb = Number((await db.query('select pg_database_size(current_database()) as n')).rows[0].n) / 1024 / 1024;
  if ((await db.query('select 1 from pg_namespace where nspname = $1', [schema])).rowCount) { console.log(`[keep-copy] ${schema} is there already and stays as it is.`); return; }
  if (mb > MOST_MB) throw new Error(`the database has ${mb.toFixed(0)} MB, a copy is only made up to ${MOST_MB}`);
  await db.query('begin isolation level repeatable read'); const list = await tablesOf('public'); if (!list.length) throw new Error('there is no table in public');
  await db.query(`create schema ${q(schema)}`); let all = 0;
  for (const t of list) { await db.query(`create table ${q(schema)}.${q(t)} as table public.${q(t)}`); const a = await rowsIn('public', t), b = await rowsIn(schema, t); if (a !== b) throw new Error(`${t}: ${a} rows, ${b} in the copy`); all += a; }
  await db.query('commit'); console.log(`[keep-copy] ${schema}: ${list.length} tables, ${all} rows. The database had ${mb.toFixed(1)} MB before.`);
}
async function look() {
  const all = (await db.query(`select nspname as s from pg_namespace where nspname like 'kept\\_%' order by 1`)).rows; if (!all.length) console.log('[keep-copy] there is no copy.');
  for (const { s } of all) { const list = await tablesOf(s), rows = []; for (const t of list) { const n = await rowsIn(s, t); if (n) rows.push(`${t} ${n}`); } console.log(`[keep-copy] ${s}: ${list.length} tables. ${rows.join(', ')}`); }
}
async function back() {
  const list = await tablesOf(schema); if (!list.length) throw new Error(`there is no copy ${schema}`);
  await db.query('begin'); const now = new Set(await tablesOf('public')), gone = list.filter((t) => !now.has(t)); if (gone.length) throw new Error(`public has no table ${gone.join(', ')} any more`);
  // What ties one table to another is taken off, one table after the other is emptied and filled, and then it is put on again, which looks at every row.
  const ties = (await db.query(`select conrelid::regclass::text as at, conname as name, pg_get_constraintdef(oid) as def from pg_constraint where contype = 'f' and conparentid = 0 and confrelid in (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public')`)).rows;
  for (const t of ties) await db.query(`alter table ${t.at} drop constraint ${q(t.name)}`); for (const t of list) await db.query(`alter table public.${q(t)} disable trigger user`); await db.query(`lock table ${list.map((t) => `public.${q(t)}`).join(', ')} in access exclusive mode`);
  for (const t of list) {
    const had = await columnsOf(schema, t), has = new Set(await columnsOf('public', t)), cols = had.filter((c) => has.has(c)).map(q).join(', ');
    await db.query(`delete from public.${q(t)}`); await db.query(`insert into public.${q(t)} (${cols}) overriding system value select ${cols} from ${q(schema)}.${q(t)}`);
    const a = await rowsIn(schema, t), b = await rowsIn('public', t); if (a !== b) throw new Error(`${t}: ${a} rows in the copy, ${b} came back`);
  }
  for (const t of list) await db.query(`alter table public.${q(t)} enable trigger user`); for (const t of ties) await db.query(`alter table ${t.at} add constraint ${q(t.name)} ${t.def}`);
  await db.query('commit'); console.log(`[keep-copy] ${list.length} tables are as they were in ${schema}.`);
}
try {
  await db.connect();
  if (what === 'keep') await keep(); else if (what === 'look') await look(); else if (what === 'back') await back(); else { await db.query(`drop schema ${q(schema)} cascade`); console.log(`[keep-copy] ${schema} is gone.`); }
} catch (e) { await db.query('rollback').catch(() => undefined); fail(e instanceof Error ? e.message : String(e)); } finally { await db.end().catch(() => undefined); }
