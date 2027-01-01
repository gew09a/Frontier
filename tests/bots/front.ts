import { pointsAt, school } from './school.ts';
import { AT_HOME, CONTINENT, CONTINENT_CLIMB, TREES, fillTree, fullSet, mulberry32, resolveCollisions, taughtBy, treeOf, type ClassId, type TreeId } from '@frontier/shared';
import { STREET, calledBy, landOf, linksOf, nodeOf, picketsRound, pointOn, pointsFrom, quartersOf, route, streetsOf, whereIs, whyInside, type NodeDef, type NodeId } from '@frontier/shared/frontline';
import { recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { castersOf } from '../../packages/server/src/world/frontline/gear/chorus.ts';
import { takeHalls } from '../../packages/server/src/world/frontline/halls/part.ts';
import { hallsIn } from '../../packages/server/src/world/frontline/halls/state.ts';
import { frontSpawn } from '../../packages/server/src/world/frontline/war/people.ts';
import { askedOf } from '../../packages/server/src/world/frontline/war/hands.ts';
import { act } from '../../packages/server/src/world/frontline/war/run.ts';
import { roleOf, selfOf, warIn, type FrontWar } from '../../packages/server/src/world/frontline/war/state.ts';
import { interact } from '../../packages/server/src/world/interact.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { refreshBuild } from '../../packages/server/src/world/talents.ts';
import { createArena, type Arena, type SimPlayer } from './arena.ts';
import { firstFor, saveSelf } from './alone.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { GOOD, INTERRUPT, answers, dodge, gap, mine, open, ready, type Skill } from './rotations.ts';

/**
 * People who take a node on the real Far Shore, one of them or a party that keeps together: camp after camp, captain, banner, waves, a hand with
 * the loading, the walk beside the wagons. Everything the war does meanwhile happens to them. Used by frontSolo.ts and by tests.
 * The same seed does not give quite the same run (some of the server goes by the clock of the machine): judge by several, never by one.
 */
export interface Crew { classes: readonly ClassId[]; /** How many of them blow the horn; left out: the first of them. */ horns?: number; /** Of what they wear, 12 to 19, and their rank; left out: what people have by then. */ strength?: number; rank?: number; /** How well they answer a warning; left out: as well as anybody can. */ skill?: Skill; /** Parts of a war camp that stand before its walls already, and how much of the land has understood, 0 to 100. */ parts?: number; alert?: number; /** They begin before the place, and not at the last one of ours. */ near?: boolean; /** So often they come back after nobody was left standing; left out: five times. */ tries?: number; /** They know the side ways: the store burns and the bell is down before anything else. */ clever?: boolean; /** Somebody has seen to the halls first, and none of them gives theirs anything (halls/). Alone that is how one has to do it. */ quiet?: boolean }
/** Somebody on his first evening: he needs a second, now and then two, and of every four warnings he sees one too late or not at all. */
export const NEWCOMER: Skill = { dodge: true, interrupt: true, reactionMs: 650, waverMs: 700, misses: (what) => [...what].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % 4 === 0 };
export interface Taken { ours: boolean; minutes: number; deaths: number; /** Times when nobody was left standing. */ wipes: number; /** Lowest share of health of whoever was alive. */ lowest: number; kills: number; /** Soldiers who came for the horn. */ called: number; wagonM: number; besideS: number; marks: string[]; f: FrontWar; arena: Arena }
/** What people wear and what they have done by the time they get to that ring. */
const DRESSED: readonly (readonly [strength: number, rank: number])[] = [[12, 1], [12, 1], [14, 6], [16, 10], [17.5, 13]];
const SOLO: Readonly<Record<ClassId, TreeId>> = { warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' };
const treeFor = (c: ClassId, place: number, all: readonly ClassId[]): TreeId => (all.length < 3 ? (process.env.SHIELD && c === 'warrior' ? 'bulwark' : SOLO[c]) : c === 'warrior' && all.slice(0, place).filter((q) => q === c).length < Math.max(1, Math.round(all.length / 7)) ? 'bulwark' : c === 'mage' && all.slice(0, place).filter((q) => q === c).length < Math.max(1, Math.round(all.length / 5)) ? 'hearthkeeper' : SOLO[c]);
/** What somebody has put together by then: every piece about as good, and points for his rank. The crude kit stays what it is. */
function dress(s: SimPlayer, strength: number, rank: number, seed: number, tree: TreeId): void {
  const { p } = s;
  school(p, rank);
  if (strength > 12) p.inv = { ...p.inv, gear: fullSet(p.classId, strength, 'uncommon', mulberry32(seed), (q) => `${q}${seed}`, { role: treeOf(tree).role === 'tank' ? 'tank' : 'damage' }) };
  p.skills = taughtBy(p.classId, 12); p.talents = fillTree(TREES[p.classId].find((t) => t.id === tree)!, pointsAt(rank));
  refreshBuild(p); recalcStats(p); p.hp = p.stats.maxHp;
}
/** By its id, its name, or its number in the first land. */
export const nodeNamed = (nodes: readonly NodeDef[], name: string): NodeDef => nodes.find((n) => n.id === name || n.name.toLowerCase() === name.toLowerCase()) ?? nodes[Number(/\d+$/.exec(name)?.[0])] ?? (() => { throw new Error(`no node ${name}`); })();

/** Everything nearer to the portal is ours already and has walls and a workshop, as it would when people get here. */
function readyFor(f: FrontWar, d: NodeDef): void {
  const lands = f.plan.lands.map((l) => l.id), here = lands.indexOf(landOf(d.id)), mineBy: NodeDef[] = f.plan.nodes.filter((n) => n.ring > 0 && (lands.indexOf(landOf(n.id)) < here || (landOf(n.id) === landOf(d.id) && n.ring < d.ring)));
  // Where all its neighbours are as far inland as it is, one of them has to be ours as well.
  if (![...linksOf(f.plan, d.id)].some((l) => nodeOf(f.plan, l.to).ring === 0 || mineBy.some((n) => n.id === l.to))) { const by = [...linksOf(f.plan, d.id)].map((l) => nodeOf(f.plan, l.to)).sort((x, y) => x.ring - y.ring)[0]; if (by) mineBy.push(by); }
  for (const n of mineBy) act(f, { t: 'phase', node: n.id, to: 'front' });
  // Not all their wagons in the same minute.
  mineBy.forEach((n, i) => Object.assign(f.war.nodes[n.id], { growth: 2, garrison: 24, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 }, goods: { ...f.war.nodes[n.id].goods, timber: 20, [n.good]: 25 }, supplyAt: f.war.now + (2 + i * 2.5) * 60_000 }));
  f.war.lands[landOf(d.id)]!.alert = mineBy.filter((n) => landOf(n.id) === landOf(d.id)).length * 5 + d.ring * 3;
}

/** What an errand may use: feet, and the war. */
export interface Errand { a: Arena; f: FrontWar; lead: SimPlayer; go(s: SimPlayer, to: { x: number; z: number }): void; byRoad(s: SimPlayer, to: NodeId, off: number): boolean; mark(t: string): void }
export function takeNode(name: string, crew: Crew, seed = 1, o: { trace?: boolean; every?: number; longestMin?: number; fast?: number; /** Stop at this phase. */ until?: string; onTick?: (a: Arena, f: FrontWar) => void; /** What the first of them does while nobody is after him, before anything the war wants of him. True: that is what he is doing now. */ errand?: (by: Errand) => boolean; /** Done; left out: when the node is ours. */ done?: () => boolean } = {}): Taken {
  if (AT_HOME) throw new Error('WORLD=frontline, or there is nothing to take');
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, f = warIn(zone)!, d = nodeNamed(f.plan.nodes, name), id = d.id, from0 = a.now, marks: string[] = [], n = (): (typeof f.war.nodes)[NodeId] => f.war.nodes[id];
  readyFor(f, d);
  if (crew.alert !== undefined) { act(f, { t: 'alert', n: crew.alert, land: landOf(id) }); f.war.nodes[id].alert = crew.alert; } for (let i = 0; i < (crew.parts ?? 0); i++) act(f, { t: 'pitch', node: id });
  // What has to happen before the assault has happened: the picket on the road is burnt, our siege camp stands with its rams, and whoever feeds a main place is ours.
  for (const q of picketsRound(f.plan, id)) f.war.pickets[q.id] = { ...f.war.pickets[q.id]!, by: 'none', men: 0, since: f.war.now };
  f.war.nodes[id].before = { from: [...linksOf(f.plan, id)].find((l) => f.war.nodes[l.to].phase !== 'enemy')!.to, given: 99, need: 99, built: 1, engines: 9, rolling: 0, making: 0, wagonAt: 1e15 };
  if (crew.quiet) { const h = hallsIn(zone)!; takeHalls(h, Object.fromEntries(Object.entries(h.q).map(([k, q]) => [k, { ...q, coldUntil: 1e15 }])), []); }
  const start = [...linksOf(f.plan, id)].filter((l) => f.war.nodes[l.to].phase !== 'enemy').sort((x, y) => x.length - y.length)[0]!.to, home = nodeOf(f.plan, start), [strength, rank] = DRESSED[d.ring]!;
  const team = crew.classes.map((c, i) => { const s = a.join(c); if (d.ring > 1 || crew.strength || crew.rank || crew.classes.length > 2) dress(s, crew.strength ?? strength, crew.rank ?? rank, seed * 10 + i, treeFor(c, i, crew.classes)); if (crew.near) { const l = linksOf(f.plan, id).find((q) => q.to === start)!, p = pointOn(f.plan, l.way, start, Math.max(0, l.length - d.r - 70)); teleportPlayer(zone, s.p, p.x + (i % 5) * 1.6 - 3, p.z + Math.floor(i / 5) * 1.6); } else if (d.ring > 1) teleportPlayer(zone, s.p, home.yard.x + 4 + (i % 3) * 2, home.yard.z + 4 + Math.floor(i / 3) * 2); return s; });
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }

  const mark = (t: string): void => { const line = `${((a.now - from0) / 60_000).toFixed(1)} ${t}`; marks.push(line); if (o.trace) console.log(`  ${line}`); };
  const between = (x: { x: number; z: number }, y: { x: number; z: number }): number => Math.hypot(x.x - y.x, x.z - y.z), up = (): SimPlayer[] => team.filter((s) => s.p.state !== 'dead');
  const angry = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && !e.friend && team.some((s) => e.threat.entries.has(s.p.id)));

  // ── Feet ────────────────────────────────────────────────────────────────────
  interface Feet { way: readonly { x: number; z: number }[]; step: number; at: number; aside: number; turn: number; stuck: { x: number; z: number; at: number }; road: { x: number; z: number }[] | null; roadTo: NodeId | null; using: number; prey: EnemyEntity | null; seen: number; deadAt: number; lostAt: number; lookedAt?: number; goal?: { x: number; z: number } }
  const feet = new Map<SimPlayer, Feet>(team.map((s) => [s, { way: [], step: 0, at: 0, aside: 0, turn: 0, stuck: { x: 0, z: 0, at: 0 }, road: null, roadTo: null, using: 0, prey: null, seen: 0, deadAt: 0, lostAt: 0 }]));
  const walkable = (u: { x: number; z: number }, v: { x: number; z: number }): boolean => { const l = Math.min(6, between(u, v)), t = Math.max(1, between(u, v)); let h = zone.collision.height(u.x, u.z); for (let m = 0.6; m <= l; m += 0.6) { const x = u.x + ((v.x - u.x) * m) / t, z = u.z + ((v.z - u.z) * m) / t, c = resolveCollisions(zone.collision, x, z, 0.4), y = zone.collision.height(x, z); if (Math.hypot(c.x - x, c.z - z) > 0.05 || y - h > 0.6 * CONTINENT_CLIMB) return false; h = y; } return true; };
  const go = (s: SimPlayer, to: { x: number; z: number }): void => {
    const q = feet.get(s)!, { p } = s, goal = q.goal;
    const l = between(p.move, to);
    // The whole way at once, round cliffs as well.
    if (q.way.length === 0 || a.now - q.at > (l < 40 ? 6000 : 45_000) || (goal && between(goal, to) > Math.max(3, l * 0.15))) {
      const k = Math.min(1, 220 / Math.max(1, l)), near = { x: p.move.x + (to.x - p.move.x) * k, z: p.move.z + (to.z - p.move.z) * k }, here = { x: p.move.x, z: p.move.z };
      let found = searchWay(zone.collision, here, near).advance(60_000);
      // Halfway to somebody behind walls may be a spot nobody gets to: then the whole way, and not again at once if there is none.
      const ends = found?.at(-1); if (l > 220 && l < 420 && (!ends || between(ends, near) > 3)) found = searchWay(zone.collision, here, to).advance(60_000);
      // The search lets everybody out of the doorway he stands in, and takes a wall for one: then a few steps back first.
      if (found && found.length > 1 && !walkable(here, found[1]!) && a.now - (q.lookedAt ?? -1e9) > 8000) for (const r of [5, 9]) { q.lookedAt = a.now; const out = Array.from({ length: 12 }, (_, i) => ({ x: here.x + Math.sin(i * 0.5236) * r, z: here.z + Math.cos(i * 0.5236) * r })).filter((o) => walkable(here, o)).map((o) => searchWay(zone.collision, o, near).advance(60_000)!).filter((w) => w.length > 1 && walkable(w[0]!, w[1]!)).sort((v, w) => v.length - w.length)[0]; if (out) { found = [here, ...out]; break; } }
      q.way = found && found.length > 1 ? found : [here, near]; q.step = 1; q.at = a.now; /* Not the end of this stretch: with more than 260 m to go that is always far from it, and he would look for his way twenty times a second. */ q.goal = { x: to.x, z: to.z };
    }
    while (q.step < q.way.length - 1 && between(q.way[q.step]!, p.move) < 1.2) q.step++;
    if (q.step === q.way.length - 1 && between(q.way[q.step]!, p.move) < 1.5) q.way = [];
    // Wedged between two things: a few steps some other way, as anybody would.
    if (a.now < q.aside) { s.walkTo(p.move.x + Math.sin(q.turn) * 5, p.move.z + Math.cos(q.turn) * 5); return; }
    const w = q.way[q.step] ?? to; s.walkTo(w.x, w.z); s.input.yaw = Math.atan2(w.x - p.move.x, w.z - p.move.z);
    if (a.now - q.stuck.at > 1500) { if (between(q.stuck, p.move) < 0.5) { q.way = []; s.input.jump = true; q.aside = a.now + 900; q.turn += 2.4; } q.stuck = { x: p.move.x, z: p.move.z, at: a.now }; }
  };
  /** Along the roads to a node, from wherever he is. False: he is as good as there. */
  const byRoad = (s: SimPlayer, to: NodeId, off: number): boolean => {
    const q = feet.get(s)!, t = nodeOf(f.plan, to), m = s.p.move;
    if (between(m, t) < off) { q.roadTo = null; return false; }
    if (q.roadTo !== to) {
      const at = [...f.plan.nodes].sort((x, y) => between(x, m) - between(y, m))[0]!, over = at.id === to ? [] : route(f.plan, at.id, to, (o) => { const w = f.war.nodes[o]; return w.phase !== 'enemy'; }) ?? route(f.plan, at.id, to, () => true) ?? [];
      const all: { x: number; z: number }[] = []; let last = at.id;
      for (const o of over) { const l = linksOf(f.plan, last).find((k) => k.to === o)!; all.push(...pointsFrom(f.plan, l.way, last).map(([x, z]) => ({ x, z }))); last = o; }
      // Nearest to where he is going already (the siege camp, down the road): the road that passes him, whichever of its roads that is.
      if (at.id === to) { const near = linksOf(f.plan, to).map((k) => pointsFrom(f.plan, k.way, k.to).map(([x, z]) => ({ x, z }))).map((w) => ({ w, l: Math.min(...w.map((p) => between(p, m))) })).sort((x, y) => x.l - y.l)[0]; if (near) all.push(...near.w); }
      let best = 0, far = Infinity; all.forEach((p, i) => { const l = between(p, m); if (l < far) { far = l; best = i; } });
      q.road = all.slice(best); q.roadTo = to; q.way = [];
    }
    const road = q.road!;
    for (let i = Math.min(5, road.length - 1); i >= 0; i--) if (between(road[i]!, m) < 5) { road.splice(0, i + 1); break; }
    if (!road.length) { q.roadTo = null; return false; }
    go(s, road[Math.min(2, road.length - 1)]!); return true;
  };
  const use = (s: SimPlayer, job: string, at: NodeId, key?: string): boolean => {
    const e = [...zone.npcs.values()].filter((x) => { const r = roleOf(x); return r?.job === job && r.node === at && (key === undefined || r.key === key); }).sort((x, y) => between(x.move, s.p.move) - between(y.move, s.p.move))[0], q = feet.get(s)!;
    if (!e) return false;
    if (between(e.move, s.p.move) > 2.6) { go(s, e.move); return true; }
    s.halt(); if (!s.p.casting && a.now - q.using > 700) { q.using = a.now; interact(zone, s.p, e.id, a.now); }
    return true;
  };

  // ── Hands ───────────────────────────────────────────────────────────────────
  // Of ten two hold and two mend, of twenty three and four.
  const pick = (c: ClassId, n: number): SimPlayer[] => team.filter((s) => s.p.classId === c).slice(0, n), healers = team.length > 1 ? pick('mage', Math.max(1, Math.round(team.length / 5))) : [], tanks = team.length > 2 ? pick('warrior', Math.max(1, Math.round(team.length / 7))) : [], tank = tanks[0];
  const skill = crew.skill ?? GOOD;
  const strike = (s: SimPlayer, e: EnemyEntity, all: readonly EnemyEntity[]): void => {
    const { p } = s, range = p.classId === 'warrior' ? 2.4 : 22;
    s.face(e.id);
    if (p.hp < p.stats.maxHp * 0.4 && (p.inv.goods.potion ?? 0) > 0 && !process.env.DRY) s.do({ t: 'useGood', id: 'potion' });
    if (dodge(a, s, skill)) return;
    const c = e.casting, stop = INTERRUPT[p.classId];
    if (c?.def.interruptible && a.now - c.start >= answers(skill, c.start) && !skill.misses?.(`hush${c.start}`) && mine(s, stop) && ready(a, s, stop) && gap(s, e) < (p.classId === 'warrior' ? 3.5 : 24)) { if (p.casting) s.do({ t: 'stopCast' }); s.cast(stop, e.id); return; }
    if (team.length === 1 && !process.env.BARE && saveSelf(a, s, e, all, walkable)) return;
    const mend = mine(s, 'arcane_mend');
    if (mend && open(a, s) && ready(a, s, 'arcane_mend')) {
      const hurt = up().filter((o) => o.p.hp < o.p.stats.maxHp * (tanks.includes(o) ? 0.75 : 0.62) && between(o.p.move, p.move) < 32).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0];
      if (hurt) { s.halt(); s.cast('arcane_mend', hurt.p.id); return; }
      if (healers.includes(s) && p.self.res < p.self.mres * 0.35) { s.halt(); return; }
    }
    if (tanks.includes(s)) {
      const loose = all.find((o) => o.target !== null && o.target !== p.id && gap(s, o) < 18);
      if (ready(a, s, 'defensive_stance') && !p.queued && !p.activeAuras.some((x) => x.def.id === 'defensive_stance') && a.now % 500 === 0) { s.cast('defensive_stance'); return; }
      if (loose && ready(a, s, 'taunt') && a.now % 250 === 0) s.cast('taunt', loose.id);
    }
    if (gap(s, e) > range && !p.casting) { if (p.classId === 'warrior' && gap(s, e) < 9 && walkable(p.move, e.move)) s.walkTo(e.move.x, e.move.z); else go(s, e.move); s.face(e.id); } else s.halt();
    playGreedy(a, s, e, all.filter((o) => between(o.move, e.move) < 5).length, EVERYDAY);
  };

  // ── The whole of them ───────────────────────────────────────────────────────
  let deaths = 0, wipes = 0, lowest = 1, kills = 0, phase = '', resting = false, prey: EnemyEntity | null = null, said = 0, wagonM = 0, besideS = 0, last: { x: number; z: number } | null = null, slain = new Set<number>(), cap = '', nearly = 0, called = 0;
  /** Together, and not on top of each other: whoever goes first is followed at a few steps. */
  const follow = (lead: SimPlayer, near = 4): void => { up().filter((s) => s !== lead).forEach((s, i) => { const at = { x: lead.p.move.x + Math.sin(i * 2.4) * 2.4, z: lead.p.move.z + Math.cos(i * 2.4) * 2.4 }; if (between(s.p.move, lead.p.move) > 60) { if (byRoad(s, id, 60)) return; /* He has woken up far away: they wait for him, instead of looking for a way to him through a mountain, and he comes along the road. */ if (between(s.p.move, d) < between(lead.p.move, d) && byRoad(lead, id, 90)) { s.halt(); return; } } /* A person finds his way round a hut. One who has not come nearer for so long is put there, or thirty of them would wait for him all evening. */ const q = feet.get(s)!, far_ = between(s.p.move, lead.p.move); if (far_ < 24) q.lostAt = 0; else if (!q.lostAt) q.lostAt = a.now; else if (a.now - q.lostAt > 20_000 && far_ < 90) { q.lostAt = 0; q.way = []; teleportPlayer(zone, s.p, at.x, at.z); }
    if (between(s.p.move, at) > near) go(s, at); else s.halt(); }); };
  /** All of a few; of a large group most of them, or it waits for the one who has gone the wrong way round a rock. */
  const together = (): boolean => { const l = up()[0], near = l ? up().filter((s) => between(s.p.move, l.p.move) < 28).length : 0; return !!l && near >= (team.length <= 5 ? up().length : Math.ceil(Math.max(team.length * 0.7, up().length * 0.8))); };
  const horns = crew.horns ?? 1;
  /** Before a fight they call for help, and whoever has fallen for them is not left lying. True: busy with that. */
  const callAndHelp = (who: readonly SimPlayer[]): boolean => {
    for (const s of who.slice(0, horns)) if (!f.squads.has(s.p.id) && (f.hornAt.get(selfOf(s.p)) ?? 0) <= a.now && between(s.p.move, d) < d.r + 260) { askedOf(zone, s.p, { t: 'front', do: 'horn' }); const q = f.squads.get(s.p.id); if (q) { called += q.of; mark(`${q.of} from ${nodeOf(f.plan, q.from).name}`); } }
    // Whoever is alone keeps the big things for when he has somebody: the captain, the gate, the banner. A few minutes by the fire are nothing.
    const big = n().phase === 'contested' ? !n().contest!.planted && n().contest!.nextAt - f.war.now > 60_000 : n().phase === 'enemy' && (n().captain === 'out' || whyInside(f.plan, f.war, id) === 'ward') && n().camps.every((c) => c.men === 0);
    if (horns > 0 && who.length === 1 && team.length <= 2 && big && !f.squads.has(who[0]!.p.id) && (f.hornAt.get(selfOf(who[0]!.p)) ?? 0) - a.now < 9 * 60_000 && between(who[0]!.p.move, d) < d.r + 260) return true;
    const s = who[0]!, down = [...f.soldiers.keys()].map((id) => zone.npcs.get(id)!).filter((e) => e?.state === 'dead' && f.soldiers.get(e.id)!.squad !== null && between(e.move, s.p.move) < 40).sort((x, y) => between(x.move, s.p.move) - between(y.move, s.p.move))[0];
    if (!down) return false;
    const q = feet.get(s)!;
    if (between(down.move, s.p.move) > 2.6) go(s, down.move); else { s.halt(); if (!s.p.casting && a.now - q.using > 700) { q.using = a.now; interact(zone, s.p, down.id, a.now); } }
    return true;
  };
  /** The ward in the gate: whoever can be spared speaks, the others keep them off. True: this one is at it. */
  const speak = (s: SimPlayer): boolean => {
    const g = f.gates.get(id);
    if (!g || n().phase !== 'enemy' || n().camps.some((c) => c.men > 0) || whyInside(f.plan, f.war, id) !== 'ward' || s.p.hp < s.p.stats.maxHp * (s.p.casting ? 0.5 : 0.7)) return false;
    // Those who march along speak as well; whoever is not needed for it keeps the others off.
    const helps = [...f.soldiers].filter(([k, q]) => q.squad !== null && zone.npcs.get(k)?.state !== 'dead' && between(zone.npcs.get(k)!.move, s.p.move) < 40).length, all = up().filter((q) => q !== tank), least = Math.max(1, Math.ceil(team.length / 2) - (helps >= 2 ? 0 : -1));
    if (!s.p.casting && (!together() || all.indexOf(s) < 0 || all.indexOf(s) >= least) && !(up().length === 1 && team.length === 1)) return false;
    if (castersOf(zone, g.circle).length === 0 && a.now - spokeAt > 20_000) { spokeAt = a.now; mark('speaking'); }
    if (between(s.p.move, g) > 3) { if (!byRoad(s, id, d.r + 40)) go(s, { x: g.x + (s.p.id % 3) - 1, z: g.z + (s.p.id % 2) }); return true; }
    s.halt(); if (!s.p.casting && a.now - feet.get(s)!.using > 700) { feet.get(s)!.using = a.now; interact(zone, s.p, g.circle, a.now); }
    return true;
  };
  let spokeAt = 0, stage = 0;
  a.run(4000);
  a.run((o.longestMin ?? 75) * 60_000, () => {
    o.onTick?.(a, f);
    if (a.log.length > 4000) a.log.splice(0, a.log.length - 1500);
    if (n().phase !== phase) { phase = n().phase; mark(phase); if (o.trace) console.log(`     KILLS ${((a.now - from0) / 60_000).toFixed(2)} ${phase} ${kills}`); }
    if (n().captain !== cap) { cap = n().captain; if (cap === 'out' && o.trace) console.log(`     KILLS ${((a.now - from0) / 60_000).toFixed(2)} out ${kills}`); if (cap === 'out') mark(`captain out${n().camps.some((c) => c.men > 0) ? '' : ', camps down'}`); }
    if (o.done ? o.done() : n().phase === (o.until ?? 'front') || n().phase === 'front' || n().phase === 'pacified') return true;
    if (o.trace && a.now - said > (o.every ?? 15_000)) { said = a.now; const c = n().contest, l = n().loading; if (process.env.WHERE) console.log(`     ${team.map((s) => `${s.p.classId[0]} ${s.p.move.x.toFixed(0)},${s.p.move.z.toFixed(0)},${s.p.move.y.toFixed(0)}`).join('  ')} prey ${prey ? `${prey.def.id} ${prey.state} ${prey.move.x.toFixed(0)},${prey.move.z.toFixed(0)},${prey.move.y.toFixed(0)}` : '-'} resting ${resting} res ${team.map((s) => `${Math.round((100 * s.p.self.res) / s.p.self.mres)}${s.p.self.combat ? 'c' : ''}`).join(' ')}`); console.log(`     ${angry().map((e) => `${e.def.id.slice(6)} ${Math.round((100 * e.hp) / e.stats.maxHp)}%`).join(',')} | ${team.map((s) => `${s.p.classId[0]}${Math.round((100 * s.p.hp) / s.p.stats.maxHp)}`).join(' ')} at ${Math.round(team[0]!.p.move.x)},${Math.round(team[0]!.p.move.z)}, ${Math.round(between(team[0]!.p.move, d))} m off; camps ${n().camps.map((q) => q.men).join('/')}${n().siege ? ` streets ${n().siege!.won} ${n().siege!.stages.map((q) => `${q.men}${q.due ? `+${q.due}` : ''}/${q.full}`).join(' ')} ${n().siege!.done.join('.')}` : ''} troops ${Math.round(f.war.budget[id] ?? 0)} captain ${n().captain}${c ? ` wave ${c.wave} left ${c.left} banner ${c.hold.toFixed(2)}` : ''}${l ? ` load ${l.done.toFixed(2)} from ${l.from}` : ''}${f.war.convoys.length ? ` road ${f.war.convoys.map((q) => `${q.kind}@${Math.round(q.at)}${q.halted ? '!' : ''}`).join(' ')}` : ''} foes ${f.foes.size}`); }
    for (const c of f.war.convoys) if (c.kind === 'pioneers') { const w = f.carts.get(c.id)?.wagons[0], e = w === undefined ? undefined : zone.npcs.get(w); if (e) { if (last) wagonM += between(e.move, last); last = { x: e.move.x, z: e.move.z }; if (team.some((s) => between(s.p.move, e.move) < 25)) besideS += 0.05; } }
    for (const e of zone.enemies.values()) if (e.state === 'dead' && !slain.has(e.id) && team.some((s) => e.credit.has(s.p.id))) { slain.add(e.id); kills++; }
    const on = angry();
    for (const s of team) if (s.p.state === 'dead') {
      const q = feet.get(s)!;
      if (q.deadAt === 0) { q.deadAt = a.now; deaths++; mark(`${s.p.classId} falls`); if (o.trace) console.log(`     DOWN ${n().siege ? `stage ${n().siege!.won}` : ''} inside ${whyInside(f.plan, f.war, id)} captain ${n().captain} at ${Math.round(s.p.move.x - d.x)},${Math.round(s.p.move.z - d.z)}: ${[...zone.enemies.values()].filter((e) => e.state !== 'dead' && between(e.move, s.p.move) < 30).map((e) => `${e.def.id.slice(6)}${frontSpawn(e.slot?.spawn)?.stage !== undefined ? `/s${frontSpawn(e.slot?.spawn)!.stage}` : f.foes.has(e.id) ? `/${f.foes.get(e.id)!.t}` : `/${frontSpawn(e.slot?.spawn)?.key ?? '-'}`}${e.threat.entries.has(s.p.id) ? '!' : ''}${e.target === s.p.id ? '*' : ''} ${Math.round((100 * e.hp) / e.stats.maxHp)}% ${Math.round(between(e.move, s.p.move))}m`).join(', ')}`); if (up().length === 0) { wipes++; mark('nobody left'); } }
      else if (a.now - q.deadAt > 4000 && (on.length === 0 || up().length === 0 || a.now - q.deadAt > 12_000)) { s.do({ t: 'respawn' }); s.halt(); q.deadAt = 0; q.way = []; q.roadTo = null; }
    }
    if (wipes > (crew.tries ?? 5)) return true;
    const who = up(); if (!who.length) return false;
    for (const s of who) { s.halt(); lowest = Math.min(lowest, s.p.hp / s.p.stats.maxHp); }
    const lead = who[0]!;
    if (on.length) {
      resting = true; prey = null; nearly = 0;
      // A leader's friends first; together on whoever is nearly down; whoever takes the blows sees to the loose ones.
      const target = [...on].sort((x, y) => between(x.move, lead.p.move) + (x.hp / x.stats.maxHp) * 6 + (x.def.rank === 'normal' ? 0 : 5) - (between(y.move, lead.p.move) + (y.hp / y.stats.maxHp) * 6 + (y.def.rank === 'normal' ? 0 : 5)))[0]!;
      for (const s of who) {
        if (speak(s)) continue;
        const near = who.length === 1 ? (on.filter((x) => !x.activeAuras.some((q) => q.def.id === 'lulled')).length ? on.filter((x) => !x.activeAuras.some((q) => q.def.id === 'lulled')) : on.slice()).sort((x, y) => firstFor(x, s) - firstFor(y, s))[0]! : tanks.includes(s) ? on.find((e) => e.target !== null && e.target !== s.p.id && between(e.move, s.p.move) < 12) ?? target : target;
        if (between(s.p.move, near.move) > 70) { if (!byRoad(s, id, 60)) go(s, near.move); } else strike(s, near, on);
      }
      return false;
    }
    if (resting) { const least = n().contest?.planted ? 0.55 : 0.92; if (who.some((s) => s.p.hp < s.p.stats.maxHp * least || (s.p.classId === 'mage' && s.p.self.res < s.p.self.mres * (n().contest?.planted ? 0.4 : 0.8)))) return false; resting = false; prey = null; }
    if (!n().contest?.planted && o.errand?.({ a, f, lead, go, byRoad, mark })) { follow(lead); return false; }
    const attack = (men: EnemyEntity[]): boolean => {
      if (!prey || prey.state === 'dead' || !men.includes(prey)) prey = men.sort((x, y) => between(x.move, lead.p.move) - between(y.move, lead.p.move))[0] ?? null;
      if (!prey) return false;
      if (!together()) { follow(lead); return true; }
      const range = lead.p.classId === 'warrior' ? 3 : Math.max(5, 22 - Math.max(0, a.now - (nearly ||= a.now) - 6000) / 700);
      if (between(prey.move, lead.p.move) > range) { go(lead, prey.move); follow(lead); } else for (const s of who) strike(s, prey, [prey]);
      return true;
    };
    const alive = [...zone.enemies.values()].filter((e) => e.state !== 'dead');
    if (n().phase !== 'staging' && callAndHelp(who)) return false;
    if (n().phase === 'enemy') {
      const men = alive.filter((e) => { const q = frontSpawn(e.slot?.spawn); return q?.front === id && (n().captain === 'out' ? q.captain || (n().siege !== undefined && STREET.say.some((k) => k === q.key)) : whyInside(f.plan, f.war, id) === 'streets' ? q.stage === n().siege?.won : q.stage === undefined && (q.camp_ !== 'captain' || q.quarter !== undefined)); });
      // Through the streets: whatever calls more of them is seen to as soon as there is a breath for it.
      const siege = n().siege, town = streetsOf(d); if (siege && town && siege.won !== stage) { stage = siege.won; if (stage) mark(`stage ${stage} ours`); if (o.trace) console.log(`     KILLS ${((a.now - from0) / 60_000).toFixed(2)} stage ${stage} ${kills}`); }
      // They come for what we have just taken: hold it.
      if (siege?.push && siege.push.stage < 2 && !men.some((e) => between(e.move, lead.p.move) < 16)) { const spot = f.sites.get(id)!.layout?.stages[siege.push.stage]; if (spot) { const come = alive.filter((e) => f.foes.get(e.id)?.t === 'push' && between(e.move, lead.p.move) < 45); if (!attack(come)) { if (between(lead.p.move, spot) > 5) go(lead, spot); follow(lead); } return false; } }
      if (siege && town && siege.won < 3 && whyInside(f.plan, f.war, id) === 'streets' && between(lead.p.move, d) < d.r + 40) {
        const k = siege.won as 0 | 1 | 2, c = siege.stages[k]!, t = calledBy(town, siege, k), side = crew.clever ? (['store', 'bell'] as const).find((q) => !siege.done.includes(q)) : undefined;
        if (side && use(lead, 'street', id, `street.${side}`)) { follow(lead); return false; }
        if (t && (c.men <= c.full * 0.5 || men.length === 0) && use(lead, 'street', id, `street.${t.key}`)) { follow(lead, 6); return false; }
      }
      if (n().captain === 'hidden' && who.map(speak).some(Boolean)) { const g = f.gates.get(id)!; if (tank && who.includes(tank) && between(tank.p.move, g) > 5) go(tank, g); return false; }
      if (between(lead.p.move, d) < d.r + 40 && attack(men)) return false;
      if (byRoad(lead, id, d.r + 30)) { follow(lead); return false; }
      const part = n().camps.findIndex((q, i) => i >= d.camps.length && q.men > 0), at = part < 0 ? undefined : f.sites.get(id)!.layout?.things.find((q) => q.key === `camp.${part}`), c = d.camps.find((_, i) => n().camps[i]!.men > 0) ?? at ?? (siege ? undefined : quartersOf(d).find((_, i) => (n().quarters[i]?.men ?? 0) > 0)) ?? /* Nobody waits for his breath between their houses while a ward hangs in the gate. */ (town && f.gates.get(id) ? f.gates.get(id) : undefined) ?? (siege && siege.won < 3 && whyInside(f.plan, f.war, id) === 'streets' ? f.sites.get(id)!.layout?.stages[siege.won] : undefined) ?? d.captain;
      if (between(lead.p.move, c) > 12) go(lead, c); follow(lead); return false;
    }
    if (n().phase === 'contested') {
      if (!n().contest!.planted) { if (!byRoad(lead, id, d.r) && !use(lead, 'banner', id)) go(lead, d.banner); follow(lead); return false; }
      const foes = alive.filter((e) => f.foes.get(e.id)?.t === 'banner' && between(e.move, lead.p.move) < 45);
      if (!attack(foes)) { if (between(d.banner, lead.p.move) > 5 && !byRoad(lead, id, d.r)) go(lead, d.banner); follow(lead); }
      return false;
    }
    const l = n().loading; if (!l) return false;
    const c = f.war.convoys.find((q) => q.id === l.convoy);
    if (c) { const raid = alive.filter((e) => f.foes.get(e.id)?.t === 'raid'); if (raid.length && attack(raid)) return false; const at = whereIs(f.plan, c, 5); if (between(at, lead.p.move) > 60 && byRoad(lead, c.from, 60)) { follow(lead); return false; } if (between(at, lead.p.move) > 6) go(lead, { x: at.x + 3, z: at.z }); follow(lead); return false; }
    if (l.unpackAt !== null) return false;
    const y = nodeOf(f.plan, l.from);
    for (const s of who) if (!byRoad(s, l.from, y.r) && !use(s, 'stores', l.from)) go(s, y.yard);
    return false;
  });
  return { ours: n().phase !== 'enemy' && (n().phase === (o.until ?? 'front') || n().phase === 'front' || n().phase === 'pacified'), minutes: (a.now - from0) / 60_000, deaths, wipes, lowest, kills, called, wagonM, besideS, marks, f, arena: a };
}
export const line = (name: string, crew: Crew, seed: number, t: Taken): string => `${name} ${crew.classes.map((c) => c[0]).join('')} seed ${seed}: ${t.ours ? 'OURS' : 'NOT TAKEN'} after ${t.minutes.toFixed(1)} min, ${t.deaths} deaths, ${t.wipes} wipes, lowest ${Math.round(t.lowest * 100)}%, ${t.kills} fell, ${t.called} called, wagon seen rolling ${Math.round(t.wagonM)} m, ${Math.round(t.besideS)} s beside it`;
