import { hashString } from '@frontier/shared';
import type { Picked } from '../dress.ts';
import { sexOf } from './names.ts';
import { lend, person, suit, type Clothes, type Human, type Slot } from './person.ts';
import type { Role } from './role.ts';

/**
 * Townspeople and our own soldiers. A trade has two or three ways to dress; which of them somebody wears, how his things are dyed, his hair, his skin and how
 * tall he is come from his name, so he is the same tomorrow, and nobody beside him looks like him. Ways to dress are kept few, because each of them is a body to
 * be sewn (dress.ts); dyes, hair, skin and height cost nothing.
 */
export type Make = () => Role;
/** One way to dress. `bare`: a man without hair. `shaved`, `beard`: always; left out, his name decides. */
interface Cut { readonly clothes: Clothes; readonly holds?: readonly string[]; readonly bare?: true; readonly beard?: boolean; /** Always this face. */ readonly face?: string }
interface Trade {
  readonly body: Human; readonly cuts: readonly Cut[];
  /** What it is dyed with, one of these. Left out: whatever people have. */
  readonly cloth?: readonly string[];
  /** Always so. */
  readonly colours?: Picked;
}

/** Our own side wears what was blue or green once (frontline/wear/hues.ts); red is what the others have on. */
const TEAL = '#336f6c', CROSSING: Picked = { cloth: '#5d7894' };
const inSteel: Partial<Role> = { rim: '#ffe6bd', rimStrength: 0.35 };
/** Old cloth: walnut, slate, moss, ochre, plum, ash, sage, rust, indigo, linen. */
const CLOTH = ['#6b5640', '#525a64', '#5e6040', '#86703e', '#54424e', '#5c5a58', '#667058', '#7a5138', '#444a58', '#8c7e66'], DARK = ['#4a4038', '#3f4a52', '#46483a', '#4c3e46'], LINEN = ['#a89a80', '#9a8c74', '#8f8a7c'], HIDE = ['#64493f', '#7a5a42', '#4f3c34', '#85694a'];
const HAIR = ['#3b2a22', '#54392f', '#262026', '#4a3226', '#6a4c34', '#5c3226', '#645c54'], GREY = ['#8f867a', '#736c64', '#a39a8c'];
/** Three faces for each body, and the second of them is no longer young: one in five has it, and then his hair may be grey. */
const FACES = ['face', 'face_c', 'face', 'face_c', 'face_b'], AGED = 'face_b';
export const faceOf = (who: number): string => pick(FACES, who, 12);
/** How it is cut; what is there more than once is there more often. */
export const CUTS: Readonly<Record<Human, readonly string[]>> = { human_m: ['hair_waves', 'hair_crop', 'hair_crop', 'hair_shag', 'hair_tied', 'hair_rows', 'hair_long', 'hair_choppy', 'hair_sweep'], human_f: ['hair_bun', 'hair_bun', 'hair_waves', 'hair_long', 'hair_tied', 'hair_tail', 'hair_bob', 'hair_sidebraid', 'hair_crown'] };
export const SKIN: Readonly<Record<Human, readonly string[]>> = { human_m: ['#9c7059', '#ad7f62', '#80563f', '#a87a5a', '#b98a6c', '#6a4634'], human_f: ['#b18265', '#a87358', '#c0937a', '#8a5c44', '#b98a6c', '#734c38'] };

/** All of a set but these, and others in their place. */
const but = (set: string, not: readonly Slot[], more: Clothes = {}): Clothes => ({ ...suit(set, not), ...more });
/** A shirt with the sleeves up, trousers, a belt with pouches. A gown. */
const SHIRT = but('ashen_cloth', ['shoulders', 'wrists', 'waist'], { waist: 'ranger_leather' }), GOWN = but('ashen_cloth', ['shoulders', 'wrists']), SMOCK = but('villager', ['head', 'shoulders']);
const HAMMER = 'blacksmith_hammer', PICK = '=mainhand/tool_pick/iron';

/**
 * By the body they had so far. `folk_warden_m` is the same trade and a man (shared: PersonDef.look). Whoever is not here, children and those wrapped in silk, has nobody
 * who could play him yet, and looks as ever.
 */
