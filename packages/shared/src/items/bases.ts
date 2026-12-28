import { AT_HOME } from '../which.ts';
import type { ClassId } from '../data/types.ts';
import { ARMOR_CLASSES, ARMOR_SLOTS, type ArmorClass, type ItemBase, type ItemSlot, type WeaponType } from './types.ts';

/** Who may wear and wield what. The first armour class is the one a class is meant to end up in. */
export const CLASS_ARMOR: Readonly<Record<ClassId, readonly ArmorClass[]>> = { warrior: ['mail', 'leather', 'cloth'], mage: ['cloth'], ranger: ['leather', 'cloth'] };
export const CLASS_WEAPONS: Readonly<Record<ClassId, readonly WeaponType[]>> = {
  warrior: ['sword', 'axe', 'mace', 'greatsword', 'greataxe', 'maul', 'shield', 'offblade'], mage: ['staff', 'wand', 'dagger', 'orb', 'tome'], ranger: ['bow', 'quiver'],
};
export const WEAPON_SLOT: Readonly<Record<WeaponType, 'mainhand' | 'offhand' | 'twohand'>> = {
  sword: 'mainhand', axe: 'mainhand', mace: 'mainhand', dagger: 'mainhand', wand: 'mainhand', bow: 'mainhand', greatsword: 'twohand', greataxe: 'twohand', maul: 'twohand', staff: 'twohand',
  shield: 'offhand', offblade: 'offhand', orb: 'offhand', tome: 'offhand', quiver: 'offhand',
};
const CLASSES3: readonly ClassId[] = ['warrior', 'mage', 'ranger'];
const wearers = (a: ArmorClass): readonly ClassId[] | null => { const c = CLASSES3.filter((k) => CLASS_ARMOR[k].includes(a)); return c.length === 3 ? null : c; };

/** Chest pieces keep the short ids they were saved under in the first version. */
const CHEST: Readonly<Record<ArmorClass, string>> = { cloth: 'robe', leather: 'leather', mail: 'plate' };
export const armorBase = (armor: ArmorClass, slot: ItemBase['slot']): string => (slot === 'chest' ? CHEST[armor] : `${armor}_${slot}`);
const PIECE: Readonly<Record<ArmorClass, Readonly<Record<string, string>>>> = {
  cloth: { head: 'Cowl', shoulders: 'Mantle', chest: 'Robe', wrists: 'Cuffs', hands: 'Gloves', waist: 'Sash', legs: 'Trousers', feet: 'Shoes' },
  leather: { head: 'Hood', shoulders: 'Spaulders', chest: 'Jerkin', wrists: 'Bracers', hands: 'Gloves', waist: 'Belt', legs: 'Breeches', feet: 'Boots' },
  mail: { head: 'Helm', shoulders: 'Pauldrons', chest: 'Hauberk', wrists: 'Vambraces', hands: 'Gauntlets', waist: 'Girdle', legs: 'Chausses', feet: 'Sabatons' },
};
export const ARMOR_NAMES: Readonly<Record<ArmorClass, string>> = { cloth: 'Cloth', leather: 'Leather', mail: 'Mail' };
export const WEAPON_NAMES: Readonly<Record<WeaponType, string>> = {
  sword: 'Sword', axe: 'Axe', mace: 'Mace', dagger: 'Dagger', wand: 'Wand', bow: 'Bow', greatsword: 'Greatsword', greataxe: 'Greataxe', maul: 'Maul', staff: 'Staff',
  shield: 'Shield', offblade: 'Parrying Blade', orb: 'Orb', tome: 'Tome', quiver: 'Quiver',
};

const any = (id: string, name: string, slot: ItemSlot): ItemBase => ({ id, name, slot, classes: null });
const list: ItemBase[] = [
  ...ARMOR_CLASSES.flatMap((a) => ARMOR_SLOTS.map((slot): ItemBase => ({ id: armorBase(a, slot), name: PIECE[a][slot]!, slot, armor: a, classes: wearers(a) }))),
  any('cloak', 'Cloak', 'back'), any('amulet', 'Amulet', 'neck'), any('ring', 'Ring', 'finger'),
  any('charm', 'Charm', 'trinket'), any('ember', 'Ember Core', 'trinket'),
  ...(Object.keys(WEAPON_SLOT) as WeaponType[]).map((w): ItemBase => ({ id: w, name: WEAPON_NAMES[w], slot: WEAPON_SLOT[w], weapon: w, classes: CLASSES3.filter((c) => CLASS_WEAPONS[c].includes(w)) })),
  // The second world's rangers may have one of these instead: held like a bow, and wound like a well.
  ...(AT_HOME ? [] : [{ id: 'crossbow', name: 'Heavy Crossbow', slot: 'mainhand', weapon: 'bow', classes: ['ranger'] } satisfies ItemBase]),
];
export const ITEM_BASES: Readonly<Record<string, ItemBase>> = Object.fromEntries(list.map((b) => [b.id, b]));
export const BASE_LIST: readonly ItemBase[] = list;

export const usableBy = (b: ItemBase, c: ClassId): boolean => !b.classes || b.classes.includes(c);
/** What was made for this class: not the cloth robe a warrior could put on, but the mail. */
export const madeFor = (b: ItemBase, c: ClassId): boolean => usableBy(b, c) && (!b.armor || b.armor === CLASS_ARMOR[c][0]);
