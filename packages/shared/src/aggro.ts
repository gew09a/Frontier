import type { EnemyDef } from './data/enemies.ts';

/**
 * How far enemies notice, how far they follow, and when the next one comes.
 * Asked for by the owner on 2026-12-23: by level, as in the old games. Something stronger than you sees you from far away;
 * something far below you only when you step on it.
 */

/** `aggroRadius` in the tables is what somebody notices even beside a quest giver. In the open it is this many times as much. */
const OPEN = 1.8;
const EQUAL_MAX = 19;
const PER_LEVEL = 0.95;
export const AGGRO_MIN = 4.5;
export const AGGRO_MAX = 40;

export function aggroReach(def: Pick<EnemyDef, 'aggroRadius'>, level: number, playerLevel: number): number {
  return Math.min(AGGRO_MAX, Math.max(AGGRO_MIN, Math.min(EQUAL_MAX, def.aggroRadius * OPEN) + (level - playerLevel) * PER_LEVEL));
}

/** Beyond `soft` from home it keeps coming only while the fight goes on; beyond `hard` it turns round whatever happens. */
export function leashOf(def: Pick<EnemyDef, 'leashRadius'>): { soft: number; hard: number } {
  const soft = Math.max(50, def.leashRadius * 1.6);
  return { soft, hard: soft * 2 };
}
/** Out there, this long without a blow either way, and it loses interest. */
export const LOSES_INTEREST_MS = 7000;

/** The more people hunt in a place, the sooner the next one comes: down to a third. */
export const respawnFactor = (people: number): number => 1 / Math.min(3, 1 + 0.35 * Math.max(0, people - 1));
/** Whoever counts as hunting here. */
export const HUNTERS_M = 90;
/** Nobody appears out of thin air in front of somebody's nose: it waits until they have moved on, but not for ever. */
export const NOT_IN_SIGHT_M = 24;
export const WAITS_AT_MOST_MS = 120_000;
