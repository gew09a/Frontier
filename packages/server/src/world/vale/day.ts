import { AFAR_M, CHILDREN, ERRANDS, GOSSIP, GREETINGS, INN_TALK, LAMPLIGHTER, LAMPLIGHTERS, NOTICED, SMALL_TALK, TOWN, TOWNSPEOPLE, TRADES, VALE_ROADS, WATCH_ROUNDS, dayShare, housefolk, indoors, mulberry32, partOfDay, resolveCollisions, type Errand, type ValePersonId } from '@frontier/shared';
import { isClear, steerToward } from '../../sim/ai/steering.ts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, type Zone } from '../../sim/zone.ts';
import { newVoices, speak, type Lines, type Voices } from '../day/voices.ts';
import { advance, meet, newWalker, pickErrand, setOut, stride, talking, turnTo, whoIsBy, type Walker as Goer } from '../day/walkers.ts';
import { isDark } from './night.ts';
import { larkwell, learnWay } from './ways.ts';

/**
 * The people of the vale have a day. Those with a name do what they do at their posts and look up when somebody
 * comes; others go about their errands by the hour, along the streets, and stop for a word when they meet;
 * children run, and after whoever has done something; the watch walks its rounds; a carter is on the road between the
 * gates; in the villages every open house has somebody in it; a dog belongs to nobody. After dark some sit at the inn and the rest at home. What one has done gets talked about.
 * Nobody here can be hurt or be in the way, so nothing of this touches the rules.
 */
interface Walker extends Goer {
  kind: 'errand' | 'child' | 'round' | 'dog' | 'home'; side: number; /** All the places in his house, for whoever does not leave it. */ own: readonly Errand[];
  round: readonly (readonly [x: number, z: number])[] | null; i: number; dir: 1 | -1;
  /** Where they sleep, or their seat at the inn; null for whoever is out all night. And whether they are there, after dark. */
  door: Errand | null; inside: boolean;
  /** Out when the others go in, and home by day. */ owl: boolean;
  /** The dog, and the children: somebody worth following, and until when. */ after: number | null; tired: number;
}
export interface ValeDay extends Voices { errands: readonly Errand[]; walkers: Walker[]; posts: { e: NpcEntity; yaw: number }[]; rng: () => number }

const BODY_R = 0.42, STUCK_MS = 2500;
/** Whoever comes this close is looked at. */
const LOOKS_UP_M = 4.2;
/** Whoever has done this much is worth running after; and for how long. */
const HERO_DEEDS = 4, FOLLOWS_MS = 40_000, RESTS_MS = 90_000;
const LINES: Lines = { greetings: GREETINGS, talk: SMALL_TALK, noticed: NOTICED, gossip: GOSSIP, own: { [LAMPLIGHTER]: LAMPLIGHTERS } };

