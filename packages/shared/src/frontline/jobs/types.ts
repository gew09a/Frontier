import type { NodeId } from '../types.ts';
import type { Frame } from './anchor.ts';

/**
 * Work with one's hands and one's feet that somebody asks for, besides killing and gathering. Five kinds; each is a row in list.ts, and a quest names the row
 * (`act: 'job'` in tales/terms.ts). Nothing here decides who owns a place.
 *
 * - `free`: people are held in cages or tied to posts. One opens it, they run.
 * - `burn`: something of theirs one sets fire to. It burns, lies there black, and is there again later.
 * - `hold`: something is lit, planted or watched over, and they come for it in waves. Whoever stands by has a part in it.
 * - `walk`: somebody walks along a road, is set upon, fights a little himself, and waits for whoever falls behind.
 * - `trail`: tracks from spot to spot, and something at the end.
 */
export type JobKind = 'free' | 'burn' | 'hold' | 'walk' | 'trail';
/** What one puts one's hand to: how it looks (client render/frontline/jobBodies.ts), what it is called, what F does there. */
export interface Handle { readonly body: string; readonly name: string; readonly verb: string; readonly work: JobWork; /** Metres: how far it reaches from its middle, for hands and for feet. */ readonly r: number; /** One does not walk through it. */ readonly solid: number }
export type JobWork = 'use_job_open' | 'use_job_untie' | 'use_job_burn' | 'use_job_light' | 'use_job_tend' | 'use_job_track';

interface Row {
  readonly id: string;
  /** Whose ground it is. */ readonly node: NodeId;
  /** Where the arrow and the card say it is. */ readonly name: string; readonly blurb: string;
}
/** Things in a haunt (../haunts/list.ts), by its own measures. More of them than anybody is asked for: a second one who comes does not wait for the first. */
interface Hands extends Row { readonly haunt: string; readonly look: HandleId; readonly at: readonly (readonly [right: number, ahead: number, yaw?: number])[]; /** Until it is there again. */ readonly backMs: number }
export interface FreeJob extends Hands { readonly kind: 'free'; /** Who is in there, one after the other. */ readonly who: readonly string[]; readonly called: string; /** What they call out as they run. */ readonly says: readonly string[] }
export interface BurnJob extends Hands { readonly kind: 'burn' }
/** `waves`: who comes, one lot after the other, by the ids of enemies; drawn up for `made` people, and for more or fewer of them there are more or fewer (`lotFor`). */
interface Fought extends Row { readonly waves: readonly (readonly string[])[]; readonly made: number; readonly power: number }
export interface HoldJob extends Fought { readonly kind: 'hold'; readonly spot: Frame; readonly look: HandleId; /** Metres round it on which nothing grows; left out: as much as one needs to fight. */ readonly bare?: number; /** Read by everybody there when it begins, and when it is over. */ readonly begins: string; readonly holds: string; readonly lost: string }
export interface WalkJob extends Fought {
  readonly kind: 'walk'; /** Along this road, from so many metres out of its first place to so many. */ readonly road: readonly [NodeId, NodeId]; readonly from: number; readonly to: number;
  /** Who walks there, and what he says when he sets out, when it is over, and on the way when somebody asks. */ readonly who: { readonly name: string; readonly look: string; readonly sets: string; readonly there: string; readonly asked: string };
  /** What goes with him: beside the middle of the road, so many metres behind him. */ readonly with?: readonly { readonly body: string; readonly name: string; readonly aside: number; readonly behind: number }[];
  /** He takes so many times what a soldier takes before he falls. */ readonly strong: number;
}
export interface TrailJob extends Row {
  readonly kind: 'trail'; readonly from: Frame; readonly to: Frame; readonly look: HandleId; /** How many spots, the last one included. */ readonly marks: number; /** What the last one is, if it is something else. */ readonly last?: HandleId;
  /** What one reads at each. */ readonly says: readonly string[];
  /** Whoever lives at the end: all of them stand about there. */ readonly lair?: { readonly name: string; readonly blurb: string; readonly power: number; readonly foes: readonly (readonly [enemy: string, right: number, ahead: number])[] };
}
export type JobDef = FreeJob | BurnJob | HoldJob | WalkJob | TrailJob;

const handle = (body: string, name: string, verb: string, work: JobWork, r: number, solid = 0): Handle => ({ body, name, verb, work, r, solid });
export const HANDLES = {
  cage: handle('job_cage', 'Cage', 'Open the cage', 'use_job_open', 1.2, 1.15), stake: handle('job_stake', 'Prisoner', 'Untie the prisoner', 'use_job_untie', 0.5),
  tent: handle('job_tent', 'Vhar Tent', 'Set fire to the tent', 'use_job_burn', 2, 1.8), grain: handle('job_grain', 'Grain Store', 'Set fire to the grain', 'use_job_burn', 1.6, 1.5), ladders: handle('job_ladders', 'Siege Ladders', 'Set fire to the ladders', 'use_job_burn', 1.7, 1.2),
  engine: handle('job_engine', 'Siege Engine', 'Set fire to the siege engine', 'use_job_burn', 1.9, 1.7), boat: handle('job_boat', 'Vhar Boat', 'Set fire to the boat', 'use_job_burn', 1.6, 1.1),
  beacon: handle('job_beacon', 'Signal Beacon', 'Light the beacon', 'use_job_light', 0.9, 0.8), altar: handle('job_altar', 'Grave Light', 'Light the blessed lamp', 'use_job_light', 0.8, 0.6), well: handle('job_well', 'Village Well', 'Guard the well', 'use_job_tend', 1.3, 1.1),
  standard: handle('job_standard', 'Company Banner', 'Raise the banner', 'use_job_light', 0.6, 0.3), litter: handle('job_litter', 'Wounded Soldier', 'Tend the wounds', 'use_job_tend', 1),
  tracks: handle('job_tracks', 'Tracks', 'Look at the tracks', 'use_job_track', 1.2), ruts: handle('job_ruts', 'Wheel Tracks', 'Look at the wheel tracks', 'use_job_track', 1.2), chest: handle('job_chest', 'Hidden Chest', 'Open the chest', 'use_job_open', 0.9, 0.6),
} as const satisfies Readonly<Record<string, Handle>>;
export type HandleId = keyof typeof HANDLES;
