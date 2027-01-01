import { MOUTH_REACH, UNDER_M, joined, sheetOf, theMouths, trueDx, trueX, CLASSES, DIVING, INTERP_DELAY_MS, LEVEL_M, RANGE_TOLERANCE, SWIM_DEPTH, WEAK_BELOW, apart, hiddenFromAbove, lineOfSightBlocked, talentMods, type TargetState } from '@frontier/shared';
import { isAloft, traitsOf, type EnemyEntity, type Entity, type PlayerEntity } from '../entities.ts';
import { around, type Zone } from '../zone.ts';
import { PLAIN_ATTACKER, type Attacker } from './model.ts';

/** Small shared questions about entities. Everything here is a pure read. */

export const isAlive = (e: Entity | undefined | null): e is Entity => !!e && e.state !== 'dead';

/** Whoever does something: somebody, or what is left of him in a blow under way. A companion acts for its owner. */
type Doer = { readonly kind: Entity['kind']; readonly id: number; readonly owner?: number };
/** Only the other side can ever be hurt, and townsfolk by nobody. Another player only where players fight each other (Zone.duel), and nobody at all who only watches there. */
export function isHostile(zone: Zone, a: Doer, b: Entity): boolean {
  if (b.kind === 'enemy') return a.kind !== 'enemy' && !b.friend;
  return b.kind === 'player' && (a.kind === 'enemy' ? !zone.duel?.watches(b.id) : (zone.duel !== null && zone.duel.rivals(a.owner ?? a.id, b.id)));
}
/** Whom a circle of his gathers: those he fights, or his friends. `usual`: the kind that is everywhere else; where players fight each other it is not a question of kind. */
export type Gathers = Entity['kind'] | ((e: Entity) => boolean);
export function gathers(zone: Zone, by: Doer, friends: boolean, usual: Entity['kind']): Gathers {
  if (by.kind === 'enemy' || !zone.duel) return usual;
  return friends ? (e) => e.kind === 'player' && !isHostile(zone, by, e) : (e) => isHostile(zone, by, e);
}

export const livingPlayer = (zone: Zone, id: number | null): PlayerEntity | null => {
  const p = id === null ? undefined : zone.players.get(id);
  return p && p.state !== 'dead' ? p : null;
};
export const livingEnemy = (zone: Zone, id: number | null): EnemyEntity | null => {
  const e = id === null ? undefined : zone.enemies.get(id);
  return e && e.state !== 'dead' ? e : null;
};

/** Whom this player can fight: an enemy, or a rival. */
export const livingFoe = (zone: Zone, p: PlayerEntity, id: number | null): EnemyEntity | PlayerEntity | null => {
  const e = livingEnemy(zone, id), r = e || !zone.duel ? null : livingPlayer(zone, id);
  return e ?? (r && isHostile(zone, p, r) ? r : null);
};
/** And whom he can help. */
export const livingFriend = (zone: Zone, p: PlayerEntity, id: number | null): PlayerEntity | null => {
  const f = livingPlayer(zone, id);
  return f && !isHostile(zone, p, f) ? f : null;
};

/** Over the ground, or straight through the water (shared diving.ts). */
export const distance = (a: Entity, b: Entity): number => apart(a.move, b.move);
/** How high the middle of a circle lies that comes from this one or lands on it: only whoever is under water has a height of his own, and everybody in a place where height counts. */
export const heightOf = (zone: Zone, e: Entity): number | undefined => (e.move.mode === DIVING || zone.collision.floors ? e.move.y : undefined);
export const onLevel = (zone: Zone, a: { move: { y: number } }, b: { move: { y: number } }): boolean => !zone.collision.floors || Math.abs(a.move.y - b.move.y) <= LEVEL_M;
/** Range is measured to the target's edge, so big enemies are not harder to reach. */
export const edgeDistance = (from: Entity, to: Entity): number => distance(from, to) - to.radius;

/** Players see others about this far in the past; a running target gets that much extra reach. */
const VIEW_LAG_S = 0.17;

/** Player range check, never stricter than the one the client already passed. */
export function inPlayerRange(p: PlayerEntity, target: Entity, range: number): boolean {
  return edgeDistance(p, target) <= range + RANGE_TOLERANCE + Math.min(1, target.spd * VIEW_LAG_S);
}

export function canSee(zone: Zone, a: Entity, b: Entity): boolean {
  const deep = a.move.mode === DIVING || b.move.mode === DIVING;
  // Whoever stands on a tower sees over a fence, and is seen over it.
  if ((a.kind === 'enemy' && (a as EnemyEntity).stand !== undefined && (a as EnemyEntity).perch !== undefined) || (b.kind === 'enemy' && (b as EnemyEntity).stand !== undefined && (b as EnemyEntity).perch !== undefined)) return !hiddenFromAbove(zone.collision, a.move.x, a.move.y, a.move.z, b.move.x, b.move.y, b.move.z);
  return a === b || !lineOfSightBlocked(zone.collision, a.move.x, a.move.z, b.move.x, b.move.z, deep ? a.move.y : undefined, deep ? b.move.y : undefined);
}

/** In a dungeon: does a shut door stand between this spot and him? */
export const behindDoor = (zone: Zone, x: number, z: number, e: Entity): boolean => zone.dungeon?.parted(x, z, e.move.x, e.move.z, e.move.y) ?? false;

