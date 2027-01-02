import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { CONTINENT, CONTINENT_CLIMB, FLYING, QUEST_PACE, ON_FOOT, PEOPLE, TALES, aggroReach, enderOf, goalOpen, isLastWord, isSteed, regionAt, resolveCollisions, type ClassId, type TaleDef } from '@frontier/shared';
import { FRONT_PLAN, FRONT_TALES, HAUNTS, TRIO, frontNow, jobOf, landOf, linksOf, nodeOf, spotOf, standOf, trailOf, walkAt, walkLength, wildPower, handsAt, type JobDef, type NodeId } from '@frontier/shared/frontline';
import { WILDER, createAvoid, type Avoid } from '../../packages/client/src/ui/frontline/avoid.ts';
import { aldermarkGround } from '../../packages/client/src/ui/logic/route/grounds.ts';
import { createGuide, type Guide, type Lead } from '../../packages/client/src/ui/logic/route/guide.ts';
import { createTracking, type Task, type Tracking } from '../../packages/client/src/ui/tracking.ts';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { canSee } from '../../packages/server/src/sim/combat/rules.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { frontWake } from '../../packages/server/src/world/frontline/settle.ts';
import { jobsIn } from '../../packages/server/src/world/frontline/jobs/state.ts';
import { act } from '../../packages/server/src/world/frontline/war/run.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { interact, interactMeta } from '../../packages/server/src/world/interact.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { inReach } from '../../packages/server/src/world/questGiver.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { wallClock } from '../../packages/server/src/world/vale/night.ts';
import { taleAction } from '../../packages/server/src/world/vale/talk.ts';
import { findTale, isReady } from '../../packages/server/src/world/vale/tales.ts';
import { firstFor } from './alone.ts';
import { createArena, type SimPlayer } from './arena.ts';
import { NEWCOMER } from './front.ts';
import { dress } from './frontPower.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { lone, wakeful, wouldWake } from './lone.ts';
import { CARELESS, GOOD, INTERRUPT, answers, dodge, gap, mine, open, ready, type Skill } from './rotations.ts';

/**
 * Somebody plays a quest from the one who gives it to the one who pays for it (tales/shore/jobs.ts), as people do: to the giver, then where the arrow of the page leads
 * (it is the page's own, client ui/tracking.ts), on the horse where it is far; whoever stands too near to a cage is seen to first; he eats, gets his breath back, falls, wakes up
 * where one wakes up, and comes back. He sees no further than a page shows, presses what his class has, and nothing helps him.
 *   WORLD=frontline npx tsx tests/bots/frontPlay.ts [quests: all, or mill_hands,wolf] [who: warrior,mage,ranger,three,five; as: whom the quest is for] [runs 6] [first seed 1]
 *     all rows at once on as many processors as there are, and a table at the end; HANDS=2 on so many; PART=3/10 every tenth row from the third on, for one of ten machines
 *     TRACE=1 step by step, EVERY=10 seconds between two lines of it, MOST=60 minutes until he gives up, POWER=100 what they wear (left out: what the place asks for)
 *   … tests/bots/frontPlay.ts table <files>: the table once more, of all lines in there that begin with RUN
 *   scripts/frontline/play-quests.sh does all of it, on many machines where there are some.
 * Of three seeds one plays well, one is on his first evenings, one never steps out of anything; of four seeds one plays by night. What the columns say: docs/FRONTLINE.md.
 */
const PEOPLE_ARE: readonly Skill[] = [GOOD, NEWCOMER, CARELESS], SEES_M = 100, THINGS_M = 60, WITH_M = 34;
const TRACE = !!process.env.TRACE, MOST = Number(process.env.MOST ?? 60), EVERY = Number(process.env.EVERY ?? 15) * 1000;
interface P { x: number; z: number }
const len = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
export interface Played { quest: string; who: string; seed: number; hour: number; /** Of what they wear. */ power: number; done: boolean; paid: boolean; minutes: number; toGiver: number; deaths: number; wipes: number; lost: number; ways: number; metres: number; fights: number; rests: number; hands: number; waits: number; arrow: string[]; stuck: string[]; fell: string[]; words: string[]; end: string }

/** The page's clock is the server's here. It has to go on a little by itself, or whoever looks for a way until his time is up never stops. */
let simNow = 0, page = 0; performance.now = () => (page = Math.max(page + 0.03, simNow));

/** What a page would know, of which the arrow is made. */
interface Eyes { readonly state: Record<string, unknown>; readonly t: Tracking; hear(e: string, m?: unknown): void }
function eyesFor(p: PlayerEntity): Eyes {
  const on = new Map<string, ((ev: unknown) => void)[]>(), state: Record<string, unknown> = { quests: { log: [], carrying: null }, tales: { log: [], done: new Set() }, zone: 'continent', connected: true, classId: p.classId, ways: new Set(), entities: new Map(), party: null, front: null, me: { id: p.id, name: p.name, level: p.level, x: p.move.x, z: p.move.z, sheet: 0 } };
  const t = createTracking({ g: { state }, on: (e: string, f: (ev: unknown) => void) => { (on.get(e) ?? on.set(e, []).get(e)!).push(f); return () => {}; } } as unknown as Parameters<typeof createTracking>[0]);
  return { state, t, hear(e, m) { for (const f of on.get(e) ?? []) f(m ?? {}); } };
}

