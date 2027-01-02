import type { Did } from '../gear/did.ts';
import type { Good, NodeId, PlotKind } from '../types.ts';
import type { BoardTerms } from './work.ts';

/** What a quest of the second world says besides what every quest says (realm/tale.ts). Types only: the old world's files read this too. */

/** How a node stands, as far as quests go: theirs, no longer theirs and not yet ours (a banner, wagons), ours at the front, ours at peace. */
export type Stand = 'theirs' | 'taken' | 'front' | 'peace';
/**
 * What one does in the war. The rules of the war report it (server world/frontline/tales), and what the land itself shows counts as well:
 * a camp that somebody else has broken is broken.
 */
export type WarAct =
  /** An outer camp falls, the captain falls, the banner has held. */ 'camp' | 'captain' | 'held'
  /** A hand with the loading, a wagon walked home, raiders or a warband beaten, soldiers stopped who were to hold a place of theirs. */ | 'load' | 'walk' | 'raid' | 'stop'
  /** The first tents stand; that building stands. */ | 'ours' | 'plot'
  /** A hall cleared to its end (halls/): `hall` says which. */ | 'hall'
  /** Trouble behind the lines ended, a war gate, a den, a ruin (incidents/): `wild` says where. */ | 'trouble'
  /** Something made at a bench, and kept. */ | 'made'
  /** By hand at a building ground there; something brought for its stores; gear handed in for its soldiers. */ | 'build' | 'give' | 'spare'
  /** What only he himself has done, wherever: soldiers have come to his horn, a cache is open (`wild`), he has something rare in his hands, there is a mark on something of his, he has a weapon in his hands that he or somebody else has made. */ | 'horn' | 'cache' | 'rare' | 'mark' | 'wear'
  /** A picket of theirs on one of the roads round it has fallen; their line before it is broken; goods brought for our siege camp there; it has been held against those who came to have it back. */ | 'picket' | 'breach' | 'bring' | 'defend'
  /** Standing by something that wants to be stood by, at `at`, until whatever comes for it has stopped coming (server .../tales/watch.ts). */ | 'watch'
  /** A job for one's hands or feet (../jobs): somebody freed, something burnt, held, walked home, followed: `job` says which. */ | 'job'
  /** Anything that is counted of what one does (gear/did.ts), from now on: `what` says what. */ | 'did';
export interface WarGoal { t: 'war'; act: WarAct; /** `watch`: where. */ at?: { readonly x: number; readonly z: number }; /** `made`: nothing else will do. */ only?: 'weapon'; /** Only what happens from now on: what others have done before is no help. */ fresh?: true; /** There. Left out: wherever. */ node?: NodeId; /** That building; with `made`: at the bench in it. */ plot?: PlotKind; hall?: string; wild?: string; job?: string; what?: Did; /** Different ones, and of all he has ever done. */ kinds?: true }

export interface FrontTerms {
  /** Whose fortunes open and close it. */
  node: NodeId;
  /** It is told while the node stands like this. */
  open: readonly Stand[];
  /** Whoever has it keeps it while the node stands like this. When that ends it is paid, done or not. Left out: always. */
  keep?: readonly Stand[];
  /** Told only when that building of the node stands. */ stands?: PlotKind;
  /** Told only when one of these is ours (`least`: so many of them), and only as long as none of those is. */ ours?: readonly NodeId[]; least?: number; theirs?: readonly NodeId[];
  /** Told only when wagons could set out for it: far out they come from a place with walls. */ yard?: true;
  /** Not told any more once he has, or has done, one of these. */
  not?: readonly string[];
  /** Pieces of a material that are handed over with it, and what the stores of the node get for them. */
  takes?: { of: readonly string[]; n: number; good: Good };
  /** Hangs on a war board, when there is a reason to: which kind of work it is, and where (work.ts). */
  board?: BoardTerms;
  /** Said instead of what is usually said when the war has already done the first thing it asks for: nobody is sent to kill somebody who lies there dead. */ late?: string;
  /** And when it has done all of it: whoever comes to a banner that has held is not told to plant it. */ over?: string;
  /** It leads on through the land: the arrow has him do what there is to do here first, and then this, before anything further off. */ leads?: true;
  /** Nobody is led there by the arrow, but whoever comes by is asked. */
  aside?: true;
}
