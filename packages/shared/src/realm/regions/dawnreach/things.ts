import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';
import { by } from '../../author.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  empty_post: { name: 'Empty Post', verb: 'Look at the post', doing: 'Looking for a man', look: 'tally_post', area: 'muster_fields' },
  muster_drum: { name: 'Muster Drum', verb: 'Beat the roll', doing: 'Beating the roll', look: 'supply_crate', area: 'muster_fields', n: 1, at: by('muster_fields', { want: 'flat', within: 60 }), back: 90 },
  cellar_trap: { name: 'Cellar Trap', verb: 'Lift the trap', doing: 'Lifting it', look: 'storehouse_chest', area: 'burnt_farms', n: 2, ms: 2200 },
  nailed_letter: { name: 'Nailed Letter', verb: 'Draw the nail', doing: 'Drawing the nail', look: 'tally_post', area: 'letter_elm', n: 8, apart: 22 },
  name_board: { name: 'Name Board', verb: 'Read the board', doing: 'Wiping it clean', look: 'tally_post', area: 'promised_acres', n: 4, apart: 40 },
  flour_sack: { name: 'Quern Flour', verb: 'Shoulder the sack', doing: 'Shouldering it', look: 'seed_sack', area: 'hop_gardens' },
  hop_pole: { name: 'Fallen Hop Pole', verb: 'Stand it up', doing: 'Standing it up', look: 'tally_post', area: 'hop_gardens', n: 9, apart: 26, ms: 2200 },
  order_board: { name: 'Orders of the Day', verb: 'Take the orders', doing: 'Taking them down', look: 'tally_post', area: 'keep_fields', n: 1 },
  duty_ledger: { name: 'Duty Ledger', verb: 'Take the ledger', doing: 'Shaking off the damp', look: 'stolen_crate', area: 'customs_house' },
  sluice_gate: { name: 'Sluice Gate', verb: 'Wind it open', doing: 'Leaning on the wheel', look: 'fishing_net', area: 'slow_meadows', n: 7, want: 'shore', apart: 34, ms: 3000 },
  front_door: { name: 'Front Door', verb: 'Serve the writ', doing: 'Knocking', look: 'storehouse_chest', area: 'terraces', n: 1 },
  rag_bale: { name: 'Bale of Shirts', verb: 'Cut the cord', doing: 'Going through the collars', look: 'seed_sack', area: 'bleachfields', n: 4 },
  dead_lamp: { name: 'Dead Lamp', verb: 'Read the tag', doing: 'Turning it over', look: 'powder_keg', area: 'cloister', n: 3 },
  boot_crate: { name: 'Crate of Boots', verb: 'Lift the crate', doing: 'Lifting it', look: 'supply_crate', area: 'landings', n: 1 },
  gin_trap: { name: 'Gin Trap', verb: 'Spring the trap', doing: 'Springing it', look: 'wolf_snare', area: 'the_chase', n: 9, apart: 30 },
  beacon_pyre: { name: 'Beacon Pyre', verb: 'Light the beacon', doing: 'Coaxing it', look: 'ember_brazier', area: 'beacon', n: 1, at: by('beacon', { want: 'high', within: 50 }), back: 90 },
  sunken_lamp: { name: 'Sunken Lamp', verb: 'Fish it out', doing: 'Reaching down', look: 'fishing_net', area: 'lampwater', n: 9, want: 'shore', apart: 14 },
  name_wall: { name: 'Written Wall', verb: 'Copy the names', doing: 'Copying', look: 'restless_grave', area: 'saint_orrins', n: 1, ms: 2600 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  victory_pie: { name: 'Victory Pie', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 130, worth: 22, minLevel: 16, effect: { t: 'eat', share: 0.8 } },
  gutter_perch: { name: 'Gutter Perch', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 80, worth: 14, minLevel: 16, effect: { t: 'eat', share: 0.65 } },
  button_ninth: { name: 'Button, Ninth of Foot', kind: 'junk', desc: 'Brass, with a nine on it. There are four thousand coats\' worth.', worth: 62 },
  chaff: { name: 'Handful of Chaff', kind: 'junk', desc: 'It was somebody\'s elbow.', worth: 54 },
  torn_letter: { name: 'Torn Letter', kind: 'junk', desc: '"We are all well here, and hope you are" and then a beak mark.', worth: 60 },
  silver_collar: { name: 'Silver Collar', kind: 'junk', desc: '"If found, return to" and a very good address.', worth: 78 },
  venison: { name: 'Haunch of Venison', kind: 'junk', desc: 'The King\'s. Ask for a bag.', worth: 74 },
  toad_skin: { name: 'Toad Skin', kind: 'junk', desc: 'Waterproof. The toad thought so too.', worth: 66 },
  forged_promise: { name: 'Forged Promise', kind: 'junk', desc: 'Worth more than a real one. Do not say so.', worth: 76 },
  receipt: { name: 'Forager\'s Receipt', kind: 'junk', desc: '"One pig, with thanks." Signed, illegible, for the Colonel.', worth: 58 },
  boot_nails: { name: 'Twist of Hobnails', kind: 'junk', desc: 'Army pattern. Worn quite smooth.', worth: 72 },
  livery_braid: { name: 'Livery Braid', kind: 'junk', desc: 'Real gold thread, round a very cold collar.', worth: 76 },
  lamp_tag: { name: 'Paper Tag', kind: 'junk', desc: '"What I said to her." Nothing else.', worth: 80 },
  lamp_glass: { name: 'Blackened Glass', kind: 'junk', desc: 'Breathe on it and there is a face. Not yours.', worth: 84 },
  lint: { name: 'Grey Lint', kind: 'junk', desc: 'It has a button in it.', worth: 64 },
  dusk_pelt: { name: 'Dusk Pelt', kind: 'junk', desc: 'Hard to find again once one has put it down.', worth: 88 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  straw: { coins: 'some', goods: [['chaff', 0.5], ['button_ninth', 0.3]] }, crow: { coins: 'none', goods: [['torn_letter', 0.55], ['trinket', 0.06]] }, hound: { coins: 'none', goods: [['silver_collar', 0.35], ['fang', 0.5]] }, deer: { coins: 'none', goods: [['venison', 0.65]] },
  toad: { coins: 'none', goods: [['toad_skin', 0.6]] }, vat: { coins: 'some', goods: [['lint', 0.6], ['button_ninth', 0.3]] }, forager: { coins: 'more', goods: [['receipt', 0.45], ['bread', 0.12], ['potion', 0.05]] }, runner: { coins: 'more', goods: [['forged_promise', 0.45], ['dice', 0.12], ['potion', 0.05]] },
  bargee: { coins: 'more', goods: [['boot_nails', 0.45], ['gutter_perch', 0.12], ['potion', 0.05]] }, house: { coins: 'more', goods: [['livery_braid', 0.45], ['trinket', 0.08]] }, society: { coins: 'more', goods: [['lamp_tag', 0.4], ['trinket', 0.06]] }, shade_lamp: { coins: 'some', goods: [['lamp_glass', 0.5]] },
  ninth: { coins: 'more', goods: [['button_ninth', 0.5], ['victory_pie', 0.05], ['potion', 0.06]] }, cat: { coins: 'none', goods: [['dusk_pelt', 0.5]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  // ── The capital has everything, and has it in three sizes ──
  tamm: { title: 'Tamm, Blades to the Army', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 18, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 21, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 23, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 24, rarity: 'uncommon' }] },
  kole: { title: 'Kole and Kole, Outfitters', goods: [], racks: [{ slots: BODY, ilvl: 18, rarity: 'common' }, { slots: BODY, ilvl: 21, rarity: 'common' }, { slots: ['chest', 'legs', 'head', 'shoulders'], ilvl: 23, rarity: 'uncommon' }] },
  groat: { title: 'Groat, Assayer and Jeweller', goods: [], racks: [{ slots: ['ring', 'neck', 'trinket'], ilvl: 20, rarity: 'uncommon' }, { slots: ['ring', 'neck'], ilvl: 23, rarity: 'uncommon' }, { slots: ['ring', 'trinket'], ilvl: 24, rarity: 'rare' }] },
  plum: { title: 'Plum\'s Dispensary', goods: ['potion', 'swift', 'bark', 'might'] },
  victory: { title: 'The Victory', goods: ['bread', 'stew', 'victory_pie'] },
  quill_store: { title: 'Everything, by the Dozen', goods: ['bread', 'trout', 'potion', 'bark'], racks: [{ slots: ['back', 'neck'], ilvl: 19, rarity: 'common' }, { slots: ['back'], ilvl: 22, rarity: 'uncommon' }] },
  // ── The Drip ──
  latch: { title: 'Boots, One Previous Owner', goods: [], racks: [{ slots: ['feet'], ilvl: 19, rarity: 'common' }, { slots: ['feet'], ilvl: 21, rarity: 'uncommon' }, { slots: ['feet', 'hands'], ilvl: 23, rarity: 'uncommon' }] },
  catchpole: { title: 'Catchpole\'s Remedies', goods: ['potion', 'swift', 'bark', 'might'] },
  dry_corner: { title: 'The Dry Corner', goods: ['bread', 'gutter_perch', 'stew'] },
  // ── Fairlode, Long Quern, Aldercote ──
  bale: { title: 'Bale\'s Stores', goods: ['bread', 'potion', 'swift', 'bark'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 18, rarity: 'common' }, { slots: BODY, ilvl: 18, rarity: 'common' }] },
  coach_inn: { title: 'The Coach and Four Thousand', goods: ['bread', 'stew', 'victory_pie'] },
  quern_smithy: { title: 'Oakes, Iron', goods: ['potion', 'might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 19, rarity: 'uncommon' }, { slots: ['chest', 'hands', 'waist'], ilvl: 20, rarity: 'uncommon' }] },
  quern_inn: { title: 'The Turning Stone', goods: ['bread', 'stew', 'victory_pie'] },
  orr: { title: 'Sabine Orr, Winter Goods', goods: ['potion', 'swift', 'bark', 'might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 24, rarity: 'uncommon' }, { slots: ['chest', 'legs', 'shoulders', 'head'], ilvl: 24, rarity: 'uncommon' }, { slots: ['back'], ilvl: 24, rarity: 'uncommon' }] },
  last_lamp: { title: 'The Early Lamp', goods: ['bread', 'stew', 'victory_pie'] },
};
