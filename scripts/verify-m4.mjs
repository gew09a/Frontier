#!/usr/bin/env node
/**
 * Milestone 4 gate: types; every unit, server and persistence test, with the restart tests shown one
 * by one; the M4 browser specs; and a smoke run of M2 and M3 (tests tagged @smoke; the older gates
 * run everything).
 *
 * Needs PostgreSQL: `npm run db:up` (`-- --embedded` without Docker), or TEST_DATABASE_URL.
 * CHROMIUM_PATH points Playwright at an installed Chromium; without it, run
 * `npx playwright install chromium` once.
 */
import { KEEP, TEST_STEPS, usePostgres, verify } from './verify-lib.mjs';

await usePostgres();
await verify('M4', [
  ...TEST_STEPS,
  { name: 'Browser: M4', cmd: 'npx', args: ['playwright', 'test', 'm4-'], keep: KEEP.playwright },
  { name: 'Browser: smoke of M2 and M3', cmd: 'npx', args: ['playwright', 'test', 'm2-', 'm3-', '--grep', '@smoke'], keep: KEEP.playwright },
]);
