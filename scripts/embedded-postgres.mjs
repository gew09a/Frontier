/**
 * A real PostgreSQL 16 without Docker, for development. The binaries come from the npm package
 * @embedded-postgres/<platform>-<arch>. They are downloaded once, on request, into .pgdata/, which
 * is also where the data lives; the game itself does not depend on any of this.
 *
 * It is a normal server started with PostgreSQL's own pg_ctl. That matters on Windows, where
 * pg_ctl also takes away administrator rights, with which PostgreSQL refuses to run.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { npmCli, portState, root, sleep } from './run-lib.mjs';
import { bringRuntime, lacksRuntime } from './windows-needs.mjs';

/** Exact version, so everybody runs the same thing. The package marks all its releases as beta; the PostgreSQL inside is a regular 16.15. */
export const PG_VERSION = '16.15.0-beta.19';
const DEFAULT_PORT = 54329;
const USER = 'frontier', PASSWORD = 'frontier', DATABASE = 'frontier';
const WINDOWS = process.platform === 'win32';

// Worked out when needed: .env is read after this file.
const home = () => resolve(root, process.env.EMBEDDED_PG_DIR || '.pgdata');
// The version for friends (scripts/pack) brings the program along, apart from the data.
const brought = () => process.env.EMBEDDED_PG_TOOL || null;
const tool = () => brought() ?? join(home(), 'tool'), data = () => join(home(), 'data'), log = () => join(home(), 'postgres.log');
const wantedPort = () => Number(process.env.EMBEDDED_PG_PORT || DEFAULT_PORT);

/** Windows virus scanners like to hold on to new files for a moment. */
const PATIENTLY = { recursive: true, force: true, maxRetries: 10, retryDelay: 200 };

/** Something the person at the keyboard can act on. */
export class EmbeddedError extends Error {}

function packageName() {
  const os = { win32: 'windows', darwin: 'darwin', linux: 'linux' }[process.platform];
  // Windows on ARM runs x64 programs, and there is no ARM build for it.
  const arch = WINDOWS ? 'x64' : process.arch;
  if (!os || !['x64', 'arm64', 'arm', 'ia32', 'ppc64'].includes(arch) || (os === 'darwin' && !['x64', 'arm64'].includes(arch))) {
    throw new EmbeddedError(`There is no embedded PostgreSQL for ${process.platform}-${process.arch}. Use Docker, or set DATABASE_URL.`);
  }
  return `@embedded-postgres/${os}-${arch}`;
}
const native = () => join(tool(), 'node_modules', ...packageName().split('/'), 'native');
const bin = (name) => join(native(), 'bin', WINDOWS ? `${name}.exe` : name);

/**
 * `quiet` output is collected for error messages. Without a console of its own (windowsHide), the
 * program and everything it starts would share ours, and Ctrl+C would stop the database before the
 * game server had saved. Waits for 'exit', not 'close': the database keeps inherited pipes open.
 */