/** Trips longer than this are not made up for, so a terrible (or faked) ping buys no shots around corners. */
const MAX_TRIP_MS = 300;

/**
 * Is there a clear line, now or as the player had it on screen when pressing the key? What they saw is
 * one round trip and the drawing delay old; meanwhile a running target may have reached cover.
 */
export function hadInSight(zone: Zone, p: PlayerEntity, target: Entity): boolean {
  if (canSee(zone, p, target)) return true;
  if (target.spd <= 0 || p.move.mode === DIVING || target.move.mode === DIVING) return false;
  const { x, z, yaw } = target.move, ran = (target.spd * (Math.min(MAX_TRIP_MS, p.oneWayMs * 2) + INTERP_DELAY_MS)) / 1000;
  return [1, 0.5].some((k) => !lineOfSightBlocked(zone.collision, p.move.x, p.move.z, x - Math.sin(yaw) * ran * k, z - Math.cos(yaw) * ran * k));
}

/** A named enemy of Briarvale holds out longer, and hits harder, the more people it has against it. `share`: how much of that counts. */
export const crowdFactor = (e: Entity, share: number): number => (e.kind === 'enemy' && e.def.crowd !== undefined ? 1 + e.def.crowd * share * Math.max(0, e.credit.size - 1) : 1);

export function snapshotAttacker(e: Entity): Attacker {
  const talents = e.kind === 'player' ? talentMods(traitsOf(e)).self : null;
  return {
    ...PLAIN_ATTACKER, owner: e.id, build: e.kind === 'player' ? e.build : null,
    // Guards fight on the players' side.
    id: e.id, kind: e.kind === 'enemy' ? 'enemy' : 'player', level: e.level, power: e.stats.power, crit: e.stats.crit + e.mods.crit, done: e.mods.done * crowdFactor(e, 0.5) * (1 + (talents?.done ?? 0)),
    threat: e.mods.threat * (e.kind === 'player' ? CLASSES[e.classId].threatMult : 1) * (1 + (talents?.threat ?? 0)),
    mending: 1 + e.stats.spirit,
  };
}

/** Is this true of somebody right now? */
export function isIn(e: Entity, state: TargetState): boolean {
  switch (state) {
    case 'stunned': return e.mods.stunned;
    case 'slowed': return e.mods.speed < 1;
    case 'weak': return e.hp < e.stats.maxHp * WEAK_BELOW;
    default: for (const a of e.activeAuras) if (a.def.tag === state) return true;
      return false;
  }
}
/** What an effect is worth against somebody, given what it does more against. */
export function against(e: Entity, vs: Readonly<Partial<Record<TargetState, number>>> | undefined): number {
  let k = 1;
  if (vs) for (const state in vs) if (isIn(e, state as TargetState)) k *= vs[state as TargetState]!;
  return k;
}

const found: Entity[] = [];
/** Near the mouth of a cave: how far away on the map the other side of it lies. 0: there is none. */
export function acrossFrom(x: number, z: number, reach = MOUTH_REACH): number {
  const at = sheetOf(x), tx = trueX(x);
  for (const m of theMouths()) if ((m.from === at || m.to === at) && (tx - m.x) ** 2 + (z - m.z) ** 2 < reach ** 2) return (m.from === at ? m.to - m.from : m.from - m.to) * UNDER_M;
  return 0;
}

/** Under water a circle is a ball, and a body is this tall above and below its middle. */
const TALL = 0.9;
/** How far somebody is above or below the middle of a circle. `y`: that of a circle under water; without it, it lies on the ground, or on the water over whoever is down there. */
export function offLevel(zone: Zone, e: Entity, y: number | undefined): number {
  if (y === undefined && e.move.mode !== DIVING) return 0;
  if (zone.collision.floors) return y === undefined || Math.abs(e.move.y - y) <= LEVEL_M ? 0 : Infinity;
  const { collision: c } = zone, at = y ?? ((c.under ?? c).water?.(e.move.x, e.move.z)?.level ?? e.move.y + SWIM_DEPTH) - SWIM_DEPTH;
  return Math.max(0, Math.abs(e.move.y - at) - TALL);
}
/** Living members of `side` whose body touches the circle, nearest first, at most `max`. `y`: how high it lies, under water (`heightOf`). */
export function inCircle(zone: Zone, side: Gathers, x: number, z: number, r: number, max: number, y?: number): Entity[] {
  // 2 m covers the biggest body radius, which the grid (centres only) does not know about.
  const off = zone.underland ? acrossFrom(x, z) : 0, test = (e: Entity): boolean => (typeof side === 'string' ? e.kind === side : side(e)) && e.state !== 'dead' && !isAloft(e) && Math.hypot(trueDx(x, e.move.x), e.move.z - z, offLevel(zone, e, y)) <= r + e.radius;
  const hits = around(zone, x, z, r + 2, found).filter(test);
  // Near the mouth of a cave a circle reaches over the line.
  if (off !== 0) for (const e of zone.grid.query(x + off, z, r + 2, found)) if (joined(x, z, e.move.x, e.move.z) && test(e)) hits.push(e);
  if (hits.length > 1) hits.sort((a, b) => Math.hypot(trueDx(x, a.move.x), a.move.z - z) - Math.hypot(trueDx(x, b.move.x), b.move.z - z));
  if (hits.length > max) hits.length = max;
  return hits;
}

