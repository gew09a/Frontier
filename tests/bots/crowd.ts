import { fork } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { AREAS, BRIARVALE, CLASS_IDS, CONTINENT, abilitiesForClass, mulberry32, type ClassId } from '@frontier/shared';
import { createBot, type Bot } from './client.ts';

/**
 * A crowd in one place, always the same one: so many players of all classes, everybody dressed differently, who stand about in a
 * square, walk down a road in a column, or fight. The browser test looks at them (e2e/crowd.spec.ts); run on its own this file
 * says what they cost the server:
 *
 *   node --import tsx tests/bots/crowd.ts --place=square --players=60 [--seconds=20] [--json]
 */
/** `row`: they only stand there, at 30, 62, 90, 120 and 150 metres down the north road and so on, to see how large somebody is. */
export type CrowdPlace = 'row' | 'square' | 'road' | 'fight' | 'steppe' | 'town' | 'spread';
export const CROWD_PLACES: readonly CrowdPlace[] = ['square', 'road', 'fight', 'steppe', 'town', 'spread'];
interface Stage { /** Continent only. */ goto?: string; x: number; z: number; /** How far apart they stand. */ r: number }
/** `spread`: over all of Briarvale, which is what a server sees that is simply well visited. */
export const STAGES: Readonly<Record<CrowdPlace, Stage>> = {
  square: { x: AREAS.larkwell.x + 4, z: AREAS.larkwell.z - 9, r: 17 }, road: { x: -6, z: 8, r: 0 }, fight: { x: -174, z: -106, r: 24 },
  row: { x: -6, z: 55, r: 0 }, steppe: { goto: 'the_lie', x: 0, z: 0, r: 26 }, town: { goto: 'wethercross', x: 0, z: 0, r: 22 }, spread: { x: 0, z: 0, r: 260 },
};
export interface Crowd { bots: Bot[]; /** Where the middle of it is. */ x: number; z: number; stop(): Promise<void> }
const letters = (i: number): string => String.fromCharCode(65 + (i % 26)) + String.fromCharCode(97 + Math.floor(i / 26) % 26, 97 + ((i * 7) % 26));
const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });

