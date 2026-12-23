import { suit, unique } from './make.ts';

/** Briarvale, levels 1 to 8: what people with names have on them. */
export const VALE_SUITS = [
  suit({
    id: 'broodsilk', name: 'Broodsilk', armor: 'cloth', ilvl: 8, rarity: 'rare', profile: 'whetstone', look: 'broodsilk/bone', text: 'It weighs nothing and it does not tear. Nobody in Larkwell will hem it.',
    pieces: { head: 'Broodsilk Veil', chest: 'Broodsilk Gown', hands: 'Broodsilk Gloves', waist: 'Broodsilk Cord', feet: 'Broodsilk Slippers' },
  }),
  suit({
    id: 'redsash', name: 'The Captain\'s Wardrobe', armor: 'leather', ilvl: 9, rarity: 'rare', profile: 'westwind', look: 'redsash/wine', text: 'Paid for by eleven farms and one coach.',
    pieces: { head: 'Rusk\'s Half-Mask', chest: 'Rusk\'s Good Coat', waist: 'The Red Sash', legs: 'Rusk\'s Riding Breeches', feet: 'Rusk\'s Tall Boots' },
  }),
  suit({
    id: 'barrow', name: 'Harness of the Hollow King', armor: 'mail', ilvl: 10, rarity: 'rare', profile: 'anvil', look: 'barrow/verdigris', text: 'They buried him in it so that he would stay down.',
    pieces: { head: ['The Broken Crown', 'epic'], shoulders: 'Hollow King\'s Pauldrons', chest: 'Hollow King\'s Burial Mail', hands: 'Hollow King\'s Gauntlets', legs: 'Hollow King\'s Chausses' },
  }),
];
export const VALE_UNIQUES = [
  // Greymaw
  unique('greymaw_pelt', 'Greymaw\'s Pelt', 'cloak', 'rare', 5, 'longroad', 'There are nine arrowheads in the lining. He never noticed.', 'furred/soot'),
  unique('greymaw_fang', 'Fang on a Bootlace', 'amulet', 'rare', 5, 'whetstone', 'Long as a finger, and not a short finger.'),
  // Old Mudwallow
  unique('wallow_boots', 'Wallowhide Boots', 'leather_feet', 'rare', 6, 'quarry', 'Waterproof, naturally.', 'trapper/moss'),
  unique('wallow_wraps', 'Weed-Strung Handwraps', 'cloth_hands', 'rare', 6, 'bellrope', 'Rinse them. Then rinse them again.', 'wayfarer/moss'),
  unique('wallow_chain', 'Anchor Chain', 'mail_waist', 'rare', 6, 'cairn', 'It belonged to a boat. So did the last man who wore it.', 'footman/rust'),
  unique('wallow_pearl', 'The Lake\'s Good Pearl', 'ring', 'rare', 6, 'lantern', 'The lake keeps the good ones. This one it had to be asked for.'),
  // Tallowick
  unique('last_keg', 'The Last Keg', 'maul', 'rare', 7, 'kiln', 'Do not drop it. That is the whole trick, and nobody has managed it twice.', 'maul_tallow/ochre'),
  unique('wickstaff', 'Wickstaff', 'staff', 'rare', 7, 'kiln', 'Burns at one end. Learn which.'),
  unique('fuse_gloves', 'Fuse-Burned Grips', 'leather_hands', 'rare', 7, 'hail', 'The previous owner had eight fingers. By the end.', 'trapper/soot'),
  unique('kettle_helm', 'Kettle, Slightly Exploded', 'mail_head', 'rare', 7, 'anvil', 'Good for one more. Probably.', 'footman/soot'),
  unique('tallow_stub', 'Tallowick\'s Stub', 'ember', 'rare', 7, 'westwind', 'He kept it behind his ear. Lit.'),
  // The Silkmother
  unique('clutch', 'The Clutch', 'staff', 'epic', 8, 'lantern', 'Something in it turns over when you sleep.', 'staff_brood/bone'),
  unique('spinner_bracers', 'Spinnerleg Bracers', 'leather_wrists', 'rare', 8, 'whetstone', 'Four on each arm, folded.', 'trapper/dun'),
  unique('webbed_plates', 'Webbed Shoulderplates', 'mail_shoulders', 'rare', 8, 'quarry', 'The smith gave up on the webbing. It is the better half.', 'footman/iron'),
  unique('eighth_eye', 'The Eighth Eye', 'ring', 'rare', 8, 'hail', 'The other seven were shut.'),
  // Captain Rusk
  unique('red_argument', 'The Red Argument', 'bow', 'epic', 9, 'whetstone', 'He won most of them from behind a hedge.', 'bow_redsash/crimson'),
  unique('rusk_sabre', 'Rusk\'s Commission', 'sword', 'rare', 9, 'westwind', 'An officer\'s sword. He was never an officer.'),
  unique('rusk_left', 'The Captain\'s Left Hand', 'offblade', 'rare', 9, 'hail', 'The one you were not watching.'),
  unique('ransom_note', 'Unsent Ransom Note', 'charm', 'rare', 9, 'longroad', 'The sum has been crossed out four times. Upward.'),
  unique('signal_mirror', 'Highwayman\'s Mirror', 'orb', 'rare', 9, 'bellrope', 'Two flashes for a coach. Three for the watch.'),
  // The Hollow King
  unique('nobodys_oath', 'Nobody\'s Oath', 'greatsword', 'epic', 10, 'quarry', 'Forty men swore on it. The hole is where it went out of them.', 'greatsword_hollow/verdigris'),
  unique('the_lid', 'The Lid', 'shield', 'epic', 10, 'threshold', 'Somebody has been knocking on it from the inside.', 'shield_hollow/verdigris'),
  unique('kings_regret', 'The King\'s Regret', 'staff', 'epic', 10, 'whetstone', 'He would say what it was, if anybody could stand to ask.'),
  unique('barrow_yew', 'Barrowyew', 'bow', 'epic', 10, 'quarry', 'It grew out of the mound with its roots through his ribs.'),
  unique('unnamed_ring', 'Ring of the Unnamed', 'ring', 'epic', 10, 'longroad', 'There was a name in it. It has been filed out from the inside.'),
  unique('gravecloth', 'Gravecloth', 'cloak', 'rare', 10, 'vigil', 'Keep it out of the rain. It remembers earth.', 'mantled/bone'),
  unique('pallbearer', 'Pallbearer\'s Gloves', 'leather_hands', 'rare', 10, 'quarry', 'Black, and polished on the inside of the fingers.', 'scout/soot'),
  unique('mourner_mantle', 'Mourner\'s Mantle', 'cloth_shoulders', 'rare', 10, 'lantern', 'Hired by the hour. The last hour was a long one.', 'vestment/bone'),
];
