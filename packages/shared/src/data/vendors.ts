import { BOOKS } from '../realm/books.ts';
import type { RealmId } from '../realm/ids.ts';
import { gearFor, type GearPay } from '../realm/rewards.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { GOODS } from './goods.ts';
import { ITEM_BASES, rollItem, type ItemInstance, type Rarity } from './items.ts';
import type { ClassId } from './types.ts';

/** Merchants. Goods never run out; gear is always the same piece, made for the class of whoever asks. */
export interface VendorDef {
  id: VendorId;
  /** Over the counter. */
  title: string;
  goods: readonly string[];
  gear: readonly { base: string; ilvl: number; rarity: Rarity }[];
  /** The same for merchants of the regions: only the part of the body, and what that means for a class is not their business. */
  racks?: readonly GearPay[];
}
export type VendorId = RealmId | 'weapons' | 'armor' | 'general' | 'herbs' | 'inn' | 'fish' | 'peddler';

const rack = (bases: readonly string[], ...stock: [number, Rarity][]) => bases.flatMap((base) => stock.map(([ilvl, rarity]) => ({ base, ilvl, rarity })));
export const VENDORS: Readonly<Record<VendorId, VendorDef>> = {
  weapons: { id: 'weapons', title: 'Ashhand Arms', goods: [], gear: rack(['sword', 'staff', 'bow'], [1, 'common'], [3, 'common'], [5, 'common'], [5, 'uncommon'], [7, 'uncommon']) },
  armor: { id: 'armor', title: 'Ashhand Armour', goods: [], gear: rack(['plate', 'robe', 'leather'], [1, 'common'], [3, 'common'], [5, 'common'], [5, 'uncommon'], [7, 'uncommon']) },
  general: { id: 'general', title: 'Barrowby\'s Sundries', goods: ['bread', 'potion', 'swift'], gear: rack(['charm'], [2, 'common'], [4, 'uncommon'], [6, 'uncommon']) },
  herbs: { id: 'herbs', title: 'The Still Room', goods: ['potion', 'swift', 'bark', 'might'], gear: [] },
  inn: { id: 'inn', title: 'The Gilded Lark', goods: ['bread', 'stew'], gear: [] },
  fish: { id: 'fish', title: 'Hesk\'s Smokehouse', goods: ['trout'], gear: [] },
  peddler: { id: 'peddler', title: 'Whatever Fell Off the Cart', goods: ['bread', 'potion', 'swift', 'bark'], gear: rack(['ember'], [5, 'uncommon'], [8, 'rare']) },
  ...Object.assign({}, ...BOOKS.map((b) => b.vendors)) as Record<RealmId, VendorDef>,
};

const usable = (base: string, c: ClassId): boolean => { const b = ITEM_BASES[base]; return !!b && (!b.classes || b.classes.includes(c)); };
const stock = new Map<string, readonly ItemInstance[]>();
/** What hangs on the wall for this class. The `uid` of a piece on sale names it: `stock:<vendor>:<n>`. */
export function vendorGear(v: VendorId, c: ClassId): readonly ItemInstance[] {
  const key = `${v}:${c}`;
  let list = stock.get(key);
  if (!list) stock.set(key, list = VENDORS[v].racks ? VENDORS[v].racks.map((g, i) => gearFor(g, c, `${v}:${i}`, `stock:${v}:${i}`)) : VENDORS[v].gear.flatMap((g, i) => (usable(g.base, c) ? [rollItem(g.base, g.ilvl, g.rarity, mulberry32(hashString(`${key}:${i}`)), `stock:${v}:${i}`)] : [])));
  return list;
}
export const vendorGood = (v: VendorId, id: string): boolean => VENDORS[v].goods.includes(id) && GOODS[id] !== undefined;
/** What can be taken back after selling it by mistake. */
export const BUYBACK_SIZE = 8;
