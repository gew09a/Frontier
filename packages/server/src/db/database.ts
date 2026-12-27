import { performance } from 'node:perf_hooks';
import pg from 'pg';
import { FENCE, type Ownership } from './ownership.ts';

/**
 * PostgreSQL access: a pool, short timeouts, and one opinion about whether the database is there.
 * Nothing in this file (or anywhere else) stands in for a missing database.
 *
 * With an owner (see ownership.ts), whatever writes only does so while this server owns the world.
 * That is decided here and nowhere else, so nobody can forget it.
 */
export interface Result<R> { rows: R[]; count: number }
export type Sql = <R = Record<string, unknown>>(text: string, params?: readonly unknown[]) => Promise<Result<R>>;

export interface Database {
  query: Sql;
  /** Runs `fn` in one transaction: all of it is stored, or none of it. */
  tx<T>(fn: (sql: Sql) => Promise<T>): Promise<T>;
  /** Several questions about one and the same moment. Nothing can be changed in there, so nobody has to own anything for it. */
  look<T>(fn: (sql: Sql) => Promise<T>): Promise<T>;
  /**
   * A question nobody in the game waits for, and which may be a heavy one: it gets `ms` and no more, on one connection. That it was too
   * slow says nothing about the database: everything else goes on as if it had never been asked.
   */
  aside<T>(ms: number, fn: (sql: Sql) => Promise<T>): Promise<T>;
  readonly up: boolean;
  /** How long it has been unreachable, 0 while it is up. */
  readonly downForMs: number;
  onChange(listener: (up: boolean) => void): void;
  close(): Promise<void>;
}

/** The database cannot be used right now. Trying again later is the right answer. */
export class DatabaseUnavailable extends Error {}

/** Everything the server waits for has a limit: a hung database must look like a dead one, soon. */
const CONNECT_MS = 3000, STATEMENT_MS = 5000, LOCK_MS = 3000;
const CHECK_EVERY_MS = 3000;
const TAKEN = 'another server runs this world now';
const RETRY_MIN_MS = 200, RETRY_MAX_MS = 2000;

/** Host and database only. Connection strings contain a password and never go into a log. */
export function describeUrl(url: string): string {
  const u = URL.parse(url);
  return u ? `${u.hostname}:${u.port || 5432}${u.pathname}` : 'the address in DATABASE_URL';
}

/** Node reports "localhost" failures as an AggregateError with an empty message. */
export function reason(err: unknown): string {
  if (err instanceof AggregateError && err.errors.length > 0) return reason(err.errors[0]);
  return err instanceof Error ? err.message || err.name : String(err);
}

/** SQLSTATE of an error the database itself reported; null for network trouble and timeouts. */
export function sqlState(err: unknown): string | null {
  const e = err as { code?: unknown; severity?: unknown } | null;
  return typeof e?.code === 'string' && typeof e.severity === 'string' ? e.code : null;
}

/** Our mistake: this statement will fail the same way every time (bad data, broken constraint, bad SQL). */
const FAULTS = new Set(['0A', '21', '22', '23', '42']);
/** Bad luck with other transactions. The database is fine. */
const BUSY = new Set(['40', '55']);

/** Everything that is not a plain question counts as writing. */
const READS = /^\s*select\b/i;

