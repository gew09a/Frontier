import type { Doing } from '../../data/pastimes.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import type { NodeDef, PlotKind } from '../types.ts';

/**
 * What stood in this country before we came (DESIGN-2, B). A node says which kind it is and nothing more: what that means is in kinds.ts,
 * so a further land is a list of nodes and no code.
 */
export type PlaceKind = 'village' | 'works' | 'post' | 'town' | 'warcamp';
export const placeOf = (n: Pick<NodeDef, 'place' | 'ring'>): PlaceKind => n.place ?? (n.ring === 4 ? 'town' : 'village');

/** How awake a place of theirs is. One sees it, and it marches in: asleep (people at work, two guards), warned (barricades, militia, the children gone), held (soldiers, towers, patrols), besieged (they expect us). */
export type Ready = 0 | 1 | 2 | 3;
export const READY_WORDS = ['Unprepared', 'On alert', 'Reinforced', 'Ready for a siege'] as const;

/** Something that stands there: so far right of the middle, so far ahead of it, turned by so much. */
export type Piece = readonly [kind: StructureKind, right: number, ahead: number, yaw?: number, s?: number];
/** Somebody at work: where, what at, and which way he looks (at a spot right and ahead of the middle). */
export type Hand = readonly [doing: Doing, right: number, ahead: number, toRight: number, toAhead: number];
/** A corner in which something is done. `r`: metres it wants. */
export interface Corner { readonly r: number; readonly pieces: readonly Piece[]; readonly hands: readonly Hand[]; /** Beasts that stand about in it, by their look. */ readonly beasts?: readonly string[] }
/** Somebody's house: what is left of it after a fight, and what we make of it when we mend. */
export interface Home { readonly kind: StructureKind; readonly r: number; /** Half its depth: where the door is. */ readonly door: number; readonly s?: number; readonly hurt: StructureKind; readonly mended: StructureKind; /** Its middle is the middle of its ground. */ readonly flush?: true }

/** By step of alarm. */
type Steps<T> = readonly [asleep: T, warned: T, held: T, besieged: T];
export interface PlaceDef {
  /** One word for signs. */ readonly word: string;
  readonly homes: readonly Home[];
  /** Huts about the open middle, close together. Those who come after pull down every other one. */ readonly close: readonly Home[];
  /** Hides hung up to dry and the like, about the houses; painted masts that one sees from the road. */ readonly racks: number; readonly masts: number; /** Pens for beasts beside the roads that lead in. */ readonly pens: number;
  /** Whoever commands sits before this. */ readonly seat: Pick<Home, 'kind' | 's' | 'hurt'>;
  /** What stands on the ground of our plots before there is anything of ours, and what a fight leaves of it. */
  readonly plots: Readonly<Record<PlotKind, { readonly pieces: readonly Piece[]; readonly hurt: StructureKind | null }>>;
  /** The line round it: how much of it stands, nearest to the gates first, and how many towers. */
  readonly wall: { readonly kind: StructureKind; readonly gate: StructureKind; readonly share: Steps<number>; readonly gates: Ready; readonly tower: StructureKind; readonly towers: Steps<number>; /** It stands whoever has it, until we put stone in its place. */ readonly stays?: true };
  /** Tents of soldiers, each lot round a fire. */ readonly lots: Steps<number>;
  /** How many corners in which the good of the place is made, and how many fields. */ readonly corners: number; readonly fields: number;
  /** People at work, besides those in the corners. */ readonly folk: number; readonly dogs: number; readonly children: number;
}
