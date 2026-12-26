/**
 * Shared by all scripts: starting several programs, waiting for them and stopping them again.
 * Every program is started directly, with this same Node binary where it is a script and never
 * through a shell, so all of this is the same on Windows, macOS and Linux.
 *
 * Nothing here needs an installed package: these files also run before `npm install`, to say so.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));

export const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
/** `failer('dev')('message')`: say what is wrong and end. */
export const failer = (tag) => (msg) => { console.error(`\n[${tag}] ${msg}\n`); process.exit(1); };

/** Whether somebody answers there. */
const answers = (port) => new Promise((resolve) => {
  const socket = connect({ port, host: '127.0.0.1' });
  const done = (yes) => { socket.destroy(); resolve(yes); };
  socket.once('connect', () => done(true));
  socket.once('error', () => done(false));
  socket.setTimeout(500, () => done(false));
});

/**
 * 'free', 'busy', or 'reserved': Windows sets ranges of ports aside for Hyper-V, WSL and Docker, and
 * then nobody may use them although nobody does. Asked in two ways, because Windows lets a program
 * open 127.0.0.1:x while another one already serves x on all addresses.
 */
export async function portState(port) {
  if (await answers(port)) return 'busy';
  return new Promise((resolve) => {
    const probe = createServer();
    probe.once('error', (err) => resolve(err.code === 'EACCES' ? 'reserved' : 'busy'));
    probe.listen(port, '127.0.0.1', () => probe.close(() => resolve('free')));
  });
}
export const isFree = async (port) => (await portState(port)) === 'free';

/** The next one that works, for a message people can copy. */
export async function freePortAfter(port, taken = []) {
  for (let p = port + 1; p < port + 200 && p <= 65535; p++) if (!taken.includes(p) && await isFree(p)) return p;
  return null;
}

/** Ends with a command that would work. `ports`: [number, flag, what it is for]. */
export async function needPorts(ports, command, fail) {
  const wrong = [], flags = [], numbers = ports.map(([port]) => port);
  if (new Set(numbers).size < numbers.length) fail('The game server and the client need two different ports.');
  for (const [port, flag, what] of ports) {
    const state = await portState(port);
    if (state === 'free') continue;
    wrong.push(state === 'busy' ? `Port ${port} (${what}) is already in use. Is the game running in another window?` : `Port ${port} (${what}) cannot be used: ${port < 1024 ? 'ports below 1024 need special rights' : 'Windows has reserved it, usually for Hyper-V, WSL or Docker'}.`);
    const other = await freePortAfter(Math.max(port, 1024), numbers);
    flags.push(`--${flag}=${other ?? '<port>'}`);
  }
  if (wrong.length > 0) fail(`${wrong.join('\n  ')}\n  Close whatever uses it, or take another port:\n\n    ${command} -- ${flags.join(' ')}`);
}

/**
 * The value of an option that npm has kept for itself. In PowerShell, `npm run dev -- --embedded`
 * can lose its `--` on the way, and then npm takes the options as its own settings and tells us
 * only by environment variables.
 */
export const keptByNpm = (name) => process.env[`npm_config_${name.replaceAll('-', '_')}`] || undefined;

/** npm is a .cmd file on Windows, which only a shell can start. Its script can be started by anyone. */
export function npmCli() {
  const node = dirname(process.execPath);
  const places = [process.env.npm_execpath, join(node, 'node_modules', 'npm', 'bin', 'npm-cli.js'), join(node, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js')];
  return places.find((p) => p && /npm-cli\.js$/.test(p) && existsSync(p)) ?? null;
}

/** Reads `--name=<whole number>` or fails. */
export const wholeNumber = (value, name, max, fail) => {
  const v = Number(value);
  if (value === '' || !Number.isInteger(v) || v < 0 || v > max) fail(`${name} must be a whole number from 0 to ${max}, got "${value}".`);
  return v;
};

export const SERVER = ['--import', 'tsx', 'packages/server/src/main.ts'];
export const VITE = ['--import', pathToFileURL(join(root, 'scripts', 'die-with-parent.mjs')).href, join(root, 'node_modules', 'vite', 'bin', 'vite.js')];

export const START_SECONDS = 90;

/** Passes text on line by line, except for messages that begin like `mute` and the stack traces that belong to them. */
export function filtered(to, mute) {
  let rest = '', silent = false;
  const line = (l) => {
    silent = mute.test(l) || (silent && /^(\s|\w*Error\b|$)/.test(l));
    if (!silent) to.write(`${l}\n`);
  };
  return {
    take(chunk) { const lines = (rest + chunk).split(/\r?\n/); rest = lines.pop(); lines.forEach(line); },
    end() { if (rest) line(rest); rest = ''; },
  };
}
/** Vite reports every browser tab that is closed as a failure of its connection to the game server. */
export const VITE_NOISE = /\[vite\].* proxy (socket )?error/;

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
     * `mute`: only errors are shown, and not the ones that begin like this. `ends`: it is all there is, and its end is ours,
     * with the same code: whoever has started us decides by that whether to start us again.
     */
    start(name, args, { cwd = root, env = {}, mute = null, patient = 3000, ends = false } = {}) {
      const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', mute ? 'ignore' : 'inherit', mute ? 'pipe' : 'inherit', 'ipc'] });
      if (mute) {
        const errors = filtered(process.stderr, mute);
        child.stderr.setEncoding('utf8').on('data', errors.take).on('end', errors.end);
      }
      children.push({ child, patient });
      child.once('error', (err) => { console.error(`[${tag}] could not start the ${name}: ${err.message}`); sup.stop(1); });
      child.once('exit', (code, signal) => {
        if (stopping) return;
        if (ends && signal === null) { void sup.stop(code); return; }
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
    /** Resolves to true once the address answers, false if it takes too long. The first start on a machine with a virus scanner can be slow. */
    async ready(url, seconds = START_SECONDS) {
      for (const until = Date.now() + seconds * 1000; Date.now() < until && !stopping;) {
        try { if ((await fetch(url)).ok) return true; } catch { /* not up yet */ }
        await sleep(200);
      }
      return false;
    },
  };
  // SIGHUP: the console window was closed. SIGBREAK: Ctrl+Break on Windows.
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(sig, () => void sup.stop(0));
  // The way in for a program that has started us, because on Windows signals only come from the console.
  if (process.send) {
    process.on('message', (m) => { if (m === 'shutdown') void sup.stop(0); });
    process.on('disconnect', () => void sup.stop(0));
  }
  return sup;
}

/** Run a script of ours to its end. Resolves to the exit code. */
export const runNode = (args, env = {}) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, args, { cwd: root, env: { ...process.env, ...env }, stdio: ['ignore', 'inherit', 'inherit'] });
  child.once('error', reject);
  child.once('exit', (code) => resolve(code ?? 1));
});