/** Where it is, about: the first cage, the spot, the middle of the way, the end of the trail. */
const spotOfJob = (j: JobDef): P => (j.kind === 'free' || j.kind === 'burn' ? handsAt(j)[0]! : j.kind === 'hold' ? j.spot : j.kind === 'walk' ? walkAt(j, walkLength(j) / 2) : trailOf(j).at(-1)!);
/** What somebody wears by the time he is sent there: as good as those he is sent for, and as whatever lives in that country, or he would not get there. */
const powerFor = (t: TaleDef): number => Math.max(...t.goals.flatMap((g) => { const j = g.t === 'war' && g.job ? jobOf(g.job) : undefined; if (!j) return []; const q = spotOfJob(j); return [Math.round(wildPower(q.x, q.z, regionAt(q.x, q.z) ?? ''))]; }), ...t.goals.flatMap((g) => { const j = g.t === 'war' && g.job ? jobOf(g.job) : undefined; return !j ? [] : j.kind === 'free' || j.kind === 'burn' ? [HAUNTS.find((h) => h.id === j.haunt)!.power] : j.kind === 'trail' ? [j.lair?.power ?? 100] : [j.power]; }), 100);
/** What somebody has learned by the time he wears that (frontPower.ts). */
const rankFor = (power: number): number => (power <= 110 ? 1 : power <= 125 ? 2 : power <= 135 ? 4 : power <= 145 ? 7 : 9);
const THREES: readonly (readonly ClassId[])[] = [['warrior', 'mage', 'ranger'], ['ranger', 'warrior', 'ranger'], ['mage', 'warrior', 'mage']], FIVES: readonly (readonly ClassId[])[] = [['warrior', 'mage', 'ranger', 'mage', 'ranger'], ['warrior', 'mage', 'warrior', 'ranger', 'ranger'], ['warrior', 'mage', 'warrior', 'mage', 'ranger']];
const teamOf = (who: string, seed: number): readonly ClassId[] => (who === 'three' ? THREES[seed % 3]! : who === 'five' ? FIVES[seed % 3]! : [who as ClassId]);