export const TOWN: Readonly<Record<string, Trade>> = {
  guard: { body: 'human_m', cloth: [TEAL], cuts: [{ clothes: suit('town_guard'), holds: ['sword_arming'] }, { clothes: but('town_guard', ['head'], { head: 'helm_kettle' }), holds: ['polearm_spear'] }] },
  // Whoever speaks for the crossing: scales, a cloak, and no hat to hide under.
  folk_captain: { body: 'human_m', colours: { cloth: '#3f556b', metal: '#98a0a8', hair: '#6c645c' }, cuts: [{ clothes: { ...suit('scale_mail'), back: 'cape_royal', waist: 'town_guard', wrists: 'town_guard', hands: 'town_guard' }, holds: ['sword_knight'], beard: true, face: 'face_b' }] },
  folk_sergeant: { body: 'human_m', cloth: [TEAL, '#3f556b'], cuts: [{ clothes: but('fighter', ['head']), holds: ['sword_arming', 'shield_heater'] }, { clothes: but('town_guard', ['head'], { back: 'cape_traveler' }), holds: ['axe_horseman', 'worn_shield'] }] },
  folk_corporal: { body: 'human_m', cloth: ['#5a6a3c', TEAL, '#5c5a58'], cuts: [{ clothes: but('town_guard', ['shoulders', 'head'], { head: 'helm_kettle' }), holds: ['sword_falchion'] }, { clothes: but('fighter', ['shoulders', 'head'], { head: 'helm_cap' }), holds: ['mace_round'] }] },
  folk_knight: { body: 'human_f', cloth: ['#6e2c3a', '#3f556b'], colours: { metal: '#9aa2ac' }, cuts: [{ clothes: but('fighter', ['head'], { back: 'cape_red' }), holds: ['greatsword_zweihander'] }, { clothes: but('scale_mail', []), holds: ['iron_greatsword'] }] },
  folk_warden: { body: 'human_f', cloth: ['#4a5a3a', '#5e6040', '#4d5a6b'], cuts: [{ clothes: but('ranger_leather', ['shoulders', 'back'], { back: 'cape_ranger' }), holds: ['polearm_spear'] }, { clothes: but('ranger_leather', [], { shoulders: 'town_guard', head: 'helm_kettle' }), holds: ['billhook'] }] },
  folk_huntress: { body: 'human_f', cloth: ['#4d5f3a', '#5e6040', '#6b5640'], cuts: [{ clothes: suit('ranger_leather'), holds: ['ranger_bow'] }, { clothes: but('ranger_leather', ['shoulders', 'back'], { back: 'cape_ranger', bag: 'bag_pouch' }), holds: ['bow_hunting'] }, { clothes: but('rogue', ['shoulders', 'hands'], { chest: 'ranger_leather', back: 'quiver_leather', head: 'helm_cap' }), holds: ['bow_hunting'] }] },
  folk_trapper: { body: 'human_m', cloth: ['#6a5a3c', '#5e6040', '#5c5a58'], cuts: [{ clothes: but('ranger_leather', ['shoulders', 'back'], { head: 'helm_cap', back: 'pack_fur' }), holds: ['axe_hatchet'] }, { clothes: but('bonehide', ['shoulders'], { chest: 'ranger_leather', back: 'cape_wolf', bag: 'bag_bedroll' }), holds: ['dagger_seax'] }] },
  folk_magister: { body: 'human_m', cloth: ['#3c4468', '#4a3c5a', '#3f4a52'], cuts: [{ clothes: suit('mage'), holds: ['staff_caged'], beard: true }, { clothes: but('ashen_cloth', [], { back: 'cape_traveler' }), holds: ['off_book'] }] },
  folk_monk: { body: 'human_m', cloth: ['#7a4a30', '#6b5a42', '#86703e'], cuts: [{ clothes: suit('monk'), bare: true }, { clothes: but('monk', ['hands']), holds: ['monk_staff'], beard: false }] },
  folk_priestess: { body: 'human_f', cloth: ['#cfc3a6', '#b8ad94'], cuts: [{ clothes: but('cleric', ['hands']) }, { clothes: but('ashen_cloth', [], { bag: 'bag_satchel' }) }] },
  folk_reeve: { body: 'human_f', cloth: ['#4c523c', '#54424e', '#3f4a66'], cuts: [{ clothes: suit('merchant'), holds: ['merchant_ledger'] }, { clothes: but('ashen_cloth', ['wrists']), holds: ['merchant_ledger'] }] },
  folk_smith: { body: 'human_m', cloth: DARK, cuts: [{ clothes: suit('blacksmith'), holds: [HAMMER] }, { clothes: but('blacksmith', ['head']), holds: [HAMMER, 'blacksmith_tongs'] }] },
  folk_armorer: { body: 'human_f', cloth: DARK, cuts: [{ clothes: but('blacksmith', ['head']), holds: [HAMMER] }, { clothes: but('blacksmith', ['shoulders']), holds: [HAMMER] }] },
  folk_innkeeper: { body: 'human_f', cuts: [{ clothes: but('merchant', ['head', 'shoulders'], { bag: 'bag_purse' }) }, { clothes: { ...GOWN, chest: 'villager', bag: 'bag_pouch' } }] },
  folk_grocer: { body: 'human_f', cuts: [{ clothes: but('merchant', ['shoulders'], { bag: 'bag_satchel' }) }, { clothes: but('villager', ['shoulders'], { bag: 'bag_satchel' }) }, { clothes: { ...GOWN, waist: 'merchant', bag: 'bag_purse' } }] },
  folk_farmwife: { body: 'human_f', cuts: [{ clothes: but('villager', ['shoulders']) }, { clothes: { ...GOWN, shoulders: 'villager' } }, { clothes: { ...SMOCK, chest: 'ashen_cloth', bag: 'bag_pouch' } }] },
  folk_farmer: { body: 'human_m', cuts: [{ clothes: suit('villager') }, { clothes: SMOCK }, { clothes: but('villager', ['shoulders'], { chest: 'ashen_cloth' }), holds: ['villager_pitchfork'] }] },
  folk_carter: { body: 'human_m', cuts: [{ clothes: but('villager', ['head'], { head: 'helm_cap', bag: 'bag_satchel' }) }, { clothes: { ...SMOCK, chest: 'ranger_leather', back: 'cape_traveler' } }, { clothes: { ...SHIRT, chest: 'blacksmith', head: 'villager' } }] },
  folk_miner: { body: 'human_m', cloth: DARK, cuts: [{ clothes: { ...SMOCK, head: 'helm_cap', back: 'pack_rucksack' }, holds: [PICK] }, { clothes: { ...SHIRT, chest: 'blacksmith', head: 'blacksmith' }, holds: [PICK] }] },
  folk_fisher: { body: 'human_m', cloth: ['#4a5c64', '#4d5a6b', '#667058'], cuts: [{ clothes: { ...SHIRT, head: 'villager', bag: 'bag_satchel' } }, { clothes: but('villager', ['head']) }] },
  folk_peddler: { body: 'human_m', cuts: [{ clothes: suit('merchant', ['back']), holds: ['merchant_staff'] }, { clothes: but('villager', ['shoulders'], { back: 'pack_rucksack', bag: 'bag_bedroll' }) }, { clothes: but('merchant', ['head', 'shoulders'], { head: 'villager', back: 'pack_leather' }), holds: ['merchant_staff'] }] },
  villager: { body: 'human_m', cuts: [{ clothes: suit('villager') }, { clothes: SMOCK }, { clothes: SHIRT }] },
  merchant: { body: 'human_m', cloth: ['#5a3a52', '#3f4a66', '#5e6040'], cuts: [{ clothes: but('merchant', [], { bag: 'bag_purse' }) }, { clothes: but('merchant', ['shoulders'], { back: 'pack_chest' }), holds: ['merchant_ledger'] }] },
  elder: { body: 'human_m', colours: { hair: '#a39a8c' }, cloth: ['#6a6456', '#5c5a58', '#54424e'], cuts: [{ clothes: but('ashen_cloth', [], { back: 'cape_traveler' }), holds: ['staff_crook'], beard: true, face: 'face_b' }, { clothes: but('merchant', ['head']), holds: ['merchant_staff'], beard: true, face: 'face_b' }] },
  pilgrim: { body: 'human_m', cloth: ['#6b5a42', '#5c5a58'], cuts: [{ clothes: but('monk', ['hands'], { back: 'cape_traveler' }), holds: ['staff_crook'] }] },
  pilgrim_wife: { body: 'human_f', cloth: ['#7a6a56', '#54424e'], cuts: [{ clothes: { ...GOWN, shoulders: 'villager', bag: 'bag_pouch', back: 'cape_traveler' } }] },
  pilgrim_porter: { body: 'human_m', cuts: [{ clothes: { ...SMOCK, head: 'villager', back: 'pack_rucksack', bag: 'bag_bedroll' } }] },
};