/** Brings them there and keeps them busy until `stop`. */
export async function gather(url: string, place: CrowdPlace, players: number, o: { sendEveryMs?: number; at?: { x: number; z: number } } = {}): Promise<Crowd> {
  const s = STAGES[place], rng = mulberry32(4711), bots: Bot[] = [], there = new Map<Bot, string>(), want = STAGES[place].goto ? 'continent' : 'briarvale', homes: { x: number; z: number }[] = [], fighting = place === 'fight', roomy = 2.399963;
  let mx = o.at?.x ?? s.x, mz = o.at?.z ?? s.z;
  for (let i = 0; i < players; i++) {
    const classId = CLASS_IDS[i % CLASS_IDS.length]!, enter = (): Promise<Bot> => createBot({ url, name: `Folk ${letters(i)}`, classId, sendEveryMs: o.sendEveryMs ?? 100, keep: 200, joinTimeoutMs: 60_000 });
    // A server that is laying out a country hears nobody for some seconds, and then takes the first at the door for silent.
    const bot = await enter().catch(async () => { await wait(5000); return enter(); });
    bots.push(bot);
    for (const m of bot.messages) if (m.t === 'welcome' || m.t === 'zone') there.set(bot, m.zone);
    bot.onMessage = (m) => { if (m.t === 'zone') there.set(bot, m.zone); };
    if (!s.goto && there.get(bot) !== want) bot.send({ t: 'dev', cmd: { k: 'scene', id: 'briarvale' } });
    // Weak enough that what they fight lasts, dressed in anything there is.
    bot.send({ t: 'dev', cmd: { k: 'level', level: fighting ? 5 : 1 + (i * 11) % 50 } });
    bot.send({ t: 'dev', cmd: { k: 'giveSet', ilvl: fighting ? 5 : 3 + (i * 13) % 55, rarity: (['common', 'uncommon', 'rare', 'epic'] as const)[i % 4]! } });
    bot.send({ t: 'dev', cmd: { k: 'god', on: true } });
    if (s.goto) bot.send({ t: 'dev', cmd: { k: 'goto', to: s.goto } });
    await wait(40);
  }
  // The first to come to a country wait until its ground is planted.
  for (const b of bots) await b.waitFor(`${want}, ${bots.filter((o) => there.get(o) !== want).length} of ${players} are not there, ${b.messages.filter((m) => m.t === 'notice').map((m) => (m as { text: string }).text).slice(-3).join(' / ')}`, () => there.get(b) === want, 150_000);
  if (s.goto) {
    for (const b of bots) b.send({ t: 'dev', cmd: { k: 'fly', on: false } });
    await wait(1500);
    if (!o.at) { mx = bots[0]!.predicted.x; mz = bots[0]!.predicted.z; }
  }
  // A sunflower: nobody inside anybody, and the same every time.
  for (let i = 0; i < players; i++) {
    const r = s.r * Math.sqrt((i + 0.5) / Math.max(players, 12)), home = place === 'row' ? { x: mx + (i % 6 - 2.5) * 1.6, z: mz - [30, 62, 90, 120, 148, 175][Math.floor(i / 6) % 6]! } : place === 'road' ? { x: mx + (i % 3 - 1) * 1.3, z: mz + Math.floor(i / 3) * 2.1 } : { x: mx + Math.sin(i * roomy) * r, z: mz + Math.cos(i * roomy) * r };
    homes.push(home);
    bots[i]!.send({ t: 'dev', cmd: { k: 'teleport', x: home.x, z: home.z } });
  }
  await wait(1200);
  const kits = bots.map((_, i) => abilitiesForClass(CLASS_IDS[i % CLASS_IDS.length]! as ClassId).filter((a) => a.levelReq <= 5 && !a.effects.some((e) => e.t === 'dash'))), nextAt = bots.map((_, i) => i * 37), goals = homes.map((h) => ({ ...h })), restUntil = bots.map(() => 0);
  let n = 0;
  // Sixty people are through with thirty wolves in a minute, and then nobody is fighting: new ones every little while.
  const again = setInterval(() => { if (fighting) bots[0]?.send({ t: 'dev', cmd: { k: 'resetZone' } }); }, 9000);
  const think = setInterval(() => {
    const now = performance.now();
    n++;
    for (const [i, b] of bots.entries()) {
      if (b.closed) continue;
      const home = homes[i]!, p = b.predicted;
      if (place === 'row') { b.stop(); continue; }
      if (place === 'road') { const leg = Math.floor(now / 5000) % 2; b.input.yaw = leg ? 0 : Math.PI; b.input.mx = 0; b.input.mz = leg ? 1 : -1; continue; }
      if (fighting) {
        let foe = null, near = 34;
        for (const e of b.entities.values()) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (e.k === 'enemy' && e.st !== 'dead' && e.st !== 'evade' && d < near) { foe = e; near = d; } }
        if (!foe) { b.stop(); continue; }
        b.input.yaw = Math.atan2(foe.x - p.x, foe.z - p.z);
        if (near > (i % 3 === 0 ? 2.6 : 20)) b.moveToward(foe.x, foe.z); else b.stop();
        if (now < nextAt[i]!) continue;
        const kit = kits[i]!, a = kit[Math.floor(now / 900 + i) % kit.length];
        b.send({ t: 'target', id: foe.id }); b.send({ t: 'auto', on: true });
        if (a) b.cast(a.id, a.effects.some((e) => e.t === 'heal') ? b.id : foe.id);
        nextAt[i] = now + 1050 + (a?.castMs ?? 0);
        continue;
      }
      // Two in three stand about, one goes from here to there.
      if (i % 3 !== 0) { b.stop(); if (n % 60 === i % 60) b.input.yaw += rng() - 0.5; continue; }
      const g = goals[i]!;
      if (Math.hypot(g.x - p.x, g.z - p.z) < 1.2 || now > restUntil[i]!) { const a = rng() * Math.PI * 2, r = 4 + rng() * 9; g.x = home.x + Math.sin(a) * r; g.z = home.z + Math.cos(a) * r; restUntil[i] = now + 6000; }
      b.moveToward(g.x, g.z);
    }
  }, 100);
  return { bots, x: mx, z: mz, async stop() { clearInterval(think); clearInterval(again); await Promise.all(bots.map((b) => b.close())); } };
}

// ── What it costs the server ────────────────────────────────────────────────────