export function play(quest: string, who: string, seed: number): Played {
  const t = TALES[`tale:shore:${quest}`]; if (!t?.front) throw new Error(`no quest ${quest}`);
  const hour = seed % 4 === 3 ? 23 : 8 + (seed % 4) * 4, dayMs = 24 * 60_000; let began = 0;
  wallClock.now = () => (hour / 24) * dayMs + simNow - began; simNow = 0; page = 0;
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, f = warIn(zone)!, at = nodeOf(f.plan, t.front.node), r: Played = { quest, who, seed, hour, power: Number(process.env.POWER ?? 0) || powerFor(t), done: false, paid: false, minutes: 0, toGiver: 0, deaths: 0, wipes: 0, lost: 0, ways: 0, metres: 0, fights: 0, rests: 0, hands: 0, waits: 0, arrow: [], stuck: [], fell: [], words: [], end: '' };
  began = a.now;
  // Whatever lies nearer to the portal is ours by the time somebody gets here, with a wall, a workshop and somewhere to wake up, and the place itself if they only ask for this once it is.
  const ours = new Set<NodeId>(f.plan.nodes.filter((n) => n.ring > 0 && landOf(n.id) === landOf(at.id) && (n.ring < at.ring || (n.id === at.id && !t.front!.open.includes('theirs')))).map((n) => n.id)), beside = [...linksOf(f.plan, at.id)].map((l) => nodeOf(f.plan, l.to));
  // And what has to be ours before anybody speaks of it.
  for (const id of t.front.ours ?? []) ours.add(id);
  // A scout only waits before a place of theirs if one of ours is next to it.
  if (at.ring > 0 && !beside.some((n) => n.ring === 0 || ours.has(n.id))) ours.add(beside.sort((x, y) => x.ring - y.ring)[0]!.id);
  for (const n of f.plan.nodes) if (ours.has(n.id)) { act(f, { t: 'phase', node: n.id, to: 'front' }); Object.assign(f.war.nodes[n.id], { growth: 2, garrison: 24, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 } }); }
  const { power } = r, skill = PEOPLE_ARE[seed % 3]!, team = teamOf(who, seed).map((c, i) => { const s = a.join(c); dress(s, { power, rank: rankFor(power) }, seed * 10 + i, team5(who, i, c)); return s; }), before = new Set<string>(), first = (id: string): void => { for (const q of TALES[id as TaleDef['id']]!.after) if (!before.has(q)) { before.add(q); first(q); } };
  first(t.id); for (const s of team) s.p.tales = { ...s.p.tales, done: [...before] };
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  simNow = a.now; a.run(3000, () => { simNow = a.now; });
  const giver = (): P => spotOf(t.giver, frontNow()) ?? PEOPLE[t.giver], wake = frontWake(zone, giver().x, giver().z, team[0]!.p) ?? FRONT_PLAN.portal; team.forEach((s, i) => teleportPlayer(zone, s.p, wake.x + (i % 3) * 1.6, wake.z + Math.floor(i / 3) * 1.6));

  const say = (what: string): void => { if (TRACE) console.log(`   ${((a.now - began) / 60_000).toFixed(2)} ${what}`); };
  interface Mind { eyes: Eyes; way: readonly P[]; step: number; at: number; aside: number; turn: number; stuck: P & { at: number }; long: P & { at: number }; using: number; deadAt: number; hears: number; nothing: number; noWay: number; tired: boolean; mountAt: number; drankAt: number; ateAt: number }
  const mind = new Map<SimPlayer, Mind>(team.map((s) => [s, { eyes: eyesFor(s.p), way: [], step: 0, at: 0, aside: 0, turn: seed, stuck: { x: 0, z: 0, at: 0 }, long: { x: 0, z: 0, at: a.now }, using: 0, deadAt: 0, hears: 0, nothing: 0, noWay: 0, tired: false, mountAt: 0, drankAt: -1e9, ateAt: -1e9 }]));
  const up = (): SimPlayer[] => team.filter((s) => s.p.state !== 'dead'), where = (p: P): string => `${Math.round(p.x)},${Math.round(p.z)}`, live = (e: EnemyEntity): boolean => e.state !== 'dead' && e.hp > 0;
  const walkable = (u: P, v: P): boolean => { const l = Math.min(6, len(u, v)), d = Math.max(1, len(u, v)); let h = zone.collision.height(u.x, u.z); for (let m = 0.6; m <= l; m += 0.6) { const x = u.x + ((v.x - u.x) * m) / d, z = u.z + ((v.z - u.z) * m) / d, c = resolveCollisions(zone.collision, x, z, 0.4), y = zone.collision.height(x, z); if (Math.hypot(c.x - x, c.z - z) > 0.05 || y - h > 0.6 * CONTINENT_CLIMB) return false; h = y; } return true; };

  // ── Feet ────────────────────────────────────────────────────────────────────
  const go = (s: SimPlayer, to: P): void => {
    const q = mind.get(s)!, { p } = s, goal = q.way.at(-1), l = len(p.move, to);
    if (q.way.length === 0 || a.now - q.at > (l < 40 ? 4000 : 20_000) || (goal && len(goal, to) > Math.max(2, l * 0.12))) {
      const k = Math.min(1, 160 / Math.max(1, l)), near = { x: p.move.x + (to.x - p.move.x) * k, z: p.move.z + (to.z - p.move.z) * k }, here = { x: p.move.x, z: p.move.z }, found = searchWay(zone.collision, here, near).advance(60_000);
      q.way = found && found.length > 1 ? found : [here, near]; q.step = 1; q.at = a.now;
    }
    while (q.step < q.way.length - 1 && len(q.way[q.step]!, p.move) < 1.3) q.step++;
    if (q.step === q.way.length - 1 && len(q.way[q.step]!, p.move) < 1.2) q.way = [];
    // Wedged between two things: a few steps some other way, as anybody would.
    if (a.now < q.aside) { s.walkTo(p.move.x + Math.sin(q.turn) * 5, p.move.z + Math.cos(q.turn) * 5); return; }
    const w = q.way[q.step] ?? to; s.walkTo(w.x, w.z); s.input.yaw = Math.atan2(w.x - p.move.x, w.z - p.move.z);
    if (a.now - q.stuck.at > 1500) { if (len(q.stuck, p.move) < 0.5) { q.way = []; s.input.jump = true; q.aside = a.now + 900; q.turn += 2.4; } q.stuck = { x: p.move.x, z: p.move.z, at: a.now }; }
    // And whoever has not got away from a spot in so long is stuck, and says where.
    if (len(q.long, p.move) > 12) q.long = { x: p.move.x, z: p.move.z, at: a.now }; else if (a.now - q.long.at > 25_000) { const line = `${where(p.move)} on the way to ${where(to)}`; r.stuck.push(line); say(`${p.classId} STUCK at ${line}`); q.long.at = a.now; }
  };
  const onHorse = (s: SimPlayer): boolean => s.p.mount !== null && isSteed(s.p.mount), foot = (s: SimPlayer): void => { if (onHorse(s)) s.do({ t: 'useGood', id: 'horse_brown' }); };
  const bad: (P & { r: number })[] = [];
  /** Whoever stands in the way and would come for him he passes at a distance, as far as he sees it coming; and somebody who never steps out of anything does not do that either. */
  const round = (s: SimPlayer, to: P): P => {
    const { p } = s, l = Math.max(1, len(p.move, to)), ux = (to.x - p.move.x) / l, uz = (to.z - p.move.z) / l, ahead = Math.min(l, 30); let near: { a: number; o: number; r: number; at: P } | null = null;
    // Where he has fallen on the way he does not go through a second time.
    for (const b of bad) { const dx = b.x - p.move.x, dz = b.z - p.move.z, a1 = dx * ux + dz * uz, o1 = dx * uz - dz * ux; if (a1 > 1 && a1 < Math.min(l, 70) + b.r && Math.abs(o1) < b.r && Math.hypot(dx, dz) > b.r - 1 && len(b, to) > b.r && (!near || a1 < near.a)) near = { a: a1, o: o1, r: b.r, at: b }; }
    if (skill !== CARELESS)
    for (const e of zone.enemies.values()) { if (!live(e) || e.friend || e.mild || e.state === 'evade') continue; const dx = e.move.x - p.move.x, dz = e.move.z - p.move.z, a1 = dx * ux + dz * uz, o1 = dx * uz - dz * ux, r1 = Math.max(e.notice ?? e.def.aggroRadius, aggroReach(e.def, e.level, p.level)) + 2.5; if (a1 > 1 && a1 < ahead + r1 && Math.abs(o1) < r1 && Math.hypot(dx, dz) > r1 - 1 && (!near || a1 < near.a)) near = { a: a1, o: o1, r: r1, at: e.move }; }
    if (!near) return to; const { at: e, o, r: r1 } = near; for (const side of [o >= 0 ? -1 : 1, o >= 0 ? 1 : -1]) { const q = { x: e.x + uz * side * (r1 + 1.5), z: e.z - ux * side * (r1 + 1.5) }; if (walkable(p.move, q) && !(zone.collision.water?.(q.x, q.z))) return q; } return to;
  };
  /** On to where the arrow points, on the horse if it is far. */
  const ride = (s: SimPlayer, to: P, away: number): void => {
    const q = mind.get(s)!;
    if (!onHorse(s) && away > 90 && !s.p.self.combat && s.p.move.mode === ON_FOOT && a.now - q.mountAt > 9000) { q.mountAt = a.now; s.halt(); }
    if (!onHorse(s) && a.now - q.mountAt < 4500 && !s.p.self.combat && away > 60) { s.halt(); if (!s.p.casting && a.now - q.mountAt > 400 && a.now - q.using > 1200) { q.using = a.now; s.do({ t: 'useGood', id: 'horse_brown' }); } return; }
    if (onHorse(s) && away < 24) foot(s);
    go(s, away > 30 ? round(s, to) : to);
  };

  // ── Hands ───────────────────────────────────────────────────────────────────
  const tank = team.length === 5 ? team[0]! : null, healer = team.length === 5 ? team[1]! : null;
  const strike = (s: SimPlayer, e: EnemyEntity, all: readonly EnemyEntity[]): void => {
    const { p } = s, range = p.classId === 'warrior' ? 2.4 : 22, friends = team.length > 1;
    if (onHorse(s)) { foot(s); return; }
    s.face(e.id);
    const drank = mind.get(s)!; if (p.hp < p.stats.maxHp * 0.4 && (p.inv.goods.potion ?? 0) > 0 && all.length && a.now - drank.drankAt > 45_500) { drank.drankAt = a.now; s.do({ t: 'useGood', id: 'potion' }); }
    if (dodge(a, s, skill)) return;
    const c = e.casting, stop = INTERRUPT[p.classId];
    if (c?.def.interruptible && a.now - c.start >= answers(skill, c.start) && !skill.misses?.(`hush${c.start}`) && mine(s, stop) && ready(a, s, stop) && gap(s, e) < (p.classId === 'warrior' ? 3.5 : 24)) { if (p.casting) s.do({ t: 'stopCast' }); s.cast(stop, e.id); return; }
    if (friends && mine(s, 'arcane_mend') && open(a, s) && ready(a, s, 'arcane_mend')) {
      const hurt = up().filter((o) => o.p.hp < o.p.stats.maxHp * (o === tank ? 0.78 : 0.6) && len(o.p.move, p.move) < 32).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0];
      if (hurt) { s.halt(); s.cast('arcane_mend', hurt.p.id); return; }
      if (s === healer && p.self.res < p.self.mres * 0.3) { s.halt(); return; }
    }
    if (s === tank) {
      const loose = all.find((o) => o.target !== null && o.target !== p.id && gap(s, o) < 18);
      if (ready(a, s, 'defensive_stance') && !p.queued && !p.activeAuras.some((x) => x.def.id === 'defensive_stance') && a.now % 500 === 0) { s.cast('defensive_stance'); return; }
      if (loose && ready(a, s, 'taunt') && a.now % 250 === 0) s.cast('taunt', loose.id);
    }
    // Round the palisade, and not against it.
    const far = gap(s, e) > range, sees = canSee(zone, p, e), straight = walkable(p.move, e.move);
    if ((far && !(gap(s, e) < 9 && straight)) || (!sees && gap(s, e) > 2)) { if (!p.casting) { go(s, e.move); s.face(e.id); } if (far || !sees) return; }
    const alone = friends ? false : lone(a, s, e, all, skill, walkable); if (alone === true) return;
    if (alone === 'steps') s.face(e.id); else if (gap(s, e) > range && !p.casting) { s.walkTo(e.move.x, e.move.z); s.face(e.id); } else s.halt();
    playGreedy(a, s, e, all.filter((o) => len(o.move, e.move) < 5).length, friends ? EVERYDAY : { ...EVERYDAY, spendMs: all.length > 1 ? 120_000 : EVERYDAY.spendMs, leaves: wouldWake(a, s, e, all), enough: true });
  };
  const press = (s: SimPlayer, e: NpcEntity, why: string): void => {
    const q = mind.get(s)!, { p } = s; if (onHorse(s)) { foot(s); return; }
    if (!inReach(p, e)) { const d = Math.max(0.1, len(p.move, e.move)), k = (e.radius + 1) / d; go(s, { x: e.move.x + (p.move.x - e.move.x) * k, z: e.move.z + (p.move.z - e.move.z) * k }); return; }
    s.halt(); if (!p.casting && Math.hypot(p.move.vx, p.move.vz) < 0.1 && a.now - q.using > 700) { q.using = a.now; interact(zone, p, e.id, a.now); r.hands++; if (TRACE && why !== 'last') say(`${p.classId} F at ${e.name}`); }
  };

  // ── What he sees ────────────────────────────────────────────────────────────
  const look = (s: SimPlayer): void => {
    const { eyes } = mind.get(s)!, { p } = s, m = eyes.state.me as { x: number; z: number; mode: unknown; level: number }; m.x = p.move.x; m.z = p.move.z; m.level = p.level; m.mode = p.move.mode === FLYING ? FLYING : undefined;
    const l = new Map<number, unknown>(); for (const e of zone.enemies.values()) if (len(e.move, p.move) < SEES_M) l.set(e.id, { id: e.id, kind: 'enemy', def: e.def.id, hostile: !e.friend, state: e.state, level: e.level, x: e.move.x, z: e.move.z, meta: {} });
    eyes.state.entities = l; eyes.state.party = team.length > 1 ? { members: team.map((o) => ({ id: o.p.id })) } : null; eyes.t.update();
  };
  const aimOf = (s: SimPlayer): P => { const k = taskOf(s); return k ? mind.get(s)!.eyes.t.aim(k) : s.p.move; };
  const entry = (s: SimPlayer) => findTale(s.p, t.id), taskOf = (s: SimPlayer): Task | null => mind.get(s)!.eyes.t.tasks.find((x) => x.id === t.id) ?? null;
  const angry = (): EnemyEntity[] => { const run = [...jobsIn(zone)?.runs.values() ?? []].find((q) => q.job.id === job && q.goneAt === null); return [...zone.enemies.values()].filter((e) => live(e) && !e.friend && e.state !== 'evade' && (team.some((s) => s.p.state !== 'dead' && e.threat.entries.has(s.p.id) && len(e.move, s.p.move) < 60) || (run !== undefined && run.foes.has(e.id) && team.some((s) => s.p.state !== 'dead' && len(e.move, s.p.move) < 45)))); };
  const jobs = t.goals.flatMap((g) => (g.t === 'war' && g.job ? [g.job] : [])); let job = jobs[0]!;
  /** What can be worked on for him, nearest to where the arrow points. */
  const thingAt = (s: SimPlayer, to: P): NpcEntity | null => { let best: NpcEntity | null = null, bd = 9; for (const e of zone.npcs.values()) { if (e.person || len(e.move, s.p.move) > THINGS_M) continue; const d = len(e.move, to); if (d < bd && interactMeta(zone, s.p, e).use === 'work') { bd = d; best = e; } } return best; };
  /** Whoever would come if one stood there. */
  const guards = (p: PlayerEntity, spot: P, more = 1.5): EnemyEntity[] => [...zone.enemies.values()].filter((e) => live(e) && !e.friend && !e.mild && e.state !== 'evade' && len(e.move, spot) < Math.max(e.notice ?? e.def.aggroRadius, aggroReach(e.def, e.level, p.level)) + more && len(e.move, p.move) < 50);

  /** The way to whoever gives or pays, as the page's arrow would lead there: round their places and by the road. */
  let own: Guide | null = null, avoid: Avoid | null = null;
  const toward = (s: SimPlayer, to: P): Lead => { if (!own) { const g = aldermarkGround(WILDER); avoid = createAvoid(g); own = createGuide(g); } if (avoid!.tell(mind.get(s)!.eyes.state.front as never)) own.forget(); const l = own.lead(`${s.p.id}`, s.p.move, s.p.level, to, a.now); own.work(6, a.now); return l; };

  // ── The whole of it ─────────────────────────────────────────────────────────
  let took = -1, prey: EnemyEntity | null = null, preyAt = 0, said = 0, last = { ...team[0]!.p.move }, purse: Record<string, number> = {}, lastDone = 0, wereOn: readonly EnemyEntity[] = []; const shunned = new Map<number, number>(), goodsOf = (p: PlayerEntity): Record<string, number> => ({ ...p.inv.goods }) as Record<string, number>;
  const together = (): boolean => up().length === team.length && team.every((s) => team.every((o) => len(s.p.move, o.p.move) < WITH_M));
  a.run(1500, () => { simNow = a.now; }); began = a.now;
  a.run(MOST * 60_000, () => {
    simNow = a.now;
    if (a.log.length > 4000) a.log.splice(0, a.log.length - 1500);
    for (const s of team) {
      const q = mind.get(s)!;
      for (const m of s.messages.splice(0)) {
        if (m.t === 'tales') { q.eyes.state.tales = { log: m.log, done: new Set(m.done), ...(m.resting ? { resting: m.resting } : {}) }; q.eyes.hear('local:tales'); }
        if (m.t === 'notice' && s === team[0]) { if (/struck down|have lost|gone out|driven you away|has fallen\. Raise/i.test(m.text)) { r.lost++; r.words.push(`${((a.now - began) / 60_000).toFixed(1)} ${m.text.split('.')[0]}`); } say(`"${m.text}"`); }
        if (m.t === 'scene' && s === team[0] && m.text) say(`[${m.text}]`);
      }
      if (a.now % 200 === 0) look(s);
      if (a.now >= q.hears) { q.hears = a.now + 2000; const v = frontNow(); q.eyes.state.front = { nodes: new Map(Object.entries(v.nodes)), pickets: new Map(FRONT_PLAN.pickets.map((o) => [o.id, { by: v.pickets[o.id] ?? 'them' }])) }; q.eyes.hear('local:front', { nodes: true }); }
    }
    const all = up(), done = team.every((s) => s.p.tales.done.includes(t.id));
    if (done) { r.done = true; r.paid = Object.entries(t.rewards.goods ?? {}).every(([id, n]) => (goodsOf(team[0]!.p)[id] ?? 0) >= (purse[id] ?? 0) + Number(n)); return true; }
    if (took >= 0) { r.metres += len(last, team[0]!.p.move) < 5 ? len(last, team[0]!.p.move) : 0; } last = { ...team[0]!.p.move };
    const on = angry(); if (all.length) wereOn = on;
    if (TRACE && a.now - said >= EVERY) { said = a.now; const s = team[0]!, k = taskOf(s), to = k && mind.get(s)!.eyes.t.aim(k); console.log(`     ${((a.now - began) / 60_000).toFixed(2)} ${team.map((o) => `${o.p.classId[0]}${Math.round((100 * o.p.hp) / o.p.stats.maxHp)}${o.p.self.combat ? 'c' : ''}${onHorse(o) ? 'h' : ''}@${where(o.p.move)}`).join(' ')} parts ${entry(s)?.parts.join('/') ?? '-'} arrow ${to ? `${where(to)} r${to.r}, ${Math.round(len(to, s.p.move))} m` : '-'} on ${on.map((e) => `${e.def.id.slice(6)} ${Math.round((100 * e.hp) / e.stats.maxHp)}% ${Math.round(len(e.move, s.p.move))}m`).join(', ')}${prey ? ` prey ${prey.def.id.slice(6)} ${Math.round(len(prey.move, s.p.move))}m` : ''}`); }
    for (const s of team) if (s.p.state === 'dead') {
      const q = mind.get(s)!;
      if (q.deadAt === 0) { q.deadAt = a.now; r.deaths++; const by = wereOn.filter((e) => len(e.move, s.p.move) < 30).map((e) => `${e.def.id.replace('front:', '')} ${e.level}`); const j = [...jobsIn(zone)?.runs.values() ?? []].find((q) => jobs.includes(q.job.id) && q.goneAt === null), line = `${s.p.classId} ${took < 0 ? 'on the way to the giver' : j && len(j.at, s.p.move) < 45 ? `in lot ${j.lots}` : `with ${entry(s)?.parts.join('/') ?? '-'}, ${Math.round(len(aimOf(s), s.p.move))} m off`} at ${where(s.p.move)}: ${by.join(', ')}`; r.fell.push(line); if (!j && (took < 0 || len(aimOf(s), s.p.move) > 45)) bad.push({ x: s.p.move.x, z: s.p.move.z, r: 38 }); say(`FALLS ${line}`); if (!up().length) r.wipes++; }
      else if (a.now - q.deadAt > 5000 && (on.length === 0 || !all.length || a.now - q.deadAt > 15_000)) { s.do({ t: 'respawn' }); s.halt(); q.deadAt = 0; q.way = []; prey = null; q.tired = false; }
    }
    if (!all.length) return false;
    for (const s of all) s.halt();
    // Whoever still has something to do goes first: one who fell while the others finished it.
    const isDone = (s: SimPlayer): boolean => { const e = entry(s); return !e || isReady(e); }, lead = (took >= 0 && all.find((s) => !isDone(s))) || all[0]!, run = [...jobsIn(zone)?.runs.values() ?? []].find((q) => jobs.includes(q.job.id) && q.goneAt === null);

    // Somebody is after them.
    if (on.length) {
      r.fights += 50; prey = null; for (const s of all) mind.get(s)!.long.at = a.now;
      const main = tank && all.includes(tank) ? tank : lead, target = [...on].sort((x, y) => len(x.move, main.p.move) + (x.hp / x.stats.maxHp) * 6 - (len(y.move, main.p.move) + (y.hp / y.stats.maxHp) * 6))[0]!;
      for (const s of all) {
        const mineNow = on.filter((e) => len(e.move, s.p.move) < 50); if (!mineNow.length) { stay(s); continue; }
        // One of the great ones is no business of one or two: away from there, and round him from then on.
        const great = team.length < 5 ? mineNow.find((e) => e.def.rank === 'boss') : undefined; if (great) { if (!bad.some((b) => len(b, great.move) < 40)) bad.push({ x: great.move.x, z: great.move.z, r: 80 }); const d = Math.max(1, gap(s, great)); if (!s.p.casting) go(s, { x: s.p.move.x + ((s.p.move.x - great.move.x) / d) * 30, z: s.p.move.z + ((s.p.move.z - great.move.z) / d) * 30 }); continue; }
        // On the horse one rides on, as long as nobody has one by the reins.
        if (onHorse(s) && !run && s.p.hp > s.p.stats.maxHp * 0.7 && mineNow.length < 4 && !mineNow.some((e) => gap(s, e) < 3.5)) { const k = took < 0 ? null : taskOf(s), far = took < 0 ? len(giver(), s.p.move) : k ? len(mind.get(s)!.eyes.t.aim(k), s.p.move) : 0; if (far > 45) { if (took < 0) meet(s, t.giver, 'accept'); else move(s); continue; } }
        const near = team.length === 1 ? [...wakeful(mineNow)].sort((x, y) => firstFor(x, s) - firstFor(y, s))[0]! : s === tank ? on.find((e) => e.target !== null && e.target !== s.p.id && len(e.move, s.p.move) < 12) ?? target : target;
        strike(s, near, mineNow);
      }
      return false;
    }
    // Breath, and something to eat.
    const allReady = took >= 0 && team.every(isDone);
    let waits = false;
    for (const s of all) {
      const q = mind.get(s)!, { p } = s, hp = p.hp / p.stats.maxHp, mana = p.classId === 'mage' ? p.self.res / p.self.mres : 1;
      if (hp < 0.7 || mana < 0.45) q.tired = true; if (hp > 0.93 && mana > 0.8) q.tired = false;
      if (q.tired && !p.self.combat && hp < 0.6 && !onHorse(s) && (p.inv.goods.stew ?? 0) > 0 && a.now - q.ateAt > 12_000 && !p.casting) { q.ateAt = a.now; s.do({ t: 'useGood', id: 'stew' }); }
      if (q.tired) waits = true;
    }
    if (waits && !run) { r.rests += 50; for (const s of all) mind.get(s)!.long.at = a.now; return false; }
    if (run && took >= 0) { r.waits += 50; for (const s of all) { mind.get(s)!.long.at = a.now; if (len(s.p.move, run.at) > (run.job.kind === 'walk' ? 5 : 6)) { if (onHorse(s) && len(s.p.move, run.at) < 25) foot(s); if (len(s.p.move, run.at) > 60) move(s); else go(s, run.at); } } return false; }
    // Whoever is nearest to it waits for the others, who come after the arrow of their own page.
    if (team.length > 1 && !together() && took >= 0 && !allReady) { const at0 = aimOf(lead), first = [...all].sort((x, y) => len(x.p.move, at0) - len(y.p.move, at0))[0]!; for (const s of all) { if (s === first || len(s.p.move, first.p.move) < 22) mind.get(s)!.long.at = a.now; else move(s); } r.waits += 50; return false; }
    // One of them is hidden behind something and nobody gets to him: some other one.
    if (prey && (!live(prey) || prey.state === 'evade' || a.now - preyAt > 40_000)) { if (live(prey)) { shunned.set(prey.id, a.now); r.stuck.push(`no way to ${prey.def.id} at ${where(prey.move)}`); } prey = null; }
    if (prey) { r.fights += 50; for (const s of all) strike(s, prey, []); return false; }

    if (took < 0 && all.every((s) => entry(s))) { took = a.now; r.toGiver = (a.now - began) / 60_000; purse = goodsOf(team[0]!.p); say('has the quest'); for (const s of team) mind.get(s)!.eyes.t.follow(t.id); }
    if (took >= 0) for (const s of team) { const e = mind.get(s)!.eyes.t; if (e.followed?.id !== t.id && taskOf(s)) e.follow(t.id); }
    if (took < 0) { for (const s of all) { if (entry(s)) { mind.get(s)!.long.at = a.now; continue; } meet(s, t.giver, 'accept'); } return false; }
    if (allReady) { if (!lastDone) { lastDone = a.now; say('all of it done, back to who pays'); } if (entry(team[0]!)) purse = goodsOf(team[0]!.p); r.ways += 50; for (const s of all) if (entry(s)) { const who = enderOf(t, s.p.classId), k = taskOf(s); if (k && len(s.p.move, spotOf(who, frontNow()) ?? PEOPLE[who]) > 14) move(s); else meet(s, who, 'turnin'); } return false; }

    const i = t.goals.findIndex((g, n) => !isLastWord(g) && goalOpen(t, entry(lead)?.parts ?? [], n)), g = t.goals[i]; if (!g) { r.waits += 50; return false; }
    const task = taskOf(lead); if (!task) { r.waits += 50; return false; }
    const { t: arrow } = mind.get(lead)!.eyes, to = arrow.aim(task), off = len(to, lead.p.move), q = mind.get(lead)!, about = arrow.at(task) ?? i, now = t.goals[about]!; if (now.t === 'war' && now.job) job = now.job;
    // Whom one has been sent for: as soon as he is seen.
    if (now.t === 'kill') { const e = [...zone.enemies.values()].filter((o) => live(o) && now.enemies.includes(o.def.id) && len(o.move, lead.p.move) < 45 && !shunned.has(o.id)).sort((x, y) => len(x.move, lead.p.move) - len(y.move, lead.p.move))[0]; if (e) { const close = guards(lead.p, e.move, -3).filter((o) => o !== e).sort((x, y) => len(x.move, lead.p.move) - len(y.move, lead.p.move))[0]; set(close && len(close.move, lead.p.move) < len(e.move, lead.p.move) ? close : e); return false; } }
    const thing = off < 40 ? thingAt(lead, to) : null;
    if (thing) {
      q.nothing = 0;
      const first = guards(lead.p, thing.move).filter((e) => !shunned.has(e.id)).sort((x, y) => len(x.move, lead.p.move) - len(y.move, lead.p.move))[0]; if (first && !lead.p.casting) { set(first); return false; }
      press(lead, thing, 'work'); for (const s of all) if (s !== lead && len(s.p.move, lead.p.move) > 5) go(s, lead.p.move); q.long.at = a.now; r.waits += 50; return false;
    }
    if (off <= Math.max(3, Math.min(to.r, 12))) { q.nothing += 50; if (q.nothing === 8000) { const line = `nothing at ${where(to)} (r ${Math.round(to.r)}) for "${t.goals[about]!.label}" with ${entry(lead)?.parts.join('/')}`; r.arrow.push(line); say(`ARROW: ${line}`); } r.waits += 50; if (off > 2.5) go(lead, to); q.long.at = a.now; return false; }
    r.ways += 50; move(lead); for (const s of all) if (s !== lead) follow(s, lead);
    return false;

    /** After the arrow of his own page. */
    function move(s: SimPlayer): void { const e = mind.get(s)!.eyes.t, k = taskOf(s); if (!k) { if (s !== lead) ride(s, lead.p.move, len(lead.p.move, s.p.move)); return; } const l = e.lead(k), aim = e.aim(k), away = len(aim, s.p.move); if (len(l, s.p.move) < 1 && away > 4) ride(s, aim, away); else ride(s, l, Math.max(away, l.away)); }
    function follow(s: SimPlayer, l: SimPlayer): void { const n = team.indexOf(s), spot = { x: l.p.move.x + Math.sin(n * 2.4) * 2.6, z: l.p.move.z + Math.cos(n * 2.4) * 2.6 }, d = len(s.p.move, l.p.move); if (d > 60) { move(s); return; } if (onHorse(l) && !onHorse(s)) { ride(s, spot, 100); return; } if (!onHorse(l) && onHorse(s) && d < 25) foot(s); if (d > 4.5) go(s, spot); }
    function stay(s: SimPlayer): void { if (run && len(s.p.move, run.at) > 6) go(s, run.at); else if (s !== lead) follow(s, lead); }
    function set(e: EnemyEntity): void { prey = e; preyAt = a.now; say(`goes for ${e.def.id.slice(6)} (${e.name}) ${Math.round(len(e.move, lead.p.move))} m off`); for (const s of all) foot(s); }
    function meet(s: SimPlayer, who: string, what: 'accept' | 'turnin'): void {
      const e = [...zone.npcs.values()].find((o) => o.person?.id === who && len(o.move, s.p.move) < SEES_M), at0 = e?.move ?? spotOf(who, frontNow()) ?? PEOPLE[who as keyof typeof PEOPLE]!, d = len(at0, s.p.move), m = mind.get(s)!;
      if (!e && d < 8) { m.nothing += 50; if (m.nothing === 8000) { r.arrow.push(`${who} is not at ${where(at0)}`); say(`${who} IS NOT THERE`); } return; }
      if (e && inReach(s.p, e)) { if (onHorse(s)) { foot(s); return; } if (a.now - m.using > 1200) { m.using = a.now; taleAction(zone, s.p, what, t!.id); } return; }
      if (d < 40) { ride(s, at0, d); return; } const l = toward(s, at0); ride(s, len(l, s.p.move) < 1 ? at0 : l, Math.max(d, l.away));
    }
  });
  r.minutes = (a.now - began) / 60_000 - Math.max(0, r.toGiver); if (!r.done) { const s = team[0]!, k = taskOf(s); r.end = took < 0 ? 'never had the quest' : `${entry(s)?.parts.join('/') ?? 'gone from the log'} at ${where(s.p.move)}${k ? `, arrow to ${where(mind.get(s)!.eyes.t.aim(k))}` : ''}, ${standOf(frontNow().nodes[at.id])}`; }
  return r;
}
/** Whoever holds, and whoever mends, of five. */
function team5(who: string, i: number, c: ClassId): 'bulwark' | 'hearthkeeper' | undefined { return who !== 'five' ? undefined : i === 0 && c === 'warrior' ? 'bulwark' : i === 1 && c === 'mage' ? 'hearthkeeper' : undefined; }

