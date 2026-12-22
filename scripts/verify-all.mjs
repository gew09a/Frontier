#!/usr/bin/env node
/**
 * `npm run verify`: everything. Types; every unit, server and persistence test; the restart tests; the
 * load test; the production build and a smoke run of it; and all browser tests of all milestones.
 *
 * Needs PostgreSQL: `npm run db:up` (`-- --embedded` without Docker), or TEST_DATABASE_URL.
 * Needs a browser: `npx playwright install chromium` once, or CHROMIUM_PATH.
 */
import { readdirSync } from 'node:fs';
import { KEEP, TEST_STEPS, usePostgres, verify } from './verify-lib.mjs';

/** One row per milestone, taken from the names of the files, so that no spec can be forgotten here. */
const files = readdirSync(new URL('../tests/e2e', import.meta.url)).filter((f) => f.endsWith('.spec.ts'));
const groups = [...new Set(files.map((f) => /^m\d+/.exec(f)?.[0] ?? f.replace('.spec.ts', '')))].sort();

await usePostgres();
await verify('M8', [
  ...TEST_STEPS,
  { name: 'Load test: bots', npm: 'bots', keep: KEEP.summary },
  { name: 'Production build', npm: 'build', keep: KEEP.build },
  { name: 'Production server smoke', npm: 'smoke:production', keep: KEEP.smoke },
  // Separate runs, each with fresh servers. The names are regular expressions for Playwright: "m1-" and "m1.", but not "m10".
  ...groups.map((m) => ({ name: `Browser: ${m.toUpperCase()}`, tool: 'playwright', args: ['test', `${m}[.-]`], keep: KEEP.playwright })),
]);