/** What one has over the rest is seldom of the same cloth. */
const OVER: readonly Slot[] = ['shoulders', 'head', 'back', 'bag'];
/** A number out of his name for each thing that is asked about him: `what` keeps one answer from deciding the next. */
const pick = <T>(all: readonly T[], who: number, what: number): T => all[hashString(`${who} ${what}`) % all.length]!;
/** `who`: whatever stays the same about him. `old`: his hair has turned. `cut`: this one, to look at. */
export function townsman(t: Trade, who: number, as: Human = t.body, old = false, cut?: number): Role {
  const c = t.cuts[(cut ?? hashString(`${who} 0`)) % t.cuts.length]!, main = pick(t.cloth ?? CLOTH, who, 1), over: Picked = { cloth: t.cloth === undefined ? pick(CLOTH, who, 2) : main, leather: pick(HIDE, who, 3) };
  const clothes: Clothes = Object.fromEntries(Object.entries(c.clothes).map(([s, set]) => [s, OVER.includes(s as Slot) && !t.colours ? { set: typeof set === 'string' ? set : set.set, dye: over } : set]));
  const face = c.face ?? (old ? AGED : faceOf(who)), grey = old || (face === AGED && hashString(`${who} 13`) % 3 === 0);
  const role = person({
    body: as, face, clothes, holds: lend(c.holds ?? []), beard: c.beard ?? hashString(`${who} 4`) % 5 < 3 ? (hashString(`${who} 10`) % 5 ? 'beard_full' : 'beard_braids') : null, hair: c.bare && as === 'human_m' ? null : t.colours?.hair ? undefined : pick(CUTS[as], who, 11),
    colours: { cloth: main, 'second color: trim': pick(LINEN, who, 5), leather: pick(HIDE, who, 6), hair: pick(grey ? GREY : HAIR, who, 7), skin: pick(SKIN[as], who, 8), ...t.colours },
  }, inSteel);
  // Nobody is exactly as tall as his neighbour; the captain is as he is.
  return t.colours ? role : { ...role, height: Number((role.height * (0.965 + (hashString(`${who} 9`) % 7) * 0.0117)).toFixed(3)) };
}
/** By the word for it: the trade, and behind it `_f` or `_m` where it is not the usual one; else his name says it, if he has one. */
export function trade(word: string, name: string | undefined): Make | null {
  const [, usual = word, as] = /^(\w+?)_([fm])$/.exec(word) ?? [], t = TOWN[word] ?? TOWN[usual]; if (!t) return null;
  const sex = TOWN[word] ? sexOf(name) : as; return () => townsman(t, hashString(name ?? word), sex === null ? undefined : `human_${sex as 'm' | 'f'}`, /^(Old|Grand\w+|Gaffer) /.test(name ?? ''));
}

