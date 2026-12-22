#!/usr/bin/env node
/**
 * Milestone 3 gate: types; every unit, server and persistence test; the restart test on its own;
 * the M3 browser specs; and a few M2 fights to show that saving has not touched the feel.
 *
 * Needs PostgreSQL: `npm run db:up` (`-- --embedded` without Docker), or TEST_DATABASE_URL.
 * CHROMIUM_PATH points Playwright at an installed Chromium; without it, run
 * `npx playwright install chromium` once.
 */
import { readdirSync } from 'node:fs';
import pg from 'pg';
import { KEEP, verify } from './verify-lib.mjs';

/** Every suite creates databases of its own; they only have to know where. */
async function findPostgres() {
  const local = (port) => `postgres://frontier:frontier@127.0.0.1:${port}/postgres`;
  const places = [process.env.TEST_DATABASE_URL, local(process.env.POSTGRES_PORT || 5432), local(process.env.EMBEDDED_PG_PORT || 54329)].filter(Boolean);
  for (const url of places) {
    const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
    try { await client.connect(); await client.end(); return url; } catch { /* the next one */ }
  }
  console.error('\n[verify] No PostgreSQL found. Start one with `npm run db:up` (or, without Docker, `npm run db:up -- --embedded`) and run this again.\n');
  return process.exit(1);
}
process.env.TEST_DATABASE_URL = process.env.DATABASE_URL = await findPostgres();

const RESTART = 'tests/integration/restart.test.ts';
const specs = readdirSync(new URL('../tests/e2e', import.meta.url)).filter((f) => /^m3-.*\.spec\.ts$/.test(f));
if (specs.length === 0) console.log('No M3 browser specs found (tests/e2e/m3-*.spec.ts), so that step is left out.');

await verify('M3', [
  { name: 'Typecheck', cmd: 'npm', args: ['run', 'typecheck'], keep: KEEP.types },
  { name: 'Unit, server and persistence tests', cmd: 'npx', args: ['vitest', 'run', '--exclude', RESTART], keep: KEEP.vitest },
  { name: 'Restart: kill -9 and graceful', cmd: 'npx', args: ['vitest', 'run', RESTART, '--reporter=verbose'], keep: /^\s*(Test Files|Tests)\s|FAIL|^\s*[✓×]|^kill -9/ },
  ...(specs.length > 0 ? [{ name: 'Browser: M3', cmd: 'npx', args: ['playwright', 'test', 'm3-'], keep: KEEP.playwright }] : []),
  { name: 'Browser: M2 smoke', cmd: 'npx', args: ['playwright', 'test', 'm2-warrior', 'm2-world'], keep: KEEP.playwright },
]);
