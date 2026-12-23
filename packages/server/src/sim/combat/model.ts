import type { AbilityDef, AuraDef, AuraMods, Effect, EnemyAbilityDef, PlayerAbilityDef, School, TelegraphShape } from '@frontier/shared';

/** Plain-data records of the combat systems. All times are server ms. */

/** Who did it and how strong they were when they did it. Outlives the attacker. */
export interface Attacker {
  id: number;
  kind: 'player' | 'enemy';
  level: number;
  power: number;
  crit: number;
  /** Damage-done multiplier from auras. */
  done: number;
  /** Healing-done multiplier, from spirit. */
  mending: number;
  /** Threat multiplier: class passive and auras. */
  threat: number;
  /** How well the ability was taught (see training.ts in shared). Of its damage, its healing, and what it leaves behind. */
  skill: number;
}

export interface ActiveAura {
  def: AuraDef;
  /** Strength is snapshotted when applied, so a DoT never changes behind the player's back. */
  by: Attacker;
  stacks: number;
  /** Infinity for auras that last until cancelled. */
  end: number;
  /** Infinity for auras without periodic effects. */
  nextTick: number;
}

export const NEUTRAL_MODS: Readonly<AuraMods> = { speed: 1, taken: 1, takenPhysical: 1, done: 1, threat: 1, haste: 1, stunned: false };

interface CastProgress {
  start: number;
  end: number;
  /** Movement command (fractional) being issued on the client when the cast began. */
  startSeq: number;
}
/** A player's cast in progress: a class ability, or work on an object in the world (`using`). */
export type PlayerCast =
  | (CastProgress & { def: PlayerAbilityDef; target: number | null; using: null })
  | (CastProgress & { def: AbilityDef; target: null; using: number });

/** The one-slot spell queue. */
export interface QueuedCast {
  def: PlayerAbilityDef;
  target: number | null;
  req: number;
  /** Arrival time, and the client's newest movement command at that moment. */
  at: number;
  seq: number;
}

export interface EnemyCast {
  def: EnemyAbilityDef;
  target: number | null;
  start: number;
  end: number;
  /** Already in the air, on the way to where the warning is. */
  leapt: boolean;
}

/** What lands when something goes off. Auto-attacks and abilities share it. */
export interface Payload {
  /** Ability id, or null for auto-attacks. */
  abil: string | null;
  school: School;
  effects: readonly Effect[];
  kind: 'direct' | 'auto';
}

/** Effects on their way: a projectile in flight or the wind-up of a blow. */
export interface Impact {
  at: number;
  by: Attacker;
  payload: Payload;
  /** Chosen when it was fired (homing). */
  targets: readonly number[];
  /** Or: whoever stands in this circle when it lands. */
  zone: { x: number; z: number; r: number; max: number } | null;
}

/** A ground warning. Drawn from `start`, judged per player shortly after `end`. */
export interface Telegraph {
  id: number;
  by: Attacker;
  payload: Payload;
  abil: string;
  shape: TelegraphShape;
  x: number; z: number; yaw: number;
  start: number;
  end: number;
  /** The cast behind it finished, so an interrupt can no longer call it off. */
  committed: boolean;
  judged: Set<number>;
}
