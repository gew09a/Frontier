import type { ArmorClass, GearRole, GearSlot, ItemInstance, ItemStats, Rarity } from '../items/types.ts';
import type { Goods } from '../data/goods.ts';

/** What client and server tell each other about gear. */
export type GearClientMsg =
  /** `place`: which finger, or which of the two trinkets. Left out: wherever it makes most sense. */
  | { t: 'equip'; uid: string; place?: GearSlot }
  /** `at`: where in the bag it should land. */
  | { t: 'unequip'; slot: GearSlot; at?: number }
  /** One ring for the other. */
  | { t: 'swapWorn'; a: GearSlot; b: GearSlot }
  | { t: 'destroyItem'; uid: string }
  /** Onto another item: they trade places. Onto an empty square: to the end. */
  | { t: 'moveItem'; uid: string; to: number }
  | { t: 'sortBag' };

export type GearDevCommand =
  /** `base`: what it is (ITEM_BASES), or the id of something made by hand (UNIQUES); then the rest is ignored. */
  | { k: 'giveItem'; base: string; ilvl: number; rarity?: Rarity }
  /** The second world: a rank, the crude kit again, something to pick up in front of one's feet, wear on everything (0 to 100 percent left), or how well the weapon in hand is known (percent), or the spell of many voices with so many helpers, or to the rare beast of that number. */
  | { k: 'front'; do: 'learn' | 'firsts' | 'kit' | 'arms' | 'wear' | 'mastery' | 'chorus' | 'old' | 'marks' | 'hour' | 'great' | 'camp' | 'cave' | 'job'; n?: number }
  /** A whole outfit of one level and rarity, put on at once. What was worn goes into the bag, or is gone if that is full. `set`: a matching suit from SETS instead. */
  | { k: 'giveSet'; ilvl: number; rarity: Rarity; role?: GearRole; armor?: ArmorClass; set?: string };

export interface InventoryState { bag: ItemInstance[]; gear: Record<GearSlot, ItemInstance | null>; /** What all of it gives together, sets included. Ratings, not shares. */ total: ItemStats; /** Copper. */ coins: number; /** Good → how many. Never zero. */ goods: Goods;
  /** The second world: so many of these came out of a share, and are his to use and not to give away (frontline/gear/shares.ts). Never more than there are. */ kept?: Goods }
