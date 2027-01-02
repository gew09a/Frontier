import type { FieldSpot } from './fields.ts';
import type { NearBiome } from './nearBiomes.ts';
import type { ScatterProp } from '../frontier/layout.ts';
import type { Bounds } from '../world.ts';
import { LAND_HALF } from '../frontline/near/switch.ts';

/**
 * The Aldermark, as everybody else sees it. Pure: the server, prediction and the pictures ask the same
 * functions and get the same numbers. What stands behind them is installed once (see `installLand`);
 * until then a made-up land answers, so that nobody has to wait for the real one.
 */
export const CONTINENT_BOUNDS: Bounds = { minX: -LAND_HALF, maxX: LAND_HALF, minZ: -LAND_HALF, maxZ: LAND_HALF };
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
  | 'gloam' | 'blight' | 'ashland' | 'lavafield' | 'stormrock' | 'badlands' | 'rift'
  // Round the Saltmouth Coast.
  | NearBiome;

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
  /** How far its fields reach, metres. Missing: as far as is usual for its kind (fields.ts). */
  farm?: number;
  /** What people call it. Missing or empty: nobody has named it yet. */
  name?: string;
  /** Bridges: how high the deck lies. The ground itself is raised to it, one strip as wide as the road. */
  level?: number;
  /** Dungeons under the open sky: outlines [x, z] of the piece of country they lie in. On foot one gets in by the door alone; there is rock or sea on every other side. */
  rim?: readonly (readonly (readonly [number, number])[])[];
}
/** `y`, where given: how high the road runs there; the ground is cut and banked to meet it. `half`, where given: half its width there; wider where people meet, narrower between rocks. */
export interface RoadLine { /** Half the width of the trodden ground. */ half: number; paved: boolean; /** Worn by feet, not built: a man wide, its points say how wide where, and it takes a slope with steps. */ path?: true; points: readonly { x: number; z: number; y?: number; half?: number }[] }
/** Where a line begins. Water: out of a rock face, from under ice, out of a lake, out of a bog, where another line parts in two. Lava: through a breach in a crater's rim, out of a crack in the ground, out of a hole. */
export type LineHead = 'spring' | 'glacier' | 'lake' | 'bog' | 'fork' | 'breach' | 'fissure' | 'vent';
/** Where it ends. Water: sea (with shoals), delta, lake, another river, or it seeps away. Lava: a black fan out into the sea, under its own crust, in a pool, in another stream of lava. */
export type LineMouth = 'sea' | 'delta' | 'lake' | 'river' | 'sink' | 'fan' | 'crust' | 'pool' | 'stream';
export interface RiverPoint {
  x: number; z: number;
  /** Height of the surface. */
  level: number;
  /** Half the width of what is wet or hot. The shore itself is where the ground comes up through `level`; it swings in and out within this. */
  half: number;
  /** From the middle to the top of the bank, to the left and to the right looking downstream (left is (dz, -dx)); at least `half`. What lies between water and here belongs to the line: gravel, mud, levees. */
  bedL: number; bedR: number;
  /** Metres from the surface to the bed in the middle. */
  deep: number;
  /** How high the banks stand over `level`. */
  bank: number;
  /** Lava: 0 open and glowing, 1 under a closed crust. Water: always 0. */
  crust: number;
  /** Left out: 0. How far the river has opened into the sea there: at 1 it has no bed and no banks of its own any more, and its water looks like the sea's. */
  open?: number;
}
/** A river from its head to its mouth, always downhill. A steep drop between two points is a fall. */
export interface RiverLine { name: string; kind: 'river' | 'lava'; head: LineHead; mouth: LineMouth; points: readonly RiverPoint[] }
export interface LakeInfo { name: string; kind: 'lake' | 'swamp' | 'lava'; level: number }

/** Arrays for `sampleGrid`, n by n points, row by row to the south. What is left out is not worked out. */
export interface GroundSamples {
  height: Float32Array;
  /** NaN where it is dry. */
  waterLevel?: Float32Array;
  /** Index in WATER_KINDS; 0 is dry. */
  waterKind?: Uint8Array;
  /** Two per point, m/s to the east and to the south. Only with one of the two above. */
  flow?: Float32Array;
  /** Three per point, indices in `biomeNames`, and their shares. Only together. */
  biomeIds?: Uint8Array; biomeWeights?: Float32Array;
  road?: Float32Array;
}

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
  /** For whoever draws water or maps. */
  rivers: readonly RiverLine[];
  lakes: readonly LakeInfo[];
  sites: readonly Site[];
  /** Farmland round towns and villages: which field, and how far to its hedge. Null: nobody ploughs here. The answer is used again for the next question. */
  field?(x: number, z: number): FieldSpot | null;
  /** Trees and rocks of one cell. The same every time. */
  scatter(cx: number, cz: number): readonly ScatterProp[];
  /** Many points at once, for meshes: the same numbers as one by one when `step` is 2 or 4 and the corner is on the grid; coarser steps leave out the finest detail. */
  sampleGrid?(x0: number, z0: number, step: number, n: number, out: GroundSamples): void;
  /** What `biomeIds` count in. */
  biomeNames?: readonly BiomeId[];
  /** Changes with every change to the land's files. Left out by lands that come from no file. */
  readonly hash?: string;
}
