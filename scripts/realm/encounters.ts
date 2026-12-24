import { BRIARVALE, CONTINENT, VALE_ROADS, waystoneAt, waystoneSites, lengthOf, CONTINENT_BOUNDS, REGIONS, VALE_BOUNDS, contSlope, mulberry32, regionAt, waterAt, TICK_MS, type RegionId } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { afoot } from './afoot.ts';

/**
 * How empty the world feels to somebody who runs across it: straight lines over open ground at running pace, in the real
 * simulation, counting who is in sight. `npx tsx scripts/realm/encounters.ts [region|briarvale|all] [journeys 6]`
 * `road` as the third word: along the ways people take from waystone to waystone instead.
 *   first: seconds until the first enemy within 30 m; gap: the longest stretch without one; share: how much of the time there is one
 */
const [which = 'all', count = '6', how = 'open'] = process.argv.slice(2), PACE = 7, SEEN = 30, FAR = 60;
installRealLand();
const along = (way: readonly { x: number; z: number }[]) => (s: number): { x: number; z: number } => { let left = s; for (let i = 1; i < way.length; i++) { const u = way[i - 1]!, v = way[i]!, l = Math.hypot(v.x - u.x, v.z - u.z); if (left <= l) return { x: u.x + ((v.x - u.x) * left) / l, z: u.z + ((v.z - u.z) * left) / l }; left -= l; } return way.at(-1)!; };
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const list = which === 'all' ? ['briarvale', ...Object.keys(REGIONS)] : which.split(',');
for (const name of list) {
  const vale = name === 'briarvale', world = createWorld([vale ? BRIARVALE : CONTINENT], 3, 0, { start: vale ? 'briarvale' : 'continent' }), zone = [...world.zones.values()][0]!, rng = mulberry32(17), p = spawnPlayer(zone, 'Una', 'ranger');
  p.god = true; p.mods = { ...p.mods, taken: 0 };
  const b = vale ? VALE_BOUNDS : CONTINENT_BOUNDS, dry = (x: number, z: number): boolean => vale ? Math.hypot(x, z) < 290 : regionAt(x, z) === name as RegionId && (waterAt(x, z)?.depth ?? 0) < 0.8 && contSlope(x, z) < 0.9;
  const firsts: number[] = [], gaps: number[] = [], share: number[] = [], within60: number[] = [], busy: number[] = [], kinds = new Set<string>();
  const stones = vale ? [] : waystoneSites().filter((q) => q.region === name).map((q) => waystoneAt(q));
  for (let j = 0, tries = 0; j < Number(count) && tries < 4000; tries++) {
    let at: (s: number) => { x: number; z: number }, LONG_M = 420;
    if (how === 'road' && vale) {
      // The vale's roads as they are, from one end to the other, there and back.
      const w = VALE_ROADS[j % VALE_ROADS.length]!.points; const way = j % (VALE_ROADS.length * 2) < VALE_ROADS.length ? w : [...w].reverse(); LONG_M = lengthOf(way); at = along(way);
    } else if (how === 'road') {
      if (stones.length < 2) break;
      const q = stones[Math.floor(rng() * stones.length)]!, o = stones.filter((t) => t !== q)[Math.floor(rng() * (stones.length - 1))]!, way = afoot(q, o); if (!way) continue; LONG_M = Math.min(1300, lengthOf(way)); if (LONG_M < 300) continue;
      at = along(way);
    } else {
      const x = b.minX + rng() * (b.maxX - b.minX), z = b.minZ + rng() * (b.maxZ - b.minZ), a = rng() * 6.283; at = (s) => ({ x: x + Math.sin(a) * s, z: z + Math.cos(a) * s });
      let ok = true; for (let s = 0; s <= LONG_M; s += 20) { const c = at(s); if (!dry(c.x, c.z)) { ok = false; break; } }
      if (!ok) continue;
    }
    j++; const { x, z } = at(0);
    let first = -1, last = 0, gap = 0, seen = 0, far = 0, n = 0;
    p.move.x = x; p.move.z = z; zone.grid.update(p); for (let i = 0; i < 40; i++) { p.hp = p.stats.maxHp; tickWorld(world, world.now + TICK_MS); p.move.x = x; p.move.z = z; }
    for (let s = 0; s < LONG_M; s += PACE / 2) {
      const c = at(s); p.move.x = c.x; p.move.z = c.z; zone.grid.update(p); p.hp = p.stats.maxHp;
      for (let i = 0; i < 10; i++) tickWorld(world, world.now + TICK_MS);
      const t = s / PACE, near = [...zone.enemies.values()].filter((e) => e.state !== 'dead').map((e) => ({ e, d: Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) }));
      // Of those one could see who are not fighting: how many walk, or do something.
      const calm = near.filter((q) => q.d < FAR && q.e.state === 'idle'); if (calm.length) busy.push(calm.filter((q) => q.e.ai.doing !== null || q.e.spd > 0.3).length / calm.length);
      n++; if (near.some((q) => q.d < FAR)) far++;
      if (near.some((q) => q.d < SEEN)) { if (first < 0) first = t; gap = Math.max(gap, t - last); last = t; seen++; for (const q of near) if (q.d < SEEN) kinds.add(q.e.def.id); }
    }
    gap = Math.max(gap, LONG_M / PACE - last); firsts.push(first < 0 ? LONG_M / PACE : first); gaps.push(gap); share.push(seen / n); within60.push(far / n);
  }
  console.log(`${name.padEnd(12)} first ${mean(firsts).toFixed(0).padStart(3)} s, longest gap ${mean(gaps).toFixed(0).padStart(3)} s (worst ${Math.max(...gaps).toFixed(0)}), one within 30 m ${(mean(share) * 100).toFixed(0).padStart(3)} %, within 60 m ${(mean(within60) * 100).toFixed(0).padStart(3)} % of the time, busy ${(mean(busy) * 100).toFixed(0)} %, ${kinds.size} kinds, ${firsts.length} runs`);
}
process.exit(0);
