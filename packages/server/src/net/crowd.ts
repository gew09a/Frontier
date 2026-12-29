import { writePose, type GameEvent } from '@frontier/shared';
import type { Entity, PlayerEntity } from '../sim/entities.ts';

/**
 * A battle of hundreds, for one of those in it. Nearly everything one is sent then is where feet are: sixty letters twenty times a second for each of
 * three hundred. So from a certain number on feet are said in eighteen (shared/src/poses.ts), and of whoever is further off only in every second,
 * fourth or eighth step. How far off that is follows from how many there are: so many of each kind in a step, and the circles draw in or widen until
 * it comes out. Everything else about anybody (blows, health, casts, whom he goes for, that he falls) is said in the very step in which it happens,
 * however far off he is, and whoever is after me or is my target is never one of the many.
 */
export interface Crowd {
  /** Up to there one hears of everybody in every step, every second, every fourth, metres. */ r: [number, number, number];
  /** Of so many the feet have been told in this step, by beat. */ told: [number, number, number, number];
}
/** From so many around him on; and until there are fewer than that. */
export const THRONG = { from: 90, until: 64 };
/** So many a step are the aim, for the first three circles; and nobody nearer than this is ever told of less often than that. */
const AIM = [56, 44, 40] as const, LEAST_M = [10, 16, 26] as const, MOST_M = 80;
/** Of friends one hears in every step this far. */
const FRIENDS_M = 24;
/** Whoever is after me and could reach me is told of in every step, and in every second one until he is as near as that. */
const AFTER_ME_M = 30;
/** The spells of others are seen go off this far. */
const FAR_CAST_M = 40;
/** Further out than the edge by this share before one hears of him less often: nobody changes to and fro. */
const EDGE = 1.12;

export const throng = (known: number, is: boolean): boolean => known > (is ? THRONG.until : THRONG.from);
export const openCrowd = (): Crowd => ({ r: [MOST_M, MOST_M, MOST_M], told: [0, 0, 0, 0] });

export function beatOf(c: Crowd, me: PlayerEntity, e: Entity, d2: number, was: number): number {
  const after = e.target === me.id;
  if (e === me || (after && d2 < AFTER_ME_M * AFTER_ME_M) || me.target === e.id || (e.kind === 'player' && d2 < FRIENDS_M * FRIENDS_M)) return 0;
  for (let i = 0; i < 3; i++) { const r = was <= i ? c.r[i]! * EDGE : c.r[i]!; if (d2 < r * r) return after ? Math.min(i, 1) : i; }
  return after ? 1 : 3;
}
/** After a step: too many of one kind, and their circle draws in; room to spare, and it widens again. */
export function closeRanks(c: Crowd): void {
  for (let i = 0; i < 3; i++) {
    const n = c.told[i]!, r = c.r[i]!;
    if (n > AIM[i]! * 1.15) c.r[i] = Math.max(LEAST_M[i]!, r * 0.96); else if (n < AIM[i]! * 0.8) c.r[i] = Math.min(MOST_M, r * 1.01);
    if (i > 0 && c.r[i]! < c.r[i - 1]!) c.r[i] = c.r[i - 1]!;
  }
  c.told.fill(0);
}

/** Where he is now, or null if that does not go into eighteen letters. The same text for everybody who hears of him. */
export function feetOf(e: Entity): string | null {
  const { news, wire: w } = e;
  if (news.feetAt !== news.moved) { news.feetAt = news.moved; news.feet = (w.alt ?? null) !== null ? null : writePose(e.id, w.x, w.z, w.h, w.yaw); }
  return news.feet;
}
/** What else has changed about him in this step, or null. */
export function newsBesides(e: Entity): string | null {
  const { news } = e;
  if (news.besidesAt === news.tick) return news.besides;
  news.besidesAt = news.tick; news.besides = null;
  const { x: _x, z: _z, h: _h, yaw: _yaw, spd: _spd, ...rest } = news.delta!;
  for (const _ in rest) { news.besides = JSON.stringify({ id: e.id, ...rest }); break; }
  return news.besides;
}

/** Beyond the first circle one sees that they fight, and not each blow of it: one swing in so many, and what it did to somebody shows in his health all the same. */
const SWINGS = 4;
/** Is he told of this? Whatever concerns him, all warnings and casts, and everything near him, always. */
export function hears(c: Crowd, me: PlayerEntity, ev: GameEvent, d: number, tick: number): boolean {
  if (d < c.r[0]) return true;
  switch (ev.e) {
    case 'fire': return ev.src === me.id || ev.target === me.id || ev.src === me.target || (ev.abil !== null && d < FAR_CAST_M) || (ev.src + tick) % SWINGS === 0;
    case 'dmg': case 'heal': return ev.src === me.id || ev.dst === me.id || ev.dst === me.target;
    case 'aura': return ev.src === me.id || ev.dst === me.id || ev.dst === me.target || d < c.r[1];
    case 'aggro': return ev.target === me.id;
    default: return true;
  }
}
