import { regionAt, AT_HOME,
  ENEMIES, FINDS, fitsAlways, liesBelow, livesBelow, trueDx, VALE_STRAW, INVENTORY_SIZE, MAX_ACTIVE_TALES, roomTaken, PEOPLE, PLACES, TALES, closedDungeon, enderOf, goalClosed, goalCountOf, goalOpen, holdDef, holdOfGoal, isLastWord, isBehind, isMeant, isNext, mayOffer, isPast, isTaleReady, markOf, marksIn, placeReach, planOf, siteById, spotOf, taleGifts, talesOf, valeSpawns, valeThings, worldOf, zoneOfTale,
  type EnemyId, type InteractMeta, type PersonDef, type PersonId, type TaleAnswer, type TaleDef, type TaleGoal, type TaleOffer, type ThingId, type WireTale,
} from '@frontier/shared';
import { HERD_AT, NOW_AT } from './whereNow.ts';
import { FRONT_MATERIALS, frontNow, placeOfWar } from '@frontier/shared/frontline';
import { expectAt } from '../aldermark/ways.ts';
import { randomUUID } from 'node:crypto';
import { sendInventory } from '../../sim/combat/loot.ts';
import { nodesNear, hideOf, isGrown, valeStations, CRAFT_NODES, patternOf } from '@frontier/shared/crafts';
import { grantXp } from '../../sim/combat/progression.ts';

import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { forEach } from '../../sim/faults.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { hasWord } from '../finds/meet.ts';
import { teachFirst } from './training.ts';
import { learn as learnThere } from '../frontline/gear/did.ts';
import { reportActivity } from '../realm/activity.ts';

/** The quests of Briarvale and of all regions: who offers what to whom, what counts, and what it pays. Every rule is checked here, whatever the client shows. */

export interface TaleEntry { readonly id: string; readonly parts: readonly number[] }
/** Replaced, never mutated. Saved with the character in the same transaction as the items. */
export interface TaleLog {
  readonly active: readonly TaleEntry[]; readonly done: readonly string[];
  /** Work from a board, done a while ago: when it is posted again, as a date in ms. */
  readonly resting?: Readonly<Record<string, number>>;
}
export const NO_TALES: TaleLog = { active: [], done: [] };

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

export const findTale = (p: PlayerEntity, id: string): TaleEntry | undefined => p.tales.active.find((t) => t.id === id);
/** Somebody to go and see is all there is to it: then it is ready from the start. */
export const isReady = (t: TaleEntry): boolean => isTaleReady(TALES[t.id]!, t.parts);
/** Seconds until this work is posted again; 0 when it is there. */
const restsFor = (p: PlayerEntity, id: string): number => Math.max(0, Math.ceil(((p.tales.resting?.[id] ?? 0) - Date.now()) / 1000));

function replace(p: PlayerEntity, next: TaleEntry): void {
  p.tales = { ...p.tales, active: p.tales.active.map((t) => (t.id === next.id ? next : t)) };
}

/**
 * In the second world what lies in his stores counts for whoever asks for it, however he came by it: off a vein, off somebody's body, out of a chest. And
 * where it is handed over in the end, it no longer counts once he has made something of it, or he would be sent back with empty hands.
 */
export function countStores(p: PlayerEntity): void {
  for (const t of p.tales.active) {
    const d = TALES[t.id]!, takes = d.front?.takes; if (!d.goals.some((g) => g.t === 'gather')) continue;
    const parts = t.parts.map((n, i) => { const g = d.goals[i]!; if (g.t !== 'gather') return n; const has = stored(p, g); return takes ? has : goalOpen(d, t.parts, i) ? Math.max(n, has) : n; });
    if (parts.some((n, i) => n !== t.parts[i])) replace(p, { ...t, parts });
  }
}

/** One more toward goal `i`. */
export function advance(p: PlayerEntity, id: string, i: number): void {
  const t = findTale(p, id);
  if (t && goalOpen(TALES[id]!, t.parts, i)) replace(p, { ...t, parts: t.parts.map((n, k) => (k === i ? n + 1 : n)) });
}

