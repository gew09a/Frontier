import { suit, unique } from './make.ts';

/** Things with a name for five countries of the open land, where nothing had one: levels 17 to 26, and item levels 39 to 47. */

/** Skerrow Coast, levels 17 to 22: what a town of widows wears on a Thursday, and what the people who see to the Thursdays have on them. */
export const THURSDAY_SUITS = [
  suit({
    id: 'thursdays_best', name: 'Thursday\'s Best', armor: 'leather', ilvl: 21, rarity: 'rare', profile: 'westwind', look: 'stalker/soot', text: 'Worn most weeks. The knees go first.',
    pieces: { head: 'Thursday Hood, Tied Down', shoulders: 'Front Pew Cape', chest: ['The Good Black Coat', 'epic'], hands: 'Gloves for Shaking Hands', legs: 'Graveside Breeches', feet: 'Dry Boots, Borrowed' },
  }),
];
export const THURSDAY_UNIQUES = [
  // What comes ashore
  unique('lusks_punctuality', 'Mr Lusk\'s Punctuality', 'sword', 'rare', 19, 'westwind', 'He liked everybody dealt with by half past.'),
  unique('hawsers_bollard', 'Uncle Hawser\'s Bollard', 'maul', 'epic', 20, 'quarry', 'There is a turn of rope on it yet, and something still tied to the other end.'),
  unique('tide_table', 'Tide Table, Annotated', 'tome', 'rare', 19, 'whetstone', 'Somebody has underlined the Thursdays. All of them, to the end of next year.'),
  unique('hatch_cover', 'Hatch Cover, Number Two', 'shield', 'rare', 19, 'threshold', 'In chalk, on the inside: fourteen off, one cat.'),
  unique('turn_of_rope', 'A Turn of Rope', 'ring', 'rare', 19, 'quarry', 'That is you made fast. Nobody has said what to.'),
  // What is mourned
  unique('long_condolence', 'The Long Condolence', 'staff', 'epic', 22, 'lantern', 'He leaned on it through four hundred of them, and never once asked who.'),
  unique('coffin_ballast', 'Ballast', 'mace', 'rare', 21, 'anvil', 'It lay six years in a good oak coffin. It was very well spoken of.'),
  unique('ribbon_by_the_yard', 'Black Ribbon, by the Yard', 'amulet', 'rare', 21, 'whetstone', 'The shop cuts it long now, to save you coming back.'),
  unique('borrowed_light', 'A Borrowed Light', 'orb', 'rare', 21, 'bellrope', 'He said he would bring it straight back. He was most particular about it.'),
  // What the weather brings
  unique('lee_shore', 'Lee Shore', 'bow', 'epic', 23, 'quarry', 'Bent out of a ship\'s rib. It still pulls a little towards the rocks.'),
  unique('gannets_bill', 'The Gannet\'s Bill', 'dagger', 'rare', 22, 'hail', 'It goes in folded, and opens on the way out.'),
  unique('veil_that_got_away', 'The Veil That Got Away', 'cloak', 'rare', 22, 'longroad', 'It came down two parishes over, on a goat. The goat was the happier of the two.', 'mantled/bone'),
  unique('letter_from_the_cliff', 'Letter Out of a Nest', 'charm', 'rare', 21, 'longroad', 'Dated last month. He has been dead for six years.'),
];

/** Who has what, for whoever writes the drop tables: each list has something in it for every class, and the suit takes a visit to all three. */
export const THURSDAY_FINDS = {
  skerrow_wreck: ['thursdays_best_hands', 'thursdays_best_feet', 'lusks_punctuality', 'hawsers_bollard', 'tide_table', 'hatch_cover', 'turn_of_rope'],
  skerrow_mourned: ['thursdays_best_shoulders', 'thursdays_best_chest', 'long_condolence', 'coffin_ballast', 'ribbon_by_the_yard', 'borrowed_light'],
  skerrow_weather: ['thursdays_best_head', 'thursdays_best_legs', 'lee_shore', 'gannets_bill', 'veil_that_got_away', 'letter_from_the_cliff'],
} as const;

