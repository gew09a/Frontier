#!/usr/bin/env node
/**
 * Milestone 4 gate: types; every unit, server and persistence test; the restart test, which now
 * includes the living world; the M4 browser specs; and a smoke run of M2 and M3 (the tests
 * tagged @smoke; `npm run verify:m2` and `verify:m3` run everything).
 *
 * Needs PostgreSQL: `npm run db:up` (`-- --embedded` without Docker), or TEST_DATABASE_URL.
 * CHROMIUM_PATH points Playwright at an installed Chromium; without it, run
 * `npx playwright install chromium` once.
 */
import { KEEP, usePostgres, verify } from './verify-lib.mjs';

await usePostgres();

/** These measure time, down to the frame, and need the processor for themselves. A new test that does belongs here. */
const PRECISE = [
  'packages/server/test/server.test.ts', 'packages/server/test/combatWire.test.ts', 'packages/client/test/edges.test.ts', 'packages/client/test/feel.test.ts',
  'packages/client/test/nodecollision.test.ts', 'tests/integration/accounts.test.ts',
];
/** Long walks in real time: almost no work, but nobody may disturb them. They do not disturb each other. */
const WALKS = ['packages/server/test/frontierWire.test.ts', 'packages/client/test/frontier-live.test.ts'];
const RESTART = ['tests/integration/restart.test.ts', 'tests/integration/restart-world.test.ts'];
const without = (files) => files.flatMap((f) => ['--exclude', f]);

await verify('M4', [
  { name: 'Typecheck', cmd: 'npm', args: ['run', 'typecheck'], keep: KEEP.types },
  { name: 'Tests that measure time', cmd: 'npx', args: ['vitest', 'run', ...PRECISE], keep: KEEP.vitest },
  { name: 'Walks in real time', cmd: 'npx', args: ['vitest', 'run', ...WALKS, '--fileParallelism', '--maxWorkers=2'], keep: KEEP.vitest },
  { name: 'All other unit, server and persistence tests', cmd: 'npx', args: ['vitest', 'run', ...without([...PRECISE, ...WALKS, ...RESTART]), '--fileParallelism', '--maxWorkers=2'], keep: KEEP.vitest },
  { name: 'Restart: kill -9 and graceful', cmd: 'npx', args: ['vitest', 'run', ...RESTART, '--fileParallelism', '--maxWorkers=2', '--reporter=verbose'], keep: KEEP.restart },
  { name: 'Browser: M4', cmd: 'npx', args: ['playwright', 'test', 'm4-'], keep: KEEP.playwright },
  { name: 'Browser: M2 and M3 smoke', cmd: 'npx', args: ['playwright', 'test', 'm2-', 'm3-', '--grep', '@smoke'], keep: KEEP.playwright },
]);
