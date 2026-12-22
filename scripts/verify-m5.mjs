#!/usr/bin/env node
/**
 * Milestone 5 gate: types; every unit, server and persistence test, with the restart tests shown one
 * by one; the M5 browser specs; and a smoke run of M2 to M4 (tests tagged @smoke; the older gates
 * run everything).
 *
 * Needs PostgreSQL: `npm run db:up` (`-- --embedded` without Docker), or TEST_DATABASE_URL.
 * CHROMIUM_PATH points Playwright at an installed Chromium; without it, run
 * `npx playwright install chromium` once.
 */
import { KEEP, TEST_STEPS, usePostgres, verify } from './verify-lib.mjs';

await usePostgres();
await verify('M5', [
  ...TEST_STEPS,
  { name: 'Browser: M5', cmd: 'npx', args: ['playwright', 'test', 'm5-'], keep: KEEP.playwright },
  { name: 'Browser: smoke of M2 to M4', cmd: 'npx', args: ['playwright', 'test', 'm2-', 'm3-', 'm4-', '--grep', '@smoke'], keep: KEEP.playwright },
]);
