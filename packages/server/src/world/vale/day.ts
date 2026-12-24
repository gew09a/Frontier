import { CHILDREN, ERRANDS, GOSSIP, GREETINGS, SMALL_TALK, TICK_MS, TOWN, TOWNSPEOPLE, TRADES, VALE_ROADS, WATCH_ROUNDS, dayShare, mulberry32, partOfDay, resolveCollisions, type Errand, type ValePersonId } from '@frontier/shared';
import { steerToward } from '../../sim/ai/steering.ts';
import { createNpc, type Entity, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../../sim/zone.ts';
import { isDark } from './night.ts';

/**
 * The people of the vale have a day. Those with a name do what they do at their posts and look up when somebody
 * comes; others go from door to door on errands, by the hour; children run; the watch walks its rounds; a carter
 * is on the road between the gates. They greet whoever passes, and what one has done gets talked about.
 * Nobody here can be hurt or be in the way, so nothing of this touches the rules.
 */
interface Walker {
  e: NpcEntity; kind: 'errand' | 'child' | 'round'; pace: number;
  to: { x: number; z: number } | null; at: Errand | null; until: number; side: number;
  best: number; bestAt: number;
  round: readonly (readonly [x: number, z: number])[] | null; i: number; dir: 1 | -1;
  /** The door they go home to after dark; null for whoever has nobody waiting. And whether they are behind it. */
  door: Errand | null; inside: boolean;
}
export interface ValeDay { errands: readonly Errand[]; walkers: Walker[]; posts: { e: NpcEntity; yaw: number }[]; rng: () => number; talkAt: number; told: WeakMap<PlayerEntity, { at: number; tale: string | null; greeted: Map<number, number> }>; answer: { e: NpcEntity; text: string; at: number } | null }

const BODY_R = 0.42, STUCK_MS = 2500;
/** Whoever comes this close is looked at, and somewhat closer greeted. */
const LOOKS_UP_M = 4.2, GREETS_M = 4.8, GREETS_AGAIN_MS = 150_000, SOMEBODY_SPEAKS_MS = 11_000, HEARD_M = 16;

export function settleDay(zone: Zone): ValeDay {
  const rng = mulberry32(8127), walkers: Walker[] = [], posts: ValeDay['posts'] = [];
  // Written down by hand, a step from the door; nobody starts with a shoulder in the wall.
  const errands = ERRANDS.map((q) => { const at = resolveCollisions(zone.collision, q.x, q.z, 0.6); return { ...q, x: at.x, z: at.z }; });
  const walker = (body: string, role: 'villager' | 'guard', x: number, z: number, o: Partial<Walker>): void => {
    const at = resolveCollisions(zone.collision, x, z, 0.5), e = createNpc(zone.nextId(), role, body === 'folk_child' ? 'Child' : role === 'guard' ? 'Town Guard' : 'Villager', null, at.x, at.z, rng() * 6.283, zone.collision, { body });
    addEntity(zone, e);
    walkers.push({ e, kind: 'errand', pace: 1.15 + rng() * 0.5, to: null, at: null, until: 0, side: 0, best: Infinity, bestAt: 0, round: null, i: 0, dir: 1, door: null, inside: false, ...o });
  };
  // Two of three go home at night. The rest go to the inn, and one hears about it.
  const doors = errands.filter((q) => q.doing === 'sweep' || q.doing === 'chop');
  for (const [i, body] of TOWNSPEOPLE.entries()) { const at = errands[Math.floor(rng() * errands.length)]!; walker(body, 'villager', at.x, at.z, { until: rng() * 9000, door: i % 3 ? doors[i % doors.length]! : null }); }
  for (let i = 0; i < CHILDREN; i++) walker('folk_child', 'villager', TOWN.x + 3 + i * 1.3, TOWN.z + 5, { kind: 'child', pace: 3.3 - i * 0.12, door: doors[i % doors.length]! });
  for (const [k, round] of WATCH_ROUNDS.entries()) for (let i = 0; i < 2; i++) walker('guard', 'guard', round[0]![0] + i * 1.1, round[0]![1], { kind: 'round', pace: 1.45, round, i: 1, until: i * 900 + k });
  // From the west gate to the east one and back, with whatever he carries.
  const from = (x: number) => VALE_ROADS.find((r) => Math.hypot(r.points[0]!.x - TOWN.x - x, r.points[0]!.z - TOWN.z) < 3)?.points ?? [];
  const road = from(-12).slice(0, 26).reverse().concat(from(12).slice(0, 26)).filter((_, i) => i % 3 === 0).map((p) => [p.x, p.z] as const);
  walker('folk_carter', 'villager', road[0]![0], road[0]![1], { kind: 'round', pace: 1.9, round: road, i: 1 });
  for (const e of zone.npcs.values()) if (e.role === 'person' && e.person && TRADES[e.person.id as ValePersonId]) { e.doing = TRADES[e.person.id as ValePersonId]!; posts.push({ e, yaw: e.move.yaw }); }
  return { errands, walkers, posts, rng, talkAt: 0, told: new WeakMap(), answer: null };
}

const near: Entity[] = [];
function whoIsBy(zone: Zone, e: NpcEntity, m: number): PlayerEntity | null {
  let best: PlayerEntity | null = null, d = m;
  for (const p of zone.players.values()) { const k = Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z); if (k < d && p.state !== 'dead') { best = p; d = k; } }
  return best;
}
const turn = (e: NpcEntity, yaw: number, rate: number): void => { const d = Math.atan2(Math.sin(yaw - e.move.yaw), Math.cos(yaw - e.move.yaw)); e.move.yaw += Math.max(-rate, Math.min(rate, d)); };