/** Dawnreach, levels 19 to 24: a war that is over, and what everybody who lives by it would rather not have found on them. */
export const FAIR_COPY_SUITS = [
  suit({
    id: 'fair_copy', name: 'The Night Clerk\'s Fair Copy', armor: 'cloth', ilvl: 23, rarity: 'rare', profile: 'kiln', look: 'magister/midnight', text: 'Hold a sleeve up to the light and there is writing in it. It is always the same hand.',
    pieces: { head: 'Hat for Late Work', shoulders: 'Blotted Mantle', chest: ['The Fair Copy', 'epic'], hands: 'Ink to the Second Knuckle', legs: 'Trousers, Shiny From the Stool', feet: 'Slippers for the Night Post' },
  }),
];
export const FAIR_COPY_UNIQUES = [
  // Things with a receipt
  unique('larders_receipt', 'Larder\'s Receipt', 'axe', 'rare', 21, 'whetstone', 'He always gives one. Taken, with thanks, it says, and he leaves it in the door.'),
  unique('one_previous_owner', 'One Previous Owner', 'mail_feet', 'rare', 22, 'anvil', 'Nearly new. He did not get far in them.'),
  unique('vat_gloves', 'Blue to the Elbow', 'leather_hands', 'rare', 22, 'whetstone', 'It does not wash out. They have been washing it out of coats for three years.', 'scout/slate'),
  unique('good_forgery', 'A Good Forgery', 'ring', 'rare', 21, 'hail', 'Better made than the real one. That is how he was found out.'),
  // Things that came by post
  unique('return_to_sender', 'Return to Sender', 'bow', 'epic', 22, 'whetstone', 'Strung with what people tied their letters up in. There was a great deal of it.'),
  unique('second_delivery', 'Second Delivery', 'quiver', 'rare', 21, 'westwind', 'The first lot came back marked not known.'),
  unique('present_and_correct', 'Present and Correct', 'greatsword', 'rare', 20, 'quarry', 'It answers to its name at the evening count. Somebody has to.'),
  unique('kings_antler', 'The King\'s by Right', 'staff', 'rare', 22, 'lantern', 'The stag dropped it in the spring. The King has sent him a bill.'),
  unique('straw_greatcoat', 'Greatcoat, Stuffed', 'cloak', 'rare', 21, 'quarry', 'At dusk, from the coach, it has always looked like a man.', 'mantled/midnight'),
  unique('name_tape', 'Name Tape', 'charm', 'rare', 20, 'longroad', 'Red thread, small stitches. His mother did not trust the laundry.'),
  // What is left of the Ninth, and of those who know it
  unique('the_line_holds', 'The Line Holds', 'shield', 'epic', 25, 'threshold', 'They cry it at noon, every day. This is the part of it that did.'),
  unique('leave_pass', 'Leave, Granted', 'offblade', 'rare', 24, 'hail', 'The provost stamped one for everybody who asked. Nobody has asked twice.'),
  unique('the_roll', 'The Roll', 'tome', 'epic', 25, 'vigil', 'Every name has a tick, and beside the tick another, smaller, where somebody went back to be sure.'),
  unique('we_regret', 'We Regret To', 'amulet', 'rare', 24, 'quarry', 'That is as far as it goes. The pen has been put down very carefully.'),
  unique('relit', 'Put Out on Purpose', 'ember', 'rare', 23, 'westwind', 'Somebody wanted it dark. It has been lit again, and would like a word with them.'),
];

/** Who has what, for whoever writes the drop tables: each list has something in it for every class, and the suit takes a visit to all three. */
export const FAIR_COPY_FINDS = {
  dawnreach_receipts: ['fair_copy_hands', 'fair_copy_legs', 'larders_receipt', 'one_previous_owner', 'vat_gloves', 'good_forgery'],
  dawnreach_post: ['fair_copy_head', 'fair_copy_feet', 'return_to_sender', 'second_delivery', 'present_and_correct', 'kings_antler', 'straw_greatcoat', 'name_tape'],
  dawnreach_ninth: ['fair_copy_shoulders', 'fair_copy_chest', 'the_line_holds', 'leave_pass', 'the_roll', 'we_regret', 'relit'],
} as const;

