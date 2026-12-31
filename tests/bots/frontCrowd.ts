import { fork } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { AT_HOME, CLASS_IDS } from '@frontier/shared';
import { FRONT_PLAN, frontOf, layNow, newWar, nodeOf, openFront, outpostNet, quartersOf } from '@frontier/shared/frontline';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createBot, type Bot } from './client.ts';

/**
 * Many people at one banner of the second world, over real sockets: they plant it, hold it against what comes for so many, get up again when they
 * fall and run back. Says what a step of the world costs the server meanwhile, and what one of them is sent.
 *   WORLD=frontline npx tsx tests/bots/frontCrowd.ts [players 20] [seconds 90] [node 1]
 *   WORLD=frontline npx tsx tests/bots/frontCrowd.ts --join=ws://127.0.0.1:5391/frontline/ws [players] [seconds] [node]     beside a game that is running, to be looked at
 *   … --front         FRONT=1: not at a banner but all along the front, three before each outpost of theirs, and nothing can fell them: they take it, hold it, and are attacked
 *   PROF=<folder>     the server writes down where its time goes (for Chrome's developer tools)
 *   … --quarter=2     not at the banner but in that quarter of a place of theirs, and nothing can fell them: what an assault looks like
 */
if (AT_HOME) throw new Error('WORLD=frontline, or there is no banner to stand at');
const join = process.argv.find((a) => a.startsWith('--join='))?.slice(7), quarter = process.argv.find((a) => a.startsWith('--quarter='))?.slice(10), [players = 20, seconds = 90, number = 1] = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number);
const front = process.argv.includes('--front');
const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); }), at = (sorted: readonly number[], share: number): number => Math.round((sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0) * 100) / 100;

async function crowd(url: string): Promise<{ bots: Bot[]; falls: () => number; stop(): Promise<void> }> {
  // The feet of a bot need the same ground.
  installRealLand();
  const rim = front ? ((): { x: number; z: number }[] => { const w = newWar(FRONT_PLAN, 0, 1), f = frontOf(FRONT_PLAN, { ...w, front: openFront(FRONT_PLAN, w, null) })!, l = layNow(f); return outpostNet(FRONT_PLAN).sites.filter((s, i) => s.post && l.side[i] === 'theirs' && l.front[i] && f.o.posts[s.post.id]!.men >= 1); })() : [];
  const node = nodeOf(FRONT_PLAN, `${FRONT_PLAN.lands[0]!.id}.${number}`), banner = quarter === undefined ? node.banner : quartersOf(node)[Number(quarter)] ?? node.banner, bots: Bot[] = [], next: number[] = [], homes: { x: number; z: number }[] = [];
  for (let i = 0; i < players; i++) {
    const b = await createBot({ url, name: `Folk ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(97 + ((i * 7) % 26))}`, classId: CLASS_IDS[i % CLASS_IDS.length]!, sendEveryMs: 100, keep: 200, joinTimeoutMs: 60_000 });
    const r = 4 + 9 * Math.sqrt((i + 0.5) / players); const post = rim[Math.floor(i / 3) % Math.max(1, rim.length)]; homes.push(post ? { x: post.x + Math.sin(i * 2.1) * 3, z: post.z + Math.cos(i * 2.1) * 3 } : { x: banner.x + Math.sin(i * 2.399963) * r, z: banner.z + Math.cos(i * 2.399963) * r }); bots.push(b); next.push(0);
    b.send({ t: 'dev', cmd: { k: 'teleport', ...homes[i]! } }); if (quarter !== undefined || front) b.send({ t: 'dev', cmd: { k: 'god', on: true } }); await wait(60);
  }
  const lead = bots[0]!, dev = (cmd: Parameters<Bot['send']>[0] extends infer M ? (M extends { t: 'dev'; cmd: infer C } ? C : never) : never): void => lead.send({ t: 'dev', cmd });
  await wait(1500); if (quarter === undefined && !front) { dev({ k: 'node', do: 'phase', to: 'contested', id: node.id }); await wait(2500); }
  const flag = (): { id: number; x: number; z: number } | undefined => [...lead.entities.values()].find((e) => e.n.startsWith('Banner'));
  // Two or three tries, as anybody whose hand has slipped.
  for (let k = 0; k < 4 && !front && flag(); k++) { const f = flag()!; for (let i = 0; i < 40 && Math.hypot(f.x - lead.predicted.x, f.z - lead.predicted.z) > 1.8; i++) { lead.moveToward(f.x, f.z); await wait(100); } lead.stop(); await wait(300); lead.send({ t: 'interact', id: f.id }); await wait(4000); if (lead.messages.some((m) => m.t === 'notice' && m.text.startsWith('Our banner stands'))) break; }
  let falls = 0; const down = bots.map(() => 0), kits = { warrior: ['savage_strike', 'cleave'], mage: ['firebolt', 'meteor'], ranger: ['quick_shot', 'aimed_shot'] } as const;
  const think = setInterval(() => {
    const now = performance.now();
    bots.forEach((b, i) => {
      if (b.closed) return;
      const p = b.predicted, home = homes[i]!;
      if (b.me.st === 'dead') { b.stop(); if (!down[i]) { down[i] = now; falls++; } else if (now - down[i]! > 4000) { b.send({ t: 'respawn' }); b.send({ t: 'dev', cmd: { k: 'teleport', ...home } }); down[i] = 0; } return; }
      let foe = null, near = 38;
      for (const e of b.entities.values()) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (e.k === 'enemy' && e.st !== 'dead' && e.st !== 'evade' && d < near) { foe = e; near = d; } }
      if (!foe) { if (Math.hypot(home.x - p.x, home.z - p.z) > 2) b.moveToward(home.x, home.z); else b.stop(); return; }
      const cls = CLASS_IDS[i % CLASS_IDS.length]!; b.input.yaw = Math.atan2(foe.x - p.x, foe.z - p.z);
      if (near > (cls === 'warrior' ? 2.4 : 20)) b.moveToward(foe.x, foe.z); else b.stop();
      if (now < next[i]!) return; next[i] = now + 1250 + i * 11; b.send({ t: 'target', id: foe.id }); b.send({ t: 'auto', on: true }); b.cast(kits[cls][Math.floor(now / 1300 + i) % 2]!, foe.id);
    });
  }, 100);
  return { bots, falls: () => falls, async stop() { clearInterval(think); await Promise.all(bots.map((b) => b.close())); } };
}