export function settleDay(zone: Zone): ValeDay {
  const rng = mulberry32(8127), walkers: Walker[] = [], posts: ValeDay['posts'] = [];
  // Written down by hand, a step from the door; nobody starts with a shoulder in the wall.
  const { inn, work, homes } = indoors(), errands = [...ERRANDS.map((q) => { const at = resolveCollisions(zone.collision, q.x, q.z, 0.6); return { ...q, x: at.x, z: at.z }; }), ...inn, ...work, ...homes];
  const walker = (body: string, role: 'villager' | 'guard', x: number, z: number, o: Partial<Walker>): void => {
    const at = resolveCollisions(zone.collision, x, z, 0.5), e = createNpc(zone.nextId(), role, body === 'folk_child' ? 'Child' : body === 'hound' ? 'Turnip' : role === 'guard' ? 'Town Guard' : o.owl ? LAMPLIGHTER : 'Villager', null, at.x, at.z, rng() * 6.283, zone.collision, { body });
    addEntity(zone, e);
    walkers.push({ ...newWalker(e, 1.15 + rng() * 0.5), kind: 'errand', side: 0, own: [], round: null, i: 0, dir: 1, door: null, inside: false, owl: false, after: null, tired: 0, ...o });
  };
  // The inn is full at night, and everybody else is at home; two are out whatever the hour, and nobody asks why.
  const beds = [...inn, ...homes], street = errands.filter((q) => !q.via);
  for (const [i, body] of TOWNSPEOPLE.entries()) { const at = street[Math.floor(rng() * street.length)]!; walker(body, 'villager', at.x, at.z, { until: rng() * 9000, door: beds[i] ?? null }); }
  for (let i = 0; i < CHILDREN; i++) walker('folk_child', 'villager', TOWN.x - 6.4 + i * 1.3, TOWN.z + 9.5, { kind: 'child', pace: 3.3 - i * 0.12, door: homes[homes.length - 1 - i] ?? null });
  walker('hound', 'villager', TOWN.x - 2, TOWN.z + 6, { kind: 'dog', pace: 3.6 });
  for (const [k, round] of WATCH_ROUNDS.entries()) for (let i = 0; i < 2; i++) walker('guard', 'guard', round[0]![0] + i * 1.1, round[0]![1], { kind: 'round', pace: 1.45, round, i: 1, until: i * 900 + k });
  // From the west gate to the east one and back, with whatever he carries.
  const from = (x: number) => VALE_ROADS.find((r) => Math.hypot(r.points[0]!.x - TOWN.x - x, r.points[0]!.z - TOWN.z) < 3)?.points ?? [];
  const road = from(-12).slice(0, 26).reverse().concat(from(12).slice(0, 26)).filter((_, i) => i % 3 === 0).map((p) => [p.x, p.z] as const);
  walker('folk_carter', 'villager', road[0]![0], road[0]![1], { kind: 'round', pace: 1.9, round: road, i: 1 });
  // The lamps outside: from either gate along the road, a step beside the middle of it, to the lake and to the farms.
  for (const [i, [gate, turn]] of ([[-12, [-86, 106]], [12, [150, 102]]] as const).entries()) {
    const way = from(gate), near = (l: readonly { x: number; z: number }[]): number => l.reduce((b, p, k) => (Math.hypot(p.x - turn[0], p.z - turn[1]) < Math.hypot(l[b]!.x - turn[0], l[b]!.z - turn[1]) ? k : b), 0), branch = VALE_ROADS.find((r) => Math.hypot(r.points[0]!.x - turn[0], r.points[0]!.z - turn[1]) < 4)?.points ?? [];
    const points = [...way.slice(0, near(way) + 1), ...branch], round = points.flatMap((p, k): (readonly [number, number])[] => { const q = points[k + 1]; if (!q || Math.hypot(p.x - TOWN.x, p.z - TOWN.z) < 40) return []; const l = Math.hypot(q.x - p.x, q.z - p.z) || 1, x = p.x + (q.z - p.z) / l, z = p.z - (q.x - p.x) / l; return [isClear(zone.collision, x, z, BODY_R) ? [x, z] : [p.x, p.z]]; });
    walker('elder', 'villager', round[0]![0], round[0]![1], { kind: 'round', pace: 1.3, round, i: 1, owl: true, door: homes[inn.length + i] ?? null });
  }
  for (const { body, places } of housefolk()) { const [at] = places as [Errand]; walker(body, 'villager', at.x, at.z, { kind: 'home', own: places, at, door: places.find((q) => q.doing === 'seated') ?? at, until: rng() * 9000 }); walkers.at(-1)!.e.doing = at.doing; }
  for (const e of zone.npcs.values()) if (e.role === 'person' && e.person && TRADES[e.person.id as ValePersonId]) { e.doing = TRADES[e.person.id as ValePersonId]!; posts.push({ e, yaw: e.move.yaw }); }
  // The first way asks for every square of the town whether one can stand there, and the others only use that: now, and not in the tick in which somebody arrives.
  learnWay(TOWN.x, TOWN.z);
  return { errands, walkers, posts, rng, ...newVoices() };
}

