import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of Hollowdown. The road comes in from Briarvale in the west, over the grass to High Fold and down
 * through the hedges to Wethercross; the Wend runs south behind the town. West is sheep, east is water, and
 * the further down the river, the worse it gets.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  milestone: { name: 'Third Milestone', blurb: 'Where the coach from Briarvale turns round. The fourth one was stolen.', kind: 'camp', at: by('briarvale_gate'), build: ['campfire', 'tent*2', 'cart', 'lodge', 'barrels', 'signpost'], guards: 2 },
  wethercross: {
    name: 'Wethercross', blurb: 'Two roads, one stone sheep, and a market every day there is something left to sell.', kind: 'town', at: by('hollowdown_town'),
    build: ['well', 'statue', 'notice_board', 'market*3', 'guildhall', 'inn', 'store', 'smithy', 'armory', 'chapel', 'storehouse', 'mage_tower', 'townhouse*4', 'cottage*9', 'longhouse', 'barn', 'windmill', 'field*4', 'haystack*3'], wall: 'palisade', guards: 6, villagers: 9,
  },
  staithe: {
    name: 'Nether Staithe', blurb: 'A landing stage with a village on it. They have stopped counting what lands.', kind: 'village', at: by('hollowdown_town', 's', 520, { want: ['shore', 'flat'], within: 220 }),
    build: ['campfire', 'notice_board', 'inn', 'store', 'cottage*7', 'storehouse', 'dock*2', 'rowboat*3', 'fish_rack'], guards: 2, villagers: 5,
  },
  high_fold: { name: 'High Fold', blurb: 'The last roofs before the grass takes over. Every door faces away from the wind.', kind: 'village', at: by('netherby_down'), build: ['well', 'notice_board', 'longhouse', 'lodge', 'cottage*5', 'barn*2', 'haystack*4', 'field'], wall: 'fence', guards: 2, villagers: 4 },
  oxcombe: { name: 'Oxcombe', blurb: 'The far bank. Good beef, thick doors, and a new bolt on every one of them.', kind: 'village', at: by('oxcombe'), build: ['notice_board', 'well', 'inn', 'smithy', 'chapel', 'cottage*8', 'barn', 'field*3', 'haystack*2', 'storehouse'], wall: 'palisade', guards: 4, villagers: 4 },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  long_hedges: {
    name: 'The Long Hedges', blurb: 'Lanes so deep one sees only sky, and a man with a stick who wants a penny for it.', levels: [8, 9], at: between('high_fold', 'wethercross', 0.48, { aside: 40 }), r: 210,
    packs: [{ who: ['tollman'], share: 3 }, { who: ['tollman', 'toll_archer'], share: 2 }, { who: ['toll_archer'], share: 1 }, { who: ['hedge_boar'], share: 3 }], every: 37,
    heart: 'hedge_maze',
    growth: { along: 'hawthorn', about: [['fieldelm', 26]] },
    grounds: ['hedge_lane*5', 'farm', 'toll', 'fields*2', 'clippers*2', 'hurdle_makers', 'burnt_farm', 'pinfold'],
  },
  sheepwalks: {
    name: 'The Sheepwalks', blurb: 'Eleven miles of grass with a sheep on it here and there. There used to be more here than there.', levels: [8, 10], at: by('high_fold', 's', 350), r: 250,
    packs: [{ who: ['down_wolf', 'down_wolf'], share: 3 }, { who: ['down_wolf'], share: 2 }, { who: ['hedge_boar'], share: 2, levels: [8, 9] }, { who: ['tor_ram'], share: 1, levels: [9, 10] }], every: 40,
    heart: 'star_fold',
    growth: { about: [['hawthorn', 22], ['boulder', 16]] },
    grounds: ['sheepfold*3', 'shearing*2', 'dew_pond*2', 'wall_run*2', 'pinfold', 'warren', 'den', 'tor'],
  },
  white_ewe: {
    name: 'The White Ewe', blurb: 'A sheep cut in the chalk, bigger than a church. Nobody will say who mows round her.', levels: [9, 10], at: by('hollowdown_landmark_1', 'e', 170), r: 170,
    packs: [{ who: ['tor_ram'], share: 3 }, { who: ['tor_ram', 'tor_ram'], share: 1 }, { who: ['down_wolf', 'down_wolf'], share: 1 }], every: 44,
    heart: 'offerings', figure: { of: 'ewe', top: 'w', size: 1, drawn: 2.4 },
    growth: { about: [['menhir', 7, 'high'], ['hawthorn', 12, 'low']] },
    grounds: ['dew_pond', 'stone_row', 'sheepfold', 'lynchets*2', 'tor'],
  },
  nine_aunts: {
    name: 'The Nine Aunts', blurb: 'Standing stones, by the names of women. Count them twice and go home.', levels: [10, 11], at: by('hollowdown_landmark_3', 'ne', 150, { want: ['high', 'open'] }), r: 180,
    packs: [{ who: ['harpy'], share: 3 }, { who: ['harpy', 'harpy_scold'], share: 2 }, { who: ['harpy_scold'], share: 1 }], every: 38,
    heart: 'nine_stones',
    growth: { along: 'menhir', about: [['menhir', 22], ['hawthorn', 10]] },
    grounds: ['stone_row*2', 'den*2', 'tor*2', 'chapel_ruin', 'warren*2', 'burial'],
  },
  wether_tor: {
    name: 'Wether Tor', blurb: 'Rock on top of rock, and the fattest sheep in the county. They are not ours any more.', levels: [11, 12], at: by('high_fold', 's', 840, { want: ['high', 'open'] }), r: 200,
    packs: [{ who: ['tor_ogre'], share: 3 }, { who: ['tor_ram', 'tor_ram'], share: 3 }], every: 46,
    heart: 'great_tor',
    growth: { about: [['tor', 34, 'high'], ['boulder', 34], ['stormpine', 12]] },
    grounds: ['tor*4', 'lime_kiln*2', 'den*2', 'wall_run', 'sheepfold', 'stone_row'],
  },
  millrace: {
    name: 'The Millrace', blurb: 'Three mills and no flour. Something has got into the wheels.', levels: [9, 10], at: by('hollowdown_ruin_3', 'e', 50, { want: ['shore', 'flat'], within: 80 }), r: 150,
    packs: [{ who: ['osier_bogling'], share: 3 }, { who: ['osier_bogling', 'osier_croaker'], share: 2 }, { who: ['hedge_boar'], share: 1 }], every: 38,
    heart: 'three_mills',
    growth: { along: 'poplar', about: [['willow', 26, 'shore'], ['fieldelm', 10]] },
    grounds: ['mill*3', 'boats', 'meal_yard*2', 'burnt_hamlet', 'fields*2', 'sheep_wash', 'withies'],
  },
  osiers: {
    name: 'The Osiers', blurb: 'Willow beds, cut every winter for baskets. This winter nobody went in.', levels: [10, 11], at: by('staithe', 's', 400, { want: ['shore', 'low'] }), r: 180,
    packs: [{ who: ['osier_bogling', 'osier_croaker'], share: 3 }, { who: ['osier_bogling', 'osier_bogling'], share: 2 }, { who: ['unclaimed'], share: 3 }], every: 38,
    heart: 'basket_yard',
    growth: { about: [['willow', 64, 'low'], ['snag', 10, 'shore']] },
    grounds: ['withies*3', 'boats*2', 'hurdle_makers', 'ropewalk', 'fields', 'hedge_lane'],
  },
  gallows_rise: {
    name: 'Gallows Rise', blurb: 'The best view in Hollowdown. Few who had it came back down to say so.', levels: [10, 11], at: by('waystone_1', 'e', 110, { want: ['high', 'open'], within: 90 }), r: 150,
    packs: [{ who: ['ghoul', 'ghoul'], share: 3 }, { who: ['ghoul'], share: 3 }, { who: ['gorged_ghoul'], share: 1, levels: [11, 11] }], every: 38,
    heart: 'great_gallows',
    growth: { along: 'deadtree', about: [['deadtree', 30], ['snag', 14]] },
    grounds: ['gallows_row', 'paupers*2', 'tor', 'battle*2', 'mason_yard', 'chapel_ruin', 'burnt_farm'],
  },
  barge_graves: {
    name: 'The Barge Graves', blurb: 'A bend, a sandbank, and forty years of boats that trusted the wrong lamp.', levels: [11, 12], at: by('hollowdown_ruin_1', 'e', 190, { want: ['shore', 'flat'], within: 160 }), r: 180,
    packs: [{ who: ['low_water_man'], share: 3 }, { who: ['low_water_man', 'low_water_netter'], share: 3 }, { who: ['low_water_netter'], share: 1 }], every: 38,
    heart: 'barge_yard',
    growth: { about: [['log', 26, 'shore'], ['snag', 16, 'shore'], ['willow', 10]] },
    grounds: ['boats*2', 'wreck_line', 'breakers*2', 'ropewalk', 'burnt_hamlet', 'withies'],
  },
  pennyfield: {
    name: 'Pennyfield', blurb: 'Where the parish buries those who cannot pay. It has been very full for so many empty graves.', levels: [11, 12], at: by('staithe', 'sw', 500, { want: 'flat' }), r: 175,
    packs: [{ who: ['penny_shade'], share: 2 }, { who: ['ghoul', 'penny_shade'], share: 2 }, { who: ['unclaimed'], share: 2 }], every: 38,
    heart: 'potters_field',
    growth: { along: 'poplar', about: [['birch', 26], ['deadtree', 10]] },
    grounds: ['burial*2', 'paupers*2', 'chapel_ruin', 'gallows_row', 'mason_yard*2', 'den'],
  },
  old_bed: {
    name: 'The Old Bed', blurb: 'Where the Wend ran until two winters ago. The boats are still moored.', levels: [12, 13], at: by('hollowdown_ruin_2', 'n', 170, { want: 'low' }), r: 180,
    packs: [{ who: ['unclaimed', 'unclaimed'], share: 3 }, { who: ['bell_walker'], share: 3 }, { who: ['unclaimed', 'drowned_pilgrim'], share: 3 }], every: 38,
    heart: 'dry_quay',
    growth: { about: [['snag', 34, 'low'], ['log', 22, 'low'], ['willow', 14]] },
    grounds: ['wreck_line*3', 'boats', 'withies*2', 'breakers', 'lynchets', 'burnt_farm'],
  },
  abbey_water: {
    name: 'The Abbey Water', blurb: 'Saint Orla\'s, up to the windows in river. At dusk one can hear the bell, from below.', levels: [13, 14], at: by('drowned_abbey'), r: 210,
    packs: [{ who: ['bell_walker', 'bell_walker'], share: 3 }, { who: ['lay_brother'], share: 3 }, { who: ['bell_walker', 'sister_of_the_hook'], share: 3 }], every: 39,
    heart: 'great_abbey',
    growth: { along: 'beech', about: [['willow', 24, 'shore'], ['oak', 14]] },
    grounds: ['chapel_ruin*2', 'burial', 'fish_ponds', 'physic_garden*2', 'grange', 'boats', 'burnt_hamlet', 'fields'],
  },
  home_farms: {
    name: 'The Home Farms', blurb: 'Six farms, all shut at noon. The people who come home to them have been dead since spring.', levels: [12, 13], at: by('oxcombe', 'n', 420, { want: ['open', 'flat'] }), r: 200,
    packs: [{ who: ['unclaimed'], share: 3 }, { who: ['bell_walker'], share: 2 }, { who: ['ghoul', 'ghoul'], share: 3 }, { who: ['gorged_ghoul'], share: 1 }], every: 42,
    heart: 'great_farm',
    growth: { along: 'poplar', about: [['appletree', 40], ['chestnut', 10]] },
    grounds: ['farm*2', 'grange*2', 'rick_yard*2', 'burnt_farm', 'fields*4', 'hedge_lane*2', 'hamlet', 'mill', 'bee_garth'],
  },
  prize_field: {
    name: 'The Prize Field', blurb: 'Midsummer fair, four summers ago. The people went home. The animals had won, and stayed.', levels: [11, 12], at: by('hollowdown_camp_2', { want: ['flat', 'open'], within: 140 }), r: 160,
    packs: [{ who: ['prize_sow'], share: 3 }, { who: ['prize_tup', 'prize_tup'], share: 2 }, { who: ['prize_cockerel', 'prize_cockerel'], share: 3 }, { who: ['prize_sow', 'prize_cockerel'], share: 1 }], every: 40,
    heart: 'show_ring',
    growth: { along: 'chestnut', about: [['chestnut', 14], ['appletree', 16]] },
    grounds: ['travellers*2', 'cattle_lines*2', 'ale_tents*2', 'sheepfold', 'fields*2', 'farm', 'pinfold'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'milestone', to: 'wethercross' }];
