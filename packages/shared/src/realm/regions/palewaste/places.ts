import { by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

export const HUBS: Readonly<Record<string, HubDraft>> = {
  rimewatch: {
    name: 'Rimewatch', blurb: 'The kitchen end of a palace. The rest of it is forty feet down, and at dinner.', kind: 'town', at: by('palewaste_town'),
    build: ['well', 'notice_board', 'guildhall', 'inn', 'smithy', 'store', 'armory', 'chapel', 'mage_tower', 'longhouse', 'townhouse*4', 'cottage*6', 'storehouse', 'market', 'log_pile*2'], wall: 'stone_wall', guards: 5, villagers: 8,
  },
  whitefall: {
    name: 'Whitefall', blurb: 'The Relief lives here. It arrived on time.', kind: 'village', at: by('whitefall'),
    build: ['campfire', 'notice_board', 'longhouse', 'inn', 'store', 'weapon_rack', 'training_dummy*2', 'cottage*6', 'barn', 'log_pile*2'], wall: 'palisade', guards: 4, villagers: 5,
  },
  bonechapel: {
    name: 'Bonechapel', blurb: 'Everybody here is being somebody else for a while. They will tell you who.', kind: 'village', at: by('bonechapel'),
    build: ['well', 'notice_board', 'chapel', 'inn', 'store', 'cottage*6', 'storehouse', 'gravestone*5', 'candle_cluster*2'], wall: 'fence', guards: 2, villagers: 5,
  },
  sledge_camp: { name: 'Sledge Camp', blurb: 'Forty dogs, all of whom have names, and eleven people.', kind: 'camp', at: by('palewaste_camp_1'), build: ['campfire', 'notice_board', 'tent*3', 'cart*2', 'crates', 'pelt_rack', 'log_pile'], guards: 1 },
  windbreak: { name: 'The Windbreak', blurb: 'Tents on the side where the wind is not. The shovels are stuck in the snow with the handles down.', kind: 'camp', at: by('palewaste_camp_2'), build: ['campfire', 'tent*4', 'crates', 'barrels', 'log_pile'] },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  kitchen_garden: {
    name: 'The Kitchen Garden', blurb: 'Rows of something, under glass, and then under everything else. The labels have been kept up to date.', levels: [36, 37], at: by('waystone_61', 'e', 90, { want: ['open', 'flat'], within: 120 }), r: 175, heart: 'still_labelled', every: 38,
    packs: [{ who: ['table_wolf', 'table_wolf'], share: 4 }, { who: ['shawl_ram'], share: 3 }, { who: ['lamp_moth', 'lamp_moth', 'lamp_moth'], share: 2, levels: [37, 37] }, { who: ['bald_skua', 'bald_skua'], share: 2 }],
    grounds: ['fields*3', 'ice_ruin*2', 'hedge_lane'],
  },
  low_town: {
    name: 'Outside the Walls', blurb: 'A baker, a cobbler, an inn that is shut. Only the chimneys come up through it, and one of them is warm.', levels: [36, 37], at: by('palewaste_ruin_4', { want: ['open', 'flat'], within: 120 }), r: 175, heart: 'one_of_them_is_warm', every: 41,
    packs: [{ who: ['footman', 'footman'], share: 3, levels: [37, 37] }, { who: ['table_wolf', 'table_wolf'], share: 3 }, { who: ['bald_skua', 'bald_skua'], share: 2 }, { who: ['footman', 'court_archer'], share: 2, levels: [37, 37] }],
    grounds: ['burnt_hamlet*3', 'ice_ruin', 'chapel_ruin'],
  },
  kings_road: {
    name: 'The King\'s Road', blurb: 'It is forty feet down. One can tell where it goes by the shafts.', levels: [37, 38], at: by('waystone_41', 'n', 60, { want: ['open', 'flat'], within: 120 }), r: 170, heart: 'as_far_as_the_windows', every: 41,
    packs: [{ who: ['bone_buyer', 'bone_buyer'], share: 3 }, { who: ['bone_buyer', 'bone_slinger'], share: 3 }, { who: ['footman'], share: 2 }, { who: ['shawl_ram'], share: 1, levels: [37, 37] }],
    grounds: ['lamp_row*2', 'convoy', 'ice_ruin*2', 'travellers', 'diggings'],
  },
  old_gate: {
    name: 'The Gate of the Pale King', blurb: 'Two towers, up to the shoulders in snow. "Halt," say the sentries. They have been saying it for some time.', levels: [37, 38], at: by('palewaste_ruin_1', { want: ['open', 'flat'], within: 120 }), r: 180, heart: 'who_goes_there', every: 40,
    packs: [{ who: ['gate_sentry', 'gate_sentry'], share: 3 }, { who: ['gate_sentry', 'court_archer'], share: 3 }, { who: ['shawl_ram'], share: 1, levels: [37, 37] }, { who: ['table_wolf', 'table_wolf'], share: 1, levels: [37, 37] }],
    grounds: ['ice_ruin*4', 'battle', 'parade'],
  },
  shafts: {
    name: 'The Shafts', blurb: 'Two hundred and six holes, in rows, with a number each. In the morning there are sometimes fewer.', levels: [37, 38], at: by('whitefall', 's', 340, { want: ['open', 'flat'], within: 130 }), r: 175, heart: 'number_206', every: 40,
    packs: [{ who: ['bone_buyer', 'bone_buyer'], share: 3 }, { who: ['bone_buyer', 'bone_slinger'], share: 3 }, { who: ['footman', 'footman'], share: 2 }, { who: ['lamp_moth', 'lamp_moth', 'lamp_moth'], share: 1 }],
    grounds: ['diggings*5', 'wood_yard'],
  },
  cold_stairs: {
    name: 'The Cold Stairs', blurb: 'The way down to the family. Somebody has swept it.', levels: [37, 38], at: by('ice_crypts', 'n', 60, { want: ['open', 'flat'], within: 90 }), r: 130, heart: 'wipe_your_feet', every: 38,
    packs: [{ who: ['lady_in_waiting'], share: 3 }, { who: ['footman', 'lady_in_waiting'], share: 3 }, { who: ['footman', 'footman'], share: 2 }],
    grounds: ['burial*2', 'ice_ruin', 'chapel_ruin'],
  },
  iced_hall: {
    name: 'The Iced Hall', blurb: 'One walks about on the roof of it, between the chimneys. There are windows. Best not to look in at meal times.', levels: [38, 39], at: by('palewaste_ruin_2', { want: ['open', 'flat'], within: 120 }), r: 175, heart: 'best_not_to_look', every: 39,
    packs: [{ who: ['unseated', 'unseated'], share: 4 }, { who: ['unseated', 'lady_in_waiting'], share: 3 }, { who: ['shelf_bear'], share: 1 }],
    grounds: ['ice_ruin*4', 'waiting_rows'],
  },
  breaking_edge: {
    name: 'The Breaking Edge', blurb: 'The land stops here, and has not been told. A piece goes every few minutes.', levels: [40, 41], at: by('palewaste_ruin_2', 'n', 290, { want: ['open', 'flat'], within: 140 }), r: 175, heart: 'went_on_a_tuesday', every: 41,
    packs: [{ who: ['edge_crab'], share: 3 }, { who: ['heavy_delivery'], share: 2 }, { who: ['shelf_bear'], share: 2, levels: [40, 40] }, { who: ['snow_bearer', 'snow_bearer'], share: 2 }],
    grounds: ['tor*3', 'ice_ruin', 'wreck_line', 'cairns'],
  },
  long_silence: {
    name: 'The Long Silence', blurb: 'The snow is delivered here. One does not hear it, that is how one knows.', levels: [38, 39], at: by('palewaste_landmark_3', { want: ['open', 'flat'], within: 130 }), r: 180, heart: 'it_has_not_been_rung', every: 40,
    packs: [{ who: ['snow_bearer', 'snow_bearer'], share: 3, levels: [39, 39] }, { who: ['small_delivery', 'small_delivery', 'small_delivery'], share: 3 }, { who: ['late_delivery'], share: 3, levels: [39, 39] }, { who: ['shelf_bear'], share: 1 }],
    grounds: ['dead_wood*2', 'cairns*2', 'paupers', 'ice_ruin'],
  },
  blue_wall: {
    name: 'The Blue Wall', blurb: 'The first evening\'s snow, right at the bottom, as thin as a tablecloth. Everything after it is on top.', levels: [40, 41], at: by('palewaste_landmark_1', { want: ['open', 'flat'], within: 130 }), r: 175, heart: 'the_first_evening', every: 40,
    packs: [{ who: ['snow_bearer', 'snow_caller'], share: 3 }, { who: ['heavy_delivery'], share: 3 }, { who: ['late_delivery', 'small_delivery', 'small_delivery'], share: 2 }, { who: ['edge_crab'], share: 1, want: 'shore' }],
    grounds: ['tor*3', 'ice_ruin*2', 'diggings'],
  },
  skylights: {
    name: 'The Skylights', blurb: 'A palace roof, level with the snow. There are lights on down there, and nobody has sat down.', levels: [39, 41], at: by('winter_court', { want: ['open', 'flat'], within: 90 }), r: 175, heart: 'nobody_has_sat_down', every: 38,
    packs: [{ who: ['footman', 'court_fiddle'], share: 3, levels: [40, 40] }, { who: ['footman', 'lady_in_waiting'], share: 3, levels: [40, 40] }, { who: ['court_fiddle', 'court_fiddle'], share: 1, levels: [41, 41] }, { who: ['lamp_moth', 'lamp_moth', 'lamp_moth'], share: 1, levels: [39, 39] }],
    grounds: ['ice_ruin*3', 'lamp_row', 'waiting_rows', 'paupers'],
  },
  frozen_quay: {
    name: 'The Frozen Quay', blurb: 'Ships, up to the rail in ice, a mile from any sea. One had been going to take everybody home.', levels: [38, 39], at: by('palewaste_ruin_3', { want: ['open', 'flat'], within: 120 }), r: 170, heart: 'all_aboard', every: 41,
    packs: [{ who: ['unseated', 'unseated'], share: 2 }, { who: ['shelf_bear'], share: 2 }, { who: ['bald_skua', 'bald_skua'], share: 3, levels: [38, 38] }, { who: ['bone_buyer', 'bone_slinger'], share: 3 }],
    grounds: ['wreck_line*4', 'boats*2', 'ice_ruin'],
  },
  the_rows: {
    name: 'The Rows', blurb: 'Bonechapel\'s field. Every stone has two names on it: who it is, and who is being him.', levels: [39, 40], at: by('bonechapel', 'n', 270, { want: ['open', 'flat'], within: 130 }), r: 175, heart: 'being_him', every: 40,
    packs: [{ who: ['bone_buyer', 'bone_slinger'], share: 3, levels: [39, 39] }, { who: ['no_rations'], share: 3, levels: [40, 40] }, { who: ['no_rations', 'no_rations'], share: 1, levels: [40, 40] }, { who: ['bald_skua', 'bald_skua'], share: 2, levels: [39, 39] }],
    grounds: ['burial*3', 'paupers*3', 'chapel_ruin'],
  },
  other_table: {
    name: 'The Other Table', blurb: 'Four hundred chairs, out on the ice, all different. Nobody is sitting on them either.', levels: [41, 42], at: by('palewaste_landmark_4', 'e', 110, { want: ['open', 'flat'], within: 110 }), r: 175, heart: 'all_different', every: 39,
    packs: [{ who: ['no_rations', 'no_rations'], share: 4 }, { who: ['no_rations', 'bone_slinger'], share: 2 }, { who: ['heavy_delivery'], share: 1 }],
    grounds: ['waiting_rows*5', 'lamp_row'],
  },
  cold_miles: {
    name: 'The Cold Miles', blurb: 'She got out of the coach along here. There is one set of footprints, and they keep stopping.', levels: [39, 40], at: by('waystone_51', 'e', 270, { want: ['open', 'flat'], within: 140 }), r: 180, heart: 'she_got_out_here', every: 42,
    packs: [{ who: ['late_delivery'], share: 3 }, { who: ['small_delivery', 'small_delivery', 'small_delivery'], share: 2, levels: [39, 39] }, { who: ['table_wolf', 'table_wolf'], share: 3, levels: [39, 39] }, { who: ['shelf_bear'], share: 1, levels: [40, 40] }],
    grounds: ['convoy*2', 'paupers', 'lamp_row', 'dead_wood', 'travellers'],
  },
  kings_teeth: {
    name: 'The King\'s Teeth', blurb: 'Nine white peaks, and a gap. In Bonechapel they will tell you which nut.', levels: [41, 42], at: by('palewaste_landmark_2', { want: ['open'], within: 150 }), r: 200, heart: 'which_nut', every: 42,
    packs: [{ who: ['heavy_delivery'], share: 3 }, { who: ['snow_bearer', 'snow_caller'], share: 3 }, { who: ['shelf_bear'], share: 2, levels: [41, 41] }, { who: ['late_delivery', 'late_delivery'], share: 1 }],
    grounds: ['tor*4', 'cairns*2', 'ice_ruin'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'frostmere', to: 'rimewatch' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['table_wolf', 'table_wolf'], share: 3 }, { who: ['shawl_ram'], share: 3 }, { who: ['bald_skua', 'bald_skua'], share: 2, want: 'open' }, { who: ['shelf_bear'], share: 1 }, { who: ['small_delivery', 'small_delivery'], share: 1 }],
  every: 60,
  landmarks: ['ice_ruin', 'broch', 'ice_ruin', 'chapel_ruin', 'ice_ruin', 'broch'],
  grounds: ['ice_ruin*8', 'tor*6', 'paupers*3', 'burial*2', 'dead_wood*3', 'cairns*4', 'burnt_hamlet*2', 'convoy*2', 'battle*3', 'bone_field*3', 'lamp_row*2', 'chapel_ruin'],
};

const CHIMNEYS = [['ruin_wall', 0, -3.4], ['rubble', 2.8, 0.6], ['rubble', -2.6, 1.4, 1], ['ember_brazier', 0, 1.8]] as const;
export const CAMPS: readonly CampDraft[] = [
  { area: 'kitchen_garden', look: [['fence', -4, 0, 1.57], ['fence', 4, 0, 1.57], ['flower_bed', -1.6, -1.2], ['flower_bed', 1.6, -1.2], ['flower_bed', 0, 1.8], ['crates', 3, 3.4]], n: 5, things: { bed_label: 1, cold_frame: 1 }, apart: 60 },
  { area: 'low_town', look: CHIMNEYS, n: 5, who: ['footman', 'footman'], levels: [37, 37], things: { chimney_pot: 1 }, apart: 56 },
  { area: 'low_town', look: [['ruin_house', 0, -3], ['barrels', 3.6, 1.2], ['crates', -3.4, 1.4]], n: 3, who: ['table_wolf', 'table_wolf'], apart: 60 },
  { area: 'kings_road', look: 'dig', n: 4, who: ['bone_buyer', 'bone_slinger'], things: { road_shaft: 1 }, apart: 58 },
  { area: 'old_gate', look: [['ruin_wall', -5, 0], ['ruin_wall', 5, 0], ['banner', -2.6, -1], ['banner', 2.6, -1], ['ember_brazier', 0, 2.4]], n: 4, who: ['gate_sentry', 'court_archer'], things: { sentry_box: 1 }, apart: 60 },
  { area: 'old_gate', look: [['stone_gate', 0, 0]], n: 1, at: by('old_gate', { want: 'flat', within: 40 }) },
  { area: 'shafts', look: 'dig', n: 6, who: ['bone_buyer', 'bone_buyer'], things: { open_shaft: 1 }, apart: 54 },
  { area: 'cold_stairs', look: 'barrow', n: 2, who: ['footman', 'lady_in_waiting'] },
  { area: 'iced_hall', look: CHIMNEYS, n: 4, who: ['unseated', 'unseated'], levels: [38, 39], things: { place_card: 1 }, apart: 58 },
  { area: 'breaking_edge', look: 'wreck', n: 2, who: ['edge_crab'] },
  { area: 'long_silence', look: [['tent', -3, -1.6, 0.6], ['hide_hut', 3.4, -1, -0.5], ['crates', 0, 3], ['pelt_rack', -3.6, 3]], n: 4, who: ['snow_bearer', 'snow_bearer'], levels: [39, 39], things: { delivery_note: 1 }, apart: 60 },
  { area: 'blue_wall', look: [['hide_hut', 0, -2.4], ['crates', 3, 1.6], ['barrels', -3, 1.2]], n: 3, who: ['snow_bearer', 'snow_caller'], things: { old_layer: 1 }, apart: 60 },
  { area: 'skylights', look: [['ruin_wall', -4.6, 0, 1.57], ['ruin_wall', 4.6, 0, 1.57], ['candle_cluster', 0, 1.2], ['candle_cluster', 1.4, -1.6]], n: 6, who: ['footman', 'court_fiddle'], things: { pane: 1 }, apart: 50 },
  { area: 'frozen_quay', look: 'wreck', n: 4, who: ['unseated', 'unseated'], things: { sea_chest: 1 }, apart: 56 },
  { area: 'the_rows', look: 'graves', n: 6, who: ['bone_buyer', 'bone_slinger'], things: { lifted_stone: 1 }, apart: 52 },
  { area: 'other_table', look: [['market', 0, 0, 0.3], ['crates', 3.4, 1.8], ['crates', -3.2, 2.2], ['log_pile', 0, -4]], n: 5, who: ['no_rations', 'no_rations'], things: { borrowed_chair: 2 }, apart: 56 },
  { area: 'cold_miles', look: [['cart', 0, 0, 0.7], ['crates', 2.6, 1.6], ['lamp_post', -2.4, 1]], n: 1, at: by('cold_miles', { want: 'flat', within: 60 }), things: { coach_door: 1 } },
  { area: 'kings_teeth', look: [['hide_hut', 0, -2.4], ['crates', 3, 1.6], ['pelt_rack', -3, 1.2]], n: 3, who: ['snow_bearer', 'snow_caller'], apart: 70 },
  // Worth finding, and nobody sends one there: a skittle alley, and somebody who had been winning.
  { area: 'frozen_quay', look: [['fence', -1.6, 0, 1.57], ['fence', 1.6, 0, 1.57], ['barrels', 0, -4.4], ['training_dummy', 2.8, 3.4]], n: 1 },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'officer_of_watch', level: 38, area: 'old_gate', look: 'watch', guards: ['gate_sentry'] },
  { enemy: 'below_the_salt', level: 38, area: 'iced_hall', look: 'ruin', guards: ['unseated'] },
  { enemy: 'rendle', level: 39, area: 'the_rows', look: 'bandits', guards: ['bone_buyer'] },
  { enemy: 'consignment', level: 40, area: 'long_silence', look: 'stones' },
  { enemy: 'interest', level: 41, area: 'blue_wall', look: 'tents', guards: ['snow_bearer'] },
  { enemy: 'toastmaster', level: 42, area: 'skylights', look: 'ruin', guards: ['footman'] },
  { enemy: 'mister_muff', level: 39, area: 'frozen_quay', places: 3 },
  { enemy: 'cushion', level: 41, area: 'skylights', places: 3 },
  { enemy: 'late_coach', level: 38, area: 'cold_miles', places: 4 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['table_wolf', 'table_wolf', 'table_wolf'], level: 36, from: 'kitchen_garden', to: 'low_town' },
  { who: ['gate_sentry', 'gate_sentry'], level: 38, from: 'old_gate', to: 'shafts' },
  { who: ['bone_buyer', 'bone_buyer'], level: 38, from: 'kings_road', to: 'low_town' },
  { who: ['snow_bearer', 'snow_bearer'], level: 40, from: 'blue_wall', to: 'long_silence' },
  { who: ['no_rations', 'no_rations'], level: 41, from: 'other_table', to: 'the_rows' },
];
