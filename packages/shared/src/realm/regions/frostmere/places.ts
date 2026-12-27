import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of Frostmere. The roads meet at the south end of the great lake, where the people are; the west
 * shore belongs to those who used to live beneath it. North of the water one is in the House: first the
 * pantry, then the stairs, then the kitchen. Hubs and most areas hang on the towns and the two dungeons,
 * which stay where they are when the land is made anew.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  hearthmere: {
    name: 'Hearthmere', blurb: 'Four hundred hearths, very well swept, and a quilt in front of every one of them.', kind: 'town', at: by('frostmere_town'),
    build: ['well', 'statue', 'notice_board', 'market*3', 'guildhall', 'inn', 'store', 'smithy', 'armory', 'storehouse', 'chapel', 'townhouse*5', 'longhouse*2', 'cottage*8', 'barn', 'log_pile*4', 'haystack*2'], wall: 'palisade', guards: 5, villagers: 8,
  },
  elkford: {
    name: 'Elkford', blurb: 'Everything that goes north goes over somebody\'s shoulder here first.', kind: 'village', at: by('elkford'),
    build: ['well', 'notice_board', 'market', 'storehouse', 'inn', 'store', 'longhouse', 'cottage*6', 'barn*2', 'cart*3', 'crates*3'], wall: 'fence', guards: 3, villagers: 5,
  },
  pikestead: {
    name: 'Pikestead', blurb: 'Low doors, small windows, no talking. They are still getting used to the sky.', kind: 'village', at: by('pikestead'),
    build: ['campfire', 'notice_board', 'lodge', 'store', 'chapel', 'cottage*8', 'storehouse', 'log_pile*2'], guards: 1, villagers: 4,
  },
  lodge: { name: 'Trappers\' Lodge', blurb: 'One stove, eleven hooks for eleven hats. Two of the hooks are empty.', kind: 'camp', at: by('frostmere_camp_1'), build: ['campfire', 'notice_board', 'lodge', 'tent*2', 'log_pile*2', 'weapon_rack', 'barrels'], guards: 1 },
  column: { name: 'The Stopped Column', blurb: 'The tents are pitched one behind the other, in the order they arrived. Nobody has gone round to the front.', kind: 'camp', at: by('frostmere_camp_3'), build: ['campfire', 'war_tent*2', 'tent*3', 'cart', 'bone_totem', 'crates'] },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  // ── Where the people are ──
  draughts: {
    name: 'The Draughts', blurb: 'Forty farms, and you can see straight through every one of them.', levels: [30, 31], at: by('hearthmere', 's', 420, { want: ['open', 'flat'], within: 200 }), r: 210, heart: 'nine_quilts',
    packs: [{ who: ['shore_wolf', 'shore_wolf'], share: 3 }, { who: ['shore_wolf'], share: 2 }, { who: ['rime_hog'], share: 3 }], every: 40,
    grounds: ['burnt_farm*4', 'fields*3', 'farm', 'wall_run*2', 'mill'],
  },
  ice_sheds: {
    name: 'The Ice Sheds', blurb: 'Seven sheds of sawdust and winter. Something has been rearranging the stock.', levels: [31, 32], at: between('hearthmere', 'elkford', 0.45, { aside: -190, want: ['shore', 'flat'], within: 180 }), r: 165, heart: 'rearranged',
    packs: [{ who: ['shiver', 'shiver', 'shiver'], share: 3 }, { who: ['old_cold'], share: 4 }, { who: ['old_cold', 'shiver', 'shiver'], share: 2 }, { who: ['walking_block'], share: 2, levels: [32, 32] }], every: 39,
    grounds: ['wood_yard*3', 'hamlet', 'boats', 'diggings'],
  },
  stacks: {
    name: 'The Stacks', blurb: 'Doors, beds and churns on the open grass, house by house, with straw between.', levels: [32, 33], at: by('elkford', 'sw', 400, { want: ['open', 'flat'], within: 200 }), r: 190, heart: 'for_the_journey',
    packs: [{ who: ['house_porter'], share: 4 }, { who: ['gut_crow', 'gut_crow'], share: 3 }, { who: ['gut_crow'], share: 1 }, { who: ['shore_wolf', 'shore_wolf'], share: 1 }], every: 44,
    grounds: ['burnt_hamlet*2', 'fields*2', 'travellers', 'burnt_farm*2', 'convoy'],
  },
  neck: {
    name: 'The Neck', blurb: 'Dry land between two waters. There used to be no need to know about it.', levels: [31, 32], at: by('hearthmere', 'nw', 420, { want: ['open', 'flat'], within: 240 }), r: 165, heart: 'since_april',
    packs: [{ who: ['shore_wolf', 'shore_wolf'], share: 2 }, { who: ['gut_crow', 'gut_crow'], share: 2 }, { who: ['rag_elk'], share: 2, levels: [32, 32] }, { who: ['knocker'], share: 2, want: 'shore' }], every: 43,
    grounds: ['wall_run*3', 'battle*2', 'boats', 'beacon'],
  },
  roofless_shore: {
    name: 'The Roofless Shore', blurb: 'Long Candle, Drip Lane, Netmakers\' Corner. Streets, until the ceiling went.', levels: [32, 33], at: between('pikestead', 'hearthmere', 0.4, { want: ['shore', 'flat'], within: 240 }), r: 195, heart: 'the_last_ceiling',
    packs: [{ who: ['knocker', 'knocker'], share: 3 }, { who: ['knocker', 'knock_caller'], share: 3 }, { who: ['stove_crab'], share: 5 }], every: 36,
    grounds: ['burnt_hamlet*3', 'boats*2', 'wreck_line', 'paupers'],
  },
  standing: {
    name: 'Where They Stand', blurb: 'Fourteen mammoths, all facing the same way. The snow in front of them has no footprints in it.', levels: [32, 33], at: by('column', 'w', 330, { want: ['open', 'flat'], within: 220 }), r: 190, heart: 'the_first_of_them',
    packs: [{ who: ['sawn_bull'], share: 3, levels: [33, 33] }, { who: ['rag_elk'], share: 2 }, { who: ['trace_wolf', 'trace_wolf'], share: 2 }], every: 45,
    grounds: ['bone_field*2', 'stone_row*2', 'clan_camp', 'cairns'],
  },
  leaning_ice: {
    name: 'The Leaning Ice', blurb: 'The last blue there is, as tall as a church, and one man on a stool who swears to it.', levels: [33, 34], at: by('frostmere_landmark_2', { want: ['open', 'flat'], within: 120 }), r: 175, heart: 'swears_to_it',
    packs: [{ who: ['bailiff', 'bailiff'], share: 3 }, { who: ['bailiff', 'bailiff_bow'], share: 3 }, { who: ['old_cold'], share: 2 }, { who: ['walking_block'], share: 1 }], every: 41,
    grounds: ['ice_ruin*3', 'tor*2', 'cairns'],
  },
  // ── Up the lines ──
  hut_line: {
    name: 'The Hut Line', blurb: 'Eleven huts, a day apart for a man with traps. No door is ever bolted. That is the law.', levels: [32, 33], at: by('lodge', 'e', 300, { want: ['offroad', 'flat'], within: 120 }), r: 175, heart: 'leave_it_cut',
    packs: [{ who: ['trace_wolf', 'trace_wolf'], share: 3 }, { who: ['trace_wolf', 'shore_wolf', 'shore_wolf'], share: 1 }, { who: ['rag_elk'], share: 4 }, { who: ['lake_bear'], share: 2 }], every: 38,
    grounds: ['clan_camp*2', 'wood_yard*2', 'cairns', 'den'],
  },
  long_haul: {
    name: 'The Long Haul', blurb: 'Sledge ruts, frozen a foot deep. Heavy going south, light going north.', levels: [33, 34], at: by('mammoth_vault', 'e', 400, { want: ['open', 'flat'], within: 90 }), r: 170, heart: 'back_in_a_minute',
    packs: [{ who: ['ivory_man', 'ivory_man'], share: 3 }, { who: ['ivory_man', 'ivory_hook'], share: 3 }, { who: ['rag_elk'], share: 3 }, { who: ['lake_bear'], share: 1 }], every: 41,
    grounds: ['convoy*2', 'wood_yard', 'ice_ruin', 'diggings', 'paupers'],
  },
  stave_church: {
    name: 'The Stave Church', blurb: 'A full house, two hundred years running. Please be seated quietly.', levels: [33, 34], at: by('frostmere_ruin_2', { want: ['open', 'flat'], within: 140 }), r: 170, heart: 'please_be_seated',
    packs: [{ who: ['congregant', 'congregant'], share: 3 }, { who: ['congregant', 'cantor'], share: 3 }, { who: ['cantor'], share: 1 }], every: 38,
    grounds: ['chapel_ruin', 'burial*2', 'waiting_rows*2', 'wall_run'],
  },
  moot_stone: {
    name: 'The Moot Stone', blurb: 'A stone with two hands on it. One of them would cover a table.', levels: [33, 34], at: by('frostmere_landmark_3', { want: ['open', 'flat'], within: 120 }), r: 160, heart: 'two_hands',
    packs: [{ who: ['rag_elk'], share: 3 }, { who: ['trace_wolf', 'trace_wolf'], share: 2 }, { who: ['house_porter'], share: 1 }, { who: ['stove_crab'], share: 1, want: 'shore' }], every: 48,
    grounds: ['stone_row*2', 'clan_camp*2', 'cairns'],
  },
  // ── In the House ──
  pantry: {
    name: 'The Cold Pantry', blurb: 'Miles of moss with shelves in it. Please put things back where you found them.', levels: [34, 35], at: between('giants_kettle', 'mammoth_vault', 0.5, { want: ['open', 'flat'], within: 260 }), r: 210, heart: 'put_things_back',
    packs: [{ who: ['pantry_weevil', 'pantry_weevil', 'pantry_weevil'], share: 4 }, { who: ['scullion'], share: 3 }, { who: ['sawn_bull'], share: 1 }, { who: ['house_singer'], share: 1 }], every: 41,
    grounds: ['bone_field*2', 'clan_camp', 'den*2', 'peat_cut*2'],
  },
  white_goods: {
    name: 'White Goods', blurb: 'A winch, a hole in a hill, and tusks laid out by the pound.', levels: [34, 35], at: by('mammoth_vault', { want: ['open', 'flat'], within: 160 }), r: 185, heart: 'by_the_pound',
    packs: [{ who: ['ivory_man', 'ivory_hook'], share: 3 }, { who: ['ivory_man', 'ivory_man'], share: 2 }, { who: ['pantry_weevil', 'pantry_weevil', 'pantry_weevil'], share: 2 }], every: 40,
    grounds: ['diggings*3', 'bone_field*2', 'robbers'],
  },
  upstairs: {
    name: 'Upstairs', blurb: 'It really is a staircase. You will need both hands and somebody to push.', levels: [35, 36], at: by('giants_kettle', 'nw', 420, { want: ['high', 'flat'], within: 240 }), r: 190, heart: 'hold_the_banister',
    packs: [{ who: ['house_porter'], share: 3 }, { who: ['house_singer', 'scullion'], share: 3 }, { who: ['scullion', 'scullion'], share: 2 }], every: 45,
    grounds: ['tor*4', 'cairns', 'ice_ruin', 'clan_camp'],
  },
  kettle_rim: {
    name: 'The Rim', blurb: 'Red light on the underside of the clouds, and a smell of onions.', levels: [36, 37], at: by('giants_kettle'), r: 200, heart: 'smell_of_onions',
    packs: [{ who: ['kettle_hand'], share: 3 }, { who: ['scullion', 'scullion'], share: 4 }, { who: ['scullion', 'house_singer'], share: 3 }], every: 41,
    grounds: ['tor*2', 'war_camp*2', 'bone_field', 'battle'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'dawnreach', to: 'hearthmere' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['shore_wolf', 'shore_wolf'], share: 3 }, { who: ['rime_hog'], share: 2 }, { who: ['rag_elk'], share: 2 }, { who: ['gut_crow', 'gut_crow'], share: 2, want: 'open' }, { who: ['lake_bear'], share: 1 }, { who: ['stove_crab'], share: 1, want: 'shore' }],
  every: 60,
  landmarks: ['broch', 'beacon', 'chapel_ruin', 'broch', 'beacon', 'ice_ruin', 'beacon'],
  grounds: ['burnt_farm*4', 'burnt_hamlet*3', 'farm*2', 'fields*4', 'wall_run*6', 'clan_camp*4', 'ice_ruin*3', 'cairns*4', 'wood_yard*3', 'convoy*2', 'battle*3', 'bone_field*2', 'toll*2'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'draughts', look: 'farm', n: 5, who: ['shore_wolf', 'shore_wolf'], things: { bare_frame: 1, cold_hearth: 1 }, apart: 80 },
  { area: 'draughts', look: [['cottage', 0, -3], ['log_pile', -4.4, 0.6, 1.2], ['haystack', 5, 1.4]], n: 4, things: { bare_frame: 1, cold_hearth: 1 }, apart: 60 },
  { area: 'ice_sheds', look: [['barn', 0, -5], ['log_pile', -7, 2, 0.4], ['crates', 5, 3.4], ['cart', 3, 5.6, 1.2]], n: 4, who: ['old_cold'], things: { bare_block: 2 }, at: by('ice_sheds', { want: 'flat' }), apart: 52 },
  { area: 'stacks', look: [['crates', -4, 0], ['barrels', -2.2, -2.6], ['cart', 1.6, -3.4, 1.5], ['crates', 4.2, -1], ['haystack', 3.2, 3], ['crates', -1, 3.4]], n: 7, things: { packing_tag: 1 }, apart: 46 },
  { area: 'stacks', look: [['cart', 0, 0, 0.9], ['crates', 3, 1.4], ['log_pile', -3.4, 0.6, 0.4]], n: 2, who: ['house_porter'], things: { packing_tag: 1 } },
  { area: 'neck', look: 'jetty', n: 2 },
  { area: 'roofless_shore', look: 'jetty', n: 4, who: ['knocker', 'knock_caller'], at: by('roofless_shore', { want: 'shore' }) },
  { area: 'standing', look: 'bare', n: 3, who: ['sawn_bull'], levels: [33, 33] },
  { area: 'leaning_ice', look: [['scaffold', 0, -2], ['log_pile', -4, 1, 1], ['ore_cart', 3.4, 0.6, 0.7], ['tent', 5.4, -3.4]], n: 4, who: ['bailiff', 'bailiff_bow'], things: { long_saw: 2 } },
  { area: 'hut_line', look: [['cottage', 0, -3], ['log_pile', -4.6, -0.4, 1.5], ['pelt_rack', 4.6, 0.4, 0.3]], n: 7, things: { hut_woodpile: 1, laid_table: 1 }, apart: 62 },
  { area: 'long_haul', look: 'cart', n: 3, who: ['ivory_man', 'ivory_hook'] },
  { area: 'long_haul', look: 'bandits', n: 2, who: ['ivory_man', 'ivory_man', 'ivory_hook'] },
  { area: 'stave_church', look: [['chapel', 0, -7], ['gravestone', -5, 1.4], ['gravestone', -6.4, 3.6, 0.3], ['gravestone', 5.4, 1, -0.2], ['iron_fence', 0, 5.4]], n: 1, who: ['congregant', 'congregant', 'cantor'], things: { hymn_board: 1 }, at: by('stave_church', { want: 'flat' }) },
  { area: 'stave_church', look: 'graves', n: 3, who: ['congregant', 'cantor'], things: { hymn_board: 1 }, apart: 56 },
  { area: 'moot_stone', look: 'stones', n: 1, things: { moot_mark: 5 }, at: by('moot_stone', { want: 'flat' }) },
  { area: 'pantry', look: [['bone_pile', 0, 0], ['log_pile', -3.6, 1.2, 0.4, 1.8], ['rubble', 3.6, -1.6, 0, 1.6]], n: 5, who: ['scullion'], things: { salt_lump: 1 } },
  { area: 'white_goods', look: 'dig', n: 2, who: ['ivory_man', 'ivory_man', 'ivory_hook'], things: { marked_tusk: 2 } },
  { area: 'white_goods', look: 'tents', n: 2, who: ['ivory_man', 'ivory_hook'], things: { marked_tusk: 2 } },
  { area: 'upstairs', look: 'stones', n: 2 },
  { area: 'kettle_rim', look: 'horde', n: 3, who: ['scullion', 'scullion'], things: { pot_cupboard: 2 } },
  { area: 'kettle_rim', look: [['cage', 0, 0], ['cage', 3.6, 1, 0.6], ['ember_brazier', -2.6, 1.8]], n: 2, who: ['kettle_hand'], things: { pot_cupboard: 1 } },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'major', level: 32, area: 'hut_line', look: 'cart', guards: ['trace_wolf', 'trace_wolf'] },
  { enemy: 'third_at_fire', level: 33, area: 'hut_line', look: [['campfire', 0, 0], ['cottage', 0, -6], ['log_pile', -4, -2, 1.4]] },
  { enemy: 'number_nineteen', level: 33, area: 'ice_sheds', look: [['barn', 0, -7], ['rubble', 3, 1], ['crates', -4, 0.6]] },
  { enemy: 'dish_boy', level: 33, area: 'stacks', look: [['rubble', 0, 0], ['cart', 3.4, 2, 2.2], ['crates', -3, 1]] },
  { enemy: 'lodger', level: 33, area: 'roofless_shore', look: 'wreck', at: by('roofless_shore', { want: 'shore', within: 150 }) },
  { enemy: 'preacher_gall', level: 34, area: 'stave_church', look: 'barrow', guards: ['congregant'] },
  { enemy: 'sarn', level: 34, area: 'leaning_ice', look: 'watch', guards: ['bailiff'] },
  { enemy: 'mrs_purchase', level: 35, area: 'white_goods', look: 'bandits', guards: ['ivory_man'] },
  { enemy: 'under_cook', level: 36, area: 'kettle_rim', look: 'horde', guards: ['scullion'] },
  { enemy: 'snowman', level: 31, area: 'draughts', places: 4 },
  { enemy: 'aunt_stove', level: 33, area: 'roofless_shore', places: 3 },
  { enemy: 'mouser', level: 35, area: 'pantry', places: 4 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['shore_wolf', 'shore_wolf', 'shore_wolf'], level: 31, from: 'draughts', to: 'neck' },
  { who: ['trace_wolf', 'trace_wolf', 'trace_wolf', 'trace_wolf'], level: 32, from: 'hut_line', to: 'moot_stone' },
  { who: ['ivory_man', 'ivory_man'], level: 34, from: 'white_goods', to: 'long_haul' },
  { who: ['house_porter'], level: 34, from: 'upstairs', to: 'pantry' },
  { who: ['scullion', 'scullion'], level: 35, from: 'kettle_rim', to: 'pantry' },
];