/** Every goal of this kind that counts for this player right now. The log may change while one goes through it. */
export function openGoals<T extends TaleGoal['t']>(p: PlayerEntity, kind: T): { tale: TaleDef; i: number; goal: Extract<TaleGoal, { t: T }> }[] {
  const out: { tale: TaleDef; i: number; goal: Extract<TaleGoal, { t: T }> }[] = [];
  for (const t of p.tales.active) { const tale = TALES[t.id]!; tale.goals.forEach((goal, i) => { if (goal.t === kind && goalOpen(tale, t.parts, i)) out.push({ tale, i, goal: goal as Extract<TaleGoal, { t: T }> }); }); }
  return out;
}

// ── What counts ─────────────────────────────────────────────────────────────────

/** Unlucky so often in a row, and nothing is left to chance the next time. */
const PATIENCE = 4;
/** And so many of them an errand takes at the very most, a third more than on average: whoever has bad luck all along does not stand about until the next ones have come back. */
const atMost = (count: number, chance: number): number => Math.round((count / chance) * 1.3);
/** Per player and goal: missed in a row, and tried altogether since the errand began. */
const luck = new WeakMap<PlayerEntity, Map<string, { row: number; tries: number }>>();

/** Called for everybody with a share in the kill, their party included. */
export function creditTales(zone: Zone, p: PlayerEntity, e: EnemyEntity): void {
  if (isNamed(e.def.id)) { const all = slain.get(p) ?? new Set<EnemyId>(); slain.set(p, all.add(e.def.id)); }
  for (const { tale, i, goal } of openGoals(p, 'kill')) if (goal.enemies.includes(e.def.id) && isMeant(tale, e.def.id, e.level)) advance(p, tale.id, i);
  for (const { tale, i, goal } of openGoals(p, 'collect')) {
    if (!goal.from.includes(e.def.id) || !isMeant(tale, e.def.id, e.level)) continue;
    const all = luck.get(p) ?? new Map<string, { row: number; tries: number }>(), key = `${tale.id} ${i}`, had = all.get(key), have = findTale(p, tale.id)!.parts[i]!;
    // Nothing found yet, and yet something was once: that was another time.
    const l = had && (have > 0 || had.tries === had.row) ? had : { row: 0, tries: 0 }, found = l.row >= PATIENCE || atMost(goal.count, goal.chance) - l.tries <= goal.count - have || zone.rng() < goal.chance;
    all.set(key, { row: found ? 0 : l.row + 1, tries: l.tries + 1 }); luck.set(p, all);
    if (found) advance(p, tale.id, i);
  }
}

/**
 * What is used up when somebody has done it counts for his friends near by as well, as a kill does (party/credit.ts), or two would need twice as
 * much of it as one. But nobody decides for another: where one of several is enough, everybody has his own say.
 */
export const isShared = (g: TaleGoal): boolean => (g.t === 'use' || g.t === 'useOn') && g.or === undefined && g.mark === undefined;

/** The tale and goal this thing is for, if the player needs one more of it. */
export function taleForThing(p: PlayerEntity, thing: ThingId): { tale: TaleDef; i: number; defend: boolean } | null {
  for (const { tale, i, goal } of openGoals(p, 'use')) if (goal.thing === thing) return { tale, i, defend: false };
  for (const { tale, i, goal } of openGoals(p, 'defend')) if (goal.thing === thing) return { tale, i, defend: true };
  return null;
}

/** Somebody on the way has been spoken to. What they have to say, or null when it is not about any quest. */
export function creditTalk(p: PlayerEntity, who: PersonId): string | null {
  for (const { tale, i, goal } of openGoals(p, 'talk')) if (goal.who === who && !goal.say) { advance(p, tale.id, i); return goal.says ?? null; }
  return null;
}

