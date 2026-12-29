import type { Doing } from '../../data/pastimes.ts';
import type { Structure } from '../../frontier/layout.ts';
import type { Ready } from '../places/types.ts';
import type { PlotKind, Spot } from '../types.ts';

/** What stands at a node and who is there: the answer of `layout(node, state)`. Pure, and the same on both sides. Keys stay the same whatever the state. */
export type FrontThingKind = 'banner' | 'fire' | 'gate' | 'shrine' | 'board' | 'forge' | 'barracks' | 'tower' | 'stores' | 'wagon' | 'cage' | 'portal';
/** What one can walk up to and do something with. */
export interface FrontThing extends Spot { readonly key: string; readonly kind: FrontThingKind; /** Whose it is. */ readonly of: 'us' | 'them'; readonly plot?: PlotKind }
/** Where people of the crossing are, and what they do there; `look` is a look of the character registry, animals too. */
export interface FrontPerson extends Spot { readonly key: string; readonly look: string; readonly doing: Doing | 'stand' | 'lie' | 'carry' | 'guard'; /** `carry`: there and back again. */ readonly to?: { readonly x: number; readonly z: number } }
/** Where a soldier of the garrison stands, the most important place first: take as many as there are soldiers. */
export interface FrontPost extends Spot { readonly key: string; readonly at: 'gate' | 'banner' | 'tower' | 'fire' | 'yard' | 'round'; /** Back and forth along this. */ readonly route?: readonly { readonly x: number; readonly z: number }[] }
/** `camp`: number of the outer camp, or the captain's. The first ones are there at any alert; `from`: only from this step on (0 scouts, 1 militia, 2 warband, 3 siege). */
export interface FrontFoe extends Spot {
  readonly key: string; readonly camp: number | 'captain'; readonly role: 'foot' | 'shot' | 'heavy' | 'caster' | 'beast' | 'captain' | 'folk' | 'levy' | 'dog' | 'lead'; readonly roam: number; readonly from: 0 | 1 | 2 | 3;
  /** Only at these steps of alarm, first and last, whatever `from` says. */ readonly steps?: readonly [Ready, Ready];
  /** Those with the same number help each other; left out: all of the captain's do. */ readonly pair?: number;
  /** Starts nothing, but has an axe within reach. */ readonly mild?: true;
  /** What he does there most of the time, turned towards this spot. */ readonly habit?: { readonly doing: Doing; readonly x: number; readonly z: number };
  /** Back and forth along this. */ readonly route?: readonly Pt2[];
}
interface Pt2 { readonly x: number; readonly z: number }
export interface NodeLayout {
  /** Changes when, and only when, anything here does. */ readonly key: string;
  readonly structures: readonly Structure[];
  /** Circles in which nothing grows. */ readonly scatterCleared: readonly { x: number; z: number; r: number }[];
  /** Beaten ground, for the painter: 0.34 earth, 0.7 cobbles. */ readonly yards: readonly { x: number; z: number; r: number; grade: number }[];
  readonly things: readonly FrontThing[]; readonly people: readonly FrontPerson[]; readonly posts: readonly FrontPost[]; readonly foes: readonly FrontFoe[];
}
/** What the state of a node does not say. */
export interface LayoutMore {
  /** Outer camps that have fallen, by number. Left out: the first ones, as many as `weak` says. */ fallen?: readonly number[];
  /** Parts of a war camp before the walls; they are numbered after the outer camps, for `fallen` too. */ parts?: number;
  /** 0 to 1 while wagons for somebody else's node are loaded in the yard here; left out or null: nobody loads. */ loading?: number | null;
}
