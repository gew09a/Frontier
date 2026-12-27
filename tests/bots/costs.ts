/**
 * What each part of a step costs with five people about, in peace and beside a neighbour who does nothing but move memory (needs stress-ng).
 * What grows most there waits for memory most.  npx tsx tests/bots/costs.ts
 */
import { execSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { AFAR_BIG_M, AFAR_SLACK_M, AOI_LEAVE, BRIARVALE, CONTINENT, FRONTIER, SANDBOX, mulberry32 } from '@frontier/shared';
import { runDevCommand } from '../../packages/server/src/dev/commands.ts';
import { applyIntent } from '../../packages/server/src/net/intents.ts';
import { buildSnapshot, collectEvents, createView, primeView } from '../../packages/server/src/net/snapshots.ts';
import type { Entity } from '../../packages/server/src/sim/entities.ts';
import { timeSystems } from '../../packages/server/src/sim/tick.ts';
import { createWorld, spawnPlayer, tickWorld, zoneOf } from '../../packages/server/src/sim/world.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

installRealLand();
const rng = mulberry32(3), world = createWorld([SANDBOX, FRONTIER, BRIARVALE, CONTINENT], 3, 0, { start: 'briarvale' }), vale = world.zones.get('briarvale')!, deaf = { command() {}, whisper() {} } as never;
let now = 0;
const people = (['warrior', 'mage', 'ranger', 'mage', 'warrior'] as const).map((c, i) => { const p = spawnPlayer(vale, `Cost${'abcde'[i]}`, c), view = createView(); primeView(view, p); return { p, view, yaw: 0 }; });
const turn = (): void => { for (const b of people) { if (rng() < 0.03) b.yaw = rng() * 6.283; applyIntent({ world, player: b.p, now, dev: 'all' as never, log() {}, broadcastChat() {}, friends: deaf, barter: deaf, desk: { quiet: () => 0 } as never }, { t: 'input', c: [0, 1, 2].map((i) => [b.p.control.receivedSeq + 1 + i, Math.sin(b.yaw), Math.cos(b.yaw), b.yaw, 0, 0]) } as never); } };
const N = 2400, near: Entity[] = [];
type Row = Map<string, number>;
async function measure(): Promise<Row> {
  const by: Row = new Map(), add = (k: string, ms: number): void => { by.set(k, (by.get(k) ?? 0) + ms / N); };
  timeSystems((system, zone, ms) => { add(zone === people[0]!.p.zoneKey ? system : 'the zones with nobody in them', ms); });
  let bytes = 0;
  for (let t = 0; t < N; t++) {
    turn(); const u = process.threadCpuUsage(), a = performance.now(); tickWorld(world, now += 50); add('STEP', performance.now() - a);
    for (const { p, view } of people) { const z = zoneOf(world, p), b = performance.now(); collectEvents(view, z, p); bytes += buildSnapshot(view, z, p).length; add((z.tick + p.id) % 4 === 0 ? 'SNAPSHOTS with those far off' : 'SNAPSHOTS', performance.now() - b); p.outbox.length = 0; }
    { const v = process.threadCpuUsage(u); add('ALL, by the clock', performance.now() - a); add('ALL, as charged to us', (v.user + v.system) / 1000); }
    // Would-be costs, beside the real ones.
    { const { p } = people[0]!, z = zoneOf(world, p), all = z.roster ??= [...z.entities.values()]; let n = 0;
      let c = performance.now(); for (const e of all) { const dx = e.move.x - p.move.x, dz = e.move.z - p.move.z; if (dx * dx + dz * dz < AOI_LEAVE * AOI_LEAVE) n++; } add('? one walk over everybody', performance.now() - c);
      c = performance.now(); n += z.grid.query(p.move.x, p.move.z, AOI_LEAVE, near).length; add('? the grid, as far as a snapshot sees', performance.now() - c);
      c = performance.now(); n += z.grid.query(p.move.x, p.move.z, AFAR_BIG_M + AFAR_SLACK_M, near).length; add('? the grid, as far as anybody sees', performance.now() - c); if (n < 0) console.log(n); }
    for (const z of world.zones.values()) z.events.length = 0;
    if (t % 4 === 0) await new Promise((r) => { setTimeout(r, 1); });
  }
  timeSystems(null); by.set('bytes a second and player', (bytes / N) * 20 / people.length);
  return by;
}
const dev = (cmd: never): void => { for (const { p } of people) runDevCommand(world, p, cmd); };
for (const where of ['briarvale', 'continent']) {
  dev({ k: 'ready', level: where === 'briarvale' ? 7 : 12, stay: true } as never); dev({ k: 'god', on: true } as never);
  if (where === 'continent') dev({ k: 'goto', to: 'hollowdown' } as never); else people.forEach(({ p }, i) => { runDevCommand(world, p, { k: 'teleport', x: 240 + i * 8, z: 95 }); });
  for (let i = 0; i < 600; i++) { turn(); tickWorld(world, now += 50); for (const { p, view } of people) { buildSnapshot(view, zoneOf(world, p), p); p.outbox.length = 0; } for (const z of world.zones.values()) z.events.length = 0; if (i % 4 === 0) await new Promise((r) => { setTimeout(r, 10); }); }
  await measure();
  const z = zoneOf(world, people[0]!.p), rows: [string, Row][] = [];
  // We stay on the first processor. Its twin shares the insides of the same core with it; the rest share only the last cache and the memory.
  const twin = readFileSync('/sys/devices/system/cpu/cpu0/topology/thread_siblings_list', 'utf8').trim(), others = [0, 1, 2, 3].filter((c) => !twin.split(/[,-]/).map(Number).includes(c)), run = async (name: string, on: string, n: number): Promise<void> => {
    const stress = n ? spawn('taskset', ['-c', on, 'stress-ng', '--stream', String(n), '--timeout', '600'], { stdio: 'ignore' }) : null; await new Promise((r) => { setTimeout(r, 2000); });
    rows.push([name, await measure()]); if (stress) { stress.kill('SIGINT'); await new Promise((r) => { setTimeout(r, 1500); }); }
  };
  execSync(`taskset -acp 0 ${process.pid}`);
  await run('in peace', '', 0); await run(`memory, ${others.length} on other cores (${others.join()})`, others.join(), others.length); await run(`memory, on our twin as well (1,2,3; twins ${twin})`, '1,2,3', 3); await run('one on our own processor', '0', 1); await run('in peace again', '', 0);
  console.log(`\n${where}: ${z.entities.size} in the zone, ${z.lively.size} looked at in every step; ms a step: ${rows.map(([n], i) => `[${i}] ${n}`).join(' ')}`);
  for (const k of [...rows[0]![1]].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k]) => k)) console.log(`${k.padEnd(42)} ${rows.map(([, r]) => (r.get(k) ?? 0).toFixed(3).padStart(8)).join('')}`);
}
process.exit(0);
