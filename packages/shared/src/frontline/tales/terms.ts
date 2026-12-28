import type { Good, NodeId, PlotKind } from '../types.ts';

/** What a quest of the second world says besides what every quest says (realm/tale.ts). Types only: the old world's files read this too. */

/** How a node stands, as far as quests go: theirs, no longer theirs and not yet ours (a banner, wagons), ours at the front, ours at peace. */
export type Stand = 'theirs' | 'taken' | 'front' | 'peace';
/**
 * What one does in the war. The rules of the war report it (server world/frontline/tales), and what the land itself shows counts as well:
 * a camp that somebody else has broken is broken.
 */
export type WarAct =
  /** An outer camp falls, the captain falls, the banner has held. */ 'camp' | 'captain' | 'held'
  /** A hand with the loading, a wagon walked home, raiders or a warband beaten. */ | 'load' | 'walk' | 'raid'
  /** The first tents stand; that building stands. */ | 'ours' | 'plot'
  /** Something made at a bench, and kept. */ | 'made';
export interface WarGoal { t: 'war'; act: WarAct; /** There. Left out: wherever. */ node?: NodeId; plot?: PlotKind }

export interface FrontTerms {
  /** Whose fortunes open and close it. */
  node: NodeId;
  /** It is told while the node stands like this. */
  open: readonly Stand[];
  /** Whoever has it keeps it while the node stands like this. When that ends it is paid, done or not. Left out: always. */
  keep?: readonly Stand[];
  /** Pieces of a material that are handed over with it, and what the stores of the node get for them. */
  takes?: { of: readonly string[]; n: number; good: Good };
  /** Posted on the board, when there is a reason to: which kind of work it is (board.ts). */
  board?: string;
  /** Nobody is led there by the arrow, but whoever comes by is asked. */
  aside?: true;
}
