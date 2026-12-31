#!/usr/bin/env node
/**
 * `npm run sandbox`: play at once, from the first level in Briarvale. No database, nothing is saved.
 *
 *   npm run sandbox -- --yard           start on the training ground instead: dummies and one of each enemy
 *   npm run sandbox -- --latency=120    play with 120 ms of simulated round trip
 *   npm run sandbox -- --port=5200 --server-port=8900
 *   npm run sandbox -- --one-world       without the second world, for a machine with little memory
 *   npm run sandbox -- --crowd=60       with sixty others in the square of Larkwell; --place=road or fight: elsewhere
 */
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { preflight } from './preflight.mjs';
import { SERVER, START_SECONDS, VITE, VITE_NOISE, createSupervisor, failer, keptByNpm, needPorts, root, wholeNumber } from './run-lib.mjs';
import { whatIsTried } from './tried.mjs';

const fail = failer('sandbox');
preflight(fail);

let opts;
try {
  opts = parseArgs({
    options: {
      latency: { type: 'string' }, port: { type: 'string' }, 'server-port': { type: 'string' }, yard: { type: 'boolean', default: false }, crowd: { type: 'string' }, place: { type: 'string' }, 'one-world': { type: 'boolean' }, help: { type: 'boolean', default: false },
    },
  }).values;
} catch (err) { fail(`${err.message}\nOptions: --yard --crowd=<how many> --place=square|road|fight --latency=<ms> --port=<client port> --server-port=<game port> --one-world`); }
if (opts.help) { console.log('npm run sandbox -- [--yard] [--crowd=<how many> [--place=square|road|fight]] [--latency=<ms>] [--port=<client port>] [--server-port=<game port>] [--one-world]'); process.exit(0); }

const number = (name, max, standard) => wholeNumber(opts[name] ?? keptByNpm(name) ?? standard, `--${name}`, max, fail);
const latency = number('latency', 2000, '0'), clientPort = number('port', 65535, '5173'), serverPort = number('server-port', 65535, '8787');
const yard = opts.yard || keptByNpm('yard') !== undefined, crowd = number('crowd', 150, '0'), place = opts.place ?? keptByNpm('place') ?? 'square';
if (!['square', 'road', 'fight'].includes(place)) fail(`--place is square, road or fight, not "${place}".`);
// Both worlds, as npm run dev has it.
const secondWorld = opts['one-world'] || keptByNpm('one-world') !== undefined ? '0' : process.env.SECOND_WORLD || '1';
const trying = whatIsTried();
await needPorts([[serverPort, 'server-port', 'game server'], [clientPort, 'port', 'client']], 'npm run sandbox', fail);

const sup = createSupervisor('sandbox');
sup.start('game server', [...SERVER, '--ephemeral'], { env: { PORT: String(serverPort), SIM_LATENCY_MS: String(latency), SECOND_WORLD: secondWorld, START_ZONE: yard ? 'sandbox' : 'briarvale', ...trying, ...(crowd > 0 ? { MAX_SOCKETS_PER_ADDRESS: String(crowd + 20) } : {}) } });
sup.start('client', VITE, { cwd: join(root, 'packages', 'client'), env: { ...trying, PORT: String(serverPort), CLIENT_PORT: String(clientPort), VITE_CACHE_DIR: 'node_modules/.vite-sandbox' }, mute: VITE_NOISE });

const up = (await Promise.all([sup.ready(`http://127.0.0.1:${serverPort}/api/health`), sup.ready(`http://127.0.0.1:${clientPort}/`)])).every(Boolean);
if (!sup.stopping) {
  if (!up) { console.error(`[sandbox] did not come up within ${START_SECONDS} seconds. \`npm run doctor\` may know why.`); void sup.stop(1); }
  else console.log(`\n  ${yard ? 'The training ground' : 'Briarvale'} is ready. Open this in your browser:\n\n    http://127.0.0.1:${clientPort}/\n\n  ${secondWorld === '0' ? '' : 'The second world, The Crossing, is chosen at the top of the start screen. '}${latency ? `Simulated round trip: ${latency} ms. ` : ''}Nothing is saved. Press Ctrl+C here to stop.\n`);
  if (up && crowd > 0) {
    console.log(`  ${crowd} others are on their way (${{ square: 'the square of Larkwell', road: 'the road north of Larkwell', fight: 'the Webwood, among wolves' }[place]}). How smoothly it runs is written into perf.log once a minute.\n`);
    sup.start('crowd', ['--import', 'tsx', 'tests/bots/crowd.ts', `--join=ws://127.0.0.1:${serverPort}/ws`, `--players=${crowd}`, `--place=${place}`]);
  }
}