const QUESTS = FRONT_TALES.filter((t) => t.goals.some((g) => g.t === 'war' && g.act === 'job')).map((t) => t.id.split(':').pop()!);
const sizesOf = (quest: string): string[] => { const n = TALES[`tale:shore:${quest}`]!.group; return n === 5 ? ['five'] : n === TRIO ? ['three'] : n === undefined || n === 1 ? ['warrior', 'mage', 'ranger'] : ['warrior', 'mage', 'ranger', 'three']; };

const mean = (v: readonly number[]): number => (v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0);
function table(all: readonly Played[]): void {
  const by = new Map<string, Played[]>(); for (const r of all) { const k = `${r.quest}|${r.who}`; (by.get(k) ?? by.set(k, []).get(k)!).push(r); }
  console.log(`${'quest'.padEnd(14)}${'who'.padEnd(9)}${'wear'.padEnd(6)}${'done'.padEnd(8)}${'no death'.padEnd(10)}${'deaths'.padEnd(8)}${'lost'.padEnd(6)}${'min'.padEnd(13)}${'walk'.padEnd(7)}${'fight'.padEnd(7)}${'rest'.padEnd(7)}${'metres'.padEnd(8)}what went wrong`);
  for (const q of [...QUESTS]) for (const w of ['warrior', 'mage', 'ranger', 'three', 'five']) {
    const l = by.get(`${q}|${w}`); if (!l) continue; const ok = l.filter((r) => r.done), m = ok.map((r) => r.minutes).sort((x, y) => x - y), part = (k: 'ways' | 'fights' | 'rests'): string => (mean(l.map((r) => r[k])) / 60_000).toFixed(1).padEnd(7);
    const bad = [...l.filter((r) => !r.done).map((r) => `seed ${r.seed} not done: ${r.end}`), ...l.filter((r) => r.done && !r.paid).map((r) => `seed ${r.seed} not paid`), ...new Set(l.flatMap((r) => r.arrow)), ...new Set(l.flatMap((r) => r.stuck.map((x) => `stuck ${x}`)))];
    console.log(`${q.padEnd(14)}${w.padEnd(9)}${String(l[0]!.power ?? '').padEnd(6)}${`${ok.length}/${l.length}`.padEnd(8)}${`${l.filter((r) => r.done && r.deaths === 0 && r.lost === 0).length}/${l.length}`.padEnd(10)}${mean(l.map((r) => r.deaths)).toFixed(1).padEnd(8)}${mean(l.map((r) => r.lost)).toFixed(1).padEnd(6)}${(m.length ? `${m[0]!.toFixed(1)}-${m.at(-1)!.toFixed(1)}` : '-').padEnd(13)}${part('ways')}${part('fights')}${part('rests')}${String(Math.round(mean(l.map((r) => r.metres)))).padEnd(8)}${bad.slice(0, 4).join('; ')}${bad.length > 4 ? `; and ${bad.length - 4} more` : ''}`);
  }
}