export function openDatabase(opts: { url: string; log(line: string): void; owner?: Ownership | null }): Database {
  const owner = opts.owner ?? null;
  const pool = new pg.Pool({
    connectionString: opts.url, max: 10, connectionTimeoutMillis: CONNECT_MS, idleTimeoutMillis: 30_000, keepAlive: true, application_name: owner ? 'frontier-server' : 'frontier',
    statement_timeout: STATEMENT_MS, lock_timeout: LOCK_MS, idle_in_transaction_session_timeout: STATEMENT_MS,
    // Client side: covers a connection that has gone silent without closing.
    query_timeout: STATEMENT_MS + 1000,
  });
  const listeners = new Set<(up: boolean) => void>();
  let downSince: number | null = null;
  let closed = false, wait = 0;
  let timer: NodeJS.Timeout | undefined;

  const later = (ms: number): void => { clearTimeout(timer); if (!closed) (timer = setTimeout(() => void check(), ms)).unref(); };
  const down = (err: unknown): void => {
    if (downSince !== null || closed) return;
    downSince = performance.now();
    wait = RETRY_MIN_MS;
    opts.log(`database unreachable (${reason(err)}), retrying`);
    // A single dropped connection ends here a moment later, when the check succeeds.
    later(0);
    for (const l of listeners) l(false);
  };
  const check = async (): Promise<void> => {
    try {
      await pool.query('select 1');
    } catch (err) {
      if (downSince === null) return down(err);
      later(wait);
      wait = Math.min(wait * 2, RETRY_MAX_MS);
      return;
    }
    if (downSince !== null && !closed) {
      opts.log(`database is back after ${((performance.now() - downSince) / 1000).toFixed(1)} s`);
      downSince = null;
      for (const l of listeners) l(true);
    }
    later(CHECK_EVERY_MS);
  };

  /** Sorts errors into ours (thrown on as they are) and the database being unavailable. */
  const translate = (err: unknown): unknown => {
    const state = sqlState(err);
    if (state !== null && FAULTS.has(state.slice(0, 2))) return err;
    if (state === null || !BUSY.has(state.slice(0, 2))) down(err);
    return new DatabaseUnavailable(reason(err), { cause: err });
  };

  // An idle connection was cut. Without a listener this would end the process.
  pool.on('error', down);
  later(CHECK_EVERY_MS);

  /** The same, without drawing any conclusion from it. */
  const calmly = (err: unknown): unknown => (FAULTS.has(sqlState(err)?.slice(0, 2) ?? '') ? err : new DatabaseUnavailable(reason(err), { cause: err }));

  const bind = (target: pg.Pool | pg.PoolClient, sorted = translate): Sql => async <R>(text: string, params?: readonly unknown[]) => {
    try {
      const r = await target.query(text, params as unknown[] | undefined);
      return { rows: r.rows as R[], count: r.rowCount ?? 0 };
    } catch (err) { throw sorted(err); }
  };

  const plain = bind(pool);
  /** `begin` opens the transaction: with the fence, or in a way in which nothing can be written. */
  const within = async <T>(begin: (sql: Sql) => Promise<void>, fn: (sql: Sql) => Promise<T>, sorted = translate): Promise<T> => {
    let client: pg.PoolClient;
    try { client = await pool.connect(); } catch (err) { throw sorted(err); }
    // The pool stops listening while a client is checked out; the failing statement reports it anyway.
    const ignore = (): void => {};
    client.on('error', ignore);
    const sql = bind(client, sorted);
    let broken = false;
    try {
      await begin(sql);
      const result = await fn(sql);
      await sql('commit');
      return result;
    } catch (err) {
      broken = true;
      if (!(err instanceof DatabaseUnavailable)) await sql('rollback').then(() => { broken = false; }, () => {});
      throw err;
    } finally {
      client.off('error', ignore);
      // Destroying the connection also rolls back whatever it was in the middle of.
      client.release(broken);
    }
  };
  const db: Database = {
    query: owner ? <R>(text: string, params?: readonly unknown[]) => (READS.test(text) ? plain<R>(text, params) : db.tx((sql) => sql<R>(text, params))) : plain,
    async tx(fn) {
      if (owner?.lost) throw new DatabaseUnavailable(TAKEN);
      return within(async (sql) => {
        await sql('begin');
        if (owner && (await sql(FENCE, [owner.lease])).count !== 1) { owner.lose(false); throw new DatabaseUnavailable(TAKEN); }
      }, fn);
    },
    look: (fn) => within(async (sql) => { await sql('begin isolation level repeatable read, read only'); }, fn),
    async aside(ms, fn) {
      if (downSince !== null) throw new DatabaseUnavailable('the database is away');
      return within(async (sql) => { await sql('begin read only'); await sql("select set_config('statement_timeout', $1, true), set_config('lock_timeout', $1, true), set_config('jit', 'off', true)", [String(ms)]); }, fn, calmly);
    },
    get up() { return downSince === null; },
    get downForMs() { return downSince === null ? 0 : performance.now() - downSince; },
    onChange(listener) { listeners.add(listener); },
    async close() {
      closed = true;
      clearTimeout(timer);
      await pool.end();
    },
  };
  return db;
}
