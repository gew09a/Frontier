#!/usr/bin/env node
/**
 * Milestone 6 gate: types; every unit, server and persistence test, with the restart tests shown one
 * by one; the M6 browser specs; and a very small smoke run of the milestones before it (the older
 * gates run everything).
 *
 * Needs PostgreSQL: `npm run db:up` (`-- --embedded` without Docker), or TEST_DATABASE_URL.
 * CHROMIUM_PATH points Playwright at an installed Chromium; without it, run
 * `npx playwright install chromium` once.
 */
import { KEEP, TEST_STEPS, usePostgres, verify } from './verify-lib.mjs';

await usePostgres();
await verify('M6', [
  ...TEST_STEPS,
  { name: 'Browser: M6', cmd: 'npx', args: ['playwright', 'test', 'm6-'], keep: KEEP.playwright },
  { name: 'Browser: smoke of M3 to M5', cmd: 'npx', args: ['playwright', 'test', 'm3-', 'm4-', 'm5-', '--grep', '@smoke'], keep: KEEP.playwright },
]);
