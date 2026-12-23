import { BRIARVALE, mulberry32 } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';

/** What a tick of Briarvale costs with so many people spread over it, in time of this thread and not of the clock on the wall. `npx tsx scripts/realm/valeCost.ts [players 25] [ticks 1200]` */
const [people = '25', ticks = '1200'] = process.argv.slice(2), rng = mulberry32(4), world = createWorld([BRIARVALE], 3, 0, { start: 'briarvale' }), zone = [...world.zones.values()][0]!;
const cpu = (): number => { const c = (process as unknown as { threadCpuUsage(): { user: number; system: number } }).threadCpuUsage(); return (c.user + c.system) / 1000; };
const all = Array.from({ length: Number(people) }, (_, i) => { const p = spawnPlayer(zone, `P${i}`, 'ranger'); p.god = true; p.mods = { ...p.mods, taken: 0 }; p.move.x = (rng() - 0.5) * 480; p.move.z = (rng() - 0.5) * 480; zone.grid.update(p); return { p, a: rng() * 6.283 }; });
const times: number[] = [];
for (let t = 0; t < Number(ticks) + 200; t++) {
  for (const q of all) { q.a += (rng() - 0.5) * 0.1; const x = q.p.move.x + Math.sin(q.a) * 0.35, z = q.p.move.z + Math.cos(q.a) * 0.35; if (Math.hypot(x, z) > 270) q.a += 1.6; else { q.p.move.x = x; q.p.move.z = z; zone.grid.update(q.p); } }
  const from = cpu(); tickWorld(world, world.now + 50); if (t >= 200) times.push(cpu() - from);
}
times.sort((a, b) => a - b);
console.log(`${people} players, ${zone.enemies.size} enemies, ${zone.npcs.size} people and things: mean ${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2)} ms, p95 ${times[Math.floor(times.length * 0.95)]!.toFixed(2)}, p99 ${times[Math.floor(times.length * 0.99)]!.toFixed(2)}`);
process.exit(0);