/** Zone system part, after the vale's own. Only what somebody could see moves. */
export function runDay(zone: Zone, day: ValeDay, wallMs: number): void {
  if (zone.tick % 4 === 0) for (const q of day.posts) {
    const p = whoIsBy(zone, q.e, LOOKS_UP_M), trade = TRADES[q.e.person!.id as ValePersonId]!;
    q.e.doing = p ? null : trade; turnTo(q.e, p ? Math.atan2(p.move.x - q.e.move.x, p.move.z - q.e.move.z) : q.yaw, 0.35);
  }
  const night = isDark();
  // One way a tick, in the first seconds: after that everybody knows the town.
  if (zone.now < 60_000) for (const q of day.errands) if (learnWay((q.via?.[0] ?? q).x, (q.via?.[0] ?? q).z)) break;
  for (const w of day.walkers) {
    const watched = whoIsBy(zone, w.e, AFAR_M) !== null;
    // Nobody sees him come or go: he is there when one looks again.
    if (w.owl) { if (w.door && night === w.inside && !watched) { if (night) { const [x, z] = w.round![0]!; w.inside = false; w.at = w.to = null; w.i = 1; w.until = 0; w.e.doing = null; w.e.move.x = x; w.e.move.z = z; w.e.move.y = zone.collision.height(x, z); zone.grid.update(w.e); } else seat(zone, w); } } else if (w.door && night !== w.inside && (zone.tick + w.e.id) % 40 === 0) {
      if (!night) { w.inside = false; w.until = zone.now + day.rng() * 25_000; } else if (!watched) seat(zone, w); else if (w.to === null && w.at !== w.door && day.rng() < 0.3) { w.until = 0; setOut(w, zone.now, w.door); }
    }
    if (watched) walk(zone, day, w, wallMs);
  }
  if (zone.tick % 10 === 0) {
    meet(zone.now, day.walkers.filter((w) => w.kind === 'errand'));
    speak(zone, day, LINES, day.rng, zone.players.values(), (e) => (day.walkers.some((w) => w.e === e && !w.to && w.at && indoors().inn.includes(w.at)) ? INN_TALK : SMALL_TALK));
  }
}

/** Nobody was looking: he is where he would be by now. */
function seat(zone: Zone, w: Walker): void {
  const d = w.door!; w.e.move.x = d.x; w.e.move.z = d.z; w.e.move.y = zone.collision.height(d.x, d.z); w.e.move.yaw = d.yaw; zone.grid.update(w.e);
  w.to = null; w.via = []; w.at = d; w.inside = true; settled(w, true);
}
/** At home in the evening one sits, on a chair if there is one. Whoever sits stays seated for company. */
function settled(w: Walker, night: boolean): void { w.e.spd = 0; w.e.doing = night && w.at?.home && w.at.doing !== 'seated' ? 'sit' : w.at?.doing ?? null; }