/** What one can say to them, as far as quests are concerned. */
export const answersTo = (p: PlayerEntity, who: PersonId): TaleAnswer[] => openGoals(p, 'talk').flatMap(({ tale, i, goal }) => (goal.who === who && goal.say ? [{ tale: tale.id, goal: i, say: goal.say }] : []));
/** It has been said. What they say to that, or null when there was nothing of the kind to say. */
export function sayTo(p: PlayerEntity, who: PersonId, id: string, i: number): string | null {
  const said = openGoals(p, 'talk').find((o) => o.tale.id === id && o.i === i && o.goal.who === who && o.goal.say);
  if (!said) return null;
  advance(p, id, i);
  return said.goal.says ?? '';
}
/** Whoever is sent off by what one tells him has his say before he goes: a conversation ends when there is nobody left to have it with. */
const saying = new WeakMap<PlayerEntity, { who: PersonId; until: number }>();
export function hasHisSay(p: PlayerEntity, who: PersonId, text: string, now: number): void { saying.set(p, { who, until: now + 2500 + text.split(/\s+/).length * 330 }); }
/** Zone system. */
export function endSay(p: PlayerEntity, now: number): void { if ((saying.get(p)?.until ?? Infinity) <= now) saying.delete(p); }

/** Zone system, a few times a second: whoever stands where a quest wanted them has been there. */
export function creditPlaces(p: PlayerEntity): void {
  for (const { tale, i, goal } of openGoals(p, 'explore')) { const at = placeOfGoal(tale, goal); if (at && Math.hypot(at.x - p.move.x, at.z - p.move.z) <= at.r) advance(p, tale.id, i); }
  // Anywhere on its ground, the edge included. Holds are the war's to count (world/war/goals.ts).
  for (const { tale, i, goal } of openGoals(p, 'enter')) if ('area' in goal && placeReach(goal.area, p.move.x, p.move.z) <= 1) advance(p, tale.id, i);
}

// ── Offers ──────────────────────────────────────────────────────────────────────

/** Told to come back later rather than nothing at all, when it is only a level or two. */
const SOON_LEVELS = 2;

/** What this person has for this player, most urgent first. */
export function talesAt(p: PlayerEntity, who: PersonId): TaleOffer[] {
  const ready: TaleOffer[] = [], open: TaleOffer[] = [], active: TaleOffer[] = [], past: TaleOffer[] = [], later: TaleOffer[] = [];
  const full = roomTaken(p.tales.active, p.level) >= MAX_ACTIVE_TALES, noRoom = (t: TaleDef): boolean => full && !fitsAlways(t, p.tales.active.length), done = (a: string): boolean => p.tales.done.includes(a), has = (a: string): boolean => done(a) || !!findTale(p, a), may = AT_HOME ? null : mayOffer(p, p.classId, done, has, `${p.classId}|${p.tales.done.length}|${p.tales.active.map((t) => t.id).join()}`, p.front?.learned ?? undefined);
  for (const t of talesOf(who)) {
    const { id } = t, mine = findTale(p, id);
    if (mine) {
      if (enderOf(t, p.classId) === who && isReady(mine)) ready.push({ id, status: 'ready' });
      else if (t.giver === who || enderOf(t, p.classId) === who) active.push({ id, status: 'active' });
      continue;
    }
    if (t.giver !== who || (t.classId && t.classId !== p.classId) || done(id) || !isNext(t, done, p.level, has) || (may && !may(t)) || closedDungeon(t) || (t.rewards.learns && p.front?.learned?.includes(t.rewards.learns))) continue;
    const rest = t.repeat ? restsFor(p, id) : 0;
    if (rest > 0) later.push({ id, status: 'resting', waitSec: rest });
    else if (isPast(t, p.level, has) || isBehind(t, has, p.level)) past.push({ id, status: noRoom(t) ? 'full' : 'past' });
    else if (p.level >= t.minLevel) open.push({ id, status: noRoom(t) ? 'full' : 'available' });
    else if (p.level >= t.minLevel - SOON_LEVELS) later.push({ id, status: 'level' });
  }
  return [...ready, ...open, ...active, ...past, ...later];
}

export function taleMark(p: PlayerEntity, who: PersonId): InteractMeta['quest'] {
  const s = talesAt(p, who)[0]?.status;
  if (s === 'ready' || s === 'available') return s;
  // Somebody I was sent to on the way is as good as somebody who waits for me.
  if (hasWord(p, who)) return 'ready';
  if (openGoals(p, 'talk').some(({ goal }) => goal.who === who) || openGoals(p, 'escort').some(({ goal }) => goal.who === who)) return 'ready';
  return s === 'active' ? s : null;
}

