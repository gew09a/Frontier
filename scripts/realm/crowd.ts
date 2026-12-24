import { ENEMIES, OPEN_CAMPS, aggroReach, BOOKS, CELL_M, CONTINENT_BOUNDS as b, contRoadDistance, contSlope, holdOn, lengthOf, mulberry32, planOf, realmCell, regionAt, waterAt, waystoneAt, waystoneSites, type RealmSpawn, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { afoot } from './afoot.ts';
/**
 * How lived in the countries are, counted without the simulation, over all of them in a minute: `npx tsx scripts/realm/crowd.ts [region ...]`.
 * Thirty runs each over open ground and along the ways from waystone to waystone. Hubs and the ground of the Host do not
 * count as gaps. pulls/min: groups one draws to oneself running straight ahead at their level, without looking.
 * The ways are those of somebody who does not like to swim (afoot.ts). Where a country is too steep for a straight run of
 * 420 m, shorter ones are taken.
 */
installRealLand();
const PACE = 7, near = (x: number, z: number, r: number): RealmSpawn[] => { const o: RealmSpawn[] = []; for (let i = Math.floor((x - r) / CELL_M); i <= Math.floor((x + r) / CELL_M); i++) for (let k = Math.floor((z - r) / CELL_M); k <= Math.floor((z + r) / CELL_M); k++) for (const s of realmCell(i, k).spawns) if (Math.hypot(s.x - x, s.z - z) < r) o.push(s); return o; };
const mean = (v: number[]): number => v.reduce((a, c) => a + c, 0) / Math.max(1, v.length), only = process.argv.slice(2), RUNS = 30;
for (const how of ['open', 'road']) { console.log(how); for (const { id } of BOOKS) {
  if (only.length && !only.includes(id)) continue;
  const rng = mulberry32(17), plans = BOOKS.map((q) => planOf(q.id)!), t0 = performance.now();
  // Ground nobody hostile may enter does not count: a hub is no gap, and the Host has its own people.
  const quiet = (x: number, z: number): boolean => plans.some((p) => p.safe.some((s) => s.town && Math.hypot(s.x - x, s.z - z) < s.r + 18)) || holdOn(x, z, 10) !== null;
  const dry = (x: number, z: number): boolean => regionAt(x, z) === id && (waterAt(x, z)?.depth ?? 0) < 0.8 && contSlope(x, z) < 0.9, stones = waystoneSites().filter((q) => q.region === id).map((q) => waystoneAt(q));
  const first: number[] = [], gaps: number[] = [], share: number[] = [], bodies: number[] = [], pulls: number[] = [], of = [0, 0, 0], kinds = new Set<string>(); let mild = 0, all = 0, worstAt = '', worst = 0;
  for (let j = 0, tries = 0; j < RUNS && tries < 6000; tries++) {
    let at: (s: number) => { x: number; z: number }, L = tries < 2500 ? 420 : 210;
    if (how === 'road') { const q = stones[Math.floor(rng() * stones.length)]!, o = stones.filter((t) => t !== q)[Math.floor(rng() * (stones.length - 1))]!, way = afoot(q, o); if (!way) continue; L = Math.min(1300, lengthOf(way)); if (L < 300) continue;
      at = (s) => { let left = s; for (let i = 1; i < way.length; i++) { const u = way[i - 1]!, v = way[i]!, l = Math.hypot(v.x - u.x, v.z - u.z); if (left <= l) return { x: u.x + ((v.x - u.x) * left) / l, z: u.z + ((v.z - u.z) * left) / l }; left -= l; } return way.at(-1)!; };
    } else { const x = b.minX + rng() * (b.maxX - b.minX), z = b.minZ + rng() * (b.maxZ - b.minZ), a = rng() * 6.283; at = (s) => ({ x: x + Math.sin(a) * s, z: z + Math.cos(a) * s }); let ok = true; for (let s = 0; s <= L; s += 20) { const c = at(s); if (!dry(c.x, c.z)) { ok = false; break; } } if (!ok) continue; }
    j++; const pulled = new Set<number>(), whose = [0, 0, 0]; let f = -1, clock = 0, last = 0, gap = 0, seen = 0, n = 0;
    for (let s = 0; s < L; s += PACE / 2) { const c = at(s); if (quiet(c.x, c.z)) { if (f < 0) { clock = 0; last = 0; } else last = clock; continue; } clock += 0.5; n++; const l = near(c.x, c.z, 30); if (l.length) { if (f < 0) f = clock; last = clock; seen++; for (const q of l) { if (!q.mild && Math.hypot(q.x - c.x, q.z - c.z) < aggroReach(ENEMIES[q.enemy], q.level, q.level) && !pulled.has(q.camp)) { pulled.add(q.camp); whose[q.camp >= OPEN_CAMPS ? 2 : q.area ? 0 : 1]!++; } kinds.add(q.enemy); all++; if (q.mild) mild++; } } else { gap = Math.max(gap, clock - last); if (clock - last > worst) { worst = clock - last; worstAt = `${Math.round(c.x)},${Math.round(c.z)} road ${Math.round(contRoadDistance(c.x, c.z))}`; } } if (n % 24 === 0) bodies.push(near(c.x, c.z, 100).length); }
    pulls.push(pulled.size / Math.max(0.2, clock / 60)); whose.forEach((v, i) => { of[i]! += v / Math.max(0.2, clock / 60) ; }); first.push(f < 0 ? L / PACE : f); gaps.push(gap); share.push(seen / Math.max(1, n));
  }
  console.log(`${id.padEnd(12)} first ${mean(first).toFixed(1).padStart(4)}  gap ${mean(gaps).toFixed(1).padStart(4)} worst ${Math.max(...gaps).toFixed(0).padStart(3)} (${worstAt})  share ${(100 * mean(share)).toFixed(0)}%  kinds ${kinds.size}  mild ${Math.round(100 * mild / Math.max(1, all))}%  pulls/min ${mean(pulls).toFixed(1)} (places ${(of[0]! / pulls.length).toFixed(1)}, roamers ${(of[1]! / pulls.length).toFixed(1)}, second layer ${(of[2]! / pulls.length).toFixed(1)}; ${pulls.length} runs)  bodies<100 ${mean(bodies).toFixed(0)} most ${Math.max(...bodies)}  ${Math.round(performance.now() - t0)} ms`);
} }
