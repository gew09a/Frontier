import { suit, unique } from './make.ts';

/** The Sunken Mill, levels 15 to 17. A suit for each armour class, and what nobody came to ask for. */
export const MILL_SUITS = [
  suit({
    id: 'mill_shift', name: 'Dustcoat of the Last Shift', armor: 'cloth', ilvl: 18, rarity: 'rare', profile: 'lantern', look: 'vestment/bone', text: 'White when he put it on in the morning, and white when they found it. In between, there was a man in it.',
    pieces: { head: 'Last Shift Cowl', shoulders: ['Sifter\'s Mantle', 'epic'], chest: ['Sifter\'s Dustcoat', 'epic'], hands: 'Last Shift Gloves', waist: 'Last Shift Apron-String', legs: 'Last Shift Leggings', feet: 'Last Shift Clogs' },
  }),
  suit({
    id: 'mill_rigging', name: 'The Rigger\'s Harness', armor: 'leather', ilvl: 18, rarity: 'rare', profile: 'whetstone', look: 'scout/walnut', text: 'It held. It was the beam that did not.',
    pieces: { head: 'Rigger\'s Cap', shoulders: ['Rigger\'s Yoke', 'epic'], chest: ['Rigger\'s Harness', 'epic'], hands: 'Rigger\'s Palms', waist: 'Rigger\'s Safety Line', legs: 'Rigger\'s Kneepads', feet: 'Rigger\'s Quiet Boots' },
  }),
  suit({
    id: 'mill_scale', name: 'Mail of Full Weight', armor: 'mail', ilvl: 18, rarity: 'rare', profile: 'threshold', look: 'wardmail/verdigris', text: 'Stamped on the inside of every plate, correct to the ounce. The Weigher had it by him in case of argument.',
    pieces: { head: 'Full Weight Helm', shoulders: ['Full Weight Pauldrons', 'epic'], chest: ['Full Weight Hauberk', 'epic'], hands: 'Full Weight Gauntlets', waist: 'Full Weight Girdle', legs: 'Full Weight Chausses', feet: 'Full Weight Sabatons' },
  }),
];
export const MILL_UNIQUES = [
  unique('tally_ring', 'The Clerk\'s Tally Ring', 'ring', 'rare', 17, 'hail', 'Forty notches on the inside. He has started on the outside.'),
  unique('chaff_charm', 'Pinch of Chaff', 'charm', 'rare', 17, 'cairn', 'In a twist of paper. The paper says "dear".'),
  unique('bin_key', 'Key to Bin Nine', 'charm', 'rare', 17, 'longroad', 'There are eight bins.'),
  unique('honest_thumb', 'The Honest Thumb', 'amulet', 'rare', 17, 'bellrope', 'Brass, life size, on a cord. It weighs exactly as much as the lie.'),
  unique('bargemans_stone', 'Bargeman\'s Weight', 'mace', 'rare', 17, 'quarry', 'He asked them what they weighed. One of them showed him.'),
  unique('steelyard', 'The Steelyard', 'greataxe', 'rare', 17, 'kiln', 'The long arm of a scale. With an edge on it, it still finds against you.'),
  unique('tare_wand', 'Tare', 'wand', 'rare', 17, 'westwind', 'What is left when you take away what it came in.'),
  unique('chute_bow', 'Chute-Slat Bow', 'bow', 'rare', 17, 'quarry', 'Polished by everything that ever went down it.'),
  unique('hoist_hook', 'Sack Hook', 'axe', 'rare', 17, 'whetstone', 'Made to go in easily and not come out until it is asked.'),
  unique('hoist_ride', 'A Ride on the Hoist', 'ring', 'rare', 17, 'westwind', 'A brass token, one ride, children only. It has been round and round.'),
  unique('sackcloth_cloak', 'Sackcloth, Doubled', 'cloak', 'rare', 17, 'quarry', 'If you hold it to the light you can read whose it was.', 'mantled/bone'),
  unique('flour_lung', 'Ninety Years of Dust', 'ember', 'rare', 17, 'kiln', 'Keep it in a closed hand, and never near a lamp.'),
  unique('dust_lamp', 'The Lamp Past the Sign', 'staff', 'rare', 18, 'kiln', 'The sign says no lamps past here. Somebody could not see it.'),
  unique('paddle_axe', 'Paddle Splitter', 'greataxe', 'rare', 18, 'quarry', 'Taken to the wheel once, by somebody who had had enough. The wheel had not.'),
  unique('race_quiver', 'Withy Quiver from the Race', 'quiver', 'rare', 18, 'hail', 'Woven for eels. It has kept the knack of not letting go.'),
  unique('eel_staff', 'Sounding Pole', 'staff', 'rare', 18, 'lantern', 'Marked in planks. The top one is under your hand.'),
  unique('sluice_ring', 'What It Left You', 'ring', 'rare', 18, 'bellrope', 'Water, going round. It is always going to be a little cold.'),
  unique('dinner_spoon', 'Quern\'s Spoon', 'charm', 'epic', 18, 'lantern', 'Horn, worn down on one side. He kept it in his apron the whole time, in case.'),
  unique('runner_stone', 'The Runner Stone', 'mace', 'epic', 19, 'anvil', 'A piece of the upper one, on a haft. It has not noticed that it stopped.', 'mace_bell/verdigris'),
  unique('fine_as_flour', 'Fine as Flour', 'staff', 'epic', 19, 'lantern', 'Hold it still, and it goes on turning.', 'staff_crozier/tide'),
  unique('last_hoist', 'One Up, One Down', 'bow', 'epic', 19, 'westwind', 'Strung with the hoist rope. Something comes down for everything that goes up.', 'bow_driftwood/bone'),
  unique('mill_door', 'The Loft Door', 'shield', 'epic', 19, 'threshold', 'The river has knocked on it every day for ninety years, a plank higher each time.', 'shield_door/verdigris'),
  unique('standing_order', 'Until Further Notice', 'tome', 'epic', 19, 'bellrope', 'Forty names for, seven against. It was never taken down.', 'tome_psalter/tide'),
];
