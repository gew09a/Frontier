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
/** Only with --expose-gc: without it, memory shows when the collector last felt like it. */
const { gc } = globalThis as { gc?: () => void };
const q = (l: number[], k: number): string => ([...l].sort((x, y) => x - y)[Math.floor(l.length * k)] ?? 0).toFixed(1);
let now = 0, times: number[] = [], snaps: number[] = [];
for (let t = 1; t <= T; t++) {
  for (const w of people) {
    if (w.left-- <= 0) { w.left = 40 + rng() * 160; w.a = Math.hypot(w.p.move.x, w.p.move.z) > 4500 ? Math.atan2(-w.p.move.x, -w.p.move.z) : w.a + (rng() - 0.5) * 2.6; }
    // Travelling: every few minutes somewhere else altogether.
    if (rng() < 1 / 4000) { const o = people[Math.floor(rng() * N)]!.p.move; teleportPlayer(zone, w.p, o.x + 300 * (rng() - 0.5), o.z + 300 * (rng() - 0.5)); }
    const c = w.p.control;
    for (let i = 0; i < 3; i++) c.queue.push({ seq: ++c.receivedSeq, mx: Math.sin(w.a), mz: Math.cos(w.a), yaw: w.a, jump: false, my: 0, fast: false, at: now });
    c.lastCommandAt = now;
  }
  // The planter answers between two ticks, as it does in a real server.
  if (t % 5 === 0) await new Promise((r) => { setTimeout(r, 12); });
  const a = cpu();
  tickWorld(world, now += 50);
  const b = cpu();
  for (const w of people) { collectEvents(w.view, zone, w.p); w.p.outbox.length = 0; buildSnapshot(w.view, zone, w.p); }
  zone.events.length = 0;
  times.push(b - a); snaps.push(cpu() - b);
  if (t % 1200 !== 0 && t !== T) continue;
  gc?.();
  const mean = (l: number[]): string => (l.reduce((x, y) => x + y, 0) / l.length).toFixed(1);
  console.log(`min ${(t / 1200).toFixed(0)}: ${N} people, tick mean ${mean(times)}, p95 ${q(times, 0.95)}, max ${q(times, 0.9999)} ms; snapshots mean ${mean(snaps)}, p95 ${q(snaps, 0.95)} ms; ${zone.enemies.size} enemies, ${zone.awake.size} awake, ${zone.life!.cells.size} cells, ${zone.land!.held} blocks, heap ${(process.memoryUsage().heapUsed / 2 ** 20).toFixed(0)} MB, faults ${zone.faults.length}`);
  times = []; snaps = [];
}
process.exit(0);
