import { CHILDREN, ERRANDS, GOSSIP, GREETINGS, INN_TALK, NOTICED, SMALL_TALK, TICK_MS, TOWN, TOWNSPEOPLE, TRADES, VALE_ROADS, WATCH_ROUNDS, dayShare, indoors, mulberry32, partOfDay, resolveCollisions, type Errand, type Notice, type ValePersonId } from '@frontier/shared';
import { steerToward } from '../../sim/ai/steering.ts';
import { createNpc, type Entity, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, emitAt, type Zone } from '../../sim/zone.ts';
import { isDark } from './night.ts';
import { learnWay, nextStep } from './ways.ts';

/**
 * The people of the vale have a day. Those with a name do what they do at their posts and look up when somebody
 * comes; others go about their errands by the hour, along the streets (ways.ts), and stop for a word when they meet;
 * children run, and after whoever has done something; the watch walks its rounds; a carter is on the road between the
 * gates; a dog belongs to nobody. After dark some sit at the inn and the rest at home. What one has done gets talked about.
 * Nobody here can be hurt or be in the way, so nothing of this touches the rules.
 */
type Spot = { x: number; z: number };
interface Walker {
  e: NpcEntity; kind: 'errand' | 'child' | 'round' | 'dog'; pace: number;
  /** Where to, by way of these. */ to: Spot | null; via: Spot[];
  at: Errand | null; until: number; side: number;
  best: number; bestAt: number;
  round: readonly (readonly [x: number, z: number])[] | null; i: number; dir: 1 | -1;
  /** Where they sleep, or their seat at the inn; null for whoever is out all night. And whether they are there, after dark. */
  door: Errand | null; inside: boolean;
  /** Has just had a word with somebody: not with the next one at once. */ met: number;
  /** The dog, and the children: somebody worth following, and until when. */ after: number | null; tired: number;
}
export interface ValeDay {
  errands: readonly Errand[]; walkers: Walker[]; posts: { e: NpcEntity; yaw: number }[]; rng: () => number; talkAt: number;
  told: WeakMap<PlayerEntity, { at: number; tale: string | null; greeted: Map<number, number>; noticed: number }>; answer: { e: NpcEntity; text: string; at: number } | null;
}

const BODY_R = 0.42, STUCK_MS = 2500;
/** Whoever comes this close is looked at, and somewhat closer greeted. */
const LOOKS_UP_M = 4.2, GREETS_M = 4.8, GREETS_AGAIN_MS = 150_000, SOMEBODY_SPEAKS_MS = 9000, HEARD_M = 16;
/** Two who pass each other this close stop for so long, and not again for a while. */
const MEETS_M = 2.1, MEETS_MS = 5200, MEETS_AGAIN_MS = 45_000;
/** Whoever has done this much is worth running after; and for how long. */
const HERO_DEEDS = 4, FOLLOWS_MS = 40_000, RESTS_MS = 90_000;

