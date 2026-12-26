/**
 * What "Play Frontier.bat" starts in the version for friends: a database, the game server and the browser.
 * Bundled into app/launch.mjs by scripts/pack.mjs. Nothing here is needed for development.
 *
 * The world is kept in the user's own folder and not next to the game, so a newer zip goes on with
 * the characters of the old one. Everything listens on this computer only.
 */
import { spawn } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { arch, constants, cpus, homedir, release, setPriority, totalmem, userInfo, version } from 'node:os';
import { dirname, join } from 'node:path';
import { startEmbedded, stopEmbedded } from '../embedded-postgres.mjs';
import { freePortAfter, isFree, root, sleep } from '../run-lib.mjs';
import { againAsAdministrator, isRefused } from '../windows-needs.mjs';
import { otherWindow } from './door.mjs';

const WINDOWS = process.platform === 'win32';
/** Not the ports of a developer's copy, which may be running on the same computer. */
const GAME_PORT = 8790, DATABASE_PORT = 54340;
/** The first start on a slow disk with a virus scanner takes its time. */
const PATIENCE_S = 180;

/** Where the world lives: where Windows says that this user's programs keep their things, or where they really are, if somebody else's name stands there. */
const homes = process.env.FRONTIER_DATA ? [process.env.FRONTIER_DATA] : WINDOWS ? [...new Set([process.env.LOCALAPPDATA, join(homedir(), 'AppData', 'Local'), join(userInfo().homedir, 'AppData', 'Local')].filter(Boolean).map((d) => join(d, 'Frontier')))] : [join(homedir(), '.frontier')];
const writable = async (dir) => { const f = join(dir, `try-${process.pid}.tmp`); try { await mkdir(dir, { recursive: true }); await writeFile(f, ''); await rm(f, { force: true }); return true; } catch { return false; } };
let home = homes[0];
for (const dir of homes) if (await writable(dir)) { home = dir; break; }
const running = join(home, 'running.json'), log = join(home, 'game.log');
/** Where "Play Frontier" lies. */
const folder = dirname(root.replace(/[\\/]$/, ''));
const say = (line) => console.log(`  ${line}`);
const address = (port) => `http://127.0.0.1:${port}/`;
const alive = async (port) => { try { return (await fetch(`${address(port)}api/health`, { signal: AbortSignal.timeout(2000) })).ok; } catch { return false; } };

