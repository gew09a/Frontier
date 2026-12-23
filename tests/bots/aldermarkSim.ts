/**
 * The simulation alone, without sockets: N people walking on the continent, and how much computing a
 * tick takes. `npx tsx tests/bots/aldermarkSim.ts [people] [ticks]`; with --cpu-prof it says where.
 */
import { CONTINENT, contSlope, mulberry32, regionAt, waterAt } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { startPlanter } from '../../packages/server/src/world/aldermark/planter.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { buildSnapshot, collectEvents, createView, primeView } from '../../packages/server/src/net/snapshots.ts';
installRealLand();
if (!process.argv.includes('--alone')) startPlanter(console.log);
const N = Number(process.argv[2] ?? 100), T = Number(process.argv[3] ?? 1200), rng = mulberry32(3), world = createWorld([CONTINENT], 5, 0, { start: 'continent' }), zone = world.zones.get('continent')!;
const people: { p: any; a: number; left: number; view: any }[] = [];
while (people.length < N) { const x = (rng() - 0.5) * 9600, z = (rng() - 0.5) * 9600; if (regionAt(x, z) === null || waterAt(x, z) || contSlope(x, z) > 0.6) continue; const p = spawnPlayer(zone, `P${people.length}`, 'warrior'); p.god = true; teleportPlayer(zone, p, x, z); const view = createView(); primeView(view, p); people.push({ p, a: rng() * 6.28, left: 0, view }); }
/** Computing time of this thread, not time on the wall: other things run on this machine too. */
const thread = (process as { threadCpuUsage?: typeof process.cpuUsage }).threadCpuUsage ?? process.cpuUsage, cpu = (): number => { const u = thread.call(process); return (u.user + u.system) / 1000; };
let now = 0; const times: number[] = [], snaps: number[] = [];
for (let t = 0; t < T; t++) {
  for (const w of people) { if (w.left-- <= 0) { w.left = 40 + rng() * 160; w.a += (rng() - 0.5) * 2.6; } const c = w.p.control; for (let i = 0; i < 3; i++) c.queue.push({ seq: ++c.receivedSeq, mx: Math.sin(w.a), mz: Math.cos(w.a), yaw: w.a, jump: false, my: 0, fast: false, at: now }); c.lastCommandAt = now; }
  if (t % 10 === 0) await new Promise((r) => { setTimeout(r, 25); });
  const a = cpu(); tickWorld(world, now += 50); const b = cpu(); 
  for (const w of people) { collectEvents(w.view, zone, w.p); w.p.outbox.length = 0; buildSnapshot(w.view, zone, w.p); }
  zone.events.length = 0;
  if (t > 100) { times.push(b - a); snaps.push(cpu() - b); }
}
const q = (l: number[], k: number) => [...l].sort((x, y) => x - y)[Math.floor(l.length * k)]!.toFixed(2);
console.log(`${N} people, ${T} ticks: tick median ${q(times, 0.5)}, p95 ${q(times, 0.95)}, max ${q(times, 0.9999)} ms; snapshots median ${q(snaps, 0.5)}, p95 ${q(snaps, 0.95)} ms; ${zone.enemies.size} enemies, ${[...zone.enemies.values()].filter((e) => zone.now <= e.awakeUntil).length} awake, ${zone.life!.cells.size} cells, faults ${zone.faults.length}`);
process.exit(0);
