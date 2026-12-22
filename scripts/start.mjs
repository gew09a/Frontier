#!/usr/bin/env node
/**
 * `npm start`: the game the way players would get it. One server, on one port, that also serves the
 * built client; no dev commands, no Vite. Settings come from .env or the environment (.env.example).
 *
 *   npm run build
 *   npm start
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { preflight } from './preflight.mjs';
import { SERVER, createSupervisor, failer, portState, root, wholeNumber } from './run-lib.mjs';

const fail = failer('start');
preflight(fail);
if (!existsSync(join(root, 'packages', 'client', 'dist', 'index.html'))) fail('The client has not been built yet. Run: npm run build');
if (!process.env.DATABASE_URL) fail('DATABASE_URL is not set. Production uses a database that is there already and never starts one: put its address into .env (see .env.example).');

const port = wholeNumber(process.env.PORT || '8787', 'PORT', 65535, fail);
const state = port === 0 ? 'free' : await portState(port);
if (state !== 'free') fail(`Port ${port} is ${state === 'busy' ? 'already in use' : 'reserved by the system'}. Stop whatever uses it, or set PORT in .env.`);

const sup = createSupervisor('start');
// The server says for itself where it listens, and what is missing.
sup.start('game server', SERVER, { env: { NODE_ENV: 'production' }, patient: 20_000 });
