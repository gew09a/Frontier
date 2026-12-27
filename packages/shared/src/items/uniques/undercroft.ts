import { suit, unique } from './make.ts';

/** The Old Undercroft, levels 21 to 24. A suit for each armour class, what the Society wears and carries, and what has been handed in. */
export const UNDERCROFT_SUITS = [
  suit({
    id: 'under_evening', name: 'Evening Dress', armor: 'cloth', ilvl: 25, rarity: 'rare', profile: 'lantern', look: 'vestment/soot', text: 'There is a ticket in the pocket. The number has been rubbed out.',
    pieces: { head: 'Evening Hood', shoulders: ['Evening Cape', 'epic'], chest: ['Evening Gown', 'epic'], hands: 'Evening Gloves', waist: 'Evening Sash', legs: 'Evening Hose', feet: 'Evening Slippers' },
  }),
  suit({
    id: 'under_usher', name: 'The Usher\'s Livery', armor: 'leather', ilvl: 25, rarity: 'rare', profile: 'whetstone', look: 'scout/soot', text: 'Cut so that one does not notice him until he is standing there.',
    pieces: { head: 'Usher\'s Cap', shoulders: ['Usher\'s Epaulettes', 'epic'], chest: ['Usher\'s Tailcoat', 'epic'], hands: 'Usher\'s Kid Gloves', waist: 'Usher\'s Key-Belt', legs: 'Usher\'s Breeches', feet: 'Usher\'s Soft Soles' },
  }),
  suit({
    id: 'under_ninth', name: 'Mail of the Ninth, Handed In', armor: 'mail', ilvl: 25, rarity: 'rare', profile: 'threshold', look: 'footman/iron', text: 'Somebody came home in it, and somebody asked him to leave it at the door.',
    pieces: { head: 'Helm, Handed In', shoulders: ['Pauldrons, Handed In', 'epic'], chest: ['Hauberk, Handed In', 'epic'], hands: 'Gauntlets, Handed In', waist: 'Belt, Handed In', legs: 'Chausses, Handed In', feet: 'Boots, Handed In' },
  }),
];
export const UNDERCROFT_UNIQUES = [
  unique('cloak_ticket', 'Cloakroom Ticket', 'charm', 'rare', 23, 'longroad', 'Admit one. It does not say to what.'),
  unique('moth_lamp', 'A Lamp for Moths', 'ember', 'rare', 23, 'lantern', '"The moths," says the tag. "He would leave the window open."'),
  unique('napkin_ring', 'Napkin Ring', 'ring', 'rare', 23, 'bellrope', 'Nine of them, all engraved with the same name.'),
  unique('hatpin', 'Miss Pym\'s Hatpin', 'wand', 'rare', 23, 'whetstone', 'She has never been seen in a hat.'),
  unique('forty_one', 'Hook Forty-One', 'axe', 'rare', 23, 'quarry', 'Something of hers hung on it once. She has forgotten what, and it was expensive.'),
  unique('brolly', 'Umbrella, Unclaimed', 'staff', 'rare', 23, 'hail', 'It will rain. It has been told.'),
  unique('coat_of_nobody', 'Nobody\'s Good Coat', 'cloak', 'rare', 23, 'cairn', 'Warm. It smells of a house you do not know.', 'mantled/teal'),
  unique('show_of_hands', 'A Show of Hands', 'mace', 'rare', 23, 'quarry', 'One hand, in brass, raised. It is not clear whether it is for or against.'),
  unique('ring_of_nine', 'Nine Keys', 'amulet', 'rare', 23, 'threshold', 'They all fit the same lock. It was thought safer.'),
  unique('trimmers_bow', 'The Trimmer\'s Bow', 'bow', 'rare', 24, 'hail', 'Strung with wick. It hums a little before it goes out.'),
  unique('brass_quiver', 'Lamp Chimney', 'quiver', 'rare', 24, 'quarry', 'Blackened on the inside. By what, the tag does not say.'),
  unique('paper_mask', 'Paper Mask', 'charm', 'rare', 24, 'cairn', 'Folded out of the minutes. If you hold it to the light you can read who was there.'),
  unique('wick_shears', 'Lucan Sear\'s Shears', 'axe', 'epic', 24, 'kiln', 'Nine thousand. He kept count, because somebody ought to.'),
  unique('ninth_voice', 'The Ninth Voice', 'wand', 'epic', 24, 'westwind', 'It was always half a beat behind the others. Nobody had ever remarked on it.'),
  unique('minute_axe', 'Struck From the Record', 'greataxe', 'epic', 24, 'whetstone', 'The edge is as thin as a page.'),
  unique('whole_row', 'End Panel', 'shield', 'epic', 24, 'threshold', 'Row nine, shelf four. It stood in front of forty people who would rather not.', 'shield_door/verdigris'),
  unique('the_gavel', 'The Gavel', 'mace', 'epic', 25, 'anvil', 'Three knocks, and it did not happen.', 'mace_bell/verdigris'),
  unique('casting_vote', 'The Casting Vote', 'ring', 'epic', 25, 'lantern', 'It has only ever been used once. He cannot think what for.'),
  unique('nobodys_mask', 'The Chairman\'s Face', 'amulet', 'epic', 25, 'vigil', 'There was another one under it.'),
  unique('window_open', 'With the Window Open', 'staff', 'epic', 25, 'vigil', 'He was eleven before he would sleep like that. It is a great thing to know about somebody.'),
];
