import type { LandGoods } from './types.ts';

/** What the Larder gives: as strong as the shore's, step by step, and good at other things. The shore's best hits hard; this holds, hurries and heals. Ids are saved with people's stores: never rename one. */
export const LARDER_GOODS: LandGoods = {
  land: 'larder', countries: ['f_larder'],
  best: 'On their captains and lords, on the two in the Larder that nobody has ever carved, and a little of it round the Long Table',
  beasts: [
    { id: 'butter_ram', in: ['f_larder'], herd: [3, 5], mild: true, draft: { name: 'Butter Ram', kind: 'brute', body: 'ram', scale: 1.05, tint: ['#e8d9a8', 0.5], abilities: ['e_trample'] } },
    { id: 'stubble_stag', in: ['f_larder'], herd: [2, 4], mild: true, draft: { name: 'Stubble Stag', kind: 'swift', body: 'stag', tint: ['#c9a55a', 0.45], abilities: ['e_trample', 'e_lunge'] } },
    { id: 'orchard_hog', in: ['f_larder'], herd: [2, 3], draft: { name: 'Orchard Hog', kind: 'brute', body: 'boar', scale: 1.15, tint: ['#8a4a3a', 0.45], abilities: ['e_boar_charge'] } },
    { id: 'dyke_wolf', in: ['f_larder'], herd: [2, 3], draft: { name: 'Dyke Wolf', kind: 'swift', body: 'wolf', scale: 1.05, tint: ['#5f7466', 0.4], abilities: ['e_hamstring', 'e_leap_at'] } },
    { id: 'reed_cat', in: ['f_larder'], herd: [1, 2], draft: { name: 'Reed Cat', kind: 'swift', body: 'gloam_stalker', scale: 0.9, tint: ['#9aa06a', 0.5], abilities: ['e_pounce'] } },
  ],
  old: [
    { id: 'mother_of_hams', in: 'f_larder', has: 'split_tusk', draft: { name: 'Mother of Hams', title: 'She Has Outlived Four Butchers', kind: 'brute', rank: 'elite', body: 'boar', scale: 1.8, tint: ['#c98a78', 0.5], abilities: ['e_boar_charge', 'e_ground_slam'] } },
    { id: 'last_sheaf', in: 'f_larder', has: 'crown_point', draft: { name: 'The Last Sheaf', title: 'They Stop Mowing When It Stands There', kind: 'swift', rank: 'elite', body: 'elder_stag', scale: 1.35, tint: ['#e0b84a', 0.5], abilities: ['e_trample', 'e_lunge', 'e_hamstring'] } },
  ],
  rows: {
    metal: [
      ['plough_iron', 'Plough Iron', 'Ploughshare', 'f_larder', 'power', ['iron', 'rust', 'soot'], 'It is used to going through things.', 'It turns up behind every plough: old axes, mostly. They have been fighting over this butter for longer than we have.'],
      ['weir_iron', 'Weir Iron', 'Weir', 'f_larder', 'hp', ['verdigris', 'steel', 'iron'], 'It has stood in the water for a hundred years and is not finished.', 'Out of the banks where the eels are. It comes up red and cleans up blue, and one never gets the smell off.'],
      ['bell_metal', 'Bell Metal', 'Bell Metal', 'f_larder', 'haste', ['bronze', 'gold', 'steel'], 'Swing it, and it answers before you are done.', 'They bury their bells when they lose a war. So there was one, and they lost it. Nobody here likes to be asked who won.'],
      ['table_iron', 'Table Iron', 'Long Table', 'f_larder', 'guard', ['blackiron', 'gold', 'crimson'], 'Two hundred people have banged their fists on it.', 'The bands that hold the Long Table together. They would notice if one were missing. That is the difficulty.'],
    ],
    timber: [
      ['cider_wood', 'Cider Wood', 'Cider Wood', 'f_larder', 'power', ['walnut', 'russet', 'bronze'], 'Heavy, sweet, and it bears a grudge.', 'Old apple trees that fell over by themselves, if one asks the trees. Wasps come with it.'],
      ['windbreak_elm', 'Windbreak Elm', 'Windbreak', 'f_larder', 'hp', ['walnut', 'iron', 'verdigris'], 'It has stood in front of other people all its life.', 'From the rows between the fields. The wheat behind it has never found out what wind is.'],
      ['keel_larch', 'Keel Larch', 'Keel', 'f_larder', 'crit', ['bronze', 'silver', 'walnut'], 'It was meant to be a ship, and it is not over it.', 'Laid out by the shore to season, with somebody\'s mark on every beam. He will be cross.'],
      ['board_oak', 'Board Oak', 'Board Oak', 'f_larder', 'haste', ['gold', 'crimson', 'walnut'], 'Everybody who ever sat at it wanted to be first.', 'What was left over when they built the table. It is kept near it, under guard, in case the table should ever need it.'],
    ],
    fibre: [
      ['field_hemp', 'Field Hemp', 'Hempen', 'f_larder', 'hp', ['moss', 'undyed', 'forest'], 'It scratches, and it holds.', 'It grows along every ditch. They make rope of it, and shirts for people they do not like.'],
      ['churn_linen', 'Churn Linen', 'Churn Linen', 'f_larder', 'haste', ['undyed', 'silver', 'teal'], 'Cool, and never where one has just put it.', 'It lies out to bleach by the dairies, half a mile of it. One rolls up as much as one can carry and does not look round.'],
      ['goose_down', 'Dyke Goose Down', 'Downy', 'f_larder', 'spirit', ['silver', 'undyed', 'midnight'], 'One stops shivering before one has put it on.', 'It hangs in the thorns along the dykes in handfuls. The geese are never there. They are watching from somewhere.'],
      ['sunday_linen', 'Sunday Linen', 'Sunday', 'f_larder', 'spirit', ['gold', 'silver', 'wine'], 'It has only ever been used for good news.', 'For births, weddings and the first cheese of the year. It was in the chest under the window. It is still folded.'],
    ],
    hide: [
      ['calf_hide', 'Butter Hide', 'Butterhide', null, 'power', ['russet', 'walnut', 'undyed'], 'Soft enough to forget that it was somebody.', 'From whatever stood in the clover and did not run. It had never needed to.'],
      ['dyke_hide', 'Dyke Hide', 'Dykehide', null, 'haste', ['moss', 'slate', 'walnut'], 'Water does not stay on it. Neither do hands.', 'From things that run along the dykes at night. They know every plank, and now we know some.'],
      ['tide_hide', 'Tide Hide', 'Tidehide', null, 'hp', ['slate', 'teal', 'soot'], 'Salted from the inside.', 'What grazes below the high-water mark gets a skin like a boat. It has to be cut with an axe and sewn by two people.'],
      ['mother_hide', 'Mother\'s Hide', 'Motherhide', null, 'haste', ['wine', 'gold', 'bronze'], 'There are four butchers\' knives in it, broken off.', 'Off one of the two that nobody has ever carved. They will not believe us at the Long Table.'],
    ],
  },
};
