import { performance } from 'node:perf_hooks';
import { AFAR_M, BOOKS, CELL_M, COUNTRY_GREETINGS, ROAD_GREETINGS, ROAD_NOTICED, ROAD_TALK, TRADE_OF, dayShare, hubErrands, hubFolk, partOfDay, planOf, resolveCollisions, type Errand, type HubPerson, type HubPlan, type RegionId } from '@frontier/shared';
import { isClear } from '../../sim/ai/steering.ts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { stir, type CellFigure } from '../../sim/regions.ts';
import { removeEntity, type Zone } from '../../sim/zone.ts';
import { createStreets, type Streets } from '../day/streets.ts';
import { newVoices, speak, type Lines, type Voices } from '../day/voices.ts';
import { meet, newWalker, pickErrand, setOut, stride, talking, turnTo, whoIsBy, type Walker } from '../day/walkers.ts';
import { isDark, wallClock } from '../vale/night.ts';

/**
 * Every town of the continent has a day: people come out of their doors in the morning, go about what there is to do in a town
 * like theirs (shared/realm/day.ts), stop for a word when they meet, sit round the fire or before the inn in the evening, and
 * after dark most doors are shut behind them. Those with a name do their work and look up when somebody comes.
 *
 * They live by cells like everybody else out here: a figure belongs to the cell his door is in. Where nobody is, nobody walks.
 */
interface Folk extends Walker { who: HubPerson; home: Errand | null }
interface Town extends Voices {
  hub: HubPlan; region: RegionId; streets: Streets; errands: readonly Errand[]; homes: readonly Errand[]; who: readonly HubPerson[]; lines: Lines;
  folk: Map<number, Folk>; /** Behind their doors until morning, by key. */ asleep: Set<string>;
  /** Places there is no way to from the middle of the town. */ lost: Set<Errand>;
  /** A spot that belongs to most of the town: whatever has a way to it has a way to everywhere. Null: not found yet. */ heart: { x: number; z: number } | null; /** Which of them is being tried. */ trying: number;
  /** Those that have been moved off whatever stands there. */ clear: Set<Errand>;
  /** Which way is being learned just now. */ learning: number;
  /** Since when nobody has been near. */ quietSince: number;
}
/** From this far away one can see somebody walk. */
const SEEN_M = AFAR_M;
/** Milliseconds of a tick for learning one's way about, for one town, and how many squares are looked at between two looks at the clock. */
const STUDY_MS = 0.6, SQUARES = 60;
/** The same until they know the first few: before that nobody can go anywhere, and somebody is looking at them. */
const AT_FIRST_MS = 2.5, FIRST_WAYS = 5;
/** All the ways through a town take ten megabytes and more, and there are more than fifty towns: where nobody has been for so long, they are forgotten and learned again. */
const FORGETS_MS = 5 * 60_000;
/** In the morning so many doors open at a time, every so many ticks. */
const DOORS = 3, DOOR_TICKS = 70, BODY = 0.42, LOOKS_UP_M = 4.2;

const towns = new WeakMap<Zone, Map<string, Town>>();
/** The hubs as this world has them; whoever builds another one gets another list. */
const hubs = new WeakMap<Zone, readonly { id: string; region: RegionId; hub: HubPlan }[]>();
function hubsOf(zone: Zone): readonly { id: string; region: RegionId; hub: HubPlan }[] {
  let list = hubs.get(zone); if (!list) hubs.set(zone, list = BOOKS.flatMap((b) => [...planOf(b.id)!.places].flatMap(([id, p]) => (p.hub ? [{ id, region: b.id, hub: p.hub }] : []))));
  return list;
}

const streetsOf = (zone: Zone, hub: HubPlan): Streets => createStreets(Math.round(hub.square.x), Math.round(hub.square.z), Math.ceil(hub.r) + 8, (x, z) => isClear(zone.collision, x, z, BODY));
function townOf(zone: Zone, h: { id: string; region: RegionId; hub: HubPlan }): Town {
  let all = towns.get(zone); if (!all) towns.set(zone, all = new Map());
  let t = all.get(h.id);
  if (!t) {
    const { x, z } = h.hub.square, errands = hubErrands(h.hub).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    t = {
      ...newVoices(), hub: h.hub, region: h.region, errands, homes: errands.filter((q) => q.home), who: hubFolk(h.id, h.region, h.hub), folk: new Map(), asleep: new Set(), lost: new Set(), clear: new Set(), heart: null, trying: 0, learning: 0, quietSince: zone.now, streets: streetsOf(zone, h.hub),
      lines: { greetings: [...ROAD_GREETINGS, ...(COUNTRY_GREETINGS[h.region] ?? []), ...(COUNTRY_GREETINGS[h.region] ?? [])], talk: ROAD_TALK, noticed: ROAD_NOTICED, gossip: [] },
    };
    all.set(h.id, t);
  }
  return t;
}
/** Where he is first seen: at his door, or somewhere about the square. */
function startOf(t: Town, i: number): Errand { const w = t.who[i]!; return w.home !== null ? t.homes[w.home]! : t.errands[(i * 7) % t.errands.length]!; }

