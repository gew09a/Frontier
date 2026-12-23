import { CONTINENT } from '@frontier/shared';
import { startServer } from '../../packages/server/src/server.ts';

/** The continent alone, nothing saved, telling aldermark.ts how it is doing. */
export interface LandVitals {
  /** Computing time of this process from one tick to the next: ticks, messages, everything. On a busy machine the only number that is about us. */
  cpuP95: number;
  spanMs: number; ticks: number; mean: number; p95: number; max: number; skipped: number; cpuPerTick: number; heapMb: number; rssMb: number;
  players: number; enemies: number; awake: number; cells: number; blocks: number; graves: number; faults: number;
}
const { gc } = globalThis as { gc?: () => void };
let ticked = performance.now();
let faults = 0, spent = process.cpuUsage(), work: number[] = [];
const s = await startServer({
  ephemeral: true, startZone: 'continent', zones: [CONTINENT], devCommands: true, maxSocketsPerAddress: 1000, rateLimitScale: 1000, seed: 5,
  onTicked() { const at = performance.now(); if (at - ticked > 400) console.log(`server stood still for ${(at - ticked).toFixed(0)} ms at tick ${s?.world.tick}`); ticked = at; const now = process.cpuUsage(); work.push((now.user + now.system - spent.user - spent.system) / 1000); spent = now; },
  log: (l) => { if (/fail|error|exception/i.test(l)) { faults++; if (faults < 20) console.log(l); } },
});
const zone = s.world.zones.get('continent')!;
let since = { tick: s.world.tick, at: performance.now(), cpu: process.cpuUsage(), skipped: 0 };

function vitals(): LandVitals {
  const now = performance.now(), used = process.cpuUsage(since.cpu), ticks = s.world.tick - since.tick, { duration: d, skippedTicks } = s.stats(), skipped = skippedTicks - since.skipped, spanMs = now - since.at;
  const busy = work.sort((a, b) => a - b), cpuP95 = busy[Math.floor(busy.length * 0.95)] ?? 0;
  work = [];
  gc?.();
  const { heapUsed, rss } = process.memoryUsage();
  since = { tick: s.world.tick, at: performance.now(), cpu: process.cpuUsage(), skipped: skippedTicks };
  return {
    cpuP95, spanMs, ticks, mean: d.mean, p95: d.p95, max: d.max, skipped, cpuPerTick: (used.user + used.system) / 1000 / Math.max(1, ticks), heapMb: heapUsed / 2 ** 20, rssMb: rss / 2 ** 20,
    players: zone.players.size, enemies: zone.enemies.size, awake: [...zone.enemies.values()].filter((e) => zone.now <= e.awakeUntil).length, cells: zone.life!.cells.size, blocks: zone.land!.held, graves: zone.life!.graves.size, faults,
  };
}
process.on('message', (m: { q: 'vitals' | 'stop' }) => { if (m.q === 'vitals') process.send!(vitals()); else void s.close().then(() => process.exit(0)); });
process.on('disconnect', () => { void s.close().then(() => process.exit(0)); });
process.send!({ port: s.port });