/** Zone system part, after the vale's own. Only what somebody could see moves. */
export function runDay(zone: Zone, day: ValeDay, wallMs: number): void {
  if (zone.tick % 4 === 0) for (const q of day.posts) {
    const p = whoIsBy(zone, q.e, LOOKS_UP_M), trade = TRADES[q.e.person!.id as ValePersonId]!;
    q.e.doing = p ? null : trade; turn(q.e, p ? Math.atan2(p.move.x - q.e.move.x, p.move.z - q.e.move.z) : q.yaw, 0.35);
  }
  const night = isDark();
  for (const w of day.walkers) {
    if (w.inside) {
      // Out again in the morning, one after the other.
      if (!night && zone.tick % 20 === 0 && day.rng() < 0.12) { w.inside = false; w.until = zone.now; w.to = null; addEntity(zone, w.e); }
      continue;
    }
    if (night && w.door && w.to !== w.door && (zone.tick + w.e.id) % 40 === 0 && day.rng() < 0.2) { w.at = null; w.to = w.door; w.best = Infinity; w.bestAt = zone.now; w.e.doing = null; }
    if (whoIsBy(zone, w.e, 95)) walk(zone, day, w, wallMs); else if (night && w.to === w.door && w.door) goIn(zone, w);
  }
  if (zone.tick % 10 === 0) speak(zone, day);
}

function walk(zone: Zone, day: ValeDay, w: Walker, wallMs: number): void {
  const { e } = w;
  if (e.role === 'guard' && zone.now < e.lastCombatAt + 2500) { e.spd = 0; return; }
  if (!w.to) {
    e.spd = 0;
    const p = w.kind === 'child' ? null : whoIsBy(zone, e, 2.6);
    if (p) { turn(e, Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z), 0.12); e.doing = null; w.until = Math.max(w.until, zone.now + 1200); } else if (w.at) { turn(e, w.at.yaw, 0.12); e.doing = w.at.doing; }
    if (zone.now < w.until) return;
    choose(day, w, wallMs); w.best = Infinity; w.bestAt = zone.now; e.doing = null;
  }
  const to = w.to!, d = Math.hypot(to.x - e.move.x, to.z - e.move.z), step = (w.pace * TICK_MS) / 1000;
  if (d < w.best - 0.1) { w.best = d; w.bestAt = zone.now; }
  if (d <= Math.max(step, 0.25) || zone.now - w.bestAt > STUCK_MS) { arrive(zone, day, w, d < 1.2); return; }
  const dir = steerToward(zone.collision, e.move.x, e.move.z, to.x, to.z, BODY_R, w.side);
  w.side = dir.side;
  if (dir.x === 0 && dir.z === 0) { e.spd = 0; return; }
  e.move.x += dir.x * step; e.move.z += dir.z * step; e.move.y = zone.collision.height(e.move.x, e.move.z); e.spd = w.pace;
  turn(e, Math.atan2(dir.x, dir.z), 0.3);
}

