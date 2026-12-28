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
  /** Something small lies there that somebody is meant to find: no field goes over it. */
  kept?(x: number, z: number): boolean;
}
/** All that decides what a town looks like. The same answers, the same town, whoever asks. */
export interface TownInput {
  id: string; x: number; z: number; yaw: number;
  stage: TownStage;
  /** The largest it may ever become: its streets are laid out for that from the first day, or a later one would run through somebody's kitchen. */
  most: TownStage;
  /** What people put round their yards and between their gardens. */
  style: { front: Boundary; side: Boundary };
  /** What has to stand here, the most important first: 'inn', 'townhouse*4', and what comes later with the stage at which it comes: 'smithy@4'; and with a question mark what is usual but may be missing: 'chapel?'. */
  wanted: readonly string[];
  wall: 'palisade' | 'stone_wall' | 'fence' | 'hedge' | null;
  /** One gate more than there are roads, in this direction from the market: where everybody comes home. */
  postern?: number;
  /** Houses of the country, if they are others than ours: tents of felt, huts on stilts. As often as somebody has asked for them. */
  homes?: readonly StructureKind[];
  /** What lies outside: corn in strips, meadows for the cattle, or nothing at all. Corn if nobody says. */
  fields?: 'crops' | 'paddocks' | 'none';
  /** Here and nowhere else: whoever asks has chosen the spot. Otherwise a place moves to the road, if there is one near. */
  here?: true;
  /** Ground that is kept for what somebody may build one day. Whoever gives this gets a town that grows: its plan is made once, for the largest it may become (`TownBase`), and holds at every stage. */
  lots?: readonly LotAsk[];
  /** What stands on that ground by now, by the name of the lot. Where nothing stands the neighbours keep a goat. */
  stands?: Readonly<Record<string, Stands>>;
  /** The next places, if they lie so close that fields would meet, and how much more of the land between is theirs: 1 is half of it. */
  beside?: readonly (Pt & { share: number })[];
}
export type LotSize = 's' | 'm' | 'l';
/** `s` for a watch house, `m` for an inn, a smithy or a chapel, `l` for a hall or a keep. `from`: when somebody may build there. */
export interface LotAsk { readonly name: string; readonly size: LotSize; readonly from: TownStage }
/** `works`: they are still at it. `harmed`: it burnt, and there is a scaffold before it. */
export interface Stands { readonly kind: StructureKind; readonly state?: 'works' | 'harmed' }
export type Boundary = 'low_wall' | 'hedge' | 'fence' | 'wattle';

/** `main`: the roads that come in run on as these. `side`: leads from one to another. `lane`: behind the gardens, or out to the fields. */
export type StreetKind = 'main' | 'side' | 'lane';
export interface Street {
  id: number; kind: StreetKind; line: Line;
  /** Half its width where it is narrowest, and how much more it may be elsewhere (`halfAt`). */
  half: number; more: number;
  /** Metres cut off at its beginning, where it is the land's road again. */
  skip?: number;
  /** The first stage at which it is there. */
  from: TownStage;
  /** Goes on out of town at its beginning, or at its end. */
  out: [boolean, boolean];
}
/**
 * Where the street widens and people stand together. In a village a green of no particular shape, in a town a long wedge between
 * two rows of houses, which was the green once.
 */
export interface Market {
  /** Its outline: first along the edge of the street, then round the back. */
  rim: readonly Pt[];
  /** Where houses look at it: the lines their fronts stand on. */
  sides: readonly (readonly Pt[])[];
  /** Where a road may leave it at the back. */
  corners: readonly Pt[];
  /** Its middle, and the way from there to the street. */
  x: number; z: number; yaw: number;
  /** Half its length along the street, and half its depth where it is deepest. `wide`: at which end that is, 1 to the right as seen from its middle. */
  hx: number; hz: number; wide: 1 | -1;
  /** Between two rows of houses, or going to be one day; otherwise a bulge beside the lane. And whether it is grass still, not stones. */
  wedge: boolean; green: boolean;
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
  /** Kept for somebody (`TownInput.lots`), and what they are doing there. */
  lot?: string; state?: 'free' | 'works' | 'harmed';
}
export interface Door extends Pt { yaw: number }
/** A strip one walks on between a street and a door: laid stones, or trodden. */
export interface Path { points: Pt[]; half: number; laid: boolean; /** Outside, before a gate: what is trodden there looks like every other track of the country. */ track?: true }
/** Ground with a use of its own: what is dug, raked, trodden or laid with stones. */
export interface Patch extends Pt { hx: number; hz: number; yaw: number; of: 'yard' | 'soil' | 'gravel' | 'lawn' | 'mud' }
/** One man's strip in the open field: long, narrow, and bent because eight oxen need room to turn. */
export interface Strip { points: readonly Pt[]; half: number; crop: 'corn' | 'green' | 'plough' | 'stubble' | 'hay' }
/** `y`: height of its floor, if it has one. `foot`: metres of foundation below that. */
export interface Placed extends Structure { y?: number; foot?: number; /** One can go in. */ open?: true; plot?: number }
export interface Town {
  input: TownInput; x: number; z: number;
  streets: readonly Street[]; market: Market | null; plots: readonly Plot[];
  /** Houses, walls and everything large. */
  structures: readonly Placed[];
  /** What lies and stands about. */
  small: readonly Placed[];
  trees: readonly ScatterProp[];
  paths: readonly Path[]; patches: readonly Patch[]; strips: readonly Strip[];
  /** 'inn', 'cottage#2': a step before the door. */
  doors: ReadonlyMap<string, Door>;
  gates: readonly Door[];
  wake: Door; stone: Door; chest: Door | null;
  /** Metres from the middle to the last house, and to the end of the last field. */
  r: number; out: number;
  /** What found no room. */
  missing: readonly string[];
}

/** Work that can be put down after every piece. */
export type Steps<T> = Generator<void, T, void>;
