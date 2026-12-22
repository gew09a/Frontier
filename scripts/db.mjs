#!/usr/bin/env node
/**
 * `npm run db:up`, `db:down`, `db:reset`: the development database on its own.
 * Uses Docker, or the embedded PostgreSQL with `-- --embedded`. Never touches the database in DATABASE_URL.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { dockerState, resetDocker, startDocker, stopDocker } from './docker-postgres.mjs';
import { resetEmbedded, startEmbedded, stopEmbedded } from './embedded-postgres.mjs';
import { failer, root } from './run-lib.mjs';

const fail = failer('db');
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
const [command, ...flags] = process.argv.slice(2);
const unknown = flags.find((f) => !['--embedded', '--yes'].includes(f));
if (!['up', 'down', 'reset'].includes(command) || unknown) fail(`${unknown ? `Unknown option ${unknown}. ` : ''}Usage: npm run db:up | db:down | db:reset [-- --embedded] [--yes]`);

const embedded = flags.includes('--embedded');
const where = embedded ? 'the embedded database in .pgdata/' : 'the database in the Docker volume of docker-compose.yml';
if (!embedded) {
  const state = dockerState();
  if (state !== 'ready') fail(`Docker ${state === 'missing' ? 'was not found' : 'is installed, but it is not running'}. Without Docker: npm run db:${command} -- --embedded`);
}

try {
  if (command === 'up') {
    const db = await (embedded ? startEmbedded() : startDocker());
    console.log(`[db] ${db.started ? 'started' : 'was already running'}: ${db.url}`);
  } else if (command === 'down') {
    const stopped = await (embedded ? stopEmbedded() : stopDocker());
    console.log(stopped === false ? '[db] was not running' : '[db] stopped, all data is kept');
  } else {
    if (!flags.includes('--yes')) fail(`This deletes ${where}: every account and every character. If that is what you want:\n  npm run db:reset -- ${embedded ? '--embedded ' : ''}--yes`);
    await (embedded ? resetEmbedded() : resetDocker());
    console.log('[db] deleted. The next `npm run dev` starts with an empty one.');
  }
} catch (err) { fail(err.message); }
