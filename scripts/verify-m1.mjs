#!/usr/bin/env node
/**
 * Milestone 1 gate: types, unit tests, then the real game in a real browser.
 * Runs every step even after a failure, so one run shows everything that is wrong.
 *
 * CHROMIUM_PATH points Playwright at an installed Chromium; without it, run
 * `npx playwright install chromium` once.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

/** `keep`: output lines worth repeating in the summary. */
const STEPS = [
  { name: 'Typecheck', cmd: 'npm', args: ['run', 'typecheck'], keep: /error TS\d+/ },
  { name: 'Unit tests', cmd: 'npx', args: ['vitest', 'run'], keep: /^\s*(Test Files|Tests)\s|FAIL/ },
  { name: 'Browser tests', cmd: 'npx', args: ['playwright', 'test', 'm1'], keep: /^\s*\d+ (passed|failed|flaky|did not run)|recon avg|moved locally|roaming|Executable doesn't exist|^\s+\d+\) / },
];

const plain = (s) => s.replace(/\u001b\[[0-9;]*m/g, '');

function run(step) {
  return new Promise((resolve) => {
    const started = Date.now();
    // npm and npx are .cmd files on Windows, which only a shell can start. All arguments are constants above.
    const child = spawn(step.cmd, step.args, { cwd: root, shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'], env: process.env });
    const lines = [];
    let rest = '';
    const take = (chunk, out) => {
      out.write(chunk);
      const parts = (rest + chunk.toString()).split(/\r?\n/);
      rest = parts.pop() ?? '';
      for (const l of parts) if (step.keep.test(plain(l))) lines.push(plain(l).trim());
    };
    child.stdout.on('data', (c) => take(c, process.stdout));
    child.stderr.on('data', (c) => take(c, process.stderr));
    const done = (code) => {
      if (rest && step.keep.test(plain(rest))) lines.push(plain(rest).trim());
      resolve({ ...step, ok: code === 0, code, lines, seconds: (Date.now() - started) / 1000 });
    };
    child.on('error', (err) => { console.error(`could not start ${step.cmd}: ${err.message}`); done(1); });
    child.on('close', (code) => done(code ?? 1));
  });
}

const results = [];
for (const step of STEPS) {
  console.log(`\n=== ${step.name}: ${step.cmd} ${step.args.join(' ')} ===\n`);
  results.push(await run(step));
}

console.log('\n================ M1 summary ================');
for (const r of results) {
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name} (${r.seconds.toFixed(1)} s)`);
  for (const l of r.lines.slice(0, 12)) console.log(`        ${l}`);
}
if (results.some((r) => r.lines.some((l) => l.includes("Executable doesn't exist")))) {
  console.log('\nNo browser found: set CHROMIUM_PATH, or run `npx playwright install chromium`.');
}
const failed = results.filter((r) => !r.ok);
console.log(failed.length === 0 ? '\nM1 VERIFIED' : `\nM1 NOT VERIFIED: ${failed.map((r) => r.name).join(', ')} failed`);
process.exit(failed.length === 0 ? 0 : 1);
