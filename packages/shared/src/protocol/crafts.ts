import type { TradeId } from '../crafts/types.ts';
import type { ItemInstance } from '../items/types.ts';

/** Making things, on the wire. What comes of it is worked out by the server alone: no message names a result, a level or a number. */
export type CraftClientMsg =
  /** `npc`: the anvil or bench one stands at. `tale`: for the one whose quest asks for it, and not for me. */
  | { t: 'craft'; do: 'make'; npc: number; pattern: string; of: string; cut: string; tale?: string }
  | { t: 'craft'; do: 'take'; npc: number; trade: TradeId }
  | { t: 'craft'; do: 'leave'; trade: TradeId }
  /** The second world: a mark onto a thing of mine, by its uid, or the one that is on it off again (frontline/gear/marks). */
  | { t: 'craft'; do: 'mark'; npc: number; uid: string; mark: string }
  | { t: 'craft'; do: 'unmark'; npc: number; uid: string }
  /** The second world: what the places of ours have put by for me (frontline/gear/shares.ts), at a bench. */
  | { t: 'craft'; do: 'share'; npc: number }
  /** The hide of a beast one has beaten. */
  | { t: 'skin'; id: number };

export type CraftServerMsg =
  /** All one knows of making things: on joining, and when it changes. `taken`: nodes one has emptied, and in how many ms they have grown again. */
  | { t: 'crafts'; trades: Readonly<Partial<Record<TradeId, number>>>; now: readonly TradeId[]; made: readonly string[]; taken: Readonly<Record<string, number>> }
  /** One stands at an anvil, or has asked whoever it belongs to. */
  | { t: 'workshop'; npc: number; trade: TradeId };

export type CraftEvent =
  /** For the one who made it. `tale`: it has gone to whoever wanted it. */
  | { e: 'marked'; item: ItemInstance; /** Off again. */ off?: true }
  | { e: 'crafted'; item: ItemInstance; trade: TradeId; first: boolean; points: number; hand: number; up: boolean; tale?: string };

export type CraftDevCommand =
  /** Points in a trade, and so many of everything there is to make things of. */
  | { k: 'craft'; hand?: number; stores?: number };
