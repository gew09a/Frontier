import { BOOKS, ENEMIES, HOLDS, SPOTS, contSites, holdLayout, planOf, realmCell, regionAt, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { onFoot, SHAPED, WALL } from './ground.ts';

/** Who and what in a country cannot be reached on foot from its town under the rule for walls: npx tsx scripts/settle/who.ts [country ...]. Writes nothing. */
installRealLand();
const named = process.argv.slice(2).filter((a) => !a.startsWith('-')), short = (id: string): string => id.split(':').slice(1).join(':');
for (const b of BOOKS) {
  if (named.length ? !named.includes(b.id) : !SHAPED.has(b.id)) continue;
  const t0 = performance.now(), f = onFoot(b.id), p = planOf(b.id)!, bad: string[] = []; let n = 0;
  const ask = (what: string, x: number, z: number, within: number): void => { n++; if (!f.reach(x, z, within)) bad.push(`${what} at ${Math.round(x)}, ${Math.round(z)}`); };
  for (const r of SPOTS[b.id] ?? []) if (r[0] === 'rope' && f.reach(r[2], r[3], 4)) { const o = SPOTS[b.id]!.find((q) => q[0] === 'rope' && q[1] === r[6]); if (o) f.open(o[2], o[3]); }
  for (const s of contSites()) if (s.region === b.id && s.kind !== 'bridge') ask(`site ${s.id}`, s.x, s.z, s.kind === 'dungeon' ? 14 : 6);
  for (const q of p.places.values()) ask(`place ${short(q.row.id)}`, q.outline.x, q.outline.z, Math.min(30, q.outline.r * 0.3));
  for (const [id, q] of p.people) ask(`person ${short(id)}`, q.x, q.z, 3);
  for (const q of p.things) ask(`thing ${short(q.id)}`, q.x, q.z, 3);
  for (const q of p.chests) ask('chest', q.x, q.z, 3);
  for (const q of p.wakes) ask('waystone', q.x, q.z, 4);
  for (const h of HOLDS) if (h.region === b.id) { const l = holdLayout(h, 'host', 3); ask(`hold ${h.id}: its door`, l.door.x, l.door.z, 5); for (const s of l.spawns) if (s.role === 'captain') ask(`hold ${h.id}: its captain`, s.x, s.z, 4); }
  for (const r of SPOTS[b.id] ?? []) if (r[0] !== 'raft') ask(`find ${r[0]}_${r[1]}`, r[2], r[3], 4);
  let foes = 0, off = 0; const kinds = new Map<string, number>(), seen = new Set<string>();
  for (const s of p.spawns) { foes++; if (!f.reach(s.x, s.z, 5)) { if (s.named) bad.push(`named ${ENEMIES[s.enemy].name} at ${Math.round(s.x)}, ${Math.round(s.z)}`); off++; const k = `${short(s.enemy)} (${s.area ? short(s.area) : '-'})`; kinds.set(k, (kinds.get(k) ?? 0) + 1); } }
  void seen; void realmCell; void regionAt;
  console.log(`${b.def.name}: ${n} things, ${bad.length} out of reach under ${WALL}; ${off} of ${foes} enemies of its places (${[...kinds].sort((a, c) => c[1] - a[1]).slice(0, 12).map(([k, c]) => `${c} ${k}`).join(', ')}); ${Math.round(performance.now() - t0)} ms`);
  for (const l of bad) console.log(`  ${l}`);
}
