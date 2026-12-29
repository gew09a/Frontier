import type { DungeonPiece } from '../../dungeons/list.ts';
import type { FrontFoeId } from '../foes.ts';
import type { NodeId, Spot } from '../types.ts';

/**
 * Halls: the dungeons of the second world, and what they are to the war (docs/FRONTLINE.md, "Halls"). A hall stands somewhere in a land with a
 * door one can see from the road. While it stands it gives the enemy something; whoever clears it takes that away for some hours; and when enough
 * different people have cleared it, it is broken for good and somebody else moves in. Which halls there are is a list (list.ts).
 */
/** Of the place inside, as a zone. One hall has two of them, one for each of its lives. */
export type HallZone = `hall_${string}`;
/** What it does for them while it stands: better arms; men who get up again; more men. */
export type Gift = 'arms' | 'mends' | 'feeds';
export interface HallDef {
  /** For ever: it stands in saved games. */ id: string;
  name: string; /** One line that somebody says about it, in each of its lives. */ blurb: readonly [string, string];
  /** The place one says it lies near. */ near: NodeId;
  gift: Gift; /** Whom it gives it to. */ serves: readonly NodeId[];
  /** Its door: one comes out along `yaw`. */ at: Spot; /** What stands over the door: one of the fronts there are (dungeons/fronts.ts). */ front: string;
  /** What lies behind the door while it is theirs, and what once it has been broken. */ lives: readonly [HallZone, HallZone];
  /** Whose picture stands for it on the map. */ face: readonly [FrontFoeId, FrontFoeId];
}
/** What the list of all dungeons takes in. */
export type HallPieces = Readonly<Record<HallZone, DungeonPiece>>;

/** How it stands with one of them. Plain data, saved as it is. */
export interface HallState {
  /** Clears that have counted, and how many it takes: said with the first of them, null before that. */ done: number; of: number | null;
  /** Until then (the war's clock) it gives them nothing. */ coldUntil: number;
  /** Since when it is broken for good. */ brokenAt: number | null;
  /** Whose clear has counted, and when: the same people count again only after a while. */ by: Record<string, number>;
  /** How often it has been cleared at all, in both lives. */ ever: number;
}
export type Halls = Record<string, HallState>;
export type HallNews =
  /** `counted`: it has brought them nearer to breaking it; otherwise the same people were here a moment ago. */
  | { t: 'cleared'; hall: string; counted: boolean; done: number; of: number } | { t: 'broken'; hall: string } | { t: 'warm'; hall: string }
  /** In its second life. */ | { t: 'quiet'; hall: string };