export function settleDay(zone: Zone): ValeDay {
  const rng = mulberry32(8127), walkers: Walker[] = [], posts: ValeDay['posts'] = [];
  // Written down by hand, a step from the door; nobody starts with a shoulder in the wall.
  const { inn, homes } = indoors(), errands = [...ERRANDS.map((q) => { const at = resolveCollisions(zone.collision, q.x, q.z, 0.6); return { ...q, x: at.x, z: at.z }; }), ...inn, ...homes];
  const walker = (body: string, role: 'villager' | 'guard', x: number, z: number, o: Partial<Walker>): void => {
    const at = resolveCollisions(zone.collision, x, z, 0.5), e = createNpc(zone.nextId(), role, body === 'folk_child' ? 'Child' : body === 'hound' ? 'Turnip' : role === 'guard' ? 'Town Guard' : 'Villager', null, at.x, at.z, rng() * 6.283, zone.collision, { body });
    addEntity(zone, e);
    walkers.push({ e, kind: 'errand', pace: 1.15 + rng() * 0.5, to: null, via: [], at: null, until: 0, side: 0, best: Infinity, bestAt: 0, round: null, i: 0, dir: 1, door: null, inside: false, met: 0, after: null, tired: 0, ...o });
  };
  // The inn is full at night, and everybody else is at home; two are out whatever the hour, and nobody asks why.
  const beds = [...inn, ...homes], street = errands.filter((q) => !q.via);
  for (const [i, body] of TOWNSPEOPLE.entries()) { const at = street[Math.floor(rng() * street.length)]!; walker(body, 'villager', at.x, at.z, { until: rng() * 9000, door: beds[i] ?? null }); }
  for (let i = 0; i < CHILDREN; i++) walker('folk_child', 'villager', TOWN.x + 3 + i * 1.3, TOWN.z + 5, { kind: 'child', pace: 3.3 - i * 0.12, door: homes[homes.length - 1 - i] ?? null });
  walker('hound', 'villager', TOWN.x - 2, TOWN.z + 6, { kind: 'dog', pace: 3.6 });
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
  // One way a tick, in the first seconds: after that everybody knows the town.
  if (zone.now < 60_000) for (const q of day.errands) if (learnWay((q.via?.[0] ?? q).x, (q.via?.[0] ?? q).z)) break;
  for (const w of day.walkers) {
    const watched = whoIsBy(zone, w.e, 95) !== null;
    if (w.door && night !== w.inside && (zone.tick + w.e.id) % 40 === 0) {
      if (!night) { w.inside = false; w.until = zone.now + day.rng() * 25_000; } else if (!watched) seat(zone, w); else if (w.to === null && w.at !== w.door && day.rng() < 0.3) { w.until = 0; go(w, zone, w.door); }
    }
    if (watched) walk(zone, day, w, wallMs);
  }
  if (zone.tick % 10 === 0) { meet(zone, day); speak(zone, day); }
}

/** Nobody was looking: he is where he would be by now. */
function seat(zone: Zone, w: Walker): void {
  const d = w.door!; w.e.move.x = d.x; w.e.move.z = d.z; w.e.move.y = zone.collision.height(d.x, d.z); w.e.move.yaw = d.yaw; zone.grid.update(w.e);
  w.to = null; w.via = []; w.at = d; w.inside = true; settled(w, true);
}
/** At home in the evening one sits; at the inn one talks. */
function settled(w: Walker, night: boolean): void { w.e.spd = 0; w.e.doing = night && w.at?.home ? 'sit' : w.at?.doing ?? null; }

/** Out through the door one is behind, along the street, and in through the next. */
function go(w: Walker, zone: Zone, to: Errand): void {
  w.via = [...(w.at?.via ? [...w.at.via].reverse() : []), ...(to.via ?? [])];
  w.at = to; w.to = { x: to.x, z: to.z }; w.best = Infinity; w.bestAt = zone.now; w.e.doing = null;
}