if (process.argv.includes('--serve')) {
  const { startServer } = await import('../../packages/server/src/server.ts'); let cpu = process.threadCpuUsage(), on = false; const all: number[] = [];
  const s = await startServer({ ephemeral: true, devCommands: true, seed: 9, maxSocketsPerAddress: 400, rateLimitScale: 1000, log: (l) => { if (/fail|error|slow/i.test(l)) console.error(l.slice(0, 300)); }, onTicked: () => { const c = process.threadCpuUsage(cpu); cpu = process.threadCpuUsage(); if (on) all.push((c.user + c.system) / 1000); } });
  process.on('message', (m) => { on = m === 'on'; if (m === 'off') process.send!(all.splice(0)); }); process.on('disconnect', () => process.exit(0)); process.send!({ port: s.port });
} else if (join) {
  const c = await crowd(join); console.log(`${c.bots.length} are there.`); await wait(seconds * 1000); console.log(`fallen ${c.falls()} times, ${c.bots.filter((b) => b.closed).length} lost`); await c.stop(); process.exit(0);
} else {
  const child = fork(fileURLToPath(import.meta.url), ['--serve'], { execArgv: ['--import', 'tsx', ...(process.env.PROF ? ['--cpu-prof', `--cpu-prof-dir=${process.env.PROF}`] : [])], env: { ...process.env, DATABASE_URL: '', NODE_ENV: '' } }), answer = <T>(): Promise<T> => new Promise((ok, no) => { child.once('message', (m) => ok(m as T)); child.once('exit', () => no(new Error('the server is gone'))); });
  const { port } = await answer<{ port: number }>(); child.send('on'); await wait(8000); const calm = answer<number[]>(); child.send('off'); const idle = (await calm).sort((a, b) => a - b);
  console.log(`nobody there: a step ${at(idle, 0.5)} ms (p95 ${at(idle, 0.95)}, most ${at(idle, 1)})`);
  const c = await crowd(`ws://127.0.0.1:${port}/ws`), step = 15; console.log(front ? `${players} along the front` : `${players} at ${nodeOf(FRONT_PLAN, `${FRONT_PLAN.lands[0]!.id}.${number}`).name}`);
  for (let t = 0; t < seconds; t += step) {
    const before = c.bots.map((b) => b.bytes.in), t0 = performance.now(); child.send('on'); await wait(step * 1000); const got = answer<number[]>(); child.send('off'); const l = (await got).sort((a, b) => a - b), s = (performance.now() - t0) / 1000, kb = c.bots.map((b, i) => (b.bytes.in - before[i]!) / 1024 / s), foes = [...c.bots[0]!.entities.values()].filter((e) => e.k === 'enemy' && e.st !== 'dead').length;
    console.log(`${t + step} s: a step ${at(l, 0.5)} ms (p95 ${at(l, 0.95)}, p99 ${at(l, 0.99)}, most ${at(l, 1)}) of 50; ${Math.round(kb.reduce((a, b) => a + b, 0) / kb.length)} kB/s each; ${c.bots[0]!.entities.size} known, ${foes} foes; fallen ${c.falls()}; ${c.bots.filter((b) => b.closed).length} lost`);
  }
  await c.stop(); if (process.env.PROF) { child.disconnect(); await wait(15_000); } child.kill(); process.exit(0);
}
