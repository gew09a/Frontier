#!/usr/bin/env node
/**
 * `npm run db:up`, `db:down`, `db:reset`: the development database on its own.
 * Uses Docker, or the embedded PostgreSQL with `-- --embedded`. Never touches the database in DATABASE_URL.
 */
import { createInterface } from 'node:readline/promises';
import { dockerState, resetDocker, startDocker, stopDocker } from './docker-postgres.mjs';
import { resetEmbedded, startEmbedded, stopEmbedded } from './embedded-postgres.mjs';
import { preflight } from './preflight.mjs';
import { failer, keptByNpm } from './run-lib.mjs';

const fail = failer('db');
preflight(fail);
const [command, ...flags] = process.argv.slice(2);
const unknown = flags.find((f) => !['--embedded', '--yes'].includes(f));
if (!['up', 'down', 'reset'].includes(command) || unknown) fail(`${unknown ? `Unknown option ${unknown}. ` : ''}Usage: npm run db:up | db:down | db:reset [-- --embedded] [--yes]`);

const embedded = flags.includes('--embedded') || keptByNpm('embedded') === 'true';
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
    if (!flags.includes('--yes')) {
      console.log(`This deletes ${where}: every account, every character and the whole world.`);
      // Without somebody at the keyboard only the flag counts.
      if (!process.stdin.isTTY) fail(`If that is what you want:\n  npm run db:reset -- ${embedded ? '--embedded ' : ''}--yes`);
      const ask = createInterface({ input: process.stdin, output: process.stdout });
      const answer = await ask.question('Type "delete" to do it, anything else to keep it: ');
      ask.close();
      if (answer.trim().toLowerCase() !== 'delete') { console.log('[db] nothing was deleted'); process.exit(0); }
    }
    await (embedded ? resetEmbedded() : resetDocker());
    console.log('[db] deleted. The next `npm run dev` starts with an empty one.');
  }
} catch (err) { fail(err.message); }