/** Asked by the realm's source of life (settle.ts) for every cell. */
export function folkIn(cx: number, cz: number, zone: Zone): CellFigure[] {
  const out: CellFigure[] = [], x0 = cx * CELL_M, z0 = cz * CELL_M;
  for (const h of hubsOf(zone)) {
    if (Math.abs(h.hub.square.x - x0) > h.hub.r + CELL_M * 2 || Math.abs(h.hub.square.z - z0) > h.hub.r + CELL_M * 2) continue;
    const t = townOf(zone, h);
    t.who.forEach((who, i) => {
      const s = startOf(t, i);
      if (s.x < x0 || s.x >= x0 + CELL_M || s.z < z0 || s.z >= z0 + CELL_M || t.asleep.has(who.key)) return;
      // Whoever comes into town at night finds most of them in bed already.
      if (isDark() && !who.owl && who.home !== null && ![...t.folk.values()].some((f) => f.who === who)) { t.asleep.add(who.key); return; }
      out.push({ key: who.key, make: (z) => {
        const at = resolveCollisions(z.collision, s.x, s.z, 0.5), e = createNpc(z.nextId(), 'villager', who.body === 'folk_child' ? 'Child' : 'Villager', null, at.x, at.z, s.yaw, z.collision, { body: who.body });
        t.folk.set(e.id, { ...newWalker(e, who.pace, z.now + 1500 + ((e.id * 977) % 9000)), who, home: who.home !== null ? t.homes[who.home]! : null });
        return e;
      } });
    });
  }
  return out;
}

const about: PlayerEntity[] = [];
/** Zone system part, called by the realm's own. */
export function runHubs(zone: Zone): void {
  const all = towns.get(zone);
  if (all) for (const t of all.values()) {
    about.length = 0;
    for (const p of zone.players.values()) if (Math.hypot(p.move.x - t.hub.square.x, p.move.z - t.hub.square.z) < t.hub.r + SEEN_M) about.push(p);
    if (about.length > 0) { t.quietSince = zone.now; live(zone, t); } else if ((t.learning > 0 || t.trying > 0) && zone.now - t.quietSince > FORGETS_MS) forgetWays(zone, t);
  }
  if (zone.tick % 4 === 1) for (const e of zone.npcs.values()) atWork(zone, e);
}

/** Whoever was on his way stops where he is, or he would look for it all over town at the first step. */
function forgetWays(zone: Zone, t: Town): void {
  t.streets = streetsOf(zone, t.hub); t.heart = null; t.trying = t.learning = 0;
  for (const [id, w] of t.folk) { if (!zone.npcs.has(id)) { t.folk.delete(id); continue; } w.to = null; w.via = []; w.at = null; w.until = 0; }
}

/** Those with a name, at their posts. */
function atWork(zone: Zone, e: NpcEntity): void {
  const d = e.person;
  if (!d || e.role !== 'person' || e.spd > 0 || e.town || e.hold || !d.id.includes(':')) return;
  const trade = TRADE_OF[d.look];
  if (!trade) return;
  const p = whoIsBy(zone, e, 60);
  if (!p) return;
  const close = Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < LOOKS_UP_M;
  e.doing = close ? null : trade;
  turnTo(e, close ? Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z) : d.yaw, 0.35);
}

