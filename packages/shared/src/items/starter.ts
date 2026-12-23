import type { ClassId } from '../data/types.ts';
import { armorBase } from './bases.ts';
import { lookKey } from './looks.ts';
import { emptyGear, type GearSlot, type ItemInstance } from './types.ts';

/** What people arrive in Briarvale with. It gives nothing: the first fights are tuned for somebody who has nothing. But nobody arrives naked. */
const KIT: Readonly<Record<ClassId, readonly (readonly [place: GearSlot, base: string, name: string, style: string, palette: string])[]>> = {
  warrior: [
    ['chest', armorBase('mail', 'chest'), 'Father\'s Old Mail', 'recruit', 'crimson'], ['legs', armorBase('mail', 'legs'), 'Mended Breeches', 'recruit', 'crimson'], ['feet', armorBase('mail', 'feet'), 'Third-Hand Boots', 'recruit', 'crimson'],
    ['mainhand', 'sword', 'Dull Sword', 'sword_crude', 'rust'], ['offhand', 'shield', 'Barrel Lid', 'shield_crude', 'walnut'],
  ],
  mage: [
    ['chest', armorBase('cloth', 'chest'), 'Apprentice\'s Smock', 'novice', 'teal'], ['legs', armorBase('cloth', 'legs'), 'Darned Trousers', 'novice', 'teal'], ['feet', armorBase('cloth', 'feet'), 'Thin Shoes', 'novice', 'teal'],
    ['mainhand', 'staff', 'Walking Stick', 'staff_crude', 'walnut'],
  ],
  ranger: [
    ['chest', armorBase('leather', 'chest'), 'Poacher\'s Vest', 'woodsman', 'moss'], ['legs', armorBase('leather', 'legs'), 'Muddy Breeches', 'woodsman', 'moss'], ['feet', armorBase('leather', 'feet'), 'Quiet Boots', 'woodsman', 'moss'],
    ['mainhand', 'bow', 'Boy\'s Bow', 'bow_crude', 'walnut'], ['offhand', 'quiver', 'Sack of Arrows', 'quiver_crude', 'walnut'],
  ],
};
export function starterGear(c: ClassId, uid: () => string): Record<GearSlot, ItemInstance | null> {
  const out = emptyGear();
  for (const [place, base, name, style, palette] of KIT[c]) {
    const slot = place === 'mainhand' && base === 'staff' ? 'twohand' : place as ItemInstance['slot'];
    out[place] = { uid: uid(), base, name, slot, rarity: 'common', ilvl: 1, req: 1, stats: {}, look: lookKey(slot, style, palette), bind: 'none' };
  }
  return out;
}
