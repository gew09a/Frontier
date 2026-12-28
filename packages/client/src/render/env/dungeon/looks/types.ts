import type { DungeonGround } from '@frontier/shared';
import type { Life } from './abbeyLife.ts';
import type { BreathPlan } from '../world/breath.ts';
import type { FallPlan } from '../world/fall.ts';
import type { Box3, Solid, V3 } from '../world/field.ts';
import type { Mason } from '../world/mason.ts';
import type { NicheWall } from '../world/niches.ts';
import type { PagesPlan } from '../world/pages.ts';
import type { RockPaint } from '../world/paint.ts';
import type { DeadRows, RiverSky } from '../world/river.ts';
import type { SkyOpens } from '../world/evening.ts';
import type { RockKind } from '../world/rock.ts';

/**
 * What a dungeon looks like beyond its data: everything nobody touches. One file for each dungeon in this folder; one that has none is drawn as
 * dungeons always were. What people stand on, walk into and drown in comes from the shared data and is never written here.
 */
export type Rgb = readonly [number, number, number];
export type Outline = readonly (readonly [x: number, z: number])[];

export interface DistrictLook {
  /** Light that is simply there: from above, from the sides, from below. Linear; 0.3 is a dim room, 0.7 a cloudy day. */
  above: Rgb; beside: Rgb; below: Rgb;
  /** The air, as one sees it far off (a colour of the screen), and how much of it there is for each metre: 0.003 one sees 300 m, 0.012 eighty. */
  haze: string; thick: number;
  /** Mist that lies on the ground: how thick, up to which height, and how fast it thins out over that. */
  mist?: { thick: number; top: number; thins: number };
}
export interface LampLook { x: number; z: number; /** Over the ground there; or `at`, if it hangs somewhere else. */ up?: number; at?: number; hue: Rgb; /** How bright (1 a candle stand, 2 a brazier) and how many metres it reaches. */ k: number; reach: number; /** Trembles, and has a halo. */ flame?: number }
/** A piece out of `pieces/` where no prop of the data stands. */
export interface GreatLook { kind: string; x: number; z: number; /** Height of its foot; the ground there if left out. */ y?: number; yaw?: number; s?: number; v?: number }

/** Something built by hand for this one place, with the mason's tools (world/mason.ts, gothic.ts, hall.ts); and what of it keeps off light, roughly. */
export interface Work { name: string; /** What the wet has done to it: much, or little. */ paint: 'wet' | 'dry'; make: (m: Mason) => void; /** From so many metres on it is made a second time, by a mason who leaves the small things out (70). */ lod?: number; /** From so many on it is not there at all: for what stands inside and nobody sees from outside. */ hide?: number; solids?: readonly { solid: Solid; box: Box3 }[] }

export interface Look {
  /** Light and air by the word in RoomDef.district. The first one holds for whoever has none. */
  districts: Readonly<Record<string, DistrictLook>>;
  rock: { kind: RockKind; paint: RockPaint; seed: number; /** Metres between two points: 1 fine, 1.5 for what is large. */ cell: number };
  /** Air that no floor tells of: the valley over the water, a shaft, the space round a tower. Rooms are air by themselves. `lean`: how far its walls come forward and draw back. */
  hollows: readonly { shape: Outline; floor: number; top: number; lean?: number }[];
  /** Floors stand on rock that falls away beside them so steeply, metres down for each metre out; and the bottom of the water. */
  stands: { falls: number; bed: number };
  /** Round these places only slabs lie on the edge: where one is meant to step up and look down. */ flat?: readonly { x: number; z: number; r: number }[];
  mere?: { y: number; /** 0..1: how much of the picture is spent on what stands upside down in it. */ mirror: number };
  sky?: Omit<RiverSky, 'dead'> & { dead?: Omit<DeadRows, 'inside'>; /** How strongly nets of light wander over the ground. */ nets: number;
    /** It shivers from this place every so many seconds, and oftener once somebody has fallen. Everybody inside sees it at the same moment. */ toll?: { at: readonly [x: number, z: number]; /** With a clock of the data it goes out whenever this phase begins (docs/dungeon-ground.md, `clocks`), and `every` counts only as long as nobody has wound that clock. */ clock?: { id: string; phase: string }; every: number; then?: { boss: string; every: number } };
    /** Whose end lays it still. */ still?: string; /** And how it goes away altogether, when a clock of the data is started. */ opens?: SkyOpens };
  falls?: readonly (FallPlan & { /** All of it while this pool stands as high as `full`, a few threads at `choked`. */ pool?: { id: string; full: number; choked: number } })[];
  /** The one light with edges. */
  key?: { dir: V3; hue: Rgb; mid: V3; half: number };
  works?: readonly Work[];
  niches?: readonly NicheWall[];
  /** Windows that go out one by one once somebody has fallen: round this place, those over this height, in so many seconds. */ goesOut?: { boss: string; at: readonly [x: number, z: number]; r: number; over: number; within: number };
  /** What drifts over all of it once somebody has fallen. */
  pages?: PagesPlan & { boss: string };
  /** Rooms whose walls get no windows: something else stands right before them. */
  blind?: readonly string[];
  /** Where a piece of this look is let into a wall, a window for instance: there the wall is left open. In the world's metres; `half` its width, and where it begins, where its arch springs and how high that is. */
  openings?: readonly { x: number; z: number; half: number; sill: number; spring: number; rise: number }[];
  /** Walls under the open sky that end at a given height round some place, because a roof of this look lies on them. */
  capped?: readonly { x: number; z: number; r: number; top: number }[];
  /** Ways through the rock with walls and a vault of their own: no rock shows in them. */
  lined?: readonly string[];
  /** Rooms whose walls and roofs are not made from the plan, because a piece or a work stands there. */
  bare?: readonly string[];
  /** Steam, smoke, embers, drops: whatever goes up or comes down by itself. All of it is one call. */ breath?: readonly BreathPlan[];
  /** Whatever else goes on there by itself. */ life?: (g: DungeonGround) => Life;
  /** What the walls of a room are made of, by its id; stone if nothing is said. */ walls?: Readonly<Record<string, 'stone' | 'timber'>>;
  lamps: readonly LampLook[];
  great?: readonly GreatLook[];
}
