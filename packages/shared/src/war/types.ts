import type { RegionId } from '../continent/api.ts';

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