export interface CrowdCost { place: CrowdPlace; players: number; /** Processor time of a tick, ms. */ tick: { mean: number; p95: number; p99: number; max: number }; /** What one client is sent. */ kbPerSec: { mean: number; most: number }; /** How many one client knows of. */ known: { mean: number; most: number }; lost: number }
const q = (sorted: readonly number[], share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0;
const tidy = (v: number): number => Math.round(v * 100) / 100;

/** The server in a process of its own, so that what the bots cost is not counted. */
export async function measureCrowd(place: CrowdPlace, players: number, seconds = 20): Promise<CrowdCost> {
  const child = fork(fileURLToPath(import.meta.url), ['--serve', ...(STAGES[place].goto ? ['--continent'] : [])], { execArgv: ['--import', 'tsx'], stdio: ['ignore', 'inherit', 'inherit', 'ipc'], env: { ...process.env, NODE_ENV: '', DATABASE_URL: '', OPENAI_API_KEY: '' } });
  const answer = <T>(): Promise<T> => new Promise((ok, no) => { child.once('message', (m) => ok(m as T)); child.once('exit', () => no(new Error('the server is gone'))); });
  const { port } = await answer<{ port: number }>(), crowd = await gather(`ws://127.0.0.1:${port}/ws`, place, players);
  try {
    await wait(6000);
    // For its first minutes a server lays out the towns of the continent in whatever is left of its ticks. That is not what is asked here.
    for (let i = 0; STAGES[place].goto && i < 90; i++) { child.send('on'); await wait(3000); const t = answer<number[]>(); child.send('off'); const l = (await t).sort((a, b) => a - b); if (q(l, 0.5) < 4 + players * 0.1) break; }
    const before = crowd.bots.map((b) => b.bytes.in), t0 = performance.now(), known: number[] = [];
    child.send('on');
    const look = setInterval(() => { for (const b of crowd.bots) known.push(b.entities.size); }, 1000);
    await wait(seconds * 1000);
    clearInterval(look);
    const s = (performance.now() - t0) / 1000, rates = crowd.bots.map((b, i) => (b.bytes.in - before[i]!) / 1024 / s), ticks = answer<number[]>();
    child.send('off');
    const all = (await ticks).sort((a, b) => a - b), mean = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
    return {
      place, players, tick: { mean: tidy(mean(all)), p95: tidy(q(all, 0.95)), p99: tidy(q(all, 0.99)), max: tidy(q(all, 1)) },
      kbPerSec: { mean: tidy(mean(rates)), most: tidy(Math.max(...rates)) }, known: { mean: tidy(mean(known)), most: Math.max(...known) }, lost: crowd.bots.filter((b) => b.closed).length,
    };
  } finally { await crowd.stop(); child.kill(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
  if (arg('join', '')) {
    // Beside a sandbox that is running (scripts/sandbox.mjs), until it ends.
    const end = (): void => process.exit(0);
    process.on('message', (m) => { if (m === 'shutdown') end(); }); process.on('disconnect', end);
    const crowd = await gather(arg('join', ''), arg('place', 'square') as CrowdPlace, Number(arg('players', '60')));
    console.log(`  Everybody is there: ${crowd.bots.length}.`);
  } else if (process.argv.includes('--serve')) {
    const { startServer } = await import('../../packages/server/src/server.ts');
    const onLand = process.argv.includes('--continent');
    let cpu = process.threadCpuUsage(), on = false; const all: number[] = [];
    const s = await startServer({
      ephemeral: true, devCommands: true, seed: 9, startZone: 'briarvale', zones: onLand ? [BRIARVALE, CONTINENT] : [BRIARVALE], maxSocketsPerAddress: 400, rateLimitScale: 1000, log: (l) => { if (/fail|error|broken/i.test(l)) console.error(l.slice(0, 400)); },
      onTicked: () => { const c = process.threadCpuUsage(cpu); cpu = process.threadCpuUsage(); if (on) all.push((c.user + c.system) / 1000); },
    });
    process.on('message', (m) => { on = m === 'on'; if (m === 'off') process.send!(all.splice(0)); });
    process.on('disconnect', () => process.exit(0));
    process.send!({ port: s.port });
  } else {
    for (const place of arg('place', 'square').split(',') as CrowdPlace[]) for (const n of arg('players', '60').split(',').map(Number)) {
      const c = await measureCrowd(place, n, Number(arg('seconds', '20')));
      console.log(process.argv.includes('--json') ? JSON.stringify(c) : `${place.padEnd(7)} ${String(n).padStart(3)} players: tick ${c.tick.mean} ms (p95 ${c.tick.p95}, p99 ${c.tick.p99}, most ${c.tick.max}), ${c.kbPerSec.mean} kB/s each (most ${c.kbPerSec.most}), ${c.known.mean} known (most ${c.known.most})${c.lost > 0 ? `, ${c.lost} LOST` : ''}`);
    }
    process.exit(0);
  }
}
