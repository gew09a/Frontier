#!/usr/bin/env node
/**
 * Milestone 2 gate: types; unit, server and feel tests (the feel report lists rollbacks and how far
 * numbers land from their blow, per round trip and class); the balance lab; then M1's browser
 * regression and the M2 fights in one browser session.
 *
 * CHROMIUM_PATH points Playwright at an installed Chromium; without it, run
 * `npx playwright install chromium` once.
 */
import { KEEP, verify } from './verify-lib.mjs';

await verify('M2', [
  { name: 'Typecheck', cmd: 'npm', args: ['run', 'typecheck'], keep: KEEP.types },
  { name: 'Unit, server and feel tests', cmd: 'npx', args: ['vitest', 'run'], keep: KEEP.vitest, report: 'test-results/feel.txt' },
  { name: 'Balance lab', cmd: 'npx', args: ['tsx', 'tests/bots/balance.ts'], keep: KEEP.all },
  { name: 'Browser: M1 regression and M2 fights', cmd: 'npx', args: ['playwright', 'test', 'm1', 'm2'], keep: KEEP.playwright },
]);
