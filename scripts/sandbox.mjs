#!/usr/bin/env node
/**
 * `npm run sandbox`: the combat sandbox in one command. No database, nothing is saved.
 *
 *   npm run sandbox -- --latency=120    play with 120 ms of simulated round trip
 *   npm run sandbox -- --port=5200 --server-port=8900
 *
 * Both processes are started with this same Node binary and no shell, so stopping them is the
 * same on Windows, macOS and Linux.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);

const fail = (msg) => { console.error(`\n[sandbox] ${msg}\n`); process.exit(1); };

let opts;
try {
  opts = parseArgs({
    options: {
      latency: { type: 'string', default: '0' }, port: { type: 'string', default: '5173' }, 'server-port': { type: 'string', default: '8787' }, help: { type: 'boolean', default: false },
    },
  }).values;
} catch (err) { fail(`${err.message}\nOptions: --latency=<ms> --port=<client port> --server-port=<game port>`); }
if (opts.help) { console.log('npm run sandbox -- [--latency=<ms>] [--port=<client port>] [--server-port=<game port>]'); process.exit(0); }

const number = (name, max) => {
  const v = Number(opts[name]);
  if (!Number.isInteger(v) || v < 0 || v > max) fail(`--${name} must be a whole number from 0 to ${max}, got "${opts[name]}".`);
  return v;
};
const latency = number('latency', 2000), clientPort = number('port', 65535), serverPort = number('server-port', 65535);

const isFree = (port) => new Promise((resolve) => {
  const probe = createServer();
  probe.once('error', () => resolve(false));
  probe.listen(port, '127.0.0.1', () => probe.close(() => resolve(true)));
});
for (const [port, flag, what] of [[serverPort, 'server-port', 'game server'], [clientPort, 'port', 'client']]) {
  if (!(await isFree(port))) fail(`Port ${port} (${what}) is already in use. Is another sandbox running? Stop it, or pass --${flag}=<other port>.`);
}

const children = [];
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill('SIGTERM');
  // Anything still alive after this has lost its chance to be polite.
  const force = setTimeout(() => { for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); }, 3000);
  force.unref();
  Promise.all(children.map((c) => (c.exitCode !== null || c.signalCode !== null ? null : new Promise((r) => c.once('exit', r))))).then(() => process.exit(code));
}
function start(name, args, cwd, env, quiet) {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', quiet ? 'ignore' : 'inherit', 'inherit'] });
  children.push(child);
  child.once('error', (err) => { console.error(`[sandbox] could not start the ${name}: ${err.message}`); stop(1); });
  child.once('exit', (code, signal) => {
    if (stopping) return;
    console.error(`[sandbox] the ${name} stopped unexpectedly (${signal ?? `exit code ${code}`}).`);
    stop(1);
  });
}
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => stop(0));

start('game server', ['--import', 'tsx', 'packages/server/src/main.ts', '--ephemeral'], root, { PORT: String(serverPort), SIM_LATENCY_MS: String(latency) }, false);
const vite = join(dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');
start('client', [vite], join(root, 'packages', 'client'), { PORT: String(serverPort), CLIENT_PORT: String(clientPort), VITE_CACHE_DIR: 'node_modules/.vite-sandbox' }, true);

async function ready(url) {
  for (let i = 0; i < 150 && !stopping; i++) {
    try { if ((await fetch(url)).ok) return true; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}
const up = (await Promise.all([ready(`http://127.0.0.1:${serverPort}/api/health`), ready(`http://127.0.0.1:${clientPort}/`)])).every(Boolean);
if (!stopping) {
  if (!up) { console.error('[sandbox] did not come up within 30 seconds.'); stop(1); }
  else console.log(`\n  Frontier sandbox is ready\n\n    http://127.0.0.1:${clientPort}/\n\n  ${latency ? `Simulated round trip: ${latency} ms. ` : ''}Press Ctrl+C to stop.\n`);
}