/** Whether this has been decided, handed in already or not: `tale:wolves#home`. */
export function hasMark(p: PlayerEntity, mark: string): boolean {
  if (p.tales.done.includes(mark)) return true;
  const [id, m] = mark.split('#') as [string, string], mine = findTale(p, id);
  return mine !== undefined && marksIn(TALES[id]!, mine.parts).includes(m);
}
/** Decided, and seen through: whoever is spoken to does not vanish in the middle of the sentence, and whoever comes along is there on the way. */
function isSettled(p: PlayerEntity, mark: string): boolean {
  if (p.tales.done.includes(mark)) return true;
  const [id, m] = mark.split('#') as [string, string], t = TALES[id], mine = findTale(p, id);
  return t !== undefined && mine !== undefined && isTaleReady(t, mine.parts) && marksIn(t, mine.parts).includes(m);
}
/** Somebody who is only there for whom they concern (`PersonDef.seen`). Goes by what is settled, not by what has just been said; and nobody goes before one has handed it in, unless he went with somebody. */
export const isThereFor = (p: PlayerEntity, d: PersonDef): boolean => !d.seen || saying.get(p)?.who === d.id || (d.seen.by?.some((m) => isSettled(p, m)) ?? true) && !(d.seen.not?.some((m) => (d.seen!.atOnce ? isSettled(p, m) : p.tales.done.includes(m))) ?? false);

/** Those with a name of their own whom each has slain since he came in. */
const slain = new WeakMap<PlayerEntity, Set<EnemyId>>();
const isNamed = (id: EnemyId): boolean => ENEMIES[id].rank !== 'normal';
/** Whoever has met him on the way does not stand before an empty lair until the next one comes: it counts from the start. */
const isSeenTo = (p: PlayerEntity, t: TaleDef, g: TaleGoal): boolean => g.t === 'kill' && g.count === 1 && !t.repeat && !g.stage && g.enemies.some((id) => isNamed(id) && (slain.get(p)?.has(id) ?? false));
/** What is in the stores already need not be looked for. */
const stored = (p: PlayerEntity, g: TaleGoal): number => (g.t === 'gather' ? Math.min(g.count, g.of.reduce((n, m) => n + (p.inv.goods[m] ?? 0), 0)) : 0);
const startOf = (p: PlayerEntity, t: TaleDef): TaleEntry => ({ id: t.id, parts: t.goals.map((g) => (isSeenTo(p, t, g) ? 1 : stored(p, g))) });

/** Returns false if nothing came of it. */
export function acceptTale(p: PlayerEntity, who: PersonId, id: string): boolean {
  const offer = talesAt(p, who).find((o) => o.id === id);
  if (!offer) { refuse(p, 'Nobody here knows anything about that.'); return false; }
  if (offer.status !== 'available' && offer.status !== 'past') {
    refuse(p, offer.status === 'full' ? `You cannot follow more than ${MAX_ACTIVE_TALES} quests at once.` : offer.status === 'level' ? 'You are not experienced enough for that yet.' : offer.status === 'resting' ? 'That has only just been done. Come back later.' : 'You are already on that quest.');
    return false;
  }
  p.tales = { ...p.tales, active: [...p.tales.active, startOf(p, TALES[id]!)] };
  for (const g of TALES[id]!.goals) if (g.t === 'kill' && isSeenTo(p, TALES[id]!, g)) p.outbox.push({ t: 'notice', text: `${ENEMIES[g.enemies[0]!].name}: you have seen to that already.`, kind: 'info' });
  return true;
}

export function abandonTale(p: PlayerEntity, id: string): void {
  if (findTale(p, id)) p.tales = { ...p.tales, active: p.tales.active.filter((t) => t.id !== id) };
}

