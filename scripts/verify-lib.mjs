/** Shared runner of the milestone gates. */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { preflight } from './preflight.mjs';
import { failer, npmCli, root } from './run-lib.mjs';

const fail = failer('verify');
preflight(fail);

/**
 * Steps name a tool of ours or a script of package.json. Both are started with this Node binary: npx
 * and npm are .cmd files on Windows, which need a shell, and a shell needs quoting rules.
 */
const TOOLS = { vitest: 'vitest', playwright: '@playwright/test', tsx: 'tsx' };
function commandOf(step) {
  if (step.node) return step.node;
  if (step.npm) {
    const npm = npmCli();
    if (!npm) fail('npm was not found next to Node. Start this through npm: npm run verify');
    return [npm, 'run', step.npm, ...(step.args ? ['--', ...step.args] : [])];
  }
  const folder = join(root, 'node_modules', TOOLS[step.tool]), { bin } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
  return [join(folder, typeof bin === 'string' ? bin : bin[step.tool]), ...step.args];
}
/** What a person would type to run it alone. */
const spoken = (step) => (step.node ? `node ${step.node.join(' ')}` : step.npm ? `npm run ${step.npm}${step.args ? ` -- ${step.args.join(' ')}` : ''}` : `npx ${step.tool} ${step.args.join(' ')}`);

// What somebody has set in .env for playing must not change what is tested: '' counts as not set, and .env does not replace it.
for (const name of ['NODE_ENV', 'HOST', 'PORT', 'ADMIN_TOKEN', 'AUTO_MIGRATE', 'DB_DOWN_LIMIT_MS', 'GAME_DAYS_PER_REAL_HOUR', 'TRUST_PROXY', 'RATE_LIMIT_SCALE', 'DEV_COMMANDS', 'SIM_LATENCY_MS', 'SIM_JITTER_MS', 'DM_EVERY_DAYS', 'OPENAI_MODEL', 'OPENAI_BASE_URL']) process.env[name] = '';
// And no test may ever ask a live model: that costs money and proves nothing twice.
process.env.OPENAI_API_KEY = '';

