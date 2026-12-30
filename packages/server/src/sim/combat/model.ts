import { CRIT_MULT, type Ability, type AbilityDef, type AuraDef, type AuraMods, type Build, type Effect, type EnemyAbilityDef, type FieldDef, type School, type TelegraphShape } from '@frontier/shared';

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
  /** Rank and talents of the ability (see resolveAbility in shared). Of its damage, its healing, and what it leaves behind. */
  skill: number;
  /** Of critical hits. */
  critMult: number;
  /** Who gets the threat and the credit: the attacker, or whoever a companion belongs to. */
  owner: number;
  /** Players: what they have made of themselves, for the auras and fields they leave. */
  build: Build | null;
  /** Something a talent did by itself. It sets off no further talents, or two of them could feed each other for ever. */
  echo: boolean;
}
export const PLAIN_ATTACKER = { skill: 1, critMult: CRIT_MULT, build: null, echo: false } as const;
/** Lava, a jet of water, a rolling barrel: nobody's doing. Id 0 belongs to no entity. */
export const nobody = (level: number): Attacker => ({ ...PLAIN_ATTACKER, id: 0, kind: 'enemy', level, power: 0, crit: 0, done: 1, mending: 1, threat: 0, owner: 0 });

export interface ActiveAura {
  def: AuraDef;
  /** Strength is snapshotted when applied, so a DoT never changes behind the player's back. */
  by: Attacker;
  stacks: number;
  /** Infinity for auras that last until cancelled. */
  end: number;
  /** Infinity for auras without periodic effects. */
  nextTick: number;
  /** Wards: damage it can still swallow. */
  left: number;
}

export const NEUTRAL_MODS: Readonly<AuraMods> = { speed: 1, taken: 1, takenPhysical: 1, done: 1, threat: 1, haste: 1, stunned: false, crit: 0, regen: 0, petHaste: 1 };

interface CastProgress {
  start: number;
  end: number;
  /** Movement command (fractional) being issued on the client when the cast began. */
  startSeq: number;
}
/** A player's cast in progress: a class ability, or work on an object in the world (`using`). */
export type PlayerCast =
  | (CastProgress & { def: Ability; target: number | null; using: null })
  | (CastProgress & { def: AbilityDef; target: null; using: number });

/** The one-slot spell queue. */
export interface QueuedCast {
  def: Ability;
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
  zone: { x: number; z: number; /** Under water: how high. */ y?: number; r: number; max: number; /** For friends of the attacker, not for enemies. */ allies?: boolean } | null;
}

/** A ground warning. Drawn from `start`, judged per player shortly after `end`. */
export interface Telegraph {
  id: number;
  by: Attacker;
  payload: Payload;
  abil: string;
  shape: TelegraphShape;
  x: number; z: number; yaw: number;
  /** Under water: how high. */
  y?: number;
  start: number;
  end: number;
  /** The cast behind it finished, so an interrupt can no longer call it off. */
  committed: boolean;
  judged: Set<number>;
  /** In a dungeon: whom another circle of the same cast has struck already. Standing still under a volley is one mistake, and costs what one costs (docs/danger.md). */
  struck?: Set<number>;
  /** It has come down on somebody. */
  caught?: true;
}

/** Something a player has left on the ground (see FIELDS in shared). It outlives its owner. */
export interface Field {
  id: number;
  def: FieldDef;
  by: Attacker;
  /** Ability it came from: the name on its damage. */
  abil: string | null;
  payload: Payload;
  x: number; z: number;
  /** Under water: how high. */
  y?: number;
  nextAt: number;
  end: number;
}
