import type { ClassId } from '../../data/types.ts';
import { ITEM_BASES, armorBase } from '../../items/bases.ts';
import { statsOf } from '../../items/generate.ts';
import { lookKey } from '../../items/looks.ts';
import { ARMOR_SLOTS, emptyGear, type ArmorClass, type GearSlot, type ItemInstance } from '../../items/types.ts';
import { BASE_LEVEL } from './scale.ts';

/**
 * What the camp hands to everybody who comes through: something for every place, as good as level 12 is dressed today. It costs nothing, brings
 * nothing, and is the one thing over here that never wears out, so that nobody ever stands there with empty hands.
 */
type Row = readonly [base: string, name: string, style: string, palette: string];
const JEWELS: Readonly<Partial<Record<GearSlot, Row>>> = {
  neck: ['amulet', 'Iron Key', 'jewel', 'iron'], finger1: ['ring', 'Wire Ring', 'jewel', 'iron'], finger2: ['ring', 'Bronze Ring', 'jewel', 'bronze'],
  trinket1: ['charm', 'Small Charm', 'jewel', 'bronze'], trinket2: ['ember', 'Tinderbox', 'jewel', 'iron'],
};
const SUIT: Readonly<Record<ClassId, { armor: ArmorClass; style: string; palette: string; cloak: string; words: readonly string[] }>> = {
  warrior: { armor: 'mail', style: 'scrap', palette: 'iron', cloak: 'undyed', words: ['Dented Helm', 'Old Pauldrons', 'Patched Hauberk', 'Tin Bracers', 'Worn Gauntlets', 'Rope Belt', 'Old Leggings', 'Old Boots'] },
  mage: { armor: 'cloth', style: 'rags', palette: 'slate', cloak: 'undyed', words: ['Old Hood', 'Wool Mantle', 'Worn Robe', 'Worn Cuffs', 'Wool Gloves', 'Rope Sash', 'Wool Trousers', 'Old Shoes'] },
  ranger: { armor: 'leather', style: 'hide', palette: 'moss', cloak: 'undyed', words: ['Leather Hood', 'Leather Spaulders', 'Leather Jerkin', 'Leather Bracers', 'Leather Gloves', 'Leather Belt', 'Leather Breeches', 'Leather Boots'] },
};
/** The first is in the hands, the other in the bag: whoever wants to know how it feels should not have to ask. */
const ARMS: Readonly<Record<ClassId, readonly (readonly Row[])[]>> = {
  warrior: [[['sword', 'Crude Sword', 'sword_crude', 'iron'], ['shield', 'Crude Shield', 'shield_crude', 'walnut']], [['greataxe', 'Crude Great Axe', 'greataxe_crude', 'iron']]],
  mage: [[['staff', 'Crude Staff', 'staff_crude', 'walnut']], [['wand', 'Crude Wand', 'wand_crude', 'walnut'], ['orb', 'Glass Orb', 'orb_crude', 'iron']]],
  ranger: [[['bow', 'Crude Bow', 'bow_crude', 'walnut'], ['quiver', 'Crude Quiver', 'quiver_crude', 'walnut']], [['crossbow', 'Crude Crossbow', 'crossbow_crude', 'iron']]],
};
function crude(c: ClassId, [base, name, style, palette]: Row, uid: string): ItemInstance {
  const b = ITEM_BASES[base]!;
  return { uid, base, name, slot: b.slot, rarity: 'common', ilvl: BASE_LEVEL, req: 1, stats: statsOf(b, BASE_LEVEL, 'common', {}), look: lookKey(b.slot, style, palette), bind: 'none' };
}
export function crudeKit(c: ClassId, uid: () => string): { gear: Record<GearSlot, ItemInstance | null>; bag: ItemInstance[] } {
  const gear = emptyGear(), s = SUIT[c], put = (i: ItemInstance, at: GearSlot): void => { gear[at] = i; };
  ARMOR_SLOTS.forEach((slot, n) => put(crude(c, [armorBase(s.armor, slot), s.words[n]!, s.style, s.palette], uid()), slot));
  put(crude(c, ['cloak', 'Old Cloak', 'tatter', s.cloak], uid()), 'back');
  for (const [at, row] of Object.entries(JEWELS)) put(crude(c, row, uid()), at as GearSlot);
  const [mine, other] = ARMS[c].map((rows) => rows.map((r) => crude(c, r, uid())));
  for (const i of mine!) put(i, i.slot === 'offhand' ? 'offhand' : 'mainhand');
  return { gear, bag: other ?? [] };
}
/** The one of its kind for a place, for whoever has just lost what was there. Null: the camp has none. */
export function crudeFor(c: ClassId, place: GearSlot, uid: () => string): ItemInstance | null { const { gear, bag } = crudeKit(c, uid); return gear[place] ?? bag.find((i) => i.slot === place) ?? null; }
/** It came from the crates of the camp: worth nothing, and never worn out. */
export const isCrude = (i: Pick<ItemInstance, 'rarity' | 'ilvl' | 'made'>): boolean => i.rarity === 'common' && i.ilvl <= BASE_LEVEL && !i.made;
/** The camp's things as they are handed out today, for whoever has some from before: they give what a crude thing gives, whenever it was packed. */
export const asHandedOut = (i: ItemInstance): ItemInstance => { const b = ITEM_BASES[i.base], now = isCrude(i) && b ? statsOf(b, BASE_LEVEL, 'common', {}) : i.stats; return JSON.stringify(now) === JSON.stringify(i.stats) ? i : { ...i, stats: now }; };
