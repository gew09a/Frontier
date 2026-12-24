import { BOOKS, CELL_M, ENEMIES, ENTRY_NEAR_M, ENTRY_OFF_M, ENTRY_RING_M, lengthOf, lowestOf, planOf, realmCell, regionAt, toEntry, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
/** Who stands beside the way into a country: `npx tsx scripts/realm/entries.ts [region ...]`. Too strong: a level above what the way in allows, and who that is. */
installRealLand();
const only = process.argv.slice(2);
for (const { id } of BOOKS) {
  if (only.length && !only.includes(id)) continue;
  const p = planOf(id as RegionId)!, lo = lowestOf(p.book), cells = new Set<string>(); let near = 0, ring = 0, wild = 0, on = 0; const strong = new Map<string, number>(), other = new Map<string, number>();
  for (const q of p.entry) for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) cells.add(`${Math.floor(q.x / CELL_M) + i},${Math.floor(q.z / CELL_M) + k}`);
  for (const c of cells) { const [cx, cz] = c.split(',').map(Number) as [number, number]; for (const s of realmCell(cx, cz).spawns) { const d = toEntry(p.entry, s.x, s.z); if (d >= ENTRY_RING_M) continue; if (regionAt(s.x, s.z) !== id) { if (d < ENTRY_NEAR_M && s.level > lo + 1) other.set(`${s.enemy} ${s.level}`, (other.get(`${s.enemy} ${s.level}`) ?? 0) + 1); continue; }
    if (d < ENTRY_NEAR_M) { near++; if (!s.mild) wild++; if (!s.mild && d < ENTRY_OFF_M) on++; } else ring++; const cap = d < ENTRY_NEAR_M ? lo : lo + 1; if (s.level > cap) { const k = `${s.enemy.split(':')[1]} ${s.level}${s.named ? ' NAMED' : ''}${d < ENTRY_NEAR_M ? '' : ' ring'} (kind ${ENEMIES[s.enemy].level})`; strong.set(k, (strong.get(k) ?? 0) + 1); } } }
  console.log(`${id.padEnd(12)} begins ${p.book.def.levels[0]}, inhabitants ${lo}; way in ${p.entry.length * 10} m; ${near} within ${ENTRY_NEAR_M} m, ${wild} of them attack, ${on} on the road; ${ring} in the ring; too strong: ${[...strong].map(([k, n]) => `${k} x${n}`).join(', ') || 'nobody'}${other.size ? `; from next door: ${[...other].map(([k, n]) => `${k} x${n}`).join(', ')}` : ''}`);
  void lengthOf;
}
