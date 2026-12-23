import {
  AREAS, INVENTORY_SIZE, MAX_ACTIVE_TALES, PEOPLE, TALES, TALE_IDS, enderOf, goalCountOf, taleGifts, valeSpawns,
  type InteractMeta, type PersonId, type TaleDef, type TaleGoal, type TaleOffer, type ThingId, type WireTale,
} from '@frontier/shared';
import { randomUUID } from 'node:crypto';
import { sendInventory } from '../../sim/combat/loot.ts';
import { grantXp } from '../../sim/combat/progression.ts';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { forEach } from '../../sim/faults.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';

/** The quests of Briarvale: who offers what to whom, what counts, and what it pays. Every rule is checked here, whatever the client shows. */

export interface TaleEntry { readonly id: string; readonly parts: readonly number[] }
/** Replaced, never mutated. Saved with the character in the same transaction as the items. */
export interface TaleLog { readonly active: readonly TaleEntry[]; readonly done: readonly string[] }
export const NO_TALES: TaleLog = { active: [], done: [] };

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

export const findTale = (p: PlayerEntity, id: string): TaleEntry | undefined => p.tales.active.find((t) => t.id === id);
/** Somebody to go and see is all there is to it: then it is ready from the start. */
export const isReady = (t: TaleEntry): boolean => TALES[t.id]!.goals.every((g, i) => g.t === 'talk' || t.parts[i]! >= goalCountOf(g));

function replace(p: PlayerEntity, next: TaleEntry): void {
  p.tales = { ...p.tales, active: p.tales.active.map((t) => (t.id === next.id ? next : t)) };
}

/** One more toward goal `i`. */
function advance(p: PlayerEntity, t: TaleEntry, i: number): void {
  const want = goalCountOf(TALES[t.id]!.goals[i]!);
  if (t.parts[i]! < want) replace(p, { ...t, parts: t.parts.map((n, k) => (k === i ? n + 1 : n)) });
}

// ── What counts ─────────────────────────────────────────────────────────────────

/** Unlucky in a row, per player and tale. After this many nothing is left to chance. */
const PATIENCE = 4;
const unlucky = new WeakMap<PlayerEntity, Map<string, number>>();

export function creditTales(zone: Zone, p: PlayerEntity, e: EnemyEntity): void {
  for (const t of p.tales.active) TALES[t.id]!.goals.forEach((g, i) => {
    if (g.t === 'kill' && g.enemies.includes(e.def.id)) advance(p, findTale(p, t.id)!, i);
    else if (g.t === 'collect' && g.from.includes(e.def.id) && t.parts[i]! < g.count) {
      const misses = unlucky.get(p) ?? new Map<string, number>(), n = misses.get(t.id) ?? 0, found = n >= PATIENCE || zone.rng() < g.chance;
      misses.set(t.id, found ? 0 : n + 1);
      unlucky.set(p, misses);
      if (found) advance(p, findTale(p, t.id)!, i);
    }
  });
}

/** The tale and goal this thing is for, if the player needs one more of it. */
export function taleForThing(p: PlayerEntity, thing: ThingId): { tale: TaleEntry; goal: number } | null {
  for (const tale of p.tales.active) {
    const goal = TALES[tale.id]!.goals.findIndex((g, i) => g.t === 'use' && g.thing === thing && tale.parts[i]! < g.count);
    if (goal >= 0) return { tale, goal };
  }
  return null;
}
export function creditThing(p: PlayerEntity, thing: ThingId): boolean {
  const f = taleForThing(p, thing);
  if (f) advance(p, f.tale, f.goal);
  return f !== null;
}

// ── Offers ──────────────────────────────────────────────────────────────────────

/** Told to come back later rather than nothing at all, when it is only a level or two. */
const SOON_LEVELS = 2;

/** What this person has for this player, most urgent first. */
export function talesAt(p: PlayerEntity, who: PersonId): TaleOffer[] {
  const ready: TaleOffer[] = [], open: TaleOffer[] = [], active: TaleOffer[] = [], later: TaleOffer[] = [];
  const full = p.tales.active.length >= MAX_ACTIVE_TALES;
  for (const id of TALE_IDS) {
    const t = TALES[id]!, mine = findTale(p, id);
    if (mine) {
      if (enderOf(t, p.classId) === who && isReady(mine)) ready.push({ id, status: 'ready' });
      else if (t.giver === who || enderOf(t, p.classId) === who) active.push({ id, status: 'active' });
      continue;
    }
    if (t.giver !== who || p.tales.done.includes(id) || !t.after.every((a) => p.tales.done.includes(a))) continue;
    if (p.level >= t.minLevel) open.push({ id, status: full ? 'full' : 'available' });
    else if (p.level >= t.minLevel - SOON_LEVELS) later.push({ id, status: 'level' });
  }
  return [...ready, ...open, ...active, ...later];
}

