import type { RegionId } from '../continent/api.ts';
import type { EnemyId } from '../data/enemies.ts';
import type { Structure } from '../frontier/layout.ts';

/**
 * The occupation of the Aldermark: the Host's holds and who has them. A hold is a place with a job (a beacon, a
 * camp, a quarry, a gate over a road, a fort) and a captain. Pure data and pure rules, the same on both sides.
 */
export type HoldKind = 'watch' | 'camp' | 'works' | 'toll' | 'fort' | 'stronghold' | 'kiln';
export const HOLD_KINDS: readonly HoldKind[] = ['watch', 'camp', 'works', 'toll', 'fort', 'stronghold', 'kiln'];

/** What a works makes: decides what stands there, what the wagons carry and what people call it. */
export type WorksTrade = 'timber' | 'quarry' | 'mine' | 'tannery' | 'salt' | 'peat' | 'ash' | 'fishery' | 'resin' | 'bone';
export type HoldId = string;

export interface HoldDef {
  readonly id: HoldId;
  readonly region: RegionId;
  readonly kind: HoldKind;
  readonly name: string;
  /** The middle: the fire stands here or a few steps off. */
  readonly x: number; readonly z: number;
  /** Which way the gate looks: atan2(x, z), as everywhere. */
  readonly yaw: number;
  /** Metres of ground the hold may use around its middle. */
  readonly r: number;
  readonly level: number;
  /** The holds this one supplies: Kiln, strongholds, forts, the rest. */
  readonly feeds: readonly HoldId[];
  /** Only for works. */
  readonly trade?: WorksTrade;
  /** The land's own site it stands on, if any: a founding site, a bridge. */
  readonly site?: string;
}

export type HoldOwner = 'host' | 'free';
/** 0: a handful of frightened people. 3: everything the kind can hold. */
export type HoldStrength = 0 | 1 | 2 | 3;
export interface HoldState {
  owner: HoldOwner;
  strength: HoldStrength;
  /** When it last changed hands: the clock of the world, in ms. It stands still while no server runs. */
  since: number;
  /** How far the taking has come, 0 to 1: kills in and around it count towards it. While 1 the fire can be put out. */
  held: number;
}

// ── What stands in a hold: the answer of `holdLayout(def, owner, strength)` (layouts.ts) ─────────────────────

export interface HoldPoint { readonly x: number; readonly z: number }
/** Keys are unique within the hold and stay the same at every strength, so that somebody beaten stays beaten. */
export interface HoldSpawn extends HoldPoint {
  readonly key: string; readonly enemy: EnemyId; readonly level: number; readonly roam: number;
  /** `captain`: exactly one, at every strength while the Host has the place. The hold falls with him and the fire. */
  readonly role: 'guard' | 'captain' | 'patrol';
  readonly yaw?: number;
  /** Back and forth along this. Within reach of the hold: longer ways are the war's own patrols. */
  readonly route?: readonly HoldPoint[];
}
/** `fire`: exactly one while the Host has the place; putting it out frees the hold. The others are for host and tales. */
export interface HoldThing extends HoldPoint { readonly key: string; readonly kind: 'fire' | 'cage' | 'stores' | 'orders' | 'banner'; readonly yaw: number }
/** Who is there without a weapon in hand against players: levies and prisoners under the Host, locals once it is free. */
export interface HoldPerson extends HoldPoint { readonly key: string; readonly kind: 'prisoner' | 'worker' | 'local' | 'armed' | 'merchant'; readonly yaw: number }
export interface HoldLayout {
  readonly structures: readonly Structure[];
  /** Circles in which nothing grows. */
  readonly scatterCleared: readonly { x: number; z: number; r: number }[];
  readonly spawns: readonly HoldSpawn[];
  readonly things: readonly HoldThing[];
  readonly people: readonly HoldPerson[];
}
/** Pure, and the same on both sides: colliders come from `structures` through the existing footprints. */
export type HoldLayouter = (def: HoldDef, owner: HoldOwner, strength: HoldStrength) => HoldLayout;
