import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { DatabaseUnavailable, describeUrl, reason, sqlState } from './database.ts';
import { WORLD_SCHEMA, inOwnSchema, ownPath } from './worldSchema.ts';

/**
 * Forward-only migrations: numbered .sql files, each applied once, in order, in a transaction of
 * its own together with the row that records it. There is no "down": to undo something, write the
 * next migration.
 *
 * Numbers may be missing: several people write migrations at the same time, and what is finished
 * first goes out first. One that turns up later is applied later, also to a database that has
 * higher numbers already. So whoever fills a gap must not count on what comes after it.
 */
export interface Migration { version: number; file: string; sql: string; checksum: string }

/** The database and this build do not fit together. The message says what to do. */
export class MigrationError extends Error {}

export const MIGRATIONS_DIR = fileURLToPath(new URL('../../migrations', import.meta.url));
const NAME = /^(\d{3})_[a-z0-9_]+\.sql$/;
/** Any constant works as long as everybody uses the same one ("FRNT"). */
const LOCK_KEY = 0x46524e54;
const LOCK_WAIT_MS = 30_000;

export async function readMigrations(dir = MIGRATIONS_DIR): Promise<Migration[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  // What only the second world has lies in a folder of its name, numbered from 501 on.
  if (WORLD_SCHEMA && dir === MIGRATIONS_DIR) files.push(...(await readdir(join(dir, WORLD_SCHEMA))).filter((f) => f.endsWith('.sql')).sort().map((f) => join(WORLD_SCHEMA!, f)));
  const taken = new Map<number, string>();
  return Promise.all(files.map(async (path) => {
    const file = basename(path), version = Number(NAME.exec(file)?.[1]);
    if (!version) throw new MigrationError(`Migration "${file}" must be named like 002_add_nodes.sql.`);
    if (taken.has(version)) throw new MigrationError(`Migrations "${taken.get(version)!}" and "${file}" have the same number. Give one of them the next free one.`);
    taken.set(version, file);
    // Git may check files out with Windows line endings; that is not a change.
    const sql = (await readFile(join(dir, path), 'utf8')).replace(/\r\n/g, '\n');
    return { version, file, sql, checksum: createHash('sha256').update(sql).digest('hex') };
  }));
}

/** Compares the recorded history with the files. Returns what still has to run. */
async function pending(client: pg.Client, migrations: readonly Migration[]): Promise<Migration[]> {
  await ownPath(client);
  const known = await client.query<{ present: boolean }>("select to_regclass('schema_migrations') is not null as present");
  if (!known.rows[0]!.present) return [...migrations];
  const files = new Map(migrations.map((m) => [m.version, m]));
  const applied = await client.query<{ version: number; file: string; checksum: string }>('select version, file, checksum from schema_migrations order by version');
  for (const row of applied.rows) {
    const m = files.get(row.version);
    files.delete(row.version);
    if (!m) throw new MigrationError(`The database has migration ${row.file}, which this build does not know. It belongs to a newer version of the game.`);
    if (m.checksum !== row.checksum) throw new MigrationError(`Migration ${m.file} was changed after it had been applied to this database. Restore the file and put the change into a new migration.`);
  }
  return [...files.values()];
}

async function connect<T>(url: string, fn: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000, application_name: 'frontier-migrate' });
  client.on('error', () => {});
  try { await client.connect(); } catch (err) { throw new DatabaseUnavailable(`cannot reach the database at ${describeUrl(url)}: ${reason(err)}`, { cause: err }); }
  try { return await fn(client); } finally { await client.end().catch(() => {}); }
}

/** File names that have not been applied yet. Changes nothing. */
export async function pendingMigrations(url: string, dir?: string): Promise<string[]> {
  const migrations = await readMigrations(dir);
  return connect(url, async (client) => (await pending(client, migrations)).map((m) => m.file));
}

/** What still has to run, in order, asked on a connection that is there already. */
export const pendingSteps = async (client: pg.Client, dir?: string): Promise<Migration[]> => pending(client, await readMigrations(dir));

/** Brings the schema up to date and returns the files that were applied. Safe to run from several processes at once. */
export async function migrate(url: string, opts: { dir?: string; log?(line: string): void } = {}): Promise<string[]> {
  const migrations = await readMigrations(opts.dir);
  return connect(url, async (client) => {
    await lock(client);
    await ownPath(client);
    return inOwnSchema(client, async () => {
    await client.query(`create table if not exists schema_migrations (
      version integer primary key, file text not null, checksum text not null, applied_at timestamptz not null default now())`);
    // Read after taking the lock: someone else may have just done the work.
    const todo = await pending(client, migrations);
    for (const m of todo) {
      try {
        await client.query('begin');
        await client.query(m.sql);
        await client.query('insert into schema_migrations (version, file, checksum) values ($1, $2, $3)', [m.version, m.file, m.checksum]);
        await client.query('commit');
      } catch (err) {
        await client.query('rollback').catch(() => {});
        const state = sqlState(err);
        throw new MigrationError(`Migration ${m.file} failed and was rolled back: ${reason(err)}${state ? ` (${state})` : ''}`, { cause: err });
      }
      opts.log?.(`applied ${m.file}`);
    }
    // The lock belongs to the connection and goes with it.
    return todo.map((m) => m.file);
    });
  });
}

async function lock(client: pg.Client): Promise<void> {
  const until = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    const r = await client.query<{ ok: boolean }>('select pg_try_advisory_lock($1) as ok', [LOCK_KEY]);
    if (r.rows[0]!.ok) return;
    if (Date.now() > until) throw new MigrationError('Another process has been migrating this database for over 30 seconds. Try again when it is done.');
    await new Promise((resolve) => { setTimeout(resolve, 100); });
  }
}
