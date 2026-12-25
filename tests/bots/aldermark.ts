import { spawn } from 'node:child_process';
import { cpus, loadavg } from 'node:os';
import { fileURLToPath } from 'node:url';
import { CONTINENT, FLYING, HOLDS, SWIMMING, collisionForZone, contSlope, dungeonDoors, holdBuilt, holdLayout, holdOfSite, mulberry32, regionAt, settleRealm, startOf, waterAt, type LandCollision, type ZoneDef } from '@frontier/shared';
import { foundingSites, layoutWithin, townBuilt } from '@frontier/shared/settlements';
import type { LandVitals } from './aldermarkServer.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createBot, type Bot } from './client.ts';

/**
 * Many people all over the continent: does the server's work follow the people and not the map, does
 * memory stay flat while they travel, and does prediction hold on real ground over a real connection?
 *
 *   npx tsx tests/bots/aldermark.ts [--bots=100] [--minutes=10] [--latency=200] [--fly=0.15] [--together]
 */
const arg = (name: string, or: number): number => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? or);
const BOTS = arg('bots', 100), MINUTES = arg('minutes', 10), LATENCY = arg('latency', 200), FLY = arg('fly', 0.15), TOGETHER = process.argv.includes('--together');
const LIMIT_M = 0.05, sleep = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); }), rng = mulberry32(77);

// The land as a browser has it (client net/land.ts): with the towns, their gardens and whatever else people have put on it.
installRealLand(); settleRealm();
/** This process freezes too, on a busy machine, and then sends nothing: not the server's doing (see load.ts). */
const stall = { seen: performance.now(), until: 0, n: 0 };
setInterval(() => { const now = performance.now(); if (now - stall.seen > 260) { stall.until = now + 3000; stall.n++; } stall.seen = now; }, 10).unref();
const frozen = (): boolean => performance.now() < stall.until || performance.now() - stall.seen > 260;