/** Browser tests start servers of their own, away from the ports of `npm run dev`, which may be open in another window. */
for (const [name, port] of Object.entries({ E2E_SERVER_PORT: 8887, E2E_LAG_PORT: 8888, E2E_CLIENT_PORT: 5187, E2E_M3_SERVER_PORT: 8897, E2E_M3_CLIENT_PORT: 5197 })) process.env[name] ??= String(port);
const plain = (s) => s.replace(/\u001b\[[0-9;]*m/g, '');

/** Output lines worth repeating in the summary, per kind of step. */
export const KEEP = {
  types: /error TS\d+/,
  vitest: /^\s*(Test Files|Tests)\s|FAIL/,
  playwright: /^\s*\d+ (passed|failed|flaky|did not run)|recon avg|moved locally|roaming|remote sprint|freeze \d|champion down|Executable doesn't exist|^\s+\d+\) /,
  restart: /^\s*(Test Files|Tests)\s|FAIL|^\s*[✓×]|^(kill -9|graceful)/,
  all: /\S/,
  build: /built in|error/i,
  smoke: /^\s+ok  |^Production smoke/,
  /** The load test marks the lines worth keeping. */
  summary: /tick|players|PASS|FAIL|passed|failed/i,
};

/** These measure time, down to the frame, and need the processor for themselves. A new test that does belongs here. */
const PRECISE = [
  'packages/server/test/server.test.ts', 'packages/server/test/combatWire.test.ts', 'packages/client/test/edges.test.ts', 'packages/client/test/feel.test.ts', 'packages/server/test/pace.test.ts',
  'packages/client/test/nodecollision.test.ts', 'packages/server/test/strongholds.test.ts',
];
/** Long walks in real time: almost no work, but nobody may disturb them. They do not disturb each other. */
const WALKS = ['packages/server/test/frontierWire.test.ts', 'packages/client/test/frontier-live.test.ts'];
const RESTART = ['tests/integration/restart.test.ts', 'tests/integration/restart-world.test.ts', 'tests/integration/restart-siege.test.ts', 'tests/integration/restart-dm.test.ts'];

/** Types and every test that needs no browser, side by side where that is safe. The same from milestone 4 on. */
export const TEST_STEPS = [
  { name: 'Typecheck', npm: 'typecheck', keep: KEEP.types },
  { name: 'Tests that measure time', tool: 'vitest', args: ['run', ...PRECISE], keep: KEEP.vitest },
  { name: 'Walks in real time', tool: 'vitest', args: ['run', ...WALKS, '--fileParallelism', '--maxWorkers=2'], keep: KEEP.vitest },
  {
    name: 'All other unit, server and persistence tests', tool: 'vitest', keep: KEEP.vitest,
    args: ['run', ...[...PRECISE, ...WALKS, ...RESTART].flatMap((f) => ['--exclude', f]), '--fileParallelism', '--maxWorkers=2'],
  },
  { name: 'Restart: kill -9 and graceful', tool: 'vitest', args: ['run', ...RESTART, '--fileParallelism', '--maxWorkers=3', '--reporter=verbose'], keep: KEEP.restart },
];

/** Finds a PostgreSQL for the persistence tests, or ends the run. Every suite creates databases of its own; they only have to know where. */
export async function usePostgres() {
  if (process.argv.includes('--list')) return;
  const { default: pg } = await import('pg');
  const local = (port) => `postgres://frontier:frontier@127.0.0.1:${port}/postgres`;
  const places = [process.env.TEST_DATABASE_URL, local(process.env.POSTGRES_PORT || 5432), local(process.env.EMBEDDED_PG_PORT || 54329)].filter(Boolean);
  for (const url of places) {
    const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
    try { await client.connect(); await client.end(); } catch { continue; }
    process.env.TEST_DATABASE_URL = process.env.DATABASE_URL = url;
    return;
  }
  console.error('\n[verify] No PostgreSQL found. Start one with `npm run db:up` (or, without Docker, `npm run db:up -- --embedded`) and run this again.\n');
  process.exit(1);
}

function run(step) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, commandOf(step), { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...step.env } });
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
    child.on('error', (err) => { console.error(`could not start ${step.name}: ${err.message}`); done(1); });
    child.on('close', (code) => done(code ?? 1));
  });
}

/** Run every step even after a failure, so one run shows everything that is wrong. */
export async function verify(milestone, steps) {
  // `npm run verify -- --list`: what would run, and how to run it alone.
  if (process.argv.includes('--list')) { for (const s of steps) { commandOf(s); console.log(`${s.name}\n    ${spoken(s)}`); } return; }
  const started = Date.now();
  const results = [];
  for (const step of steps) {
    console.log(`\n=== ${step.name}: ${spoken(step)} ===\n`);
    results.push(await run(step));
  }
  console.log(`\n================ ${milestone} summary ================`);
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name} (${r.seconds.toFixed(1)} s)`);
    for (const l of r.lines.slice(0, 40)) console.log(`        ${l.trim()}`);
    if (!r.ok) console.log(`        Alone: ${spoken(r)}`);
  }
  if (results.some((r) => r.lines.some((l) => l.includes("Executable doesn't exist")))) {
    console.log('\nNo browser found: set CHROMIUM_PATH, or run `npx playwright install chromium`.');
  }
  const failed = results.filter((r) => !r.ok);
  const time = `${((Date.now() - started) / 60_000).toFixed(1)} min`;
  console.log(failed.length === 0 ? `\n${milestone} VERIFIED in ${time}` : `\n${milestone} NOT VERIFIED: ${failed.map((r) => r.name).join(', ')} failed (${time})`);
  process.exit(failed.length === 0 ? 0 : 1);
}
