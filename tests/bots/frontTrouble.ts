import { school } from './school.ts';
import { AT_HOME, CONTINENT, TREES, fillTree, fullSet, mulberry32, talentPoints, taughtBy, treeOf, type ClassId, type TreeId } from '@frontier/shared';
import { levelOf, wildOf, type TroubleKind } from '@frontier/shared/frontline';
import { recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { troubleSpawn } from '../../packages/server/src/world/frontline/incidents/life.ts';
import { doTrouble } from '../../packages/server/src/world/frontline/incidents/run.ts';
import { troubleIn } from '../../packages/server/src/world/frontline/incidents/state.ts';
import { act } from '../../packages/server/src/world/frontline/war/run.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { refreshBuild } from '../../packages/server/src/world/talents.ts';
import { createArena, type SimPlayer } from './arena.ts';
import { firstFor, saveSelf } from './alone.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { GOOD, INTERRUPT, answers, dodge, gap, mine, open, ready } from './rotations.ts';

/**
 * How long trouble behind the lines takes, and what it costs: whoever is about first, group by group, then what holds it, with everybody in between who comes to see.
 *   WORLD=frontline npx tsx tests/bots/frontTrouble.ts [rift|den|ruin] [stage 0] [who: warrior,mage,ranger one after the other, warrior+mage together, three, five] [seeds 1]
 *   Every seed is another ground of that kind, and they wear what people have by then: STRENGTH=14 RANK=6 says it otherwise; TRACE=1 tells it
 */
const [kind = 'rift', stage = '0', crews = 'warrior,mage,ranger', seeds = '1'] = process.argv.slice(2), WANT = Number(process.env.STRENGTH ?? 0), HAVE = Number(process.env.RANK ?? 0);
/** What people wear by the time they live next to a place of that level, and their rank: a little behind it. */
const worn = (level: number): readonly [number, number] => [WANT || Math.max(12, Math.min(17.5, level)), HAVE || (level < 13 ? 2 : level < 15 ? 6 : level < 17 ? 10 : 13)];
const PARTIES: Readonly<Record<string, string>> = { two: 'warrior+mage', three: 'warrior+mage+ranger', five: 'warrior+mage+ranger+ranger+mage' };
const SOLO: Readonly<Record<ClassId, TreeId>> = { warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' };
if (AT_HOME) throw new Error('WORLD=frontline, or there is no such trouble');
installRealLand();
function dress(s: SimPlayer, seed: number, tree: TreeId, [GEAR, RANK]: readonly [number, number]): void {
  const { p } = s;
  school(p, RANK);
  if (GEAR > 12) p.inv = { ...p.inv, gear: fullSet(p.classId, GEAR, 'uncommon', mulberry32(seed), (q) => `${q}${seed}`, { role: treeOf(tree).role === 'tank' ? 'tank' : 'damage' }) };
  p.skills = taughtBy(p.classId, 12); p.talents = fillTree(TREES[p.classId].find((t) => t.id === tree)!, talentPoints(RANK));
  refreshBuild(p); recalcStats(p); p.hp = p.stats.maxHp;
}
function shut(classes: readonly ClassId[], seed: number): string {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, h = troubleIn(zone)!, grounds = h.f.plan.wilds.filter((w) => w.kind === kind), place = grounds[(seed - 1) % grounds.length]!, kit = worn(levelOf(h.f.plan, place.near, 0)), team = classes.map((c, i) => { const s = a.join(c); dress(s, seed * 10 + i, classes.length > 2 && c === 'warrior' && i === 0 ? 'bulwark' : classes.length > 1 && c === 'mage' && classes.indexOf('mage') === i ? 'hearthkeeper' : SOLO[c], kit); return s; });
  if (h.f.war.nodes[place.near].phase !== 'front') act(h.f, { t: 'phase', node: place.near, to: 'pacified' });
  doTrouble(h, { t: 'open', kind: kind as TroubleKind, place: place.id, stage: Number(stage), by: 'master' });
  const { id } = h.q.list.at(-1)!, node = h.f.plan.nodes.find((n) => n.id === place.near)!, side = Math.atan2(node.x - place.x, node.z - place.z), camp = { x: place.x + Math.sin(side) * 62, z: place.z + Math.cos(side) * 62 };
  team.forEach((s, i) => { teleportPlayer(zone, s.p, camp.x + (i % 3) * 2, camp.z + Math.floor(i / 3) * 2); });
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  const between = (x: { x: number; z: number }, y: { x: number; z: number }): number => Math.hypot(x.x - y.x, x.z - y.z), ways = new Map<SimPlayer, { way: readonly { x: number; z: number }[]; step: number; at: number; stuck: { x: number; z: number; at: number }; aside: number; turn: number }>();
  const go = (s: SimPlayer, to: { x: number; z: number }): void => {
    let q = ways.get(s); if (!q) ways.set(s, q = { way: [], step: 0, at: 0, stuck: { x: 0, z: 0, at: 0 }, aside: 0, turn: 0 });
    const goal = q.way.at(-1), here = { x: s.p.move.x, z: s.p.move.z };
    if (!goal || a.now - q.at > 5000 || between(goal, to) > 3) { const w = searchWay(zone.collision, here, to).advance(60_000); q.way = w && w.length > 1 ? w : [here, to]; q.step = 1; q.at = a.now; }
    while (q.step < q.way.length - 1 && between(q.way[q.step]!, here) < 1.2) q.step++;
    if (a.now < q.aside) { s.walkTo(here.x + Math.sin(q.turn) * 5, here.z + Math.cos(q.turn) * 5); return; }
    const w = q.way[q.step] ?? to; s.walkTo(w.x, w.z); s.input.yaw = Math.atan2(w.x - here.x, w.z - here.z);
    if (a.now - q.stuck.at > 1500) { if (between(q.stuck, here) < 0.5) { q.way = []; s.input.jump = true; q.aside = a.now + 900; q.turn += 2.4; } q.stuck = { ...here, at: a.now }; }
  };
  const healer = team.length > 1 ? team.find((s) => s.p.classId === 'mage') : undefined, tank = team.length > 2 ? team[0] : undefined;
  // Whoever hits nothing from where he stands has something in the way, and goes nearer.
  const aim = new Map<SimPlayer, { id: number; hp: number; at: number }>();
  const strike = (s: SimPlayer, e: EnemyEntity, all: readonly EnemyEntity[]): void => {
    const { p } = s; let q = aim.get(s); if (!q || q.id !== e.id || e.hp < q.hp) aim.set(s, q = { id: e.id, hp: e.hp, at: a.now });
    const range = p.classId === 'warrior' ? 2.4 + (e.def.still ? 0.6 : 0) : Math.max(5, 22 - Math.max(0, a.now - q.at - 5000) / 500); s.face(e.id);
    if (p.hp < p.stats.maxHp * 0.4 && (p.inv.goods.potion ?? 0) > 0) s.do({ t: 'useGood', id: 'potion' });
    if (dodge(a, s, GOOD)) return;
    const c = e.casting, stop = INTERRUPT[p.classId];
    if (c?.def.interruptible && a.now - c.start >= answers(GOOD, c.start) && mine(s, stop) && ready(a, s, stop) && gap(s, e) < (p.classId === 'warrior' ? 3.5 : 24)) { if (p.casting) s.do({ t: 'stopCast' }); s.cast(stop, e.id); return; }
    if (team.length === 1 && !process.env.BARE && saveSelf(a, s, e, all)) return;
    if (mine(s, 'arcane_mend') && open(a, s) && ready(a, s, 'arcane_mend')) { const hurt = team.filter((o) => o.p.state !== 'dead' && o.p.hp < o.p.stats.maxHp * 0.65 && between(o.p.move, p.move) < 32).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0]; if (hurt) { s.halt(); s.cast('arcane_mend', hurt.p.id); return; } if (s === healer && p.self.res < p.self.mres * 0.3) { s.halt(); return; } }
    if (s === tank) { const loose = all.find((o) => o.target !== null && o.target !== p.id && gap(s, o) < 18); if (loose && ready(a, s, 'taunt') && a.now % 250 === 0) s.cast('taunt', loose.id); }
    if (gap(s, e) > range && !p.casting) { go(s, e.move); s.face(e.id); } else s.halt();
    playGreedy(a, s, e, all.filter((o) => between(o.move, e.move) < 5).length, EVERYDAY);
  };
  let deaths = 0, lowest = 1, kills = 0, wipes = 0, rest = false, said = 0, guardsAt = 0, firstAt = 0; const slain = new Set<number>(), deadAt = new Map<SimPlayer, number>(), from = a.now;
  /** Whoever is alone lets go of a post for as long as it stays as it is, and draws breath: half a minute, as the place allows (incidents/fight.ts). */
  let struckAt = 0;
  a.run(3000);
  a.run(40 * 60_000, () => {
    if (a.log.length > 4000) a.log.splice(0, a.log.length - 1500);
    const t = h.q.list.find((o) => o.id === id); if (!t || wipes > 3) return true;
    for (const e of zone.enemies.values()) if (e.state === 'dead' && !slain.has(e.id)) { slain.add(e.id); kills++; }
    const who = team.filter((s) => s.p.state !== 'dead'), all = [...zone.enemies.values()].filter((e) => e.state !== 'dead'), on = all.filter((e) => !e.def.still && team.some((s) => e.threat.entries.has(s.p.id)));
    for (const s of team) if (s.p.state === 'dead') { const d = deadAt.get(s); if (d === undefined) { deadAt.set(s, a.now); deaths++; if (!who.length) wipes++; } else if (a.now - d > 6000 && (!on.length || !who.length)) { s.do({ t: 'respawn' }); s.halt(); deadAt.delete(s); a.run(50); teleportPlayer(zone, s.p, camp.x, camp.z); } }
    if (!who.length) return false;
    for (const s of who) { s.halt(); lowest = Math.min(lowest, s.p.hp / s.p.stats.maxHp); }
    const lead = who[0]!;
    if (process.env.TRACE && a.now - said > 10_000) { said = a.now; console.log(`   ${((a.now - from) / 60_000).toFixed(1)} ${on.map((e) => `${e.def.id.slice(6)} ${Math.round((100 * e.hp) / e.stats.maxHp)}%`).join(', ')} | ${who.map((s) => `${s.p.classId[0]}${Math.round((100 * s.p.hp) / s.p.stats.maxHp)}`).join(' ')} | posts ${t.parts.join('')} ${all.filter((e) => troubleSpawn(e.slot?.spawn)?.part != null).map((e) => Math.round((100 * e.hp) / e.stats.maxHp)).join(' ')} keeper ${t.keeper}, at ${Math.round(between(lead.p.move, place))} m`); }
    if (on.length) { const at = team.length === 1 ? [...on].sort((x, y) => firstFor(x, lead) - firstFor(y, lead))[0]! : [...on].sort((x, y) => between(x.move, lead.p.move) + (x.hp / x.stats.maxHp) * 6 - between(y.move, lead.p.move) - (y.hp / y.stats.maxHp) * 6)[0]!; for (const s of who) strike(s, s === tank ? on.find((e) => e.target !== s.p.id && between(e.move, s.p.move) < 12) ?? at : at, on); return false; }
    // Out of breath: a few steps out of it, if nobody has touched a post yet; otherwise the next ones come soon enough.
    const hot = all.some((e) => e.def.still && e.hp < e.stats.maxHp - 1) || (Number(stage) > 1 && t.parts.includes(0)), least = hot ? (team.length === 1 && !process.env.BARE && a.now - struckAt < 27_000 ? 0.55 : 0) : 0.85;
    if (who.some((s) => s.p.hp < s.p.stats.maxHp * least || (s.p.classId === 'mage' && s.p.self.res < s.p.self.mres * (hot ? 0.25 : 0.8)))) rest = true; else if ((hot && least === 0) || who.every((s) => s.p.hp > s.p.stats.maxHp * 0.92)) rest = false;
    // Not in the middle of it.
    if (rest) { if (!hot && between(lead.p.move, place) < 26) for (const s of who) go(s, camp); return false; }
    const of = all.filter((e) => troubleSpawn(e.slot?.spawn)?.trouble === id), guards = of.filter((e) => troubleSpawn(e.slot!.spawn)!.part === null), far = (e: EnemyEntity): number => between(e.move, lead.p.move) - (e.def.still && e.hp < e.stats.maxHp ? 100 : 0), next = (guards.length && !hot ? guards : of).sort((x, y) => far(x) - far(y))[0];
    if (!guards.length && of.length && !guardsAt) guardsAt = a.now;
    if (!next) { go(lead, place); return false; }
    if (next.def.still && gap(lead, next) < 24) firstAt ||= a.now;
    if (next.def.still) struckAt = a.now;
    for (const s of who) strike(s, next, [next]);
    return false;
  });
  const done = !h.q.list.some((t) => t.id === id), min = (ms: number): string => (ms / 60_000).toFixed(1);
  return `${kind} ${stage} by ${classes.map((c) => c[0]).join('')} (${kit[0]}, rank ${kit[1]}), seed ${seed}, ${wildOf(h.f.plan, place.id)!.id}: ${done ? 'SHUT' : 'NOT SHUT'} after ${min(a.now - from)} min, ${firstAt ? `${min(a.now - firstAt)} of them at the posts, ` : ''}${deaths} deaths, ${wipes} wipes, lowest ${Math.round(lowest * 100)}%, ${kills} fell`;
}
for (const crew of crews.split(',')) for (let seed = 1; seed <= Number(seeds); seed++) console.log(shut((PARTIES[crew] ?? crew).split('+') as ClassId[], seed));
