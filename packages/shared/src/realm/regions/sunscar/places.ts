import { PLACE_LOOKS } from '../../../continent/places.ts';
import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Sunscar. One river comes down from the north, green on both sides, and dies in the White Pan.
 * Saltgate sits above it and sells it. The road runs round the west by Last Shade and through the dunes to the
 * south-east, where there is a lake nobody mentions. Kings to the north-east; the eighth of them by himself.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  shade: {
    name: 'Last Shade', blurb: 'The wells have numbers and the trees have names. There are four trees.', kind: 'village', at: by('last_shade'),
    build: ['cistern', 'notice_board', 'market', 'inn', 'store', 'awning*4', 'mud_house*7', 'wind_tower*2', 'storehouse', 'crates*2'], wall: 'stone_wall', guards: 4, villagers: 6,
  },
  saltgate: {
    name: 'Saltgate', blurb: 'A gate, and no wall. One pays at the gate. Nobody has ever gone round it.', kind: 'town', at: by('sunscar_town'),
    build: ['cistern', 'statue', 'notice_board', 'market*3', 'guildhall', 'tomb_gate', 'inn', 'store', 'smithy', 'armory', 'storehouse', 'mage_tower', 'mud_house*13', 'wind_tower*3', 'awning*5', 'townhouse*2'], guards: 7, villagers: 11,
  },
  quay: {
    name: 'The Old Quay', blurb: 'Good stone, iron rings, room for thirty boats. The salt cutters keep their boots on it.', kind: 'camp', at: by('sunscar_ruin_4'),
    build: ['campfire', 'notice_board', 'lodge', 'awning*3', 'mud_house', 'crates*2'], guards: 2,
  },
  awning: {
    name: 'The Long Awning', blurb: 'Halfway. Four hundred feet of patched cloth, and everybody who is not at home today.', kind: 'camp', at: by('waystone_18', { want: 'flat', within: 60 }),
    build: ['campfire', 'notice_board', 'lodge', 'awning*5', 'rider_tent*2', 'cart*2', 'barrels'], guards: 3,
  },
  mirrors: {
    name: 'Where You Are', blurb: 'That is what they call it. The Glasswalkers\' camp, wherever it happens to be.', kind: 'camp', roving: true, at: by('sunscar_gate_1'),
    build: ['campfire', 'rider_tent*3', 'lodge', 'awning*2'], guards: 2,
  },
  hook: {
    name: 'Hook Harbour', blurb: 'The harbour lies eighty yards above the sea. The water is salt. Please do not ask.', kind: 'village', at: by('hook_harbour'),
    build: ['well', 'notice_board', 'inn', 'store', 'smithy', 'mud_house*6', 'awning*3', 'wind_tower', 'storehouse', 'dock*2', 'rowboat*3', 'fish_rack*2'], wall: 'stone_wall', guards: 5, villagers: 6,
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  dry_side: {
    name: 'The Dry Side', blurb: 'It has not rained here since anybody\'s grandfather. One can see it raining from here.', levels: [28, 29], at: by('shade', 'w', 300, { want: 'flat', within: 120 }), r: 170, heart: 'in_case_of_rain',
    packs: [{ who: ['sand_scorpion'], share: 3 }, { who: ['rope_snake', 'rope_snake'], share: 2 }, { who: ['bailiff_bird'], share: 2 }, { who: ['thirst_beetle', 'thirst_beetle', 'thirst_beetle'], share: 1 }], every: 40,
    grounds: ['burnt_hamlet', 'fields*2', 'wall_run*2', 'hurdles', 'convoy'],
  },
  thorn_flats: {
    name: 'The Thorn Flats', blurb: 'Every bush has a scrap of cloth on it, and the cloth used to be going somewhere.', levels: [28, 30], at: by('shade', 'n', 480, { want: 'flat', within: 120 }), r: 200, heart: 'going_somewhere',
    packs: [{ who: ['salt_dog', 'salt_dog'], share: 3 }, { who: ['thirst_beetle', 'thirst_beetle', 'thirst_beetle'], share: 2 }, { who: ['sand_scorpion'], share: 2 }, { who: ['bailiff_bird', 'bailiff_bird'], share: 1 }], every: 41,
    grounds: ['den*2', 'convoy*2', 'robbers', 'paupers', 'dead_wood'],
  },
  the_feet: {
    name: 'Colossus Feet', blurb: 'Two feet, eleven yards from heel to toe. Nobody has ever found where the rest was going.', levels: [29, 31], at: by('sunscar_ruin_2'), r: 185, heart: 'the_rest_was_going',
    packs: [{ who: ['short_seller'], share: 3 }, { who: ['short_seller', 'slinger'], share: 3 }, { who: ['slinger'], share: 1 }, { who: ['sand_scorpion'], share: 2, levels: [29, 30] }], every: 39,
    grounds: ['tomb_row*2', 'tor*2', 'travellers', 'stone_row'],
  },
  red_bowl: {
    name: 'The Red Bowl', blurb: 'A mesa with the middle gone. It gets hot enough in there to bake, and people do.', levels: [30, 32], at: by('saltgate', 'w', 440, { want: 'flat', within: 150 }), r: 200, heart: 'baked_at_noon',
    packs: [{ who: ['night_scorpion'], share: 3 }, { who: ['dust_devil'], share: 2 }, { who: ['night_scorpion', 'night_scorpion'], share: 1 }, { who: ['great_scorpion'], share: 1, levels: [31, 32] }, { who: ['bailiff_bird', 'bailiff_bird'], share: 1 }], every: 41,
    grounds: ['tor*3', 'war_camp', 'diggings', 'foundry'],
  },
  ribbon: {
    name: 'The Ribbon', blurb: 'All the green there is, forty yards wide, with an officer behind every reed.', levels: [30, 31], at: between('saltgate', 'sunscar_landmark_3', 0.42, { aside: -190, want: 'flat', within: 140 }), r: 175, heart: 'every_bucket_sealed',
    packs: [{ who: ['officer'], share: 3 }, { who: ['officer', 'crossbow'], share: 3 }, { who: ['crossbow'], share: 1 }, { who: ['rope_snake', 'rope_snake'], share: 2 }], every: 40, long: 1.7, turn: 's',
    grounds: ['fields*4', 'hamlet', 'robbers', 'boats', 'withies'],
  },
  white_pan: {
    name: 'The White Pan', blurb: 'Where the river goes to die, and everybody else after it.', levels: [31, 33], at: by('sunscar_landmark_3'), r: 235, heart: 'here_we_stop',
    packs: [{ who: ['laid_out', 'laid_out'], share: 3 }, { who: ['laid_out', 'laid_mourner'], share: 3 }, { who: ['brine_heart'], share: 2 }, { who: ['salt_dog', 'salt_dog'], share: 1 }], every: 43,
    grounds: ['bone_field*3', 'convoy*2', 'wreck_line', 'paupers', 'diggings'],
  },
  long_dunes: {
    name: 'The Long Dunes', blurb: 'They walk, a yard a year, all in one direction. One would like to know what they have heard.', levels: [32, 33], at: by('mirrors', 's', 330, { want: 'flat', within: 120 }), r: 200, heart: 'you_again',
    packs: [{ who: ['dune_worm'], share: 3 }, { who: ['mirror_blade', 'mirror_bow'], share: 2 }, { who: ['dust_devil'], share: 2 }, { who: ['sand_wyrm'], share: 1 }], every: 43,
    grounds: ['bone_field*2', 'convoy', 'tomb_row', 'stone_row', 'den'],
  },
  glass_field: {
    name: 'The Glass Field', blurb: 'Green glass, in branches, standing up out of the sand. Whatever it was, it came from above.', levels: [31, 32], at: by('glass_pit'), r: 185, heart: 'it_came_from_above',
    packs: [{ who: ['mirror_blade'], share: 3 }, { who: ['mirror_blade', 'burning_glass'], share: 3 }, { who: ['mirror_bow'], share: 1 }, { who: ['dust_devil'], share: 2 }], every: 40,
    grounds: ['tor*3', 'stone_row', 'den*2', 'tomb_row'],
  },
  needles_eye: {
    name: 'The Needle\'s Eye', blurb: 'A hole in a rock with the sea in it. The wind has been threading it for a very long time.', levels: [30, 32], at: by('sunscar_landmark_2'), r: 180, heart: 'threaded',
    packs: [{ who: ['bailiff_bird', 'bailiff_bird'], share: 3 }, { who: ['night_scorpion'], share: 3 }, { who: ['dust_devil'], share: 2 }, { who: ['slinger', 'short_seller'], share: 1 }], every: 42,
    grounds: ['tor*2', 'boats', 'wreck_line', 'robbers', 'hamlet'],
  },
  tomb_road: {
    name: 'The Tomb Road', blurb: 'Seven front doors in the rock, all painted blue. Somebody still sweeps the step of the third.', levels: [32, 34], at: by('forgotten_kings'), r: 210, heart: 'number_seven',
    packs: [{ who: ['servant', 'servant'], share: 3 }, { who: ['servant', 'embalmer'], share: 3 }, { who: ['buried_archer', 'servant'], share: 2 }, { who: ['doorman'], share: 1, levels: [33, 34] }], every: 41,
    grounds: ['tomb_row*5', 'stone_row', 'convoy'],
  },
  dry_wells: {
    name: 'The Dry Wells', blurb: 'Nine of them in a row, each with a lid, a lock, and a very new notice.', levels: [33, 34], at: by('sunscar_camp_3'), r: 180, heart: 'under_lock',
    packs: [{ who: ['officer', 'crossbow'], share: 3 }, { who: ['officer', 'officer'], share: 2 }, { who: ['great_scorpion'], share: 1 }, { who: ['night_scorpion'], share: 2 }], every: 41,
    grounds: ['burnt_hamlet*2', 'robbers', 'convoy', 'wall_run', 'paupers'],
  },
  hook_shore: {
    name: 'The Salt Shore', blurb: 'Reeds, lilies, dragonflies. Terribly salt.', levels: [33, 34], at: by('sunscar_harbour_1', { want: 'shore', within: 120 }), r: 165, heart: 'not_a_frog',
    packs: [{ who: ['frog'], share: 3 }, { who: ['frog', 'frog'], share: 1 }, { who: ['lake_jaw'], share: 4 }, { who: ['officer', 'crossbow'], share: 2 }], every: 37,
    grounds: ['boats*3', 'withies', 'wreck_line', 'hamlet'],
  },
  half_buried: {
    name: 'The Half-Buried', blurb: 'Kings\' statues, up to the chin in sand. Some of them look as though they had been told to wait.', levels: [33, 35], at: by('sunscar_ruin_1'), r: 195, heart: 'told_to_wait',
    packs: [{ who: ['doorman'], share: 1 }, { who: ['buried_archer', 'buried_archer'], share: 3 }, { who: ['servant', 'embalmer'], share: 3 }, { who: ['dune_worm'], share: 2 }], every: 42,
    grounds: ['tomb_row*3', 'stone_row*2', 'bone_field'],
  },
  broken_stair: {
    name: 'The Broken Stair', blurb: 'The way up to the Table, for kings. The Table has been shedding steps ever since.', levels: [34, 35], at: between('forgotten_kings', 'sunscar_landmark_4', 0.88, { want: 'flat', within: 140 }), r: 185, heart: 'mind_the_last_step',
    packs: [{ who: ['table_stone'], share: 3 }, { who: ['mirror_blade', 'mirror_blade'], share: 1 }, { who: ['doorman'], share: 1 }, { who: ['buried_archer', 'servant'], share: 2 }], every: 42,
    grounds: ['tomb_row*2', 'tor*2', 'robbers', 'stone_row'],
  },
  kings_table: {
    name: 'The King\'s Table', blurb: 'Flat as a board, and laid for nobody. At the foot of it the rock is wet, about one cup\'s worth.', levels: [34, 36], at: by('sunscar_landmark_1', { want: 'flat', within: 140 }), r: 200, heart: 'one_cup',
    packs: [{ who: ['table_stone'], share: 3 }, { who: ['officer', 'officer', 'crossbow'], share: 2 }, { who: ['doorman'], share: 1 }, { who: ['embalmer', 'servant'], share: 2 }], every: 42,
    grounds: ['tomb_row*3', 'waiting_rows', 'tor*2', 'bone_field'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'amberveldt', to: 'saltgate' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['sand_scorpion'], share: 3, levels: [28, 32] }, { who: ['salt_dog', 'salt_dog'], share: 2, levels: [28, 33] }, { who: ['bailiff_bird'], share: 2 }, { who: ['rope_snake', 'rope_snake'], share: 2, levels: [28, 32] }, { who: ['night_scorpion'], share: 2, levels: [30, 35] }, { who: ['dust_devil'], share: 2, levels: [30, 35] }, { who: ['dune_worm'], share: 2, want: 'dunes', levels: [32, 35] }, { who: ['table_stone'], share: 2, want: 'mesa', levels: [34, 36] }],
  every: 60,
  landmarks: ['tomb_row', 'broch', 'tomb_row', 'beacon', 'broch', 'tomb_row', 'beacon'],
  grounds: ['tomb_row*6', 'hamlet*2', 'burnt_hamlet*4', 'convoy*5', 'bone_field*4', 'tor*5', 'wall_run*4', 'robbers*3', 'battle*3', 'stone_row*3', 'toll*2', 'fields*2'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'dry_side', look: 'cart', n: 4, who: ['bailiff_bird', 'bailiff_bird'], things: { cracked_jar: 2 } },
  { area: 'thorn_flats', look: [['awning', 0, -2], ['crates', -2.8, 0.6], ['crates', 3, 0.2], ['barricade', 0, 5], ['banner', 3.4, -3]], n: 4, who: ['officer', 'crossbow'], levels: [29, 30], things: { rain_jar: 2 } },
  { area: 'the_feet', look: 'bandits', n: 4, who: ['short_seller', 'slinger'], things: { false_cup: 2 } },
  { area: 'the_feet', look: [['rubble', 0, 0, 0.4, 2.2], ['rubble', 4.4, 1, 1.1, 2], ['tomb_column', -5, -3]], n: 1, at: by('the_feet') },
  { area: 'red_bowl', look: 'nest', n: 4, who: ['night_scorpion', 'night_scorpion'] },
  { area: 'ribbon', look: 'watch', n: 3, who: ['officer', 'crossbow'] },
  { area: 'white_pan', look: 'wreck', n: 4, who: ['laid_out'], things: { salt_find: 1 } },
  { area: 'white_pan', look: 'graves', n: 3, who: ['laid_out', 'laid_mourner'] },
  { area: 'long_dunes', look: 'cart', n: 4, who: ['dune_worm'], things: { drum: 1 } },
  { area: 'glass_field', look: [['ember_brazier', 0, 0], ['rider_tent', -4.4, -3, 0.9], ['rider_tent', 4.6, -2.6, -0.8], ['awning', 0, -6]], n: 4, who: ['mirror_blade', 'burning_glass'], things: { sky_glass: 1 } },
  { area: 'needles_eye', look: 'nest', n: 3, who: ['bailiff_bird', 'bailiff_bird'] },
  { area: 'tomb_road', look: PLACE_LOOKS.king_tomb!, n: 3, who: ['servant', 'embalmer'], things: { king_jar: 2 } },
  { area: 'tomb_road', look: [['tomb_wall', 0, -3], ['obelisk', -4.6, 0], ['obelisk', 4.6, 0], ['rubble', 1.6, 2]], n: 3, who: ['servant', 'buried_archer'] },
  { area: 'dry_wells', look: [['cistern', 0, 0], ['barricade', -4.6, 0, 1.5], ['signpost', 3.4, 2], ['crates', 3, -2.4]], n: 5, who: ['officer', 'crossbow'], things: { well_lid: 1 } },
  { area: 'hook_shore', look: 'jetty', n: 3, who: ['frog', 'frog'], at: by('hook_shore', { want: 'shore' }) },
  { area: 'hook_shore', look: [['log_pile', 0, 0, 0.6], ['log_pile', 2.6, 1.4, 1.4]], n: 3, who: ['lake_jaw'], at: by('hook_shore', { want: 'shore' }) },
  { area: 'half_buried', look: [['colossus_head', 0, -2], ['tomb_column', -6, 1], ['rubble', 5, 2]], n: 4, who: ['buried_archer', 'embalmer'], things: { statue_belt: 1 } },
  { area: 'broken_stair', look: [['tomb_steps', 0, -4], ['tomb_column', -5, 1], ['tomb_column', 5, 1], ['rubble', 2, 4]], n: 3, who: ['table_stone', 'servant'] },
  { area: 'kings_table', look: 'watch', n: 3, who: ['officer', 'crossbow'] },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'next_case', level: 30, area: 'thorn_flats', look: 'gallows' },
  { enemy: 'corrow', level: 31, area: 'the_feet', look: 'tents', guards: ['slinger'] },
  { enemy: 'paymistress', level: 32, area: 'red_bowl', look: 'nest' },
  { enemy: 'first_to_lie', level: 33, area: 'white_pan', look: 'stones' },
  { enemy: 'nobody_you_know', level: 33, area: 'glass_field', look: [['awning', 0, -3], ['ember_brazier', -2.6, 0], ['ember_brazier', 2.6, 0], ['banner', 0, 3]], guards: ['mirror_bow'] },
  { enemy: 'long_swallow', level: 34, area: 'long_dunes', look: 'nest' },
  { enemy: 'eighth_doorman', level: 35, area: 'kings_table', look: [['tomb_wall', 0, -4], ['tomb_wall', -7, -3, 0.3], ['tomb_wall', 7, -3, -0.3], ['obelisk', -6, 3], ['obelisk', 6, 3]], at: by('kings_table', { want: 'flat', within: 90 }) },
  { enemy: 'first_measure', level: 36, area: 'kings_table', look: [['awning', 0, -3], ['banner', -3, 0], ['banner', 3, 0], ['cistern', 0, 3]], guards: ['officer'], every: 6 },
  { enemy: 'grandmother_dune', level: 33, area: 'long_dunes', places: 4 },
  { enemy: 'frog_of_state', level: 34, area: 'hook_shore', places: 3 },
  { enemy: 'loose_change', level: 31, area: 'needles_eye', places: 4 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['officer', 'crossbow'], level: 30, from: 'ribbon', to: 'red_bowl' },
  { who: ['officer', 'officer'], level: 33, from: 'dry_wells', to: 'hook_shore' },
  { who: ['laid_out', 'laid_out', 'laid_out'], level: 32, from: 'white_pan', to: 'ribbon' },
  { who: ['mirror_blade', 'mirror_bow'], level: 32, from: 'glass_field', to: 'long_dunes' },
  { who: ['officer', 'crossbow'], level: 35, from: 'tomb_road', to: 'kings_table' },
];