const dyed = (c: Clothes, dye: Picked): Clothes => Object.fromEntries(Object.entries(c).map(([s, w]) => [s, { set: typeof w === 'string' ? w : w.set, dye }]));
/** A row of soldiers is one draw for every body in it, so there are six of them: three men, bearded under a hat, clean under a cap, old under a broad brim, and three women; the old ones are fewer. Hair and skin are everybody's own. */
const KINDS = [['face', 'town_guard', 'hair_waves', 'beard_full'], ['face_c', 'helm_cap', 'hair_tail', null], ['face_b', 'helm_kettle', 'hair_shag', 'beard_full'], ['face', 'helm_kettle', 'hair_long', null], ['face_c', 'helm_cap', 'hair_rows', null], ['face_b', 'town_guard', 'hair_bun', null]] as const;
/** Soldiers of the crossing: `k`, how much our people have brought to their barracks (shared frontline/worn.ts). What has not been handed out yet is not on them. `who`: as in `townsman`. */
export function soldier(word: string, k: number, who: number, sex: 'm' | 'f' | null): Role | null {
  const holds = ARMS[word]; if (!holds) return null;
  const n = hashString(`${who} 4`), which = [0, 1, 0, 1, 2][n % 5]!, at = sex === 'f' || (sex === null && n % 2) ? 3 + which : which, [face, hat, hair, beard] = KINDS[at]!, body = at > 2 ? 'human_f' : 'human_m';
  const line: Clothes = { ...(k > 1 ? { ...suit('scale_mail'), hands: 'town_guard' } : suit('town_guard', k > 0 ? ['shoulders'] : ['shoulders', 'wrists', 'hands'])), head: hat };
  return person({ body, face, hair, beard, clothes: dyed(line, CROSSING), holds, colours: { hair: pick(HAIR, who, 7), skin: pick(SKIN[body], who, 8) } }, { ...inSteel, rim: '#dbe8ff' });
}
export const ARMS: Readonly<Record<string, readonly string[]>> = { sword: ['worn_sword', 'worn_shield'], spear: ['polearm_spear'], bill: ['billhook'], bow: ['bow_war', 'quiver_leather'] };
