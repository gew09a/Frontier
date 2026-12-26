import pg from 'pg';
import type { WorldSnapshot } from '../world/types.ts';
import { DatabaseUnavailable, describeUrl, reason, sqlState, type Database, type Sql } from './database.ts';
import { MigrationError, pendingSteps } from './migrate.ts';
import { createWorldRows } from './world.ts';

/** Short, because somebody may be playing on this database: his saves wait behind ours for no longer than this. Shorter than a second, too, after which the database looks for deadlocks and ends one side. */
const LOCK_MS = 500, STATEMENT_MS = 2000, CONNECT_MS = 5000;
/** Did not get a lock in time, was too slow, or got in the way of somebody: says nothing about what was tried. */
const UNLUCKY = new Set(['55P03', '57014', '40P01', '40001']);

/**
 * Before the old server is asked to stop: could this one do it at all? Everything that stands between it and the world is done once, in a
 * transaction that is taken back: the migrations that are missing, and reading the world. If that does not work, this server
 * never says that it is well, and the old one just goes on. Resolves to the world as it is now, or null if somebody was in the way; then
 * it has to be found out in earnest.
 */
export async function rehearse(url: string, log: (line: string) => void, dir?: string): Promise<WorldSnapshot | null> {
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: CONNECT_MS, application_name: 'frontier-rehearsal', lock_timeout: LOCK_MS, statement_timeout: STATEMENT_MS, query_timeout: STATEMENT_MS + 1000 });
  client.on('error', () => {});
  try { await client.connect(); } catch (err) { throw new DatabaseUnavailable(`cannot reach the database at ${describeUrl(url)}: ${reason(err)}`, { cause: err }); }
  let step = 'looking at the database';
  try {
    const steps = await pendingSteps(client, dir);
    await client.query('begin');
    for (const m of steps) { step = m.file; await client.query(m.sql); }
    step = 'reading the world';
    const sql: Sql = async <R>(text: string, params?: readonly unknown[]) => { const r = await client.query(text, params as unknown[] | undefined); return { rows: r.rows as R[], count: r.rowCount ?? 0 }; };
    const db = { query: sql, tx: <T>(fn: (s: Sql) => Promise<T>) => fn(sql) } as Database;
    // What is wrong with single rows is said when they are read in earnest.
    return await createWorldRows(db, () => {}).open();
  } catch (err) {
    const state = sqlState(err);
    if (state === null) throw err;
    if (!UNLUCKY.has(state)) throw new MigrationError(`This version cannot take the world over: ${step} failed (${reason(err)}, ${state}). Nothing was changed.`, { cause: err });
    log(`could not try out taking over the world (${step}: ${reason(err)}); going on without`);
    return null;
  } finally {
    await client.query('rollback').catch(() => {});
    await client.end().catch(() => {});
  }
}
