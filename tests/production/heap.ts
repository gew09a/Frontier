import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { AOI_LEAVE, DUNGEON_IDS, REGION_IDS, contRoadDistance, mulberry32, planOf, regionAt, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createBot, type Bot } from '../bots/client.ts';
import { root, sleep } from './platform.ts';

/**
 * What stays in the server's memory: of the places somebody has been to (one player is carried through all countries), of time, and of dungeons.
 * The rubbish is swept before every count. Runs what `npm run build` has made.
 *
 *   node --import tsx tests/production/heap.ts tour [places in each country: 8] [rounds: 2] [file for a snapshot at the end]
 *   node --import tsx tests/production/heap.ts stay [minutes: 12] [people: 8] [file]     what grows while people stay in towns, come and go
 *   node --import tsx tests/production/heap.ts runs [how often: 12] [people: 3] [file]   what is left of dungeons somebody has left
 */
const [WHAT = 'tour', FIRST, SECOND, SNAP = ''] = process.argv.slice(2), PORT = Number(process.env.HEAP_PORT || '8974');

const probe = join(root, 'tests/production/heapProbe.mjs');
const srv = spawn(process.execPath, ['--expose-gc', '--max-old-space-size=3000', '--import', probe, 'packages/server/dist/server.mjs', '--ephemeral'], { cwd: root, env: { ...process.env, SNAP, PORT: String(PORT), HOST: '127.0.0.1', START_ZONE: 'briarvale', NODE_ENV: '', DATABASE_URL: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
let out = '';
for (const s of [srv.stdout!, srv.stderr!]) s.on('data', (d) => { out += d; });
const ask = async (signal: NodeJS.Signals, word: string): Promise<string> => { out = ''; srv.kill(signal); for (let i = 0; i < 600 && !out.includes(word); i++) await sleep(200); return out.split('\n').filter((l) => l.includes(word)).join(' '); };

installRealLand();
/** The same ones every time: the town, and places all over the country that lie far enough apart to have nothing in common. */
function placesOf(region: RegionId): { x: number; z: number }[] {
  const plan = planOf(region)!, hubs = [...plan.places.values()].flatMap((p) => (p.hub ? [p.hub.square] : [])), all = [...hubs], rng = mulberry32(region.length * 7919);
  const edges = [...plan.places.values()].map((p) => p.outline), lo = { x: Math.min(...edges.map((o) => o.x)) - 300, z: Math.min(...edges.map((o) => o.z)) - 300 }, hi = { x: Math.max(...edges.map((o) => o.x)) + 300, z: Math.max(...edges.map((o) => o.z)) + 300 };
  for (let i = 0; i < 5000 && all.length < hubs.length + Number(FIRST ?? 8); i++) { const x = lo.x + rng() * (hi.x - lo.x), z = lo.z + rng() * (hi.z - lo.z); if (regionAt(x, z) === region && contRoadDistance(x, z) < 200 && all.every((o) => Math.hypot(o.x - x, o.z - z) > AOI_LEAVE)) all.push({ x, z }); }
  return all;
}

for (let i = 0; i < 300; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch { /* not yet */ } await sleep(300); }
const say = async (what: string): Promise<void> => console.log(what.padEnd(34), (await ask('SIGUSR2', 'HEAP')).replace('HEAP ', ''));
await say('just up');
const url = `ws://127.0.0.1:${PORT}/ws`, name = (i: number): string => `Wayfarer ${'abcdefghijklmnopqrstuvwxyz'[i % 26]}${'abcdefghijklmnopqrstuvwxyz'[Math.floor(i / 26) % 26]}`, all: Bot[] = [];
const come = async (i: number): Promise<Bot> => { const b = await createBot({ url, name: name(i), classId: (['warrior', 'mage', 'ranger'] as const)[i % 3]!, joinTimeoutMs: 60_000, keep: 100 }); b.send({ t: 'dev', cmd: { k: 'level', level: 50 } }); b.send({ t: 'dev', cmd: { k: 'god', on: true } }); return b; };
const TOWNS = ['hollowdown', 'dawnreach', 'elderwood', 'sallowfen', 'cinderlands', 'highmarch', 'amberveldt', 'sunscar'] as const;

if (WHAT === 'tour') {
  const b = await come(0);
  all.push(b);
  await sleep(20_000); await say('one in Larkwell');
  b.send({ t: 'dev', cmd: { k: 'goto', to: 'hollowdown' } }); await sleep(8000);
  for (let round = 1; round <= Number(SECOND ?? 2); round++) for (const region of REGION_IDS) {
    const list = placesOf(region);
    for (const p of list) { b.send({ t: 'dev', cmd: { k: 'teleport', x: p.x, z: p.z } }); await sleep(1800); }
    await say(`${round}. ${region}, ${list.length} places`);
  }
} else if (WHAT === 'stay') {
  const many = Number(SECOND ?? 8), minutes = Number(FIRST ?? 12);
  for (let i = 0; i < many; i++) { const b = await come(i); b.send({ t: 'dev', cmd: { k: 'goto', to: TOWNS[i % TOWNS.length]! } }); all.push(b); }
  await sleep(20_000); await say(`${many} in their towns`);
  for (let t = 1; t <= minutes * 4; t++) {
    for (const [i, b] of all.entries()) { b.input.mz = (t + i) % 3 === 0 ? -1 : 0; b.input.yaw += 1.9; }
    // One of them goes, and somebody else comes in his place.
    const i = t % many;
    await all[i]!.close(); all[i] = await come(many + t); all[i]!.send({ t: 'dev', cmd: { k: 'goto', to: TOWNS[i % TOWNS.length]! } });
    await sleep(15_000);
    if (t % 4 === 0) await say(`after ${t / 4} min`);
  }
} else {
  for (let i = 0; i < Number(SECOND ?? 3); i++) all.push(await come(i));
  await sleep(20_000); await say('in Larkwell');
  for (let n = 1; n <= Number(FIRST ?? 12); n++) {
    for (const b of all) b.send({ t: 'dev', cmd: { k: 'dungeon', id: DUNGEON_IDS[n % DUNGEON_IDS.length]! } });
    await sleep(6000);
    for (const b of all) b.send({ t: 'dev', cmd: { k: 'goto', to: 'larkwell' } });
    await sleep(6000);
    await say(`${n} times in ${DUNGEON_IDS[n % DUNGEON_IDS.length]!} and out`);
  }
  await sleep(120_000); await say('two minutes later');
}
console.log('tick', JSON.stringify((await (await fetch(`http://127.0.0.1:${PORT}/api/health`)).json() as { tickMs: object }).tickMs));
for (const b of all) await b.close();
await sleep(5000); await say('gone');
if (SNAP) console.log(await ask('SIGHUP', 'WRITTEN'));
srv.kill('SIGKILL');
process.exit(0);
