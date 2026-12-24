import { BOOKS, CELL_M, CONTINENT, ENEMIES, HOLDS, OPEN_CAMPS, QUIET_M, aggroReach, contRoads, holdLayout, planOf, realmCell, settleRealm, standOff, toRoad, type RealmSpawn } from '@frontier/shared';
import { createWorld } from '../../packages/server/src/sim/world.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { pointAt } from '../../packages/server/src/world/war/ways.ts';

/**
 * How safe the roads of the continent are, counted: whoever attacks and stands within 28 m of the middle of a road or a cart
 * track, or notices somebody walking there who is two levels below. `npx tsx scripts/sense/roads.ts [--list]`.
 */
installRealLand(); settleRealm();
const lanes = BOOKS.flatMap((b) => planOf(b.id)!.lanes), list = process.argv.includes('--list'), cells = new Set<string>();
for (const l of [...contRoads().map((r) => r.points), ...lanes]) for (const p of l) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) cells.add(`${Math.floor(p.x / CELL_M) + i},${Math.floor(p.z / CELL_M) + k}`);
const from = (s: RealmSpawn): string => (s.route ? 'patrol' : s.named ? 'named' : s.camp >= OPEN_CAMPS ? 'open' : s.camp >= 100_000 ? 'wild' : 'camp');
const rows: Record<string, { all: number; mild: number; near: number; stands: number; sees: number }> = {};
for (const c of cells) {
  const [cx, cz] = c.split(',').map(Number) as [number, number];
  for (const s of realmCell(cx, cz).spawns) {
    const d = Math.min(...[s, ...(s.route ?? [])].map((q) => toRoad(lanes, q.x, q.z))), key = `${s.enemy.split(':')[0]}`, src = from(s);
    for (const k of [src, key]) { const r = rows[k] ??= { all: 0, mild: 0, near: 0, stands: 0, sees: 0 }; if (d < 60) { r.all++; if (s.mild) r.mild++; if (d < 28) { r.near++; } if (!s.mild) { if (d < 28) r.stands++; if (d < aggroReach(ENEMIES[s.enemy], s.level, s.level - 2) + (s.route ? 0 : s.roam)) { r.sees++; if (list) console.log(src, s.enemy, s.level, `${s.x.toFixed(0)} ${s.z.toFixed(0)}`, `${d.toFixed(0)} m`); } } } }
  }
}
console.log('who'.padEnd(14), 'within 60 m', ' mild', ' within 28', ' attack within 28', ' notice the middle of the road');
for (const [k, r] of Object.entries(rows)) console.log(k.padEnd(14), String(r.all).padStart(11), String(r.mild).padStart(5), String(r.near).padStart(10), String(r.stands).padStart(17), String(r.sees).padStart(20));
// Garrisons, and whoever of the Host is on his way.
const holds: Record<string, [n: number, near: number, holds: Set<string>]> = {};
for (const h of HOLDS) for (const s of holdLayout(h, 'host', 3).spawns) { const r = holds[h.kind] ??= [0, 0, new Set()]; r[0]++; if (toRoad(lanes, s.x, s.z) < standOff([s.enemy], s.level, s.roam)) { r[1]++; r[2].add(h.id); } }
console.log('garrisons that notice the road:', Object.entries(holds).map(([k, [n, near, who]]) => `${k} ${near} of ${n} (${[...who].slice(0, 9).join(', ')}${who.size > 9 ? ', …' : ''})`).join('; '));
const w = createWorld([CONTINENT], 5, 0, { start: 'continent' }).zones.get('continent')!.war!; let all = 0, on = 0, cross = 0;
for (const c of w.columns) { let run = 0; for (let s = 0; s <= c.way.length; s += 6) { const p = pointAt(c.way, s), q = toRoad(lanes, p.x, p.z) < QUIET_M; all += 6; if (q) { on += 6; run += 6; } if (!q || s + 6 > c.way.length) { if (run) cross++; run = 0; } } }
console.log(`${w.columns.length} columns on ${(all / 1000).toFixed(0)} km; within ${QUIET_M} m of a road ${(on / 1000).toFixed(1)} km, ${cross} stretches`);
process.exit(0);