function openBrowser(url) {
  if (process.env.FRONTIER_NO_BROWSER) return;
  const [file, args] = WINDOWS ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(file, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

let server = null, stopping = false;
/** Where the game is to be had, as soon as it is. */
let open = null;

/** Saves everybody, then stops the database. Also the database of a last time that was cut off. */
async function stop(code, goodbye = 'Everything is saved. Good night.') {
  if (stopping) return;
  stopping = true;
  if (server && server.exitCode === null && server.signalCode === null) {
    say('Saving the world...');
    const gone = new Promise((done) => { server.once('exit', done); });
    if (server.connected) server.send('shutdown', () => {}); else server.kill('SIGTERM');
    await Promise.race([gone, sleep(20_000).then(() => server.kill('SIGKILL'))]);
  }
  await writeFile(running, '{}').catch(() => {});
  try { await stopEmbedded(); } catch (err) { say(err.message); code ||= 1; }
  if (code === 0) say(goodbye);
  process.exit(code);
}
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(sig, () => void stop(0));

/** What went wrong and on what kind of computer, in one file beside the game that a friend can send back. Nothing personal is in it but the name of his folder. */
async function report(what) {
  const tail = async (file) => (await readFile(file, 'utf8').catch(() => '(none)')).split(/\r?\n/).slice(-60).join('\n');
  const text = `Frontier did not start.\n\n${what}\n\nGame: ${(await readFile(join(root, 'version.txt'), 'utf8').catch(() => 'unknown')).trim()}\nSystem: ${version()} ${release()} ${arch()} (${process.env.PROCESSOR_ARCHITEW6432 || process.env.PROCESSOR_ARCHITECTURE || ''}), Node ${process.version}, ${Math.round(totalmem() / 2 ** 30)} GB, ${cpus()[0]?.model ?? ''}\nFolder: ${root}\nWorld: ${home}\n\n--- game.log\n${await tail(log)}\n\n--- postgres.log\n${await tail(join(home, 'postgres.log'))}\n`;
  // Beside "Play Frontier"; where the game may not write there, beside the world.
  for (const dir of [folder, home]) { const file = join(dir, 'problem.txt'); if (await writeFile(file, text.replace(/\r?\n/g, WINDOWS ? '\r\n' : '\n')).then(() => true, () => false)) return file; }
  return log;
}

let troubled = false;
async function trouble(what) {
  if (troubled || stopping) return;
  troubled = true;
  const said = await Promise.all([log, join(home, 'postgres.log')].map((f) => readFile(f, 'utf8').catch(() => '')));
  if (isRefused([what, ...said].join('\n')) && await againAsAdministrator(join(folder, 'Play Frontier.bat'), folder, say)) return stop(0, 'It goes on in the new window.');
  const file = await report(what);
  console.error(`\n  The game could not start:\n\n    ${what.split('\n').join('\n    ')}\n\n  Please send this file to whoever gave you the game:\n\n    ${file}\n`);
  await stop(1);
}

async function main() {
  console.log('\n  FRONTIER\n');
  await mkdir(home, { recursive: true });

  const other = await otherWindow(home, () => ({ port: open, stopping }), { onWait: () => say('The other window is still saving. One moment...') });
  if (other) {
    say(other.port ? 'The game is already running in another window. Opening it in the browser.' : 'The game is already starting in another window. That one opens the browser as soon as it is ready.');
    if (other.port) openBrowser(address(other.port));
    await sleep(other.port ? 4000 : 8000);
    return process.exit(0);
  }
  // The same for a version from before there was a door.
  const last = await readFile(running, 'utf8').then(JSON.parse).catch(() => ({}));
  if (last.port && await alive(last.port)) {
    say('The game is already running in another window. Opening it in the browser.');
    openBrowser(address(last.port));
    await sleep(4000);
    return process.exit(0);
  }

  say('Starting. The first time takes up to a minute...');
  const port = await isFree(GAME_PORT) ? GAME_PORT : await freePortAfter(GAME_PORT);
  const dbPort = await isFree(DATABASE_PORT) ? DATABASE_PORT : await freePortAfter(DATABASE_PORT);
  if (!port || !dbPort) return trouble('no free port was found on this computer.');
  process.env.EMBEDDED_PG_DIR = home;
  process.env.EMBEDDED_PG_TOOL = join(root, 'postgres');
  process.env.EMBEDDED_PG_PORT = String(dbPort);
  const db = await startEmbedded(say);

  // Into a file: a click into a Windows console stops everything that writes to it, and this must never stop.
  const out = openSync(log, 'w');
  server = spawn(process.execPath, ['server.mjs'], {
    cwd: root, windowsHide: true, stdio: ['ignore', out, out, 'ipc'],
    env: {
      ...process.env, NODE_ENV: 'production', NODE_OPTIONS: '', HOST: '127.0.0.1', PORT: String(port), DATABASE_URL: db.url, AUTO_MIGRATE: '1',
      // One player, one computer: whoever was closed by force must not keep the next start waiting.
      WAIT_FOR_WORLD: '0',
      // The world ages as it does in development: a day in an hour. And one person may register as often as he likes.
      GAME_DAYS_PER_REAL_HOUR: '1', RATE_LIMIT_SCALE: '10', DM_EVERY_DAYS: '0',
      // Whatever this computer has set for other programs is none of the game's business.
      DEV_COMMANDS: '0', ADMIN_TOKEN: '', OPENAI_API_KEY: '', START_ZONE: '', TRUST_PROXY: '', SIM_LATENCY_MS: '', SIM_JITTER_MS: '', REQUIRE_PERSISTENCE: '1',
    },
  });
  closeSync(out);
  // Windows gives the picture of a browser more right to the processor than us. Where a browser paints without a graphics card it takes
  // all of it, and the world stands still for seconds. The server needs little, but that little in time.
  if (WINDOWS) try { setPriority(server.pid, constants.priority.PRIORITY_HIGH); } catch { /* then as it is */ }
  server.once('error', (err) => void trouble(err.message));
  server.once('exit', async (code) => {
    if (stopping) return;
    const end = (await readFile(log, 'utf8').catch(() => '')).trim().split(/\r?\n/).slice(-6).join('\n    ');
    void trouble(`the game server stopped (${code}).\n\n    ${end}`);
  });

  for (const until = Date.now() + PATIENCE_S * 1000; !stopping && !(await alive(port));) {
    if (Date.now() > until) return trouble(`the game server did not answer within ${PATIENCE_S} seconds.`);
    await sleep(300);
  }
  if (stopping) return;
  open = port;
  await writeFile(running, JSON.stringify({ port }));
  openBrowser(address(port));
  console.log(`
  The game is running. If no browser has opened, go to:

    ${address(port)}

  Leave this window open while you play. To stop, press Ctrl+C here,
  or close the window. Your characters are saved in
    ${home}
`);
}
main().catch((err) => trouble(err?.message ?? String(err)));
