import { spawn, type ChildProcess } from 'node:child_process';
import pg from 'pg';
import { DB_CLIENT_PORT as CLIENT_PORT, DB_SERVER_PORT as SERVER_PORT, DIST, ROOT as root } from './env.ts';

/**
 * A complete game with a database, for one spec file: its own PostgreSQL database, game server and
 * client. Nothing here is shared with the servers of playwright.config.ts (only the bundle on disk),
 * so the server can be killed in the middle of a fight.
 *
 * Needs PostgreSQL with a role that may create databases: DATABASE_URL, or whatever
 * `npm run db:up` (with Docker or `-- --embedded`) has started.
 */
const DB = `frontier_e2e_${SERVER_PORT}`;

async function connectAdmin(): Promise<{ admin: pg.Client; url: string }> {
  const local = (port: string | number) => `postgres://frontier:frontier@127.0.0.1:${port}/postgres`;
  const places = process.env.DATABASE_URL ? [process.env.DATABASE_URL] : [local(process.env.POSTGRES_PORT || 5432), local(process.env.EMBEDDED_PG_PORT || 54329)];
  let why: unknown;
  for (const url of places) {
    const admin = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
    try { await admin.connect(); return { admin, url }; } catch (err) { why = err; }
  }
  throw new Error(`these browser tests need PostgreSQL (${(why as Error).message}). Start one with \`npm run db:up\`, or set DATABASE_URL.`, { cause: why });
}

export const BASE_URL = `http://127.0.0.1:${CLIENT_PORT}`;

export interface PersistentGame {
  /** Its database, for looking at what has been saved. */
  database: string;
  /** What the game server has said so far (the last pieces of it). */
  said(): string;
  /** Start the game server again after a stop. The database is the same one. `also`: further settings from now on. */
  startServer(also?: Record<string, string>): Promise<void>;
  /** SIGKILL: a crash, no goodbyes and no last save. */
  killServer(): Promise<void>;
  /** An orderly shutdown, as for an update: everything is saved first. */
  stopServer(): Promise<void>;
  close(): Promise<void>;
}

async function answers(url: string, who: ChildProcess, log: string[]): Promise<void> {
  for (let i = 0; i < 300; i++) {
    if (who.exitCode !== null) break;
    try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`${url} did not come up:\n${log.slice(-30).join('')}`);
}

const ended = (c: ChildProcess): Promise<void> => (c.exitCode !== null || c.signalCode !== null ? Promise.resolve() : new Promise((r) => { c.once('exit', () => r()); }));

/** `more`: settings of the server, on top of the usual ones. */
export async function startPersistentGame(more: Record<string, string> = {}): Promise<PersistentGame> {
  const { admin, url: adminUrl } = await connectAdmin();
  try {
    await admin.query(`drop database if exists ${DB} with (force)`);
    await admin.query(`create database ${DB}`);
  } finally { await admin.end(); }
  const url = new URL(adminUrl);
  url.pathname = `/${DB}`;

  const run = (args: string[], cwd: string, env: Record<string, string>): { child: ChildProcess; log: string[] } => {
    const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    const log: string[] = [];
    for (const s of [child.stdout!, child.stderr!]) s.on('data', (c: Buffer) => { log.push(c.toString()); if (log.length > 200) log.shift(); });
    return { child, log };
  };

  let server: ChildProcess | null = null, told: string[] = [];
  const startServer = async (also: Record<string, string> = {}): Promise<void> => {
    more = { ...more, ...also };
    const s = run(['--import', 'tsx', 'packages/server/src/main.ts'], root, { PORT: SERVER_PORT, DATABASE_URL: url.href, REQUIRE_PERSISTENCE: '1', START_ZONE: 'frontier', ...more });
    server = s.child; told = s.log;
    await answers(`http://127.0.0.1:${SERVER_PORT}/api/health`, s.child, s.log);
  };
  const end = async (signal: NodeJS.Signals): Promise<void> => {
    if (!server) return;
    server.kill(signal);
    await ended(server);
    server = null;
  };
  const killServer = () => end('SIGKILL');
  const stopServer = () => end('SIGTERM');

  const client = run(['tests/e2e/serve.mjs'], root, { PORT: SERVER_PORT, CLIENT_PORT, E2E_DIST: DIST });
  const close = async (): Promise<void> => {
    client.child.kill('SIGTERM');
    await Promise.all([ended(client.child), killServer()]);
  };
  try { await Promise.all([startServer(), answers(`${BASE_URL}/`, client.child, client.log)]); } catch (err) { await close(); throw err; }
  return { database: url.href, said: () => told.join(''), startServer, killServer, stopServer, close };
}