/** Paid and closed in one tick, so that both are saved together or not at all. */
export function finishTale(zone: Zone, p: PlayerEntity, who: PersonId, id: string, rewardChoice = 0): boolean {
  const mine = findTale(p, id), t = TALES[id];
  if (!mine || !t || !isReady(mine)) { refuse(p, 'That quest is not finished yet.'); return false; }
  const ender = enderOf(t, p.classId);
  if (ender !== who) { refuse(p, `${PEOPLE[ender].name} is waiting to hear about that.`); return false; }
  const takes = t.front?.takes, handed = takes ? handOver(p, takes) : {};
  if (!handed) { refuse(p, 'You do not have what was asked for any more.'); return false; }
  return payTale(zone, p, t, mine, rewardChoice, handed);
}
/** So many of these, out of the stores, most of what there is most of. Null: there are not enough. */
function handOver(p: PlayerEntity, { of, n }: { of: readonly string[]; n: number }): Record<string, number> | null {
  const out: Record<string, number> = {}; let left = n;
  for (const id of [...of].sort((a, b) => (p.inv.goods[b] ?? 0) - (p.inv.goods[a] ?? 0))) { const take = Math.min(left, p.inv.goods[id] ?? 0); if (take > 0) { out[id] = -take; left -= take; } }
  return left > 0 ? null : out;
}
/** What it is worth, and into the book with it. Nobody asks here whether it is done: `finishTale` does, and whoever pays because it can no longer be. */
export function payTale(zone: Zone, p: PlayerEntity, t: TaleDef, mine: TaleEntry, rewardChoice = 0, handed: Readonly<Record<string, number>> = {}): boolean {
  const { id } = t;
  // A number that names nothing is a client out of step. They get the first rather than nothing.
  const gifts = taleGifts(t, p.classId), gear = gifts[rewardChoice] ?? gifts[0] ?? null;
  // Checked first: a reward that does not fit would be gone for good.
  if (gear && p.inv.bag.length >= INVENTORY_SIZE) { refuse(p, 'Your bag is full. Make room for the reward first.'); return false; }
  const active = p.tales.active.filter((x) => x.id !== id);
  p.tales = t.repeat ? { ...p.tales, active, resting: { ...stillResting(p.tales), [id]: Date.now() + t.repeat * 60_000 } } : { ...p.tales, active, done: [...p.tales.done, id, ...marksIn(t, mine.parts).map((m) => markOf(t.id, m))] };
  const { xp, coins, goods } = t.rewards, item = gear ? { ...gear, uid: randomUUID() } : null, inv = changePurse(changePurse(p.inv, 0, handed), coins, goods);
  p.inv = item ? { ...inv, bag: [...inv.bag, item] } : inv;
  emitAt(zone, { e: 'loot', items: item ? [item] : [], coins, ...(goods ? { goods } : {}), from: 'quest' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
  grantXp(zone, p, xp, 'quest');
  if (t.rewards.lesson) teachFirst(zone, p);
  if (t.rewards.learns) learnThere(zone, p, t.rewards.learns);
  if (t.opens) expectAt(p, t.opens);
  reportActivity(zone, p, t);
  return true;
}
const stillResting = (log: TaleLog): Record<string, number> => Object.fromEntries(Object.entries(log.resting ?? {}).filter(([, at]) => at > Date.now()));

/** Dev: put a tale where a test needs it, as if everything before it had happened. */
export function setTale(p: PlayerEntity, id: string, state: 'done' | 'ready' | 'active', soFar: readonly number[] = []): boolean {
  const t = TALES[id];
  if (!t) return false;
  const before = new Set(p.tales.done), add = (x: TaleDef): void => { for (const a of x.after) if (!before.has(a)) { add(TALES[a]!); before.add(a); } };
  add(t);
  if (state === 'done') before.add(id); else before.delete(id);
  const rest = p.tales.active.filter((x) => x.id !== id && !before.has(x.id));
  p.tales = { done: [...before], active: state === 'done' ? rest : [...rest, state === 'active' ? { id, parts: t.goals.map((_, i) => soFar[i] ?? 0) } : { id, parts: t.goals.reduce<number[]>((parts, g, i) => { if (!isLastWord(g) && !goalClosed(t, parts, i)) parts[i] = goalCountOf(g); return parts; }, t.goals.map(() => 0)) }] };
  return true;
}

/** Dev: as if he had never heard of it. What came after it stays as it is. */
export function forgetTale(p: PlayerEntity, id: string): boolean {
  if (!TALES[id] || (!findTale(p, id) && !p.tales.done.includes(id) && !(p.tales.resting && id in p.tales.resting))) return false;
  const resting = Object.fromEntries(Object.entries(p.tales.resting ?? {}).filter(([k]) => k !== id));
  p.tales = { active: p.tales.active.filter((t) => t.id !== id), done: p.tales.done.filter((d) => d !== id && !d.startsWith(`${id}#`)), ...(Object.keys(resting).length > 0 ? { resting } : {}) };
  return true;
}

// ── Telling the client ──────────────────────────────────────────────────────────

type Place = WireTale['goals'][number];
/** So many places for one errand at most; the map would not get clearer with more. */
const PLACES_MOST = 4;
const round = (v: number): number => Math.round(v * 10) / 10;

const things = new Map<ThingId, readonly { x: number; z: number }[]>();
/** Where all the things of a kind lie, near or far. */
function thingsOf(t: TaleDef, thing: ThingId): readonly { x: number; z: number }[] {
  let list = things.get(thing);
  if (!list) things.set(thing, list = [...((t.region ? planOf(t.region)?.things : valeThings()) ?? []), ...liesBelow].filter((x) => x.id === thing).map((x) => ({ x: round(x.x), z: round(x.z) })));
  return list;
}
/** Somebody there is only one of. */
function lairOf(t: TaleDef, enemy: EnemyId): { x: number; z: number } | undefined {
  return t.region ? planOf(t.region)?.spawns.find((s) => s.enemy === enemy && s.named) ?? livesBelow.find((s) => s.enemy === enemy) : valeSpawns().find((s) => s.enemy === enemy);
}

/** Where a goal is that has one place only: a lair, a hill, the end of a walk, the way into a dungeon. */
function placeOfGoal(t: TaleDef, g: TaleGoal): Place | null {
  switch (g.t) {
    case 'talk': { const e = g.who ? PEOPLE[g.who] : null; return e ? { x: e.x, z: e.z, r: 4 } : null; }
    case 'explore': { const at = g.at && t.region ? spotOf(t.region, g.at) : PLACES[g.area]; return { x: Math.round(at.x), z: Math.round(at.z), r: g.r }; }
    case 'escort': { const e = PEOPLE[g.who]; return { x: e.x, z: e.z, r: 4 }; }
    case 'find': { const f = FINDS[g.id]; return f ? { x: Math.round(f.x), z: Math.round(f.z), r: 14 } : null; }
    case 'use': case 'defend': case 'make': case 'war': return null;
    case 'gather': { const a = PLACES[g.area]; return { x: Math.round(a.x), z: Math.round(a.z), r: Math.round(a.r * 0.85) }; }
    case 'hold': case 'enter': { const h = holdDef(holdOfGoal(g) ?? ''), a = 'area' in g ? PLACES[g.area] : null; return h ? { x: h.x, z: h.z, r: h.r } : a ? { x: Math.round(a.x), z: Math.round(a.z), r: Math.round(a.r * 0.85) } : null; }
    default: {
      const site = 'inside' in g && g.inside ? siteById(g.inside) : undefined, foes = g.t === 'collect' ? g.from : g.enemies, a = PLACES[g.area];
      if (site) return { x: Math.round(site.x), z: Math.round(site.z), r: 10 };
      if (ENEMIES[foes[0]!].still) { const s = VALE_STRAW.find((o) => o.classId === t.classId) ?? VALE_STRAW[0]!; return { x: Math.round(s.x), z: Math.round(s.z), r: 5 }; }
      const lair = g.t === 'kill' && g.count === 1 && ENEMIES[foes[0]!].rank !== 'normal' ? lairOf(t, foes[0]!) : undefined;
      return lair ? { x: Math.round(lair.x), z: Math.round(lair.z), r: 14 } : { x: Math.round(a.x), z: Math.round(a.z), r: Math.round(a.r * 0.85) };
    }
  }
}

/**
 * Whoever has come to the wood for six wolves and has four wants to know where the other two are: once one is there, the arrow goes
 * to the nearest that is still alive, and not to the middle of the wood, where it says "Right here" and nobody is.
 */
const OF_THEM_M = 12, OUTSIDE_M = 110;
function nextOfThem(zone: Zone, p: PlayerEntity, t: TaleDef, g: TaleGoal, at: Place): Place | null {
  const foes: readonly EnemyId[] | null = g.t === 'collect' ? g.from : g.t === 'kill' || g.t === 'useOn' ? g.enemies : null;
  if (!foes || (!zone.vale && !zone.front) || at.r < 20 || Math.hypot(p.move.x - at.x, p.move.z - at.z) > at.r + OF_THEM_M) return null;
  let best: EnemyEntity | null = null, least = Infinity;
  for (const e of zone.enemies.values()) {
    if (e.state === 'dead' || !foes.includes(e.def.id) || !isMeant(t, e.def.id, e.level)) continue;
    // Those of the place first; when none of them is left, the next one outside it. It counts just as well.
    const d = Math.hypot(e.home.x - p.move.x, e.home.z - p.move.z), d2 = Math.hypot(e.home.x - at.x, e.home.z - at.z) > at.r / 0.85 + OF_THEM_M ? d + OUTSIDE_M : d;
    if (d < OUTSIDE_M && d2 < least) { least = d2; best = e; }
  }
  // Where it belongs, not where it is just now: that would be news every second.
  return best && { x: Math.round(best.home.x), z: Math.round(best.home.z), r: OF_THEM_M };
}

/** Whoever is being walked home is where they are, and not where they set out from: there it said "Right here" all the way. In steps of three metres, or that would be news every second. */
function nowOf(zone: Zone, g: TaleGoal, from: { x: number; z: number }, p: PlayerEntity): Place | null {
  for (const f of NOW_AT) { const at = f(zone, g, from, p); if (at) return at; }
  if (g.t !== 'escort') return null;
  const w = zone.realm?.scenes.find((s) => s.goneAt === null && s.walker?.who === g.who)?.walker, e = w && zone.npcs.get(w.npc);
  return e ? { x: Math.round(e.move.x / 3) * 3, z: Math.round(e.move.z / 3) * 3, r: 6 } : null;
}
/** Where what somebody was sent to gather grows, or what has it on. Beyond a walk the place the quest names. */
const WALK_M = 240, FLOCK_M = 90;
const ANY_HIDE: readonly string[] = FRONT_MATERIALS.filter((m) => m.family === 'hide').map((m) => m.id);
/** `home`: whoever wants it. In the second world what lies on the way back to him comes first: from one to the next nearest a newcomer would dig himself into the country of the Vhar. */
export const HOMEWARD = 1.5;
function growing(zone: Zone, p: PlayerEntity, g: Extract<TaleGoal, { t: 'gather' }>, home: { x: number; z: number }): Place[] {
  const { x, z } = p.move, d = (o: { x: number; z: number }): number => Math.hypot(o.x - x, o.z - z), now = Date.now();
  // Meat is on whatever has a hide; and in the second world he is led to herds, not to what hunts them.
  const of = g.of.includes('game_meat') ? ANY_HIDE : g.of;
  if (of.some((m) => m.endsWith('_hide'))) {
    let best: EnemyEntity | null = null;
    for (const e of zone.enemies.values()) if (e.state !== 'dead' && (!zone.front || e.mild) && d(e.home) < FLOCK_M && of.includes(hideOf(e.def, e.level, zone.front ? regionAt(e.home.x, e.home.z) : null)?.id ?? '') && (!best || d(e.home) < d(best.home))) best = e;
    if (best) return [{ x: Math.round(best.home.x), z: Math.round(best.home.z), r: OF_THEM_M }];
    for (const f of HERD_AT) { const at = f(zone, of, x, z, FLOCK_M); if (at) return [at]; }
  } else {
    const near = nodesNear(zone.def.id, x, z, WALK_M).filter((n) => g.of.includes(n.material.id) && isGrown(p.crafts, n.id, now)), all = near.length && !zone.front ? near : [...CRAFT_NODES.filter((n) => n.zone === zone.def.id && g.of.includes(n.material.id) && isGrown(p.crafts, n.id, now)), ...near.filter((n) => n.tree)];
    const far = zone.front ? (o: { x: number; z: number }): number => d(o) + HOMEWARD * Math.hypot(o.x - home.x, o.z - home.z) : d;
    if (all.length) return [...all].sort((a, b) => far(a) - far(b)).slice(0, zone.front ? 1 : 3).map((n) => ({ x: round(n.x), z: round(n.z), r: 2.5 }));
  }
  const a = PLACES[g.area];
  return a ? [{ x: Math.round(a.x), z: Math.round(a.z), r: Math.round(a.r * 0.85) }] : [];
}
/** In the second world: he has or had an order for the camps or the captain of this place. */
const begunAt = (p: PlayerEntity, id: string): boolean => [...p.tales.active.map((t) => t.id as string), ...p.tales.done].some((t) => { const d = TALES[t]; return d?.front?.node === id && !d.front.board && d.goals.some((g) => g.t === 'war' && (g.act === 'camp' || g.act === 'captain')); });
/** Things somebody else has just used are not there; those nobody is near are, as far as anybody knows. */
function placesOf(zone: Zone, p: PlayerEntity, t: TaleEntry): Place[] {
  const def = TALES[t.id]!;
  if (isReady(t)) {
    const who = enderOf(def, p.classId);
    // In the other world: then the coach is the way to them.
    const e = worldOf(who) === zone.def.id ? PEOPLE[who] : zone.vale && zone.coach ? PEOPLE.bram : null;
    return e ? [{ x: e.x, z: e.z, r: 4 }] : [];
  }
  if (zone.def.id !== zoneOfTale(def)) return [];
  const out: Place[] = [], gone: { x: number; z: number }[] = [], d = (g: { x: number; z: number; r?: number }) => Math.max(0, Math.hypot(trueDx(p.move.x, g.x), g.z - p.move.z) - (g.r ?? 0));
  def.goals.forEach((g, i) => {
    if (!goalOpen(def, t.parts, i)) return;
    if (g.t === 'use' || g.t === 'defend') {
      if (gone.length === 0) for (const e of zone.npcs.values()) if (e.thing && e.state === 'dead') gone.push(e.move);
      for (const x of thingsOf(def, g.thing)) if (!gone.some((o) => Math.abs(o.x - x.x) < 0.3 && Math.abs(o.z - x.z) < 0.3)) out.push({ ...x, r: 2.5, g: i });
    } else if (g.t === 'make') { for (const s of zone.vale ? valeStations() : []) if (g.patterns.some((k) => patternOf(k)?.trade === s.trade)) out.push({ x: round(s.x), z: round(s.z), r: 2.5, g: i }); }
    else if (g.t === 'war') { const at = nowOf(zone, g, p.move, p) ?? placeOfWar(g, frontNow(), p.move, (id) => begunAt(p, id)); if (at) out.push({ ...at, g: i }); }
    else if (g.t === 'gather') out.push(...growing(zone, p, g, PEOPLE[enderOf(def, p.classId)]).map((o) => ({ ...o, g: i })));
    else { const at = placeOfGoal(def, g); if (at) out.push({ ...(nowOf(zone, g, p.move, p) ?? nextOfThem(zone, p, def, g, at) ?? at), g: i }); }
  });
  return out.sort((a, b) => d(a) - d(b)).slice(0, PLACES_MOST);
}

/** Dev: where one is sent next for a quest that is under way, the nearest first. Null: it is not. */
export const goalsOf = (zone: Zone, p: PlayerEntity, id: string): readonly Place[] | null => { const t = p.tales.active.find((o) => o.id === id); return t ? placesOf(zone, p, t) : null; };

const told = new WeakMap<PlayerEntity, { tales: TaleLog; places: string }>();
export const forgetTales = (p: PlayerEntity): void => { told.delete(p); };
/** Places change as one walks and as others are faster; once a second is soon enough. */
const LOOK_EVERY_TICKS = 20;

export const tellTales = (zone: Zone): void => forEach(zone, zone.players, 'telling tales', tellOne);
function tellOne(zone: Zone, p: PlayerEntity): void {
  const last = told.get(p);
  if (last?.tales === p.tales && (zone.tick + p.id) % LOOK_EVERY_TICKS !== 0) return;
  if (!last && p.tales === NO_TALES) return;
  const log = p.tales.active.map((t): WireTale => ({ id: t.id, status: isReady(t) ? 'ready' : 'active', parts: t.parts, goals: placesOf(zone, p, t) })), places = JSON.stringify(log.map((t) => t.goals));
  if (last?.tales === p.tales && last.places === places) return;
  told.set(p, { tales: p.tales, places });
  const resting = stillResting(p.tales);
  p.outbox.push({ t: 'tales', log, done: [...p.tales.done], ...(Object.keys(resting).length ? { resting: Object.fromEntries(Object.keys(resting).map((id) => [id, restsFor(p, id)])) } : {}) });
}
