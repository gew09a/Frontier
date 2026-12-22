/**
 * Shared by `npm run dev` and `npm run sandbox`: starting several programs, waiting for them and
 * stopping them again. Every program is started directly, with this same Node binary where it is a
 * script and never through a shell, so all of this is the same on Windows, macOS and Linux.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);

export const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
/** `fail('dev')('message')`: say what is wrong and end. */
export const failer = (tag) => (msg) => { console.error(`\n[${tag}] ${msg}\n`); process.exit(1); };

export const isFree = (port) => new Promise((resolve) => {
  const probe = createServer();
  probe.once('error', () => resolve(false));
  probe.listen(port, '127.0.0.1', () => probe.close(() => resolve(true)));
});

/** Reads `--name=<whole number>` or fails. */
export const wholeNumber = (value, name, max, fail) => {
  const v = Number(value);
  if (value === '' || !Number.isInteger(v) || v < 0 || v > max) fail(`${name} must be a whole number from 0 to ${max}, got "${value}".`);
  return v;
};

export const SERVER = ['--import', 'tsx', 'packages/server/src/main.ts'];
export const VITE = ['--import', pathToFileURL(join(root, 'scripts', 'die-with-parent.mjs')).href, join(dirname(require.resolve('vite/package.json')), 'bin', 'vite.js')];

const running = (c) => c.exitCode === null && c.signalCode === null;

/**
 * Owns the child processes. When one of them ends, or this script is told to stop, all of them are
 * stopped, then the `afterwards` functions run (newest first), then this process exits.
 */
export function createSupervisor(tag) {
  const children = [];
  const afterwards = [];
  let stopping = false;

  const end = (child, patient) => new Promise((resolve) => {
    if (!running(child)) { resolve(); return; }
    child.once('exit', resolve);
    // Windows cannot ask a process to end, only end it. So everything we start has a channel to ask through.
    if (child.connected) child.send('shutdown', () => {}); else child.kill('SIGTERM');
    // Anything still alive after this has lost its chance to be polite.
    setTimeout(() => { if (running(child)) child.kill('SIGKILL'); }, patient).unref();
  });

  const sup = {
    get stopping() { return stopping; },
    /** Runs after all programs have ended: for what they depended on. */
    after(fn) { afterwards.push(fn); },
    /**
     * The program must end on the message 'shutdown', and when the channel closes: that is how it
     * learns that this script was killed. `patient`: milliseconds it may take to finish its work.
     */
    start(name, args, { cwd = root, env = {}, quiet = false, patient = 3000 } = {}) {
      const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', quiet ? 'ignore' : 'inherit', 'inherit', 'ipc'] });
      children.push({ child, patient });
      child.once('error', (err) => { console.error(`[${tag}] could not start the ${name}: ${err.message}`); sup.stop(1); });
      child.once('exit', (code, signal) => {
        if (stopping) return;
        console.error(`[${tag}] the ${name} stopped unexpectedly (${signal ?? `exit code ${code}`}).`);
        sup.stop(1);
      });
      return child;
    },
    async stop(code) {
      if (stopping) return;
      stopping = true;
      await Promise.all(children.map((c) => end(c.child, c.patient)));
      for (const fn of afterwards.reverse()) await Promise.resolve().then(fn).catch((err) => { console.error(`[${tag}] ${err.message}`); code ||= 1; });
      process.exit(code);
    },
    /** Resolves to true once the address answers, false if it takes too long. */
    async ready(url, seconds = 30) {
      for (const until = Date.now() + seconds * 1000; Date.now() < until && !stopping;) {
        try { if ((await fetch(url)).ok) return true; } catch { /* not up yet */ }
        await sleep(200);
      }
      return false;
    },
  };
  // SIGHUP: the console window was closed. SIGBREAK: Ctrl+Break on Windows.
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(sig, () => void sup.stop(0));
  return sup;
}

/** Run a script of ours to its end. Resolves to the exit code. */
export const runNode = (args, env = {}) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, args, { cwd: root, env: { ...process.env, ...env }, stdio: ['ignore', 'inherit', 'inherit'] });
  child.once('error', reject);
  child.once('exit', (code) => resolve(code ?? 1));
});
