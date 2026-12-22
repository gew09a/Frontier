import { suit, unique } from './make.ts';

/** The high country, levels 28 to 50: three suits for each of four lands, and a handful of things people tell stories about. */
export const FAR_SUITS = [
  // ── The Sunscar ──
  suit({
    id: 'sandveil', name: 'Linens of the Buried Court', armor: 'cloth', ilvl: 36, rarity: 'rare', profile: 'whetstone', look: 'sandveil/sand', text: 'Folded for the journey. The journey turned out to be down.',
    pieces: { head: 'Mask of the Buried Court', shoulders: 'Collar of the Buried Court', chest: 'Robe of the Buried Court', hands: 'Wraps of the Buried Court', legs: 'Kilt of the Buried Court' },
  }),
  suit({
    id: 'dunestrider', name: 'Scorpionmonger\'s Trade', armor: 'leather', ilvl: 36, rarity: 'rare', profile: 'hail', look: 'dunestrider/sand', text: 'He sold them by weight. The big one bought him.',
    pieces: { head: 'Scorpionmonger\'s Wrap', shoulders: 'Scorpionmonger\'s Plates', chest: 'Scorpionmonger\'s Harness', hands: 'Scorpionmonger\'s Pincers', legs: 'Scorpionmonger\'s Leggings' },
  }),
  suit({
    id: 'sunforged', name: 'The Noon Guard', armor: 'mail', ilvl: 36, rarity: 'rare', profile: 'cairn', look: 'sunforged/bronze', text: 'They cast no shadows. They were chosen for it.',
    pieces: { head: 'Noon Guard Helm', shoulders: 'Noon Guard Pauldrons', chest: 'Noon Guard Lamellar', hands: 'Noon Guard Gauntlets', legs: 'Noon Guard Chausses' },
  }),
  // ── The Gloam and the Pale Waste ──
  suit({
    id: 'gloamshroud', name: 'What the Dark Left', armor: 'cloth', ilvl: 43, rarity: 'epic', profile: 'vigil', look: 'gloamshroud/gloam', text: 'Hold it up to a lamp. The lamp will not like it.',
    pieces: { head: 'Hood of Last Light', shoulders: 'Mantle of Last Light', chest: 'Shroud of Last Light', hands: 'Fingers of Last Light', legs: 'Leggings of Last Light' },
  }),
  suit({
    id: 'gloamstalker', name: 'The Leafless Hunt', armor: 'leather', ilvl: 43, rarity: 'epic', profile: 'westwind', look: 'gloamstalker/gloam', text: 'It creaks when something looks at you.',
    pieces: { head: 'Leafless Antlers', shoulders: 'Leafless Boughs', chest: 'Leafless Bark', hands: 'Leafless Twigs', legs: 'Leafless Roots' },
  }),
  suit({
    id: 'gloamguard', name: 'Household of the Dead King', armor: 'mail', ilvl: 43, rarity: 'epic', profile: 'threshold', look: 'gloamguard/frost', text: 'Paid once a year, on a day that no longer comes round.',
    pieces: { head: 'Household Greathelm', shoulders: 'Household Headstones', chest: 'Household Cuirass', hands: 'Household Gauntlets', legs: 'Household Legguards' },
  }),
  // ── The Cinderlands ──
  suit({
    id: 'emberweave', name: 'The Unfinished Fire', armor: 'cloth', ilvl: 48, rarity: 'epic', profile: 'kiln', look: 'emberweave/ember', text: 'It was meant to burn up with her. It is taking its time.',
    pieces: { head: 'Unfinished Halo', shoulders: 'Unfinished Mantle', chest: 'Unfinished Robe', hands: 'Unfinished Gloves', legs: 'Unfinished Trousers' },
  }),
  suit({
    id: 'drakescale', name: 'One Red Drake', armor: 'leather', ilvl: 48, rarity: 'epic', profile: 'whetstone', look: 'drakescale/ember', text: 'Nothing was wasted but the temper.',
    pieces: { head: 'The Drake\'s Brow', shoulders: 'The Drake\'s Wings', chest: 'The Drake\'s Breast', hands: 'The Drake\'s Claws', legs: 'The Drake\'s Haunches' },
  }),
  suit({
    id: 'cinderplate', name: 'The Stoker\'s Harness', armor: 'mail', ilvl: 48, rarity: 'epic', profile: 'anvil', look: 'cinderplate/ember', text: 'Shut the visor when you talk to people.',
    pieces: { head: 'Stoker\'s Furnace-Helm', shoulders: 'Stoker\'s Bellows', chest: 'Stoker\'s Boilerplate', hands: 'Stoker\'s Tongs', legs: 'Stoker\'s Legguards' },
  }),
  // ── The Wyrmspine ──
  suit({
    id: 'wyrmspeaker', name: 'Regalia of the Wyrmspeaker', armor: 'cloth', ilvl: 54, rarity: 'epic', profile: 'bellrope', look: 'wyrmspeaker/dawn', text: 'She learned their word for mercy. It is a short word, and very old.',
    pieces: { head: 'Wyrmspeaker\'s Teeth', shoulders: 'Wyrmspeaker\'s Wingbones', chest: 'Wyrmspeaker\'s Robe', hands: 'Wyrmspeaker\'s Gloves', waist: 'Wyrmspeaker\'s Sash', legs: 'Wyrmspeaker\'s Leggings', feet: 'Wyrmspeaker\'s Slippers' },
  }),
  suit({
    id: 'wyrmstalker', name: 'The Third Time', armor: 'leather', ilvl: 54, rarity: 'epic', profile: 'hail', look: 'wyrmstalker/venom', text: 'The first was luck and the second was revenge.',
    pieces: { head: 'Skull of the Third', shoulders: 'Spines of the Third', chest: 'Hide of the Third', hands: 'Claws of the Third', waist: 'Gut of the Third', legs: 'Scales of the Third', feet: 'Tread of the Third' },
  }),
  suit({
    id: 'wyrmbane', name: 'Bones of Contention', armor: 'mail', ilvl: 54, rarity: 'epic', profile: 'anvil', look: 'wyrmbane/silver', text: 'Three houses went to war over it. It fits none of them.',
    pieces: { head: 'Contested Crown', shoulders: 'Contested Jaws', chest: 'Contested Breastbone', hands: 'Contested Claws', waist: 'Contested Spine', legs: 'Contested Shins', feet: 'Contested Heels' },
  }),
];
export const FAR_UNIQUES = [
  unique('kingsun', 'High Noon', 'sword', 'epic', 37, 'westwind', 'Drawn once a day, for luck. Whose, nobody wrote down.', 'sword_kingsun/gold'),
  unique('the_sting', 'Last Word', 'dagger', 'epic', 37, 'hail', 'It was said to him, and he agreed with it at once.', 'dagger_sting/venom'),
  unique('long_winter', 'The Long Winter', 'greataxe', 'epic', 44, 'quarry', 'The edge grows back overnight.', 'greataxe_winter/frost'),
  unique('nightfall', 'An Early Evening', 'staff', 'epic', 44, 'kiln', 'Birds go quiet when you lean on it.', 'staff_nightfall/gloam'),
  unique('harrow', 'Harrow', 'bow', 'epic', 44, 'whetstone', 'She grew her hair for eleven years. She said it would be needed.', 'bow_harrow/gloam'),
  // One each, for a very lucky day at the end of the road.
  unique('furnace', 'The Day\'s Work', 'maul', 'legendary', 56, 'quarry', 'The smith put it down when the mountain went up. He was going to come back to it.', 'maul_furnace/ember'),
  unique('daybreak', 'Daybreak, With Interest', 'greatsword', 'legendary', 56, 'whetstone', 'Every morning anybody ever wanted back. It adds up.', 'greatsword_dawn/dawn'),
  unique('unstruck', 'The Unfinished Lightning', 'staff', 'legendary', 56, 'westwind', 'The bolt went in forty years ago. It has not come out.', 'staff_stormcrown/storm'),
  unique('wyrmgut', 'Gutstring', 'bow', 'legendary', 56, 'hail', 'It was a dragon until it was needed for something else.', 'bow_wyrmgut/ember'),
  unique('wyrmhead', 'Grandfather', 'shield', 'legendary', 56, 'threshold', 'Do not let him see you retreat.', 'shield_wyrmhead/blood'),
  unique('saints_lamp', 'The Lamp That Stayed', 'orb', 'legendary', 56, 'lantern', 'Somebody held it at every bedside in the north. Then somebody else did.', 'orb_exalted/dawn'),
];
