import { by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, Piece, RegionDraft } from '../../draft.ts';

/**
 * The lie of Skerrow. One fjord cuts it in two, and the only way round is through Gannet Haven at its head. The road
 * comes up from the Elderwood and forks above the town. South of the water are goats, eggs, Wrackstead, and the light
 * with the storm in it; north of it the wreckers, the cliffs, the old light, and a village that is not on the chart.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  haven: {
    name: 'Gannet Haven', blurb: 'Every roof has a rope over it, and every rope has its stones. Count them, if nobody\'s looking.', kind: 'town', at: by('skerrow_town'),
    build: ['well', 'notice_board', 'statue', 'guildhall', 'inn', 'chapel', 'store', 'smithy', 'armory', 'storehouse', 'mage_tower', 'cottage*12', 'longhouse', 'watchtower', 'log_pile*2', 'barrels'], wall: 'stone_wall', guards: 4, villagers: 8,
  },
  hard: { name: 'The Hard', blurb: 'Where the boats come in. There is room for thirty, and two are in.', kind: 'village', at: by('skerrow_town_harbour'), build: ['campfire', 'notice_board', 'cottage*4', 'storehouse', 'dock*2', 'rowboat*3', 'fish_rack*3'], guards: 2, villagers: 3 },
  wrack: { name: 'Wrackstead', blurb: 'Hulls, keel up, with doors in. It is always a bit downhill indoors.', kind: 'village', at: by('wrackstead'), build: ['well', 'notice_board', 'inn', 'store', 'smithy', 'longhouse', 'cottage*6', 'barn', 'storehouse'], wall: 'fence', guards: 3, villagers: 5 },
  cold: { name: 'Cold Skerry', blurb: 'Not on the chart. Sixty washing lines, all of them socks.', kind: 'village', at: by('cold_skerry'), build: ['campfire', 'notice_board', 'inn', 'longhouse*2', 'cottage*7', 'storehouse', 'field*2', 'log_pile*2'], wall: 'palisade', guards: 3, villagers: 7 },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  wrack_line: {
    name: 'The Wrack Line', blurb: 'What the sea did not want either.', levels: [16, 17], at: by('skerrow_town_harbour', 'w', 190, { want: ['shore', 'flat'], within: 80 }), r: 150, heart: 'wall_with_the_glass',
    packs: [{ who: ['wrack_crab'], share: 4 }, { who: ['crabling', 'crabling', 'crabling'], share: 3 }, { who: ['conger'], share: 2, levels: [17, 17], want: 'shore' }, { who: ['bonxie'], share: 1 }], every: 38,
    grounds: ['wreck_line*2', 'boats*2', 'burnt_hamlet', 'wall_run'],
  },
  goat_rigs: {
    name: 'The Goat Rigs', blurb: 'Fields on edge. The goats are roped, and they are working on that.', levels: [16, 17], at: by('skerrow_ruin_4', 'sw', 170), r: 165, heart: 'moved_house',
    packs: [{ who: ['sea_goat'], share: 4 }, { who: ['sea_goat', 'sea_goat'], share: 1 }, { who: ['bonxie'], share: 3 }, { who: ['bonxie', 'bonxie'], share: 1 }], every: 41,
    grounds: ['sheepfold*3', 'wall_run*3', 'fields*2', 'farm', 'hamlet'],
  },
  gull_camp: {
    name: 'The Egg Ledges', blurb: 'White as a church and louder. Mind what is coming down.', levels: [16, 18], at: by('skerrow_camp_2'), r: 160, heart: 'full_house',
    packs: [{ who: ['bonxie', 'bonxie'], share: 3 }, { who: ['bonxie'], share: 3 }, { who: ['sea_goat'], share: 2 }], every: 39,
    grounds: ['tor*3', 'cairns', 'boats', 'wall_run', 'burnt_hamlet'],
  },
  widowhouse: {
    name: 'The Old Widowhouse', blurb: 'The first Box was kept here, when there was still something the matter with everybody.', levels: [17, 18], at: by('skerrow_ruin_2'), r: 150, heart: 'first_box',
    packs: [{ who: ['keener'], share: 2, levels: [18, 18] }, { who: ['ballast'], share: 3, levels: [18, 18] }, { who: ['sea_goat'], share: 2 }], every: 42,
    grounds: ['chapel_ruin', 'burial', 'burnt_farm', 'wall_run', 'paupers'],
  },
  wreckers_beach: {
    name: 'Wreckers\' Beach', blurb: 'Lamps, hooks, ropes, and a very large kettle.', levels: [17, 18], at: by('skerrow_camp_1', 's', 130, { want: ['shore', 'flat'], within: 90 }), r: 155, heart: 'very_large_kettle',
    packs: [{ who: ['pennant_hand'], share: 3 }, { who: ['pennant_hand', 'pennant_gunner'], share: 3 }, { who: ['pennant_lampman'], share: 2 }, { who: ['wrack_crab'], share: 1 }], every: 38,
    grounds: ['robbers*2', 'wreck_line*2', 'boats', 'beacon', 'toll'],
  },
  tarpot: {
    name: 'Tarpot Cove', blurb: 'They boil it here for the hulls. Some of it got away.', levels: [17, 19], at: by('skerrow_camp_3'), r: 155, heart: 'one_got_away',
    packs: [{ who: ['pennant_hand', 'pennant_lampman'], share: 3 }, { who: ['pennant_gunner'], share: 2 }, { who: ['tarling'], share: 4, levels: [18, 19] }], every: 39,
    grounds: ['boats*2', 'charcoal*2', 'wood_yard', 'wreck_line'],
  },
  bone_yard: {
    name: 'The Bone Yard', blurb: 'Two hundred ships, ribs up. Every one has been emptied by somebody careful.', levels: [18, 19], at: by('stormglass_light', 'e', 270, { want: ['shore', 'flat'], within: 100 }), r: 160, heart: 'ladies_from_the_bows',
    packs: [{ who: ['wrack_crab', 'crabling', 'crabling'], share: 2 }, { who: ['empty'], share: 3 }, { who: ['empty', 'empty'], share: 2 }, { who: ['conger'], share: 2, want: 'shore' }], every: 41,
    grounds: ['wreck_line*4', 'boats', 'robbers', 'den'],
  },
  salt_chapel: {
    name: 'The Salt Chapel', blurb: 'Four hundred graves, well kept, with fresh flowers. It would take one man to carry any of them.', levels: [18, 19], at: by('skerrow_ruin_3'), r: 165, heart: 'fresh_flowers',
    packs: [{ who: ['empty'], share: 2 }, { who: ['ballast'], share: 2 }, { who: ['ballast', 'ballast'], share: 2 }, { who: ['keener'], share: 3 }, { who: ['empty', 'keener'], share: 3 }], every: 38,
    grounds: ['chapel_ruin', 'burial*3', 'paupers*2', 'wall_run'],
  },
  deep_mouth: {
    name: 'The Crack', blurb: 'The cliff has a door in it, and the door has a draught, and the draught smells of tar.', levels: [18, 20], at: by('wreckers_deep', 'w', 40), r: 170, heart: 'drying_day',
    packs: [{ who: ['pennant_hand', 'pennant_hand'], share: 2 }, { who: ['pennant_hand', 'pennant_gunner'], share: 3 }, { who: ['pennant_bosun'], share: 2, levels: [19, 20] }, { who: ['tarling'], share: 3, levels: [18, 19] }, { who: ['cave_bats'], share: 1 }], every: 38,
    grounds: ['tor*2', 'diggings', 'cairns', 'wreck_line', 'den'],
  },
  needles: {
    name: 'The Needles', blurb: 'Six stacks and a sound like the market, if everybody at the market were calling for you.', levels: [18, 20], at: by('skerrow_landmark_1'), r: 155, heart: 'empty_market',
    packs: [{ who: ['harpy', 'harpy'], share: 3 }, { who: ['harpy', 'harpy_caller'], share: 3 }, { who: ['harpy_caller'], share: 2 }], every: 40,
    grounds: ['tor*3', 'cairns*2', 'den', 'beacon'],
  },
  high_ling: {
    name: 'The High Ling', blurb: 'Heather, bog and wind. The wolves are thin and take an interest.', levels: [19, 20], at: by('skerrow_gate_1', 'n', 100), r: 175, heart: 'tied_down',
    packs: [{ who: ['ling_wolf', 'ling_wolf'], share: 4 }, { who: ['ness_stag'], share: 2, levels: [20, 20] }, { who: ['ling_wolf'], share: 2 }, { who: ['squall'], share: 1, levels: [20, 20] }], every: 43,
    grounds: ['cairns*2', 'wall_run*2', 'sheepfold*2', 'den', 'burnt_farm', 'broch'],
  },
  blowhole: {
    name: 'The Dimming', blurb: 'The next country has no daylight, and it is not good at fences.', levels: [20, 21], at: by('skerrow_ruin_4', 'n', 180), r: 160, heart: 'bad_fence',
    packs: [{ who: ['dim_shade'], share: 4 }, { who: ['dim_shade', 'gloam_cat'], share: 2 }, { who: ['gloam_cat'], share: 2 }], every: 42,
    grounds: ['tor*2', 'dead_wood*2', 'cairns', 'burnt_hamlet'],
  },
  drowned_stair: {
    name: 'The Drowned Men\'s Stair', blurb: 'Two hundred steps from the sea to the top. The wet footprints only ever go up.', levels: [20, 21], at: by('skerrow_landmark_2'), r: 155, heart: 'slippers_by_size',
    packs: [{ who: ['empty', 'empty'], share: 3 }, { who: ['pallbearer'], share: 3 }, { who: ['keener', 'empty'], share: 3 }], every: 41,
    grounds: ['wreck_line*2', 'paupers*2', 'boats', 'chapel_ruin'],
  },
  far_ness: {
    name: 'The Far Ness', blurb: 'The last of it. On a clear day one can see nothing at all, for sixty miles.', levels: [21, 22], at: by('cold', 'w', 330, { want: ['flat', 'open'], within: 130 }), r: 175, heart: 'a_clear_day',
    packs: [{ who: ['ness_roc'], share: 2 }, { who: ['squall', 'squall'], share: 3 }, { who: ['ness_stag'], share: 2 }], every: 37,
    grounds: ['cairns*2', 'beacon', 'tor*2', 'wall_run*2', 'sheepfold'],
  },
  cape: {
    name: 'The Cape', blurb: 'The old light, out these eleven years. The gulls still go round it.', levels: [19, 21], at: by('skerrow_ruin_1'), r: 170, heart: 'way_round',
    packs: [{ who: ['pennant_hand', 'pennant_gunner'], share: 2, levels: [19, 20] }, { who: ['squall'], share: 3, levels: [20, 21] }, { who: ['harpy', 'harpy'], share: 2, levels: [19, 20] }, { who: ['ling_wolf', 'ling_wolf'], share: 1 }], every: 42,
    grounds: ['beacon*2', 'boats', 'wall_run', 'burnt_farm', 'tor', 'paupers'],
  },
  glass_sands: {
    name: 'The Glass Sands', blurb: 'Where it strikes, the sand goes hard and stays standing. It has struck a good deal.', levels: [20, 22], at: by('stormglass_light', 'sw', 50), r: 175, heart: 'wood_of_glass',
    packs: [{ who: ['squall'], share: 3 }, { who: ['fulgur'], share: 4 }, { who: ['fulgur', 'squall'], share: 2, levels: [21, 22] }], every: 41,
    grounds: ['tor*3', 'wreck_line*2', 'boats', 'den'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'elderwood', to: 'haven' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['bonxie'], share: 3 }, { who: ['sea_goat'], share: 3 }, { who: ['ling_wolf'], share: 2, levels: [19, 20], want: 'tundra' }, { who: ['wrack_crab'], share: 2, want: 'shore' }, { who: ['squall'], share: 1, levels: [20, 21], want: 'high' }],
  every: 60,
  landmarks: ['beacon', 'broch', 'chapel_ruin', 'beacon', 'broch', 'beacon'],
  grounds: ['wall_run*4', 'sheepfold*2', 'burnt_farm*3', 'farm', 'burnt_hamlet*2', 'cairns*3', 'broch*2', 'boats*3', 'beacon', 'fields*2', 'wreck_line*2', 'battle', 'toll', 'tor*4'],
};

const graves: readonly Piece[] = Array.from({ length: 12 }, (_, i): Piece => ['gravestone', -7 + (i % 4) * 4.6, -4 + Math.floor(i / 4) * 4, 0.1 * (i % 3), 1]);
const pipes: readonly Piece[] = Array.from({ length: 7 }, (_, i): Piece => ['gravestone', -6 + i * 2, Math.abs(i - 3) * -0.9, 0, 1.6 + (3 - Math.abs(i - 3)) * 0.7]);
export const CAMPS: readonly CampDraft[] = [
  { area: 'wrack_line', look: 'wreck', n: 5, who: ['wrack_crab', 'crabling', 'crabling'], things: { keg: 1 }, at: by('wrack_line', { want: 'shore' }) },
  { area: 'wrack_line', look: 'jetty' },
  { area: 'goat_rigs', look: 'fold', n: 3, who: ['sea_goat', 'sea_goat'], apart: 70 },
  { area: 'goat_rigs', look: [['rubble', 0, 0], ['rubble', 2.6, 1, 1], ['cart', -3, 0.6, 0.5]], n: 4, things: { ballast_stone: 2 } },
  { area: 'gull_camp', look: [['rubble', 0, 0], ['rubble', 2.4, -1, 2], ['rubble', -2, 1.6, 1]], n: 6, who: ['bonxie', 'bonxie'], things: { bonxie_nest: 1 } },
  { area: 'widowhouse', look: [['ruin_house', -5, -3, 0.4], ['ruin_house', 5, -4, -0.3], ['ruin_wall', 0, 5], ['rubble', 2, 0]], who: ['keener', 'keener'], levels: [18, 18], at: by('skerrow_ruin_2') },
  { area: 'widowhouse', look: 'ruin', n: 2, who: ['ballast'], levels: [18, 18] },
  { area: 'wreckers_beach', look: 'bandits', n: 3, who: ['pennant_hand', 'pennant_hand', 'pennant_gunner'], things: { dry_blanket: 1 } },
  { area: 'wreckers_beach', look: [['lamp_post', 0, 0], ['rowboat', -3, 1, 0.8], ['rowboat', -5.4, 1.6, 0.9], ['crates', 2.6, 0.6], ['barrels', 3.4, -1.6]], n: 4, who: ['pennant_lampman', 'pennant_hand'], things: { dry_blanket: 1 }, at: by('wreckers_beach', { want: 'shore' }) },
  { area: 'tarpot', look: [['ember_brazier', 0, 0], ['barrels', 2.4, 0.6], ['barrels', -2.2, 1], ['log_pile', 0, -3.4], ['scaffold', 4.6, -2, 0.5]], n: 5, who: ['pennant_lampman', 'tarling'], levels: [18, 19], things: { oil_keg: 1 } },
  { area: 'tarpot', look: 'tents', n: 2, who: ['pennant_hand', 'pennant_gunner'], things: { oil_keg: 1 } },
  { area: 'bone_yard', look: 'wreck', n: 5, who: ['empty'], things: { folded_things: 1 } },
  // Figureheads, set upright in a row, looking out. Somebody still paints them.
  { area: 'bone_yard', look: [['angel_statue', -6, 0], ['angel_statue', -3, 0.6], ['angel_statue', 0, 0.8], ['angel_statue', 3, 0.6], ['angel_statue', 6, 0]] },
  { area: 'salt_chapel', look: [...graves, ['chapel', 0, -13, 0]], who: ['empty', 'keener'], levels: [18, 19], at: by('salt_chapel', { want: 'flat' }) },
  { area: 'salt_chapel', look: graves, n: 4, who: ['empty', 'ballast'], things: { light_grave: 2 } },
  { area: 'deep_mouth', look: [['mine_entrance', 0, -5], ['ore_cart', 3, 0, 0.4], ['lamp_post', -3, -1], ['log_pile', -5, 2, 0.8]], who: ['pennant_bosun', 'pennant_gunner'], levels: [20, 20], at: by('wreckers_deep') },
  { area: 'deep_mouth', look: [['ember_brazier', 0, 0], ['barrels', 2.4, 0.6], ['barrels', -2.2, 1], ['log_pile', 0, -3.4]], n: 5, who: ['pennant_lampman', 'tarling'], levels: [18, 19], things: { tar_barrel: 1 } },
  { area: 'deep_mouth', look: 'watch', n: 2, who: ['pennant_hand', 'pennant_gunner', 'pennant_hand'] },
  { area: 'deep_mouth', look: [['cage', -2, 0], ['cage', 2, 0.4], ['crates', 0, -3]], n: 3, who: ['pennant_bosun'], levels: [19, 20] },
  { area: 'needles', look: 'nest', n: 7, who: ['harpy', 'harpy_caller'], things: { harpy_nest: 1 } },
  { area: 'high_ling', look: 'stones' },
  { area: 'high_ling', look: 'nest', n: 3, who: ['ling_wolf', 'ling_wolf', 'ling_wolf'] },
  { area: 'blowhole', look: [['ruin_wall', -3, 0, 0.4], ['lamp_post', 2, 0], ['lamp_post', 5, 2]], n: 5, who: ['dim_shade', 'dim_shade'], things: { cold_lamp: 1 } },
  { area: 'drowned_stair', look: graves, n: 3, who: ['pallbearer', 'empty'] },
  // Tea for eleven, still warm. The cups are turned over against the rain.
  { area: 'drowned_stair', look: [['market', 0, 0], ['market', 3.7, 0], ['crates', -2, 3, 0, 0.5], ['crates', 1, 3.4, 0, 0.5], ['crates', 4, 3, 0, 0.5]] },
  { area: 'far_ness', look: 'nest', n: 3, who: ['ness_roc'], apart: 90 },
  { area: 'far_ness', look: pipes },
  { area: 'cape', look: [['broken_tower', 0, -6], ['ruin_house', 7, 0, -0.8], ['rubble', -5, 1]], who: ['pennant_hand', 'pennant_hand', 'pennant_gunner'], levels: [20, 20], at: by('skerrow_ruin_1') },
  { area: 'cape', look: 'watch', n: 2, who: ['pennant_hand', 'pennant_gunner'], levels: [19, 20] },
  { area: 'cape', look: [['rubble', 0, 0], ['flower_bed', 2, 1], ['flower_bed', -2, 1.4]], n: 2 },
  { area: 'glass_sands', look: [['thorn_wall', 0, 0, 0, 0.7], ['thorn_wall', 3, 1.4, 1, 0.5], ['thorn_wall', -2.6, 2, 2, 0.6]], n: 6, who: ['fulgur', 'fulgur'], things: { sky_glass: 1 } },
  { area: 'glass_sands', look: [['crates', 0, 0], ['crates', 2, 0.6], ['barrels', -2, 1], ['cart', 4.6, 1, 1]], n: 5, who: ['squall'], levels: [21, 22], things: { storm_bottle: 2 } },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'constant_heart', level: 17, area: 'wrack_line', look: 'wreck', at: by('wrack_line', { want: 'shore', within: 140 }) },
  { enemy: 'mr_lusk', level: 18, area: 'wreckers_beach', look: 'watch', guards: ['pennant_hand'] },
  { enemy: 'late_thole', level: 19, area: 'salt_chapel', look: 'barrow', at: by('salt_chapel', 'e', 60, { want: 'flat', within: 70 }) },
  { enemy: 'mother_tongue', level: 19, area: 'needles', look: 'nest', at: by('needles') },
  { enemy: 'uncle_hawser', level: 20, area: 'high_ling', look: [['rowboat', -4, 0, 1, 1.4], ['rowboat', 4, 1, 2, 1.4], ['log_pile', 0, -4], ['cart', 2, 5, 0.6]], at: by('high_ling', { want: 'flat', within: 120 }) },
  { enemy: 'chief_mourner', level: 21, area: 'drowned_stair', look: 'shrine', at: by('drowned_stair') },
  { enemy: 'man_next_door', level: 21, area: 'blowhole', look: [['ruin_house', 0, -4], ['lamp_post', 3, 1], ['fence', -3, 2]], at: by('blowhole') },
  { enemy: 'wedding_gale', level: 21, area: 'glass_sands', look: [['market', -4, 0], ['market', 4, 1, 0.6], ['banner', 0, -4], ['banner', 3, -5]] },
  { enemy: 'the_gannet', level: 22, area: 'far_ness', look: 'nest', at: by('far_ness') },
  { enemy: 'the_reverend', level: 18, area: 'gull_camp', places: 3 },
  { enemy: 'tuesday_conger', level: 18, area: 'wreckers_beach', places: 3 },
  { enemy: 'nobodys_lamp', level: 21, area: 'cape', places: 4 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['pennant_hand', 'pennant_gunner'], level: 18, from: 'wreckers_beach', to: 'needles' },
  { who: ['empty', 'empty'], level: 18, from: 'salt_chapel', to: 'cape' },
  { who: ['pennant_bosun', 'pennant_hand'], level: 19, from: 'deep_mouth', to: 'widowhouse' },
  { who: ['ling_wolf', 'ling_wolf', 'ling_wolf'], level: 20, from: 'high_ling', to: 'needles' },
  { who: ['pallbearer', 'empty', 'empty'], level: 20, from: 'drowned_stair', to: 'high_ling' },
];
