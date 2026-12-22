import { spawn, type ChildProcess } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

/**
 * A complete game with a database, for one spec file: its own PostgreSQL database, game server and
 * Vite. Nothing here is shared with the M1/M2 servers of playwright.config.ts, so the server can be
 * killed in the middle of a fight.
 *
 * Needs PostgreSQL at DATABASE_URL, with a role that may create databases.
 */
const root = fileURLToPath(new URL('../..', import.meta.url));
const ADMIN_URL = process.env.DATABASE_URL ?? 'postgres://frontier:frontier@127.0.0.1:5432/frontier_test';
const DB = 'frontier_e2e_m3';
const SERVER_PORT = process.env.E2E_M3_SERVER_PORT ?? '8797';
const CLIENT_PORT = process.env.E2E_M3_CLIENT_PORT ?? '5177';

export const BASE_URL = `http://127.0.0.1:${CLIENT_PORT}`;

export interface PersistentGame {
  /** Start the game server again after a stop. The database is the same one. */
  startServer(): Promise<void>;
  /** SIGKILL: a crash, no goodbyes and no last save. */
  killServer(): Promise<void>;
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

export async function startPersistentGame(): Promise<PersistentGame> {
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  try { await admin.connect(); } catch (err) { throw new Error(`the M3 browser tests need PostgreSQL (${(err as Error).message}). Set DATABASE_URL.`, { cause: err }); }
  try {
    await admin.query(`drop database if exists ${DB} with (force)`);
    await admin.query(`create database ${DB}`);
  } finally { await admin.end(); }
  const url = new URL(ADMIN_URL);
  url.pathname = `/${DB}`;

  const run = (args: string[], cwd: string, env: Record<string, string>): { child: ChildProcess; log: string[] } => {
    const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    const log: string[] = [];
    for (const s of [child.stdout!, child.stderr!]) s.on('data', (c: Buffer) => { log.push(c.toString()); if (log.length > 200) log.shift(); });
    return { child, log };
  };

  let server: ChildProcess | null = null;
  const startServer = async (): Promise<void> => {
    const s = run(['--import', 'tsx', 'packages/server/src/main.ts'], root, { PORT: SERVER_PORT, DATABASE_URL: url.href, REQUIRE_PERSISTENCE: '1' });
    server = s.child;
    await answers(`http://127.0.0.1:${SERVER_PORT}/api/health`, s.child, s.log);
  };
  const killServer = async (): Promise<void> => {
    if (!server) return;
    server.kill('SIGKILL');
    await ended(server);
    server = null;
  };

  const vite = run([join(root, 'node_modules/vite/bin/vite.js')], join(root, 'packages/client'), { PORT: SERVER_PORT, CLIENT_PORT, CLIENT_NO_HMR: '1', VITE_CACHE_DIR: process.env.E2E_M3_VITE_CACHE ?? 'node_modules/.vite-e2e-m3' });
  const close = async (): Promise<void> => {
    vite.child.kill('SIGTERM');
    await Promise.all([ended(vite.child), killServer()]);
  };
  try { await Promise.all([startServer(), answers(`${BASE_URL}/`, vite.child, vite.log)]); } catch (err) { await close(); throw err; }
  return { startServer, killServer, close };
}
