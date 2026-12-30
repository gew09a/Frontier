import type { LandGoods } from './types.ts';

/** What the Saltmouth Coast gives. Ids are saved with people's stores: never rename one. */
export const SHORE_GOODS: LandGoods = {
  land: 'shore', countries: ['f_strand', 'f_longgrass', 'f_bellows', 'f_underbough', 'f_shoulder', 'f_seat', 'f_teeth', 'f_fen', 'f_falls', 'f_drums', 'f_steps'],
  also: { f_strand: ['red_flax'], f_teeth: ['strand_iron', 'wreck_oak'], f_fen: ['red_flax', 'wreck_oak'], f_falls: ['bellows_iron', 'bough_wood', 'gale_pine'], f_drums: ['gate_iron', 'lantern_silk'], f_steps: ['gale_pine', 'lantern_silk', 'bark_cotton'], f_longgrass: ['strand_iron', 'wreck_oak'], f_underbough: ['bellows_iron'] },
  best: 'Dropped by Vhar captains, warlords and old beasts. Small amounts can be found around Eastgate',
  old: [
    { id: 'grandfather_salt', in: 'f_strand', has: 'salt_horn', draft: { name: 'Old Coast Ram', kind: 'brute', rank: 'elite', body: 'ram', scale: 1.55, tint: ['#d6d2c4', 0.55], abilities: ['e_trample', 'e_heavy_blow'] } },
    { id: 'red_crown', in: 'f_longgrass', has: 'crown_point', draft: { name: 'Great Red Stag', kind: 'swift', rank: 'elite', body: 'elder_stag', scale: 1.3, tint: ['#a13a22', 0.5], abilities: ['e_trample', 'e_lunge'] } },
    { id: 'slagtooth', in: 'f_bellows', has: 'split_tusk', draft: { name: 'Old Black Boar', kind: 'brute', rank: 'elite', body: 'boar', scale: 1.7, tint: ['#3a2622', 0.6], abilities: ['e_boar_charge', 'e_ground_slam'] } },
    { id: 'nobodys_bear', in: 'f_underbough', has: 'bread_paw', draft: { name: 'Old Black Bear', kind: 'brute', rank: 'elite', body: 'bear', scale: 1.45, tint: ['#3f4a34', 0.5], abilities: ['e_maul_swipe', 'e_ground_slam'] } },
    { id: 'last_ledge', in: 'f_shoulder', has: 'ledge_claw', draft: { name: 'Old Mountain Lynx', kind: 'swift', rank: 'elite', body: 'gloam_stalker', scale: 1.4, tint: ['#c4ccd6', 0.5], abilities: ['e_pounce', 'e_rend', 'e_maul_swipe'] } },
    { id: 'ninth_hound', in: 'f_seat', has: 'ninth_ear', draft: { name: 'Alpha Hound', kind: 'swift', rank: 'elite', body: 'greymaw', scale: 1.4, tint: ['#6b1f1c', 0.45], abilities: ['e_pounce', 'e_maul_swipe', 'e_hamstring'] } },
    { id: 'fullstop', in: 'f_teeth', has: 'split_tusk', draft: { name: 'Old Tusker', kind: 'brute', rank: 'elite', body: 'boar', scale: 1.6, tint: ['#e4ddd2', 0.6], abilities: ['e_boar_charge', 'e_heavy_blow'] } },
    { id: 'sunk_cost', in: 'f_fen', has: 'bread_paw', draft: { name: 'Old Marsh Bear', kind: 'brute', rank: 'elite', body: 'bear', scale: 1.5, tint: ['#5a6238', 0.6], abilities: ['e_maul_swipe', 'e_ground_slam'] } },
    { id: 'wet_crown', in: 'f_falls', has: 'crown_point', draft: { name: 'Great River Stag', kind: 'swift', rank: 'elite', body: 'elder_stag', scale: 1.35, tint: ['#5f8a98', 0.5], abilities: ['e_trample', 'e_lunge'] } },
    { id: 'offbeat', in: 'f_drums', has: 'ninth_ear', draft: { name: 'Old Gray Wolf', kind: 'swift', rank: 'elite', body: 'greymaw', scale: 1.45, tint: ['#8a4a34', 0.5], abilities: ['e_pounce', 'e_rend', 'e_hamstring'] } },
    { id: 'rent_day', in: 'f_steps', has: 'ledge_claw', draft: { name: 'Old Hill Lynx', kind: 'swift', rank: 'elite', body: 'gloam_stalker', scale: 1.4, tint: ['#9a9248', 0.5], abilities: ['e_pounce', 'e_rend', 'e_maul_swipe'] } },
  ],
  rows: {
    metal: [
      ['strand_iron', 'Iron', 'Iron', 'f_strand', 'hp', ['iron', 'rust', 'soot'], 'Items made from it have a little more health.', 'Mined from rocks near the coast.'],
      ['bellows_iron', 'Black Iron', 'Black Iron', 'f_bellows', 'power', ['blackiron', 'soot', 'iron'], 'Items made from it have a little more attack power.', 'Mined from rocks farther inland.'],
      ['gate_iron', 'Mountain Iron', 'Mountain', 'f_shoulder', 'guard', ['steel', 'blackiron', 'iron'], 'Items made from it have a little more armor.', 'Mined from rocks in the hills.'],
      ['seat_iron', 'Warlord Iron', 'Warlord', 'f_seat', 'crit', ['crimson', 'gold', 'blackiron'], 'Items made from it have a little more critical strike.', 'Fine iron that only Vhar warlords and captains use.'],
    ],
    timber: [
      ['wreck_oak', 'Beech', 'Beech', 'f_strand', 'hp', ['walnut', 'iron', 'Cut from the trees around Portal Camp.'], 'Items made from it have a little more health.', 'Cut from fir trees around Portal Camp.'],
      ['bough_wood', 'Oak', 'Oak', 'f_underbough', 'power', ['walnut', 'bronze', 'verdigris'], 'Items made from it have a little more attack power.', 'Cut from old oaks farther inland.'],
      ['gale_pine', 'Mountain Pine', 'Pine', 'f_shoulder', 'haste', ['steel', 'bronze', 'walnut'], 'Items made from it have a little more haste.', 'Cut from pines in the hills.'],
      ['oath_ash', 'White Ash', 'White Ash', 'f_seat', 'crit', ['crimson', 'gold', 'silver'], 'Items made from it have a little more critical strike.', 'Rare wood from the groves around Eastgate.'],
    ],
    fibre: [
      ['red_flax', 'Flax', 'Flaxen', 'f_longgrass', 'hp', ['russet', 'wine', 'undyed'], 'Items made from it have a little more health.', 'Grows on open ground.'],
      ['bark_cotton', 'Wild Cotton', 'Cotton', 'f_underbough', 'spirit', ['forest', 'teal', 'moss'], 'Items made from it have a little more spirit.', 'Grows in the forests farther inland.'],
      ['lantern_silk', 'Wild Silk', 'Silk', 'f_shoulder', 'haste', ['midnight', 'teal', 'silver'], 'Items made from it have a little more haste.', 'Found on bushes in the hills.'],
      ['banner_thread', 'Gold Thread', 'Gold-Threaded', 'f_seat', 'crit', ['crimson', 'gold', 'midnight'], 'Items made from it have a little more critical strike.', 'Taken from the clothes and banners of Vhar warlords.'],
    ],
    hide: [
      ['grass_hide', 'Rough Hide', 'Rough Leather', null, 'hp', ['walnut', 'russet', 'dun'], 'Items made from it have a little more health.', 'Taken from common animals.'],
      ['hound_hide', 'Thick Hide', 'Thick Leather', null, 'haste', ['soot', 'walnut', 'slate'], 'Items made from it have a little more haste.', 'Taken from stronger animals and war hounds.'],
      ['shoulder_hide', 'Heavy Hide', 'Heavy Leather', null, 'guard', ['slate', 'soot', 'bronze'], 'Items made from it have a little more armor.', 'Taken from large animals in the hills.'],
      ['horned_hide', 'Old Beast Hide', 'Beast Leather', null, 'crit', ['wine', 'bronze', 'gold'], 'Items made from it have a little more critical strike.', 'Taken from the old beasts.'],
    ],
  },
};
