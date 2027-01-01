import { CONTINENT_CLIMB, resolveCollisions, type ClassId } from '@frontier/shared';
import { FRONT_PLAN, frontNow } from '@frontier/shared/frontline';
import { WILDER, createAvoid, type Avoid } from '../../packages/client/src/ui/frontline/avoid.ts';
import { aldermarkGround } from '../../packages/client/src/ui/logic/route/grounds.ts';
import { createGuide, type Guide } from '../../packages/client/src/ui/logic/route/guide.ts';
import { canSee } from '../../packages/server/src/sim/combat/rules.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import type { Arena, SimPlayer } from './arena.ts';
import { NEWCOMER } from './front.ts';
import { dress, groupOf } from './frontPower.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { lone, wouldWake } from './lone.ts';
import { CARELESS, GOOD, INTERRUPT, answers, dodge, gap, mine, open, ready, type Skill } from './rotations.ts';

/**
 * A group out at the front, for whatever it is about (frontCampaign.ts): it keeps together, goes where it is sent by the ways people walk there, fights whoever comes, gets its breath back,
 * and whoever has fallen wakes up where the server puts him and walks back. Of three people one plays well, one is on his first evenings, one never steps out of anything.
 * It counts what it spends its time on, and every stretch of two minutes and more in which nobody was fought.
 */
