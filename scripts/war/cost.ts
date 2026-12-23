import { CONTINENT, FRONTIER, HOLDS, mulberry32 } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { startPlanter } from '../../packages/server/src/world/aldermark/planter.ts';
import { runHoldFolk, runWar } from '../../packages/server/src/world/war/run.ts';
import { freeHold } from '../../packages/server/src/world/war/war.ts';

/** What the war costs a tick while many are about: `npx tsx scripts/war/cost.ts [players 100] [ticks 1200]`. A third of them near holds, the rest anywhere on the ways between. */
const [n = 100, ticks = 1200] = process.argv.slice(2).map(Number);
/** Computing time of this thread, not time on the wall: other things run on this machine too. */
const thread = (process as { threadCpuUsage?: typeof process.cpuUsage }).threadCpuUsage ?? process.cpuUsage, cpu = (): number => { const u = thread.call(process); return (u.user + u.system) / 1000; };
installRealLand();
const dismiss = startPlanter(() => {});
const world = createWorld([FRONTIER, CONTINENT], 5, 0, { start: 'continent' }), zone = world.zones.get('continent')!, w = zone.war!, rng = mulberry32(3), list: number[] = [], all: number[] = [];
for (let i = 0; i < HOLDS.length; i += 3) if (HOLDS[i]!.kind !== 'kiln') freeHold(w, HOLDS[i]!.id, null);
const people = Array.from({ length: n }, (_, i) => { const p = spawnPlayer(zone, `P${i}`, 'warrior'), h = HOLDS[Math.floor(rng() * HOLDS.length)]!, c = w.columns[Math.floor(rng() * w.columns.length)]!, at = i % 3 ? { x: c.x + 30, z: c.z + 10 } : { x: h.x + h.r + 20, z: h.z }; p.god = true; teleportPlayer(zone, p, at.x, at.z); return p; });
let now = 0;
// The other thread plants meanwhile, as on a real server.
for (let t = 0; t < 400; t++) { tickWorld(world, now += 50); if (t % 4 === 0) await new Promise((r) => setTimeout(r, 25)); }
for (let t = 0; t < ticks; t += 20) {
  const a = cpu(); for (let k = 0; k < 20; k++) tickWorld(world, now += 50); all.push((cpu() - a) / 20);
  // The same by itself, a second of it: nothing else has happened since, so this is the war and nothing but the war.
  const b = cpu(); for (let k = 0; k < 20; k++) { zone.tick++; zone.now = now += 50; runHoldFolk(zone); runWar(zone); } list.push((cpu() - b) / 20);
  for (const p of people) p.outbox.length = 0;
}
const p = (l: number[], q: number): string => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)]!.toFixed(2), mean = (l: number[]): string => (l.reduce((s, v) => s + v, 0) / l.length).toFixed(3);
console.log(`${n} players, ${ticks} ticks, ${w.columns.filter((c) => c.real).length} of ${w.columns.length} columns real, ${[...w.holds.values()].filter((h) => h.layout).length} holds laid out, ${zone.enemies.size} enemies`);
console.log(`war   mean ${mean(list)} ms, p95 ${p(list, 0.95)}, p99 ${p(list, 0.99)}\nwhole mean ${mean(all)} ms, p95 ${p(all, 0.95)}`);
dismiss();
