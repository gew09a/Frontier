#!/usr/bin/env node
/**
 * `npm start`: the game the way players would get it. One server, on one port, that also serves the
 * built client; no dev commands, no Vite. Settings come from .env or the environment (.env.example).
 *
 * It runs what `npm run build` has made of the server, in this very process. Where that is missing or older
 * than the sources, the sources themselves run in a second process, through a loader.
 *
 *   npm run build
 *   npm start
 *
 * PROVING=1: nothing but the Proving Ground, as a server of its own. Nothing is saved there, and it takes no database.
 */
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { preflight } from './preflight.mjs';
import { changedSince } from './bundle.mjs';
import { SERVER, createSupervisor, failer, portState, root, wholeNumber } from './run-lib.mjs';

const fail = failer('start');
preflight(fail);
if (!existsSync(join(root, 'packages', 'client', 'dist', 'index.html'))) fail('The client has not been built yet. Run: npm run build');
if (['1', 'true', 'on', 'yes'].includes(process.env.PROVING ?? '')) Object.assign(process.env, { WORLD: 'frontline', SECOND_WORLD: '0' });
else if (!process.env.DATABASE_URL) fail('DATABASE_URL is not set. Production uses a database that is there already and never starts one: put its address into .env (see .env.example).');

const port = wholeNumber(process.env.PORT || '8787', 'PORT', 65535, fail);
const state = port === 0 ? 'free' : await portState(port);
if (state !== 'free') fail(`Port ${port} is ${state === 'busy' ? 'already in use' : 'reserved by the system'}. Stop whatever uses it, or set PORT in .env.`);

const built = join(root, 'packages', 'server', 'dist', 'server.mjs'), there = existsSync(built);
if (there && !changedSince(statSync(built).mtimeMs)) {
  process.env.NODE_ENV = 'production';
  // Signals, messages from a parent and the last word are the server's own business from here on.
  await import(pathToFileURL(built).href);
} else {
  if (there) console.warn('[start] the built server is older than its sources, so the sources run instead. To have it lighter and quicker: npm run build');
  const sup = createSupervisor('start');
  // The server says for itself where it listens, and what is missing.
  sup.start('game server', SERVER, { env: { NODE_ENV: 'production' }, patient: 20_000, ends: true });
}
