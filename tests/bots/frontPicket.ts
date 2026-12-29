import { CONTINENT, resolveCollisions, type ClassId } from '@frontier/shared';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { frontSpawn } from '../../packages/server/src/world/frontline/war/people.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { firstFor, saveSelf } from './alone.ts';
import { createArena, type SimPlayer } from './arena.ts';
import { wear } from './frontGear.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { GOOD, INTERRUPT, dodge, gap, mine, open, ready } from './rotations.ts';

/**
 * One to three people and a picket of the Vhar, on the real land: squad after squad, resting between them, until nobody stands there any more. Whoever falls gets up
 * down the road and comes back, as long as somebody is about or not; after so many falls it is said to be too much for them.
 *   WORLD=frontline npx tsx tests/bots/frontPicket.ts [classes warrior or warrior+mage] [strength 14] [picket, or the first] [seeds 1]
 */
const [who = 'warrior', strength = '14', which = 'p_0', seeds = '1'] = process.argv.slice(2), FALLS = 6;
installRealLand();
const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
for (let seed = 1; seed <= Number(seeds); seed++) {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, f = warIn(zone)!, d = f.plan.pickets.find((p) => p.id === which)!, war = () => f.war.pickets[d.id]!, from = { x: d.x + Math.sin(d.yaw) * 62, z: d.z + Math.cos(d.yaw) * 62 };
  const put = (s: SimPlayer, i: number): void => { const at = resolveCollisions(zone.collision, from.x + i * 2, from.z, 0.5); teleportPlayer(zone, s.p, at.x, at.z, d.yaw + Math.PI); };
  const team = (who.split('+') as ClassId[]).map((c, i) => { const s = a.join(c); wear(s.p, { name: '', level: Number(strength), rank: Math.max(1, (Number(strength) - 12) * 3) }); put(s, i); return s; });
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  const men = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && frontSpawn(e.slot?.spawn)?.picket === d.id), ways = new Map<SimPlayer, { way: { x: number; z: number }[]; to: { x: number; z: number }; at: number }>(), down = new Map<SimPlayer, number>(), back = new Map<SimPlayer, number>();
  const go = (s: SimPlayer, to: { x: number; z: number }): void => { let q = ways.get(s); if (!q || far(q.to, to) > 3 || a.now - q.at > 5000) { const c = resolveCollisions(zone.collision, to.x, to.z, 0.5); ways.set(s, q = { way: (searchWay(zone.collision, { x: s.p.move.x, z: s.p.move.z }, c).advance(2000) ?? []).slice(1).map((p) => ({ x: p.x, z: p.z })), to: { ...to }, at: a.now }); } while (q.way.length > 1 && far(q.way[0]!, s.p.move) < 1.2) q.way.shift(); const w = q.way[0] ?? to; s.walkTo(w.x, w.z); };
  a.run(5000); const t0 = a.now, first = men().length; let falls = 0, resting = true, most = 0, since = 0;
  let said = 0;
  a.run(60 * 60_000, () => {
    if (process.env.TRACE && a.now - said > 10_000) { said = a.now; console.log(`  ${((a.now - t0) / 60_000).toFixed(1)} ${team.map((s) => `${s.p.classId[0]}${Math.round((100 * s.p.hp) / s.p.stats.maxHp)} ${s.p.state} ${Math.round(far(s.p.move, d))} m`).join(' ')}, ${men().length} stand, ${[...zone.enemies.values()].filter((e) => e.state !== 'dead' && team.some((s) => e.threat.entries.has(s.p.id))).map((e) => `${e.def.id} ${Math.round((100 * e.hp) / e.stats.maxHp)}`).join(' ')}`); }
    if (war().by !== 'them' || falls >= FALLS) return true;
    for (const s of team) if (s.p.state === 'dead') { const at = down.get(s); if (at === undefined) { down.set(s, a.now); falls++; } else if (a.now - at > 20_000) { down.delete(s); s.do({ t: 'respawn' }); back.set(s, a.now + 400); } }
    for (const [s, when] of back) if (a.now >= when) { back.delete(s); put(s, 0); ways.delete(s); }
    const up = team.filter((s) => s.p.state !== 'dead'); if (!up.length) return false; for (const s of up) s.halt();
    const lead = up[0]!, on = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && team.some((s) => e.threat.entries.has(s.p.id))); most = Math.max(most, on.length);
    if (!on.length) {
      if (resting && up.some((s) => s.p.hp < s.p.stats.maxHp * 0.92 || (s.p.classId === 'mage' && s.p.self.res < s.p.self.mres * 0.8))) return false; resting = false;
      const prey = men().sort((x, y) => far(x.move, lead.p.move) - far(y.move, lead.p.move))[0]; if (!prey) return false;
      since ||= a.now; /* A tent in between: nearer, then. */ if (far(prey.move, lead.p.move) > (lead.p.classId === 'warrior' ? 3 : Math.max(4, 21 - Math.max(0, a.now - since - 9000) / 800))) go(lead, prey.move); else { lead.face(prey.id); playGreedy(a, lead, prey, 1, EVERYDAY); }
      for (const s of up.slice(1)) if (far(s.p.move, lead.p.move) > 5) go(s, lead.p.move); return false;
    }
    resting = true; since = 0;
    for (const s of up) {
      if (s.p.hp < s.p.stats.maxHp * 0.4 && (s.p.inv.goods.potion ?? 0) > 0) s.do({ t: 'useGood', id: 'potion' });
      if (dodge(a, s, GOOD)) continue; const e = [...on].sort((x, y) => firstFor(x, up.length === 1 ? s : lead) - firstFor(y, up.length === 1 ? s : lead))[0]!, stop = INTERRUPT[s.p.classId]; s.face(e.id);
      if (e.casting?.def.interruptible && mine(s, stop) && ready(a, s, stop) && gap(s, e) < (s.p.classId === 'warrior' ? 3.5 : 24)) { if (s.p.casting) s.do({ t: 'stopCast' }); s.cast(stop, e.id); continue; }
      if (up.length === 1 && saveSelf(a, s, e, on, () => true)) continue;
      const hurt = up.filter((o) => o.p.hp < o.p.stats.maxHp * 0.6 && far(o.p.move, s.p.move) < 32)[0]; if (hurt && mine(s, 'arcane_mend') && open(a, s) && ready(a, s, 'arcane_mend')) { s.cast('arcane_mend', hurt.p.id); continue; }
      if (gap(s, e) > (s.p.classId === 'warrior' ? 2.4 : 22) && !s.p.casting) { go(s, e.move); s.face(e.id); } playGreedy(a, s, e, on.filter((o) => far(o.move, e.move) < 5).length, EVERYDAY);
    }
    return false;
  });
  console.log(`${d.id} ${who} strength ${strength} seed ${seed}: ${war().by !== 'them' ? 'BURNT' : 'not taken'} after ${((a.now - t0) / 60_000).toFixed(1)} min, ${falls} falls, ${first} stood there, ${Math.ceil(war().men)} left, at most ${most} at once`);
}
process.exit(0);
