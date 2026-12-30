import { STYLES, type StyleDef } from '@frontier/shared';

/**
 * What a player's things are played by. An item says in words what it looks like (shared items/looks.ts): a family of clothes and how far up it stands, or a kind of weapon and how
 * well it is made. Which set of a delivery that is stands here, one line for each family. What is special and has no line of its own looks like the family it grew out of.
 */
/** Coat, trousers, boots and all; and the hat and the gloves that go with it, most sets having none of their own. */
interface Wear { readonly set: string; readonly head: string | null; readonly hands: string | null }
const wear = (set: string, head: string | null, hands: string | null): Wear => ({ set, head, hands });
const CLOTHES: Readonly<Record<string, Wear>> = {
  // What a class wears before it has found anything.
  classic_mail: wear('town_guard', 'town_guard', 'town_guard'), classic_cloth: wear('ashen_cloth', null, 'monk'), classic_leather: wear('ranger_leather', null, 'rogue'),
  recruit: wear('fighter', 'fighter', 'town_guard'), novice: wear('ashen_cloth', 'blacksmith', 'monk'), woodsman: wear('villager', 'helm_cap', 'rogue'),
  rags: wear('monk', 'blacksmith', 'monk'), wayfarer: wear('villager', 'villager', 'monk'), vestment: wear('ashen_cloth', 'merchant', 'monk'), magister: wear('mage', 'merchant', 'monk'), runeweave: wear('mage', 'merchant', 'rogue'), astral: wear('mage', 'merchant', 'rogue'),
  hide: wear('bonehide', 'helm_cap', 'rogue'), trapper: wear('ranger_leather', 'helm_cap', 'rogue'), scout: wear('rogue', 'helm_cap', 'rogue'), stalker: wear('rogue', 'blacksmith', 'rogue'), scaled: wear('barbarian', 'barbarian', 'rogue'), wyrmhide: wear('barbarian', 'helm_skull', 'rogue'),
  scrap: wear('fighter', 'helm_kettle', 'town_guard'), footman: wear('town_guard', 'town_guard', 'town_guard'), wardmail: wear('scale_mail', 'helm_barbute', 'town_guard'), banneret: wear('cleric', 'helm_sallet', 'cleric'), warforged: wear('ironclad', 'helm_great', 'cleric'), kingsguard: wear('ironclad', 'helm_great', 'cleric'),
  // Black bark and hide grown together, antlers, leaves that never fell.
  gloamstalker: wear('druid', 'druid', 'rogue'), broodsilk: wear('ashen_cloth', 'blacksmith', 'monk'), redsash: wear('rogue', 'blacksmith', 'rogue'),
};
const CLOAKS: Readonly<Record<string, string>> = { classic_short: 'cape_red', classic_long: 'cape_ranger', tatter: 'cape_tattered', traveller: 'cape_traveler', mantled: 'cape_ranger', furred: 'cape_wolf', bannered: 'cape_red', starfall: 'cape_royal' };
/** Ragged first, as STYLES has them. Offblades go into the left hand whatever hand they were made for. */
const ARMS: Readonly<Record<string, readonly string[]>> = {
  sword: ['sword_cleaver', 'sword_arming', 'sword_falchion', 'sword_knight', 'sword_rune', 'sword_elven'],
  offblade: ['dagger_shiv', 'dagger_seax', 'dagger_parrying', 'dagger_kris', 'rogue_dagger_off', 'sword_leaf'].map((s) => (s.endsWith('_off') ? s : `${s}@grip_l`)),
  axe: ['axe_hatchet', 'axe_bearded', 'axe_horseman', 'axe_engraved', 'axe_double', 'axe_double'], mace: ['mace_club', 'mace_round', 'cleric_mace', 'mace_morningstar', 'mace_sun', 'mace_sun'], dagger: ['dagger_shiv', 'dagger_rondel', 'dagger_seax', 'dagger_kris', 'dagger_ritual', 'rogue_dagger'],
  wand: ['wand_birch', 'wand_thorn', 'wand_amber', 'wand_bone', 'wand_scepter', 'wand_crystal'], bow: ['bow_hunting', 'ranger_bow', 'bow_war', 'bow_horn', 'bow_elven', 'bow_elven'],
  greatsword: ['greatsword_slab', 'iron_greatsword', 'greatsword_zweihander', 'greatsword_executioner', 'greatsword_flame', 'greatsword_flame'], greataxe: ['greataxe_stone', 'greataxe_bearded', 'greataxe_executioner', 'greataxe_double', 'greataxe_double', 'greataxe_double'], maul: ['greathammer_club', 'greathammer_maul', 'greathammer_war', 'greathammer_skull', 'greathammer_skull', 'greathammer_skull'],
  staff: ['worn_staff', 'staff_root', 'druid_staff', 'staff_crook', 'staff_caged', 'staff_sun'], shield: ['shield_broken', 'worn_shield', 'shield_heater', 'shield_kite', 'shield_sun', 'shield_lion'],
  orb: ['off_orb', 'off_orb', 'off_orb', 'off_orb', 'off_orb', 'off_orb'], tome: ['merchant_ledger', 'off_book', 'off_book', 'off_book', 'off_book', 'off_book'], quiver: ['quiver_fur', 'quiver_leather', 'quiver_leather', 'quiver_iron', 'quiver_iron', 'quiver_iron'],
};
/** Some that have a name of their own, and what a class starts with. */
const NAMED: Readonly<Record<string, string>> = {
  sword_classic: 'worn_sword', shield_classic: 'worn_shield', staff_classic: 'worn_staff', bow_classic: 'ranger_bow', quiver_classic: 'quiver_leather',
  sword_kingsun: 'sword_sabre', dagger_sting: 'dagger_ritual', mace_bell: 'cleric_mace', maul_brute: 'greathammer_club', staff_crozier: 'staff_crook', staff_nightfall: 'staff_skull', staff_brood: 'staff_root', staff_stormcrown: 'staff_root', shield_hollow: 'shield_tower', shield_door: 'shield_tower', greatsword_hollow: 'greatsword_executioner', bow_harrow: 'bow_horn', bow_redsash: 'ranger_bow',
};
const styleOf = (id: string): StyleDef | undefined => (Object.hasOwn(STYLES, id) ? STYLES[id] : undefined);
/** The line for a style, or for what it grew out of. */
function lineFor<T>(all: Readonly<Record<string, T>>, id: string): T | null { for (let s: string | undefined = id, n = 0; s !== undefined && n < 4; s = styleOf(s)?.like, n++) if (Object.hasOwn(all, s)) return all[s]!; return null; }
/** Which set somebody has on there. Null: nothing one sees; undefined: nobody has made anything of that kind. */
export function clothFor(style: string, slot: string): string | null | undefined { const w = lineFor(CLOTHES, style); return w === null ? undefined : slot === 'head' ? w.head : slot === 'hands' ? w.hands : w.set; }
export const cloakFor = (style: string): string | null => lineFor(CLOAKS, style);
/** Of a weapon, or a quiver; as in dress.ts (`wornOf`). Null: ours, lent (oldArms.ts). */
export function armFor(style: string): string | null {
  const named = lineFor(NAMED, style); if (named) return named;
  for (let s: string | undefined = style, n = 0; s !== undefined && n < 4; s = styleOf(s)?.like, n++) { const d = styleOf(s), all = d && !d.like ? ARMS[d.kind] : undefined; if (all) return all[Math.min(d!.band, all.length - 1)]!; }
  return null;
}
