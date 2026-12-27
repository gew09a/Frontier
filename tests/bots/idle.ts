/**
 * Where does one player who only stands there cost the server the most? He is put down on every so many metres of a piece of land, also where
 * nobody can follow him: on rocks, on ledges, in the water. What a tick takes there is measured, and the dearest places are listed.
 *
 *   npx tsx tests/bots/idle.ts <briarvale|continent> <x0> <z0> <x1> <z1> [metres apart: 6] [level: 7] [seconds at each: 12]
 */
import { BRIARVALE, CONTINENT, FRONTIER, SANDBOX, isWall } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

const [where = 'briarvale', ...numbers] = process.argv.slice(2), [x0 = 230, z0 = 60, x1 = 300, z1 = 130, apart = 6, level = 7, seconds = 12] = numbers.map(Number);
installRealLand();
const world = createWorld([SANDBOX, FRONTIER, BRIARVALE, CONTINENT], 5, 0, { start: 'briarvale' }), zone = world.zones.get(where)!, w = zone.collision;
const p = spawnPlayer(world.startZone, 'Idler', 'warrior');
p.god = true; p.level = level; p.self.level = level;
let now = 0; const tick = (): number => { const t = performance.now(); tickWorld(world, now += 50); zone.events.length = 0; return performance.now() - t; };
for (let i = 0; i < 100; i++) tick();
const list: { x: number; z: number; mean: number; p95: number; most: number; after: number; what: string }[] = [];
for (let x = x0; x <= x1; x += apart) for (let z = z0; z <= z1; z += apart) {
  teleportPlayer(zone, p, x, z);
  // The land round him is planted first; that is another matter.
  for (let i = 0; i < 20; i++) tick();
  const times: number[] = []; for (let i = 0; i < seconds * 20; i++) times.push(tick());
  times.sort((a, b) => a - b);
  let after = 0; for (const e of zone.enemies.values()) if (e.threat.entries.has(p.id)) after++;
  const q = w.water?.(x, z), deep = q ? q.level - w.height(x, z) : 0;
  list.push({ x, z, mean: times.reduce((a, b) => a + b, 0) / times.length, p95: times[Math.floor(times.length * 0.95)]!, most: times.at(-1)!, after, what: `${isWall(w, x, z) ? 'wall ' : ''}${deep > 0.5 ? `water ${deep.toFixed(1)} ` : ''}h ${w.height(x, z).toFixed(1)}` });
}
list.sort((a, b) => b.mean - a.mean);
const all = list.reduce((n, l) => n + l.mean, 0) / list.length;
console.log(`${where}: ${list.length} places, ${all.toFixed(2)} ms a tick in the middle, half of them below ${list[list.length >> 1]!.mean.toFixed(2)}`);
for (const l of list.slice(0, 14)) console.log(`  ${l.x}/${l.z}  mean ${l.mean.toFixed(1)}  p95 ${l.p95.toFixed(1)}  most ${l.most.toFixed(1)} ms, ${l.after} after him, ${l.what}`);
