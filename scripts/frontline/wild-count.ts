import { CELL_M, CONTINENT, CONTINENT_BOUNDS, ENEMIES, contSlope, regionAt, waterAt, type EnemyId } from '@frontier/shared';
import { FRONT_PLAN } from '@frontier/shared/frontline';
import { createWorld } from '../../packages/server/src/sim/world.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { wallClock } from '../../packages/server/src/world/vale/night.ts';

/**
 * How alive the country is: what lives within 120 m of somebody who stands somewhere away from the places. Asks the same sources the server asks
 * when he gets there, so it counts what would be there and not what a table says.
 *   WORLD=frontline npx tsx scripts/frontline/wild-count.ts [points=1500] [land=shore] [ours]
 * `ours`: as if every place of it were ours and secured.
 * DESIGN-3, section 4: 10 to 20 nearly everywhere, by day and by night.
 */
const SIGHT = 120, points = Number(process.argv[2] ?? 1500), land = process.argv[3] ?? 'shore';
installRealLand();
const zone = createWorld([CONTINENT], 3, 0, { start: 'continent' }).startZone, sources = zone.life!.sources.filter((s) => !s.below), portal = FRONT_PLAN.portal;
if (process.argv[4] === 'ours') for (const n of Object.values(warIn(zone)!.war.nodes)) n.phase = 'pacified';
const mine = new Set(FRONT_PLAN.lands.find((l) => l.id === land)!.countries.map((c) => c.id as string)), b = CONTINENT_BOUNDS;
let seed = 7; const rng = (): number => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) / 16777216; };
interface One { x: number; z: number; enemy: EnemyId; level: number }
const cells = new Map<string, One[]>(); let asked = 0, ms = 0;
function cell(cx: number, cz: number): One[] {
  const key = `${cx},${cz}`, had = cells.get(key); if (had) return had;
  const t = performance.now(), out: One[] = []; for (const s of sources) for (const e of s.cell(cx, cz, zone)?.spawns ?? []) out.push({ x: e.x, z: e.z, enemy: e.enemy, level: e.level ?? 0 });
  ms += performance.now() - t; asked++; cells.set(key, out); return out;
}
const stand: { x: number; z: number; country: string; d: number }[] = [];
while (stand.length < points) {
  const x = b.minX + rng() * (b.maxX - b.minX), z = b.minZ + rng() * (b.maxZ - b.minZ), country = regionAt(x, z);
  if (country === null || !mine.has(country) || waterAt(x, z) || contSlope(x, z) > 0.7 || FRONT_PLAN.nodes.some((n) => Math.hypot(n.x - x, n.z - z) < n.r + 60)) continue;
  stand.push({ x, z, country, d: Math.hypot(x - portal.x, z - portal.z) });
}
const at = (l: number[], q: number): number => [...l].sort((a, c) => a - c)[Math.min(l.length - 1, Math.floor(q * l.length))] ?? 0, pc = (n: number, of: number): string => `${Math.round((n / of) * 100)}%`.padStart(4);
const DAY = 24 * 60_000;
for (const [when, now] of [['day', DAY], ['night', 0]] as const) {
  wallClock.now = () => now; cells.clear();
  const seen = stand.map((p) => { const l: One[] = []; for (let cx = Math.floor((p.x - SIGHT) / CELL_M); cx <= Math.floor((p.x + SIGHT) / CELL_M); cx++) for (let cz = Math.floor((p.z - SIGHT) / CELL_M); cz <= Math.floor((p.z + SIGHT) / CELL_M); cz++) for (const e of cell(cx, cz)) if (Math.hypot(e.x - p.x, e.z - p.z) <= SIGHT) l.push(e); return { ...p, n: l.length, kinds: new Set(l.map((e) => e.enemy)).size, level: l.length ? l.reduce((s, e) => s + e.level, 0) / l.length : NaN, l }; });
  const row = (name: string, l: typeof seen): void => { if (!l.length) return; const n = l.map((s) => s.n), lv = l.filter((s) => s.n > 0); console.log(`${when.padEnd(5)} ${name.padEnd(16)} ${String(l.length).padStart(5)} points: living median ${String(at(n, 0.5)).padStart(2)} (one in ten below ${String(at(n, 0.1)).padStart(2)}, one in ten above ${String(at(n, 0.9)).padStart(2)}), 10 or more at ${pc(n.filter((q) => q >= 10).length, n.length)}, fewer than 5 at ${pc(n.filter((q) => q < 5).length, n.length)}, kinds ${(l.reduce((s, q) => s + q.kinds, 0) / l.length).toFixed(1)}, power ${lv.length ? Math.round((lv.reduce((s, q) => s + q.level, 0) / lv.length) * 10 - 20) : '-'}`); };
  row('everywhere', seen);
  for (const c of mine) row(c, seen.filter((s) => s.country === c));
  for (const [lo, hi] of [[0, 300], [300, 600], [600, 1000], [1000, 1600], [1600, 9999]] as const) row(`${lo}-${hi} m`, seen.filter((s) => s.d >= lo && s.d < hi));
  const by = new Map<string, number>(); for (const s of seen) for (const e of s.l) by.set(e.enemy, (by.get(e.enemy) ?? 0) + 1);
  const all = [...by.values()].reduce((q, v) => q + v, 0); console.log(`${when.padEnd(5)} ${by.size} kinds: ${[...by].sort((p, q) => q[1] - p[1]).map(([k, v]) => `${ENEMIES[k as EnemyId].name} ${((v / all) * 100).toFixed(1)}`).join(', ')}`);
}
console.log(`${asked} cells asked, ${(ms / asked).toFixed(2)} ms each`);
process.exit(0);
