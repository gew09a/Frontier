import { pathToFileURL } from 'node:url';
import {
  ABILITIES, DUNGEONS, LESSONS, SANDBOX, buildNav, cellAt, fullSet, groundOf, hazardPose, hazardTouches, inConvex, insideShape, liftMiddle, liftUnder, lineOfSightBlocked, mulberry32, navField, startingKnown, treeOf, wayLength, wayPoint,
  type ClassId, type DungeonId, type NavField, type NavGrid, type TreeId,
} from '@frontier/shared';
import { setLevel, recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import { getMoveSpeed, type EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { removeEntity } from '../../packages/server/src/sim/zone.ts';
import type { DungeonLife } from '../../packages/server/src/world/instances/life.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { refreshBuild, takeTree } from '../../packages/server/src/world/talents.ts';
import { isClear } from '../../packages/server/src/sim/ai/steering.ts';
import { createArena, type Arena, type SimPlayer } from './arena.ts';
import { escape } from './evade.ts';
import { holds, quietFrom, safest, ways, type Danger, type Spot } from './nimble.ts';
import { INTERRUPT, PLAY, answers, ready, type Skill } from './rotations.ts';
import { BEFORE, ROUTES } from './routes.ts';

/**
 * A dungeon played from the door to the last boss by scripted people: they walk the way, pull pack after
 * pack, step out of what is drawn on the ground, get out of the water, jump over the toll, rest and go on.
 * Run: npx tsx tests/bots/dungeon.ts solo|three|five|bosses [runs] [level] [steady|ordinary|clumsy|blind] [crew,crew]; [--ordinary] [--optional] for whole runs
 */
export interface Crew { classes: readonly ClassId[]; level: number; rarity?: 'common' | 'uncommon' | 'rare'; /** What they made of themselves, where it is not what treeFor says. */ trees?: readonly TreeId[] }
export interface Player extends Skill { /** Share of the big things that catch them all the same: nobody is perfect. */ slips: number }
/** Whom a dungeon is made for (docs/danger.md): has played such things before and does what each fight asks for, answers after 0.3 to 0.5 seconds, and gets every fifth one wrong. */
export const PERSON: Player = { dodge: true, interrupt: true, reactionMs: 300, waverMs: 200, slips: 0.2 };
/** The same without a mistake. Whoever plays like this has to get through with room to spare, or a fight is not fair. */
export const FLAWLESS: Player = { dodge: true, interrupt: true, reactionMs: 300, waverMs: 200, slips: 0 };
export const STEADY: Player = { dodge: true, interrupt: true, reactionMs: 350, slips: 0.12 };
/** Somebody who has got here by playing: knows their keys, looks at the fight and not at the floor, is caught by every fourth thing. */
export const ORDINARY: Player = { dodge: true, interrupt: true, reactionMs: 600, slips: 0.25 };
export const CLUMSY: Player = { dodge: true, interrupt: false, reactionMs: 600, slips: 0.45 };
export const BLIND: Player = { dodge: false, interrupt: false, reactionMs: 600, slips: 1 };

/** So long before it moves something that rolls or turns is to be seen (script.ts of the abbey). */
const SHOWN_MS: Readonly<Record<string, number>> = { pages: 2200, procession: 2200, keg: 1300, toll: 1700, spout: 2000, pour: 2000, under_the_door: 2000, loose_tub: 1900, shaft_keg: 1800, roof_down: 4600, no_air: 3000, the_gale: 3000 };
/** What each of them made of themselves. Two go as each of them would go alone. From three on whoever goes first takes the blows, and the mage after him mends. */
const SOLO_TREE: Readonly<Record<ClassId, TreeId>> = { warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' };
const treeFor = (c: ClassId, place: number, crew: number): TreeId => (crew <= 2 ? SOLO_TREE[c] : place === 0 && c === 'warrior' ? 'bulwark' : c === 'mage' && place === 1 ? 'hearthkeeper' : SOLO_TREE[c]);

/** Gear of that level in every place, all lessons, all points. */
export function dress(a: Arena, s: SimPlayer, level: number, rarity: 'common' | 'uncommon' | 'rare', seed: number, tree: TreeId = SOLO_TREE[s.p.classId]): void {
  const { p } = s;
  p.inv = { ...p.inv, gear: fullSet(p.classId, level, rarity, mulberry32(seed), (place) => `${place}${seed}`, { role: treeOf(tree).role === 'tank' ? 'tank' : 'damage' }), goods: { potion: 8 } };
  const known: Record<string, number> = { ...startingKnown(p.classId) };
  for (const l of LESSONS[p.classId]) if (l.level <= level) known[l.abil] = Math.max(known[l.abil] ?? 0, l.rank);
  p.skills = known;
  setLevel(a.zone, p, level);
  takeTree(a.zone, p, tree);
  refreshBuild(p);
  recalcStats(p);
  p.hp = p.stats.maxHp;
}

export interface Leg { goal: string; seconds: number; /** Lowest share of health anybody alive was at. */ low: number; deaths: number; tries: number }
export interface Run { legs: Leg[]; minutes: number; deaths: number; finished: boolean; arena: Arena; life: DungeonLife }

export function runDungeonBots(id: DungeonId, crew: Crew, skill: Player, o: { seed?: number; optional?: boolean; from?: string; only?: readonly string[]; /** Nobody there but the bosses, and the packs in `only`. */ quiet?: boolean; /** Stop at the first death of everybody. */ once?: boolean; maxMinutes?: number; onTick?: (a: Arena) => void } = {}): Run {
  const seed = o.seed ?? 1, a = createArena({ ...SANDBOX, spawns: [] }, seed), rng = mulberry32(seed * 77 + 5), def = DUNGEONS[id], ground = groundOf(id);
  const team = crew.classes.map((c, i) => { const s = a.join(c); dress(a, s, crew.level, crew.rarity ?? 'uncommon', seed * 10 + i, crew.trees?.[i] ?? treeFor(c, i, crew.classes.length)); return s; });
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  a.enter(id);
  const life = a.zone.dungeon!, leader = team[0]!;
  a.run(200);
  if (o.from) { const at = life.inRoom(o.from, true)!; for (const s of team) place(a, s, at.x + (s.p.id % 3), at.z + (s.p.id % 2)); a.run(300); }
  if (o.quiet) for (const run of life.packs.values()) if (!o.only?.includes(`pack:${run.def.id}`)) { for (const e of run.alive) removeEntity(a.zone, e); run.alive.clear(); run.touched = true; }
  if (o.quiet && o.only && !o.only.some((g) => g.startsWith('boss:'))) for (const b of life.bosses.values()) if (b.entity !== null) removeEntity(a.zone, b.entity);

  let nav: NavGrid | null = null, stamp = -1;
  const fields = new Map<number, NavField>();
  const gridNow = (): NavGrid => { if (stamp !== life.open.size + life.version * 100) { stamp = life.open.size + life.version * 100; nav = buildNav(a.zone.collision, ground.inside, 0.55, true); fields.clear(); } return nav!; };
  const toward = (s: SimPlayer, x: number, z: number, near: number): boolean => {
    const { move } = s.p;
    if (Math.hypot(x - move.x, z - move.z) <= near) { s.halt(); return true; }
    const cell = cellAt(gridNow(), x, z);
    let f = fields.get(cell);
    if (!f) { if (fields.size > 40) fields.clear(); fields.set(cell, f = navField(nav!, x, z, 600)); }
    const w = wayPoint(f, move.x, move.z);
    if (w) s.walkTo(w.x, w.z); else s.walkTo(x, z);
    if (s.input.mx || s.input.mz) s.input.yaw = Math.atan2(s.input.mx, s.input.mz);
    return false;
  };

  /** One roll per person and danger: they see it, or they do not. */
  const luck = new Map<string, boolean>(), slips = (who: number, what: string): boolean => { const k = `${who}:${what}`; let v = luck.get(k); if (v === undefined) luck.set(k, v = rng() < skill.slips); return v; };
  /** Which way each of them was going last. */
  const headings = new Map<number, { x: number; z: number }>();
  /** Whoever shoots does not wait in a corner until somebody big stands before it: out into the room, while nothing is going on. */
  const cornered = new Map<number, number>();
  const outOfCorner = (s: SimPlayer): boolean => {
    const { p } = s, boss = [...life.bosses.values()].find((b) => b.state === 'fight');
    const big = boss && a.zone.enemies.get(boss.entity ?? -1);
    if (!boss || !big || p.classId === 'warrior' || p.casting || Math.hypot(big.move.x - p.move.x, big.move.z - p.move.z) > 9) return false;
    if (!cornered.has(p.id) && a.now % 500 === 0 && ways({ collision: a.zone.collision, inside: ground.inside }, p.move.x, p.move.z, 4) < 0.45) cornered.set(p.id, a.now + 1500);
    if ((cornered.get(p.id) ?? 0) < a.now || ways({ collision: a.zone.collision, inside: ground.inside }, p.move.x, p.move.z, 4) > 0.6) { cornered.delete(p.id); return false; }
    toward(s, boss.def.x, boss.def.z, 3);
    return true;
  };
  /** No straight run does it: the nearest spot round pews and pillars that is out of everything from the moment he gets there. */
  const round = new Map<number, Spot>();
  const goRound = (s: SimPlayer, v: Danger): boolean => {
    const { x, z } = s.p.move, kept = round.get(s.p.id), pace = 1080 / Math.max(1, v.speed), n = gridNow(), f = navField(n, x, z, 34);
    const eta = (q: Spot): number => wayLength(f, q.x, q.z) * pace;
    let to = kept && quietFrom(v, kept, eta(kept)) ? kept : null;
    if (!to) {
      const all: { q: Spot; ms: number }[] = [];
      for (let dx = -26; dx <= 26; dx += 1.3) for (let dz = -26; dz <= 26; dz += 1.3) { const q = { x: x + dx, z: z + dz }; if (!ground.inside(q.x, q.z)) continue; const ms = eta(q); if (ms < 5200) all.push({ q, ms }); }
      to = all.sort((p, q) => p.ms - q.ms).find((o) => quietFrom(v, o.q, o.ms))?.q ?? null;
    }
    if (!to) { round.delete(s.p.id); return false; }
    round.set(s.p.id, to); toward(s, to.x, to.z, 0.3);
    return true;
  };
  const dangers = new Map<number, Danger>();
  /** The spot each of them is running to. */
  const going = new Map<number, Spot>();
  const evade = (s: SimPlayer): boolean => {
    if (!skill.dodge) return false;
    const { p } = s, { x, z } = p.move;
    if (s.input.mx || s.input.mz || !headings.has(p.id)) headings.set(p.id, { x: s.input.mx, z: s.input.mz });
    // Told to stand still, one does, at the end of it.
    if (life.stills.some((w) => a.now > w.at - 900 && a.now <= w.at + 60 && !slips(p.id, `still${w.at}`))) { s.halt(); return true; }
    if (overTheGale(s)) return true;
    const act = [...life.bosses.values()].some((b) => b.state === 'fight'), stopped = new Set(a.events('teleStop').map((t) => t.id));
    const floods = act ? def.pools.flatMap((q) => { const w = life.pools[q.id]!.alarm; return w && w[1] > a.now && a.now >= w[0] + skill.reactionMs && !slips(p.id, `flood${w[1]}`) ? [{ pool: q, from: w[0], strikes: w[1] }] : []; }) : [];
    const e = escape({
      now: a.now, def, ground, height: a.zone.collision.height, hazards: life.hazards.filter((h) => h.def.jump && h.def.look !== 'gale'), reactionMs: skill.reactionMs, slips: (what) => slips(p.id, what),
      traps: def.traps.filter((t) => !(t.until && life.done.has(t.until))), since: a.now - life.startedAt, heading: headings.get(p.id)!, floods: [],
    }, x, z, p.move.grounded);
    if (e.jump) s.input.jump = true;
    if (e.to) { s.walkTo(e.to.x, e.to.z); return true; }
    const danger: Danger = {
      now: a.now, speed: getMoveSpeed(p), collision: a.zone.collision, inside: ground.inside,
      warnings: a.events('tele').filter((t) => t.end > a.now && a.now >= t.start + answers(skill, t.id) && !stopped.has(t.id) && !slips(p.id, `tele${t.id}`)),
      // Whoever has been hit by it once has seen it.
      hazards: life.hazards.filter((h) => a.now > h.start - (SHOWN_MS[h.def.id] ?? 1700) + answers(skill, h.id) && a.now < h.end && (h.hit.has(p.id) || !slips(p.id, `haz${h.id}`))),
      floods: floods.map((f) => { const level = Math.max(...Object.entries(f.pool.levels).filter(([k]) => k === 'surge' || k === 'flood').map(([, y]) => y)); return { strikes: f.strikes, dry: (px: number, pz: number) => a.zone.collision.height(px, pz) > level + 0.12 || liftUnder(def, px, pz) !== null || !f.pool.shapes.some((q) => inConvex(q, px, pz)) }; }),
    };
    dangers.set(p.id, danger);
    // Among turning arms one goes round with them, half-way between two.
    const arms = danger.hazards.filter((h) => h.def.shape.k === 'arm' && h.def.look !== 'spout' && a.now < h.end);
    if (arms.length && danger.warnings.length === 0) {
      const h = arms[0]!, turn = (h.yaw2 - h.yaw) / (h.end - h.start), yaw = h.yaw + turn * (Math.max(a.now, h.start) + 350 - h.start), step = Math.PI / arms.length, mine = Math.atan2(x - h.x, z - h.z), k = Math.round((mine - yaw - step) / (2 * step)), an = yaw + step + k * 2 * step, r = Math.max(4.5, Math.min(8.5, Math.hypot(x - h.x, z - h.z)));
      const at = [r, 6, 5, 7.5, 4, 9].map((q) => ({ x: h.x + Math.sin(an) * q, z: h.z + Math.cos(an) * q })).find((q) => ground.inside(q.x, q.z) && isClear(a.zone.collision, q.x, q.z, 0.5));
      if (at && Math.hypot(at.x - x, at.z - z) > 0.9) { toward(s, at.x, at.z, 0.4); return true; }
    }
    // Where the air is good one goes along with it, a little ahead.
    const air = danger.hazards.find((h) => h.def.shape.k === 'outside');
    if (air && !danger.warnings.some((w) => w.end < a.now + 1400 && insideShape(w.shape, w.x, w.z, w.yaw, x, z, 0.4))) {
      const at = hazardPose(air.def, air, a.now + 500, { x: 0, z: 0, yaw: 0, r: 0 }), r = (air.def.shape as { r: number }).r;
      if (Math.hypot(at.x - x, at.z - z) > r - 1.7) { toward(s, at.x, at.z, r - 2.2); return true; }
      return false;
    }
    const plan = safest(danger, x, z, going.get(p.id) ?? null);
    if (!plan) { going.delete(p.id); return outOfCorner(s); }
    if (!plan.sure && goRound(s, danger)) { going.delete(p.id); return true; }
    round.delete(p.id);
    const { to } = plan;
    if (!to) return false;
    going.set(p.id, to); s.walkTo(to.x, to.z);
    return true;
  };

  /** A wall of wind that no jump clears: into the nearest updraught, in time and no sooner, and out again when it has gone by. */
  const overTheGale = (s: SimPlayer): boolean => {
    const { p } = s, all = life.hazards.filter((h) => h.def.look === 'gale' && a.now > h.start - 3000 + answers(skill, h.id) && a.now < h.end && !slips(p.id, `haz${h.id}`));
    if (all.length === 0 || !def.vents) return false;
    const far = (v: { x: number; z: number }): number => Math.hypot(v.x - p.move.x, v.z - p.move.z), v = [...def.vents].sort((x, y) => far(x) - far(y))[0]!, pose = { x: 0, z: 0, yaw: 0, r: 0 };
    const there = all.some((h) => { let from = Infinity, to = -Infinity; for (let t = h.start; t <= h.end; t += 100) if (hazardTouches(h.def, hazardPose(h.def, h, t, pose), v.x, v.z, -0.4)) { from = Math.min(from, t); to = t; } return a.now < to + 150 && a.now + (far(v) / getMoveSpeed(p)) * 1000 + 1100 > from; });
    if (!there) return false;
    if (far(v) > 0.6) toward(s, v.x, v.z, 0.5); else s.halt();
    return true;
  };

  const isBoss = (e: EnemyEntity): boolean => e.post?.boss !== undefined || e.post?.twin === true, left = (e: EnemyEntity): number => e.hp / e.stats.maxHp;
  // The choir fights nobody, and has to be silenced all the same. Whoever is on his knees is left alone until the other one is.
  const foes = (): EnemyEntity[] => { const all = [...a.zone.enemies.values()].filter((e) => e.state === 'combat' && e.hp > 0 && !e.activeAuras.some((x) => x.def.id === 'on_his_knees') && [...e.threat.entries.keys()].some((k) => team.some((s) => s.p.id === k))); return all.some(isBoss) ? [...all, ...[...a.zone.enemies.values()].filter((e) => e.post?.of !== undefined && e.def.speed === 0 && e.state !== 'dead' && !all.includes(e))] : all; };
  const fight = (): boolean => {
    const all = foes();
    if (all.length === 0) return false;
    // Of two who must fall together always the one who has more left.
    const pair = (x: EnemyEntity, y: EnemyEntity): number => (isBoss(x) && isBoss(y) ? Math.round((left(y) - left(x)) * 12) : 0), smallFirst = [...all].sort((x, y) => Number(isBoss(x)) - Number(isBoss(y)) || pair(x, y) || x.hp - y.hp);
    team.forEach((s, i) => {
      const { p } = s;
      if (p.state === 'dead') return;
      if (p.hp < p.stats.maxHp * 0.42 && (p.inv.goods.potion ?? 0) > 0) s.do({ t: 'useGood', id: 'potion' });
      if (evade(s)) return;
      const near = [...smallFirst].sort((x, y) => Number(isBoss(x)) - Number(isBoss(y)) || pair(x, y) || Math.hypot(x.move.x - p.move.x, x.move.z - p.move.z) - Math.hypot(y.move.x - p.move.x, y.move.z - p.move.z));
      // Alone: whatever sings or casts first, then the nearest. In a crew: together.
      // A great spell of the host's goes before everything, for whoever has something against it.
      const speaks = team.length === 1 && skill.interrupt ? all.find((e) => isBoss(e) && e.casting?.def.interruptible && ready(a, s, INTERRUPT[p.classId]) && !slips(p.id, `hush${e.casting.start}`)) : undefined;
      const target = speaks ?? (team.length === 1 ? near[0]! : i === 0 && p.classId === 'warrior' ? all.find((e) => e.target !== p.id && !isBoss(e)) ?? all.find(isBoss) ?? near[0]! : smallFirst[0]!);
      const blocked = lineOfSightBlocked(a.zone.collision, p.move.x, p.move.z, target.move.x, target.move.z), far = Math.hypot(target.move.x - p.move.x, target.move.z - p.move.z);
      // A big spell nobody can stop: a pillar can.
      if (!speaks && target.casting?.def.interruptible && target.casting.target === p.id && target.casting.def.castMs >= 2800 && p.classId !== 'warrior' && skill.interrupt && !slips(p.id, `cast${target.casting.start}`) && hide(s, target)) return;
      if ((blocked || far > 24) && !p.casting) { toward(s, target.move.x, target.move.z, p.classId === 'warrior' ? 2.2 : 5); s.face(target.id); return; }
      // Whoever can mend others can mend themselves, given a moment.
      if (team.length === 1 && p.classId === 'mage' && p.hp < p.stats.maxHp * 0.55 && !p.casting && !p.queued && p.self.gcdEnd <= a.now + 300 && (p.skills?.arcane_mend ?? 0) > 0 && p.self.res >= ABILITIES.arcane_mend!.cost) { s.halt(); s.cast('arcane_mend', p.id); return; }
      const careful = { ...skill, led: true, misses: (what: string) => slips(p.id, what) };
      PLAY[p.classId](a, s, { target: () => target, ...(team.length > 1 ? { friends: () => team, tank: i === 0 && (team.length > 2 || crew.trees?.[0] === 'bulwark') } : {}) }, careful);
      // Straight at somebody behind a pew one gets nowhere: round it.
      const { mx, mz } = s.input;
      if (far > 3 && (mx * (target.move.x - p.move.x) + mz * (target.move.z - p.move.z)) / far > 0.99) toward(s, target.move.x, target.move.z, 0.8);
      const v = dangers.get(p.id), l = Math.hypot(s.input.mx, s.input.mz);
      if (v && v.now === a.now && l > 0 && holds(v, p.move.x, p.move.z, s.input.mx / l, s.input.mz / l)) s.halt();
      const air = l > 0 && v?.now === a.now ? v.hazards.find((h) => h.def.shape.k === 'outside') : undefined;
      if (air) { const at = hazardPose(air.def, air, a.now + 300, { x: 0, z: 0, yaw: 0, r: 0 }); if (Math.hypot(p.move.x + s.input.mx / l - at.x, p.move.z + s.input.mz / l - at.z) > (air.def.shape as { r: number }).r - 0.7) s.halt(); }
    });
    return true;
  };
  const hide = (s: SimPlayer, e: EnemyEntity): boolean => {
    const { x, z } = s.p.move;
    if (lineOfSightBlocked(a.zone.collision, x, z, e.move.x, e.move.z)) { s.halt(); return true; }
    for (let d = 1; d < 11; d += 1) for (let i = 0; i < 16; i++) { const an = (i / 16) * Math.PI * 2, px = x + Math.sin(an) * d, pz = z + Math.cos(an) * d; if (ground.inside(px, pz) && lineOfSightBlocked(a.zone.collision, px, pz, e.move.x, e.move.z)) { toward(s, px, pz, 0.4); return true; } }
    return false;
  };

  const legs: Leg[] = [];
  const t0 = a.now, limit = (o.maxMinutes ?? 90) * 60_000;
  let deaths = 0;
  /** What has happened when this is done. */
  const eventOf = (g: string): string => (g.startsWith('use') ? g : g.startsWith('ride') ? g.replace('ride', 'lift') : `${g}:down`);
  const goals = ROUTES[id].filter((g) => o.optional || o.only || !g.startsWith('?')).map((g) => g.replace('?', '')).filter((g) => (o.only ? o.only.includes(g) : !life.done.has(eventOf(g))));
  for (const goal of goals) {
    const [kind, name] = goal.split(':') as ['pack' | 'boss' | 'use' | 'ride', string], leg: Leg = { goal, seconds: 0, low: 1, deaths: 0, tries: 1 }, from = a.now;
    const done = (): boolean => life.done.has(eventOf(goal));
    const spot = (): { x: number; z: number; id: number | null } => {
      if (kind === 'ride') return { ...liftMiddle(def.lifts!.find((l) => l.id === name)!), id: null };
      if (kind === 'use') { const f = def.fixtures.find((x) => x.id === name)!; return { x: f.x, z: f.z, id: life.fixtures.get(name)?.id ?? null }; }
      const ids = kind === 'boss' ? [life.bosses.get(name)!.entity ?? -1] : [...life.packs.get(name)?.alive ?? []], e = ids.map((i) => a.zone.enemies.get(i)).find((x) => x && x.state !== 'dead'), d = kind === 'boss' ? def.bosses.find((b) => b.id === name)! : def.packs.find((b) => b.id === name)!;
      return e ? { x: e.move.x, z: e.move.z, id: e.id } : { x: d.x, z: d.z, id: null };
    };
    let resting = false, usedAt = -Infinity, wait = 0;
    a.run(limit, () => {
      o.onTick?.(a);
      if (a.now - t0 > limit) return true;
      for (const s of team) {
        if (s.p.state !== 'dead') { leg.low = Math.min(leg.low, s.p.hp / s.p.stats.maxHp); continue; }
      }
      const down = team.filter((s) => s.p.state === 'dead');
      if (down.length === team.length || (down.length > 0 && foes().length === 0)) {
        if (down.length === team.length) { leg.tries++; if (o.once) return true; }
        for (const s of down) { deaths++; leg.deaths++; s.do({ t: 'respawn' }); s.halt(); }
        wait = a.now + 1000;
        return;
      }
      if (fight()) { resting = false; return; }
      if (a.now < wait) return;
      for (const s of team) if (s.p.self.auto) s.do({ t: 'auto', on: false });
      if (done()) return true;
      const weakest = Math.min(...team.map((s) => (s.p.state === 'dead' ? 1 : Math.min(s.p.hp / s.p.stats.maxHp, s.p.classId === 'warrior' ? 1 : 0.35 + s.p.self.res / s.p.self.mres))));
      if (weakest < 0.7) resting = true; else if (weakest > 0.95) resting = false;
      if (resting) { for (const s of team) if (!evade(s)) s.halt(); return; }
      const to = spot(), ranged = leader.p.classId !== 'warrior', reach = kind === 'use' ? 2 : kind === 'ride' ? 1 : ranged ? 20 : 2.4;
      const seen = !lineOfSightBlocked(a.zone.collision, leader.p.move.x, leader.p.move.z, to.x, to.z);
      if (evade(leader)) return;
      const there = toward(leader, to.x, to.z, seen ? reach : 0.8);
      team.slice(1).forEach((s, i) => { if (!evade(s)) kind === 'ride' ? toward(s, to.x + Math.sin(i * 1.6) * 2, to.z + Math.cos(i * 1.6) * 2, 1) : toward(s, leader.p.move.x + Math.sin(i * 2.4) * 2, leader.p.move.z + Math.cos(i * 2.4) * 2, 3.4); });
      if (there && kind === 'use' && to.id !== null && a.now - usedAt > 1500 && !leader.p.casting) { usedAt = a.now; leader.do({ t: 'interact', id: to.id }); }
      if (there && kind !== 'use' && kind !== 'ride' && seen && to.id !== null) { leader.face(to.id); leader.attack(to.id); }
      return;
    });
    leg.seconds = (a.now - from) / 1000;
    legs.push(leg);
    if (a.now - t0 > limit) break;
  }
  return { legs, minutes: (a.now - t0) / 60_000, deaths, finished: goals.every((g) => life.done.has(eventOf(g))), arena: a, life };
}

function place(a: Arena, s: SimPlayer, x: number, z: number): void { const m = s.p.move; m.x = x; m.z = z; m.y = a.zone.collision.height(x, z); a.zone.grid.update(s.p); }
void insideShape;

/** Another dungeon than the abbey: `--hall=sunken_mill`, anywhere. It is taken out, the other words are counted. */
const hallAt = process.argv.findIndex((a) => a.startsWith('--hall='));
const HALL = (hallAt < 0 ? 'drowned_abbey' : process.argv.splice(hallAt, 1)[0]!.slice(7)) as DungeonId;

export const CREWS: Readonly<Record<string, Crew>> = {
  warrior: { classes: ['warrior'], level: 12 }, mage: { classes: ['mage'], level: 12 }, ranger: { classes: ['ranger'], level: 12 },
  three: { classes: ['warrior', 'mage', 'ranger'], level: 12 }, five: { classes: ['warrior', 'mage', 'mage', 'ranger', 'ranger'], level: 12 },
};

/** Boss by boss, many times over: how often it is won at the first try, how long it takes, what is left. */
export function bossTable(names: readonly string[], skill: Player, runs: number, level?: number): string {
  const before = BEFORE[HALL], out: string[] = [`${''.padEnd(12)}${names.map((n) => n.padEnd(22)).join('')}`];
  for (const boss of Object.keys(before)) {
    const cells = names.map((n) => {
      const crew = { ...CREWS[n]!, ...(level ? { level } : {}) }, won: number[] = [], low: number[] = [];
      for (let seed = 1; seed <= runs; seed++) { const r = runDungeonBots(HALL, crew, skill, { seed, only: [...(boss === 'abbot' ? ['use:wheel_bell'] : []), `boss:${boss}`], from: before[boss]!, quiet: true, once: true, maxMinutes: 12 }); if (r.finished && r.legs.at(-1)?.tries === 1) { won.push(r.legs.at(-1)!.seconds); low.push(r.legs.at(-1)!.low); } }
      const mean = (v: number[]) => v.reduce((x, y) => x + y, 0) / (v.length || 1);
      return `${Math.round((won.length / runs) * 100)}% ${mean(won).toFixed(0)}s low ${Math.round(mean(low) * 100)}%`.padEnd(22);
    });
    out.push(`${boss.padEnd(12)}${cells.join('')}`);
  }
  return out.join('\n');
}

function main(): void {
  const what = process.argv[2] ?? 'solo', solo = ['warrior', 'mage', 'ranger'], seeds = Number(process.argv[3] ?? 2), level = process.argv[4] ? Number(process.argv[4]) : undefined;
  if (what === 'bosses') { for (const [title, skill] of [['steady', STEADY], ['ordinary', ORDINARY], ['clumsy', CLUMSY], ['blind', BLIND]] as const) if (!process.argv[5] || process.argv[5] === title) console.log(`\n${title}${level ? `, level ${level}` : ''}\n${bossTable(process.argv[6]?.split(',') ?? [...solo, 'three', 'five'], skill, seeds, level)}`); return; }
  for (const n of what === 'solo' ? solo : what === 'all' ? Object.keys(CREWS) : what.split(',')) for (let seed = 1; seed <= seeds; seed++) {
    const crew = { ...CREWS[n]!, ...(level ? { level } : {}) }, t = performance.now(), r = runDungeonBots(HALL, crew, process.argv.includes('--ordinary') ? ORDINARY : STEADY, { seed, optional: process.argv.includes('--optional') });
    console.log(`\n${n} level ${crew.level} seed ${seed}: ${r.finished ? 'finished' : 'STUCK'} after ${r.minutes.toFixed(1)} min, ${r.deaths} deaths (${((performance.now() - t) / 1000).toFixed(0)} s to work out)`);
    console.log(r.legs.map((l) => `  ${l.goal.padEnd(18)} ${l.seconds.toFixed(0).padStart(4)} s  low ${String(Math.round(l.low * 100)).padStart(3)} %${l.deaths ? `  ${l.deaths} deaths` : ''}${l.tries > 1 ? `  ${l.tries} tries` : ''}`).join('\n'));
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
