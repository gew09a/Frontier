import { suit, unique } from './make.ts';

/** Griffon Shaft, levels 24 and 25. A suit for each armour class, what a pit needs and what it loses, and what was up there before it. */
export const SHAFT_SUITS = [
  suit({
    id: 'shaft_chalk', name: 'The Old Men\'s Whites', armor: 'cloth', ilvl: 28, rarity: 'rare', profile: 'lantern', look: 'vestment/ash', text: 'Chalk does not wash out. After two hundred years one stops trying, and calls it a colour.',
    pieces: { head: 'Chalk Hood', shoulders: ['Chalk Mantle', 'epic'], chest: ['Chalk Smock', 'epic'], hands: 'Chalk Mitts', waist: 'Chalk Line', legs: 'Chalk Breeches', feet: 'Chalk Clogs' },
  }),
  suit({
    id: 'shaft_skarn', name: 'Skarn Working Leathers', armor: 'leather', ilvl: 28, rarity: 'rare', profile: 'whetstone', look: 'scout/umber', text: 'Every seam sewn twice. They are not in the song, and their knees are dry.',
    pieces: { head: 'Skarn Cap', shoulders: ['Skarn Yoke', 'epic'], chest: ['Skarn Jerkin', 'epic'], hands: 'Skarn Palms', waist: 'Skarn Tool-Belt', legs: 'Skarn Knee-Leathers', feet: 'Skarn Boots' },
  }),
  suit({
    id: 'shaft_iron', name: 'Cage Iron', armor: 'mail', ilvl: 28, rarity: 'rare', profile: 'threshold', look: 'footman/rust', text: 'Made up from an old cage. It has carried forty people twice a day, and it will carry you.',
    pieces: { head: 'Cage-Iron Helm', shoulders: ['Cage-Iron Spaulders', 'epic'], chest: ['Cage-Iron Coat', 'epic'], hands: 'Cage-Iron Gauntlets', waist: 'Cage-Iron Belt', legs: 'Cage-Iron Greaves', feet: 'Cage-Iron Boots' },
  }),
];
export const SHAFT_UNIQUES = [
  unique('pit_tally', 'Pit Tally', 'charm', 'rare', 26, 'longroad', 'Brass, with a hole in it. As long as it hangs on the right hook, somebody is waiting for you.'),
  unique('snap_tin', 'Snap Tin', 'ember', 'rare', 26, 'cairn', 'Half a pasty, eleven weeks old. The burrowkin had left it, out of respect.'),
  unique('cage_ring', 'Ring off the Cage', 'ring', 'rare', 26, 'bellrope', 'It held the chain that held the cage that held forty people. It has never been asked how it is.'),
  unique('winch_hook', 'The Hook off the Winch', 'axe', 'rare', 26, 'quarry', 'It comes round again.'),
  unique('brake_shoe', 'Brake Shoe', 'mace', 'rare', 26, 'anvil', 'For stopping something heavy that does not want to stop.'),
  unique('one_hat', 'One Hat', 'amulet', 'rare', 26, 'whetstone', 'Two people have worn it for four years, one at a time, and nobody noticed but the kettle.'),
  unique('short_fuse', 'A Short One', 'wand', 'rare', 26, 'kiln', 'There used to be more of it.'),
  unique('thieves_prop', 'A Good Prop, Stolen', 'staff', 'rare', 26, 'cairn', 'Knock on it. It rings. Somebody\'s roof is sulking because of this.'),
  unique('soft_prop', 'A Prop Gone Soft', 'greataxe', 'rare', 27, 'anvil', 'It says "tock". Somebody has put an edge on it, so that it should be good for something.'),
  unique('yellow_quiver', 'Yellow Pinions', 'quiver', 'rare', 27, 'westwind', 'Each of them is as long as your arm. The colour is exactly right for a canary.'),
  unique('night_cloth', 'The Night Cloth', 'cloak', 'rare', 27, 'vigil', 'Tarpaulin, with a brass ring in each corner. Under it, it is always bedtime.', 'mantled/umber'),
  unique('small_cage_charm', 'Door of a Small Cage', 'charm', 'rare', 27, 'vigil', 'It was never shut.'),
  unique('three_bells', 'Three Bells', 'mace', 'epic', 27, 'bellrope', 'Men riding. It says it every time it hits something.', 'mace_bell/umber'),
  unique('eleven_weeks', 'Eleven Weeks', 'greataxe', 'epic', 27, 'quarry', 'It has been waiting for somebody to pick it up.'),
  unique('ore_pass', 'The Ore Pass Door', 'shield', 'epic', 27, 'threshold', 'Eleven weeks leaned against it from the other side.', 'shield_door/rust'),
  unique('high_c', 'High C', 'staff', 'epic', 27, 'hail', 'Every glass in the house knows it is there.'),
  unique('shoulder_worn', 'Worn at Shoulder Height', 'shield', 'epic', 27, 'vigil', 'Five foot three. One can still feel where he put his weight.', 'shield_door/umber'),
  unique('top_feather', 'Top Wing Feather', 'axe', 'epic', 28, 'westwind', 'As long as a door, and it has an edge. The next man might not have a hay cart.'),
  unique('galebow', 'The Galebow', 'bow', 'epic', 28, 'hail', 'It hums when there is weather coming. There is always weather coming.'),
  unique('ninth_egg', 'The Ninth One\'s Shell', 'ring', 'epic', 28, 'lantern', 'A ring of shell, still warm on one side. Somebody has it under his coat, and it has hatched, and he does not know what to say.'),
  unique('both_halls', 'Both Halls, From Above', 'amulet', 'epic', 28, 'longroad', 'You were up there for four seconds. They looked like two bits of cheese that somebody was fighting over.'),
];