/** "Down the road, to the river," everybody says. This is the road. */
export const TRACKS: RegionDraft['lanes'] = [{ from: 'wethercross', to: 'staithe' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['hedge_boar'], share: 3, want: 'open', levels: [8, 10] }, { who: ['down_wolf', 'down_wolf'], share: 2, want: 'open' }, { who: ['down_wolf'], share: 2 }, { who: ['tor_ram'], share: 2, want: 'high' }, { who: ['osier_bogling'], share: 2, want: 'shore' }],
  every: 58,
  landmarks: ['mill', 'broch', 'chapel_ruin', 'mill', 'beacon', 'broch', 'mill', 'beacon', 'broch', 'mill'],
  grounds: ['burnt_farm*3', 'wall_run*3', 'dew_pond*3', 'lynchets*2', 'warren*2', 'pinfold*2', 'fields*4', 'burnt_hamlet*2', 'sheepfold*3', 'battle*3', 'paupers', 'toll*2', 'mill', 'farm', 'stone_row', 'chapel_ruin', 'den*2', 'gallows_row', 'bee_garth'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'long_hedges', look: 'bandits', n: 4, who: ['tollman', 'tollman', 'toll_archer'], things: { toll_chest: 2 } },
  { area: 'long_hedges', look: [['barricade', 0, 0], ['barricade', 3.9, 0.2, 0.1], ['barrels', -2.8, 1.4], ['signpost', 2, 2.4]], n: 5, who: ['tollman'], things: { toll_bar: 1 }, at: by('long_hedges', { want: 'road' }) },
  { area: 'sheepwalks', look: 'fold', n: 5, things: { tally_stick: 2 }, apart: 90 },
  { area: 'white_ewe', look: 'fire', n: 2 },
  { area: 'nine_aunts', look: 'nest', n: 6, who: ['harpy', 'harpy_scold'], things: { harpy_nest: 1 } },
  { area: 'wether_tor', look: 'fold', n: 3, who: ['tor_ogre'], things: { sheep_bell: 3 }, apart: 70 },
  { area: 'millrace', look: [['mine_entrance', 0, -3], ['log_pile', -3.6, 1, 0.6], ['crates', 3.4, 0.4]], n: 3, who: ['osier_bogling', 'osier_croaker'], things: { mill_grate: 2 }, at: by('millrace', { want: 'shore' }) },
  { area: 'gallows_rise', look: 'gallows', n: 4, who: ['ghoul', 'ghoul'] },
  { area: 'barge_graves', look: 'wreck', n: 5, who: ['low_water_man', 'low_water_netter'], things: { false_lamp: 1 }, at: by('barge_graves', { want: 'shore' }) },
  { area: 'pennyfield', look: 'graves', n: 5, who: ['penny_shade', 'ghoul'], things: { pauper_grave: 2 }, apart: 56 },
  { area: 'old_bed', look: 'wreck', n: 4, who: ['unclaimed', 'drowned_pilgrim'] },
  { area: 'abbey_water', look: 'ruin', n: 4, who: ['lay_brother', 'sister_of_the_hook'], things: { chapel_candle: 1 } },
  { area: 'abbey_water', look: 'graves', n: 2, who: ['bell_walker', 'bell_walker'] },
  { area: 'prize_field', look: 'fold', n: 4, who: ['prize_sow', 'prize_sow'], things: { show_pen: 1 }, apart: 70 },
  { area: 'home_farms', look: 'farm', n: 4, who: ['unclaimed', 'bell_walker'], things: { shut_door: 2 }, apart: 90 },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'grey_nan', level: 10, area: 'sheepwalks', look: 'nest' },
  { enemy: 'mag_harrow', level: 10, area: 'long_hedges', look: 'watch', guards: ['tollman'] },
  { enemy: 'eldest_aunt', level: 11, area: 'nine_aunts', look: 'stones', at: by('nine_aunts') },
  { enemy: 'grumbald', level: 12, area: 'wether_tor', look: 'fold', at: by('wether_tor') },
  { enemy: 'mother_midden', level: 12, area: 'gallows_rise', look: 'warrens' },
  { enemy: 'jess_low_water', level: 12, area: 'barge_graves', look: 'tents', guards: ['low_water_netter'], at: by('barge_graves', { want: 'shore' }) },
  { enemy: 'lady_marigold', level: 12, area: 'prize_field', look: 'fold' },
  { enemy: 'almoner', level: 13, area: 'pennyfield', look: 'barrow' },
  { enemy: 'old_ferryman', level: 14, area: 'abbey_water', look: 'jetty', at: by('abbey_water', { want: 'shore', within: 170 }) },
  { enemy: 'tethera', level: 9, area: 'sheepwalks', places: 4 },
  { enemy: 'keelback', level: 12, area: 'barge_graves', places: 3 },
  { enemy: 'wet_walter', level: 13, area: 'old_bed', places: 4 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['tollman', 'tollman'], level: 9, from: 'long_hedges', to: 'sheepwalks' },
  { who: ['low_water_man', 'low_water_netter'], level: 11, from: 'barge_graves', to: 'osiers' },
  { who: ['ghoul', 'ghoul', 'ghoul'], level: 12, from: 'home_farms', to: 'old_bed' },
  { who: ['bell_walker', 'bell_walker'], level: 13, from: 'abbey_water', to: 'old_bed' },
];
