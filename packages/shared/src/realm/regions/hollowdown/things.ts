import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  tally_stick: { name: 'Tally Stick', verb: 'Read the tally', doing: 'Counting notches', look: 'tally_post', area: 'sheepwalks' },
  toll_bar: { name: 'Toll Bar', verb: 'Pull down the bar', doing: 'Pulling it down', look: 'stolen_crate', area: 'long_hedges', n: 2, want: 'road', ms: 2200 },
  toll_chest: { name: 'Toll Chest', verb: 'Take it back', doing: 'Breaking the lock', look: 'stolen_crate', area: 'long_hedges' },
  stray_ewe: { name: 'Stray Ewe', verb: 'Turn her home', doing: 'Talking her round', look: 'sheep', area: 'sheepwalks', n: 12, want: 'open', apart: 30 },
  mutton: { name: 'Flat Stone', verb: 'Lay out the mutton', doing: 'Laying bait', look: 'wolf_snare', area: 'sheepwalks', n: 5, apart: 60 },
  harpy_nest: { name: 'Harpy Nest', verb: 'Empty the nest', doing: 'Reaching in', look: 'egg_sac', area: 'nine_aunts', n: 3, want: 'high', ms: 2000 },
  aunt_stone: { name: 'One of the Aunts', verb: 'Take a rubbing', doing: 'Rubbing charcoal', look: 'restless_grave', area: 'nine_aunts', n: 9, apart: 24, ms: 2600 },
  sheep_bell: { name: 'Belled Wether', verb: 'Unbuckle the bell', doing: 'Holding him still', look: 'sheep', area: 'wether_tor' },
  mill_grate: { name: 'Choked Grate', verb: 'Clear the grate', doing: 'Pulling it free', look: 'fishing_net', area: 'millrace', n: 3, want: 'shore', ms: 2400 },
  withy_bundle: { name: 'Cut Withies', verb: 'Shoulder the bundle', doing: 'Tying it up', look: 'moonpetal', area: 'osiers', n: 11, want: 'shore' },
  washed_up: { name: 'Washed Ashore', verb: 'Look at the eyes', doing: 'Kneeling down', look: 'restless_grave', area: 'osiers', n: 10, want: 'shore', apart: 18, ms: 2200 },
  ferry_bell: { name: 'Ferry Bell', verb: 'Ring for the ferry', doing: 'Ringing', look: 'supply_crate', area: 'osiers', n: 1, at: { by: 'staithe', toward: 'osiers', share: 0.55, want: 'shore' }, back: 90 },
  false_lamp: { name: 'Lamp on a Pole', verb: 'Put it out', doing: 'Putting it out', look: 'powder_keg', area: 'barge_graves', n: 3, want: 'shore' },
  pauper_grave: { name: 'Pauper\'s Grave', verb: 'Open it', doing: 'Digging', look: 'restless_grave', area: 'pennyfield', ms: 3000 },
  mooring_stake: { name: 'Mooring Stake', verb: 'Read the high mark', doing: 'Scraping off mud', look: 'tally_post', area: 'old_bed', n: 9, want: 'low', apart: 26 },
  show_pen: { name: 'Pen, Still Latched', verb: 'Lift the latch', doing: 'Working the latch', look: 'tally_post', area: 'prize_field', n: 8, want: 'flat', apart: 26, ms: 2200 },
  shut_door: { name: 'Doorstep', verb: 'Put down the bread', doing: 'Setting it down', look: 'seed_sack', area: 'home_farms' },
  chapel_candle: { name: 'Wayside Candle', verb: 'Light it', doing: 'Shielding the flame', look: 'moonpetal', area: 'abbey_water', n: 5, apart: 40 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  pasty: { name: 'Drover\'s Pasty', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 60, worth: 10, minLevel: 8, effect: { t: 'eat', share: 0.8 } },
  smoked_eel: { name: 'Smoked Eel', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 36, worth: 7, minLevel: 8, effect: { t: 'eat', share: 0.65 } },
  wool: { name: 'Greasy Wool', kind: 'junk', desc: 'It wants washing. So do you now.', worth: 26 },
  horn: { name: 'Curled Horn', kind: 'junk', desc: 'Makes a spoon, or half a hat stand.', worth: 38 },
  toll_token: { name: 'Toll Token', kind: 'junk', desc: 'Good for one gate. The gate is gone.', worth: 32 },
  feather: { name: 'Harpy Feather', kind: 'junk', desc: 'Longer than your arm. It cuts.', worth: 40 },
  lamp_oil: { name: 'Flask of Lamp Oil', kind: 'junk', desc: 'For showing ships the way. One way.', worth: 44 },
  long_tooth: { name: 'Long Tooth', kind: 'junk', desc: 'Filed. By whom is a good question.', worth: 42 },
  blank_penny: { name: 'Penny, Worn Blank', kind: 'junk', desc: 'It lay on something wet for a long time.', worth: 48 },
  rosette: { name: 'Rosette, Slightly Eaten', kind: 'junk', desc: '"Second." It has been chewed, and not by a goat.', worth: 46 },
  river_weed: { name: 'Hank of River Weed', kind: 'junk', desc: 'Or hair. Weed, let us say.', worth: 30 },
  bead: { name: 'Prayer Bead', kind: 'junk', desc: 'Bone. One of a string of forty-one.', worth: 58 },
  whetstone: { name: 'Whetstone, Worn Hollow', kind: 'junk', desc: 'Ninety paces a night have gone into it.', worth: 44 },
  ogre_button: { name: 'Ogre\'s Button', kind: 'junk', desc: 'It was a saucer. He has sewn it on neatly.', worth: 80 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  flock: { coins: 'none', goods: [['wool', 0.6], ['horn', 0.4]] }, prize: { coins: 'none', goods: [['rosette', 0.5], ['horn', 0.2]] }, tollman: { coins: 'more', goods: [['toll_token', 0.45], ['dice', 0.15], ['trinket', 0.06], ['potion', 0.05]] }, harpy: { coins: 'none', goods: [['feather', 0.6], ['trinket', 0.05]] },
  wrecker: { coins: 'more', goods: [['lamp_oil', 0.4], ['smoked_eel', 0.12], ['trinket', 0.07], ['potion', 0.05]] }, ghoul: { coins: 'none', goods: [['long_tooth', 0.5], ['bone', 0.4]] }, drowned: { coins: 'some', goods: [['river_weed', 0.45], ['blank_penny', 0.3]] },
  shade: { coins: 'some', goods: [['blank_penny', 0.6]] }, abbey: { coins: 'some', goods: [['bead', 0.45], ['river_weed', 0.3]] }, ogre: { coins: 'more', goods: [['ogre_button', 0.7], ['wool', 0.5]] }, mower: { coins: 'some', goods: [['whetstone', 0.45], ['wool', 0.3], ['trinket', 0.06], ['potion', 0.05]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  arms: { title: 'Cutler and Daughter', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 8, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 10, rarity: 'common' }, { slots: ['weapon'], ilvl: 10, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 12, rarity: 'uncommon' }] },
  armour: { title: 'Fitch, Leather and Mail', goods: [], racks: [{ slots: BODY, ilvl: 8, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 10, rarity: 'uncommon' }, { slots: ['hands', 'feet', 'waist'], ilvl: 12, rarity: 'uncommon' }] },
  sundries: { title: 'Gaunt\'s Necessities', goods: ['bread', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['back', 'neck'], ilvl: 9, rarity: 'common' }] },
  bellwethers: { title: 'The Three Bellwethers', goods: ['bread', 'stew', 'pasty'] },
  ox_smithy: { title: 'Beckett\'s Forge', goods: ['potion', 'bark', 'might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 13, rarity: 'common' }, { slots: ['chest', 'legs', 'shoulders'], ilvl: 13, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 14, rarity: 'uncommon' }] },
  net_loft: { title: 'The Net Loft', goods: ['smoked_eel', 'trout', 'potion', 'swift'], racks: [{ slots: ['hands', 'feet'], ilvl: 11, rarity: 'uncommon' }] },
  reddle: { title: 'Out of the Red Cart', goods: ['potion', 'bark', 'might'], racks: [{ slots: ['ring', 'trinket', 'neck'], ilvl: 10, rarity: 'uncommon' }, { slots: ['ring'], ilvl: 13, rarity: 'rare' }] },
};
