#!/usr/bin/env node
/**
 * `npm run proving`: the Proving Ground, where two sides fight each other. No database, nothing is saved.
 *
 *   npm run proving -- --latency=120    play with 120 ms of simulated round trip
 *   npm run proving -- --port=5200 --server-port=8900
 *   npm run proving -- --lan            others on the same network can join, under the address it prints
 *
 * Empty places are filled with bots. Every tab of a browser is one more person.
 */
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { preflight } from './preflight.mjs';
import { SERVER, START_SECONDS, VITE, VITE_NOISE, createSupervisor, failer, keptByNpm, needPorts, root, wholeNumber } from './run-lib.mjs';

const USAGE = '[--lan] [--latency=<ms>] [--port=<client port>] [--server-port=<game port>]';
const fail = failer('proving');
preflight(fail);

let opts;
try {
  opts = parseArgs({ options: { lan: { type: 'boolean', default: false }, latency: { type: 'string' }, port: { type: 'string' }, 'server-port': { type: 'string' }, help: { type: 'boolean', default: false } } }).values;
} catch (err) { fail(`${err.message}\nOptions: ${USAGE}`); }
if (opts.help) { console.log(`npm run proving -- ${USAGE}`); process.exit(0); }

const number = (name, max, standard) => wholeNumber(opts[name] ?? keptByNpm(name) ?? standard, `--${name}`, max, fail);
const latency = number('latency', 2000, '0'), clientPort = number('port', 65535, '5173'), serverPort = number('server-port', 65535, '8787'), lan = opts.lan || keptByNpm('lan') !== undefined;
await needPorts([[serverPort, 'server-port', 'game server'], [clientPort, 'port', 'client']], 'npm run proving', fail);

const sup = createSupervisor('proving');
// Its rules are those of The Crossing, and there is no other world beside it: the page is told so by its address.
sup.start('game server', [...SERVER, '--ephemeral'], { env: { PORT: String(serverPort), SIM_LATENCY_MS: String(latency), WORLD: 'frontline', SECOND_WORLD: '0', START_ZONE: 'proving_pit' } });
sup.start('client', VITE, { cwd: join(root, 'packages', 'client'), env: { PORT: String(serverPort), CLIENT_PORT: String(clientPort), SERVER_ALONE: '1', ...(lan ? { CLIENT_HOST: '0.0.0.0' } : {}), VITE_CACHE_DIR: 'node_modules/.vite-sandbox' }, mute: VITE_NOISE });

const up = (await Promise.all([sup.ready(`http://127.0.0.1:${serverPort}/api/health`), sup.ready(`http://127.0.0.1:${clientPort}/`)])).every(Boolean);
const others = lan ? Object.values(networkInterfaces()).flatMap((l) => l ?? []).filter((a) => a.family === 'IPv4' && !a.internal).map((a) => a.address).slice(0, 2) : [];
if (!sup.stopping) {
  if (!up) { console.error(`[proving] did not come up within ${START_SECONDS} seconds. \`npm run doctor\` may know why.`); void sup.stop(1); }
  else console.log(`\n  The Proving Ground is ready. Open this in your browser:\n\n    http://127.0.0.1:${clientPort}/?world=frontline\n\n${others.map((a) => `  Others on your network open this one:\n\n    http://${a}:${clientPort}/?world=frontline\n\n`).join('')}  ${latency ? `Simulated round trip: ${latency} ms. ` : ''}Nothing is saved. Press Ctrl+C here to stop.\n`);
}
