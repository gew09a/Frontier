/** Shared runner of the milestone gates. */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const plain = (s) => s.replace(/\u001b\[[0-9;]*m/g, '');

/** Output lines worth repeating in the summary, per kind of step. */
export const KEEP = {
  types: /error TS\d+/,
  vitest: /^\s*(Test Files|Tests)\s|FAIL/,
  playwright: /^\s*\d+ (passed|failed|flaky|did not run)|recon avg|moved locally|roaming|remote sprint|freeze \d|champion down|Executable doesn't exist|^\s+\d+\) /,
  all: /\S/,
};

function run(step) {
  return new Promise((resolve) => {
    const started = Date.now();
    // npm and npx are .cmd files on Windows, which only a shell can start. All arguments are constants of the scripts.
    const child = spawn(step.cmd, step.args, { cwd: root, shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'], env: process.env });
    const lines = [];
    const rest = { out: '', err: '' };
    const keep = (l) => { if (step.keep.test(plain(l))) lines.push(plain(l).trimEnd()); };
    const take = (chunk, stream, to) => {
      to.write(chunk);
      const parts = (rest[stream] + chunk.toString()).split(/\r?\n/);
      rest[stream] = parts.pop() ?? '';
      parts.forEach(keep);
    };
    child.stdout.on('data', (c) => take(c, 'out', process.stdout));
    child.stderr.on('data', (c) => take(c, 'err', process.stderr));
    const done = (code) => {
      if (rest.out) keep(rest.out);
      if (rest.err) keep(rest.err);
      if (step.report) {
        try { lines.push(...readFileSync(new URL(`../${step.report}`, import.meta.url), 'utf8').trim().split(/\r?\n/)); } catch { lines.push(`(no ${step.report})`); }
      }
      resolve({ ...step, ok: code === 0, lines, seconds: (Date.now() - started) / 1000 });
    };
    child.on('error', (err) => { console.error(`could not start ${step.cmd}: ${err.message}`); done(1); });
    child.on('close', (code) => done(code ?? 1));
  });
}

/** Run every step even after a failure, so one run shows everything that is wrong. */
export async function verify(milestone, steps) {
  const started = Date.now();
  const results = [];
  for (const step of steps) {
    console.log(`\n=== ${step.name}: ${step.cmd} ${step.args.join(' ')} ===\n`);
    results.push(await run(step));
  }
  console.log(`\n================ ${milestone} summary ================`);
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name} (${r.seconds.toFixed(1)} s)`);
    for (const l of r.lines.slice(0, 40)) console.log(`        ${l.trim()}`);
  }
  if (results.some((r) => r.lines.some((l) => l.includes("Executable doesn't exist")))) {
    console.log('\nNo browser found: set CHROMIUM_PATH, or run `npx playwright install chromium`.');
  }
  const failed = results.filter((r) => !r.ok);
  const time = `${((Date.now() - started) / 60_000).toFixed(1)} min`;
  console.log(failed.length === 0 ? `\n${milestone} VERIFIED in ${time}` : `\n${milestone} NOT VERIFIED: ${failed.map((r) => r.name).join(', ')} failed (${time})`);
  process.exit(failed.length === 0 ? 0 : 1);
}
