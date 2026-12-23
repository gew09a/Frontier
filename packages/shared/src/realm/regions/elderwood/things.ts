import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── South: hedge and stacks ──
  asking_tree: { name: 'A Tree Like Any Other', verb: 'Knock three times', doing: 'Knocking, and waiting', look: 'moonpetal', area: 'windfalls', n: 3, at: { by: 'thornglade', dir: 's', dist: 78, want: ['road'], within: 40 }, apart: 9, ms: 3600 },
  fallen_bough: { name: 'Bough Across the Way', verb: 'Drag it off', doing: 'Dragging', look: 'supply_crate', area: 'windfalls', n: 4, want: 'road', apart: 26, ms: 2400 },
  oak_tongue: { name: 'Oak Tongue', verb: 'Cut it off', doing: 'Sawing through it', look: 'moonpetal', area: 'windfalls', n: 11, apart: 24 },
  clamp: { name: 'The Fifth Night\'s Clamp', verb: 'Take the stool', doing: 'Sitting down carefully', look: 'powder_keg', area: 'burning_ground', n: 1, at: { by: 'five_nights', toward: 'burning_ground', share: 0.5, want: 'flat' }, back: 90 },
  cord_wood: { name: 'Stacked Cordwood', verb: 'Look at the butt end', doing: 'Scraping off moss', look: 'supply_crate', area: 'burning_ground', ms: 2200 },
  ringed_tree: { name: 'Ringed Tree', verb: 'Bridge the ring', doing: 'Setting in twigs', look: 'moonpetal', area: 'ringed_acre', n: 5, apart: 30, ms: 2600 },
  fern_print: { name: 'A Print, Filling With Water', verb: 'Follow it', doing: 'Measuring it with a boot', look: 'restless_grave', area: 'deep_fern', n: 8, apart: 34, ms: 2000 },
  leaf_drift: { name: 'Leaf Drift', verb: 'Rake it', doing: 'Raking. Not looking up', look: 'moonpetal', area: 'greenfall', n: 10, apart: 26, ms: 2600 },
  // ── Rent ──
  laid_out: { name: 'Lot, Laid Out', verb: 'Read the lot', doing: 'Counting', look: 'stolen_crate', area: 'rent_table', n: 3, ms: 2000 },
  clause: { name: 'Carved Clause', verb: 'Pull back the ivy', doing: 'Reading with a finger', look: 'restless_grave', area: 'ivy_court', n: 4, apart: 26, ms: 2800 },
  // ── Harbour ──
  oil_barrel: { name: 'Barrel, "Fish Oil"', verb: 'Knock out the bung', doing: 'Knocking', look: 'powder_keg', area: 'spill', n: 3, want: 'shore' },
  strongbox: { name: 'Company Strongbox', verb: 'Break the seal', doing: 'Breaking it, regretfully', look: 'storehouse_chest', area: 'spill', n: 2, ms: 2600 },
  // ── Silk ──
  bundle: { name: 'Bundle, Breathing', verb: 'Cut it down', doing: 'Cutting, slowly', look: 'egg_sac', area: 'silk_water', n: 4, apart: 26, ms: 3000 },
  dressing: { name: 'Bandaged Trunk', verb: 'Look underneath', doing: 'Lifting a corner', look: 'egg_sac', area: 'silk_water', n: 10, apart: 24, ms: 2400 },
  // ── Planted ──
  open_ground: { name: 'A Good Spot', verb: 'Plant him', doing: 'Heeling him in', look: 'restless_grave', area: 'named_wood', n: 3, apart: 40, ms: 4200 },
  family_tap: { name: 'Tapped Family Tree', verb: 'Pull the tap', doing: 'Working it loose', look: 'tally_post', area: 'named_wood', n: 5, apart: 30, ms: 2400 },
  grandfather_root: { name: 'The Grandfather\'s Root', verb: 'Knock, and wait', doing: 'Waiting for an answer', look: 'tally_post', area: 'named_wood', n: 1, at: { by: 'landmark#1', want: 'flat', within: 30 }, back: 90 },
  // ── Walkers ──
  tap_hole: { name: 'Open Tap Hole', verb: 'Pack it with clay', doing: 'Packing it', look: 'tally_post', area: 'weeping_rows', n: 7, apart: 26, ms: 2000 },
  its_stump: { name: 'A Stump, Fresh on One Side', verb: 'Lay the beam down', doing: 'Laying it down', look: 'supply_crate', area: 'stumps', n: 1, at: { by: 'stumps', dir: 'se', dist: 90, want: 'flat', within: 60 }, back: 90 },
  // ── North ──
  dusk_post: { name: 'Dusk Post', verb: 'Read the year', doing: 'Holding up a match', look: 'tally_post', area: 'dim_edge', n: 7, apart: 40, ms: 2200 },
  fallen_amber: { name: 'Fallen Amber', verb: 'Pick it up', doing: 'Brushing off the needles', look: 'seed_sack', area: 'heart_ground', n: 10, apart: 26 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  oak_steak: { name: 'Oak Tongue, Fried', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 95, worth: 16, minLevel: 14, effect: { t: 'eat', share: 0.8 } },
  acorn_cake: { name: 'Acorn Cake', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 60, worth: 10, minLevel: 13, effect: { t: 'eat', share: 0.65 } },
  toad_skin: { name: 'Toad Skin', kind: 'junk', desc: 'Keeps the rain out. It was made for it.', worth: 50 },
  antler: { name: 'Shed Antler', kind: 'junk', desc: 'Nobody had to be asked for this one.', worth: 58 },
  moth_dust: { name: 'Twist of Moth Dust', kind: 'junk', desc: 'It still shines a little, if you shake it.', worth: 54 },
  tick_case: { name: 'Ticking Wing-Case', kind: 'junk', desc: 'Eighty to the minute, for a day or so.', worth: 48 },
  seasoned: { name: 'Seasoned Heartwood', kind: 'junk', desc: 'Very light. There is nothing in it.', worth: 64 },
  resin_drop: { name: 'Drop of Resin', kind: 'junk', desc: 'Warm. Hold it up, and there is an afternoon in it.', worth: 70 },
  bent_spoon: { name: 'Somebody\'s Spoon', kind: 'junk', desc: 'There is a paper tag on it, with a number.', worth: 60 },
  one_glove: { name: 'One Glove', kind: 'junk', desc: 'The left. It is always the left.', worth: 52 },
  bark_roll: { name: 'Roll of Oak Bark', kind: 'junk', desc: 'Peeled all the way round.', worth: 52 },
  company_pencil: { name: 'Company Pencil', kind: 'junk', desc: '"Fairlight. We Leave a Light On."', worth: 56 },
  dark_scrap: { name: 'Scrap of Dusk', kind: 'junk', desc: 'You keep putting it in a pocket and finding the pocket empty.', worth: 76 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  pond: { coins: 'none', goods: [['toad_skin', 0.6]] }, deer: { coins: 'none', goods: [['antler', 0.5], ['pelt', 0.4]] }, moth: { coins: 'none', goods: [['moth_dust', 0.6]] }, beetle: { coins: 'none', goods: [['tick_case', 0.55]] },
  timber: { coins: 'none', goods: [['seasoned', 0.55]] }, resin: { coins: 'none', goods: [['resin_drop', 0.55]] }, arrears: { coins: 'some', goods: [['bent_spoon', 0.45], ['one_glove', 0.3]] }, cutlery: { coins: 'many', goods: [['bent_spoon', 1], ['bent_spoon', 1], ['trinket', 0.6]] },
  stripper: { coins: 'more', goods: [['bark_roll', 0.45], ['dice', 0.12], ['potion', 0.05]] }, company: { coins: 'more', goods: [['company_pencil', 0.4], ['resin_drop', 0.2], ['acorn_cake', 0.08], ['potion', 0.05]] }, dusk: { coins: 'some', goods: [['dark_scrap', 0.5]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  dry_shirt: { title: 'The Dry Shirt', goods: ['bread', 'stew', 'acorn_cake', 'oak_steak'] },
  peelers_rack: { title: 'Iven, Knives and Hides', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 14, rarity: 'common' }, { slots: BODY, ilvl: 14, rarity: 'common' }, { slots: ['weapon', 'hands', 'feet'], ilvl: 16, rarity: 'uncommon' }] },
  simples: { title: 'Agnes, Simples', goods: ['potion', 'swift', 'bark', 'might'], racks: [{ slots: ['neck', 'trinket'], ilvl: 15, rarity: 'uncommon' }] },
  colliers: { title: 'Out of the Hut', goods: ['acorn_cake', 'potion', 'bark'], racks: [{ slots: ['back', 'hands'], ilvl: 15, rarity: 'uncommon' }] },
  low_door: { title: 'The Low Door', goods: ['bread', 'stew', 'acorn_cake', 'oak_steak'] },
  cold_iron: { title: 'Tove, Cold Iron', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 15, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 18, rarity: 'common' }, { slots: ['weapon'], ilvl: 17, rarity: 'uncommon' }, { slots: ['weapon', 'offhand'], ilvl: 20, rarity: 'uncommon' }] },
  shed_coats: { title: 'Garn, Shed Coats', goods: [], racks: [{ slots: BODY, ilvl: 16, rarity: 'common' }, { slots: BODY, ilvl: 19, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 18, rarity: 'uncommon' }, { slots: ['shoulders', 'waist', 'wrists'], ilvl: 20, rarity: 'uncommon' }] },
  by_cart: { title: 'Pask, By Cart', goods: ['bread', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['ring', 'trinket', 'neck', 'back'], ilvl: 17, rarity: 'uncommon' }] },
  odgers: { title: 'Tull, Cooper', goods: ['potion', 'bark', 'might'], racks: [{ slots: ['offhand', 'waist'], ilvl: 17, rarity: 'uncommon' }, { slots: ['legs', 'feet'], ilvl: 18, rarity: 'uncommon' }] },
  low_tide: { title: 'The Open Window', goods: ['bread', 'trout', 'acorn_cake', 'oak_steak', 'potion'] },
  last_stock: { title: 'Hake, Lamps and Oil', goods: ['oak_steak', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['weapon'], ilvl: 20, rarity: 'uncommon' }, { slots: ['ring', 'back'], ilvl: 20, rarity: 'uncommon' }, { slots: ['trinket'], ilvl: 21, rarity: 'rare' }] },
};
