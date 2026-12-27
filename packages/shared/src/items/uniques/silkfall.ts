import { suit, unique } from './make.ts';

/** Silkfall, levels 17 to 19. A suit for each armour class, and what the patients came in with. */
export const SILK_SUITS = [
  suit({
    id: 'silk_gown', name: 'The Patient\'s Own', armor: 'cloth', ilvl: 20, rarity: 'rare', profile: 'lantern', look: 'broodsilk/bone', text: 'It does up at the back. Nobody has ever managed it alone.',
    pieces: { head: 'Day Room Cap', shoulders: ['Bed Jacket Mantle', 'epic'], chest: ['Bed Jacket', 'epic'], hands: 'Warm Mittens', waist: 'Gown Cord', legs: 'Long Stay Trousers', feet: 'Ward Slippers' },
  }),
  suit({
    id: 'silk_warden', name: 'Night Shift Leathers', armor: 'leather', ilvl: 20, rarity: 'rare', profile: 'westwind', look: 'trapper/moss', text: 'Soft soles, no buckles, nothing that could wake anybody.',
    pieces: { head: 'Night Shift Hood', shoulders: ['Night Shift Yoke', 'epic'], chest: ['Night Shift Jerkin', 'epic'], hands: 'Night Shift Gloves', waist: 'Night Shift Keys', legs: 'Night Shift Leggings', feet: 'Night Shift Soles' },
  }),
  suit({
    id: 'silk_plate', name: 'Splint and Brace', armor: 'mail', ilvl: 20, rarity: 'rare', profile: 'threshold', look: 'wardmail/verdigris', text: 'Set by somebody with eight hands and all the time in the world. It will never break again. It will never bend either.',
    pieces: { head: 'Halo Brace', shoulders: ['Collar Splints', 'epic'], chest: ['Rib Splints', 'epic'], hands: 'Finger Splints', waist: 'Back Brace', legs: 'Shin Splints', feet: 'Ankle Splints' },
  }),
];
export const SILK_UNIQUES = [
  unique('wrist_label', 'Wrist Label', 'ring', 'rare', 19, 'hail', 'Name, bed, and what is the matter with you. The last is blank.'),
  unique('moss_pillow', 'Pillow, Moss', 'charm', 'rare', 19, 'lantern', 'It is only silk with moss in. You will not get off without it.'),
  unique('sleeping_drop', 'Something to Help You Sleep', 'amulet', 'rare', 19, 'bellrope', 'One drop. The bottle holds four hundred, and it is nearly empty.'),
  unique('ninth_eye', 'The Ninth Eye', 'ember', 'rare', 19, 'kiln', 'She had eight of her own. This one is for watching the door.'),
  unique('dark_lantern', 'Lantern, Out', 'wand', 'rare', 19, 'westwind', 'It gives off a little dark. Enough to read by, if you do not want to be able to.'),
  unique('hush_dagger', 'Hush', 'dagger', 'rare', 19, 'whetstone', 'Laid on the lips, like a finger.', 'dagger_sting/venom'),
  unique('rounds_cloak', 'The Night Sister\'s Cape', 'cloak', 'rare', 19, 'hail', 'Dark on the outside. Inside, in small stitches, every name she ever sat up with.', 'mantled/teal'),
  unique('bobbin_mace', 'Full Bobbin', 'mace', 'rare', 19, 'quarry', 'Eleven miles of thread, wound tight. It does not give.'),
  unique('thread_quiver', 'Needle Case', 'quiver', 'rare', 19, 'westwind', 'By length, and then by what they are for. It is better not to ask about the last row.'),
  unique('left_scissor', 'The Left Blade', 'sword', 'rare', 20, 'whetstone', 'The right one is still in there somewhere.'),
  unique('chalk_line', 'Chalk Line', 'staff', 'rare', 20, 'kiln', 'First it is drawn, and then it is true.'),
  unique('steady_hand', 'A Steady Hand', 'ring', 'rare', 20, 'bellrope', 'It fits on the third leg from the left.'),
  unique('suture_bow', 'Suture', 'bow', 'rare', 20, 'quarry', 'Closes the distance. That is all stitching is.'),
  unique('bed_post', 'Bedpost', 'greataxe', 'rare', 20, 'quarry', 'Three years of notches, one for each breakfast. The edge is from sharpening his spoon on it.'),
  unique('visitors_ring', 'Visitor\'s Ring', 'ring', 'rare', 20, 'longroad', 'Left on a bedside table by somebody who said they would only be a minute.'),
  unique('last_of_broth', 'The Last of the Broth', 'charm', 'rare', 20, 'cairn', 'He asked whether there was any more. There was. He saved it.'),
  unique('corwins_shoes', 'Corwin\'s Shoelace', 'charm', 'epic', 20, 'lantern', 'He had it round his wrist for nine weeks, so as to have somewhere to be going.'),
  unique('both_blades', 'Second Opinion', 'greatsword', 'epic', 21, 'whetstone', 'It agrees with the first one, only more so.', 'greatsword_hollow/verdigris'),
  unique('dosage', 'Twice a Day, With Water', 'staff', 'epic', 21, 'lantern', 'Her last words, cut into the wood in a very clear hand.', 'staff_brood/bone'),
  unique('ward_round', 'The Ward Round', 'bow', 'epic', 21, 'westwind', 'It gets to everybody in the end.', 'bow_driftwood/bone'),
  unique('white_cap', 'What She Wrote Down', 'tome', 'epic', 21, 'bellrope', 'Eleven charts. On every one the same line, underlined: not yet.', 'tome_psalter/tide'),
  unique('screen_door', 'The Screen', 'shield', 'epic', 21, 'threshold', 'They put it round your bed when they do not want the others to see.', 'shield_hollow/verdigris'),
];
