import { pathToFileURL } from 'node:url';
import {
  ABILITIES, DUNGEONS, LESSONS, SANDBOX, buildNav, cellAt, fullSet, groundOf, hazardPose, hazardTouches, inConvex, insideShape, lineOfSightBlocked, mulberry32, navField, startingKnown, treeOf, wayPoint,
  type ClassId, type DungeonId, type HazardPose, type NavField, type NavGrid, type TreeId,
} from '@frontier/shared';
import { setLevel, recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { removeEntity } from '../../packages/server/src/sim/zone.ts';
import type { DungeonLife } from '../../packages/server/src/world/instances/life.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { refreshBuild, takeTree } from '../../packages/server/src/world/talents.ts';
import { createArena, type Arena, type SimPlayer } from './arena.ts';
import { PLAY, type Skill } from './rotations.ts';

/**
 * A dungeon played from the door to the last boss by scripted people: they walk the way, pull pack after
 * pack, step out of what is drawn on the ground, get out of the water, jump over the toll, rest and go on.
 * Run: npx tsx tests/bots/dungeon.ts [solo|three|five|bosses]
 */
export interface Crew { classes: readonly ClassId[]; level: number; rarity?: 'common' | 'uncommon' | 'rare' }
export interface Player extends Skill { /** Share of the big things that catch them all the same: nobody is perfect. */ slips: number }
export const STEADY: Player = { dodge: true, interrupt: true, reactionMs: 350, slips: 0.12 };
export const CLUMSY: Player = { dodge: true, interrupt: false, reactionMs: 600, slips: 0.45 };
export const BLIND: Player = { dodge: false, interrupt: false, reactionMs: 600, slips: 1 };

/** The way through the abbey. `?`: worth a look, but not on the way. */
export const ROUTES: Readonly<Record<DungeonId, readonly string[]>> = {
  drowned_abbey: ['pack:parlour_1', 'pack:parlour_2', 'pack:walk_south', 'pack:walk_round', 'pack:walk_east', '?pack:supper_1', '?pack:supper_2', '?pack:high_table', '?use:spit', '?pack:cellar_rats', '?boss:cellarer', 'boss:gudgeon', 'pack:stair_top', 'pack:copyists', 'pack:rubricators', 'boss:scrivener', 'pack:rim_east', 'pack:rim_south', '?pack:choir_guard', 'pack:aisle_west', 'pack:aisle_east', 'boss:precentor', 'use:great_bar', 'pack:ossuary_1', 'pack:ossuary_2', 'pack:wheel_guard', 'use:wheel_crypt', 'pack:rest_walk', 'pack:rest_west', 'pack:rest_guard', 'use:wheel_bell', 'boss:abbot'],
};

/** What each of them made of themselves. Whoever goes first in a crew takes the blows, and its mage mends. */
const SOLO_TREE: Readonly<Record<ClassId, TreeId>> = { warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' };
const treeFor = (c: ClassId, place: number, crew: number): TreeId => (crew === 1 ? SOLO_TREE[c] : place === 0 && c === 'warrior' ? 'bulwark' : c === 'mage' && place === 1 ? 'hearthkeeper' : SOLO_TREE[c]);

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

const JUMP_BEFORE_S = 0.22;
const pose: HazardPose = { x: 0, z: 0, yaw: 0, r: 0 };

export function runDungeonBots(id: DungeonId, crew: Crew, skill: Player, o: { seed?: number; optional?: boolean; from?: string; only?: readonly string[]; /** Nobody there but the bosses. */ quiet?: boolean; /** Stop at the first death of everybody. */ once?: boolean; maxMinutes?: number; onTick?: (a: Arena) => void } = {}): Run {
  const seed = o.seed ?? 1, a = createArena({ ...SANDBOX, spawns: [] }, seed), rng = mulberry32(seed * 77 + 5), def = DUNGEONS[id], ground = groundOf(id);
  const team = crew.classes.map((c, i) => { const s = a.join(c); dress(a, s, crew.level, crew.rarity ?? 'uncommon', seed * 10 + i, treeFor(c, i, crew.classes.length)); return s; });
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  a.enter(id);
  const life = a.zone.dungeon!, leader = team[0]!;
  a.run(200);
  if (o.from) { const at = life.inRoom(o.from, true)!; for (const s of team) place(a, s, at.x + (s.p.id % 3), at.z + (s.p.id % 2)); a.run(300); }
  if (o.quiet) for (const run of life.packs.values()) { for (const e of run.alive) removeEntity(a.zone, e); run.alive.clear(); run.touched = true; }

  let nav: NavGrid | null = null, stamp = -1;
  const fields = new Map<number, NavField>();
  const toward = (s: SimPlayer, x: number, z: number, near: number): boolean => {
    const { move } = s.p;
    if (Math.hypot(x - move.x, z - move.z) <= near) { s.halt(); return true; }
    if (stamp !== life.open.size + life.version * 100) { stamp = life.open.size + life.version * 100; nav = buildNav(a.zone.collision, ground.inside, 0.55, true); fields.clear(); }
    const cell = cellAt(nav!, x, z);
    let f = fields.get(cell);
    if (!f) { if (fields.size > 40) fields.clear(); fields.set(cell, f = navField(nav!, x, z, 600)); }
    const w = wayPoint(f, move.x, move.z);
    if (w) s.walkTo(w.x, w.z); else s.walkTo(x, z);
    if (s.input.mx || s.input.mz) s.input.yaw = Math.atan2(s.input.mx, s.input.mz);
    return false;
  };

  /** One roll per person and danger: they see it, or they do not. */
  const luck = new Map<string, boolean>(), slips = (who: number, what: string): boolean => { const k = `${who}:${what}`; let v = luck.get(k); if (v === undefined) luck.set(k, v = rng() < skill.slips); return v; };
  const evade = (s: SimPlayer): boolean => {
    const { p } = s, { now } = a, { x, z } = p.move;
    // Water that strikes: somewhere dry.
    for (const pool of def.pools) {
      const w = life.pools[pool.id]!;
      if (!w.alarm || w.alarm[1] <= now || now < w.alarm[0] + skill.reactionMs || slips(p.id, `flood${w.alarm[1]}`)) continue;
      const act = [...life.bosses.values()].find((b) => b.state === 'fight' && b.arena.has(ground.roomAt(x, z)?.id ?? ''));
      if (!act) continue;
      const level = Math.max(...Object.entries(pool.levels).filter(([k]) => k === 'surge' || k === 'flood').map(([, v]) => v)), dry = (px: number, pz: number): boolean => ground.inside(px, pz) && (a.zone.collision.height(px, pz) > level + 0.05 || !pool.shapes.some((q) => inConvex(q, px, pz)));
      if (dry(x, z)) return false;
      for (let d = 0.6; d < 26; d += 0.6) for (let i = 0; i < 20; i++) { const an = (i / 20) * Math.PI * 2, px = x + Math.sin(an) * d, pz = z + Math.cos(an) * d; if (dry(px, pz) && Math.abs(a.zone.collision.height(px, pz) - a.zone.collision.height(x, z)) < 3) { s.walkTo(px, pz); return true; } }
    }
    // What moves: jump, or be somewhere else.
    const mine = life.hazards.filter((h) => now > h.start - h.def.shape.k.length * 0 - 1400 && !slips(p.id, `haz${h.id}`));
    for (const h of mine) if (h.def.jump && now > h.start) { hazardPose(h.def, h, now + JUMP_BEFORE_S * 1000, pose); if (Math.abs(Math.hypot(x - pose.x, z - pose.z) - pose.r) < 0.8 && p.move.grounded) s.input.jump = true; }
    const solid = mine.filter((h) => !h.def.jump);
    if (solid.length === 0) return false;
    const risk = (dx: number, dz: number): number => {
      const l = Math.hypot(dx, dz) || 1;
      for (let t = 0; t <= 1500; t += 100) { const w = Math.min(l, (6.2 * t) / 1000), px = x + (dx / l) * w, pz = z + (dz / l) * w; if (!ground.inside(px, pz)) return -1; for (const h of solid) if (now + t >= h.start && now + t <= h.end && hazardTouches(h.def, hazardPose(h.def, h, now + t, pose), px, pz, -0.3)) return t; }
      return Infinity;
    };
    const here = risk(0, 0);
    if (here === Infinity) return false;
    let best = here, bx = 0, bz = 0;
    for (const d of [1.5, 3, 4.5, 6.5, 9]) { for (let i = 0; i < 16; i++) { const an = (i / 16) * Math.PI * 2, r = risk(Math.sin(an) * d, Math.cos(an) * d); if (r > best) { best = r; bx = Math.sin(an) * d; bz = Math.cos(an) * d; } } if (best === Infinity) break; }
    if (bx === 0 && bz === 0) return false;
    s.walkTo(x + bx, z + bz);
    return true;
  };

  const isBoss = (e: EnemyEntity): boolean => e.post?.boss !== undefined;
  // The choir fights nobody, and has to be silenced all the same.
  const foes = (): EnemyEntity[] => { const all = [...a.zone.enemies.values()].filter((e) => e.state === 'combat' && e.hp > 0 && [...e.threat.entries.keys()].some((k) => team.some((s) => s.p.id === k))); return all.some(isBoss) ? [...all, ...[...a.zone.enemies.values()].filter((e) => e.def.id === 'chorister' && e.state !== 'dead' && !all.includes(e))] : all; };
  const fight = (): boolean => {
    const all = foes();
    if (all.length === 0) return false;
    const smallFirst = [...all].sort((x, y) => Number(isBoss(x)) - Number(isBoss(y)) || x.hp - y.hp);
    team.forEach((s, i) => {
      const { p } = s;
      if (p.state === 'dead') return;
      if (p.hp < p.stats.maxHp * 0.42 && (p.inv.goods.potion ?? 0) > 0) s.do({ t: 'useGood', id: 'potion' });
      if (evade(s)) return;
      const near = [...smallFirst].sort((x, y) => Number(isBoss(x)) - Number(isBoss(y)) || Math.hypot(x.move.x - p.move.x, x.move.z - p.move.z) - Math.hypot(y.move.x - p.move.x, y.move.z - p.move.z));
      // Alone: whatever sings or casts first, then the nearest. In a crew: together.
      const target = team.length === 1 ? near[0]! : i === 0 && p.classId === 'warrior' ? all.find((e) => e.target !== p.id && !isBoss(e)) ?? all.find(isBoss) ?? near[0]! : smallFirst[0]!;
      const blocked = lineOfSightBlocked(a.zone.collision, p.move.x, p.move.z, target.move.x, target.move.z), far = Math.hypot(target.move.x - p.move.x, target.move.z - p.move.z);
      // A big spell nobody can stop: a pillar can.
      if (target.casting?.def.interruptible && target.casting.target === p.id && target.casting.def.castMs >= 2800 && p.classId !== 'warrior' && skill.interrupt && !slips(p.id, `cast${target.casting.start}`) && hide(s, target)) return;
      if ((blocked || far > 24) && !p.casting) { toward(s, target.move.x, target.move.z, p.classId === 'warrior' ? 2.2 : 5); s.face(target.id); return; }
      // Whoever can mend others can mend themselves, given a moment.
      if (team.length === 1 && p.classId === 'mage' && p.hp < p.stats.maxHp * 0.55 && !p.casting && !p.queued && p.self.gcdEnd <= a.now + 300 && (p.skills?.arcane_mend ?? 0) > 0 && p.self.res >= ABILITIES.arcane_mend!.cost) { s.halt(); s.cast('arcane_mend', p.id); return; }
      const careful = { ...skill, dodge: skill.dodge && !slips(p.id, `tele${Math.floor(a.now / 6000)}`) };
      PLAY[p.classId](a, s, { target: () => target, ...(team.length > 1 ? { friends: () => team, tank: i === 0 } : {}) }, careful);
      // On the way to safety through a wall one gets nowhere: never out of the room.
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
  const goals = ROUTES[id].filter((g) => o.optional || o.only || !g.startsWith('?')).map((g) => g.replace('?', '')).filter((g) => (o.only ? o.only.includes(g) : !life.done.has(g.startsWith('use') ? g : `${g}:down`)));
  for (const goal of goals) {
    const [kind, name] = goal.split(':') as ['pack' | 'boss' | 'use', string], leg: Leg = { goal, seconds: 0, low: 1, deaths: 0, tries: 1 }, from = a.now;
    const done = (): boolean => life.done.has(kind === 'use' ? goal : `${goal}:down`);
    const spot = (): { x: number; z: number; id: number | null } => {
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
      if (resting) { for (const s of team) s.halt(); return; }
      const to = spot(), ranged = leader.p.classId !== 'warrior', reach = kind === 'use' ? 2 : ranged ? 20 : 2.4;
      const seen = !lineOfSightBlocked(a.zone.collision, leader.p.move.x, leader.p.move.z, to.x, to.z);
      if (evade(leader)) return;
      const there = toward(leader, to.x, to.z, seen ? reach : 0.8);
      team.slice(1).forEach((s, i) => { if (!evade(s)) toward(s, leader.p.move.x + Math.sin(i * 2.4) * 2, leader.p.move.z + Math.cos(i * 2.4) * 2, 3.4); });
      if (there && kind === 'use' && to.id !== null && a.now - usedAt > 1500 && !leader.p.casting) { usedAt = a.now; leader.do({ t: 'interact', id: to.id }); }
      if (there && kind !== 'use' && seen && to.id !== null) { leader.face(to.id); leader.attack(to.id); }
      return;
    });
    leg.seconds = (a.now - from) / 1000;
    legs.push(leg);
    if (a.now - t0 > limit) break;
  }
  return { legs, minutes: (a.now - t0) / 60_000, deaths, finished: goals.every((g) => life.done.has(g.startsWith('use') ? g : `${g}:down`)), arena: a, life };
}

function place(a: Arena, s: SimPlayer, x: number, z: number): void { const m = s.p.move; m.x = x; m.z = z; m.y = a.zone.collision.height(x, z); a.zone.grid.update(s.p); }
void insideShape;

export const CREWS: Readonly<Record<string, Crew>> = {
  warrior: { classes: ['warrior'], level: 12 }, mage: { classes: ['mage'], level: 12 }, ranger: { classes: ['ranger'], level: 12 },
  three: { classes: ['warrior', 'mage', 'ranger'], level: 12 }, five: { classes: ['warrior', 'mage', 'mage', 'ranger', 'ranger'], level: 12 },
};

/** Boss by boss, many times over: how often it is won at the first try, how long it takes, what is left. */
export function bossTable(names: readonly string[], skill: Player, runs: number, level?: number): string {
  const before: Record<string, string> = { gudgeon: 'cloister', scrivener: 'day_stair', precentor: 'crossing', cellarer: 'cellar_stair', abbot: 'tombs' }, out: string[] = [`${''.padEnd(12)}${names.map((n) => n.padEnd(22)).join('')}`];
  for (const boss of Object.keys(before)) {
    const cells = names.map((n) => {
      const crew = { ...CREWS[n]!, ...(level ? { level } : {}) }, won: number[] = [], low: number[] = [];
      for (let seed = 1; seed <= runs; seed++) { const r = runDungeonBots('drowned_abbey', crew, skill, { seed, only: [...(boss === 'abbot' ? ['use:wheel_bell'] : []), `boss:${boss}`], from: before[boss]!, quiet: true, once: true, maxMinutes: 12 }); if (r.finished && r.legs.at(-1)?.tries === 1) { won.push(r.legs.at(-1)!.seconds); low.push(r.legs.at(-1)!.low); } }
      const mean = (v: number[]) => v.reduce((x, y) => x + y, 0) / (v.length || 1);
      return `${Math.round((won.length / runs) * 100)}% ${mean(won).toFixed(0)}s low ${Math.round(mean(low) * 100)}%`.padEnd(22);
    });
    out.push(`${boss.padEnd(12)}${cells.join('')}`);
  }
  return out.join('\n');
}

function main(): void {
  const what = process.argv[2] ?? 'solo', solo = ['warrior', 'mage', 'ranger'], seeds = Number(process.argv[3] ?? 2), level = process.argv[4] ? Number(process.argv[4]) : undefined;
  if (what === 'bosses') { for (const [title, skill] of [['steady', STEADY], ['clumsy', CLUMSY], ['blind', BLIND]] as const) if (!process.argv[5] || process.argv[5] === title) console.log(`\n${title}${level ? `, level ${level}` : ''}\n${bossTable([...solo, 'three', 'five'], skill, seeds, level)}`); return; }
  for (const n of what === 'solo' ? solo : what === 'all' ? Object.keys(CREWS) : what.split(',')) for (let seed = 1; seed <= seeds; seed++) {
    const crew = { ...CREWS[n]!, ...(level ? { level } : {}) }, t = performance.now(), r = runDungeonBots('drowned_abbey', crew, STEADY, { seed, optional: process.argv.includes('--optional') });
    console.log(`\n${n} level ${crew.level} seed ${seed}: ${r.finished ? 'finished' : 'STUCK'} after ${r.minutes.toFixed(1)} min, ${r.deaths} deaths (${((performance.now() - t) / 1000).toFixed(0)} s to work out)`);
    console.log(r.legs.map((l) => `  ${l.goal.padEnd(18)} ${l.seconds.toFixed(0).padStart(4)} s  low ${String(Math.round(l.low * 100)).padStart(3)} %${l.deaths ? `  ${l.deaths} deaths` : ''}${l.tries > 1 ? `  ${l.tries} tries` : ''}`).join('\n'));
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