/** The Highmarch, levels 21 to 26: two clans, one song, and what one has to wear to be remembered in it. The suit is mail for whoever would rather hit than be hit: until here there is none. */
export const VERSE_SUITS = [
  suit({
    id: 'verse_sixty_four', name: 'Armour for Verse Sixty-Four', armor: 'mail', ilvl: 25, rarity: 'rare', profile: 'quarry', look: 'banneret/bronze', text: 'Made to measure for a man who dies in it. He asked for a little more room in the shoulders.',
    pieces: { head: 'Helm for the Back Row', shoulders: 'Shoulders, as Sung', chest: ['Breastplate, as Paid For', 'epic'], hands: 'Gauntlets for Pointing', waist: 'Belt, Let Out for the Feast', legs: 'Greaves for Standing on Tables' },
  }),
];
export const VERSE_UNIQUES = [
  // Off the grass
  unique('and_another_thing', 'And Another Thing', 'maul', 'rare', 22, 'whetstone', 'It has never once been the one to stop.'),
  unique('ninth_cows_bell', 'The Ninth Cow\'s Bell', 'amulet', 'rare', 23, 'longroad', 'She has been stolen forty times. She has given up looking round.'),
  unique('point_disputed', 'One Point, Disputed', 'charm', 'rare', 22, 'longroad', 'Two hundred and fourteen to two hundred and thirteen. Or the other way about.'),
  unique('drovers_short_stick', 'Stick for Pointing at Sheep', 'wand', 'rare', 22, 'kiln', 'The sheep have never looked.'),
  unique('goats_shoulder', 'The Umpire\'s Goatskins', 'leather_shoulders', 'rare', 22, 'hail', 'Both clans say it was their goat. The goat said nothing, at some length.', 'scout/walnut'),
  // Out of the song
  unique('no_edges', 'No Edges', 'sword', 'rare', 25, 'anvil', 'There is a rule about edges. He had it sharpened by somebody who could not read.'),
  unique('ninety_nine', 'The Last Verse', 'greatsword', 'epic', 26, 'quarry', 'In the song he wins with it. The song was written first.'),
  unique('encore', 'Encore', 'staff', 'epic', 26, 'bellrope', 'They were lying so comfortably.'),
  unique('said_twice', 'Ring, Said Twice', 'ring', 'rare', 25, 'westwind', 'It is a good ring. It is a good ring.'),
  unique('cow_for_a_mention', 'A Cow for a Mention', 'cloak', 'rare', 25, 'westwind', 'Two for a deed, three to die in it. He could only stretch to the one.', 'furred/wine'),
  // Down from the top
  unique('updraught', 'Updraught', 'bow', 'epic', 27, 'hail', 'It lifts a little when nobody is holding it.'),
  unique('somebodys_helmet', 'Somebody\'s Good Helmet', 'leather_head', 'rare', 26, 'quarry', 'Lined with moss. The egg was not in the way, so it was left.', 'stalker/bronze'),
  unique('forty_guests', 'Small Rock for Forty Guests', 'mace', 'rare', 26, 'anvil', 'There were thirty-eight. That is what the rock was about.'),
  unique('it_was_the_left_boot', 'It Was the Left Boot', 'shield', 'epic', 27, 'cairn', 'An ogre carved it, so it was.'),
  unique('weather_from_the_top', 'Weather From the Top', 'orb', 'rare', 26, 'kiln', 'Nobody believes where it was got. It is raining in there.'),
  unique('pinch_of_salt', 'A Pinch of Salt', 'amulet', 'rare', 26, 'whetstone', 'Somebody was sent down for it. It was only ever meant to be a short errand.'),
];

