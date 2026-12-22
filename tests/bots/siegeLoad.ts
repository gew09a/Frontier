import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FRONTIER, SANDBOX, bossPost, type ClassId } from '@frontier/shared';
import { startServer } from '../../packages/server/src/server.ts';
import { createBot } from './client.ts';

/**
 * Many bots in the final push of one siege, the server in a process of its own.
 * Run: node --import tsx tests/bots/siegeLoad.ts [bots=25] [seconds=40] [--calm] [--profile=dir]
 * `--calm`: the same people in the same place without a siege, for comparison.
 */
const PORT = 8802;
const self = fileURLToPath(import.meta.url), flag = (name: string): string | undefined => process.argv.find((a) => a.startsWith(`--${name}`));
const wait = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

async function serve(): Promise<void> {
  const s = await startServer({ port: PORT, ephemeral: true, production: false, seed: 1, log: () => {}, maxSocketsPerAddress: 400, zones: [SANDBOX, FRONTIER] });
  const { zone, war } = s.world.living!;
  let cpu = process.cpuUsage(), tick = s.world.tick, mark = s.stats().skippedTicks;
  process.on('message', (m) => {
    if (m === 'begin') { cpu = process.cpuUsage(); tick = s.world.tick; mark = s.stats().skippedTicks; return; }
    const used = process.cpuUsage(cpu), n = s.world.tick - tick, { duration: d, interval: i, skippedTicks } = s.stats();
    const boss = [...zone.enemies.values()].find((e) => e.def.rank === 'boss');
    process.send!(`tick mean ${d.mean.toFixed(1)}, p95 ${d.p95.toFixed(1)}, max ${d.max.toFixed(1)} ms; interval p95 ${i.p95.toFixed(1)} ms, skipped ${skippedTicks - mark}; cpu per tick ${((used.user + used.system) / 1000 / n).toFixed(1)} ms; awake ${[...zone.enemies.values()].filter((e) => e.awakeUntil > s.world.now).length} of ${zone.enemies.size}${war.sieges[0] ? `, meter ${war.sieges[0].record.meter.toFixed(1)}, Morghul ${boss ? `${boss.state} ${Math.round((boss.hp / boss.stats.maxHp) * 100)}%` : 'gone'}` : ''}`);
    void s.close().then(() => process.exit(0));
  });
  process.send!('up');
}

const KEYS: Readonly<Record<ClassId, readonly string[]>> = { warrior: ['savage_strike', 'cleave'], mage: ['firebolt', 'arcane_blast'], ranger: ['quick_shot', 'aimed_shot'] };

async function play(count: number, seconds: number, siege: boolean, profile: string | undefined): Promise<void> {
  const server = spawn(process.execPath, [...(profile ? ['--cpu-prof', `--cpu-prof-dir=${profile}`] : []), '--import', 'tsx', self, '--serve'], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
  await new Promise((resolve) => { server.once('message', resolve); });
  const classes = Object.keys(KEYS) as ClassId[], post = bossPost('dawnhold', 'broken_spire');
  const bots = await Promise.all(Array.from({ length: count }, (_, i) => createBot({ url: `ws://127.0.0.1:${PORT}/ws`, name: `Bot ${String.fromCharCode(97 + Math.floor(i / 26), 97 + (i % 26))}`, classId: classes[i % 3]! })));
  for (const b of bots) { b.send({ t: 'dev', cmd: { k: 'scene', id: siege ? 'active_siege' : 'player_town' } }); b.send({ t: 'dev', cmd: { k: 'level', level: 8 } }); }
  await wait(1500);
  const deploy = (b: (typeof bots)[number], i: number): void => b.send({ t: 'dev', cmd: { k: 'teleport', x: post.x + Math.sin(i) * (9 + (i % 7)), z: post.z + Math.cos(i) * (9 + (i % 7)) } });
  bots.forEach(deploy);
  if (siege) bots[0]!.send({ t: 'dev', cmd: { k: 'siegeSet', node: 'dawnhold', day: 5.6, meter: -40 } });
  let n = 0;
  const brain = setInterval(() => {
    n++;
    bots.forEach((b, i) => {
      if (b.me.st === 'dead') { if (n % 10 === 0) { b.send({ t: 'respawn' }); setTimeout(() => deploy(b, i), 300); } return; }
      let foe = null as { id: number; x: number; z: number } | null, best = Infinity;
      for (const e of b.entities.values()) { const d = Math.hypot(e.x - b.me.x, e.z - b.me.z); if (e.k === 'enemy' && e.st !== 'dead' && d < best) { best = d; foe = e; } }
      if (!foe) return;
      const kind = b.me.d as ClassId;
      if (best > (kind === 'warrior' ? 2.5 : 15)) b.moveToward(foe.x, foe.z); else b.stop();
      if (b.me.tgt !== foe.id) { b.send({ t: 'target', id: foe.id }); b.send({ t: 'auto', on: true }); }
      if ((n + i) % 3 === 0) b.cast(KEYS[kind][n % 2]!, foe.id);
    });
  }, 200);
  await wait(8000);
  server.send('begin');
  await wait(seconds * 1000);
  const report = new Promise((resolve) => { server.once('message', resolve); });
  server.send('report');
  console.log(`${count} bots, ${siege ? 'final push' : 'no siege'}:`, await report);
  clearInterval(brain);
  await new Promise((resolve) => { server.once('exit', resolve); });
}

if (flag('serve')) await serve();
else {
  const [bots, seconds] = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number);
  await play(bots || 25, seconds || 40, !flag('calm'), flag('profile')?.split('=')[1]);
  process.exit(0);
}
