import { CELL_M, CONTINENT, TICK_MS, contRoads, realmCell, regionAt } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * Somebody runs along the roads of the continent, in the real simulation, always two levels below the nearest one who would
 * attack, and whoever goes for them is written down. `npx tsx scripts/sense/walk.ts [stretches 24] [metres 700]`
 */
const count = Number(process.argv[2] ?? 24), LONG = Number(process.argv[3] ?? 700), PACE = 7;
installRealLand();
const world = createWorld([CONTINENT], 3, 0, { start: 'continent' }), zone = [...world.zones.values()][0]!, p = spawnPlayer(zone, 'Una', 'warrior');
p.god = true;
const by = new Map<string, number>(); let now = 0, metres = 0, pulls = 0, beset = 0, ticks = 0, seen = 0, looks = 0;
const roads = contRoads().map((r) => { const cum = [0]; for (let i = 1; i < r.points.length; i++) cum.push(cum[i - 1]! + Math.hypot(r.points[i]!.x - r.points[i - 1]!.x, r.points[i]!.z - r.points[i - 1]!.z)); return { pts: r.points, cum, l: cum.at(-1)! }; }).filter((r) => r.l > LONG), total = roads.reduce((s, r) => s + r.l, 0);
const on = (r: (typeof roads)[number], s: number) => { let i = 1; while (i < r.pts.length - 1 && r.cum[i]! < s) i++; const a = r.pts[i - 1]!, b = r.pts[i]!, k = Math.max(0, Math.min(1, (s - r.cum[i - 1]!) / (r.cum[i]! - r.cum[i - 1]! || 1))); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
const level = (x: number, z: number): number => { let best = 1, d = Infinity; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const s of realmCell(Math.floor(x / CELL_M) + i, Math.floor(z / CELL_M) + k).spawns) { const q = Math.hypot(s.x - x, s.z - z); if (!s.mild && q < d) { d = q; best = s.level; } } return Math.max(1, best - 2); };
for (let n = 0; n < count; n++) {
  let at = ((n + 0.5) / count) * total, r = roads[0]!; for (const q of roads) { r = q; if (at <= q.l) break; at -= q.l; }
  const from = Math.max(0, Math.min(r.l - LONG, at - LONG / 2)), been = new Set<number>(), here = on(r, from), region = regionAt(here.x, here.z);
  p.level = level(here.x, here.z); let mine = 0;
  const go = (s: number): void => { const q = on(r, s); p.move.x = q.x; p.move.z = q.z; p.move.y = zone.collision.height(q.x, q.z); zone.grid.update(p); };
  // The country has to wake up first, and everybody to find his feet.
  go(from); for (const e of zone.enemies.values()) e.threat.entries.delete(p.id);
  for (let t = 0; t < 4000; t += TICK_MS) { go(from); tickWorld(world, now += TICK_MS); }
  for (const e of zone.enemies.values()) if (e.threat.entries.has(p.id)) been.add(e.id);
  for (let s = from; s < from + LONG; s += (PACE * TICK_MS) / 1000) {
    go(s); tickWorld(world, now += TICK_MS); ticks++;
    if (ticks % 100 === 0) { const q = p.move; p.level = level(q.x, q.z); looks++; for (const e of zone.enemies.values()) if (e.state !== 'dead' && Math.hypot(e.move.x - q.x, e.move.z - q.z) < 60) seen++; }
    let any = false;
    for (const e of zone.enemies.values()) { if (!e.threat.entries.has(p.id)) continue; any = true; if (been.has(e.id)) continue; been.add(e.id); mine++; pulls++; const src = e.march ? (e.march.siege?.startsWith('war:') ? 'war party' : 'patrol') : e.slot && 'hold' in e.slot.spawn ? 'garrison' : e.slot ? 'camp' : 'other', k = `${src} ${e.def.id}`; by.set(k, (by.get(k) ?? 0) + 1); if (process.argv.includes('--list')) console.log(k, `at ${e.move.x.toFixed(0)} ${e.move.z.toFixed(0)}, the player level ${p.level} at ${p.move.x.toFixed(0)} ${p.move.z.toFixed(0)}`); }
    if (any) beset++;
  }
  metres += LONG; console.log(`${String(region).padEnd(12)} ${mine} on ${LONG} m`);
}
const src = new Map<string, number>(); for (const [k, n] of by) { const s = k.split(' ')[0]!; src.set(s, (src.get(s) ?? 0) + n); }
console.log(`${(metres / 1000).toFixed(1)} km: ${pulls} went for the traveller, ${(pulls / (metres / 1000)).toFixed(2)} a kilometre; ${((beset / ticks) * 100).toFixed(1)} % of the time somebody was at their heels; ${(seen / Math.max(1, looks)).toFixed(1)} of them in sight within 60 m`, Object.fromEntries(src));
process.exit(0);
