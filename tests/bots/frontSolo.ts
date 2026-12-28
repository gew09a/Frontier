import { CONTINENT, type ClassId } from '@frontier/shared';
import { homeOf, nodeOf, whereIs, type NodeId } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { interact } from '../../packages/server/src/world/interact.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { frontSpawn } from '../../packages/server/src/world/frontline/war/people.ts';
import { roleOf, warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { createArena } from './arena.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { GOOD, PLAY } from './rotations.ts';

/**
 * One careful player takes a node on the real Far Shore, from the enemy to the first tents, with everything the war does meanwhile: camp after camp,
 * captain, banner, three waves, a hand with the loading, and the walk beside the wagons.
 *   WORLD=frontline npx tsx tests/bots/frontSolo.ts [node n1] [classes warrior] [seeds 1]      TRACE=1 tells it step by step
 */
const [node = 'shore.1', classes = 'warrior', seeds = '1'] = process.argv.slice(2);
installRealLand();
const LONGEST_MS = 60 * 60_000;
function solo(id: NodeId, cls: ClassId, seed: number): string {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, f = warIn(zone)!, d = nodeOf(f.plan, id), home = homeOf(f.plan), s = a.join(cls), { p } = s, from = a.now, marks: string[] = [], n = (): (typeof f.war.nodes)[NodeId] => f.war.nodes[id];
  const mark = (t: string): void => { const line = `${((a.now - from) / 60_000).toFixed(1)} ${t}`; marks.push(line); if (process.env.TRACE) console.log(`  ${line}`); };
  const dist = (e: { move: { x: number; z: number } }): number => Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z), angry = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.threat.entries.has(p.id));
  let aside = 0, turn = 0, way: readonly { x: number; z: number }[] = [], step = 0, wayFor = 0, resting = false, deaths = 0, lowest = 1, using = 0, stuck = { x: 0, z: 0, at: 0 }, phase = '', said = 0, prey: EnemyEntity | null = null, seen = 0, seenId = -1, kills = 0, metWagon = 0, wagonM = 0, lastWagon: { x: number; z: number } | null = null;
  const go = (to: { x: number; z: number }): void => {
    const goal = way.at(-1);
    if (way.length === 0 || a.now - wayFor > 6000 || (goal && Math.hypot(goal.x - to.x, goal.z - to.z) > 3)) { const l = Math.hypot(to.x - p.move.x, to.z - p.move.z), k = Math.min(1, 45 / l), near = { x: p.move.x + (to.x - p.move.x) * k, z: p.move.z + (to.z - p.move.z) * k }, found = searchWay(zone.collision, { x: p.move.x, z: p.move.z }, near).advance(300); way = found && found.length > 1 ? found : [{ x: p.move.x, z: p.move.z }, near]; step = 1; wayFor = a.now; }
    while (step < way.length - 1 && Math.hypot(way[step]!.x - p.move.x, way[step]!.z - p.move.z) < 1.2) step++;
    if (step === way.length - 1 && Math.hypot(way[step]!.x - p.move.x, way[step]!.z - p.move.z) < 1.5) way = [];
    // Wedged between two things: a few steps some other way, as anybody would.
    if (a.now < aside) { s.walkTo(p.move.x + Math.sin(turn) * 5, p.move.z + Math.cos(turn) * 5); return; }
    const q = way[step] ?? to; s.walkTo(q.x, q.z); s.input.yaw = Math.atan2(q.x - p.move.x, q.z - p.move.z);
    if (a.now - stuck.at > 1500) { if (Math.hypot(stuck.x - p.move.x, stuck.z - p.move.z) < 0.5) { way = []; s.input.jump = true; aside = a.now + 900; turn += 2.4; } stuck = { x: p.move.x, z: p.move.z, at: a.now }; }
  };
  /** Along the roads: the points of the way, one after the other. */
  let road: { x: number; z: number }[] | null = null;
  const byRoad = (yes: boolean): boolean => {
    if (road === null) { const w = f.plan.ways.find((q) => (q.a === home.id && q.b === id) || (q.b === home.id && q.a === id)); road = w ? (w.a === home.id ? w.points : [...w.points].reverse()).map(([x, z]) => ({ x, z })) : []; }
    if (!yes) return false;
    for (let i = Math.min(4, road.length - 1); i >= 0; i--) if (Math.hypot(road[i]!.x - p.move.x, road[i]!.z - p.move.z) < 4) { road.splice(0, i + 1); break; }
    if (!road.length || Math.hypot(d.x - p.move.x, d.z - p.move.z) < 170) return false;
    go(road[Math.min(2, road.length - 1)]!); return true;
  };
  const use = (job: string, at: NodeId): boolean => {
    const e = [...zone.npcs.values()].filter((o) => { const r = roleOf(o); return r?.job === job && r.node === at; }).sort((x, y) => dist(x) - dist(y))[0];
    if (!e) return false;
    if (dist(e) > 2.6) { go(e.move); return true; }
    s.halt(); if (!p.casting && a.now - using > 700) { using = a.now; interact(zone, p, e.id, a.now); }
    return true;
  };
  a.run(4000);
  a.run(LONGEST_MS, () => {
    if (a.log.length > 4000) a.log.splice(0, a.log.length - 1500);
    if (n().phase !== phase) { phase = n().phase; mark(phase); }
    if (n().phase === 'front') return true;
    if (process.env.TRACE && a.now - said > Number(process.env.EVERY ?? 15_000)) { said = a.now; console.log(`     ${angry().map((e) => `${e.def.id.slice(6)} ${Math.round((100 * e.hp) / e.stats.maxHp)}% ${Math.round(dist(e))}m`).join(',')} hp ${Math.round((100 * p.hp) / p.stats.maxHp)}% at ${Math.round(p.move.x)},${Math.round(p.move.z)}, ${Math.round(Math.hypot(p.move.x - d.x, p.move.z - d.z))} m off; camps ${n().camps.map((c) => c.men).join('/')} captain ${n().captain} ${n().contest ? `wave ${n().contest!.wave} left ${n().contest!.left} banner ${n().contest!.hold.toFixed(2)}` : ''} ${n().loading ? `load ${n().loading!.done.toFixed(2)} from ${n().loading!.from}` : ''} wagons ${f.war.convoys.map((c) => `${c.kind}@${Math.round(c.at)}${c.halted ? '!' : ''}`).join(' ')} foes ${f.foes.size} soldiers ${f.soldiers.size} angry ${angry().length}`); }
    for (const c of f.war.convoys) if (c.kind === 'pioneers') { const w = f.carts.get(c.id)?.wagons[0], e = w === undefined ? undefined : zone.npcs.get(w); if (e) { if (lastWagon) wagonM += Math.hypot(e.move.x - lastWagon.x, e.move.z - lastWagon.z); lastWagon = { x: e.move.x, z: e.move.z }; if (dist(e) < 25) metWagon += 50; } }
    if (p.state === 'dead') { if (++deaths > 4) return true; mark('dead'); p.state = 'idle'; p.hp = p.stats.maxHp; teleportPlayer(zone, p, home.banner.x + 6, home.banner.z + 6); road = null; way = []; prey = null; return false; }
    lowest = Math.min(lowest, p.hp / p.stats.maxHp);
    const on = angry();
    if (on.length) { resting = true; way = []; const foe = angry().sort((x, y) => dist(x) - dist(y) + (x.hp - y.hp) * 0.002)[0]!; if (cls !== 'mage') { PLAY[cls](a, s, { target: () => foe }, GOOD); return false; } s.halt(); playGreedy(a, s, foe, on.filter((e) => Math.hypot(e.move.x - foe.move.x, e.move.z - foe.move.z) < 5).length, EVERYDAY); return false; }
    if (resting) { s.halt(); const least = n().contest?.planted ? 0.55 : 0.95; if (p.hp < p.stats.maxHp * least || (cls === 'mage' && p.self.res < p.self.mres * 0.8)) return false; resting = false; prey = null; }
    const attack = (men: EnemyEntity[]): boolean => {
      if (!prey || prey.state === 'dead' || !men.includes(prey)) { if (prey?.state === 'dead') kills++; prey = men.sort((x, y) => dist(x) - dist(y))[0] ?? null; }
      if (!prey) return false;
      if (prey.id !== seenId) { seenId = prey.id; seen = a.now; }
      const range = cls === 'warrior' ? 3 : Math.max(5, 24 - Math.max(0, a.now - seen - 6000) / 700);
      if (dist(prey) > range) go(prey.move); else { s.halt(); if (cls !== 'mage') PLAY[cls](a, s, { target: () => prey }, GOOD); else playGreedy(a, s, prey, 1, EVERYDAY); }
      return true;
    };
    const alive = [...zone.enemies.values()].filter((e) => e.state !== 'dead');
    if (n().phase === 'enemy') {
      if (byRoad(Math.hypot(d.x - p.move.x, d.z - p.move.z) > 175)) return false;
      const men = alive.filter((e) => { const q = frontSpawn(e.slot?.spawn); return q?.front === id && (n().captain === 'out' ? q.captain : q.camp_ !== 'captain'); });
      if (attack(men)) return false;
      const c = d.camps.find((_, i) => n().camps[i]!.men > 0) ?? d.captain; go(c); return false;
    }
    if (n().phase === 'contested') {
      if (!n().contest!.planted) { if (!use('banner', id)) go(d.banner); return false; }
      const foes = alive.filter((e) => f.foes.get(e.id)?.t === 'banner' && dist(e) < 45);
      if (!attack(foes)) { if (Math.hypot(d.banner.x - p.move.x, d.banner.z - p.move.z) > 5) go(d.banner); else s.halt(); }
      return false;
    }
    if (n().phase === 'staging') {
      const l = n().loading; if (!l) return false;
      const c = f.war.convoys.find((o) => o.id === l.convoy);
      if (c) { const raid = alive.filter((e) => f.foes.get(e.id)?.t === 'raid'); if (raid.length && attack(raid)) return false; const at = whereIs(f.plan, c, 5); if (Math.hypot(at.x - p.move.x, at.z - p.move.z) > 6) go({ x: at.x + 3, z: at.z }); else s.halt(); return false; }
      if (l.unpackAt !== null) { s.halt(); return false; }
      const y = nodeOf(f.plan, l.from);
      if (Math.hypot(y.x - p.move.x, y.z - p.move.z) > y.r) { const w = f.plan.ways.find((q) => (q.a === id && q.b === l.from) || (q.b === id && q.a === l.from))!, pts = w.b === id ? [...w.points].reverse() : w.points; let best = 0, far = Infinity; pts.forEach(([x, z], i) => { const q = Math.hypot(x - p.move.x, z - p.move.z); if (q < far) { far = q; best = i; } }); const q = pts[Math.min(pts.length - 1, best + 2)]!; go({ x: q[0], z: q[1] }); return false; }
      if (!use('stores', l.from)) go(y.yard);
      return false;
    }
    return false;
  });
  return `${d.name} ${cls} seed ${seed}: ${n().phase === 'front' ? 'OURS' : `still ${n().phase}`} after ${((a.now - from) / 60_000).toFixed(1)} min, ${deaths} deaths, lowest ${Math.round(lowest * 100)}%, wagon seen rolling ${Math.round(wagonM)} m, ${Math.round(metWagon / 1000)} s beside it\n   ${marks.join(' | ')}`;
}
for (const cls of classes.split(',') as ClassId[]) for (let i = 1; i <= Number(seeds); i++) console.log(solo(node as NodeId, cls, i));
