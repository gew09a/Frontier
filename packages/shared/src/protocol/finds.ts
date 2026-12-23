import type { FindId } from '../finds/types.ts';
import type { ItemInstance } from '../items/types.ts';

/** Finds on the wire. What they are and what is written on them is shared data: FINDS[id]. */

/** How far one has come with a find. Told of: marked on the map, not seen yet. */
export type FindState = /** Told of. */ 0 | /** Found. */ 1 | /** Done there what there is to do. */ 2 | /** And whoever wanted to know has been told. */ 3;

export type FindClientMsg =
  /** At a find: do the nth thing one may do there (choicesOf). */
  { t: 'find'; npc: number; pick: number };

export type FindServerMsg =
  /** All of them on joining (`full`), afterwards what has changed. */
  | { t: 'finds'; full: boolean; known: Readonly<Record<string, FindState>> }
  /** Somebody answers, or one reads something. The window closes by itself when one walks away. */
  | { t: 'meet'; npc: number; id: FindId;
    /** What came of what I did. Null: I have only just come, and read what stands there. */
    says: string | null;
    got?: { coins?: number; goods?: Readonly<Record<string, number>>; items?: readonly ItemInstance[]; /** Finds I have been told of. */ told?: number };
    /** What I may do now, and for the rest why not. */
    open: readonly number[]; shut: Readonly<Record<string, string>>;
    /** The last part of a set was here: its id. */
    whole?: string };

/** For the one it happened to. `set`: the last part of it. */
export type FindEvent = { e: 'found'; id: FindId; how: 'found' | 'done' | 'set' };

export type FindDevCommand =
  /** Put me at a find: a whole id, or a kind, for the next one of it. */
  | { k: 'find'; id: string }
  /** Mark all of a country, or forget all I have found. */
  | { k: 'finds'; do: 'reveal' | 'forget' };
