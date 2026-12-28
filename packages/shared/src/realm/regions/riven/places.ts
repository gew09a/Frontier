import { by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Riven. A table that broke: some fifteen pieces, each at its own height and angle, with cracks
 * between them that go down a hundred metres. The road comes over the first piece from the west to Edge and on to
 * Fourwinds; the works and the old court lie west of that, Ballast and the baths south, and the further south-east,
 * the closer to where the rest of it went. Three pieces in the north-east can only be reached by falling or flying.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  edge: {
    name: 'Edge', blurb: 'It used to be called Midmost. Every second house has three walls and somebody living in it.', kind: 'town', at: by('riven_town'),
    build: ['well', 'notice_board', 'statue', 'market*3', 'guildhall', 'inn', 'smithy', 'armory', 'store', 'chapel', 'storehouse', 'mage_tower', 'townhouse*4', 'longhouse', 'cottage*8', 'ruin_house*2', 'field*3', 'haystack'], wall: 'stone_wall', guards: 6, villagers: 9,
  },
  first_knot: { name: 'First Knot', blurb: 'Where the Riven is tied on. There is a woman who looks at the knot.', kind: 'camp', at: by('riven_town', 'sw', 300, { want: ['road', 'flat'], within: 90 }), build: ['campfire', 'lodge', 'tent*2', 'cart', 'crates', 'signpost'], guards: 2, villagers: 1 },
  fourwinds: {
    name: 'Fourwinds', blurb: 'Nothing here is set down. It is put under something.', kind: 'village', at: by('fourwinds'),
    build: ['campfire', 'notice_board', 'banner', 'inn', 'store', 'longhouse', 'windmill*2', 'cottage*7', 'watchtower', 'storehouse'], guards: 2, villagers: 5,
  },
  embertide: { name: 'Ember and Tide', blurb: 'Hot baths, cold baths, and two people who used to tell each other whose fault it was.', kind: 'camp', at: by('riven_camp_1'), build: ['well', 'campfire', 'lodge', 'cottage', 'tent*2', 'cart', 'barrels', 'log_pile', 'signpost'], guards: 2, villagers: 1 },
  ballast: {
    name: 'Ballast', blurb: 'A stone on every roof, and another stone on that one, to be sure.', kind: 'village', at: by('riven_ruin_1', 'w', 150, { want: ['flat', 'open'], within: 90 }),
    build: ['well', 'notice_board', 'longhouse', 'smithy', 'store', 'cottage*6', 'round_tower', 'storehouse', 'barn', 'haystack'], wall: 'stone_wall', guards: 2, villagers: 4,
  },
  quay: {
    name: 'Sunder Quay', blurb: 'A harbour a hundred and sixty metres above its water. They keep the ropes coiled, in case.', kind: 'village', at: by('sunder_quay'),
    build: ['statue', 'notice_board', 'guildhall', 'inn', 'store', 'storehouse', 'townhouse*2', 'cottage*6', 'market', 'crates*2'], wall: 'fence', guards: 4, villagers: 5,
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  // ── The road in, and Edge's own piece ──
  hawsers: {
    name: 'The Hawsers', blurb: 'Nine cables as thick as a cow tie the Riven to the rest of the world. There were twelve.', levels: [47, 48], at: by('first_knot', 'n', 210), r: 125, heart: 'it_does_not_lie_down', long: 1.6, turn: 'n',
    packs: [{ who: ['line_cutter', 'cutter_bow'], share: 3 }, { who: ['line_cutter'], share: 3 }, { who: ['ledge_goat'], share: 2 }], every: 37,
    grounds: ['wood_yard', 'tor', 'convoy', 'wall_run'],
  },
  last_fire: {
    name: 'The Last Fire', blurb: 'Where they sat up the first winter. It was never put out, in case somebody was late.', levels: [47, 48], at: by('riven_camp_3', 'n', 20), r: 125, heart: 'in_case_of_somebody_late',
    packs: [{ who: ['line_cutter'], share: 3 }, { who: ['line_cutter', 'cutter_bow'], share: 3 }, { who: ['spark', 'spark', 'spark'], share: 2 }], every: 37,
    grounds: ['travellers*2', 'burnt_hamlet', 'paupers'],
  },
  arches: {
    name: 'The Arches', blurb: 'A street on nine arches goes out and stops. The tenth is across.', levels: [47, 48], at: by('riven_town', 'e', 235), r: 120, heart: 'the_tenth_is_across', long: 1.4, turn: 'n',
    packs: [{ who: ['line_vulture', 'line_vulture'], share: 3 }, { who: ['hauled_dead'], share: 3 }, { who: ['hauled_dead', 'hauled_dead'], share: 1 }], every: 33,
    grounds: ['burnt_hamlet*2', 'chapel_ruin', 'wall_run'],
  },
  sundering: {
    name: 'The Sundering', blurb: 'Half a street hangs down the wall of it, house under house. Somebody\'s curtains are still drawn.', levels: [49, 50], at: by('the_sundering', 'w', 190, { want: 'low' }), r: 125, heart: 'light_under_the_door', long: 1.7, turn: 'n',
    packs: [{ who: ['sleeper'], share: 3 }, { who: ['seam_eel'], share: 3 }, { who: ['hauled_dead', 'hauled_dead'], share: 2 }], every: 39,
    grounds: ['burnt_hamlet', 'tor', 'wall_run'],
  },
  // ── North ──
  catch: {
    name: 'The Catch', blurb: 'Stones that have been falling for twenty-six years. What blows over gets stuck between them.', levels: [48, 49], at: by('fourwinds', 'ne', 320), r: 150, heart: 'still_falling',
    packs: [{ who: ['squall'], share: 4 }, { who: ['squall', 'line_vulture'], share: 2 }, { who: ['line_vulture', 'line_vulture'], share: 2 }], every: 38,
    grounds: ['tor*3', 'wreck_line', 'burnt_farm'],
  },
  faultworks: {
    name: 'The Faultworks', blurb: 'Number One is worked out, Two is wet, Three is shut. Four is very quiet.', levels: [48, 48], at: by('riven_camp_2', 'n', 90), r: 180, heart: 'number_four_is_quiet',
    packs: [{ who: ['glass_beetle'], share: 3 }, { who: ['glass_beetle', 'glass_beetle'], share: 1 }, { who: ['lamp_moth', 'lamp_moth'], share: 2 }, { who: ['settled_fire'], share: 2 }], every: 41,
    grounds: ['diggings*5', 'wood_yard', 'burnt_hamlet'],
  },
  hall_of_four: {
    name: 'The Hall of Four', blurb: 'A courtroom with four doors and a draught from each. The case is still open.', levels: [48, 49], at: by('riven_ruin_3', 's', 30), r: 130, heart: 'not_to_be_interrupted', long: 1.6, turn: 'n',
    packs: [{ who: ['juror', 'juror'], share: 3 }, { who: ['usher'], share: 2 }, { who: ['usher', 'pleader'], share: 2 }], every: 37,
    grounds: ['chapel_ruin', 'waiting_rows*2', 'stone_row'],
  },
  lean: {
    name: 'The Lean', blurb: 'Grass to the belt, all of it leaning one way, and no wind.', levels: [48, 49], at: by('riven_founding_2', 'ne', 130), r: 200, heart: 'and_no_wind',
    packs: [{ who: ['ledge_goat', 'ledge_goat'], share: 2 }, { who: ['lamp_moth', 'lamp_moth'], share: 3 }, { who: ['rift_drake'], share: 2, levels: [49, 49] }, { who: ['glass_beetle'], share: 2 }], every: 43,
    grounds: ['sheepfold*2', 'wall_run*3', 'fields*2', 'burnt_farm*2'],
  },
  // ── South ──
  split_temple: {
    name: 'The Split Temple', blurb: 'The left half of a temple. The sermon is said to have been better on the right.', levels: [48, 49], at: by('riven_ruin_1', 'e', 70), r: 125, heart: 'better_on_the_right',
    packs: [{ who: ['sleeper'], share: 4 }, { who: ['sleeper', 'sleeper'], share: 2 }, { who: ['lamp_moth', 'lamp_moth'], share: 1 }], every: 36,
    grounds: ['chapel_ruin*2', 'burial', 'waiting_rows'],
  },
  loose_ground: {
    name: 'The Loose Ground', blurb: 'The field walls walk at night. In the morning everybody\'s farm is another size.', levels: [48, 49], at: by('riven_ruin_1', 'n', 200), r: 130, heart: 'how_much_one_has', long: 1.4, turn: 'e',
    packs: [{ who: ['walking_wall'], share: 4 }, { who: ['walking_wall', 'walking_wall'], share: 1 }, { who: ['walking_cairn'], share: 1 }, { who: ['ledge_goat', 'ledge_goat'], share: 1, levels: [48, 48] }], every: 37,
    grounds: ['wall_run*4', 'fields*2', 'farm'],
  },
  slant: {
    name: 'The Slant', blurb: 'A hillside that has tilted since breakfast. Nobody here owns a ball.', levels: [47, 48], at: by('embertide', 'nw', 215), r: 140, heart: 'since_breakfast',
    packs: [{ who: ['ledge_goat'], share: 4 }, { who: ['ledge_goat', 'ledge_goat'], share: 1 }, { who: ['line_vulture', 'line_vulture'], share: 2 }, { who: ['walking_wall'], share: 1, levels: [48, 48] }], every: 38,
    grounds: ['wall_run*2', 'sheepfold', 'burnt_farm', 'tor'],
  },
  scald: {
    name: 'The Scald', blurb: 'Hot water that never agreed to be hot, and says so.', levels: [47, 48], at: by('embertide', 'n', 170), r: 130, heart: 'hot_says_the_one', long: 1.4, turn: 'n',
    packs: [{ who: ['scaldling'], share: 3 }, { who: ['hearthless'], share: 4 }, { who: ['hearthless', 'spark', 'spark'], share: 1 }], every: 35,
    grounds: ['boats', 'hurdles*2', 'dead_wood', 'withies'],
  },
  tideline: {
    name: 'The High Tideline', blurb: 'Boats, weed and crabs, a long way up, all waiting for it to come back.', levels: [48, 49], at: by('quay', 's', 250), r: 145, heart: 'waiting_for_the_tide', long: 1.4, turn: 'n',
    packs: [{ who: ['tide_crab'], share: 5 }, { who: ['undertow'], share: 6 }, { who: ['dredger', 'dredger_gun'], share: 2 }], every: 31,
    grounds: ['boats*2', 'wreck_line*3', 'hamlet'],
  },
  // ── Where it went ──
  gate_field: {
    name: 'The Gate Field', blurb: 'A gate with no wall to either side of it. It is locked all the same.', levels: [49, 50], at: by('fourfold_gate', 'ne', 30), r: 125, heart: 'locked_all_the_same',
    packs: [{ who: ['settled_water'], share: 2 }, { who: ['usher', 'usher'], share: 1 }, { who: ['lamp_moth', 'lamp_moth', 'lamp_moth'], share: 4 }], every: 38,
    grounds: ['stone_row*2', 'wall_run', 'posts', 'fields'],
  },
  causeway: {
    name: 'The Broken Causeway', blurb: 'Fire on one side, sea on the other, and forty feet of steam where they meet to discuss it.', levels: [49, 50], at: by('riven_ruin_2'), r: 135, heart: 'where_they_meet',
    packs: [{ who: ['underfire'], share: 3 }, { who: ['undertow'], share: 2 }, { who: ['underfire', 'spark', 'spark'], share: 2 }, { who: ['seam_eel', 'seam_eel'], share: 2 }], every: 38,
    grounds: ['battle*2', 'tor*2', 'foundry'],
  },
  hush: {
    name: 'The Hush', blurb: 'No wind, no birds, no echo. One\'s own boots are an embarrassment.', levels: [49, 50], at: by('riven_gate_1', 's', 10), r: 120, heart: 'one_could_hear_a_pin',
    packs: [{ who: ['settled_fire'], share: 3 }, { who: ['settled_water'], share: 3 }, { who: ['settled_fire', 'settled_water'], share: 2 }, { who: ['usher', 'pleader'], share: 1, levels: [49, 49] }], every: 37,
    grounds: ['paupers', 'stone_row', 'grove', 'dead_wood'],
  },
  worlds_edge: {
    name: 'World\'s Edge', blurb: 'Forty ropes go out over the sea and into the cloud. All forty are tight.', levels: [49, 50], at: by('riven_landmark_3', 'n', 80), r: 135, heart: 'all_forty_are_tight', long: 1.4, turn: 'n',
    packs: [{ who: ['rift_drake'], share: 2 }, { who: ['line_vulture', 'line_vulture', 'line_vulture'], share: 2 }, { who: ['squall'], share: 3 }, { who: ['cutter_bow', 'line_cutter'], share: 2 }], every: 39,
    grounds: ['tor*2', 'convoy', 'beacon', 'cairns'],
  },
  quarrel_down: {
    name: 'Quarrel Down', blurb: 'All four of them, in one field, for twenty-six years. The grass has taken sides.', levels: [50, 50], at: by('riven_landmark_2', 'n', 70), r: 150, heart: 'what_about',
    packs: [{ who: ['underfire'], share: 2 }, { who: ['undertow', 'undertow'], share: 2 }, { who: ['walking_cairn'], share: 2 }, { who: ['squall', 'squall'], share: 2 }, { who: ['hearthless', 'hearthless'], share: 2 }], every: 39,
    grounds: ['battle*3', 'war_camp', 'stone_row', 'bone_field'],
  },
};

/** Only where one can also walk to: the ash pieces and along the roads. The pieces in the north-east belong to whoever has wings. */
/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'amberveldt', to: 'edge' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['ledge_goat'], share: 3, want: 'ashland', levels: [47, 49] }, { who: ['line_vulture', 'line_vulture'], share: 2, want: 'ashland' }, { who: ['lamp_moth'], share: 2, want: 'ashland', levels: [48, 50] }, { who: ['glass_beetle'], share: 2, want: 'road', levels: [48, 50] }, { who: ['ledge_goat'], share: 2, want: 'road', levels: [47, 49] }],
  every: 54, calm: 10,
  landmarks: ['chapel_ruin', 'broch', 'beacon', 'chapel_ruin', 'broch', 'beacon'],
  grounds: ['tor*6', 'burnt_hamlet*4', 'burnt_farm*4', 'wall_run*5', 'battle*4', 'chapel_ruin*2', 'fields*2', 'diggings*2', 'wreck_line*2', 'dead_wood*3', 'cairns*3', 'travellers*2', 'toll'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'scald', look: [['well', 0, 0], ['rubble', 3, 1.2], ['rubble', -2.8, 1.6, 1], ['barrels', 2.2, -2.6]], n: 5, who: ['scaldling', 'hearthless'] },
  { area: 'scald', look: 'tents', n: 3, who: ['usher', 'pleader'], levels: [48, 48] },
  { area: 'slant', look: 'farm', n: 4, things: { sash_weight: 2 }, apart: 66 },
  { area: 'hall_of_four', look: 'ruin', n: 5, who: ['juror', 'juror'], things: { court_roll: 1 } },
  { area: 'hall_of_four', look: 'tents', n: 2, who: ['usher', 'pleader'] },
  { area: 'last_fire', look: 'bandits', n: 4, who: ['line_cutter', 'line_cutter', 'cutter_bow'] },
  { area: 'arches', look: [['ruin_wall', -5, 0, 1.57], ['ruin_wall', 5, 0, 1.57], ['rubble', 1.4, 3], ['barricade', 0, -5]], n: 4, who: ['hauled_dead', 'hauled_dead'], things: { rope_post: 1 } },
  { area: 'causeway', look: [['ruin_wall', -5, 0, 1.57], ['ruin_wall', 5, 0, 1.57], ['rubble', 1.4, 3], ['rubble', -2, -4, 1]], n: 3, who: ['underfire'] },
  { area: 'split_temple', look: 'ruin', n: 4, who: ['sleeper', 'sleeper'] },
  { area: 'split_temple', look: 'shrine', n: 1, at: by('split_temple') },
  { area: 'faultworks', look: 'dig', n: 4, who: ['glass_beetle'], things: { clear_seam: 2 }, apart: 74 },
  { area: 'catch', look: 'nest', n: 4, who: ['line_vulture', 'line_vulture'], things: { windfall: 2 } },
  { area: 'worlds_edge', look: [['watchtower', -3, -3], ['log_pile', 3.4, 0.4, 0.8], ['barrels', 1.4, -3], ['crates', -2, 3]], n: 3, who: ['cutter_bow', 'line_cutter'], things: { taut_rope: 1 } },
  { area: 'sundering', look: [['ruin_house', -4.6, 0, 1.57], ['ruin_house', 4.8, -0.6, -1.57], ['rubble', 0, 2.6], ['lamp_post', 1.6, 5.4]], n: 4, who: ['sleeper', 'sleeper'] },
  { area: 'loose_ground', look: 'fold', n: 3, things: { ballast_heap: 1 }, apart: 60 },
  { area: 'hawsers', look: 'bandits', n: 4, who: ['line_cutter', 'line_cutter', 'cutter_bow'], things: { hawser_cleat: 1 } },
  { area: 'tideline', look: 'wreck', n: 4, who: ['dredger', 'dredger_gun'] },
  { area: 'tideline', look: 'jetty', n: 2, who: ['undertow', 'tide_crab'] },
  { area: 'hush', look: 'tents', n: 3, who: ['usher', 'pleader'], levels: [49, 49] },
  { area: 'gate_field', look: 'tents', n: 2, who: ['usher', 'usher', 'pleader'] },
  { area: 'gate_field', look: [['stone_gate', 0, 0]], n: 1, at: by('fourfold_gate', 's', 24, { want: 'flat', within: 40 }) },
  { area: 'quarrel_down', look: 'ruin', n: 4, who: ['hearthless', 'undertow'] },
  // Worth finding, and nobody sends one there: a school, a bandstand, a table that is still laid.
  { area: 'slant', look: [['ruin_house', 0, -3], ['fence', -4, 2.4], ['fence', 4, 2.4], ['flower_bed', -1.6, 1.2], ['flower_bed', 1.6, 1.2], ['training_dummy', 3, 4.6]], n: 1 },
  { area: 'quarrel_down', look: [['well', 0, 0], ['fence', -4.6, 0, 1.57], ['fence', 4.6, 0, 1.57], ['banner', -3, -3.4], ['banner', 3, -3.4], ['scarecrow', 0, 3.6]], n: 1 },
  { area: 'causeway', look: [['market', 0, 0, 0.4], ['barrels', 2.6, 1.6], ['candle_cluster', -1.8, 1.2], ['lamp_post', 3, -1.4]], n: 1 },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'corin_slack', level: 48, area: 'last_fire', look: 'tents', guards: ['cutter_bow'] },
  { enemy: 'old_simmer', level: 48, area: 'scald', look: 'stones' },
  { enemy: 'gaffer_clear', level: 48, area: 'faultworks', look: 'dig' },
  { enemy: 'borrower', level: 49, area: 'catch', look: 'nest', at: by('catch', { want: ['flat', 'open'] }) },
  { enemy: 'immovable', level: 49, area: 'loose_ground', look: 'stones' },
  { enemy: 'lord_ormerod', level: 49, area: 'hall_of_four', look: [['throne_ruin', 0, -3.4], ['banner', -3.6, -2], ['banner', 3.6, -2], ['rubble', 2.4, 3], ['iron_fence', -2.2, 1.6], ['iron_fence', 2.2, 1.6]] },
  { enemy: 'ravel', level: 50, area: 'worlds_edge', look: 'nest' },
  { enemy: 'last_word', level: 50, area: 'quarrel_down', look: 'horde' },
  { enemy: 'low_tide', level: 49, area: 'tideline', places: 2 },
  { enemy: 'room_seven', level: 49, area: 'split_temple', places: 3 },
  { enemy: 'lampwidow', level: 48, area: 'faultworks', places: 3 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['line_cutter', 'line_cutter'], level: 47, from: 'last_fire', to: 'arches' },
  { who: ['usher', 'usher', 'pleader'], level: 49, from: 'hush', to: 'gate_field' },
  { who: ['walking_cairn'], level: 49, from: 'loose_ground', to: 'split_temple' },
];