/** Who has what, for whoever writes the drop tables: each list has something in it for every class, and the suit takes a visit to all three. */
export const VERSE_FINDS = {
  highmarch_grass: ['verse_sixty_four_waist', 'verse_sixty_four_hands', 'and_another_thing', 'ninth_cows_bell', 'point_disputed', 'drovers_short_stick', 'goats_shoulder'],
  highmarch_song: ['verse_sixty_four_head', 'verse_sixty_four_legs', 'no_edges', 'ninety_nine', 'encore', 'said_twice', 'cow_for_a_mention'],
  highmarch_top: ['verse_sixty_four_shoulders', 'verse_sixty_four_chest', 'updraught', 'somebodys_helmet', 'forty_guests', 'it_was_the_left_boot', 'weather_from_the_top', 'pinch_of_salt'],
} as const;

/** The Pale Waste, levels 38 to 42: a dinner that has lasted nine hundred years, what was left on the hooks beside it, and what has been delivered since. The suit is cloth for whoever keeps others standing, which the people it belonged to did for a living. */
export const STEPPED_SUITS = [
  suit({
    id: 'just_stepped_out', name: 'Just Stepped Out', armor: 'cloth', ilvl: 41, rarity: 'rare', profile: 'lantern', look: 'runeweave/frost', text: 'Forty-one of them were only going to be a minute. This is what they took off first.',
    pieces: { head: 'Indoor Cap, Left on the Hook', shoulders: 'Tippet, Over the Chair', chest: ['Livery, One Arm Inside Out', 'epic'], hands: 'White Gloves, Laid on the Tray', waist: 'Apron, Folded, Back Directly', feet: 'Indoor Shoes, Side by Side' },
  }),
];
export const STEPPED_UNIQUES = [
  // At the door: whoever kept it, whoever got in by it, and what brought them
  unique('who_goes_there', 'Who Goes There', 'sword', 'rare', 40, 'anvil', 'It has asked every evening for nine hundred years. Nobody has told it that it may stop.', 'sword_runed/frost'),
  unique('strung_at_four', 'Strung at Four O\'Clock', 'bow', 'epic', 41, 'whetstone', 'They went on at four and were to be relieved at eight. It has been under some tension.', 'bow_runed/frost'),
  unique('somebody_elses_card', 'Somebody Else\'s Place Card', 'charm', 'rare', 39, 'longroad', 'He has rubbed out the name and written his own. It is a worse seat than the one he had.', 'jewel/silver'),
  unique('carriage_rug', 'Carriage Rug, Put Aside', 'cloak', 'rare', 40, 'westwind', 'It was over her knees. She only got out to look.', 'furred/midnight'),
  unique('coachmans_whip', 'Coachman\'s Whip, Never Used', 'wand', 'rare', 39, 'kiln', 'He used to talk to the horses instead. They are still in front, and still listening.', 'wand_runed/frost'),
  // In the trade, and by delivery
  unique('pot_of_glue', 'Pot of Glue, Set', 'maul', 'epic', 42, 'quarry', 'It was left overnight with the stick in it. That is now the handle.', 'maul_runed/frost'),
  unique('not_using_it', 'They Were Not Using It', 'ring', 'rare', 40, 'whetstone', 'It came off quite easily. He has mentioned that several times.', 'jewel/gold'),
  unique('sample_of_snow', 'Sample, Not for Sale', 'orb', 'rare', 41, 'kiln', 'It goes on snowing in there. It is sent to customers who cannot decide how much.', 'orb_runed/frost'),
  unique('shutter_five_past', 'The Shutter, Five Past Eight', 'shield', 'rare', 41, 'threshold', 'At eight the snow was over the windowsill. Somebody still thought that this would be the answer.', 'shield_runed/frost'),
  unique('kings_dogs_lead', 'Lead for the King\'s Dog', 'leather_waist', 'rare', 41, 'hail', 'He was only being taken round the yard. There is some sleeve still in the loop.', 'scaled/frost'),
  // On the roof, over the table
  unique('unaccustomed', 'Unaccustomed as I Am', 'staff', 'epic', 42, 'bellrope', 'It is in eleven parts. There is a joke in the ninth, and four hundred people have been waiting for it.', 'staff_runed/frost'),
  unique('be_upstanding', 'Pray Be Upstanding', 'mace', 'rare', 42, 'cairn', 'He brings it down once, and everybody rises. They were standing already.', 'mace_runed/frost'),
  unique('all_one_number', 'All One Number', 'amulet', 'rare', 42, 'westwind', 'What is owed, in walrus teeth. It goes twice round the neck, and then one has to hold the rest.', 'jewel/frost'),
  unique('scissors_for_snowflakes', 'Small Scissors for Snowflakes', 'dagger', 'rare', 42, 'whetstone', 'He used to cut them out for a child who was ill. One of them came out as a cat.', 'dagger_runed/frost'),
  unique('quills_on_the_chair', 'Quills, Left on the Good Chair', 'quiver', 'epic', 42, 'hail', 'She leaves them where somebody is about to sit down. She has been very patient.', 'quiver_runed/frost'),
  unique('menu_with_a_horse', 'Menu, With a Horse on the Back', 'charm', 'rare', 42, 'vigil', 'It has five legs. One of them is the tail.', 'jewel/bronze'),
];

