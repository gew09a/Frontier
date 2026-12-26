import type { ClassId } from '../data/types.ts';
import type { ItemInstance } from '../items/types.ts';

/** Messages about two players who stand before each other and exchange things. (`trade` is what one does at a merchant's.) */

/** One place of an offer: a piece of gear from the bag, or so many of a good. */
export type Offered = { uid: string } | { good: string; n: number };
export interface Offer { things: readonly Offered[]; coins: number }

export type BarterCommand =
  /** By name, or by entity id for somebody one can see. */
  | { k: 'ask'; name?: string; id?: number }
  /** What one says to somebody who has asked. */
  | { k: 'yes' } | { k: 'no' }
  /** My half, always whole. `n` counts them, and comes back with the answer: until then what I see is ahead of the server. */
  | { k: 'offer'; n: number; things: Offered[]; coins: number }
  /** My half is what I want to give; or I want to think about it again. */
  | { k: 'lock'; on: boolean }
  /** `rev`: which two halves I agree to. If they are others by now, I have not agreed to anything. */
  | { k: 'accept'; rev: number }
  | { k: 'end' };

export type BarterClientMsg = { t: 'barter'; cmd: BarterCommand };

export type WireThing = { item: ItemInstance } | { good: string; n: number };
export interface WireHalf { things: WireThing[]; coins: number; locked: boolean; accepted: boolean }
export interface WireBarter {
  /** Who stands before me. */
  name: string; classId: ClassId; level: number;
  /** Changes with everything that is put in or taken out, and is never the same again, in no other trade either. */
  rev: number;
  /** Server time from which on one may accept: so long everybody has to look at what has changed. */
  openAt: number;
  mine: WireHalf; theirs: WireHalf;
  /** The last of my offers that is in here. */
  n: number;
}

export type BarterServerMsg =
  /** null: withdrawn, answered or too late. */
  | { t: 'barterAsk'; from: string | null; until: number }
  /** The whole table, after every change. null: it is over. */
  | { t: 'barter'; barter: WireBarter | null };