function run(file, args, { quiet = true, env = {} } = {}) {
  return new Promise((done, reject) => {
    const child = spawn(file, args, { cwd: home(), env: { ...process.env, ...env }, windowsHide: true, stdio: quiet === 'none' ? 'ignore' : quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
    let output = '';
    child.stdout?.on('data', (d) => { output += d; });
    child.stderr?.on('data', (d) => { output += d; });
    child.once('error', reject);
    child.once('exit', (code) => setTimeout(() => done({ code: code ?? 1, output }), 20));
  });
}

function explain(what, { code, output }) {
  if (lacksRuntime(code)) {
    return new EmbeddedError(`${what}: Windows is missing the Microsoft Visual C++ runtime. Install https://aka.ms/vs/17/release/vc_redist.x64.exe and try again.`);
  }
  return new EmbeddedError(`${what} (exit code ${code}).\n${output.trim().split(/\r?\n/).slice(-15).join('\n')}`);
}

async function install(say) {
  if (brought()) {
    if (!existsSync(bin('postgres'))) throw new EmbeddedError('Some files of the game are missing. Unpack the whole zip file again, into a new folder.');
    return;
  }
  const marker = join(tool(), 'installed.txt');
  const wanted = `${packageName()}@${PG_VERSION}`;
  if (existsSync(bin('postgres')) && (await readFile(marker, 'utf8').catch(() => '')) === wanted) return;
  say(`Downloading PostgreSQL 16 (${wanted}, up to 115 MB on disk), only this once...`);
  const npm = npmCli();
  if (!npm) throw new EmbeddedError('npm was not found next to Node. Start this through npm: npm run dev:embedded');
  await rm(tool(), PATIENTLY);
  await mkdir(tool(), { recursive: true });
  // Its own package.json makes this folder a project of its own, outside of ours.
  await writeFile(join(tool(), 'package.json'), '{ "name": "frontier-embedded-postgres", "private": true }\n');
  const platform = WINDOWS && process.arch !== 'x64' ? ['--cpu=x64'] : [];
  const code = (await run(process.execPath, [npm, 'install', '--prefix', tool(), '--no-audit', '--no-fund', '--save-exact', '--workspaces=false', ...platform, wanted], { quiet: false })).code;
  if (code !== 0 || !existsSync(bin('postgres'))) throw new EmbeddedError('The download of PostgreSQL failed. Check the connection and try again, or use Docker.');
  await linkLibraries();
  await writeFile(marker, wanted);
}

/** npm packages cannot contain symbolic links. The package's own install script makes them, unless scripts are switched off in npm. */
async function linkLibraries() {
  const list = JSON.parse(await readFile(join(native(), 'pg-symlinks.json'), 'utf8').catch(() => '[]'));
  const base = dirname(native());
  for (const { source, target } of list) {
    const [from, to] = [join(base, source), join(base, target)];
    if (!existsSync(to)) await symlink(from, to).catch(() => {});
  }
}

/** The package does not include Microsoft's runtime, and not every Windows has it. */
async function haveRuntime(say) {
  if (!WINDOWS) return;
  const tried = await run(bin('postgres'), ['--version']);
  if (lacksRuntime(tried.code) && await bringRuntime(home(), say) && !lacksRuntime((await run(bin('postgres'), ['--version'])).code)) return;
  if (tried.code !== 0) throw explain('PostgreSQL could not be started', tried);
}

async function createCluster(say) {
  if (existsSync(join(data(), 'PG_VERSION'))) return;
  say(`Creating the database in ${home()} ...`);
  const fresh = join(home(), 'data.new'), password = join(home(), 'password.tmp');
  await rm(fresh, PATIENTLY);
  await writeFile(password, `${PASSWORD}\n`, { mode: 0o600 });
  try {
    // The C locale exists everywhere, so the database behaves the same on every machine.
    const r = await run(bin('initdb'), ['-D', fresh, '-U', USER, `--pwfile=${password}`, '-A', 'scram-sha-256', '-E', 'UTF8', '--locale=C', '--no-instructions']);
    if (r.code !== 0) throw explain('PostgreSQL could not create its database', r);
    await writeFile(join(fresh, 'postgresql.conf'), "\n# Added by scripts/embedded-postgres.mjs, which writes that file at every start.\ninclude_if_exists = 'frontier.conf'\n", { flag: 'a' });
  } finally { await rm(password, { force: true }); }
  // Renamed only when complete, so an interrupted first run cannot leave half a database behind.
  for (let i = 1; ; i++) {
    try { await rename(fresh, data()); return; } catch (err) { if (i === 20) throw new EmbeddedError(`Could not move ${fresh} to ${data()}: ${err.message}`); await sleep(250); }
  }
}

const isInstalled = () => { try { return existsSync(bin('postgres')); } catch { return false; } };
/** For `npm run doctor`, and for finding a database that is there already. */
export const embeddedState = () => ({ home: home(), port: wantedPort(), installed: isInstalled(), created: existsSync(join(data(), 'PG_VERSION')) });

const isRunning = async () => existsSync(join(data(), 'PG_VERSION')) && existsSync(bin('pg_ctl')) && (await run(bin('pg_ctl'), ['status', '-D', data()])).code === 0;
const urlFor = (port, database = DATABASE) => `postgres://${USER}:${PASSWORD}@127.0.0.1:${port}/${database}`;

/** Starts it, installing and creating whatever is missing. `started` is false when it was already running. */
export async function startEmbedded(say = console.log) {
  if (process.getuid?.() === 0) throw new EmbeddedError('PostgreSQL refuses to run as root. Run this as a normal user, use Docker, or set DATABASE_URL.');
  if (/[\\/](OneDrive|Dropbox)/i.test(home())) say(`Note: ${home()} is inside a synchronised folder, which can damage a database. Set EMBEDDED_PG_DIR in .env to a folder outside of it.`);
  await mkdir(home(), { recursive: true });
  await install(say);
  await haveRuntime(say);
  await createCluster(say);

  if (await isRunning()) {
    const port = Number((await readFile(join(data(), 'postmaster.pid'), 'utf8')).split(/\r?\n/)[3]);
    return { url: urlFor(port), started: false, stop: stopEmbedded };
  }
  const port = wantedPort();
  const state = await portState(port);
  if (state !== 'free') throw new EmbeddedError(`Port ${port} (database) ${state === 'busy' ? 'is already in use' : 'is reserved by Windows'}. Set EMBEDDED_PG_PORT in .env to another one, for example ${port + 10}.`);
  // This machine only, and TCP only: there is no path for a socket that is right on every system.
  await writeFile(join(data(), 'frontier.conf'), `listen_addresses = '127.0.0.1'\nport = ${port}\nunix_socket_directories = ''\nlogging_collector = off\n`);
  // Truncated at every start: it is for finding out why this start failed.
  await writeFile(log(), '');
  const r = await run(bin('pg_ctl'), ['start', '-D', data(), '-l', log(), '-w', '-t', '60'], { quiet: 'none' });
  if (r.code !== 0) throw explain('PostgreSQL did not start', { code: r.code, output: await readFile(log(), 'utf8').catch(() => '') });
  try { await createDatabase(port); } catch (err) { await stopEmbedded(); throw new EmbeddedError(`PostgreSQL started but could not be used: ${err.message}`); }
  return { url: urlFor(port), started: true, stop: stopEmbedded };
}

async function createDatabase(port) {
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString: urlFor(port, 'postgres') });
  await client.connect();
  try {
    const { rowCount } = await client.query('select 1 from pg_database where datname = $1', [DATABASE]);
    if (rowCount === 0) await client.query(`create database ${DATABASE}`);
  } finally { await client.end(); }
}

/** "fast": disconnects whoever is left and writes everything to disk. Resolves to false when it was not running. */
export async function stopEmbedded() {
  if (!(await isRunning())) return false;
  const r = await run(bin('pg_ctl'), ['stop', '-D', data(), '-m', 'fast', '-w', '-t', '60']);
  if (r.code !== 0) throw explain('PostgreSQL did not stop', r);
  return true;
}

/** Deletes all data, keeps the downloaded program. */
export async function resetEmbedded() {
  await stopEmbedded();
  await rm(data(), PATIENTLY);
}