const child = spawn(process.execPath, ['--expose-gc', '--import', 'tsx', fileURLToPath(new URL('./aldermarkServer.ts', import.meta.url))], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
let answer: ((v: LandVitals) => void) | null = null;
const port = await new Promise<number>((resolve, reject) => { child.on('message', (m: { port?: number } & LandVitals) => { if (m.port) resolve(m.port); else answer?.(m); }); child.on('exit', () => reject(new Error('the server is gone'))); });
const ask = (): Promise<LandVitals> => new Promise((r) => { answer = r; child.send({ q: 'vitals' }); });

/** Everybody here walks round the same trees; working them out once is enough. */
const shared = collisionForZone(CONTINENT) as LandCollision, zoneDef: ZoneDef = { ...CONTINENT, makeCollision: () => shared } as ZoneDef;
// What people and the Host have built is told to a browser, which then puts it up by the same rules (client game/holdGround.ts, townGround.ts). Whoever leaves that out walks through walls.
for (const d of dungeonDoors()) shared.put(d.key, d.built);
for (const h of HOLDS) shared.put(`hold:${h.id}`, holdBuilt(holdLayout(h, 'host', startOf(h))));
for (const s of foundingSites()) if (!holdOfSite(s.id)) { const l = layoutWithin({ id: s.id, origin: 'site', x: s.x, z: s.z, yaw: s.yaw, region: s.region, stage: 0, built: [], works: [] }, () => true); if (l?.structures.length) shared.put(`town:${s.id}`, townBuilt(l)); }
const began = performance.now(), sinceStart = (): string => `${((performance.now() - began) / 1000).toFixed(0)} s`;
const spots: { x: number; z: number }[] = [];
while (spots.length < BOTS) {
  const x = TOGETHER ? -2600 + rng() * 400 : (rng() - 0.5) * 9600, z = TOGETHER ? 1500 + rng() * 400 : (rng() - 0.5) * 9600;
  if (regionAt(x, z) !== null && !waterAt(x, z) && contSlope(x, z) < 0.6) spots.push({ x, z });
}

// Planted before anybody joins: a process that is busy gardening answers nobody.
// That goes for the place where all of them arrive as well: there is a town beside it, which is worked out when somebody first looks at it.
for (const s of [...spots, CONTINENT.spawn]) while (shared.warm(s.x, s.z, s === CONTINENT.spawn ? 90 : 20, 4) > 0);
console.log(`${sinceStart()}: ground ready`);

interface Walker { bot: Bot; flies: boolean; a: number; left: number; metres: number; swum: number; flown: number; lastX: number; lastZ: number; best: number; checked: number }
const walkers: Walker[] = [];
for (let i = 0; i < BOTS; i++) {
  // One after the other: on a machine with other things to do nobody gets to say hello in time otherwise.
  walkers.push(...await Promise.all(spots.slice(i, i + 1).map(async (at, k): Promise<Walker> => {
    const join = (): Promise<Bot> => createBot({ url: `ws://127.0.0.1:${port}/ws`, name: `Walker ${String.fromCharCode(97 + Math.floor((i + k) / 26), 97 + ((i + k) % 26))}`, joinTimeoutMs: 60_000, classId: (['warrior', 'mage', 'ranger'] as const)[(i + k) % 3], latencyMs: (LATENCY * ((i + k) % 11)) / 10, jitterMs: 6, zoneDef, keep: 50, frozen });
    const bot = await join();
    bot.send({ t: 'dev', cmd: { k: 'god', on: true } });
    return { bot, flies: (i + k + 0.5) / BOTS > 1 - FLY, a: rng() * 6.28, left: 0, metres: 0, swum: 0, flown: 0, lastX: at.x, lastZ: at.z, best: 0, checked: 0 };
  })));
}
for (const [i, w] of walkers.entries()) { w.bot.send({ t: 'dev', cmd: { k: 'teleport', ...spots[i]! } }); await sleep(30); }
console.log(`${sinceStart()}: everybody is there`);
await sleep(4000);
for (const w of walkers) { w.bot.resetStats(); if (w.flies) w.bot.fly(true); }
const bad: string[] = [];
for (const [i, w] of walkers.entries()) w.bot.onCorrection = (m, what) => { if (!frozen()) bad.push(`${i} ${w.flies ? 'flying' : 'walking'} at ${w.bot.predicted?.x.toFixed(0)}, ${w.bot.predicted?.z.toFixed(0)} ${(m * 100).toFixed(1)} cm: ${what}`); };
await ask();
console.log(`${BOTS} people on ${TOGETHER ? 'one hill' : '10 km by 10 km'}, ${walkers.filter((w) => w.flies).length} of them flying, 0 to ${LATENCY} ms, ${MINUTES} min`);

const brains = setInterval(() => {
  for (const w of walkers) {
    const { bot } = w, s = bot.predicted;
    if (bot.closed || !s) continue;
    const d = Math.hypot(s.x - w.lastX, s.z - w.lastZ);
    if (d < 40) { w.metres += d; if (s.mode === SWIMMING) w.swum += d; else if (s.mode === FLYING) w.flown += d; }
    w.lastX = s.x; w.lastZ = s.z;
    const stuck = (w.checked = (w.checked + 1) % 15) === 0 && w.metres - w.best < 2;
    if (w.checked === 0) w.best = w.metres;
    if (--w.left > 0 && !stuck) continue;
    w.left = 15 + rng() * 60;
    // Out to sea there is nothing to see.
    w.a = Math.hypot(s.x, s.z) > 4300 || (s.y < -1 && rng() < 0.7) ? Math.atan2(-s.x, -s.z) + (rng() - 0.5) : w.a + (rng() - 0.5) * 2.6;
    const still = rng() < 0.08 ? 0 : 1, my = w.flies ? (rng() - 0.45) * 0.8 : 0;
    bot.input.mx = Math.sin(w.a) * still * (1 - Math.abs(my)); bot.input.mz = Math.cos(w.a) * still * (1 - Math.abs(my)); bot.input.yaw = w.a; bot.input.jump = rng() < 0.1;
    bot.input.my = my; bot.input.fast = w.flies && rng() < 0.4;
    // Whoever comes too near gets something to do.
    const foe = w.flies ? undefined : [...bot.entities.values()].find((e) => e.k === 'enemy' && e.st !== 'dead' && Math.hypot(e.x - s.x, e.z - s.z) < 7);
    if (foe) { bot.send({ t: 'target', id: foe.id }); bot.send({ t: 'auto', on: true }); }
  }
}, 200);

const seen: LandVitals[] = [];
for (let m = 0; m < MINUTES; m++) {
  await sleep(60_000);
  const v = await ask();
  seen.push(v);
  console.log(`min ${m + 1}: tick mean ${v.mean.toFixed(1)}, p95 ${v.p95.toFixed(1)}, max ${v.max.toFixed(0)} ms, cpu per tick ${v.cpuPerTick.toFixed(1)} (p95 ${v.cpuP95.toFixed(1)}) ms, skipped ${v.skipped}; heap ${v.heapMb.toFixed(0)}, rss ${v.rssMb.toFixed(0)} MB; ${v.players} players, ${v.enemies} enemies (${v.awake} awake), ${v.cells} cells, ${v.blocks} blocks; load ${loadavg()[0]!.toFixed(1)}`);
}
clearInterval(brains);
const stats = walkers.map((w) => w.bot.reconcileStats()), n = stats.reduce((a, s) => a + s.count, 0), worst = Math.max(...stats.map((s) => s.max)), sum = (f: (w: Walker) => number): string => (walkers.reduce((a, w) => a + f(w), 0) / 1000).toFixed(1);
console.log(`${sum((w) => w.metres - w.flown)} km on foot, ${sum((w) => w.swum)} of them swimming, ${sum((w) => w.flown)} km in the air`);
console.log(`${n} snapshots, ${bad.length} corrections above ${LIMIT_M * 100} cm, worst ${(worst * 100).toFixed(1)} cm; this process froze ${stall.n} times; ${walkers.filter((w) => w.bot.closed).length} disconnected; traffic down ${(walkers.reduce((a, w) => a + w.bot.bytes.in, 0) / BOTS / (MINUTES * 60) / 1024).toFixed(1)} KB/s each`);
for (const b of bad.slice(0, 15)) console.log(`   ${b}`);
const grew = seen.at(-1)!.heapMb - seen[Math.min(1, seen.length - 1)]!.heapMb;
console.log(`heap from minute 2 to the end: ${grew >= 0 ? '+' : ''}${grew.toFixed(1)} MB on ${cpus().length} cores`);
await Promise.all(walkers.map((w) => w.bot.close()));
child.send({ q: 'stop' });
await sleep(1500);
process.exit(0);
