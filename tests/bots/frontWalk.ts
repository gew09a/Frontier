import { CONTINENT } from '@frontier/shared';
import { cutOff, linksOf, nodeOf, pointsFrom, roundsOf, type NodeId } from '@frontier/shared/frontline';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { huntsNow } from '../../packages/server/src/world/frontline/line/hunt.ts';
import { partiesNear } from '../../packages/server/src/world/frontline/line/traffic.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { createArena } from './arena.ts';

/**
 * Somebody whom nothing can hurt walks along the roads of a place and along the rounds about it: whom does he meet, and how long is there nobody?
 *   WORLD=frontline npx tsx tests/bots/frontWalk.ts [place shore.5] [minutes 12]
 */
const id = (process.argv[2] ?? 'shore.5') as NodeId, minutes = Number(process.argv[3] ?? 12); installRealLand();
const a = createArena(CONTINENT, 1, { start: 'continent' }), { zone } = a, f = warIn(zone)!, d = nodeOf(f.plan, id), s = a.join('warrior'), mps = 6;
const way = [...linksOf(f.plan, id).flatMap((l) => { const p = pointsFrom(f.plan, l.way, id).map(([x, z]) => ({ x, z })), half = p.slice(0, Math.round(p.length * 0.34)).filter((_, i) => i % 2 === 0); return [...half, ...[...half].reverse()]; }), ...roundsOf(f.plan, id).filter((r) => r.kind === 'patrol').flatMap((r) => r.path)];
teleportPlayer(zone, s.p, way[0]!.x, way[0]!.z, 0); a.run(3000);
let next = 1, seen = 0, alone = 0, longest = 0, met = 0, said = 0, foes = 0, looks = 0, cut = 0; const known = new Map<string, number>(), t0 = a.now; let steps = 0;
a.run(minutes * 60_000, () => {
  s.p.hp = s.p.stats.maxHp; const to = way[next % way.length]!, dx = to.x - s.p.move.x, dz = to.z - s.p.move.z, l = Math.hypot(dx, dz); if (l < 3) next++; else { const k = (mps * 0.05) / l; s.p.move.x += dx * k; s.p.move.z += dz * k; s.p.move.y = zone.collision.height(s.p.move.x, s.p.move.z); zone.grid.update(s.p); }
  if (++steps % 20) return false; looks++; if (cutOff(f.plan, f.war, s.p.move.x, s.p.move.z)) cut++;
  const near = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && (e.slot?.spawn as { party?: string } | undefined)?.party !== undefined && e.def.id.startsWith('front:') && Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z) < 90), names = new Set(near.map((e) => (e.slot?.spawn as { party?: string } | undefined)?.party ?? 'others')), fresh = [...names].filter((n) => a.now - (known.get(n) ?? -1e9) > 60_000); foes += near.length; for (const n of names) known.set(n, a.now);
  if (near.length) { seen++; alone = 0; } else longest = Math.max(longest, ++alone); if (fresh.length) met++;
  if (a.now - said > 30_000) { said = a.now; console.log(`${((a.now - t0) / 1000).toFixed(0).padStart(4)} s  within 90 m ${String(near.length).padStart(3)}, on him ${near.filter((e) => e.threat.entries.size).length}, awake ${zone.awake.size}, hunters ${JSON.stringify(huntsNow(zone))}, parties within 400 m: ${partiesNear(f, s.p.move.x, s.p.move.z, 400).map((p) => `${p.id.split('/')[1]}(${p.n}${p.flesh ? '*' : ''})`).join(' ')}`); }
  return false;
});
console.log(`${d.name}: ${minutes} min, somebody within 90 m ${Math.round((100 * seen) / looks)} % of the time, ${(foes / looks).toFixed(1)} of them on average, longest alone ${longest} s, another lot every ${(looks / Math.max(1, met)).toFixed(0)} s; behind the line ${Math.round((100 * cut) / looks)} %; faults ${zone.faults.length} ${zone.faults.slice(0, 3).map((q) => `${q.what}: ${String((q.err as Error).stack).slice(0, 300)}`).join('\n')}`);
process.exit(0);