function walk(zone: Zone, day: ValeDay, w: Walker, wallMs: number): void {
  const { e } = w;
  if (e.role === 'guard' && zone.now < e.lastCombatAt + 2500) { e.spd = 0; return; }
  if (w.to && zone.now < w.met) { w.bestAt = zone.now; return; }
  if (!w.to) {
    e.spd = 0;
    const p = w.kind === 'child' || w.kind === 'dog' ? null : whoIsBy(zone, e, 2.6);
    if (p) { turn(e, Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z), 0.12); e.doing = null; w.until = Math.max(w.until, zone.now + 1200); } else if (w.at && zone.now >= w.met) { turn(e, w.at.yaw, 0.12); settled(w, w.inside); }
    if (zone.now < w.until || w.inside) return;
    // Before choosing: the dog may choose to lie down right here.
    e.doing = null; choose(zone, day, w, wallMs); w.best = Infinity; w.bestAt = zone.now;
    if (!w.to) return;
  }
  if (e.doing) e.doing = null;
  const to = w.via[0] ?? w.to!, d = Math.hypot(to.x - e.move.x, to.z - e.move.z), step = (w.pace * TICK_MS) / 1000;
  if (d < w.best - 0.1) { w.best = d; w.bestAt = zone.now; }
  if (d <= Math.max(step, 0.25)) { if (w.via.length > 0) { w.via.shift(); w.best = Infinity; w.bestAt = zone.now; return; } arrive(zone, day, w, true); return; }
  if (zone.now - w.bestAt > STUCK_MS * (w.kind === 'errand' ? 3 : 1)) { w.via = []; arrive(zone, day, w, false); return; }
  // Between the doors of a house in a straight line; through the streets as the streets go; the watch and the children as it comes.
  const { x, z } = e.move; let gx = 0, gz = 0;
  const next = w.kind === 'errand' && !(w.at?.via && w.via.length < w.at.via.length) && !leaving(w) ? nextStep(x, z, to.x, to.z) : null, aim = next ?? to;
  if (w.kind === 'errand') { const l = Math.hypot(aim.x - x, aim.z - z) || 1; gx = (aim.x - x) / l; gz = (aim.z - z) / l; } else { const dir = steerToward(zone.collision, x, z, to.x, to.z, BODY_R, w.side); w.side = dir.side; gx = dir.x; gz = dir.z; }
  if (gx === 0 && gz === 0) { e.spd = 0; return; }
  e.move.x += gx * step; e.move.z += gz * step; e.move.y = zone.collision.height(e.move.x, e.move.z); e.spd = w.pace;
  turn(e, Math.atan2(gx, gz), 0.3);
}
/** Still on the way out of the house one was in: two points of it, then the street. */
const leaving = (w: Walker): boolean => w.via.length > (w.at?.via?.length ?? 0);

/** Somebody worth running after, near enough. */
function hero(zone: Zone, w: Walker, m: number): PlayerEntity | null {
  if (w.after !== null) { const p = zone.players.get(w.after); if (p && p.state !== 'dead' && zone.now < w.tired && Math.hypot(p.move.x - w.e.move.x, p.move.z - w.e.move.z) < m * 2 && Math.hypot(p.move.x - TOWN.x, p.move.z - TOWN.z) < TOWN.safe) return p; w.after = null; w.tired = zone.now + RESTS_MS; return null; }
  if (zone.now < w.tired) return null;
  const p = whoIsBy(zone, w.e, m);
  // The dog is not proud: whoever stands still for a moment will do.
  if (!p || (w.kind === 'dog' ? p.spd > 0.5 : p.tales.done.length < HERO_DEEDS)) return null;
  w.after = p.id; w.tired = zone.now + FOLLOWS_MS;
  return p;
}
function choose(zone: Zone, day: ValeDay, w: Walker, wallMs: number): void {
  if (w.round) { w.at = null; const [x, z] = w.round[w.i]!; w.to = { x: x + (w.e.id % 2) * 0.9, z }; return; }
  if (w.kind === 'dog') {
    // At somebody's heel, or a child's; at night before the door of the inn, where it smells of stew.
    const p = hero(zone, w, 5), lead = p ?? (isDark() ? null : day.walkers.find((o) => o.kind === 'child')!.e), inn = day.errands.find((q) => q.via && !q.home)?.via?.[0];
    if (!lead) { w.at = null; if (inn && Math.hypot(inn.x - w.e.move.x, inn.z - w.e.move.z) > 2.5) w.to = { x: inn.x + 1.4, z: inn.z + 0.6 }; else { w.e.doing = 'sleep'; w.until = zone.now + 20_000; } return; }
    const d = Math.hypot(lead.move.x - w.e.move.x, lead.move.z - w.e.move.z);
    if (d < 2.4) { w.e.doing = lead.spd > 0.3 ? null : day.rng() < 0.4 ? 'watch' : 'sleep'; w.until = zone.now + 700; turn(w.e, Math.atan2(lead.move.x - w.e.move.x, lead.move.z - w.e.move.z), 0.5); return; }
    w.pace = d > 6 ? 5.2 : 3.4; w.to = { x: lead.move.x - ((lead.move.x - w.e.move.x) / d) * 1.7, z: lead.move.z - ((lead.move.z - w.e.move.z) / d) * 1.7 };
    return;
  }
  if (w.kind === 'child') {
    // Round the fountain after the first of them, who goes where he likes, or after somebody whose name they know.
    const lead = day.walkers.find((o) => o.kind === 'child')!, a = day.rng() * 6.283, r = 4 + day.rng() * 9, p = lead === w ? hero(zone, w, 9) : null; w.at = null;
    w.to = p ? { x: p.move.x + Math.sin(a) * 2.2, z: p.move.z + Math.cos(a) * 2.2 } : lead === w ? { x: TOWN.x + Math.sin(a) * r, z: TOWN.z + Math.cos(a) * r } : { x: lead.e.move.x + (day.rng() - 0.5) * 2, z: lead.e.move.z + (day.rng() - 0.5) * 2 };
    return;
  }
  const hour = partOfDay(dayShare(wallMs)), taken = new Set(day.walkers.map((o) => o.at)), often = (q: Errand): number => (hour === 'night' ? q.night ?? 0.2 : q[hour]); let sum = 0;
  for (const q of day.errands) if (!taken.has(q)) sum += often(q);
  let roll = day.rng() * sum;
  for (const q of day.errands) if (!taken.has(q) && (roll -= often(q)) <= 0) { go(w, zone, q); return; }
  w.until = zone.now + 2000;
}