/** Row by row, as many at once as the machine has hands: each in a process of its own, as the land and the war are there once in each. */
async function everything(quests: readonly string[], who: string, runs: number, from: number): Promise<void> {
  const [part = 1, parts = 1] = (process.env.PART ?? '').split('/').filter(Boolean).map(Number), rows = quests.flatMap((q) => (who === 'as' ? sizesOf(q) : who.split(',')).map((w) => [q, w] as const)).filter((_, i) => i % parts === part - 1), all: Played[] = [], me = fileURLToPath(import.meta.url);
  const one = ([q, w]: readonly [string, string]): Promise<void> => new Promise((done) => {
    const c = spawn(process.execPath, ['--import', 'tsx', me, q, w, String(runs), String(from)], { env: { ...process.env, ROW: '1' }, stdio: ['ignore', 'pipe', 'inherit'] }); let text = '';
    c.stdout.on('data', (d: Buffer) => { text += String(d); }); c.on('close', (code) => { const l = text.split('\n').filter((o) => o.startsWith('RUN ')); for (const o of l) { console.log(o); all.push(JSON.parse(o.slice(4)) as Played); } if (code || l.length < runs) console.log(`BROKEN ${q} ${w}: ${l.length} of ${runs} runs, code ${code}`); done(); });
  });
  const wait = [...rows]; await Promise.all(Array.from({ length: Math.max(1, Math.min(Number(process.env.HANDS ?? cpus().length), rows.length)) }, async () => { for (let r = wait.shift(); r; r = wait.shift()) await one(r); }));
  table(all);
}

