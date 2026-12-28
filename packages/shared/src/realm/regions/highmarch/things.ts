import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── Cows, an ear, a banner ──
  stolen_cow: { name: 'Varrick Cow, Painted', verb: 'Lead her home', doing: 'Pointing her at Stanmoor', look: 'march_cow', area: 'home_grass', n: 2, want: 'open', apart: 40 },
  painted_cow: { name: 'Tolm Cow, Painted', verb: 'Lead her home', doing: 'Pointing her at Galehold', look: 'march_cow_green', area: 'upper_grazings', n: 2, want: 'open', apart: 40 },
  broch_nook: { name: 'Nook', verb: 'Feel about in it', doing: 'Feeling about for an ear', look: 'stolen_crate', area: 'broken_broch', n: 4, apart: 26, ms: 2200 },
  broch_banner: { name: 'Banner Socket', verb: 'Put the banner up', doing: 'Putting it up, unreasonably', look: 'tally_post', area: 'broken_broch', n: 1, at: { by: 'ruin#1', dir: 'e', dist: 24, want: 'flat', within: 40 }, back: 90 },
  wall_stone: { name: 'New Stone in the Wall', verb: 'Copy the marks', doing: 'Rubbing with chalk', look: 'restless_grave', area: 'march_wall', n: 5, apart: 34, ms: 2600 },
  edge_rack: { name: 'Sharpened Blades', verb: 'Take the edge off', doing: 'Filing them blunt', look: 'supply_crate', area: 'cairn_camp', n: 3, apart: 22, ms: 2600 },
  hung_hat: { name: 'Hat on a Pole', verb: 'Take it', doing: 'Lifting it off with two fingers', look: 'tally_post', area: 'cairn_camp', n: 9, apart: 20, ms: 2400 },
  // ── Verses ──
  song_sheet: { name: 'Sheet, Still Wet', verb: 'Pick it up', doing: 'Not reading it', look: 'seed_sack', area: 'tollgate_tower', n: 7, apart: 24 },
  stock_chest: { name: 'Chest: Did Not Sell', verb: 'Turn it out', doing: 'Reading first lines', look: 'storehouse_chest', area: 'tollgate_tower', n: 3, apart: 24, ms: 2800 },
  // ── The mine ──
  pit_prop: { name: 'Soft Prop', verb: 'Set a new one', doing: 'Hitting it till it rings', look: 'supply_crate', area: 'tips', n: 4, apart: 26, ms: 2600 },
  speaking_pipe: { name: 'Pipe to Number Nine', verb: 'Put your ear to it', doing: 'Listening. Three, and three', look: 'tally_post', area: 'tips', n: 7, apart: 30, ms: 2800 },
  ninth_door: { name: 'The Door of Number Nine', verb: 'Put your shoulder to it', doing: 'Holding it', look: 'storehouse_chest', area: 'shaft_head', n: 1, at: { by: 'griffon_shaft', want: 'flat', within: 40 }, back: 90 },
  helmet_nest: { name: 'Nest in a Helmet', verb: 'Tip it out gently', doing: 'Tipping, very gently', look: 'egg_sac', area: 'eyries', n: 3, apart: 28, ms: 2600 },
  // ── The dead and the exact ──
  cairn_stone: { name: 'Cairn, With a Date', verb: 'Read the date', doing: 'Rubbing off the lichen', look: 'restless_grave', area: 'seven_cairns', n: 5, apart: 26, ms: 2200 },
  thrown_rock: { name: 'Rock, Thrown', verb: 'Turn it over', doing: 'Turning it over', look: 'restless_grave', area: 'gale_scarp', n: 6, apart: 28, ms: 2000 },
  carved_panel: { name: 'Carved Panel', verb: 'Copy it', doing: 'Rubbing with chalk', look: 'restless_grave', area: 'ogre_ground', n: 4, apart: 34, ms: 3000 },
  wedding_table: { name: 'The End of the Table', verb: 'Stand there', doing: 'Telling them it\'s over', look: 'supply_crate', area: 'clatter_falls', n: 1, at: { by: 'landmark#1', want: 'flat', within: 50 }, back: 90 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  hall_beef: { name: 'Roast Beef, Disputed', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 150, worth: 25, minLevel: 20, effect: { t: 'eat', share: 0.8 } },
  hard_cheese: { name: 'Hard Cheese', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 95, worth: 16, minLevel: 19, effect: { t: 'eat', share: 0.65 } },
  fleece: { name: 'Fleece, With Hill In It', kind: 'junk', desc: 'Half wool, half Highmarch.', worth: 74 },
  great_horn: { name: 'Great Curled Horn', kind: 'junk', desc: 'Blow in the thin end. No, the thin end.', worth: 86 },
  crow_feather: { name: 'Roof Crow Feather', kind: 'junk', desc: 'It suits everybody a little too well.', worth: 72 },
  wing_feather: { name: 'Marchwing Feather', kind: 'junk', desc: 'Longer than you are, and it knows it.', worth: 92 },
  clan_badge: { name: 'Clan Badge', kind: 'junk', desc: 'With the number of the verse on the back.', worth: 80 },
  unpaid_verse: { name: 'Verse, Unpaid', kind: 'junk', desc: 'You come off badly in it, whoever you are.', worth: 84 },
  dead_medal: { name: 'Medal, Heavy', kind: 'junk', desc: 'For falling at the ford. There is a second one, for falling there again.', worth: 88 },
  raw_iron: { name: 'Lump of March Iron', kind: 'junk', desc: 'It has not got a name yet.', worth: 86 },
  ogre_chisel: { name: 'Ogre\'s Chisel', kind: 'junk', desc: 'As long as your leg. Looked after.', worth: 130 },
  giant_shoelace: { name: 'Giant\'s Shoelace', kind: 'junk', desc: 'It was holding up a bridge.', worth: 150 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  fleece: { coins: 'none', goods: [['fleece', 0.55], ['great_horn', 0.35]] }, crow: { coins: 'none', goods: [['crow_feather', 0.6]] }, stag: { coins: 'none', goods: [['great_horn', 0.45], ['pelt', 0.4]] }, wing: { coins: 'none', goods: [['wing_feather', 0.6]] },
  clan: { coins: 'more', goods: [['clan_badge', 0.45], ['hard_cheese', 0.1], ['potion', 0.05]] }, chorus: { coins: 'more', goods: [['unpaid_verse', 0.45], ['dice', 0.15], ['potion', 0.05]] }, sung: { coins: 'some', goods: [['dead_medal', 0.45], ['bone', 0.3]] }, ore: { coins: 'none', goods: [['raw_iron', 0.55]] },
  ogre: { coins: 'some', goods: [['ogre_chisel', 0.6]] }, giant: { coins: 'more', goods: [['giant_shoelace', 0.7]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  last_word: { title: 'The Last Word', goods: ['bread', 'stew', 'hard_cheese', 'hall_beef'] },
  brask_steel: { title: 'Brask, Blunt and Sharp', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 20, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 23, rarity: 'common' }, { slots: ['weapon'], ilvl: 22, rarity: 'uncommon' }, { slots: ['weapon', 'offhand'], ilvl: 25, rarity: 'uncommon' }] },
  urs_hides: { title: 'Urs, Coats That Turned Spears', goods: [], racks: [{ slots: BODY, ilvl: 20, rarity: 'common' }, { slots: BODY, ilvl: 23, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 22, rarity: 'uncommon' }, { slots: ['shoulders', 'waist', 'wrists'], ilvl: 25, rarity: 'uncommon' }] },
  everything: { title: 'Jutta, Everything Else', goods: ['bread', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['ring', 'neck', 'back'], ilvl: 21, rarity: 'uncommon' }] },
  pole_side: { title: 'By the Pole', goods: ['hard_cheese', 'potion', 'swift'], racks: [{ slots: ['head', 'back'], ilvl: 22, rarity: 'uncommon' }] },
  the_prop: { title: 'The Prop', goods: ['bread', 'stew', 'hard_cheese', 'hall_beef'] },
  skarn_iron: { title: 'Skarn, Not Named', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 24, rarity: 'common' }, { slots: ['weapon', 'chest', 'hands', 'feet'], ilvl: 24, rarity: 'uncommon' }] },
  greta_store: { title: 'Greta, Lamps and Salt', goods: ['bread', 'potion', 'bark', 'might'], racks: [{ slots: ['trinket'], ilvl: 24, rarity: 'uncommon' }] },
  open_roof: { title: 'The Lee Side', goods: ['bread', 'stew', 'hard_cheese', 'hall_beef'] },
  tolm_smithy: { title: 'Sunni, On a String', goods: ['might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 25, rarity: 'uncommon' }, { slots: ['legs', 'shoulders'], ilvl: 25, rarity: 'uncommon' }] },
  tolm_store: { title: 'Hanne, Wool and Stones', goods: ['hard_cheese', 'potion', 'swift', 'bark'], racks: [{ slots: ['back', 'neck'], ilvl: 25, rarity: 'uncommon' }] },
  ring_side: { title: 'Pies and Bandages', goods: ['hall_beef', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['ring', 'trinket'], ilvl: 26, rarity: 'rare' }] },
};