function arrive(zone: Zone, day: ValeDay, w: Walker, there: boolean): void {
  w.to = null; w.e.spd = 0;
  if (w.round) { if (w.round.length > 14) { if (w.i + w.dir < 0 || w.i + w.dir >= w.round.length) { w.dir = w.dir === 1 ? -1 : 1; w.until = zone.now + 15_000; } w.i += w.dir; } else { w.i = (w.i + 1) % w.round.length; w.until = zone.now + (w.i % 3 === 0 ? 4000 : 0); w.e.doing = w.i % 3 === 0 ? 'watch' : null; } return; }
  if (w.kind === 'dog') { w.until = zone.now + 150; return; }
  if (w.kind === 'child') { w.until = zone.now + (day.rng() < 0.75 ? 0 : 2500); w.e.doing = w.until > zone.now ? 'play' : null; return; }
  if (!there) { if (!w.at?.via) w.at = null; w.until = zone.now + 300; if (w.at) seatNear(zone, w); return; }
  if (w.at === w.door && isDark()) { w.inside = true; settled(w, true); return; }
  w.until = zone.now + 8000 + day.rng() * 16_000;
}
/** Stuck in a doorway, which should not happen: before the door again, rather than in the wall. */
function seatNear(zone: Zone, w: Walker): void { const q = w.at!.via![0]!; w.e.move.x = q.x; w.e.move.z = q.z; w.at = null; zone.grid.update(w.e); }

/** Two whose ways cross stop for a word, face to face. */
function meet(zone: Zone, day: ValeDay): void {
  const afoot = day.walkers.filter((w) => w.kind === 'errand' && w.to && w.via.length <= (w.at?.via?.length ?? 0) && zone.now > w.met + MEETS_AGAIN_MS && w.e.spd > 0);
  for (const [i, a] of afoot.entries()) for (const b of afoot.slice(i + 1)) {
    const d = Math.hypot(a.e.move.x - b.e.move.x, a.e.move.z - b.e.move.z);
    if (d > MEETS_M || d < 0.5 || a.met > zone.now || b.met > zone.now) continue;
    for (const [w, o] of [[a, b], [b, a]] as const) { w.met = zone.now + MEETS_MS; w.e.move.yaw = Math.atan2(o.e.move.x - w.e.move.x, o.e.move.z - w.e.move.z); w.e.spd = 0; w.e.doing = 'talk'; }
  }
}

