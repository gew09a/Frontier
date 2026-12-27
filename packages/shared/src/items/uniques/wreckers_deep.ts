import { suit, unique } from './make.ts';

/** Wreckers' Deep, levels 18 to 20. A suit for each armour class, and what was in people's pockets when they were told to wait. */
export const WRECK_SUITS = [
  suit({
    id: 'wreck_wool', name: 'Fourteen Off, All Dry', armor: 'cloth', ilvl: 21, rarity: 'rare', profile: 'kiln', look: 'vestment/slate', text: 'A blanket, once. There is still a little soup on it.',
    pieces: { head: 'Blanket Hood', shoulders: ['Blanket, Doubled', 'epic'], chest: ['Blanket With Sleeves', 'epic'], hands: 'Mittens on a String', waist: 'Hem of a Blanket', legs: 'Blanket Breeches', feet: 'Dry Socks' },
  }),
  suit({
    id: 'wreck_tarcloth', name: 'Told to Wait', armor: 'leather', ilvl: 21, rarity: 'rare', profile: 'hail', look: 'stalker/soot', text: 'Tarred so often that it stands up by itself. Somebody has scratched the days on the inside, and run out of inside.',
    pieces: { head: 'Tarred Cap', shoulders: ['Tarred Yoke', 'epic'], chest: ['Tarred Jacket', 'epic'], hands: 'Mallet Gloves', waist: 'Length of Chain, Cut', legs: 'Tarred Breeches', feet: 'Two Left Boots' },
  }),
  suit({
    id: 'wreck_oak', name: 'Good Oak', armor: 'mail', ilvl: 21, rarity: 'rare', profile: 'threshold', look: 'banneret/bronze', text: 'Ship\'s plate and copper nails. It has been under water before, and did not care for it.',
    pieces: { head: 'Binnacle Helm', shoulders: ['Cathead Shoulders', 'epic'], chest: ['Ribs of the Mercy', 'epic'], hands: 'Coppered Gauntlets', waist: 'Hoop of a Mast', legs: 'Sheathing Greaves', feet: 'Boots That Went Down' },
  }),
];
export const WRECK_UNIQUES = [
  unique('bung', 'The Bung', 'ring', 'rare', 20, 'anvil', 'Somebody pulled it out. Somebody was asked to.'),
  unique('one_cat', 'One Cat', 'charm', 'rare', 20, 'longroad', 'Whittled by a man off the Halcyon. The cat was asked, and sat for it.'),
  unique('chalked_number', 'Number Thirty-One', 'amulet', 'rare', 20, 'whetstone', 'Down here they are called by it. On the back, very small, is a name.'),
  // The Figurehead and the Press Gang
  unique('second_verse', 'The Second Verse', 'wand', 'rare', 20, 'bellrope', 'Nobody has heard the third. They were at the rail by then.'),
  unique('splinter_of_her', 'Splinter of Her', 'dagger', 'rare', 20, 'whetstone', 'Red paint, eleven coats. She was somebody\'s favourite.'),
  unique('ear_wax', 'Wax, Two Pieces', 'ember', 'rare', 20, 'kiln', 'The best thing to have in one\'s pocket down here, and the worst thing to lend.'),
  unique('volunteer', 'Volunteer', 'mace', 'rare', 20, 'quarry', 'It has never had to ask twice.'),
  unique('kings_shilling', 'The Shilling', 'ring', 'rare', 20, 'hail', 'It was at the bottom of the mug. It is always at the bottom of the mug.'),
  unique('capstan_bar', 'Capstan Bar', 'maul', 'rare', 20, 'quarry', 'Worn thin in twelve places, a pair of hands apart.'),
  unique('press_coat', 'Coat of Somebody Willing', 'cloak', 'rare', 20, 'westwind', 'The sleeves were tied together when it was found.', 'mantled/midnight'),
  // The Bower and the Purser
  unique('best_bower', 'Best Bower', 'greataxe', 'rare', 21, 'quarry', 'Let go in eleven fathoms by people in a hurry. It took it personally.'),
  unique('somebodys_keel', 'Somebody\'s Keel', 'shield', 'rare', 21, 'anvil', 'She wore it on the outside. So may you.'),
  unique('bubble_glass', 'Bubble Glass', 'orb', 'rare', 21, 'lantern', 'Something breathes out in it, about once an hour.'),
  unique('the_deduction', 'Deduction', 'bow', 'rare', 21, 'whetstone', 'For arrows, two. For the string, one. For the use of the air between.'),
  unique('burst_purse', 'Paid in Full', 'charm', 'epic', 21, 'whetstone', 'It has a hole in it, and has never once been empty.'),
  unique('table_of_fines', 'Table of Fines', 'tome', 'rare', 21, 'vigil', 'There is one for reading it.'),
  // Captain Thrice
  unique('third_ship', 'The Third Ship', 'sword', 'epic', 22, 'whetstone', 'She has a sabre for each. The other two are where she left them.'),
  unique('thrices_wheel', 'Hard Over', 'greatsword', 'epic', 22, 'quarry', 'Made from a spoke. It still wants to go to starboard.'),
  unique('soup_ladle', 'The Soup Ladle', 'staff', 'epic', 22, 'lantern', 'It hung on the gallery for thirty winters. Nobody ever asked who was a wrecker and who was wet.'),
  unique('false_light', 'A Light in the Right Place', 'bow', 'epic', 22, 'westwind', 'There is a lamp set in the grip. This one tells the truth.'),
  unique('list_of_hands', 'List of All Hands', 'offblade', 'epic', 22, 'hail', 'Three crews, scratched on the blade in a neat hand. She was still looking for the last name.'),
  unique('the_first_blanket', 'The First Blanket', 'cloak', 'epic', 22, 'cairn', 'Two hundred people have been warm in it. It would like to go on.', 'mantled/wine'),
];
