import { suit, unique } from './make.ts';

/** The Stormglass Light, levels 20 to 22. A suit for each armour class, and whatever the wind had taken from people. */
export const GALE_SUITS = [
  suit({
    id: 'gale_oilcloth', name: 'Nine Days\' Rain', armor: 'cloth', ilvl: 23, rarity: 'rare', profile: 'lantern', look: 'abbey_choir/tide', text: 'Waxed by hand, every seam, by somebody who had nowhere to be.',
    pieces: { head: 'Oilcloth Hood', shoulders: ['Oilcloth Cape', 'epic'], chest: ['Oilcloth Coat', 'epic'], hands: 'Oilcloth Mitts', waist: 'Tarred Cord', legs: 'Oilcloth Trousers', feet: 'Indoor Shoes' },
  }),
  suit({
    id: 'gale_seaboot', name: 'The Weather Side', armor: 'leather', ilvl: 23, rarity: 'rare', profile: 'westwind', look: 'abbey_eel/tide', text: 'The left half is worn and the right half is new. That is the side the stair turns to.',
    pieces: { head: 'Weather Side Cap', shoulders: ['Weather Side Yoke', 'epic'], chest: ['Weather Side Jacket', 'epic'], hands: 'Rope Gloves', waist: 'Key Belt', legs: 'Weather Side Breeches', feet: 'Sea Boots' },
  }),
  suit({
    id: 'gale_brass', name: 'Kept Polished', armor: 'mail', ilvl: 23, rarity: 'rare', profile: 'threshold', look: 'abbey_warden/verdigris', text: 'Lamp brass. He did it every morning, so that it should be a morning.',
    pieces: { head: 'Lantern Hood', shoulders: ['Reflector Plates', 'epic'], chest: ['Lamp Housing', 'epic'], hands: 'Wick Gauntlets', waist: 'Burner Ring', legs: 'Brass Greaves', feet: 'Stair Plates' },
  }),
];
export const GALE_UNIQUES = [
  unique('cork_ring', 'Cork, Pushed In', 'ring', 'rare', 22, 'hail', 'Do not twist it.'),
  unique('small_squall', 'Squall, Small', 'charm', 'rare', 22, 'westwind', 'He underlined "small".'),
  unique('window_latch', 'Window Latch', 'amulet', 'rare', 22, 'bellrope', 'It was shut that night. He has gone over it and over it, and it was shut.'),
  unique('somebodys_hat', 'Wind-Up Gull', 'ember', 'rare', 22, 'kiln', 'She took it off a boy on the quay, and has been sorry ever since.'),
  unique('nans_hatpin', 'Nan\'s Hatpin', 'dagger', 'rare', 22, 'whetstone', 'Nine inches. It never helped.', 'dagger_sting/venom'),
  unique('ninth_day', 'The Ninth Day', 'staff', 'rare', 22, 'kiln', 'On the ninth day somebody hung out washing, and that did it.'),
  unique('fog_bell', 'The Bell That Rings by Itself', 'mace', 'rare', 22, 'quarry', 'It means: here. It has never meant anything else.'),
  unique('wet_wool', 'Wet Wool', 'cloak', 'rare', 22, 'hail', 'It smells of dog, and there has never been a dog.', 'mantled/teal'),
  unique('forked_blade', 'Cut', 'sword', 'rare', 23, 'whetstone', 'Warm at the hilt. It is looking for the other one.'),
  unique('the_other_one', 'Run', 'bow', 'rare', 23, 'westwind', 'It leans a little, toward wherever Cut is.'),
  unique('boat_hook', 'Boat Hook', 'greataxe', 'rare', 23, 'quarry', 'For fetching people back. It is a foot too short.'),
  unique('spare_lens', 'Spare Lens', 'wand', 'rare', 23, 'lantern', 'Look through it at a lamp and there is a ship. There is no ship.'),
  unique('order_book', 'Carbon Copy', 'quiver', 'rare', 23, 'longroad', 'Rolled up tight, it holds twenty arrows and everything they told him it was for.'),
  unique('harbour_cap', 'What the Boy Had in His Pocket', 'charm', 'epic', 23, 'cairn', 'A whistle, a string, and a biscuit that somebody rowed back with.'),
  unique('south_west_eleven', 'South-West, Eleven', 'greatsword', 'epic', 24, 'whetstone', 'The number is how hard it blew. There is no twelve.', 'greatsword_hollow/verdigris'),
  unique('eight_years', 'Eight Years in Glass', 'staff', 'epic', 24, 'lantern', 'There is nothing in it now. It still leans against the wind.', 'staff_brood/bone'),
  unique('lightning_glass', 'That One Never Struck', 'tome', 'epic', 24, 'bellrope', 'Merrin\'s list of every storm there was, with one line left open. It has been filled in.', 'tome_psalter/tide'),
  unique('stroke_oar', 'Counting Strokes', 'bow', 'epic', 24, 'westwind', 'Made from an oar. It pulls evenly, and quite cheerfully.', 'bow_driftwood/bone'),
  unique('storm_shutter', 'The Last Window', 'shield', 'epic', 24, 'threshold', 'It was the shutter. Nobody needs it shut any more.', 'shield_hollow/verdigris'),
];
