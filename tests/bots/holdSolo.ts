import { CONTINENT, holdDef, holdLayout, startOf, type ClassId } from '@frontier/shared';
import { setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { interact } from '../../packages/server/src/world/interact.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { surveyRealm } from '../../packages/server/src/world/realm/settle.ts';
import { holdSpawn } from '../../packages/server/src/world/war/life.ts';
import { createArena } from './arena.ts';
import { dress } from './realmBalance.ts';
import { CARELESS, GOOD, PLAY } from './rotations.ts';

/**
 * One careful player against a real hold on the real land, with everything that roams and marches around it: draws one group
 * after the other, rests until whole, takes the captain last and puts the fire out. Ordinary gear of the level, one tree of talents.
 *   npx tsx tests/bots/holdSolo.ts <hold,hold> [levels 8] [classes] [seeds 2] [careless]
 */
const [holds = 'lambing_beacon', levels = '8', classes = 'warrior,mage,ranger', seeds = '2', how] = process.argv.slice(2), skill = how === 'careless' ? CARELESS : GOOD;
installRealLand(); surveyRealm();
const LONGEST_MS = 25 * 60_000;
interface Run { free: boolean; deaths: number; minutes: number; lowest: number; pulls: string }
function solo(id: string, cls: ClassId, level: number, seed: number): Run {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, def = holdDef(id)!, l = holdLayout(def, 'host', startOf(def)), s = a.join(cls), { p } = s;
  dress(p, level); setLevel(zone, p, level);
  const dx = l.door.x - def.x, dz = l.door.z - def.z, n = Math.hypot(dx, dz) || 1, camp = { x: l.door.x + (dx / n) * 42, z: l.door.z + (dz / n) * 42 };
  teleportPlayer(zone, p, camp.x, camp.z);
  const from = a.now, h = zone.war!.holds.get(id)!, garrison = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && holdSpawn(e.slot?.spawn)?.hold === id), angry = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.threat.entries.has(p.id)), dist = (e: { move: { x: number; z: number } }): number => Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z);
  let said = 0, seenId = -1, seenAt = 0, deaths = 0, lowest = 1, prey: EnemyEntity | null = null, way: readonly { x: number; z: number }[] = [], step = 0, resting = true, size = 0, using = 0, wayFor = 0, stuck = { x: 0, z: 0, at: 0 };
  const pulls: number[] = [];
  /** Walks round tents and over the road, not through the wall. */
  const go = (to: { x: number; z: number }): void => {
    if (way.length === 0 || a.now - wayFor > 4000) { const q = searchWay(zone.collision, { x: p.move.x, z: p.move.z }, to); const found = q.advance(400); way = found && found.length > 1 ? found : [{ x: p.move.x, z: p.move.z }, { x: to.x, z: to.z }]; step = 1; wayFor = a.now; }
    while (step < way.length - 1 && Math.hypot(way[step]!.x - p.move.x, way[step]!.z - p.move.z) < 1.2) step++;
    s.walkTo(way[step]!.x, way[step]!.z); s.input.yaw = Math.atan2(way[step]!.x - p.move.x, way[step]!.z - p.move.z);
    if (a.now - stuck.at > 1500) { if (Math.hypot(stuck.x - p.move.x, stuck.z - p.move.z) < 0.5) { way = []; s.input.jump = true; } stuck = { x: p.move.x, z: p.move.z, at: a.now }; }
  };
  a.run(8000);
  a.run(LONGEST_MS, () => {
    if (a.log.length > 4000) a.log.splice(0, a.log.length - 1500);
    if (h.s.owner === 'free') return true;
    if (p.state === 'dead') { if (++deaths >= 3) return true; pulls.push(-size); size = 0; p.state = 'idle'; p.hp = p.stats.maxHp; teleportPlayer(zone, p, camp.x, camp.z); prey = null; way = []; resting = true; return false; }
    if (process.env.TRACE && a.now - said > 20_000) { said = a.now; const m = garrison(); console.log(`  ${((a.now - from) / 60_000).toFixed(1)} min at ${Math.round(p.move.x - def.x)},${Math.round(p.move.z - def.z)} hp ${Math.round((100 * p.hp) / p.stats.maxHp)}% ${resting ? 'resting' : prey ? `after ${prey.def.id} ${Math.round(dist(prey))} m (${prey.ai.state}, ${Math.round(prey.move.x - def.x)},${Math.round(prey.move.z - def.z)})` : 'idle'} angry ${angry().length} held ${h.s.held.toFixed(2)} men ${m.length} captain ${m.some((e) => holdSpawn(e.slot?.spawn)?.captain)} casting ${p.casting?.def.id ?? '-'} las ${s.p.target}`); }
    lowest = Math.min(lowest, p.hp / p.stats.maxHp);
    const on = angry();
    size = Math.max(size, on.length);
    if (on.length > 0) { resting = true; const pick = (): EnemyEntity | null => angry().sort((x, y) => dist(x) - dist(y) + (x.hp - y.hp) * 0.002)[0] ?? null; PLAY[cls](a, s, { target: pick }, skill); way = []; seenId = -1; return false; }
    // Between fights: whole again before the next one.
    if (resting) { if (size) { pulls.push(size); size = 0; } s.halt(); if (p.hp < p.stats.maxHp * 0.97 || (cls === 'mage' && p.self.res < p.self.mres * 0.9)) return false; resting = false; prey = null; }
    const men = garrison(), captain = men.find((e) => holdSpawn(e.slot?.spawn)?.captain), rest = men.filter((e) => e !== captain);
    const fire = [...zone.npcs.values()].find((e) => e.hold?.hold === id && e.hold.job === 'fire');
    // Enough have fallen, the captain among them: the fire.
    if (!captain && fire && h.s.held >= 0.6) { if (Math.hypot(fire.move.x - p.move.x, fire.move.z - p.move.z) > 2.4) { go(fire.move); return false; } s.halt(); if (!p.casting && a.now - using > 700) { using = a.now; interact(zone, p, fire.id, a.now); } return false; }
    prey = prey && prey.state !== 'dead' && men.includes(prey) ? prey : (rest.length > 2 || (captain && h.s.held < 0.4 && rest.length > 0) ? rest : [...(captain ? [captain] : []), ...rest]).sort((x, y) => dist(x) - dist(y))[0] ?? null;
    if (!prey) { s.halt(); return false; }
    // A tent in between: closer, until there is nothing in between any more.
    if (prey.id !== seenId) { seenId = prey.id; seenAt = a.now; }
    const range = cls === 'warrior' ? 3 : Math.max(5, 24 - Math.max(0, a.now - seenAt - 6000) / 700);
    if (dist(prey) > range) go(prey.move); else { s.halt(); PLAY[cls](a, s, { target: () => prey }, skill); }
    return false;
  });
  return { free: h.s.owner === 'free', deaths, minutes: (a.now - from) / 60_000, lowest, pulls: pulls.join(' ') };
}
for (const id of holds.split(',')) for (const level of levels.split(',').map(Number)) for (const cls of classes.split(',') as ClassId[]) {
  const all = Array.from({ length: Number(seeds) }, (_, i) => solo(id, cls, level, i + 1)), d = holdDef(id)!;
  console.log(`${d.name} (${d.kind} ${d.level}) ${cls.padEnd(8)} level ${level}: ${all.map((r) => `${r.free ? 'free' : 'NOT FREE'} in ${r.minutes.toFixed(1)} min, ${r.deaths} deaths, lowest ${Math.round(r.lowest * 100)}%, pulls ${r.pulls}`).join(' | ')}`);
}
