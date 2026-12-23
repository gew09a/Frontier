import { spawn, type ChildProcess } from 'node:child_process';
import { connect, createServer, type AddressInfo, type Socket } from 'node:net';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { afterAll, afterEach } from 'vitest';
import { reason } from '../../packages/server/src/db/database.ts';
import { startServer, type RunningServer, type StartOptions } from '../../packages/server/src/server.ts';
import { accountApi, createBot, type AccountApi, type ApiCharacter, type Bot, type BotOptions } from '../bots/client.ts';
import { SANDBOX, type ClassId } from '@frontier/shared';

/**
 * Tools of the persistence tests. They always run against a real PostgreSQL server, in databases of
 * their own that are created and dropped here; anything else in it is left alone.
 */
const CANDIDATES = process.env.TEST_DATABASE_URL ? [process.env.TEST_DATABASE_URL] : [
  `postgres://frontier:frontier@127.0.0.1:${process.env.POSTGRES_PORT || 5432}/postgres`, // npm run db:up
  `postgres://frontier:frontier@127.0.0.1:${process.env.EMBEDDED_PG_PORT || 54329}/postgres`, // npm run db:up -- --embedded
];

if (process.argv.includes('--ephemeral')) throw new Error('Persistence tests cannot run with --ephemeral: they are about saving.');

export const root = fileURLToPath(new URL('../..', import.meta.url));
export const sleep = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

export async function until(what: string, check: () => boolean | Promise<boolean>, timeoutMs = 8000): Promise<void> {
  const limit = Date.now() + timeoutMs;
  while (!(await check())) {
    if (Date.now() > limit) throw new Error(`timed out waiting for ${what}`);
    await sleep(15);
  }
}

// ── Cleanup, newest first ───────────────────────────────────────────────────────

const perTest: (() => unknown)[] = [], perFile: (() => unknown)[] = [];
export const cleanup = (fn: () => unknown): void => { perTest.push(fn); };
// A server that is stopped during an outage waits a while for its last saves.
afterEach(async () => { while (perTest.length > 0) await perTest.pop()!(); }, 30_000);
afterAll(async () => { while (perFile.length > 0) await perFile.pop()!(); }, 30_000);

// ── Databases ───────────────────────────────────────────────────────────────────

let entry: Promise<string> | undefined;
/** The first server that lets us in. */
const entryUrl = (): Promise<string> => entry ??= (async () => {
  const problems: string[] = [];
  for (const url of CANDIDATES) {
    const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
    try { await client.connect(); await client.end(); return url; } catch (err) { problems.push(reason(err)); }
  }
  throw new Error(`The persistence tests need PostgreSQL: run \`npm run db:up\` (with \`-- --embedded\` if there is no Docker), or point TEST_DATABASE_URL at a server whose user may create databases. (${problems.join('; ')})`);
})();

/** Connected to the server, but not to any of the test databases. */
export async function admin<T>(fn: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: await entryUrl() });
  await client.connect();
  try { return await fn(client); } finally { await client.end(); }
}

const isRunning = (pid: number): boolean => { try { process.kill(pid, 0); return true; } catch { return false; } };

/**
 * PostgreSQL may be tidying up in there by itself (autovacuum), which only an administrator may
 * interrupt. That takes a moment at most, and whatever is left over goes with the next run.
 */
async function dropDatabase(client: pg.Client, name: string): Promise<void> {
  for (let i = 0; i < 20; i++) {
    try { await client.query(`drop database if exists "${name}" with (force)`); return; } catch { await sleep(250); }
  }
}

let made = 0;
/** An empty database for this test file, dropped at the end. */
export async function createDatabase(suite: string): Promise<string> {
  const name = `frontier_it_${process.pid}_${++made}_${suite}`;
  await admin(async (c) => {
    // What earlier, killed runs left behind.
    for (const { datname } of (await c.query<{ datname: string }>("select datname from pg_database where datname like 'frontier\\_it\\_%'")).rows) {
      if (!isRunning(Number(datname.split('_')[2]))) await c.query(`drop database if exists "${datname}" with (force)`).catch(() => {});
    }
    await c.query(`create database "${name}"`);
  });
  perFile.push(() => admin((c) => dropDatabase(c, name)));
  const url = new URL(await entryUrl());
  url.pathname = `/${name}`;
  return url.href;
}

/** Look at the database directly, past the server. */
export async function sql<R extends object = Record<string, any>>(url: string, text: string, params: unknown[] = []): Promise<R[]> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try { return (await client.query<R>(text, params)).rows; } finally { await client.end(); }
}

// ── Servers in this process ─────────────────────────────────────────────────────

export interface TestServer extends RunningServer { http: string; url: string; api: AccountApi; logs: string[] }

