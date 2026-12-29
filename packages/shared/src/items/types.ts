import type { Made } from '../crafts/types.ts';
import type { ClassId } from '../data/types.ts';

/** The words everything about gear is written in. No rules here, and no numbers: those are in equip.ts and budget.ts. */

/** The places on a character. One item each. */
export type GearSlot =
  | 'head' | 'neck' | 'shoulders' | 'back' | 'chest' | 'wrists' | 'hands' | 'waist' | 'legs' | 'feet'
  | 'finger1' | 'finger2' | 'trinket1' | 'trinket2' | 'mainhand' | 'offhand';
export const GEAR_SLOTS: readonly GearSlot[] = [
  'head', 'neck', 'shoulders', 'back', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'finger1', 'finger2', 'trinket1', 'trinket2', 'mainhand', 'offhand',
];

/** What an item is made for. A ring does not care which finger; a two-handed weapon takes both hands. */
export type ItemSlot = 'head' | 'neck' | 'shoulders' | 'back' | 'chest' | 'wrists' | 'hands' | 'waist' | 'legs' | 'feet' | 'finger' | 'trinket' | 'mainhand' | 'offhand' | 'twohand';
export const ITEM_SLOTS: readonly ItemSlot[] = ['head', 'neck', 'shoulders', 'back', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'finger', 'trinket', 'mainhand', 'offhand', 'twohand'];

/** The pieces that come in cloth, leather and mail. Cloaks are cloth, and everybody wears them. */
export type ArmorSlot = 'head' | 'shoulders' | 'chest' | 'wrists' | 'hands' | 'waist' | 'legs' | 'feet';
export const ARMOR_SLOTS: readonly ArmorSlot[] = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'];
export type ArmorClass = 'cloth' | 'leather' | 'mail';
export const ARMOR_CLASSES: readonly ArmorClass[] = ['cloth', 'leather', 'mail'];

export type OneHanded = 'sword' | 'axe' | 'mace' | 'dagger' | 'wand' | /** Drawn with both hands, but the quiver goes with it. */ 'bow';
export type TwoHanded = 'greatsword' | 'greataxe' | 'maul' | 'staff';
export type OffHand = 'shield' | /** A blade made for the left hand. */ 'offblade' | 'orb' | 'tome' | 'quiver';
export type WeaponType = OneHanded | TwoHanded | OffHand;
export const WEAPON_TYPES: readonly WeaponType[] = ['sword', 'axe', 'mace', 'dagger', 'wand', 'bow', 'greatsword', 'greataxe', 'maul', 'staff', 'shield', 'offblade', 'orb', 'tome', 'quiver'];

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | /** Made by hand, one of a kind (uniques.ts). */ 'legendary';
export const RARITIES: readonly Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

/**
 * What an item can give. `power`, `armor` and `hp` are plain amounts. The others are shares: 0.02 is two percent.
 * `haste`: auto-attacks and casts take less time. `guard`: less damage taken, of every kind. `spirit`: more healing done,
 * and mana and focus come back faster.
 */
export interface ItemStats { power?: number; armor?: number; hp?: number; crit?: number; haste?: number; guard?: number; spirit?: number }
export type StatId = keyof ItemStats;
export const STAT_IDS: readonly StatId[] = ['power', 'armor', 'hp', 'crit', 'haste', 'guard', 'spirit'];

/** `equip`: becomes yours when you put it on. `pickup`: was made yours the moment you got it. */
export type Bind = 'none' | 'equip' | 'pickup';

/** A concrete item. This exact shape is what gets persisted, and it never changes except for `bound`. */
export interface ItemInstance {
  uid: string;
  /** What it is: a key of ITEM_BASES. */
  base: string;
  name: string;
  slot: ItemSlot;
  rarity: Rarity;
  ilvl: number;
  /** Level needed to wear it. */
  req: number;
  stats: ItemStats;
  /** `<slot>/<style>/<palette>`, see looks.ts. */
  look: string;
  bind: Bind;
  /** Nobody else will ever wear it. */
  bound?: boolean;
  /** Made by hand: a key of UNIQUES, which knows its story. */
  unique?: string;
  /** Somebody has made it: who, of what, and to what purpose (crafts/). */
  made?: Made;
  /** The second world: milliseconds of fighting it has seen (frontline/gear/wear.ts). */
  worn?: number;
  /** The second world: what is marked on it (frontline/gear/marks). */
  mark?: string;
}

export type WornGear = Readonly<Record<GearSlot, ItemInstance | null>>;
export const emptyGear = (): Record<GearSlot, ItemInstance | null> => Object.fromEntries(GEAR_SLOTS.map((s) => [s, null])) as Record<GearSlot, ItemInstance | null>;

/** What somebody is after in a piece of gear. */
export type GearRole = 'damage' | 'tank' | 'heal';

export interface ItemBase {
  id: string;
  /** What anybody would call it. */
  name: string;
  slot: ItemSlot;
  /** Armour in one of the three classes. */
  armor?: ArmorClass;
  weapon?: WeaponType;
  /** Null: everybody. */
  classes: readonly ClassId[] | null;
}
