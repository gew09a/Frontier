import type { Rng } from '../rng.ts';
import type { Band } from './looks.ts';
import type { Profile } from './profiles.ts';
import type { ItemBase, Rarity, WeaponType } from './types.ts';

/**
 * What generated things are called. Stuff and noun for common and uncommon ones ("Boiled Boots of the West Wind"), a name of
 * their own for the better ("Courier's Boots"). Six kinds of stuff, one per band, so that a word tells how far along one is.
 */
type Six = readonly [string, string, string, string, string, string];
const STUFF: Readonly<Record<'cloth' | 'leather' | 'mail' | 'cloak' | 'jewel' | 'blade' | 'blunt' | 'wood' | 'glass' | 'paper' | 'hide', Six>> = {
  cloth: ['Homespun', 'Fustian', 'Worsted', 'Brocade', 'Runespun', 'Starwoven'],
  leather: ['Rawhide', 'Oxhide', 'Boiled', 'Blackhide', 'Scalehide', 'Wyrmhide'],
  mail: ['Scrap', 'Ringed', 'Riveted', 'Splinted', 'Warforged', 'Kingsmail'],
  cloak: ['Threadbare', 'Woollen', 'Oilskin', 'Fur-Lined', 'Bannered', 'Starfall'],
  jewel: ['Tin', 'Copper', 'Bronze', 'Silver', 'Gilded', 'Moonsilver'],
  blade: ['Notched', 'Iron', 'Steel', 'Damasked', 'Runed', 'Radiant'],
  blunt: ['Crude', 'Iron', 'Flanged', 'Crowned', 'Runed', 'Radiant'],
  wood: ['Crooked', 'Ashwood', 'Yew', 'Ironwood', 'Runed', 'Starwood'],
  glass: ['Clouded', 'Glass', 'Smoky', 'Crystal', 'Runed', 'Stormlit'],
  paper: ['Tattered', 'Clothbound', 'Brass-Bound', 'Chained', 'Runed', 'Illuminated'],
  hide: ['Patched', 'Leather', 'Tooled', 'Hardcase', 'Runed', 'Wingbone'],
};
const WEAPON_STUFF: Readonly<Record<WeaponType, keyof typeof STUFF>> = {
  sword: 'blade', axe: 'blade', dagger: 'blade', greatsword: 'blade', greataxe: 'blade', offblade: 'blade', mace: 'blunt', maul: 'blunt', shield: 'blunt', wand: 'wood', staff: 'wood', bow: 'wood', orb: 'glass', tome: 'paper', quiver: 'hide',
};

/** Other words for the same thing. The base's own name is always one of them. */
const NOUNS: Readonly<Record<string, readonly string[]>> = {
  cloth_head: ['Cowl', 'Hood'], cloth_shoulders: ['Mantle', 'Shawl'], robe: ['Robe', 'Vestment', 'Gown'], cloth_wrists: ['Cuffs', 'Wraps'], cloth_hands: ['Gloves', 'Handwraps'], cloth_waist: ['Sash', 'Cord'], cloth_legs: ['Trousers', 'Leggings'], cloth_feet: ['Shoes', 'Slippers'],
  leather_head: ['Hood', 'Cap'], leather_shoulders: ['Spaulders', 'Shoulders'], leather: ['Jerkin', 'Tunic', 'Coat'], leather_wrists: ['Bracers', 'Armguards'], leather_hands: ['Gloves', 'Grips'], leather_waist: ['Belt', 'Strap'], leather_legs: ['Breeches', 'Leggings'], leather_feet: ['Boots', 'Treads'],
  mail_head: ['Helm', 'Coif'], mail_shoulders: ['Pauldrons', 'Shoulderplates'], plate: ['Hauberk', 'Cuirass'], mail_wrists: ['Vambraces', 'Armguards'], mail_hands: ['Gauntlets', 'Handguards'], mail_waist: ['Girdle', 'Warbelt'], mail_legs: ['Chausses', 'Legguards'], mail_feet: ['Sabatons', 'Warboots'],
  cloak: ['Cloak', 'Cape', 'Drape'], amulet: ['Amulet', 'Pendant', 'Choker'], ring: ['Ring', 'Band', 'Signet'], charm: ['Charm', 'Talisman', 'Keepsake'], ember: ['Ember Core', 'Brazier Stone', 'Lodestone'],
  sword: ['Sword', 'Blade', 'Falchion'], axe: ['Axe', 'Hatchet', 'Cleaver'], mace: ['Mace', 'Cudgel', 'Morningstar'], dagger: ['Dagger', 'Dirk', 'Athame'], wand: ['Wand', 'Rod'], bow: ['Longbow', 'Recurve', 'Warbow'], greatsword: ['Greatsword', 'Claymore', 'Slab'], greataxe: ['Greataxe', 'Reaver'], maul: ['Maul', 'Sledge', 'Warhammer'], staff: ['Staff', 'Stave', 'Crook'],
  crossbow: ['Heavy Crossbow', 'Arbalest', 'Siege Crossbow'], shield: ['Shield', 'Bulwark', 'Pavise'], offblade: ['Parrying Blade', 'Main Gauche', 'Swordbreaker'], orb: ['Orb', 'Globe', 'Lens'], tome: ['Tome', 'Codex', 'Hymnal'], quiver: ['Quiver', 'Arrowcase'],
};
export const nounsOf = (base: ItemBase): readonly string[] => NOUNS[base.id] ?? [base.name];

const stuffOf = (b: ItemBase): Six => STUFF[b.weapon ? WEAPON_STUFF[b.weapon] : b.armor ?? (b.slot === 'back' ? 'cloak' : 'jewel')];
const one = <T>(list: readonly T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;

/** Takes the same number of dice whatever comes out, so that a name never changes what else is rolled. */
export function nameOf(base: ItemBase, band: Band, rarity: Rarity, profile: Profile | null, rng: Rng): string {
  const noun = one(nounsOf(base), rng), die = rng(), pick = (l: readonly string[]): string => l[Math.min(l.length - 1, Math.floor(die * l.length))]!;
  if (!profile || rarity === 'common') return `${stuffOf(base)[band]} ${noun}`;
  if (rarity === 'uncommon') return `${stuffOf(base)[band]} ${noun} ${profile.suffix}`;
  return `${pick(rarity === 'rare' ? profile.rare : profile.epic)} ${noun}`;
}
