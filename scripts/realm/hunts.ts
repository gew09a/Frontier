import { BRIARVALE, mulberry32 } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';

/** How often one sees a hunt who walks about Briarvale for so many minutes, and how it ends. Nothing is started by hand. `npx tsx scripts/realm/hunts.ts [minutes 40]` */
const minutes = Number(process.argv[2] ?? 40), rng = mulberry32(9), world = createWorld([BRIARVALE], 3, 0, { start: 'briarvale' }), zone = [...world.zones.values()][0]!, p = spawnPlayer(zone, 'Una', 'ranger');
p.god = true; let a = 0; const running = new Set<number>(); let begun = 0, caught = 0, away = 0, close = 0; const gaps: number[] = []; let last = 0;
p.move.x = 0; p.move.z = 40;
for (let t = 0; t < minutes * 1200; t++) {
  p.mods = { ...p.mods, taken: 0 }; p.hp = p.stats.maxHp;
  a += (rng() - 0.5) * 0.12; const x = p.move.x + Math.sin(a) * 0.2, z = p.move.z + Math.cos(a) * 0.2;
  if (Math.hypot(x, z) > 262) a += 0.9; else { p.move.x = x; p.move.z = z; zone.grid.update(p); }
  tickWorld(world, world.now + 50);
  for (const e of zone.enemies.values()) {
    if (e.state !== 'dead' && e.ai.state === 'flee' && !running.has(e.id)) { running.add(e.id); begun++; gaps.push((t - last) / 20); last = t; if (Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 45) close++; }
    else if (running.has(e.id) && e.state === 'dead') { running.delete(e.id); caught++; }
    else if (running.has(e.id) && e.ai.state !== 'flee') { running.delete(e.id); away++; }
  }
}
console.log(`${minutes} minutes: ${begun} hunts (${close} of them within 45 m), ${caught} caught, ${away} got away; one every ${(gaps.reduce((x, y) => x + y, 0) / Math.max(1, gaps.length)).toFixed(0)} s, longest wait ${Math.max(0, ...gaps).toFixed(0)} s`);
process.exit(0);
