#!/usr/bin/env node
/**
 * `npm run dev`: the whole game in one command: database, migrations, server, client.
 *
 * The database is, in this order:
 *   1. a PostgreSQL that is embedded in this project:  npm run dev:embedded
 *   2. the one in DATABASE_URL (environment or .env)
 *   3. the one in docker-compose.yml, if Docker is running
 *   4. the embedded one again, if it was used before and there is no Docker
 * There is no fifth way: without a database nothing would be saved, so nothing starts.
 *
 *   npm run dev -- --port=5200 --server-port=8900
 *
 * Anything wrong? `npm run doctor` looks at everything and says what to do.
 */
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { dockerState, startDocker } from './docker-postgres.mjs';
import { embeddedState, startEmbedded } from './embedded-postgres.mjs';
import { preflight } from './preflight.mjs';
import { SERVER, START_SECONDS, VITE, VITE_NOISE, createSupervisor, failer, keptByNpm, needPorts, root, runNode, wholeNumber } from './run-lib.mjs';
import { whatIsTried } from './tried.mjs';

const fail = failer('dev');
const say = (line) => console.log(`[dev] ${line}`);
preflight(fail);

const USAGE = 'npm run dev -- [--embedded] [--port=<client port>] [--server-port=<game port>] [--one-world]';
let opts;
try {
  opts = parseArgs({ options: { embedded: { type: 'boolean' }, port: { type: 'string' }, 'server-port': { type: 'string' }, 'one-world': { type: 'boolean' }, help: { type: 'boolean', default: false } } }).values;
} catch (err) { fail(`${err.message}\n${USAGE}`); }
if (opts.help) { console.log(USAGE); process.exit(0); }

const wantsEmbedded = opts.embedded ?? keptByNpm('embedded') === 'true';
// Both worlds, unless somebody has little memory to spare: npm run dev -- --one-world
const secondWorld = opts['one-world'] || keptByNpm('one-world') !== undefined ? '0' : process.env.SECOND_WORLD || '1';
const trying = whatIsTried();
const clientPort = wholeNumber(opts.port ?? keptByNpm('port') ?? '5173', '--port', 65535, fail);
const serverPort = wholeNumber(opts['server-port'] ?? keptByNpm('server-port') ?? (process.env.PORT || '8787'), '--server-port', 65535, fail);
await needPorts([[serverPort, 'server-port', 'game server'], [clientPort, 'port', 'client']], `npm run dev${wantsEmbedded ? ':embedded' : ''}`, fail);

const HELP = {
  missing: 'Docker was not found',
  stopped: 'Docker is installed, but it is not running',
};
const instructions = (state) => `No database: DATABASE_URL is not set, and ${HELP[state]}. Pick one:

  1. No installation needed. Downloads PostgreSQL into this folder, once:
       npm run dev:embedded

  2. ${state === 'stopped' ? 'Start Docker Desktop, wait until it says it is running, then:' : 'Install Docker Desktop (https://www.docker.com/products/docker-desktop), start it, then:'}
       npm run dev

  3. Use a PostgreSQL you already have: copy .env.example to .env and set DATABASE_URL in it, then:
       npm run dev

  Just want to try the combat, without saving anything?
       npm run sandbox`;

const embedded = async () => ({ ...(await startEmbedded(say)), embedded: true });

async function findDatabase() {
  if (wantsEmbedded) return embedded();
  if (process.env.DATABASE_URL) return { url: process.env.DATABASE_URL, started: false, stop: null };
  const state = dockerState();
  if (state === 'missing' && embeddedState().created) {
    say('There is no Docker here, so this uses the embedded database of last time.');
    return embedded();
  }
  if (state !== 'ready') fail(instructions(state));
  say('Starting PostgreSQL in Docker...');
  return startDocker();
}

// Signals are handled from here on, so that whatever has been started is also stopped.
const sup = createSupervisor('dev');
let db;
try { db = await findDatabase(); } catch (err) { fail(err.message); }
if (db.started) sup.after(async () => { say('Stopping the database...'); await db.stop(); });
else if (db.stop) say(`The database was already running and will be left running (npm run db:down${db.embedded ? ' -- --embedded' : ''} stops it).`);

if (!sup.stopping) {
  const code = await runNode(['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { DATABASE_URL: db.url });
  if (code !== 0) await sup.stop(code);
}
if (!sup.stopping) {
  const adminToken = process.env.ADMIN_TOKEN || randomBytes(24).toString('base64url');
  sup.start('game server', SERVER, { env: { PORT: String(serverPort), DATABASE_URL: db.url, ADMIN_TOKEN: adminToken, SECOND_WORLD: secondWorld, ...trying }, patient: 20_000 });
  // Keys are for the game server alone.
  sup.start('client', VITE, { cwd: join(root, 'packages', 'client'), env: { ...trying, PORT: String(serverPort), CLIENT_PORT: String(clientPort), OPENAI_API_KEY: '', ADMIN_TOKEN: '' }, mute: VITE_NOISE });
  const slow = setTimeout(() => say('Still starting. The first time takes longest.'), 12_000);
  const up = (await Promise.all([sup.ready(`http://127.0.0.1:${serverPort}/api/health`), sup.ready(`http://127.0.0.1:${clientPort}/`)])).every(Boolean);
  // The second world is up a few seconds after the first. Whoever chooses it earlier sees a page that keeps knocking.
  if (up && secondWorld !== '0' && !(await sup.ready(`http://127.0.0.1:${serverPort}/frontline/api/config`, 45)) && !sup.stopping) say('The second world is not up yet. The first one can be played; the page of the second lets you in as soon as it is there.');
  clearTimeout(slow);
  if (!sup.stopping) {
    if (!up) { console.error(`[dev] did not come up within ${START_SECONDS} seconds. \`npm run doctor\` may know why.`); void sup.stop(1); }
    else console.log(`
  Frontier is ready. Open this in your browser:

    http://127.0.0.1:${clientPort}/

  Game master dashboard (the link contains the key, so do not share it):

    http://127.0.0.1:${clientPort}/admin.html#token=${encodeURIComponent(adminToken)}

  Characters are saved. Press Ctrl+C here to stop everything.
`);
  }
}
