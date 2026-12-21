#!/usr/bin/env node
/**
 * Milestone 1 gate: types, unit tests, then the real game in a real browser.
 *
 * CHROMIUM_PATH points Playwright at an installed Chromium; without it, run
 * `npx playwright install chromium` once.
 */
import { KEEP, verify } from './verify-lib.mjs';

await verify('M1', [
  { name: 'Typecheck', cmd: 'npm', args: ['run', 'typecheck'], keep: KEEP.types },
  { name: 'Unit tests', cmd: 'npx', args: ['vitest', 'run'], keep: KEEP.vitest },
  { name: 'Browser tests', cmd: 'npx', args: ['playwright', 'test', 'm1'], keep: KEEP.playwright },
]);