/** Who has what, for whoever writes the drop tables: each list has something in it for every class, and the suit takes a visit to all three. */
export const STEPPED_FINDS = {
  palewaste_door: ['just_stepped_out_shoulders', 'just_stepped_out_feet', 'who_goes_there', 'strung_at_four', 'somebody_elses_card', 'carriage_rug', 'coachmans_whip'],
  palewaste_trade: ['just_stepped_out_hands', 'just_stepped_out_waist', 'pot_of_glue', 'not_using_it', 'sample_of_snow', 'shutter_five_past', 'kings_dogs_lead'],
  palewaste_roof: ['just_stepped_out_head', 'just_stepped_out_chest', 'unaccustomed', 'be_upstanding', 'all_one_number', 'scissors_for_snowflakes', 'quills_on_the_chair', 'menu_with_a_horse'],
} as const;

/** Stormcrown, levels 43 to 47: people who stand where the lightning comes down so that it does not come down on somebody else, a queue, a drought, and what the beasts have picked up. The suit is mail for whoever stands in front, because that is what the ridge is. */
export const HOURS_SUITS = [
  suit({
    id: 'four_hours_on', name: 'Four Hours On', armor: 'mail', ilvl: 46, rarity: 'rare', profile: 'cairn', look: 'kingsguard/storm', text: 'Everything that ever hit it was meant for somebody else. They have not been told.',
    pieces: { head: 'Helm, Struck Nine Times', shoulders: 'Shoulders for the End Rod', chest: ['Breastplate, Wooden Buttons', 'epic'], hands: 'Gauntlets, Run Together Slightly', legs: 'Greaves, Knees Not Locked', feet: 'Boots, Both Still On' },
  }),
];
export const HOURS_UNIQUES = [
  // Whoever has been kept waiting
  unique('you_at_the_back', 'You, at the Back', 'wand', 'rare', 45, 'westwind', 'It is a pointer. It has not moved off you since you picked it up.', 'wand_exalted/storm'),
  unique('hand_up_to_knock', 'A Hand Up to Knock', 'mace', 'rare', 44, 'anvil', 'It has been up for thirty years. Its owner did not like to go first.', 'mace_exalted/frost'),
  unique('flag_not_planted', 'Flag, Nearly Planted', 'cloak', 'rare', 45, 'quarry', 'It was carried to within forty feet of where it was going.', 'bannered/crimson'),
  unique('fine_for_saturday', 'Fine for Saturday', 'ember', 'rare', 44, 'whetstone', 'An entire street had asked for it. It went to the wrong street.', 'jewel/dawn'),
  unique('forty_panes', 'Forty Panes of Glass', 'quiver', 'rare', 45, 'hail', 'There were forty-one. Each has a number on it, and he can tell you which one is missing.', 'quiver_exalted/frost'),
  // Too much of it, and none at all
  unique('big_as_your_head', 'One as Big as Your Head', 'maul', 'epic', 46, 'quarry', 'She means it kindly. She has brought enough for everybody.', 'maul_exalted/frost'),
  unique('rain_as_promised', 'Rain, as Promised', 'bow', 'epic', 46, 'whetstone', 'He told four hundred people that it was on its way. He was looking up when he said it.', 'bow_exalted/storm'),
  unique('one_cup', 'One Cup', 'orb', 'rare', 45, 'lantern', 'Five young clouds, wrung out. Somebody would have to drink it on the way home.', 'orb_exalted/tide'),
  unique('lid_of_a_dry_barrel', 'Lid of a Dry Barrel', 'shield', 'rare', 46, 'threshold', 'It has never had anything under it. They kept it on all the same, against evaporation.', 'shield_exalted/dawn'),
  unique('here_a_minute_ago', 'It Was Here a Minute Ago', 'ring', 'rare', 45, 'hail', 'You have had it on the whole time.', 'jewel/silver'),
  // Off the top
  unique('and_on_a_saturday', 'And on a Saturday', 'staff', 'epic', 47, 'kiln', 'Seventy years of what is said at windows, stuck together. Do not agree with it.', 'staff_exalted/gloam'),
  unique('the_thin_book', 'The Thin Book', 'tome', 'rare', 47, 'vigil', 'The thick one is for going up. This is for coming down, and it has mostly egg in it.', 'tome_exalted/storm'),
  unique('what_the_nest_had_in', 'What the Nest Was Lined With', 'leather', 'epic', 47, 'hail', 'Two sheep, a tent, and a good part of a climber. The coat part. One hopes.', 'wyrmhide/storm'),
  unique('weathervane_some_roof', 'Weathervane, With Some Roof', 'greataxe', 'rare', 46, 'quarry', 'It still swings round to point at the house. They would like it back.', 'greataxe_exalted/storm'),
  unique('bell_a_finger_wider', 'Bell, a Finger Wider', 'amulet', 'rare', 46, 'westwind', 'One was ordered every spring, for a boy. Whoever sent the size was guessing.', 'jewel/bronze'),
  unique('the_other_shoe', 'The Other Shoe', 'charm', 'rare', 46, 'longroad', 'It was bought for a wedding. People below have been waiting for it to drop ever since.', 'jewel/silver'),
];

