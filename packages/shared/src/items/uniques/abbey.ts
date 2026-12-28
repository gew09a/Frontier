import { suit, unique } from './make.ts';

/** The Drowned Abbey, levels 10 to 14. A suit for each armour class; the last of its dead holds the better half. */
export const ABBEY_SUITS = [
  suit({
    id: 'abbey_choir', name: 'Vestments of the Drowned Choir', armor: 'cloth', ilvl: 15, rarity: 'rare', profile: 'lantern', look: 'abbey_choir/tide', text: 'They were still singing when the water reached the gallery.',
    pieces: { head: 'Drowned Chorister\'s Hood', shoulders: ['Drowned Precentor\'s Mantle', 'epic'], chest: ['Drowned Precentor\'s Robe', 'epic'], hands: 'Drowned Chorister\'s Gloves', waist: 'Drowned Chorister\'s Cord', legs: 'Drowned Chorister\'s Leggings', feet: 'Drowned Chorister\'s Shoes' },
  }),
  suit({
    id: 'abbey_eel', name: 'The Eelcatcher\'s Skins', armor: 'leather', ilvl: 15, rarity: 'rare', profile: 'whetstone', look: 'abbey_eel/tide', text: 'It never quite dries. You stop minding, and that is worse.',
    pieces: { head: 'Eelcatcher\'s Hood', shoulders: ['Eelcatcher\'s Fins', 'epic'], chest: ['Eelcatcher\'s Second Skin', 'epic'], hands: 'Eelcatcher\'s Grips', waist: 'Eelcatcher\'s Line', legs: 'Eelcatcher\'s Waders', feet: 'Eelcatcher\'s Boots' },
  }),
  suit({
    id: 'abbey_warden', name: 'Mail of the Last Watch', armor: 'mail', ilvl: 15, rarity: 'rare', profile: 'threshold', look: 'abbey_warden/verdigris', text: 'Nobody ever told them they were relieved.',
    pieces: { head: 'Last Watch Helm', shoulders: ['Last Watch Pauldrons', 'epic'], chest: ['Last Watch Hauberk', 'epic'], hands: 'Last Watch Gauntlets', waist: 'Last Watch Lantern-Belt', legs: 'Last Watch Chausses', feet: 'Last Watch Sabatons' },
  }),
];
export const ABBEY_UNIQUES = [
  unique('verger_key', 'The Verger\'s Key', 'charm', 'rare', 13, 'cairn', 'Every door in the abbey, and one that is not in the abbey.'),
  unique('cold_votive', 'Cold Votive', 'ember', 'rare', 13, 'kiln', 'Burns under water. It had the time to learn.'),
  unique('penitent_drape', 'Penitent\'s Drape', 'cloak', 'rare', 13, 'quarry', 'Sewn with pebbles, so that it would hold him down.', 'mantled/teal'),
  unique('gull_ring', 'Gullbone Ring', 'ring', 'rare', 13, 'westwind', 'Light. It wants to be let go of at the edge of things.'),
  unique('drowned_rosary', 'Tide-Counter\'s Beads', 'amulet', 'rare', 13, 'bellrope', 'Fifty-nine beads. The sixtieth is you.'),
  unique('bilge_axe', 'Sluicebreaker', 'greataxe', 'rare', 14, 'kiln', 'The abbot had it hung by the sluice, for emergencies. The abbot was not a quick man.'),
  unique('sexton_spade', 'The Sexton\'s Edge', 'axe', 'rare', 14, 'whetstone', 'Started out as a spade. So did he.'),
  unique('cantor_wand', 'The Cantor\'s Finger', 'wand', 'rare', 14, 'westwind', 'It still beats time.'),
  unique('reed_quiver', 'Reedcutter\'s Bundle', 'quiver', 'rare', 14, 'quarry', 'Dry reeds. You will not find any others for a mile.'),
  unique('bung_hammer', 'The Bung Hammer', 'mace', 'rare', 15, 'quarry', 'For opening casks. He had stopped telling the difference.'),
  unique('stave_bow', 'Barrel-Stave Bow', 'bow', 'rare', 15, 'quarry', 'Bent by forty years of holding back stout. It has not forgiven anybody.'),
  unique('tapsters_staff', 'The Tapster\'s Dipstick', 'staff', 'rare', 15, 'kiln', 'There are marks on it. The last one is above the door.'),
  unique('cellar_key', 'Cellar Key, Never Returned', 'charm', 'rare', 15, 'longroad', 'He signed for it. It says so in the book.'),
  unique('inkwell', 'Inkwell on a Chain', 'amulet', 'rare', 14, 'hail', 'The chain is so that nobody walks off with it.'),
  unique('orla_token', 'Pilgrim\'s Token of Saint Orla', 'charm', 'rare', 14, 'lantern', 'Good for one crossing. It does not say in which direction.'),
  unique('orla_shoes', 'Orla\'s Second-Best Shoes', 'ring', 'epic', 14, 'westwind', 'A pair of very small silver shoes on a band. The best ones are at the bottom of the ford, with her.'),
  unique('the_rest', 'The Rest', 'charm', 'rare', 16, 'bellrope', 'A page of music. One bar of it is empty, and in the margin somebody has drawn a goat.'),
  unique('compline', 'Compline', 'mace', 'epic', 16, 'anvil', 'The tongue of the great bell. It has one word left.', 'mace_bell/verdigris'),
  unique('drowned_shepherd', 'The Drowned Shepherd', 'staff', 'epic', 16, 'lantern', 'The lamp in the crook went out last. After everything else.', 'staff_crozier/tide'),
  unique('tidewrack', 'Tidewrack', 'bow', 'epic', 16, 'westwind', 'Hums before a storm, and will not be talked out of it.', 'bow_driftwood/bone'),
  unique('sanctuary_door', 'Sanctuary', 'shield', 'epic', 16, 'threshold', 'Everybody on the right side of it lived. It was only ever wide enough for a few.', 'shield_door/verdigris'),
  unique('wet_psalter', 'The Wet Psalter', 'tome', 'epic', 16, 'bellrope', 'Turn a page and the water turns with it.', 'tome_psalter/tide'),
];
