import { DUNGEON_MAX_PLAYERS, NOBODY_HOLDS, NOBODY_MENDS, clampPlayers, groundFor, roleOf, wonBy, type FixtureDef } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { isAbandoned } from '../../sim/reclaim.ts';
import { whoIs } from '../party/parties.ts';
import { measure } from './foes.ts';
import type { DungeonLife } from './life.ts';

/**
 * For how many a fight is measured, and who has earned what lies there afterwards.
 *
 * A fight is measured once, when it begins, for everybody inside who is near enough to take part. After that
 * it never gets easier: whoever leaves, dies or drops out has been counted. Whoever turns up later makes it
 * harder from that moment on. The spoils go by those who did their share of the work, dead or alive, and never by
 * more than the fight was measured for in its first seconds.
 */
export interface Fight {
  /** What it is measured for. 0: nobody has begun it. */
  size: number;
  /** The most its spoils can be for. */
  cap: number;
  since: number;
  /** Somebody who holds it, somebody who mends: whom of the two they have to do without (scaling.ts). */
  without: number;
  /** Everybody it has been measured for. */
  crew: Set<string>;
  /** Damage done and wounds healed, by who did it. */
  work: Map<string, number>;
}
export const noFight = (): Fight => ({ size: 0, cap: 0, since: 0, without: 0, crew: new Set(), work: new Map() });

/** This near to where it stands belongs to the fight, struck or not: a healer on the stairs is no use to anybody. The doors of a boss fetch them in. */
export const COMPANY_M = 60;
/** Friends who come running a moment later still belong to it. After that they make it harder, but no richer. */
const LATE_MS = 10_000;
/** Of what would be everybody's even share, this much makes somebody one of those who fought. */
export const WORK_SHARE = 0.1;

const isNear = (p: PlayerEntity, at: { x: number; z: number }): boolean => Math.hypot(p.move.x - at.x, p.move.z - at.z) < COMPANY_M;

const withoutWhom = (who: readonly PlayerEntity[]): number => { const roles = new Set(who.map((p) => roleOf(p.classId, p.talents))); return (roles.has('tank') ? 0 : NOBODY_HOLDS) | (roles.has('healer') ? 0 : NOBODY_MENDS); };

/** Somebody has laid hands on it, or it on them. */
export function beginFight(life: DungeonLife, fight: Fight, at: { x: number; z: number }, arena: ReadonlySet<string> | null, foes: Iterable<EnemyEntity>): void {
  const ground = groundFor(life.def), who = [...life.zone.players.values()].filter((p) => p.state !== 'dead' && !isAbandoned(p) && (isNear(p, at) || arena?.has(ground.roomAt(p.move.x, p.move.z)?.id ?? '')));
  Object.assign(fight, { size: clampPlayers(who.length), since: life.zone.now, without: withoutWhom(who), crew: new Set(who.map(whoIs)), work: new Map() });
  fight.cap = fight.size;
  for (const e of foes) measure(life, e, fight.size);
}

/** Who this enemy fights beside. */
export const fightOf = (life: DungeonLife, e: EnemyEntity): Fight | undefined => (e.post?.pack ? life.packs.get(e.post.pack) : life.bosses.get(e.post?.boss ?? e.post?.of ?? ''))?.fight;
function* foesOf(life: DungeonLife, fight: Fight): Generator<EnemyEntity> { for (const e of life.zone.enemies.values()) if (e.post && e.state !== 'dead' && fightOf(life, e) === fight) yield e; }

/** Damage and healing, wherever in the fight. */
export function countWork(life: DungeonLife, e: EnemyEntity, playerId: number, amount: number): void {
  const p = life.zone.players.get(playerId), fight = fightOf(life, e);
  if (!p || !fight || fight.size === 0 || amount <= 0) return;
  const who = whoIs(p);
  fight.work.set(who, (fight.work.get(who) ?? 0) + amount);
  if (fight.crew.has(who)) return;
  // Somebody it has not been measured for. Those who are gone by now leave room for others.
  fight.crew.add(who);
  const here = [...life.zone.players.values()].filter((o) => fight.crew.has(whoIs(o))), n = Math.min(DUNGEON_MAX_PLAYERS, Math.max(fight.size, here.length)), without = fight.without & withoutWhom(here);
  if (n === fight.size && without === fight.without) return;
  if (n > fight.size && life.zone.now - fight.since <= LATE_MS) fight.cap = n;
  Object.assign(fight, { size: n, without });
  for (const f of foesOf(life, fight)) measure(life, f, n);
  life.version++;
}

/**
 * For how many this player finds things. Did their share: for as many as did, dead or alive. Did a little: as if
 * they were alone. Only stood by: null, and nothing. `before`: the fight before this one counts as well.
 */
export function shareOf(fight: Fight, p: PlayerEntity, before?: ReadonlyMap<string, number>): number | null {
  const work = new Map(fight.work);
  for (const [who, w] of before ?? []) work.set(who, (work.get(who) ?? 0) + w);
  const all = [...work.values()], enough = (WORK_SHARE * all.reduce((a, b) => a + b, 0)) / Math.max(1, fight.size), mine = work.get(whoIs(p)) ?? 0;
  if (mine <= 0) return null;
  return mine < enough ? 1 : Math.max(1, Math.min(fight.cap, all.filter((w) => w >= enough).length));
}

/** The first of a group falls before everybody has got a blow in: whoever was busy with the group before is not standing by. */
export const shareOfFoe = (life: DungeonLife, e: EnemyEntity, p: PlayerEntity): number | null => { const f = fightOf(life, e); return f && f.size > 0 ? shareOf(f, p, e.post?.pack ? life.before : undefined) : life.size; };
/** A chest belongs to the fight it stands behind. Where that was never fought (dev commands clear rooms), to whoever is there. */
export function shareOfChest(life: DungeonLife, f: FixtureDef, p: PlayerEntity): number | null {
  if (f.mine) return life.doers.get(f.mine) === whoIs(p) ? life.size : null;
  const by = wonBy(f), fight = by && (by.kind === 'boss' ? life.bosses : life.packs).get(by.id)?.fight;
  return fight && fight.size > 0 ? shareOf(fight, p) : life.size;
}
