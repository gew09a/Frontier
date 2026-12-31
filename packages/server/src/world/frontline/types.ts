import type { BookLine, Convoy, Council, DidLog, Halls, NodeId, NodeState, OrderRecord, OutpostId, OutpostWar, OutpostsWar, Troubles, WarState } from '@frontier/shared/frontline';

/** What the second world's war hands to the database: the nodes that have changed, everybody on the road (left out: nothing has changed there), and every land as a whole. `more`: whatever the war wants to remember besides, small. */
export interface FrontChange extends Pick<WarState, 'lands' | 'budget' | 'now' | 'next'> {
  nodes?: Partial<Record<NodeId, NodeState>>;
  convoys?: readonly Convoy[];
  more?: Record<string, unknown>;
  /** The front that moves (outposts/): what belongs to all of it, and the outposts that have changed; `anew`: these are all of them, whatever was there before was of another front. Left out: it does not move here. */ outposts?: FrontOutposts;
  /** Trouble behind the lines (incidents/); left out: as it was. */ trouble?: Troubles; /** Who has just emptied an ancient cache. */ caches?: readonly FrontCacheTaken[];
  /** How it stands with the halls (halls/); left out: as it was. */ halls?: Halls; /** Who has been seen today for the first time. */ about?: readonly FrontSeen[];
  /** What the game master has counted, and orders that are new or have changed (master/). */ council?: Omit<Council, 'orders'>; orders?: readonly OrderRecord[];
  /** Only ever added to: what people can read the next day. */
  history?: readonly { node: NodeId | null; kind: string; text: string }[];
}
export interface FrontOutposts { key: string; anew: boolean; rest: Omit<OutpostsWar, 'key' | 'posts'>; posts: Readonly<Partial<Record<OutpostId, OutpostWar>>> }
/** What was there when the server last ran. A node or a land that is missing had never changed, could not be read, or did not exist yet. */
export interface FrontSaved extends Pick<WarState, 'budget' | 'now' | 'next' | 'convoys'> { lands: Partial<WarState['lands']>; nodes: Partial<Record<NodeId, NodeState>>; more: Record<string, unknown>; /** As it was written: whoever reads it checks it. */ trouble?: unknown; /** The halls, as they were written, and who has been here this week. */ halls?: unknown; /** The front that moves, put together again as it was written: whoever reads it checks it (outpostsFrom). */ outposts?: unknown; about?: readonly FrontSeen[]; /** Of this week and the one before. */ caches?: readonly FrontCacheTaken[]; /** The last ones, as they were written. */ orders?: readonly unknown[]; /** The last pages of the book, oldest first. */ book?: readonly BookLine[] }
/** Somebody was here on that day, counted from 1970. */
export interface FrontSeen { character: string; day: number }
/** An ancient cache (incidents/caches.ts): who, which one, and in which week. */
export interface FrontCacheTaken { character: string; place: string; week: number }

/** Of a character, in this world only. Replaced as a whole, never changed: that is how the saver sees that there is something to save. */
/** `did`: what he has done (gear/did.ts). `learned`: his lessons (gear/learning.ts); null: he is from before there were any, and nobody has told him yet. */
export interface FrontPerson { readonly did: DidLog; readonly learned: readonly string[] | null; /** By the id of an effect or a kind of weapon: how far he has come. */ readonly mastery: Readonly<Record<string, number>> }
export const NOBODY_YET: FrontPerson = { did: {}, learned: [], mastery: {} };
