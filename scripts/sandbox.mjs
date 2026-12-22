#!/usr/bin/env node
/**
 * `npm run sandbox`: the combat sandbox in one command. No database, nothing is saved.
 *
 *   npm run sandbox -- --latency=120    play with 120 ms of simulated round trip
 *   npm run sandbox -- --port=5200 --server-port=8900
 */
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { SERVER, createSupervisor, failer, isFree, root, vite, wholeNumber } from './run-lib.mjs';

const fail = failer('sandbox');

let opts;
try {
  opts = parseArgs({
    options: {
      latency: { type: 'string', default: '0' }, port: { type: 'string', default: '5173' }, 'server-port': { type: 'string', default: '8787' }, help: { type: 'boolean', default: false },
    },
  }).values;
} catch (err) { fail(`${err.message}\nOptions: --latency=<ms> --port=<client port> --server-port=<game port>`); }
if (opts.help) { console.log('npm run sandbox -- [--latency=<ms>] [--port=<client port>] [--server-port=<game port>]'); process.exit(0); }

const number = (name, max) => wholeNumber(opts[name], `--${name}`, max, fail);
const latency = number('latency', 2000), clientPort = number('port', 65535), serverPort = number('server-port', 65535);
for (const [port, flag, what] of [[serverPort, 'server-port', 'game server'], [clientPort, 'port', 'client']]) {
  if (!(await isFree(port))) fail(`Port ${port} (${what}) is already in use. Is another sandbox running? Stop it, or pass --${flag}=<other port>.`);
}

const sup = createSupervisor('sandbox');
sup.start('game server', [...SERVER, '--ephemeral'], { env: { PORT: String(serverPort), SIM_LATENCY_MS: String(latency) } });
sup.start('client', [vite()], { cwd: join(root, 'packages', 'client'), env: { PORT: String(serverPort), CLIENT_PORT: String(clientPort), VITE_CACHE_DIR: 'node_modules/.vite-sandbox' }, quiet: true });

const up = (await Promise.all([sup.ready(`http://127.0.0.1:${serverPort}/api/health`), sup.ready(`http://127.0.0.1:${clientPort}/`)])).every(Boolean);
if (!sup.stopping) {
  if (!up) { console.error('[sandbox] did not come up within 30 seconds.'); void sup.stop(1); }
  else console.log(`\n  Frontier sandbox is ready\n\n    http://127.0.0.1:${clientPort}/\n\n  ${latency ? `Simulated round trip: ${latency} ms. ` : ''}Press Ctrl+C to stop.\n`);
}
