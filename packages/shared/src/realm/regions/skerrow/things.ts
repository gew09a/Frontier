import { by } from '../../author.ts';
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── The Haven ──
  keg: { name: 'Stranded Keg', verb: 'Roll it out', doing: 'Rolling it out', look: 'powder_keg', area: 'wrack_line', n: 2, want: 'shore' },
  roof_rope: { name: 'Roof Rope', verb: 'Haul it tight', doing: 'Hauling, with a foot on the wall', look: 'roof_rope', area: 'haven', n: 9, at: by('haven', { within: 58 }), apart: 13, ms: 2200 },
  green_glass: { name: 'Green Sea Glass', verb: 'Pick it up', doing: 'Holding it to the light', look: 'sea_glass', area: 'wrack_line', n: 9, want: 'shore', apart: 16 },
  ballast_stone: { name: 'Round Stone', verb: 'Heft it', doing: 'Guessing at the weight', look: 'round_stones', area: 'goat_rigs', n: 2, ms: 2000 },
  scurvy_grass: { name: 'Scurvy Grass', verb: 'Pick it', doing: 'Picking the small leaves', look: 'scurvy_grass', area: 'gull_camp', n: 9, apart: 20 },
  // ── The cliffs ──
  bonxie_nest: { name: 'Bonxie\'s Nest', verb: 'Take one egg', doing: 'Leaving two', look: 'gull_nest', area: 'gull_camp', n: 3 },
  harpy_nest: { name: 'Harpy Nest', verb: 'Go through the lining', doing: 'Unpicking it', look: 'letter_nest', area: 'needles', n: 2, ms: 2400 },
  // ── Thursday's wreck ──
  dry_blanket: { name: 'Folded Blankets', verb: 'Look underneath', doing: 'Lifting the corner', look: 'tarpaulin', area: 'wreckers_beach', n: 2 },
  tar_barrel: { name: 'Barrel of Best Tar', verb: 'Bung it and roll it', doing: 'Rolling it off', look: 'powder_keg', area: 'deep_mouth', n: 2, ms: 2200 },
  oil_keg: { name: 'Keg of Lamp Oil', verb: 'Shoulder it', doing: 'Getting under it', look: 'powder_keg', area: 'tarpot', n: 2, ms: 2000 },
  folded_things: { name: 'Sea Chest', verb: 'Lift the lid', doing: 'Looking, not touching', look: 'storehouse_chest', area: 'bone_yard', n: 3 },
  // ── The chapel, and next door ──
  light_grave: { name: 'Well-Kept Grave', verb: 'Lift one end', doing: 'Lifting. It comes up easily', look: 'restless_grave', area: 'salt_chapel', n: 3, ms: 2600 },
  cold_lamp: { name: 'Lamp, Gone Out', verb: 'Light it again', doing: 'Shielding the match', look: 'ember_brazier', area: 'blowhole', n: 3, ms: 2200 },
  // ── Cold Skerry ──
  kale: { name: 'Mr Thole\'s Kale', verb: 'Cover it over', doing: 'Tucking it in', look: 'kale_head', area: 'drowned_stair', n: 9, at: by('skerrow_landmark_2', 'n', 30, { within: 55 }), apart: 8 },
  // ── The lights ──
  cape_lamp: { name: 'The Old Lamp', verb: 'Light it', doing: 'Trimming the wick', look: 'great_lamp', area: 'cape', n: 1, at: by('skerrow_ruin_1', { within: 30 }), ms: 2600, back: 90 },
  sky_glass: { name: 'Finger of Sky Glass', verb: 'Snap it off', doing: 'Working it loose', look: 'glass_finger', area: 'glass_sands', n: 3 },
  storm_bottle: { name: 'Stoppered Bottle', verb: 'Read the label', doing: 'Holding it well away', look: 'weather_bottle', area: 'glass_sands', ms: 2000 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  suet_pudding: { name: 'Suet Pudding', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 128, worth: 21, minLevel: 16, effect: { t: 'eat', share: 0.8 } },
  boiled_egg: { name: 'Boiled Gull\'s Egg', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 78, worth: 13, minLevel: 16, effect: { t: 'eat', share: 0.65 } },
  blue_claw: { name: 'Blue Claw', kind: 'junk', desc: 'It has hold of a cork.', worth: 58 },
  conger_steak: { name: 'Conger Steak', kind: 'junk', desc: 'Still trying to leave.', worth: 60 },
  rope_end: { name: 'Chewed Rope End', kind: 'junk', desc: 'Somebody\'s roof is a little looser.', worth: 56 },
  long_plume: { name: 'Long Plume', kind: 'junk', desc: 'For hats. It wants to go back.', worth: 62 },
  tar_lump: { name: 'Lump of Tar', kind: 'junk', desc: 'There is a spoon in it. There is no getting it out.', worth: 64 },
  torn_page: { name: 'Half a Letter', kind: 'junk', desc: '"and the soup is worse. Do you still"', worth: 66 },
  antler: { name: 'Ness Antler', kind: 'junk', desc: 'Eleven points, and somebody\'s hat.', worth: 74 },
  black_pennant: { name: 'Black Pennant', kind: 'junk', desc: 'Neatly hemmed. Some pirate has a mother.', worth: 66 },
  mourning_card: { name: 'Mourning Card', kind: 'junk', desc: '"Sadly missed." It has been used before, and rubbed out.', worth: 68 },
  round_stone: { name: 'Stone With a Name On', kind: 'junk', desc: 'In chalk, in a child\'s hand.', worth: 66 },
  ribbon: { name: 'Yard of Black Ribbon', kind: 'junk', desc: 'It is damp, and it was dry a moment ago.', worth: 68 },
  bottled_breeze: { name: 'Bottled Breeze', kind: 'junk', desc: '"Good for drying." Do not shake.', worth: 78 },
  glass_splinter: { name: 'Splinter of Sky Glass', kind: 'junk', desc: 'There is a very small flash in it. It is still going off.', worth: 78 },
  borrowed_wick: { name: 'Borrowed Wick', kind: 'junk', desc: 'They always say that they will bring it back.', worth: 80 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  claws: { coins: 'none', goods: [['blue_claw', 0.6]] }, fish: { coins: 'none', goods: [['conger_steak', 0.6]] }, goat: { coins: 'none', goods: [['rope_end', 0.6]] }, plume: { coins: 'none', goods: [['long_plume', 0.55]] },
  tar: { coins: 'some', goods: [['tar_lump', 0.6]] }, harpy: { coins: 'none', goods: [['torn_page', 0.35], ['long_plume', 0.35], ['trinket', 0.05]] }, stag: { coins: 'none', goods: [['antler', 0.5]] },
  pennant: { coins: 'more', goods: [['black_pennant', 0.4], ['dice', 0.12], ['potion', 0.05], ['trinket', 0.07]] }, mourned: { coins: 'some', goods: [['mourning_card', 0.5]] }, ballast: { coins: 'none', goods: [['round_stone', 0.6]] }, ribbon: { coins: 'some', goods: [['ribbon', 0.55]] },
  weather: { coins: 'none', goods: [['bottled_breeze', 0.5]] }, glass: { coins: 'none', goods: [['glass_splinter', 0.55]] }, dim: { coins: 'some', goods: [['borrowed_wick', 0.55]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  thwart: { title: 'Thwart, Edges', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 16, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 18, rarity: 'common' }, { slots: ['weapon'], ilvl: 18, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 20, rarity: 'uncommon' }] },
  oilskins: { title: 'Oakum, Oilskins', goods: [], racks: [{ slots: BODY, ilvl: 16, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 18, rarity: 'uncommon' }, { slots: ['hands', 'feet', 'waist'], ilvl: 20, rarity: 'uncommon' }] },
  late_arrival: { title: 'The Late Arrival', goods: ['bread', 'suet_pudding', 'boiled_egg'] },
  locker: { title: 'The Locker', goods: ['bread', 'potion', 'swift', 'bark', 'might', 'boiled_egg'], racks: [{ slots: ['back', 'neck'], ilvl: 17, rarity: 'common' }] },
  upside_down: { title: 'The Upside Down', goods: ['bread', 'suet_pudding', 'boiled_egg'] },
  keelson: { title: 'Keelson and Nails', goods: ['potion', 'bark', 'might'], racks: [{ slots: BODY, ilvl: 20, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 20, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 22, rarity: 'uncommon' }] },
  dead_reckoning: { title: 'The Dead Reckoning', goods: ['bread', 'boiled_egg'] },
  effects: { title: 'Personal Effects', goods: ['potion', 'swift', 'might', 'bark'], racks: [{ slots: ['shoulders', 'chest', 'legs', 'head'], ilvl: 21, rarity: 'uncommon' }, { slots: ['ring', 'neck'], ilvl: 20, rarity: 'uncommon' }, { slots: ['ring'], ilvl: 22, rarity: 'rare' }] },
  slack: { title: 'Fell Off a Ship', goods: ['swift', 'potion'], racks: [{ slots: ['trinket', 'waist'], ilvl: 19, rarity: 'uncommon' }] },
};