export function taleMark(p: PlayerEntity, who: PersonId): InteractMeta['quest'] {
  const s = talesAt(p, who)[0]?.status;
  return s === 'ready' || s === 'available' || s === 'active' ? s : null;
}

const startOf = (t: TaleDef): TaleEntry => ({ id: t.id, parts: t.goals.map(() => 0) });

/** Returns false if nothing came of it. */
export function acceptTale(p: PlayerEntity, who: PersonId, id: string): boolean {
  const offer = talesAt(p, who).find((o) => o.id === id);
  if (!offer) { refuse(p, 'Nobody here knows anything about that.'); return false; }
  if (offer.status !== 'available') { refuse(p, offer.status === 'full' ? `You cannot follow more than ${MAX_ACTIVE_TALES} quests at once.` : offer.status === 'level' ? 'You are not experienced enough for that yet.' : 'You are already on that quest.'); return false; }
  p.tales = { ...p.tales, active: [...p.tales.active, startOf(TALES[id]!)] };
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
  // A number that names nothing is a client out of step. They get the first rather than nothing.
  const gifts = taleGifts(t, p.classId), gear = gifts[rewardChoice] ?? gifts[0] ?? null;
  // Checked first: a reward that does not fit would be gone for good.
  if (gear && p.inv.bag.length >= INVENTORY_SIZE) { refuse(p, 'Your bag is full. Make room for the reward first.'); return false; }
  p.tales = { active: p.tales.active.filter((x) => x.id !== id), done: [...p.tales.done, id] };
  const { xp, coins, goods } = t.rewards, item = gear ? { ...gear, uid: randomUUID() } : null, inv = changePurse(p.inv, coins, goods);
  p.inv = item ? { ...inv, bag: [...inv.bag, item] } : inv;
  emitAt(zone, { e: 'loot', items: item ? [item] : [], coins, ...(goods ? { goods } : {}), from: 'quest' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
  grantXp(zone, p, xp, 'quest');
  return true;
}

/** Dev: put a tale where a test needs it, as if everything before it had happened. */
export function setTale(p: PlayerEntity, id: string, state: 'done' | 'ready' | 'active'): boolean {
  const t = TALES[id];
  if (!t) return false;
  const before = new Set(p.tales.done), add = (x: TaleDef): void => { for (const a of x.after) if (!before.has(a)) { add(TALES[a]!); before.add(a); } };
  add(t);
  if (state === 'done') before.add(id); else before.delete(id);
  const rest = p.tales.active.filter((x) => x.id !== id && !before.has(x.id));
  p.tales = { done: [...before], active: state === 'done' ? rest : [...rest, state === 'active' ? startOf(t) : { id, parts: t.goals.map((g) => (g.t === 'talk' ? 0 : goalCountOf(g))) }] };
  return true;
}

// ── Telling the client ──────────────────────────────────────────────────────────

type Place = WireTale['goals'][number];
/** So many places for one errand at most; the map would not get clearer with more. */
const PLACES = 4;

/** A single one with a name has a place; many have an area. */
function hunt(g: Extract<TaleGoal, { t: 'kill' | 'collect' }>): Place {
  const only = g.t === 'kill' && g.count === 1 ? valeSpawns().find((s) => s.enemy === g.enemies[0]) : undefined, a = AREAS[g.area];
  return only ? { x: Math.round(only.x), z: Math.round(only.z), r: 14 } : { x: a.x, z: a.z, r: Math.round(a.r * 0.85) };
}

function placesOf(zone: Zone, p: PlayerEntity, t: TaleEntry): Place[] {
  const def = TALES[t.id]!;
  if (zone.def.id !== 'briarvale') return [];
  if (isReady(t)) { const e = PEOPLE[enderOf(def, p.classId)]; return [{ x: e.x, z: e.z, r: 4 }]; }
  const out: Place[] = [];
  def.goals.forEach((g, i) => {
    if (g.t === 'talk' || t.parts[i]! >= g.count) return;
    if (g.t !== 'use') { out.push(hunt(g)); return; }
    for (const e of zone.npcs.values()) if (e.thing?.id === g.thing && e.state !== 'dead') out.push({ x: Math.round(e.move.x * 10) / 10, z: Math.round(e.move.z * 10) / 10, r: 2.5 });
  });
  const d = (g: Place) => Math.max(0, Math.hypot(g.x - p.move.x, g.z - p.move.z) - g.r);
  return out.sort((a, b) => d(a) - d(b)).slice(0, PLACES);
}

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
  p.outbox.push({ t: 'tales', log, done: [...p.tales.done] });
}