function live(zone: Zone, t: Town): void {
  const night = isDark();
  // They get to know their town one way after the other. Until somebody knows the way he stays where he is.
  // First the trees have to stand: to ask for a square in a cell nobody has planted yet plants all of it, and that takes a tick of its own.
  if (t.learning < t.errands.length && (zone.land?.warm(t.hub.square.x, t.hub.square.z, t.hub.r + 10, zone.tick % 10 === 0 ? 1 : 0) ?? 0) === 0) {
    for (const end = performance.now() + (t.learning < FIRST_WAYS ? AT_FIRST_MS : STUDY_MS); t.learning < t.errands.length && performance.now() < end;) if (t.heart) learn(zone, t, t.heart); else findHeart(t);
  }
  if (!night && t.asleep.size > 0 && zone.tick % DOOR_TICKS === 0) {
    let n = 0; for (const key of t.asleep) { t.asleep.delete(key); if (++n >= DOORS) break; }
    stir(zone, t.hub.square.x, t.hub.square.z, t.hub.r);
  }
  for (const [id, w] of t.folk) {
    if (!zone.npcs.has(id)) { t.folk.delete(id); continue; }
    walk(zone, t, w, night);
  }
  if (zone.tick % 10 !== 0) return;
  meet(zone.now, [...t.folk.values()]);
  speak(zone, t, t.lines, zone.rng, about);
}

/** Where the waystone stands, where the dead wake up, before the first doors: one of them is on the square, and not in a corner of it. */
function findHeart(t: Town): void {
  const { stone, wake, square, doors } = t.hub, tries = [wake, { x: stone.x + Math.sin(stone.yaw) * 2, z: stone.z + Math.cos(stone.yaw) * 2 }, square, ...[...doors.values()].slice(0, 5)], q = tries[t.trying];
  if (q) { if (t.streets.study(q.x, q.z, SQUARES)) t.trying++; return; }
  t.heart = tries.reduce((a, b) => (t.streets.size(b.x, b.z) > t.streets.size(a.x, a.z) ? b : a));
}
/** One place more they know the way to. The plan says where the door is, the ground what stands in front of it, and whoever lies behind a garden wall is moved before it. */
function learn(zone: Zone, t: Town, heart: { x: number; z: number }): void {
  const q = t.errands[t.learning]!;
  if (t.lost.has(q)) { t.learning++; return; }
  if (!t.clear.has(q)) {
    const at = resolveCollisions(zone.collision, q.x, q.z, 0.5), out = t.streets.exit(at.x, at.z, heart.x, heart.z, 4);
    q.x = out?.x ?? at.x; q.z = out?.z ?? at.z; t.clear.add(q);
    // Nothing near it belongs to the town either.
    if (!t.streets.next(q.x, q.z, heart.x, heart.z)) { t.lost.add(q); t.learning++; return; }
  }
  if (t.streets.study(q.x, q.z, SQUARES)) t.learning++;
}

function walk(zone: Zone, t: Town, w: Folk, night: boolean): void {
  const { e } = w;
  if (talking(w, zone.now)) { w.bestAt = zone.now; return; }
  const bed = night && !w.who.owl ? w.home : null;
  if (!w.to) {
    e.spd = 0;
    const p = whoIsBy(zone, e, 2.6);
    if (p) { turnTo(e, Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z), 0.12); e.doing = null; w.until = Math.max(w.until, zone.now + 1200); } else if (w.at && zone.now >= w.met) { turnTo(e, w.at.yaw, 0.12); e.doing = w.at.doing; }
    if (bed && w.at !== bed) w.until = Math.min(w.until, zone.now + 9000);
    if (zone.now < w.until) return;
    const hour = night ? 'night' : partOfDay(dayShare(wallClock.now())), part = hour === 'night' ? 'late' : hour, knows = (q: Errand): boolean => t.streets.knows(q.x, q.z) && !t.lost.has(q);
    const next = bed ? (knows(bed) ? bed : null) : pickErrand(t.errands, [...t.folk.values()], (q) => (knows(q) ? (hour === 'night' ? q.night ?? (q.doing === 'talk' ? 0.4 : 0) : q[part]) : 0), zone.rng);
    if (!next) { w.until = zone.now + 3000; return; }
    setOut(w, zone.now, next);
  }
  const how = stride(zone, w, t.streets);
  if (how === 'on') return;
  e.spd = 0; w.to = null; w.via = [];
  // His own trouble, and nobody else's: the place stays on the list.
  if (how === 'stuck') { w.at = null; w.until = zone.now + 2500; return; }
  // The door is shut behind him until morning.
  if (bed && w.at === bed) { t.asleep.add(w.who.key); t.folk.delete(e.id); removeEntity(zone, e.id); return; }
  w.until = zone.now + 9000 + zone.rng() * 18_000;
}
/** For tests and measuring. */
export const townForTests = (zone: Zone, id: string): Town | undefined => towns.get(zone)?.get(id);