export interface P { x: number; z: number }
export const far = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
export const live = (e: EnemyEntity | undefined): e is EnemyEntity => e !== undefined && e.state !== 'dead' && e.hp > 0;
/** GOODS=1: all of them know what they do. */
const PEOPLE_ARE: readonly Skill[] = process.env.GOODS ? [GOOD] : [GOOD, NEWCOMER, CARELESS], QUIET_MS = 120_000;
export type Spent = Record<'fight' | 'rest' | 'walk' | 'wait', number>;
export interface Group {
  readonly team: readonly SimPlayer[]; readonly spent: Spent; falls: number; wipes: number; /** At most so many on them at once. */ most: number; kills: number;
  /** Without a fight for two minutes and longer: what they were at meanwhile. */ readonly quiet: { what: string; min: number }[];
  /** Whoever has woken up somewhere: metres to the others then, minutes until he was with them again, and whether he fell on the way. */ readonly back: { m: number; min: number; fell: boolean }[];
  /** What they are at now, for the record. */ doing: string; /** Whom they go for besides whoever is on them: those who are at a post of ours. */ also: () => readonly EnemyEntity[];
  up(): SimPlayer[]; lead(): SimPlayer | undefined; on(): readonly EnemyEntity[];
  /** One step of what goes by itself: falling, fighting, resting. True: they are busy with that. */ busy(): boolean;
  /** On to there, all of them. True: they are there. */ to(at: P, near?: number): boolean; /** At the nearest of these. False: there are none. */ hunt(men: readonly EnemyEntity[]): boolean; /** One of them alone. */ send(s: SimPlayer, at: P): void; wait(): void; end(): void; /** All of them to there at once. */ place(at: P): void; /** Whom somebody can get at; left out: everybody. */ can?: (s: SimPlayer, e: EnemyEntity) => boolean;
}
/** The page's own arrow (client ui/frontline/avoid.ts), from whoever it is to any spot. */
let guide: Guide | null = null, avoid: Avoid | null = null;
function arrowOf(a: Arena): (key: number, s: SimPlayer, to: P) => P {
  if (!guide) { const g = aldermarkGround(WILDER); avoid = createAvoid(g); guide = createGuide(g); } guide.forget(); let told = -1e9; const seed = ++runs, aims = new Map<number, { to: P; at: P; until: number }>(), /** Where the arrow knows no way to (on the ground of a place of theirs): not asked for again at once, or everybody would think for a second and a half each time. */ none = new Map<string, number>();
  return (key, s, to) => {
    if (a.now - told > 2000) { told = a.now; if (avoid!.tell({ nodes: new Map(Object.entries(frontNow().nodes)), pickets: new Map(FRONT_PLAN.pickets.map((q) => [q.id, { by: 'none' }])) } as never)) guide!.forget(); }
    const { move } = s.p, had = aims.get(key); if (had && far(had.to, to) < 12 && far(had.at, move) > 10 && a.now < had.until) return had.at; const k = `${seed}.${key}`, spot = `${Math.round(to.x / 40)},${Math.round(to.z / 40)}`; if ((none.get(spot) ?? 0) > a.now) return to; for (let i = 0; i < 6; i++) { guide!.lead(k, move, s.p.level, to, a.now + i * 1600); guide!.work(300, a.now + i * 1600); if (guide!.way(k)) break; }
    // Forty metres along it at a time: there he looks for a way between the tents himself.
    const line = guide!.way(k)?.line ?? []; if (!line.length) none.set(spot, a.now + 120_000); let n = 0, m = Infinity; line.forEach((p, i) => { const l = far(p, move); if (l < m) { m = l; n = i; } }); let at: P = to; for (let i = n, gone = 0; i < line.length; i++) { if (i > n) gone += far(line[i]!, line[i - 1]!); if (gone > 40) { at = { x: line[i]!.x, z: line[i]!.z }; break; } } aims.set(key, { to: { ...to }, at, until: a.now + 20_000 }); return at;
  };
}
let runs = 0;
/** What he was struck by last. */
function blowOf(a: Arena, s: SimPlayer): string { for (let i = a.log.length - 1; i >= Math.max(0, a.log.length - 6000); i--) { const e = a.log[i]!; if (e.e !== 'dmg' || e.dst !== s.p.id || e.amt <= 0) continue; const by = a.zone.entities.get(e.src); return `${e.abil ?? 'a blow'} of ${by && 'def' in by ? (by as EnemyEntity).def.id : by === s.p ? 'his own' : by?.name ?? 'somebody gone'}`; } return 'by nobody knows what'; }
export function createGroup(a: Arena, who: number | readonly ClassId[], o: { power: number; rank: number; seed: number; at: P; say?: (t: string) => void }): Group {
  const { zone } = a, arrow = arrowOf(a), classes = typeof who === 'number' ? groupOf(who) : who, few = classes.length < 3, put = (s: SimPlayer, i: number): void => { const q = resolveCollisions(zone.collision, o.at.x + (i % 4) * 1.6 - 2, o.at.z + Math.floor(i / 4) * 1.6, 0.5); teleportPlayer(zone, s.p, q.x, q.z, 0); };
  const isTank = (i: number): boolean => !few && i % 5 === 0 && classes[i] === 'warrior', isHealer = (i: number): boolean => !few && i % 5 === 1 && classes[i] === 'mage';
  const team = classes.map((c, i) => { const s = a.join(c); dress(s, o, o.seed * 20 + i, isTank(i) ? 'bulwark' : isHealer(i) ? 'hearthkeeper' : undefined); put(s, i); return s; }), no = new Map(team.map((s, i) => [s, i]));
  for (let i = 1; i < team.length; i++) if (i % 5) { const head = team[i - (i % 5)]!.p; partyCommand(a.world, head, { k: 'invite', id: team[i]!.p.id }); partyCommand(a.world, team[i]!.p, { k: 'accept' }); }
  const skills = team.map((_, i) => PEOPLE_ARE[(i + o.seed) % PEOPLE_ARE.length]!), tanks = team.filter((_, i) => isTank(i)), healers = team.filter((_, i) => isHealer(i)), up = (): SimPlayer[] => team.filter((s) => s.p.state !== 'dead');

  // ── Feet ────────────────────────────────────────────────────────────────────
  interface Feet { way: P[]; at: number; stuck: P & { at: number }; aside: number; turn: number; lost: number; downAt: number; /** No way was found there: not looked for again before that. */ badUntil: number; wideAt: number }
  const feet = new Map<SimPlayer, Feet>(team.map((s, i) => [s, { way: [], at: -1e9, stuck: { x: 0, z: 0, at: 0 }, aside: 0, turn: i, lost: 0, downAt: 0, badUntil: 0, wideAt: -1e9 }]));
  const walkable = (u: P, v: P): boolean => { const l = far(u, v), m = Math.max(1, l); let h = zone.collision.height(u.x, u.z); for (let k = 0.6; k <= l; k += 0.6) { const x = u.x + ((v.x - u.x) * k) / m, z = u.z + ((v.z - u.z) * k) / m, c = resolveCollisions(zone.collision, x, z, 0.4), y = zone.collision.height(x, z); if (Math.hypot(c.x - x, c.z - z) > 0.05 || y - h > 0.6 * CONTINENT_CLIMB) return false; h = y; } return true; };
  /** The search lets everybody out of the doorway he stands in, and takes a fence for one: then a few steps back first. */
  const find = (from: P, to: P, q: Feet): P[] => {
    const c = { ...resolveCollisions(zone.collision, to.x, to.z, 0.5) }, look = (at: P): readonly P[] => searchWay(zone.collision, at, c).advance(30_000) ?? [], sure = (w: readonly P[]): boolean => w.length > 1 && w.every((p, i) => i === 0 || far(w[i - 1]!, w[0]!) > 6 || walkable(w[i - 1]!, p)), way = look(from); if (sure(way)) return way.slice(1).map((p) => ({ x: p.x, z: p.z })); q.badUntil = a.now + 4000;
    if (a.now - q.wideAt > 15_000) for (const r of [3, 6, 10, 15]) { q.wideAt = a.now; const out = Array.from({ length: 8 }, (_, i) => ({ x: from.x + Math.sin(i * 0.7854) * r, z: from.z + Math.cos(i * 0.7854) * r })).filter((q) => walkable(from, q)).map(look).filter(sure).sort((v, w) => v.length - w.length)[0]; if (out) return out.map((p) => ({ x: p.x, z: p.z })); } return way.length > 1 ? way.slice(1).map((p) => ({ x: p.x, z: p.z })) : [{ x: c.x, z: c.z }];
  };
  const step = (s: SimPlayer, to: P): void => {
    const q = feet.get(s)!, { move } = s.p, goal = q.way.at(-1), l = far(move, to);
    if (!q.way.length || a.now - q.at > (l < 40 ? 5000 : 20_000) || (goal && a.now > q.badUntil && far(goal, to) > Math.max(2.5, l * 0.15) && a.now - q.at > 400)) { q.way = find({ x: move.x, z: move.z }, to, q); q.at = a.now; }
    while (q.way.length > 1 && far(q.way[0]!, move) < 1.3) q.way.shift();
    if (a.now < q.aside) { s.walkTo(move.x + Math.sin(q.turn) * 5, move.z + Math.cos(q.turn) * 5); return; }
    const w = q.way[0]!; s.walkTo(w.x, w.z); s.input.yaw = Math.atan2(w.x - move.x, w.z - move.z);
    if (a.now - q.stuck.at > 1500) { if (far(q.stuck, move) < 0.5) { q.way = []; s.input.jump = true; q.aside = a.now + 800; q.turn += 2.4; q.lost++; if (q.lost === 12) { o.say?.(`${s.p.classId} cannot get on at ${Math.round(move.x)},${Math.round(move.z)} towards ${Math.round(to.x)},${Math.round(to.z)}: put there`); const c = resolveCollisions(zone.collision, move.x + ((to.x - move.x) * 14) / Math.max(14, l), move.z + ((to.z - move.z) * 14) / Math.max(14, l), 0.6); teleportPlayer(zone, s.p, c.x, c.z, 0); q.lost = 0; } } else q.lost = Math.max(0, q.lost - 0.25); q.stuck = { x: move.x, z: move.z, at: a.now }; }
  };
  /** Further off as the arrow of the page leads: out through our gates, round their camps and places. */
  const go = (s: SimPlayer, to: P): void => { const { move } = s.p; if (far(move, to) < 45) { step(s, to); return; } const l = arrow(no.get(s)!, s, to); step(s, far(l, move) > 1 ? l : to); };
  const follow = (head: SimPlayer, near = 4): void => { up().forEach((s, i) => { if (s === head) return; const at = { x: head.p.move.x + Math.sin(i * 2.4) * (2 + i * 0.25), z: head.p.move.z + Math.cos(i * 2.4) * (2 + i * 0.25) }; if (far(s.p.move, at) > near) go(s, at); }); };
  /** Whoever has woken up far away comes after them; they wait for him, not the other way round. */
  const together = (head: SimPlayer, m = 24): boolean => up().filter((s) => far(s.p.move, head.p.move) < m).length >= (team.length <= 5 ? up().length : Math.ceil(up().length * 0.8));

  // ── Hands ───────────────────────────────────────────────────────────────────
  const strike = (s: SimPlayer, e: EnemyEntity, all: readonly EnemyEntity[]): void => {
    const { p } = s, skill = skills[no.get(s)!]!, melee = p.classId === 'warrior'; s.face(e.id); if (p.hp < p.stats.maxHp * 0.4 && (p.inv.goods.potion ?? 0) > 0) s.do({ t: 'useGood', id: 'potion' }); if (dodge(a, s, skill)) return;
    const c = e.casting, stop = INTERRUPT[p.classId]; if (c?.def.interruptible && a.now - c.start >= answers(skill, c.start) && !skill.misses?.(`hush${c.start}`) && mine(s, stop) && ready(a, s, stop) && gap(s, e) < (melee ? 3.5 : 24)) { if (p.casting) s.do({ t: 'stopCast' }); s.cast(stop, e.id); return; }
    if (!few && mine(s, 'arcane_mend') && open(a, s) && ready(a, s, 'arcane_mend')) { const hurt = up().filter((q) => q.p.hp < q.p.stats.maxHp * (tanks.includes(q) ? 0.76 : 0.6) && far(q.p.move, p.move) < 32).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0]; if (hurt) { s.halt(); s.cast('arcane_mend', hurt.p.id); return; } if (healers.includes(s) && p.self.res < p.self.mres * 0.3) { s.halt(); return; } }
    if (tanks.includes(s)) { const loose = all.find((q) => q.target !== null && q.target !== p.id && gap(s, q) < 18); if (ready(a, s, 'defensive_stance') && !p.queued && !p.activeAuras.some((x) => x.def.id === 'defensive_stance') && a.now % 500 === 0) { s.cast('defensive_stance'); return; } if (loose && ready(a, s, 'taunt') && a.now % 250 === 0) s.cast('taunt', loose.id); }
    const alone = team.length > 1 ? false : lone(a, s, e, all, skill); if (alone === true) return;
    if (alone !== 'steps') { if ((gap(s, e) > (melee ? 2.4 : 22) || (!melee && !canSee(zone, p, e))) && !p.casting) { go(s, e.move); s.face(e.id); } else s.halt(); }
    playGreedy(a, s, e, all.filter((q) => far(q.move, e.move) < 5).length, team.length > 1 ? EVERYDAY : { ...EVERYDAY, spendMs: all.length > 1 ? 120_000 : EVERYDAY.spendMs, leaves: wouldWake(a, s, e, all), enough: true });
  };
  let now: EnemyEntity[] = [], resting = false, since = 0, calm = a.now, calmFor: Record<string, number> = {}, prey: EnemyEntity | null = null, first: SimPlayer | undefined; const given = new Map<number, number>(), slain = new Set<number>(), ways = new Map<SimPlayer, { at: number; m: number; fell: P }>();
  const g: Group = {
    team, spent: { fight: 0, rest: 0, walk: 0, wait: 0 }, falls: 0, wipes: 0, most: 0, kills: 0, quiet: [], back: [], doing: '', also: () => [], up, lead() { const c = heart(); if (first?.p.state === 'dead' || (first && far(first.p.move, c) > 60)) first = undefined; return first = tanks.find((s) => s === first) ?? tanks.find((s) => s.p.state !== 'dead' && far(s.p.move, c) < 60) ?? first ?? [...up()].sort((x, y) => far(x.p.move, c) - far(y.p.move, c))[0]; }, on: () => now,
    busy() {
      for (const e of zone.enemies.values()) if (e.state === 'dead' && !slain.has(e.id)) { slain.add(e.id); if (team.some((s) => e.credit.has(s.p.id))) g.kills++; }
      const own = [...zone.enemies.values()].filter((e) => live(e) && !e.friend && e.state !== 'evade' && team.some((s) => s.p.state !== 'dead' && e.threat.entries.has(s.p.id) && far(e.move, s.p.move) < 70)); now = [...new Set([...own, ...g.also().filter(live)])]; g.most = Math.max(g.most, own.length);
      for (const s of team) if (s.p.state === 'dead') { const q = feet.get(s)!; if (!q.downAt) { q.downAt = a.now; const r = ways.get(s); if (r) { ways.delete(s); if (r.m > 0) g.back.push({ m: r.m, min: (a.now - r.at) / 60_000, fell: true }); } g.falls++; o.say?.(`${s.p.classId} falls (${now.length} on them) at ${Math.round(s.p.move.x)},${Math.round(s.p.move.z)}, ${blowOf(a, s)}`); if (!up().length) { g.wipes++; o.say?.('nobody is left standing'); } } else if (a.now - q.downAt > (up().length ? 20_000 : 6000)) { q.downAt = 0; q.way = []; s.do({ t: 'respawn' }); s.halt(); ways.set(s, { at: a.now, m: -1, fell: { x: s.p.move.x, z: s.p.move.z } }); } }
      for (const [s, r] of ways) { if (s.p.state === 'dead') continue; const m = far(s.p.move, r.fell); if (r.m < 0) r.m = m; if (m < 50 || (up().length > team.length / 2 && far(s.p.move, heart()) < 40)) { ways.delete(s); g.back.push({ m: r.m, min: (a.now - r.at) / 60_000, fell: false }); } }
      const who = up(); if (!who.length) { g.spent.wait += 50; return true; } for (const s of who) s.halt();
      if (now.length) { ends(); g.spent.fight += 50; resting = true; prey = null; fightAll(who); return true; }
      calmFor[g.doing] = (calmFor[g.doing] ?? 0) + 50;
      if (who.some((s) => s.p.hp < s.p.stats.maxHp * (resting ? 0.92 : 0.7) || (s.p.classId === 'mage' && s.p.self.res < s.p.self.mres * (resting ? 0.8 : 0.5)))) { resting = true; g.spent.rest += 50; const head = g.lead()!; for (const s of who) if (far(s.p.move, head.p.move) > 25) go(s, head.p.move); return true; }
      resting = false; return false;
    },
    to(at, near = 5) { const head = g.lead(); if (!head) return false; if (far(head.p.move, at) <= near && together(head, near + 24)) { g.spent.wait += 50; fidget(at); return true; } g.spent.walk += 50; if (far(head.p.move, at) > near && together(head)) go(head, at); follow(head); return false; },
    hunt(men) {
      const head = g.lead(); if (!head) return true; if (!live(prey ?? undefined) || !men.includes(prey!)) { prey = [...men].filter((e) => live(e) && (given.get(e.id) ?? 0) < a.now).sort((x, y) => far(x.move, head.p.move) - far(y.move, head.p.move))[0] ?? null; since = a.now; } if (!prey) return false; g.spent.walk += 50;
      if (!together(head)) { since = a.now; follow(head); return true; } const melee = head.p.classId === 'warrior', reach = melee ? 3 : Math.max(4, 22 - Math.max(0, a.now - since - 9000) / 800); if (far(prey.move, head.p.move) > reach) { go(head, prey.move); follow(head); } else for (const s of up()) strike(s, prey, [prey]);
      if (a.now - since > 90_000) { o.say?.(`cannot get at ${prey.def.id} at ${Math.round(prey.move.x)},${Math.round(prey.move.z)} (${prey.state}, ${Math.round(far(prey.move, head.p.move))} m off)`); given.set(prey.id, a.now + 180_000); prey = null; } return true;
    },
    send(s, at) { if (far(s.p.move, at) > 4) go(s, at); }, wait() { g.spent.wait += 50; fidget(heart()); }, end: () => ends(), place(at) { team.forEach((s, i) => { const q = resolveCollisions(zone.collision, at.x + Math.sin(i * 2.4) * (4 + i * 0.5), at.z + Math.cos(i * 2.4) * (4 + i * 0.5), 0.6); teleportPlayer(zone, s.p, q.x, q.z, 0); }); },
  };
  /** Nobody stands like a post: now and then he takes a step or two, and the server does not take him for somebody who has gone to make tea. */
  const fidget = (at: P): void => { up().forEach((s, i) => { const t = a.now + i * 3700; if (t % 20_000 < 500) s.walkTo(at.x + Math.sin(t) * 3, at.z + Math.cos(t) * 3); }); };
  const ends = (): void => { if (a.now - calm > QUIET_MS) { const all = Object.entries(calmFor).sort((x, y) => y[1] - x[1]); g.quiet.push({ what: all[0]?.[0] ?? '', min: (a.now - calm) / 60_000 }); } calm = a.now; calmFor = {}; };
  /** Where most of them are. */
  const heart = (): P => { const who = up(); if (!who.length) return o.at; if (who.length < 3) return (who.find((s) => s === first) ?? who[0]!).p.move; const xs = who.map((s) => s.p.move.x).sort((x, y) => x - y), zs = who.map((s) => s.p.move.z).sort((x, y) => x - y); return { x: xs[xs.length >> 1]!, z: zs[zs.length >> 1]! }; };
  const fightAll = (who: readonly SimPlayer[]): void => {
    const standing = tanks.filter((t) => t.p.state !== 'dead'), head = g.lead()!, order = (m: P) => (x: EnemyEntity, y: EnemyEntity): number => far(x.move, m) + (6 * x.hp) / x.stats.maxHp - far(y.move, m) - (6 * y.hp) / y.stats.maxHp, aim = new Map(standing.map((t, k) => [t, [...now].sort(order(t.p.move))[Math.min(k, now.length - 1)]!]));
    for (const s of who) {
      const near = now.filter((e) => far(e.move, s.p.move) < 75 && (g.can?.(s, e) ?? true)); if (!near.length) { if (!dodge(a, s, skills[no.get(s)!]!) && far(s.p.move, head.p.move) > 6) go(s, head.p.move); continue; } const own = tanks.length ? standing[Math.floor(no.get(s)! / 5) % Math.max(1, standing.length)] : undefined, his = tanks.includes(s) ? near.find((e) => e.target !== null && e.target !== s.p.id && !tanks.some((t) => t.p.id === e.target) && far(e.move, s.p.move) < 12) : undefined, e = his ?? (own ? aim.get(own) : undefined) ?? [...near].sort(order(head.p.move))[0]!;
      strike(s, near.includes(e) ? e : [...near].sort(order(s.p.move))[0]!, near);
    }
  };
  return g;
}