const [what = 'all', who = 'as', runs = '6', from = '1'] = process.argv.slice(2);
if (what === 'table') table(process.argv.slice(3).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('RUN ')).map((l) => JSON.parse(l.slice(4)) as Played)));
else {
  const quests = what === 'all' ? QUESTS : what.split(','); for (const q of quests) if (!QUESTS.includes(q)) throw new Error(`no quest "${q}"; there are ${QUESTS.join(', ')}`);
  if (!process.env.ROW && !TRACE && (quests.length > 1 || who === 'as' || who.includes(','))) await everything(quests, who, Number(runs), Number(from));
  else {
    installRealLand(); QUEST_PACE.on = false; const all: Played[] = [];
    for (const q of quests) for (const w of who === 'as' ? sizesOf(q) : who.split(',')) for (let seed = Number(from); seed < Number(from) + Number(runs); seed++) { const t0 = Date.now(), r = play(q, w, seed); all.push(r); console.log(`RUN ${JSON.stringify(r)}`); if (TRACE) console.log(`   ${r.done ? 'DONE' : 'NOT DONE'} in ${r.minutes.toFixed(1)} min, ${r.deaths} deaths, ${((Date.now() - t0) / 1000).toFixed(0)} s of ours`); }
    if (!process.env.ROW) table(all);
  }
}
process.exit(0);
