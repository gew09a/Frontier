import { BOOKS, CONTINENT, FRONTIER, REGIONS, holdDef, lengthOf, mulberry32, planOf, regionAt, wayBetween, waystoneAt, waystoneSites, type RegionId } from '@frontier/shared';
import { createWorld } from '../../packages/server/src/sim/world.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { runColumns, runsNow } from '../../packages/server/src/world/war/columns.ts';
import { pointAt } from '../../packages/server/src/world/war/ways.ts';

/**
 * How often one meets the Host on the road: people run from stone to stone at 7 m/s, and everybody who comes within sight of
 * a patrol, a wagon or a party is counted. And how near their ways come to doors and waystones. `npx tsx scripts/war/travel.ts [journeys per country 12]`
 */
const per = Number(process.argv[2] ?? 12), SEEN_M = 45, PACE = 7;
installRealLand();
const world = createWorld([FRONTIER, CONTINENT], 5, 0, { start: 'continent' }), zone = world.zones.get('continent')!, w = zone.war!, rng = mulberry32(11), stones = waystoneSites().map((s) => ({ ...waystoneAt(s), region: s.region }));
let all = 0, min = 0;
for (const region of Object.keys(REGIONS) as RegionId[]) {
  const here = stones.filter((s) => s.region === region); let met = 0, wagons = 0, seconds = 0, early = 0;
  for (let j = 0; j < per && here.length > 1; j++) {
    const a = here[Math.floor(rng() * here.length)]!, b = here.filter((s) => s !== a)[Math.floor(rng() * (here.length - 1))]!, way = wayBetween(a, b), len = lengthOf(way), seen = new Set<string>();
    const cum = [0]; for (let i = 1; i < way.length; i++) cum.push(cum[i - 1]! + Math.hypot(way[i]!.x - way[i - 1]!.x, way[i]!.z - way[i - 1]!.z));
    for (let s = 0, i = 0; s < len; s += PACE) {
      runColumns(w, 1000); zone.now += 1000; seconds++;
      const p = pointAt({ pts: way, cum, length: len }, s, i); i = p.i;
      for (const c of w.columns) if (!seen.has(c.id) && Math.abs(c.x - p.x) < SEEN_M && Math.hypot(c.x - p.x, c.z - p.z) < SEEN_M && runsNow(w, c)) { seen.add(c.id); met++; if (c.kind === 'wagon') wagons++; if (s < PACE * 60) early++; }
    }
  }
  all += met; min += seconds / 60;
  console.log(`${region.padEnd(12)} ${(seconds / 60).toFixed(0).padStart(4)} min on the road, met ${String(met).padStart(3)} (${wagons} wagons): ${((met / seconds) * 600).toFixed(1)} in ten minutes, ${early} of them in the first minute`);
}
console.log(`all together ${((all / min) * 10).toFixed(1)} in ten minutes`);
// How near they come to where people stand.
const people = BOOKS.flatMap((b) => [...planOf(b.id)!.people].map(([id, p]) => ({ id: String(id), x: p.x, z: p.z }))), near = (list: readonly { x: number; z: number }[], r: number): number => { let n = 0; for (const q of list) if (w.columns.some((c) => c.way.pts.length > 2 && c.way.pts.some((p, i) => i > 0 && Math.abs(p.x - q.x) < 90 && Math.abs(p.z - q.z) < 90 && toLine(q, c.way.pts[i - 1]!, p) < r))) n++; return n; };
function toLine(q: { x: number; z: number }, a: { x: number; z: number }, b: { x: number; z: number }): number { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z); }
console.log(`${near(people, 25)} of ${people.length} people within 25 m of a way, ${near(people, 40)} within 40 m; ${near(stones, 25)} of ${stones.length} stones within 25 m, ${near(stones, 45)} within 45 m`);
void holdDef; void regionAt;