const say = (zone: Zone, e: NpcEntity, text: string): void => emitAt(zone, { e: 'say', id: e.id, text, aside: true }, e.move.x, e.move.z);

/** One voice at a time: a greeting, a word about what somebody has done, or two of them among themselves. */
function speak(zone: Zone, day: ValeDay): void {
  if (day.answer && zone.now >= day.answer.at) { say(zone, day.answer.e, day.answer.text); day.answer = null; }
  if (zone.now < day.talkAt || day.answer) return;
  for (const p of zone.players.values()) {
    if (p.state === 'dead' || p.self.combat) continue;
    let mind = day.told.get(p); if (!mind) day.told.set(p, mind = { at: zone.now + 6000, tale: null, greeted: new Map(), noticed: 0 });
    if (zone.now < mind.at) continue;
    const by = zone.grid.query(p.move.x, p.move.z, HEARD_M, near).filter((o): o is NpcEntity => o.kind === 'npc' && (o.role === 'villager' || o.role === 'guard') && o.wire.d !== 'folk_child' && o.wire.d !== 'hound').sort((a, b) => far(a, p) - far(b, p));
    const first = by[0]; if (!first) continue;
    let deed: string | null = null, line = ''; for (const [tale, text] of GOSSIP) if (p.tales.done.includes(tale)) { deed = tale; line = text; }
    const seen = zone.now > mind.noticed && far(first, p) < 7 ? notice(p) : null;
    if (deed && deed !== mind.tale && by.length > 1) { mind.tale = deed; say(zone, first, line.replace('$', p.name)); }
    else if (seen) { mind.noticed = zone.now + GREETS_AGAIN_MS; const lines = NOTICED[seen]; say(zone, first, lines[Math.floor(day.rng() * lines.length)]!); }
    else if (far(first, p) < GREETS_M && zone.now > (mind.greeted.get(first.id) ?? 0)) { mind.greeted.set(first.id, zone.now + GREETS_AGAIN_MS); say(zone, first, GREETINGS[Math.floor(day.rng() * GREETINGS.length)]!); }
    else {
      const two = by.find((a) => by.some((b) => b !== a && far(a, b) < 5)), other = two && by.find((b) => b !== two && far(two, b) < 5);
      if (!two || !other || day.rng() < 0.5) continue;
      const talk = day.walkers.some((w) => w.e === two && w.at?.via && !w.at.home && !w.to) ? INN_TALK : SMALL_TALK, [a, b] = talk[Math.floor(day.rng() * talk.length)]!;
      say(zone, two, a); day.answer = { e: other, text: b, at: zone.now + 2600 };
    }
    mind.at = zone.now + 14_000; day.talkAt = zone.now + SOMEBODY_SPEAKS_MS;
    return;
  }
}
const far = (a: Entity, b: Entity): number => Math.hypot(a.move.x - b.move.x, a.move.z - b.move.z);
/** What there is to say about somebody by looking at him, the most urgent first; null: a person like any other. */
function notice(p: PlayerEntity): Notice | null {
  const worn = Object.values(p.inv.gear).filter((i) => i !== null && i !== undefined), fine = worn.filter((i) => i.rarity === 'rare' || i.rarity === 'epic' || i.rarity === 'legendary');
  if (p.hp < p.stats.maxHp * 0.45) return 'hurt';
  if (p.move.mode) return 'mounted';
  if (isDark()) return 'night';
  if (fine.length >= 5) return 'whole';
  if (fine.some((i) => i.slot === 'mainhand')) return 'weapon';
  if (p.level >= 14) return 'far';
  return p.level >= 3 && worn.length < 3 ? 'bare' : null;
}
