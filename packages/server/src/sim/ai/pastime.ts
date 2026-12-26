import { BY_NIGHT, kindOfBody, pastimesOf, type Doing, type Pastime } from '@frontier/shared';
import { isDark } from '../../world/vale/night.ts';
import type { EnemyEntity, Entity } from '../entities.ts';
import type { Zone } from '../zone.ts';

/**
 * What enemies do while nobody disturbs them: which of the pastimes of their kind (shared/data/pastimes.ts), for how
 * long, and which way they turn for it. Dice of its own, thrown from who and when, so that a wolf that sleeps does
 * not change the luck of a fight at the other end of the map.
 */
const dice = (e: EnemyEntity, salt: number): number => { let h = Math.imul(e.id * 7919 + salt * 104_729 + e.ai.pastimes * 6_151, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** One in so many times they only stand and look about. */
const IDLE_SHARE = 0.16;
/** Milliseconds to a second of the table: whoever sits too long is a statue. */
const SHORTER = 720;
/** Whoever is of the same pack stands no further off than this. */
const PACK_M = 9;
const WATER_M = 6;
/** Buried ones feel steps through the ground. */
const FEELS_STEPS_M = 11;
const RISE_MS = 1300;

const near: Entity[] = [];
const campOf = (e: EnemyEntity): number | undefined => (e.slot?.spawn as { camp?: number } | undefined)?.camp;

/** The middle of the others of its pack; null for whoever lives alone. */
function packAt(zone: Zone, e: EnemyEntity): { x: number; z: number } | null {
  const camp = campOf(e); let x = 0, z = 0, n = 0;
  for (const o of zone.grid.query(e.move.x, e.move.z, PACK_M, near)) if (o !== e && o.kind === 'enemy' && o.state === 'idle' && (camp === undefined ? o.def.id === e.def.id : campOf(o) === camp)) { x += o.move.x; z += o.move.z; n++; }
  return n ? { x: x / n, z: z / n } : null;
}

/** Which way the water is, or null if there is none in reach of a step or two. */
function waterFrom(zone: Zone, e: EnemyEntity): number | null {
  const { collision: c } = zone, wet = zone.vale ? (x: number, z: number) => zone.vale!.wet(x, z) : c.water ? (x: number, z: number) => (c.water!(x, z)?.depth ?? 0) > 0.05 : null;
  if (!wet || (zone.vale && zone.vale.dry(e.move.x, e.move.z))) return null;
  for (const d of [2, 4, WATER_M]) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; if (wet(e.move.x + Math.sin(a) * d, e.move.z + Math.cos(a) * d)) return a; }
  return null;
}

/** Called when it has come to rest. Sets what it does, until when, and which way it looks; false: nothing in particular. */
export function takeUp(zone: Zone, e: EnemyEntity): boolean {
  const { ai } = e, list = pastimesOf(e.def);
  ai.doing = null; ai.pastimes++;
  if (ai.errand) {
    const { doing, until, yaw } = ai.errand;
    ai.errand = null; ai.doing = doing; ai.until = until; ai.lookYaw = yaw; ai.nextLookAt = Infinity;
    return true;
  }
  // First home, then whatever one does there.
  if (e.slot && !e.march && Math.hypot(e.move.x - e.home.x, e.move.z - e.home.z) > e.roam * 1.6 + 8) return false;
  const habit = e.march ? undefined : e.slot?.spawn.habit;
  if (habit && (e.roam === 0 || dice(e, 4) < 0.75)) {
    ai.doing = habit.doing; ai.until = zone.now + 9000 + dice(e, 3) * 12_000; ai.nextLookAt = Infinity;
    ai.lookYaw = Math.atan2(habit.x - e.move.x, habit.z - e.move.z);
    return true;
  }
  if (list.length === 0 || e.march || e.summoner !== null || zone.dungeon || dice(e, 1) < IDLE_SHARE) return false;
  const pack = packAt(zone, e), water = list.some((p) => p.toward === 'water') ? waterFrom(zone, e) : null;
  // Nobody sits round a fire alone, and nobody fishes in the grass. What is left shares the dice.
  const can = (p: Pastime): boolean => (p.toward === 'water' ? water !== null : p.toward === 'pack' && p.doing !== 'sit' && p.doing !== 'warm' ? pack !== null : true) && (p.doing !== 'buried' || (ai.pastimes === 1 && nobodyWithin(zone, e, 30)));
  const kind = zone.vale && isDark() ? kindOfBody(e.def) : undefined, often = (p: Pastime): number => p.often * (kind ? BY_NIGHT[kind][p.doing] ?? 1 : 1);
  let sum = 0; for (const p of list) if (can(p)) sum += often(p);
  let roll = dice(e, 2) * sum, pick: Pastime | null = null;
  for (const p of list) if (can(p) && (roll -= often(p)) <= 0) { pick = p; break; }
  if (!pick) return false;
  ai.doing = pick.doing;
  ai.until = zone.now + (pick.from + dice(e, 3) * (pick.to - pick.from)) * (pick.doing === 'howl' ? 1000 : SHORTER);
  ai.nextLookAt = Infinity;
  if (pick.toward === 'water') ai.lookYaw = water!;
  else if (pick.toward === 'pack' && pack) ai.lookYaw = Math.atan2(pack.x - e.move.x, pack.z - e.move.z);
  // One sergeant's voice for the whole pack: all of them face the same way.
  else if (pick.toward === 'drill') ai.lookYaw = ((campOf(e) ?? e.id) * 2.399) % (Math.PI * 2);
  return true;
}

/** Somebody who has just come back: he lies in the ground for a moment, and then he does not. */
const LIES_MS = 900;
export function rise(zone: Zone, e: EnemyEntity): void {
  // One has gone by before the first thing it takes up: it does not dig itself in again at once.
  e.ai.doing = 'buried'; e.ai.pastimes = 1;
  e.arrivedAt = zone.now + LIES_MS;
}

function nobodyWithin(zone: Zone, e: EnemyEntity, m: number): boolean {
  for (const p of zone.players.values()) if (Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < m) return false;
  return true;
}

/** Digs itself out when somebody walks over it: takes a moment, and does nothing yet. */
export function stirs(zone: Zone, e: EnemyEntity): boolean {
  if (e.ai.doing !== 'buried' || nobodyWithin(zone, e, FEELS_STEPS_M)) return false;
  e.ai.doing = null;
  e.arrivedAt = zone.now + RISE_MS; e.ai.until = zone.now + RISE_MS + 1500;
  return true;
}

/** Where the herd is just now, as a step away from where its people live: it moves on together every half minute. */
const HERD_MS = 28_000;
export function herdStep(zone: Zone, e: EnemyEntity): { x: number; z: number } | null {
  const camp = campOf(e);
  if (camp === undefined || e.roam < 3) return null;
  const n = Math.floor(zone.now / HERD_MS + camp * 0.37), a = (camp * 1.7 + n * 2.399) % (Math.PI * 2), d = e.roam * 0.6 * (0.4 + 0.6 * ((n * 7 + camp) % 5) / 4);
  return { x: Math.sin(a) * d, z: Math.cos(a) * d };
}
export type { Doing };