function walk(zone: Zone, day: ValeDay, w: Walker, wallMs: number): void {
  const { e } = w;
  if (e.role === 'guard' && zone.now < e.lastCombatAt + 2500) { e.spd = 0; return; }
  if (talking(w, zone.now)) { w.bestAt = zone.now; return; }
  if (!w.to) {
    e.spd = 0;
    const p = w.kind === 'child' || w.kind === 'dog' || w.at?.doing === 'seated' ? null : whoIsBy(zone, e, 2.6);
    if (p) { turnTo(e, Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z), 0.12); e.doing = null; w.until = Math.max(w.until, zone.now + 1200); } else if (w.at && zone.now >= w.met) { turnTo(e, w.at.yaw, 0.12); settled(w, w.inside); }
    if (zone.now < w.until || w.inside) return;
    // Before choosing: the dog may choose to lie down right here.
    e.doing = null; choose(zone, day, w, wallMs); w.best = Infinity; w.bestAt = zone.now;
    if (!w.to) return;
  }
  if (w.kind === 'errand' || w.kind === 'home') { const how = stride(zone, w, larkwell()); if (how !== 'on') { if (how === 'stuck') w.via = []; arrive(zone, day, w, how === 'there'); } return; }
  // The watch, the children and the dog as it comes.
  const to = w.to!, d = Math.hypot(to.x - e.move.x, to.z - e.move.z);
  if (e.doing) e.doing = null;
  if (d < w.best - 0.1) { w.best = d; w.bestAt = zone.now; }
  if (d <= 0.25 || zone.now - w.bestAt > STUCK_MS) { arrive(zone, day, w, d < 1.2); return; }
  const dir = steerToward(zone.collision, e.move.x, e.move.z, to.x, to.z, BODY_R, w.side);
  w.side = dir.side; advance(zone, w, dir.x, dir.z);
}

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
/** At somebody's heel, on the side one comes from, or as near to that side as there is room: with the fountain in between that place was in the water, and the dog went round and round it. */
function heel(zone: Zone, by: { x: number; z: number }, from: number): { x: number; z: number } {
  for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI]) { const x = by.x + Math.sin(from + off) * 1.7, z = by.z + Math.cos(from + off) * 1.7; if (isClear(zone.collision, x, z, BODY_R)) return { x, z }; }
  return { x: by.x, z: by.z };
}
function choose(zone: Zone, day: ValeDay, w: Walker, wallMs: number): void {
  if (w.round) { w.at = null; const [x, z] = w.round[w.i]!; w.to = { x: x + (w.e.id % 2) * 0.9, z }; return; }
  if (w.kind === 'home') { const all = w.own.filter((q) => q !== w.at), q = all[Math.floor(day.rng() * all.length)]; if (q) setOut(w, zone.now, q); else w.until = zone.now + 20_000; return; }
  if (w.kind === 'dog') {
    // At somebody's heel, or a child's; at night before the door of the inn, where it smells of stew.
    const p = hero(zone, w, 5), lead = p ?? (isDark() ? null : day.walkers.find((o) => o.kind === 'child')!.e), inn = day.errands.find((q) => q.via && !q.home)?.via?.[0];
    if (!lead) { w.at = null; if (inn && Math.hypot(inn.x - w.e.move.x, inn.z - w.e.move.z) > 2.5) w.to = { x: inn.x + 1.4, z: inn.z + 0.6 }; else { w.e.doing = 'sleep'; w.until = zone.now + 20_000; } return; }
    const d = Math.hypot(lead.move.x - w.e.move.x, lead.move.z - w.e.move.z);
    if (d < 2.4) { w.e.doing = lead.spd > 0.3 ? null : day.rng() < 0.4 ? 'watch' : 'sleep'; w.until = zone.now + 700; turnTo(w.e, Math.atan2(lead.move.x - w.e.move.x, lead.move.z - w.e.move.z), 0.5); return; }
    w.pace = d > 6 ? 5.2 : 3.4; w.to = heel(zone, lead.move, Math.atan2(w.e.move.x - lead.move.x, w.e.move.z - lead.move.z));
    return;
  }
  if (w.kind === 'child') {
    // Round the fountain after the first of them, who goes where he likes, or after somebody whose name they know.
    const lead = day.walkers.find((o) => o.kind === 'child')!, a = day.rng() * 6.283, r = 4 + day.rng() * 9, p = lead === w ? hero(zone, w, 9) : null; w.at = null;
    w.to = p ? { x: p.move.x + Math.sin(a) * 2.2, z: p.move.z + Math.cos(a) * 2.2 } : lead === w ? { x: TOWN.x + Math.sin(a) * r, z: TOWN.z + Math.cos(a) * r } : { x: lead.e.move.x + (day.rng() - 0.5) * 2, z: lead.e.move.z + (day.rng() - 0.5) * 2 };
    return;
  }
  const hour = partOfDay(dayShare(wallMs)), q = pickErrand(day.errands, day.walkers, (o) => (hour === 'night' ? o.night ?? 0.2 : o[hour]), day.rng);
  if (q) setOut(w, zone.now, q); else w.until = zone.now + 2000;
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