/** Who has what, for whoever writes the drop tables: each list has something in it for every class, and the suit takes a visit to all three. */
export const HOURS_FINDS = {
  stormcrown_waiting: ['four_hours_on_hands', 'four_hours_on_feet', 'you_at_the_back', 'hand_up_to_knock', 'flag_not_planted', 'fine_for_saturday', 'forty_panes'],
  stormcrown_weather: ['four_hours_on_head', 'four_hours_on_legs', 'big_as_your_head', 'rain_as_promised', 'one_cup', 'lid_of_a_dry_barrel', 'here_a_minute_ago'],
  stormcrown_top: ['four_hours_on_shoulders', 'four_hours_on_chest', 'and_on_a_saturday', 'the_thin_book', 'what_the_nest_had_in', 'weathervane_some_roof', 'bell_a_finger_wider', 'the_other_shoe'],
} as const;

export const NAMED_SUITS = [...THURSDAY_SUITS, ...FAIR_COPY_SUITS, ...VERSE_SUITS, ...STEPPED_SUITS, ...HOURS_SUITS];
export const NAMED_UNIQUES = [...THURSDAY_UNIQUES, ...FAIR_COPY_UNIQUES, ...VERSE_UNIQUES, ...STEPPED_UNIQUES, ...HOURS_UNIQUES];
export const NAMED_FINDS = { ...THURSDAY_FINDS, ...FAIR_COPY_FINDS, ...VERSE_FINDS, ...STEPPED_FINDS, ...HOURS_FINDS } as const;
