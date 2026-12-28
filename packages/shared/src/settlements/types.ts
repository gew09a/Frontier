import type { RegionId } from '../continent/api.ts';
import type { BuildingId } from './buildings.ts';
import type { Track } from './policies.ts';
import type { Stage } from './stages.ts';

/** Who somebody is, as a settlement remembers them: the character, and the name to put on a sign. */
export interface Who { id: string; name: string }

export interface BuiltState { kind: BuildingId; /** Name of the lot it stands on (see plan/). */ lot: string; /** Closed for want of upkeep, or because the place has shrunk. */ shut?: boolean; /** Harmed in a raid: closed until mended. */ harmed?: boolean }
export interface WorksState { kind: BuildingId; lot: string; /** Milliseconds of work left, and in all. */ left: number; whole: number }

/** By the name of the lot. */
export type Lay = Readonly<Record<string, readonly [x: number, z: number]>>;

/** Something that was there before the settlement, and stays: it is built around. */
export interface Keep { x: number; z: number; r: number }

/** One settlement, as it is saved. Everything about its looks follows from id, place, stage and buildings. */
export interface SettlementState {
  /** The land's own name for a founding site, or `c_…` for one that somebody chartered. */
  id: string;
  origin: 'site' | 'charter';
  x: number; z: number; yaw: number;
  region: RegionId;
  /** What the plan has to leave alone. Not saved: worked out anew at every start, and part of what clients are told. */
  keeps?: readonly Keep[];
  name: string;
  /** Points in all. Sinks when nobody comes any more. */
  xp: number;
  stage: Stage;
  /** The biggest it has ever been. */
  peak: Stage;
  /** Points a day, of late. Forgets within a few days. */
  pulse: number;
  founder: Who | null;
  /** World clock, ms. */
  foundedAt: number;
  steward: (Who & { since: number; /** Last time they were in the world. */ seenAt: number }) | null;
  helpers: readonly Who[];
  /** Copper. */
  treasury: number;
  /** Per cent. */
  tax: number;
  /** Days the upkeep has not been paid. */
  owed: number;
  built: readonly BuiltState[];
  works: readonly WorksState[];
  /**
   * Where the lots of its buildings lie, as they were last seen standing. A lot keeps its name when the land is worked over, and not its ground: by this a
   * building finds the lot next to where it stood (`moveAlong` in stewardship.ts). Saved, and nobody is told. Without it a save is from before 28 December 2026.
   */
  lay?: Lay;
  /** Steps taken in each line of policy, and the one being studied. */
  policy: Readonly<Partial<Record<Track, number>>>;
  study: { track: Track; left: number; whole: number } | null;
  /** Newest first. */
  news: readonly { at: number; text: string }[];
}

/** What one person has done for one settlement. */
export interface Deed { /** Points in all: their standing there. */ total: number; /** Whole days on the world clock; on another day `today` counts as 0. */ day: number; today: number }

export function newSettlement(o: Pick<SettlementState, 'id' | 'origin' | 'x' | 'z' | 'yaw' | 'region' | 'name'> & { founder?: Who | null; at?: number }): SettlementState {
  return {
    id: o.id, origin: o.origin, x: o.x, z: o.z, yaw: o.yaw, region: o.region, name: o.name, xp: 0, stage: 0, peak: 0, pulse: 0, founder: o.founder ?? null, foundedAt: o.at ?? 0,
    steward: null, helpers: [], treasury: 0, tax: 5, owed: 0, built: [], works: [], policy: {}, study: null, news: [],
  };
}
