import type { ScatterProp } from '../frontier/layout.ts';
import type { Bounds } from '../world.ts';

/**
 * The Aldermark, as everybody else sees it. Pure: the server, prediction and the pictures ask the same
 * functions and get the same numbers. What stands behind them is installed once (see `installLand`);
 * until then a made-up land answers, so that nobody has to wait for the real one.
 */
export const CONTINENT_BOUNDS: Bounds = { minX: -5120, maxX: 5120, minZ: -5120, maxZ: 5120 };
export const SEA_LEVEL = 0;
/** Trees, enemies and people are worked out per cell of this size, from the cell's own seed. */
export const CELL_M = 64;
/** Steepest rise over run a player walks up, as in Briarvale. */
export const CONTINENT_CLIMB = 1.1;

export type RegionId =
  | 'hollowdown' | 'sallowfen' | 'elderwood' | 'skerrow' | 'dawnreach' | 'highmarch' | 'amberveldt' | 'jadewater'
  | 'sunscar' | 'frostmere' | 'gloamwood' | 'palewaste' | 'cinderlands' | 'stormcrown' | 'wyrmspine' | 'riven';

export type BiomeId =
  // Wet and mild, the west.
  | 'meadow' | 'downs' | 'broadleaf' | 'oldgrowth' | 'marsh' | 'mangrove' | 'beach' | 'seacliff' | 'heath'
  // High and cold.
  | 'alpine' | 'conifer' | 'taiga' | 'tundra' | 'glacier' | 'scree' | 'snowpeak'
  // Dry, behind the spine.
  | 'steppe' | 'scrub' | 'savanna' | 'dunes' | 'mesa' | 'saltflat' | 'oasis' | 'jungle'
  // Where something is wrong.
  | 'gloam' | 'blight' | 'ashland' | 'lavafield' | 'stormrock' | 'badlands' | 'rift';

export interface RegionDef { id: RegionId; name: string; levels: readonly [number, number]; blurb: string }

export interface WaterAt {
  kind: 'sea' | 'lake' | 'river' | 'swamp' | 'lava';
  /** Height of the surface. */
  level: number;
  /** Metres from the surface to the ground. */
  depth: number;
  /** Which way it runs, and how fast in m/s. Zero for still water. */
  flowX: number; flowZ: number;
}

/** A place the land itself suggests: a ford, a harbour, a hill over a road. Content and settlements build on these. */
export interface Site {
  id: string;
  kind: 'capital' | 'town' | 'village' | 'camp' | 'ruin' | 'dungeon' | 'landmark' | 'waystone' | 'harbour' | 'bridge' | 'gate' | 'founding';
  region: RegionId;
  x: number; z: number;
  /** Which way its front looks. */
  yaw: number;
  /** Metres of ground that can be built on around it, at least. */
  r: number;
}
export interface RoadLine { /** Half the width of the trodden ground. */ half: number; paved: boolean; points: readonly { x: number; z: number }[] }

/** Up to three biomes share a point. `w` adds up to one. Reuse the object: it is filled, not made. */
export interface BiomeMix { a: BiomeId; b: BiomeId; c: BiomeId; wa: number; wb: number; wc: number }

/** Everything the land has to answer. */
export interface Land {
  /** Ground, under water as well. */
  height(x: number, z: number): number;
  water(x: number, z: number): WaterAt | null;
  biome(x: number, z: number): BiomeId;
  biomes(x: number, z: number, out: BiomeMix): BiomeMix;
  region(x: number, z: number): RegionId | null;
  /** Metres to the edge of the nearest road, at most 40; negative on it. */
  road(x: number, z: number): number;
  roads: readonly RoadLine[];
  sites: readonly Site[];
  /** Trees and rocks of one cell. The same every time. */
  scatter(cx: number, cz: number): readonly ScatterProp[];
}
