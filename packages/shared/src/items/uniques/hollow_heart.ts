import { suit, unique } from './make.ts';

/** The Hollow Heart, levels 19 and 20. A suit for each armour class, what the Company left lying, and what was there before it. */
export const HEART_SUITS = [
  suit({
    id: 'heart_lamplighter', name: 'The Lamplighter\'s Best', armor: 'cloth', ilvl: 22, rarity: 'rare', profile: 'vigil', look: 'vestment/bone', text: 'Paid for by the Fairlight Company. It has never been near a lamp.',
    pieces: { head: 'Lamplighter\'s Hood', shoulders: ['Lamplighter\'s Mantle', 'epic'], chest: ['Lamplighter\'s Long Coat', 'epic'], hands: 'Lamplighter\'s Gloves', waist: 'Lamplighter\'s Cord', legs: 'Lamplighter\'s Leggings', feet: 'Lamplighter\'s Slippers' },
  }),
  suit({
    id: 'heart_bark', name: 'Asked and Answered', armor: 'leather', ilvl: 22, rarity: 'rare', profile: 'westwind', look: 'trapper/moss', text: 'Cut from what had fallen. Somebody asked first, and waited for the answer.',
    pieces: { head: 'Hood of Asking', shoulders: ['Shoulders of Asking', 'epic'], chest: ['Jerkin of Asking', 'epic'], hands: 'Gloves of Asking', waist: 'Belt of Asking', legs: 'Leggings of Asking', feet: 'Boots of Asking' },
  }),
  suit({
    id: 'heart_ring', name: 'Three Hundred Rings', armor: 'mail', ilvl: 22, rarity: 'rare', profile: 'cairn', look: 'wardmail/verdigris', text: 'One for every year. Four of them, near the edge, are very thin.',
    pieces: { head: 'Helm of the Dry Year', shoulders: ['Pauldrons of the Wet Year', 'epic'], chest: ['Hauberk of Three Hundred Years', 'epic'], hands: 'Gauntlets of the Late Frost', waist: 'Girdle of the Black Ring', legs: 'Chausses of the Long Summer', feet: 'Sabatons of the First Year' },
  }),
];
export const HEART_UNIQUES = [
  unique('company_button', 'Company Button', 'charm', 'rare', 20, 'longroad', 'Brass, with a lamp on it. They dock you a penny if you lose it.'),
  unique('midge_bead', 'Midge in Amber', 'amulet', 'rare', 20, 'lantern', 'It was on its way somewhere.'),
  unique('chalked_ring', 'The Year Without a Summer', 'ring', 'rare', 20, 'bellrope', 'Turned from a single ring of the tree. It is colder on the inside.'),
  unique('tap_key', 'Key to the Mains', 'mace', 'rare', 20, 'quarry', 'Four sides, for four taps. The fifth thing it fits is a head.'),
  unique('rule_one', 'Rule One', 'wand', 'rare', 20, 'kiln', 'No naked flame past this board.'),
  unique('hose_quiver', 'A Yard of Company Hose', 'quiver', 'rare', 20, 'hail', 'Stopped at one end. It still smells of the good stuff.'),
  unique('slow_drop', 'The Slow Drop', 'ember', 'rare', 20, 'lantern', 'It has been falling for a hundred and twelve years. Do not hurry it.'),
  unique('ladle', 'The Taster\'s Ladle', 'axe', 'rare', 20, 'whetstone', 'Rule two is about him.'),
  unique('borers_bow', 'Bored Straight Through', 'bow', 'rare', 21, 'whetstone', 'Look down one of the holes. Now look down the next.'),
  unique('withy_cloak', 'Withy Cloak', 'cloak', 'rare', 21, 'westwind', 'Woven while it was still growing. It lets out a seam every spring.', 'mantled/bone'),
  unique('served_notice', 'Notice, Duly Served', 'charm', 'rare', 21, 'hail', 'A twig, bent double. You know what it says.'),
  unique('stirring_pole', 'What They Stirred It With', 'staff', 'rare', 20, 'kiln', 'The last yard of it is amber. So is what is left of a glove.'),
  unique('brace_and_bit', 'Brace and Bit', 'greataxe', 'epic', 21, 'kiln', 'As long as he was. It goes in slowly, and it goes on going in.'),
  unique('minute_hand', 'The Minute Hand', 'greataxe', 'epic', 21, 'whetstone', 'It is always a little later than you think.'),
  unique('twelfth_stroke', 'The Twelfth Stroke', 'ember', 'epic', 21, 'kiln', 'Eleven are for everybody.'),
  unique('door_plank', 'The Inside of the Door', 'shield', 'epic', 21, 'threshold', 'Worn smooth at two heights, by two backs.', 'shield_door/verdigris'),
  unique('what_was_owed', 'What Was Owed', 'ring', 'epic', 22, 'lantern', 'It was offered back. Nobody has been able to say who should take it.'),
  unique('heartwood_staff', 'Heartwood', 'staff', 'epic', 22, 'lantern', 'There was a piece left, about as long as a staff. It gave it to you. You did ask.'),
  unique('last_lamp', 'The Lamp in the Window', 'amulet', 'epic', 22, 'vigil', 'It is not for anybody. That is the whole of what they remember.'),
  unique('unlit_blade', 'Unlit', 'axe', 'epic', 22, 'whetstone', 'You will not see the edge. You will see where it has been.'),
];
