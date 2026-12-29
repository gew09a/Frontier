import { CONTINENT, resolveCollisions, type ClassId } from '@frontier/shared';
import { bordersOf, stretchOf, worksOf, type Stretch, type StretchId } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { lineSpawn } from '../../packages/server/src/world/frontline/line/part.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { createArena, type SimPlayer } from './arena.ts';
import { wear } from './frontGear.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { GOOD, dodge, gap, mine, open, ready } from './rotations.ts';

/**
 * A party before the line of the Vhar, on the real land: squad after squad until the way is open, then through it.
 *   WORLD=frontline npx tsx tests/bots/frontLine.ts [people 5] [strength 14] [stretch, or the first with a road] [seeds 1]      TRACE=1 tells it
 */
const [people = '5', strength = '14', which = '', seeds = '1'] = process.argv.slice(2), CREW: readonly ClassId[] = ['warrior', 'mage', 'ranger', 'warrior', 'mage', 'ranger', 'mage', 'ranger'];
installRealLand();
const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
for (let seed = 1; seed <= Number(seeds); seed++) {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, f = warIn(zone)!, st: Stretch = (which && stretchOf(f.plan, which as StretchId)) || bordersOf(f.plan).find((b) => f.war.line!.fronts[b.id] && b.stretches.some((s) => s.road))!.stretches.find((s) => s.road)!;
  const line = (): NonNullable<typeof f.war.line> => f.war.line!, held = line().fronts[st.border]!.held, w = worksOf(st, held), out = { x: Math.sin(w.gate.yaw), z: Math.cos(w.gate.yaw) }, from = { x: w.gate.x + out.x * 75, z: w.gate.z + out.z * 75 };
  const team = CREW.slice(0, Number(people)).map((c, i) => { const s = a.join(c); wear(s.p, { name: '', level: Number(strength), rank: Math.max(1, (Number(strength) - 12) * 3) }); teleportPlayer(zone, s.p, from.x + (i % 3) * 2, from.z + Math.floor(i / 3) * 2, w.gate.yaw + Math.PI); return s; });
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  const at = (p: { x: number; z: number }): string => { const dx = p.x - w.gate.x, dz = p.z - w.gate.z; return `${Math.round(dx * out.z - dz * out.x)},${Math.round(dx * out.x + dz * out.z)}`; };
  const mark = (t: string): void => { console.log(`  ${((a.now - t0) / 60_000).toFixed(1)} ${t}`); }; let t0 = a.now, deaths = 0, resting = true, prey: EnemyEntity | null = null, said = 0, through = false, wipes = 0; const dead = new Set<number>(), ways = new Map<SimPlayer, { way: { x: number; z: number }[]; to: { x: number; z: number }; at: number }>();
  const clear = (p: { x: number; z: number }): { x: number; z: number } => resolveCollisions(zone.collision, p.x, p.z, 0.5);
  const go = (s: SimPlayer, to: { x: number; z: number }): void => { let q = ways.get(s); if (!q || far(q.to, to) > 3 || a.now - q.at > 5000 || (q.way.length <= 1 && far(q.way[0] ?? s.p.move, s.p.move) < 1 && far(to, s.p.move) > 2)) { const way = searchWay(zone.collision, { x: s.p.move.x, z: s.p.move.z }, clear(to)).advance(2000) ?? []; ways.set(s, q = { way: way.slice(1).map((p) => ({ x: p.x, z: p.z })), to: { ...to }, at: a.now }); } while (q.way.length > 1 && far(q.way[0]!, s.p.move) < 1) q.way.shift(); const n = q.way[0] ?? to; s.walkTo(n.x, n.z); s.input.yaw = Math.atan2(n.x - s.p.move.x, n.z - s.p.move.z); };
  a.run(5000); t0 = a.now;
  const men = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && lineSpawn(e.slot?.spawn)), first = men();
  console.log(`${st.id} (${held}), ${first.filter((e) => lineSpawn(e.slot?.spawn)!.line === st.id).length} men in it, ${first.length} in sight; strength ${strength}, ${people} people, seed ${seed}; levels ${first[0]?.level}`);
  a.run(30 * 60_000, () => {
    const up = team.filter((s) => s.p.state !== 'dead'); for (const s of team) if (s.p.state === 'dead' && !dead.has(s.p.id)) { dead.add(s.p.id); deaths++; mark(`${s.p.classId} falls`); }
    if (!up.length) { wipes++; mark('nobody left'); return true; }
    if (line().stretches[st.id]?.openUntil) { through = true; return true; }
    const on = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && team.some((s) => e.threat.entries.has(s.p.id)));
    if (process.env.TRACE && a.now - said > 5000) { said = a.now; console.log(`   ${((a.now - t0) / 60_000).toFixed(2)} on us ${on.length} [${on.map((e) => `${lineSpawn(e.slot?.spawn)?.squad ?? e.def.id}:${Math.round((e.hp / e.stats.maxHp) * 100)}`).join(' ')}] down ${line().stretches[st.id]?.fallen.length ?? 0} us ${team.map((s) => `${Math.round((s.p.hp / s.p.stats.maxHp) * 100)}@${at(s.p.move)}`).join(' ')} prey ${prey ? `${lineSpawn(prey.slot?.spawn)?.squad} ${prey.state} ${at(prey.move)}` : '-'}`); }
    for (const s of up) s.halt();
    const lead = up[0]!, tank = up.find((s) => s.p.classId === 'warrior');
    if (!on.length) {
      if (resting && up.some((s) => s.p.hp < s.p.stats.maxHp * 0.9 || (s.p.classId === 'mage' && s.p.self.res < s.p.self.mres * 0.8))) return false; resting = false;
      if (!prey || prey.state === 'dead') prey = men().filter((e) => lineSpawn(e.slot?.spawn)!.line === st.id && e.perch === undefined).sort((x, y) => far(x.move, lead.p.move) - far(y.move, lead.p.move))[0] ?? null;
      if (!prey) { mark('nobody left to fight, and no way through'); return true; }
      if (up.some((s) => far(s.p.move, lead.p.move) > 14)) { for (const s of up.slice(1)) go(s, lead.p.move); return false; }
      if (far(prey.move, lead.p.move) > 3) go(lead, prey.move); else playGreedy(a, lead, prey, 1, EVERYDAY); for (const s of up.slice(1)) if (far(s.p.move, lead.p.move) > 5) go(s, lead.p.move); return false;
    }
    resting = true; prey = null; const target = [...on].sort((x, y) => (x.hp / x.stats.maxHp) * 8 + far(x.move, lead.p.move) + (x.perch !== undefined ? 30 : 0) - (y.hp / y.stats.maxHp) * 8 - far(y.move, lead.p.move) - (y.perch !== undefined ? 30 : 0))[0]!;
    for (const s of up) {
      if (dodge(a, s, GOOD)) continue;
      const hurt = up.filter((o) => o.p.hp < o.p.stats.maxHp * (o === tank ? 0.75 : 0.6) && far(o.p.move, s.p.move) < 32).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0]; if (hurt && mine(s, 'arcane_mend') && open(a, s) && ready(a, s, 'arcane_mend')) { s.cast('arcane_mend', hurt.p.id); continue; }
      const loose = s === tank ? on.find((e) => e.target !== null && e.target !== s.p.id && gap(s, e) < 18) : undefined; if (loose && ready(a, s, 'taunt')) s.cast('taunt', loose.id);
      const e = s.p.classId === 'warrior' && target.perch !== undefined ? on.find((x) => x.perch === undefined) ?? target : target; s.face(e.id); if (gap(s, e) > (s.p.classId === 'warrior' ? 2.4 : 22) && !s.p.casting) { go(s, e.move); s.face(e.id); } playGreedy(a, s, e, on.filter((o) => far(o.move, e.move) < 5).length, EVERYDAY);
    }
    return false;
  });
  mark(`${through ? 'THROUGH' : 'not through'}: ${line().stretches[st.id]?.fallen.length ?? 0} of ${w.posts.length} down, ${deaths} deaths`);
  if (through) { const goal = { x: w.gate.x - out.x * 30, z: w.gate.z - out.z * 30 }; a.run(1500); const s = team.find((q) => q.p.state !== 'dead')!; (s.p as { god?: boolean }).god = true; const way = searchWay(zone.collision, { x: s.p.move.x, z: s.p.move.z }, goal).advance(2000); console.log(`   way through: ${way ? way.length : 'none'}`); let min = 1e9; a.run(25_000, () => { for (const q of team) q.p.hp = q.p.stats.maxHp; go(s, goal); min = Math.min(min, far(s.p.move, goal)); if (process.env.TRACE && a.now - said > 1000) { said = a.now; console.log(`     ${at(s.p.move)} ${s.p.state} cast ${s.p.casting?.def.id} -> ${JSON.stringify(ways.get(s)?.way.map(at))}`); } return min < 4; }); console.log(`   behind the line: ${min < 4 ? 'yes' : `no, ${min.toFixed(0)} m short, at ${at(s.p.move)}, way ${JSON.stringify(way?.map(at))}, ${JSON.stringify(s.p.casting?.def.id)}`}`); }
}
process.exit(0);
