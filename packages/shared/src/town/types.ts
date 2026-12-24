import type { StructureKind } from '../frontier/layout.ts';
import type { ScatterProp, Structure } from '../frontier/layout.ts';
import type { Line, Pt, Quad } from './shape.ts';

/** 1 a fire, 2 a camp, 3 a hamlet, 4 a village, 5 a town, 6 a city, 7 a metropolis: the same numbers as in settlements/stages.ts. */
export type TownStage = 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** What the builder asks the land. A test brings a land of its own. */
export interface TownLand {
  height(x: number, z: number): number;
  /** Too wet to build on. */
  wet(x: number, z: number): boolean;
  roads: readonly { half: number; paved: boolean; points: readonly Pt[] }[];
  /** Belongs to somebody else: a grave of old, the door of a dungeon. */
  taken?(x: number, z: number): boolean;
}
/** All that decides what a town looks like. The same answers, the same town, whoever asks. */
export interface TownInput {
  id: string; x: number; z: number; yaw: number;
  stage: TownStage;
  /** The largest it may ever become: its streets are laid out for that from the first day, or a later one would run through somebody's kitchen. */
  most: TownStage;
  /** What people put between their gardens: `wall` low stones, `hedge`, `fence` rails. */
  style: { front: Boundary; side: Boundary };
  /** What has to stand here, the most important first: 'inn', 'smithy', 'townhouse*4'. */
  wanted: readonly string[];
  wall: 'palisade' | 'stone_wall' | 'fence' | 'hedge' | null;
}
export type Boundary = 'low_wall' | 'hedge' | 'fence';

/** `main`: the roads that come in run on as these. `side`: a pavement on both sides as well. `lane`: neither kerb nor pavement. */
export type StreetKind = 'main' | 'side' | 'lane';
export interface Street {
  id: number; kind: StreetKind; line: Line;
  /** Half the carriageway, and the width of the pavement beside it. */
  half: number; pave: number;
  /** The first stage at which it is there. */
  from: TownStage;
  /** Goes on out of town at its beginning, or at its end. */
  out: [boolean, boolean];
}
/** The market place: a paved piece of ground of its own, with a straight side to the main street. */
export interface Market {
  rim: Quad;
  /** Its middle, and the way from there to the main street. */
  x: number; z: number; yaw: number;
  /** Half its width along the street, and half its depth. */
  hx: number; hz: number;
}
/** How good the address is. */
export type Address = 'market' | 'main' | 'side' | 'lane';
export type Use = 'house' | 'trade' | 'green' | 'yard' | 'orchard';
export interface Plot {
  id: number; quad: Quad; address: Address;
  /** The middle of its front, looking at the street; width there, and depth. */
  x: number; z: number; yaw: number; w: number; d: number;
  from: TownStage; seed: number; use: Use;
  /** What stands on it, if somebody has asked for something special. */
  kind: StructureKind | null;
  street: number;
}
export interface Door extends Pt { yaw: number }
/** A strip one walks on between a street and a door: laid stones, or trodden. */
export interface Path { points: Pt[]; half: number; laid: boolean }
/** Ground with a use of its own: what is dug, raked, trodden or laid with stones. */
export interface Patch extends Pt { hx: number; hz: number; yaw: number; of: 'yard' | 'soil' | 'gravel' | 'lawn' }
/** `y`: height of its floor, if it has one. `foot`: metres of foundation below that. */
export interface Placed extends Structure { y?: number; foot?: number; /** One can go in. */ open?: true; /** Something is made or sold here: a sign hangs out. */ sign?: true; plot?: number }
export interface Town {
  input: TownInput; x: number; z: number;
  streets: readonly Street[]; market: Market | null; plots: readonly Plot[];
  /** Houses, walls and everything large. */
  structures: readonly Placed[];
  /** What lies and stands about. */
  small: readonly Placed[];
  trees: readonly ScatterProp[];
  paths: readonly Path[]; patches: readonly Patch[];
  /** 'inn', 'cottage#2': a step before the door. */
  doors: ReadonlyMap<string, Door>;
  gates: readonly Door[];
  wake: Door; stone: Door; chest: Door | null;
  /** Metres from the middle to the last house. */
  r: number;
  /** What found no room. */
  missing: readonly string[];
}