function choose(day: ValeDay, w: Walker, wallMs: number): void {
  w.at = null;
  if (w.round) { const [x, z] = w.round[w.i]!; w.to = { x: x + (w.e.id % 2) * 0.9, z }; return; }
  if (w.kind === 'child') {
    // Round the fountain after the first of them, who goes where he likes.
    const lead = day.walkers.find((o) => o.kind === 'child')!, a = day.rng() * 6.283, r = 4 + day.rng() * 9;
    w.to = lead === w ? { x: TOWN.x + Math.sin(a) * r, z: TOWN.z + Math.cos(a) * r } : { x: lead.e.move.x + (day.rng() - 0.5) * 2, z: lead.e.move.z + (day.rng() - 0.5) * 2 };
    return;
  }
  const hour = partOfDay(dayShare(wallMs)), part = hour === 'night' ? 'late' : hour, taken = new Set(day.walkers.map((o) => o.at)); let sum = 0;
  for (const q of day.errands) if (!taken.has(q)) sum += q[part];
  let roll = day.rng() * sum;
  for (const q of day.errands) if (!taken.has(q) && (roll -= q[part]) <= 0) { w.at = q; break; }
  w.at ??= day.errands[0]!; w.to = { x: w.at.x, z: w.at.z };
}

/** The door is shut behind them; nobody misses what he cannot see. */
function goIn(zone: Zone, w: Walker): void { w.to = null; w.at = null; w.e.spd = 0; w.inside = true; removeEntity(zone, w.e.id); }

function arrive(zone: Zone, day: ValeDay, w: Walker, there: boolean): void {
  if (w.door && w.to === w.door) { goIn(zone, w); return; }
  w.to = null; w.e.spd = 0;
  if (w.round) { if (w.round.length > 14) { if (w.i + w.dir < 0 || w.i + w.dir >= w.round.length) { w.dir = w.dir === 1 ? -1 : 1; w.until = zone.now + 15_000; } w.i += w.dir; } else { w.i = (w.i + 1) % w.round.length; w.until = zone.now + (w.i % 3 === 0 ? 4000 : 0); w.e.doing = w.i % 3 === 0 ? 'watch' : null; } return; }
  if (w.kind === 'child') { w.until = zone.now + (day.rng() < 0.75 ? 0 : 2500); w.e.doing = w.until > zone.now ? 'play' : null; return; }
  if (!there) w.at = null;
  w.until = zone.now + (there ? 8000 + day.rng() * 16_000 : 300);
}

const say = (zone: Zone, e: NpcEntity, text: string): void => emitAt(zone, { e: 'say', id: e.id, text, aside: true }, e.move.x, e.move.z);

/** One voice at a time: a greeting, a word about what somebody has done, or two of them among themselves. */
function speak(zone: Zone, day: ValeDay): void {
  if (day.answer && zone.now >= day.answer.at) { say(zone, day.answer.e, day.answer.text); day.answer = null; }
  if (zone.now < day.talkAt || day.answer) return;
  for (const p of zone.players.values()) {
    if (p.state === 'dead' || p.self.combat) continue;
    let mind = day.told.get(p); if (!mind) day.told.set(p, mind = { at: zone.now + 6000, tale: null, greeted: new Map() });
    if (zone.now < mind.at) continue;
    const by = zone.grid.query(p.move.x, p.move.z, HEARD_M, near).filter((o): o is NpcEntity => o.kind === 'npc' && (o.role === 'villager' || o.role === 'guard') && o.wire.d !== 'folk_child').sort((a, b) => far(a, p) - far(b, p));
    const first = by[0]; if (!first) continue;
    let deed: string | null = null, line = ''; for (const [tale, text] of GOSSIP) if (p.tales.done.includes(tale)) { deed = tale; line = text; }
    if (deed && deed !== mind.tale && by.length > 1) { mind.tale = deed; say(zone, first, line.replace('$', p.name)); }
    else if (far(first, p) < GREETS_M && zone.now > (mind.greeted.get(first.id) ?? 0)) { mind.greeted.set(first.id, zone.now + GREETS_AGAIN_MS); say(zone, first, GREETINGS[Math.floor(day.rng() * GREETINGS.length)]!); }
    else {
      const two = by.find((a) => by.some((b) => b !== a && far(a, b) < 5)), other = two && by.find((b) => b !== two && far(two, b) < 5);
      if (!two || !other || day.rng() < 0.5) continue;
      const [a, b] = SMALL_TALK[Math.floor(day.rng() * SMALL_TALK.length)]!;
      say(zone, two, a); day.answer = { e: other, text: b, at: zone.now + 2600 };
    }
    mind.at = zone.now + 14_000; day.talkAt = zone.now + SOMEBODY_SPEAKS_MS;
    return;
  }
}
const far = (a: Entity, b: Entity): number => Math.hypot(a.move.x - b.move.x, a.move.z - b.move.z);
