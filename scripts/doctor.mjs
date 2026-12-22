#!/usr/bin/env node
/**
 * `npm run doctor`: looks at everything the game needs on this computer and says what to do about
 * what is missing. Changes nothing. Works before `npm install`, and with an old Node.
 */
import { accessSync, constants, existsSync, readdirSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { dockerRunning, dockerState, dockerUrl } from './docker-postgres.mjs';
import { embeddedState } from './embedded-postgres.mjs';
import { loadEnv, nodeProblem, packageProblem } from './preflight.mjs';
import { freePortAfter, portState, root } from './run-lib.mjs';

const WINDOWS = process.platform === 'win32', GB = 1024 ** 3;
let broken = 0;
const line = (mark, what, fix) => { console.log(`${mark}  ${what}`); if (fix) console.log(`        ${fix.replaceAll('\n', '\n        ')}`); };
const ok = (what) => line('  ok  ', what);
const note = (what, fix) => line(' note ', what, fix);
const bad = (what, fix) => { broken++; line(' FIX  ', what, fix); };
const title = (text) => console.log(`\n${text}`);

console.log('Frontier doctor. Nothing is changed, only looked at.');

title('Programs');
const node = nodeProblem();
if (node) bad(node.what, node.fix); else ok(`Node ${process.versions.node} on ${process.platform}-${process.arch}`);
const packages = packageProblem();
if (!packages) ok('all packages are installed'); else if (packages.stale) note(packages.what, packages.fix); else bad(packages.what, packages.fix);

title('Folder');
console.log(`        ${root}`);
try { accessSync(root, constants.W_OK); ok('can be written to'); } catch { bad('cannot be written to', 'Move the project into a folder of your own.'); }
try {
  const { bavail, bsize } = statfsSync(root), free = (bavail * bsize) / GB;
  if (free < 2) note(`only ${free.toFixed(1)} GB free on this disk`, 'Two or more are better: packages, database and test browser together take about one.'); else ok(`${free.toFixed(0)} GB free`);
} catch { /* not every disk tells */ }
if (/[\\/](OneDrive|Dropbox|Google Drive|iCloud)/i.test(root)) note('is inside a synchronised folder: slow, and bad for the embedded database', 'Move the project, for example to C:\\dev\\frontier, or set EMBEDDED_PG_DIR in .env.');
if (WINDOWS && root.length > 100) note(`has a long path (${root.length} characters), and Windows allows 260 in total`, 'Move the project closer to the drive, for example to C:\\dev\\frontier.');
if (WINDOWS && root.startsWith('\\\\')) bad('is on the network or inside WSL', 'Move the project to a local drive.');

title('Settings');
const env = loadEnv();
if (env) bad(env.what, env.fix); else ok(existsSync(join(root, '.env')) ? '.env was read' : 'no .env, so everything is as it comes. That is fine.');
// Whether, never what.
if (process.env.OPENAI_API_KEY) ok(`an OpenAI key is set, so the dungeon master asks ${process.env.OPENAI_MODEL || 'the default model'} (this costs money)`); else ok('no OpenAI key, so the built-in dungeon master is used. That is fine.');

title('Ports');
const game = Number(process.env.PORT || 8787);
for (const [port, flag, what] of [[game, 'server-port', 'game server'], [5173, 'port', 'client']]) {
  const state = await portState(port);
  if (state === 'free') { ok(`${port} (${what}) is free`); continue; }
  const other = `Another one: npm run dev -- --${flag}=${(await freePortAfter(port)) ?? '<port>'}`;
  if (state === 'reserved') { bad(`${port} (${what}) is reserved by Windows, usually for Hyper-V, WSL or Docker`, other); continue; }
  const ours = await fetch(`http://127.0.0.1:${port}/${flag === 'port' ? '' : 'api/health'}`, { signal: AbortSignal.timeout(2000) }).then((r) => r.text(), () => '');
  note(`${port} (${what}) is in use ${/Frontier|"tickMs"/.test(ours) ? 'by Frontier itself: the game is running' : 'by another program'}`, `Close it, if you want to start the game. ${other}`);
}

title('Database');
const docker = dockerState(), embedded = embeddedState();
const places = [];
if (process.env.DATABASE_URL) { ok('DATABASE_URL is set, so `npm run dev` uses that database'); places.push(['DATABASE_URL', process.env.DATABASE_URL]); }
if (docker === 'ready') { const on = dockerRunning(); ok(`Docker is running${on ? ', and so is the database in it' : '. `npm run dev` starts the database in it'}`); if (on) places.push(['Docker', dockerUrl()]); }
else (process.env.DATABASE_URL || embedded.created ? ok : note)(docker === 'missing' ? 'Docker is not installed' : 'Docker is installed, but not running', process.env.DATABASE_URL || embedded.created ? undefined : `${docker === 'missing' ? 'No need to install it' : 'Start Docker Desktop, or do without'}: npm run dev:embedded`);
if (embedded.created) {
  const on = (await portState(embedded.port)) === 'busy';
  ok(`there is an embedded database in ${embedded.home}${on ? ', and it is running' : ''}`);
  if (on) places.push(['embedded', `postgres://frontier:frontier@127.0.0.1:${embedded.port}/frontier`]);
}
if (!embedded.installed && !process.env.DATABASE_URL && docker !== 'ready') {
  const state = await portState(embedded.port);
  if (state === 'free') ok('the embedded database has not been downloaded yet. `npm run dev:embedded` does that, once'); else bad(`port ${embedded.port} (embedded database) is ${state === 'busy' ? 'in use' : 'reserved by Windows'}`, `Set EMBEDDED_PG_PORT in .env, for example to ${embedded.port + 10}.`);
}
if (WINDOWS) {
  const system = join(process.env.SystemRoot || 'C:\\Windows', 'System32'), missing = ['vcruntime140.dll', 'vcruntime140_1.dll', 'msvcp140.dll'].filter((f) => !existsSync(join(system, f)));
  if (missing.length > 0) (docker === 'ready' || process.env.DATABASE_URL ? note : bad)('the Microsoft Visual C++ runtime is missing. The embedded database needs it', 'Install https://aka.ms/vs/17/release/vc_redist.x64.exe'); else ok('the Microsoft Visual C++ runtime is installed');
}
if (!packages || packages.stale) for (const [name, url] of places) await look(name, url);

title('Only for the browser tests');
await browser();

const start = process.env.DATABASE_URL || docker === 'ready' || (docker === 'missing' && embedded.created) ? 'npm run dev' : 'npm run dev:embedded';
console.log(broken === 0 ? `\nReady. Start the game with: ${start}\n` : `\n${broken} thing(s) to fix before the game can start. They are marked FIX.\n`);
process.exitCode = broken === 0 ? 0 : 1;

async function look(name, connectionString) {
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 4000 });
  try {
    await client.connect();
    const version = Number((await client.query('show server_version_num')).rows[0].server_version_num);
    const applied = await client.query('select count(*)::int as n from schema_migrations').then((r) => r.rows[0].n, () => 0);
    const all = readdirSync(join(root, 'packages', 'server', 'migrations')).filter((f) => f.endsWith('.sql')).length;
    if (version < 160000) note(`${name}: PostgreSQL ${Math.floor(version / 10000)} answers. The game is tested with 16`);
    else ok(`${name}: PostgreSQL ${Math.floor(version / 10000)} answers`);
    if (applied > all) bad(`${name}: the database is newer than this copy of the game`, 'Update the project, or use another database.');
    else ok(`${name}: ${applied === all ? 'the tables are up to date' : `${all - applied} migration(s) to go, which \`npm run dev\` does by itself`}`);
    const { rows: [n] } = applied > 0 ? await client.query('select count(*)::int as n from characters where deleted_at is null') : { rows: [{ n: 0 }] };
    ok(`${name}: ${n.n} character(s) saved`);
  } catch (err) {
    // Never the address: it has a password in it.
    (name === 'DATABASE_URL' ? bad : note)(`${name}: the database does not answer (${err.code || err.message || 'no reason given'})`, name === 'DATABASE_URL' ? 'Check DATABASE_URL in .env, and whether that PostgreSQL is running.' : undefined);
  } finally { await client.end().catch(() => {}); }
}

async function browser() {
  if (packages && !packages.stale) { note('not looked at: the packages are missing'); return; }
  const { chromium } = await import('@playwright/test');
  const path = process.env.CHROMIUM_PATH || chromium.executablePath();
  if (existsSync(path)) ok('the test browser is installed'); else note('the test browser is not installed', 'npx playwright install chromium');
}
