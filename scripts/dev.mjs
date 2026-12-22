#!/usr/bin/env node
/**
 * `npm run dev`: the whole game in one command: database, migrations, server, client.
 *
 * The database is, in this order:
 *   1. a PostgreSQL that is embedded in this project:  npm run dev -- --embedded
 *   2. the one in DATABASE_URL (environment or .env)
 *   3. the one in docker-compose.yml, if Docker is running
 * There is no fourth way: without a database nothing would be saved, so nothing starts.
 *
 *   npm run dev -- --port=5200 --server-port=8900
 */
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { dockerState, startDocker } from './docker-postgres.mjs';
import { startEmbedded } from './embedded-postgres.mjs';
import { SERVER, VITE, createSupervisor, failer, isFree, root, runNode, wholeNumber } from './run-lib.mjs';

const fail = failer('dev');
const say = (line) => console.log(`[dev] ${line}`);
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));

const USAGE = 'npm run dev -- [--embedded] [--port=<client port>] [--server-port=<game port>]';
let opts;
try {
  opts = parseArgs({
    options: { embedded: { type: 'boolean', default: false }, port: { type: 'string', default: '5173' }, 'server-port': { type: 'string', default: process.env.PORT || '8787' }, help: { type: 'boolean', default: false } },
  }).values;
} catch (err) { fail(`${err.message}\n${USAGE}`); }
if (opts.help) { console.log(USAGE); process.exit(0); }

const clientPort = wholeNumber(opts.port, '--port', 65535, fail), serverPort = wholeNumber(opts['server-port'], '--server-port', 65535, fail);
for (const [port, flag, what] of [[serverPort, 'server-port', 'game server'], [clientPort, 'port', 'client']]) {
  if (!(await isFree(port))) fail(`Port ${port} (${what}) is already in use. Is the game running already? Stop it, or pass --${flag}=<other port>.`);
}

const HELP = {
  missing: 'Docker was not found',
  stopped: 'Docker is installed, but it is not running',
};
const instructions = (state) => `No database: DATABASE_URL is not set, and ${HELP[state]}. Pick one:

  1. No installation needed. Downloads PostgreSQL into this folder, once:
       npm run dev -- --embedded

  2. ${state === 'stopped' ? 'Start Docker Desktop, wait until it says it is running, then:' : 'Install Docker Desktop (https://www.docker.com/products/docker-desktop), start it, then:'}
       npm run dev

  3. Use a PostgreSQL you already have: copy .env.example to .env and set DATABASE_URL in it, then:
       npm run dev

  Just want to try the combat, without saving anything?
       npm run sandbox`;

async function findDatabase() {
  if (opts.embedded) return startEmbedded(say);
  if (process.env.DATABASE_URL) return { url: process.env.DATABASE_URL, started: false, stop: null };
  const state = dockerState();
  if (state !== 'ready') fail(instructions(state));
  say('Starting PostgreSQL in Docker...');
  return startDocker();
}

// Signals are handled from here on, so that whatever has been started is also stopped.
const sup = createSupervisor('dev');
let db;
try { db = await findDatabase(); } catch (err) { fail(err.message); }
if (db.started) sup.after(async () => { say('Stopping the database...'); await db.stop(); });
else if (db.stop) say(`The database was already running and will be left running (npm run db:down${opts.embedded ? ' -- --embedded' : ''} stops it).`);

if (!sup.stopping) {
  const code = await runNode(['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { DATABASE_URL: db.url });
  if (code !== 0) await sup.stop(code);
}
if (!sup.stopping) {
  const adminToken = process.env.ADMIN_TOKEN || randomBytes(24).toString('base64url');
  sup.start('game server', SERVER, { env: { PORT: String(serverPort), DATABASE_URL: db.url, ADMIN_TOKEN: adminToken }, patient: 20_000 });
  // Keys are for the game server alone.
  sup.start('client', VITE, { cwd: join(root, 'packages', 'client'), env: { PORT: String(serverPort), CLIENT_PORT: String(clientPort), OPENAI_API_KEY: '', ADMIN_TOKEN: '' }, quiet: true });
  const up = (await Promise.all([sup.ready(`http://127.0.0.1:${serverPort}/api/health`), sup.ready(`http://127.0.0.1:${clientPort}/`)])).every(Boolean);
  if (!sup.stopping) {
    if (!up) { console.error('[dev] did not come up within 30 seconds.'); void sup.stop(1); }
    else console.log(`\n  Frontier is ready\n\n    http://127.0.0.1:${clientPort}/\n\n  Game master dashboard (the link contains the key; do not share it)\n\n    http://127.0.0.1:${clientPort}/admin.html#token=${encodeURIComponent(adminToken)}\n\n  Characters are saved. Press Ctrl+C to stop.\n`);
  }
}
