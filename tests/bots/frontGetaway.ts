import { pathToFileURL } from 'node:url';
import { CONTINENT, contSlope, depthAt } from '@frontier/shared';
import { cutOff, footWay, nodeOf, setDeep, type Pt } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { raise } from '../../packages/server/src/world/frontline/deep/alarm.ts';
import { postsNear } from '../../packages/server/src/world/frontline/deep/front.ts';
import { deepIn } from '../../packages/server/src/world/frontline/deep/state.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createArena } from './arena.ts';
import { spotsBehind } from './frontRunner.ts';

/**
 * The alarm has been raised, and somebody goes: at once or after a while, so many metres off, and stands there. Do those who come for him find him, and when?
 * Nothing can hurt him, and beasts do not count.
 *   WORLD=frontline npx tsx tests/bots/frontGetaway.ts [spots 8] [seen 1,5,20] [metres 0,120,250,400] [goes after s 10,60]
 */
export interface Gone { from: string; metres: number; foundS: number | null; most: number; others: number; kind: string }
export function getaway(n: number, seen: number, metres: number, afterS: number, watchS = 480): Gone | null {
  const a = createArena(CONTINENT, n, { start: 'continent' }), { zone } = a; setDeep(true); const f = warIn(zone)!, d = deepIn(zone), at = spotsBehind(f, 1, n)[0]!, to = postsNear(f, at.x, at.z, 5000)[0]!;
  // Away from the post, as anybody would: the first bearing on which one can walk that far and is still behind the line.
  const out = Math.atan2(at.x - to.x, at.z - to.z); let way: readonly Pt[] | null = metres ? null : [at];
  for (const t of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { if (way) break; const q = { x: at.x + Math.sin(out + t) * metres, z: at.z + Math.cos(out + t) * metres }; if (contSlope(q.x, q.z, 4) > 0.35 || depthAt(q.x, q.z) > 0.1 || !cutOff(f.plan, f.war, q.x, q.z)) continue; way = footWay(at, q); }
  if (!way) return null;
  const s = a.join('ranger'); teleportPlayer(zone, s.p, at.x, at.z, 0); s.p.god = true; a.run(1500); const t0 = a.now;
  raise(f, d, { n: ++d.count, to, way: [], order: null, id: null, at: 0, movedAt: a.now, who: { enemy: 'front:spear', of: to.place, tier: 0, hp: 1 }, saw: new Set([s.p.id]), where: { x: at.x, z: at.z }, since: a.now, tries: 0, search: null }, seen);
  const h = d.hunts[0], r: Gone = { from: h ? nodeOf(f.plan, h.of).name : '-', metres: 0, foundS: null, most: 0, others: 0, kind: h?.kind ?? 'nobody' }; let next = 1;
  const party = (e: EnemyEntity): string => (e.slot?.spawn as { party?: string } | undefined)?.party ?? '';
  a.run(watchS * 1000, () => {
    if (a.now - t0 > afterS * 1000 && next < way!.length) { const q = way![next]!; if (Math.hypot(q.x - s.p.move.x, q.z - s.p.move.z) < 2.5) next++; else { s.walkTo(q.x, q.z); s.input.jump = a.now % 2000 === 0; } } else s.halt();
    let hunt = 0, other = 0; for (const e of zone.enemies.values()) if (e.state !== 'dead' && e.threat.entries.has(s.p.id)) { if (party(e).startsWith('hunt:')) hunt++; else if (!e.def.id.includes('wild')) other++; }
    if (hunt && r.foundS === null) r.foundS = (a.now - t0) / 1000; r.most = Math.max(r.most, hunt); r.others = Math.max(r.others, other); return !d.hunts.length;
  });
  r.metres = Math.hypot(s.p.move.x - at.x, s.p.move.z - at.z); for (const q of zone.faults) console.log('fault', q.what, String((q.err as Error)?.stack).slice(0, 300)); return r;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  installRealLand(); const n = Number(process.argv[2] ?? 8), [seen, far, after] = [process.argv[3] ?? '1,5,20', process.argv[4] ?? '0,120,250,400', process.argv[5] ?? '10,60'].map((l) => l.split(',').map(Number)) as [number[], number[], number[]];
  for (const k of seen) for (const m of far) for (const t of m ? after : [0]) {
    const all = Array.from({ length: n }, (_, i) => getaway(i + 1, k, m, t)).filter((g): g is Gone => g !== null), got = all.filter((g) => g.foundS !== null), mean = (l: number[]): string => (l.length ? (l.reduce((x, y) => x + y, 0) / l.length).toFixed(0) : '-');
    console.log(`${String(k).padStart(2)} seen (${all[0]?.kind}), ${m ? `goes after ${t} s, ${mean(all.map((g) => g.metres))} m off` : 'stays'}: found ${got.length} of ${all.length}, after ${mean(got.map((g) => g.foundS!))} s; on him at most ${Math.max(0, ...all.map((g) => g.most))} of them, others of theirs ${Math.max(0, ...all.map((g) => g.others))}`);
    if (process.env.EACH) for (const g of all) console.log('   ', JSON.stringify(g));
  }
  process.exit(0);
}