/** The small zone of M1 to M3 unless told otherwise: what is tested here is saving, not the world. */
export async function boot(databaseUrl: string, opts: StartOptions = {}): Promise<TestServer> {
  const logs: string[] = [];
  const server = await startServer({ databaseUrl, zones: [SANDBOX], ephemeral: false, production: false, seed: 7, rateLimitScale: 1000, log: (l) => logs.push(l), ...opts });
  cleanup(() => server.close());
  const http = `http://127.0.0.1:${server.port}`;
  return Object.assign(server, { http, url: `ws://127.0.0.1:${server.port}/ws`, api: accountApi(http), logs });
}

let people = 0;
/** Letters only, and different every time: names must be unique in the whole database. */
export const freshName = (prefix = 'Bot'): string => prefix + [...String(++people)].map((d) => 'abcdefghij'[Number(d)]).join('');

export interface Hero { token: string; character: ApiCharacter }
export async function createHero(api: AccountApi, classId: ClassId = 'warrior'): Promise<Hero> {
  const { token } = await api.register(`user${process.pid}x${++people}`);
  return { token, character: await api.create(token, freshName(), classId) };
}

export async function play(url: string, hero: Hero, opts: Partial<BotOptions> = {}): Promise<Bot> {
  const b = await createBot({ url, token: hero.token, characterId: hero.character.id, ...opts });
  cleanup(() => b.close());
  return b;
}

// ── A database connection we can cut ────────────────────────────────────────────

export interface Proxy {
  /** The database URL, going through here. */
  url: string;
  /** `refuse`: like a stopped database. `silent`: connections stay open but nothing comes through, like a pulled cable. */
  cut(how: 'refuse' | 'silent'): Promise<void>;
  restore(): Promise<void>;
}

export async function createProxy(databaseUrl: string): Promise<Proxy> {
  const target = new URL(databaseUrl);
  const open = new Set<Socket>();
  let silent = false, port = 0;
  const server = createServer((down) => {
    const up = connect(Number(target.port || 5432), target.hostname);
    for (const [from, to] of [[down, up], [up, down]] as const) {
      open.add(from);
      from.on('data', (d) => { if (!silent) to.write(d); });
      from.on('close', () => { open.delete(from); to.destroy(); });
      from.on('error', () => {});
    }
  });
  const listen = (): Promise<void> => new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', () => { server.off('error', reject); port = (server.address() as AddressInfo).port; resolve(); }); });
  const stop = (): Promise<void> => new Promise((resolve) => { server.close(() => resolve()); for (const s of open) s.destroy(); });
  await listen();
  cleanup(() => (server.listening ? stop() : undefined));
  const url = new URL(databaseUrl);
  url.port = String(port);
  return {
    url: url.href,
    async cut(how) { if (how === 'silent') silent = true; else await stop(); },
    async restore() {
      // What was swallowed is gone for good, so the old connections are of no use to anyone.
      if (silent) { for (const s of open) s.destroy(); silent = false; }
      if (!server.listening) await listen();
    },
  };
}

// ── Servers in a process of their own ───────────────────────────────────────────

export interface ChildServer { process: ChildProcess; output(): string; exited: Promise<{ code: number | null; signal: NodeJS.Signals | null }> }

/** The real thing, started the way production starts it. */
export function spawnServer(env: Record<string, string>, args: string[] = []): ChildServer {
  const child = spawn(process.execPath, ['--import', 'tsx', 'packages/server/src/main.ts', ...args], {
    // Explicitly empty, so that neither this shell nor a .env file can slip in a database, or a key that costs money.
    cwd: root, env: { ...process.env, NODE_ENV: '', DATABASE_URL: '', OPENAI_API_KEY: '', DM_EVERY_DAYS: '', REQUIRE_PERSISTENCE: '1', START_ZONE: args.includes('--ephemeral') ? 'sandbox' : 'frontier', PORT: '0', ...env }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });
  let text = '';
  for (const stream of [child.stdout!, child.stderr!]) stream.on('data', (d) => { text += d; });
  const exited = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => {
    // Not 'close': Node never reports that after we have disconnected the IPC channel. The pause lets the last output arrive.
    child.once('exit', (code, signal) => setTimeout(() => resolve({ code, signal }), 50));
  });
  cleanup(async () => { if (child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await exited; } });
  return { process: child, output: () => text, exited };
}

/** Resolves to its address once it answers. Runs on a free port unless PORT was given. */
export async function ready(child: ChildServer): Promise<{ http: string; url: string; api: AccountApi }> {
  let http = '';
  // A continent takes a while to work out, and longer on a busy machine.
  await until('the server to come up', async () => {
    if (child.process.exitCode !== null) throw new Error(`the server exited: ${child.output()}`);
    http ||= /listening on (http:\/\/[\d.:]+)/.exec(child.output())?.[1] ?? '';
    return http !== '' && fetch(`${http}/api/health`).then((r) => r.ok, () => false);
  }, 90_000);
  return { http, url: `${http.replace('http', 'ws')}/ws`, api: accountApi(http) };
}
