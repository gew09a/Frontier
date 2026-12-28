import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Gloam. In the east, on a rise, Lastlight, where at midday it is grey. The road goes from
 * there over the bridge and round to Candlecross, and north past the lake to Dimhollow, where they do without. The
 * Unlit have the works beyond the lake, and on its eastern shore stands one tree nobody has tapped.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  lastlight: {
    name: 'Lastlight', blurb: 'One hour of grey, daily, at noon. Benches in three rows. They do not like to boast.', kind: 'village', at: by('village#2'), wall: 'palisade', guards: 4, villagers: 6,
    build: ['well', 'notice_board', 'inn', 'store', 'smithy', 'longhouse', 'cottage*7', 'storehouse', 'market', 'watchtower'],
  },
  last_lantern: { name: 'First Post', blurb: 'Two people and a ladder. Forty posts on the south road, and every one of them known by name.', kind: 'camp', at: by('waystone#1', { want: ['road', 'flat'], within: 90 }), build: ['campfire', 'notice_board', 'watchtower', 'tent*2', 'lamp_post*4', 'cart', 'barrels'], guards: 2 },
  candlecross: {
    name: 'Candlecross', blurb: 'Two hundred and eleven houses, every shutter closed. Say who you are and where you live.', kind: 'town', at: by('town'), wall: 'stone_wall', guards: 8, villagers: 9,
    build: ['well', 'notice_board', 'statue', 'market*2', 'guildhall', 'inn', 'store', 'smithy', 'armory', 'storehouse', 'chapel', 'mage_tower', 'townhouse*6', 'cottage*9', 'longhouse', 'watchtower'],
  },
  pilgrim_fire: { name: 'Pilgrim Fire', blurb: 'People come here to give up their light. The man who takes it has been trying to talk them out of it.', kind: 'camp', at: by('camp#2'), build: ['campfire', 'notice_board', 'tent*3', 'lodge', 'crates', 'log_pile'], guards: 2 },
  dimhollow: {
    name: 'Dimhollow', blurb: 'Ropes from door to door, and a great deal of cheerful noise. Please put that lamp away.', kind: 'village', at: by('village#1'), wall: 'fence', guards: 3, villagers: 6,
    build: ['well', 'notice_board', 'inn', 'longhouse', 'store', 'smithy', 'cottage*8', 'storehouse', 'barn', 'log_pile*2'],
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  noon_slope: {
    name: 'The Noon Slope', blurb: 'Benches, in rows, facing a hillside. At midday one can make out one\'s own knees.', levels: [35, 36], at: by('lastlight', 'e', 300, { want: 'flat', within: 70 }), r: 175, heart: 'one_hour_only', every: 39,
    packs: [{ who: ['soot_moth'], share: 3 }, { who: ['soot_moth', 'soot_moth'], share: 2 }, { who: ['eyeless_boar'], share: 3 }, { who: ['gloam_stalker'], share: 1 }],
    grounds: ['waiting_rows*4', 'lamp_row', 'hamlet', 'wall_run'],
  },
  the_round: {
    name: 'The Round', blurb: 'The south road, forty lamp posts long. It is the gaps one notices.', levels: [35, 36], at: between('last_lantern', 'lastlight', 0.44, { want: 'road', within: 90 }), r: 170, heart: 'number_forty', long: 1.6, turn: 'e', every: 38,
    packs: [{ who: ['thin_traveller'], share: 3 }, { who: ['snuffer', 'snuffer'], share: 2, levels: [36, 36] }, { who: ['old_watch'], share: 3, levels: [36, 36] }, { who: ['eyeless_boar'], share: 1 }, { who: ['lantern_eater'], share: 1, levels: [36, 36] }],
    grounds: ['lamp_row*4', 'burnt_hamlet', 'travellers', 'posts'],
  },
  high_numbers: {
    name: 'The High Numbers', blurb: 'A hundred and eighty to two hundred and eleven. The town never got as far as putting a wall round them.', levels: [36, 37], at: by('candlecross', 'e', 340, { want: 'flat' }), r: 155, heart: 'the_last_number', every: 37,
    packs: [{ who: ['thin_traveller', 'thin_traveller'], share: 3 }, { who: ['thin_traveller'], share: 2 }, { who: ['knocker'], share: 2 }, { who: ['knocker', 'dead_spark', 'dead_spark'], share: 4, levels: [37, 37] }],
    grounds: ['burnt_hamlet*3', 'burnt_farm', 'lamp_row', 'fields'],
  },
  ashgarden: {
    name: 'Ashgarden', blurb: 'Whatever was left over was burnt here. It has been raked into beds since, and planted. It comes up grey.', levels: [36, 37], at: by('ruin#2', 'nw', 100, { want: 'flat', within: 50 }), r: 175, heart: 'raked_every_day', every: 39,
    packs: [{ who: ['undertaker', 'undertaker'], share: 3 }, { who: ['undertaker'], share: 2 }, { who: ['snuffed_wick', 'snuffed_wick', 'snuffed_wick', 'snuffed_wick'], share: 3 }, { who: ['eyeless_boar'], share: 1 }],
    grounds: ['fields*3', 'charcoal*3', 'burial', 'burnt_farm'],
  },
  mourners_row: {
    name: 'Mourners\' Row', blurb: 'They stand in line and look south. One can walk along the front of them. They do not mind.', levels: [36, 37], at: by('landmark#2', { want: 'flat', within: 70 }), r: 185, heart: 'first_in_the_line', long: 1.7, turn: 'e', every: 38,
    packs: [{ who: ['thin_traveller'], share: 4 }, { who: ['thin_traveller', 'thin_traveller'], share: 3 }, { who: ['gloam_stalker'], share: 2 }, { who: ['grey_hart'], share: 1 }],
    grounds: ['burial*2', 'paupers*2', 'stone_row*2', 'chapel_ruin'],
  },
  black_tents: {
    name: 'The Black Tents', blurb: 'No fires. Low voices. Somebody has put out a chair for you.', levels: [37, 38], at: by('camp#3'), r: 170, heart: 'a_chair_for_you', every: 37,
    packs: [{ who: ['snuffer', 'snuffer'], share: 3 }, { who: ['snuffer', 'wickcutter'], share: 3 }, { who: ['evening_voice'], share: 2 }, { who: ['lampblack'], share: 1 }],
    grounds: ['robbers*2', 'war_camp', 'travellers', 'posts'],
  },
  blind_church: {
    name: 'The Blind Church', blurb: 'Eleven windows, bricked up. From the inside, and with great care.', levels: [37, 38], at: by('ruin#1'), r: 155, heart: 'bricked_from_within', every: 38,
    packs: [{ who: ['grave_light'], share: 3 }, { who: ['snuffer', 'evening_voice'], share: 3 }, { who: ['wickcutter'], share: 2 }, { who: ['white_bats'], share: 2 }],
    grounds: ['chapel_ruin*2', 'burial*2', 'wall_run'],
  },
  sleeping_firs: {
    name: 'The Sleeping Firs', blurb: 'They have not dropped a needle in ninety years, or put one out. Do not lean on them.', levels: [37, 38], at: by('rent_office', 'se', 345, { want: 'flat', within: 50 }), r: 150, heart: 'mind_the_crutches', every: 42,
    packs: [{ who: ['grey_hart', 'grey_hart'], share: 2 }, { who: ['gloam_stalker', 'gloam_stalker'], share: 3 }, { who: ['burnt_out'], share: 2, levels: [38, 38] }, { who: ['blind_adder'], share: 3 }],
    grounds: ['windfall*2', 'wood_yard', 'grove', 'dead_wood'],
  },
  wake_garden: {
    name: 'The Wake Garden', blurb: 'Raked paths, clipped yew, a lamp in the window. It is the only house here that leaves one there.', levels: [38, 39], at: by('wake_house'), r: 150, heart: 'clipped_on_thursdays', every: 37,
    packs: [{ who: ['trimmer'], share: 3 }, { who: ['trimmer', 'sitter'], share: 3 }, { who: ['sitter'], share: 2 }, { who: ['thin_traveller', 'thin_traveller'], share: 1 }],
    grounds: ['hedge_lane*3', 'farm', 'burial', 'lamp_row'],
  },
  blackwater: {
    name: 'The Blackwater', blurb: 'Quite still. There are lights in it, a long way down, in no pattern anybody knows from the sky.', levels: [38, 39], at: by('candlecross', 'n', 345, { want: 'shore', within: 110 }), r: 155, heart: 'a_good_catch', every: 34,
    packs: [{ who: ['lampblack'], share: 2 }, { who: ['knocker', 'knocker'], share: 1 }, { who: ['white_bats'], share: 8 }, { who: ['blind_adder'], share: 1 }],
    grounds: ['boats*2', 'dead_wood*2', 'wreck_line', 'posts'],
  },
  roperies: {
    name: 'The Long Ropes', blurb: 'Every path has a line along it at the height of the hand, and a knot where one should turn.', levels: [38, 39], at: by('landmark#4', { want: 'flat', within: 80 }), r: 200, heart: 'the_knot', every: 40,
    packs: [{ who: ['gloam_stalker', 'gloam_stalker'], share: 3 }, { who: ['white_bats', 'white_bats'], share: 2 }, { who: ['blind_adder'], share: 2 }, { who: ['burnt_out'], share: 2 }],
    grounds: ['withies*4', 'burnt_hamlet', 'lamp_row', 'wood_yard'],
  },
  lantern_heaps: {
    name: 'The Lantern Heaps', blurb: 'Tin and glass, as high as a house, sorted by year. Somebody has kept the paths between them clear.', levels: [39, 40], at: by('camp#4'), r: 190, heart: 'sorted_by_year', every: 38,
    packs: [{ who: ['snuffer', 'masked'], share: 3 }, { who: ['wickcutter', 'wickcutter'], share: 2 }, { who: ['lantern_eater'], share: 3 }, { who: ['lampblack', 'lampblack'], share: 1 }],
    grounds: ['diggings*3', 'lamp_row*2', 'foundry'],
  },
  still_pool: {
    name: 'The Still Pool', blurb: 'It has not heard that it is dark. Look in, and it is about eleven in the morning.', levels: [39, 40], at: by('founding#1', 'w', 130, { want: 'flat', within: 80 }), r: 160, heart: 'eleven_in_the_morning', every: 42,
    packs: [{ who: ['grey_hart', 'grey_hart'], share: 3 }, { who: ['grave_light', 'grave_light'], share: 3 }, { who: ['knocker', 'knocker'], share: 2 }, { who: ['burnt_out'], share: 1 }],
    grounds: ['grove*2', 'waiting_rows', 'dead_wood', 'boats'],
  },
  curtains: {
    name: 'The House of Curtains', blurb: 'There is music. All the curtains are drawn, and every guest will tell you what a fine afternoon it is.', levels: [39, 40], at: by('ruin#3', 's', 60, { want: 'flat', within: 50 }), r: 180, heart: 'a_fine_afternoon', every: 38,
    packs: [{ who: ['guest', 'guest'], share: 3 }, { who: ['guest', 'footman'], share: 3 }, { who: ['footman'], share: 2 }, { who: ['small_orchestra'], share: 1, levels: [40, 40] }],
    grounds: ['farm*2', 'hedge_lane*2', 'burial', 'waiting_rows', 'lamp_row'],
  },
  abbey_ground: {
    name: 'The Works', blurb: 'A long hall, a tower with a hoist, and bricks where the windows were. One note, held.', levels: [40, 41], at: by('unlit_abbey'), r: 185, heart: 'one_note_held', every: 38,
    packs: [{ who: ['masked', 'snuffer'], share: 3 }, { who: ['masked', 'wickcutter'], share: 3 }, { who: ['evening_voice', 'evening_voice'], share: 2 }, { who: ['lantern_eater'], share: 1 }],
    grounds: ['chapel_ruin*3', 'burial*2', 'wall_run'],
  },
  unlit_tree: {
    name: 'The Unlit Tree', blurb: 'It is so much larger than anything near it that one takes it for the hill.', levels: [40, 41], at: by('landmark#1', { want: 'flat', within: 60 }), r: 160, every: 40, heart: 'never_tapped',
    packs: [{ who: ['burnt_out'], share: 2 }, { who: ['masked', 'evening_voice'], share: 3 }, { who: ['knocker', 'knocker'], share: 2 }, { who: ['trimmer', 'trimmer'], share: 2 }],
    grounds: ['dead_wood*3', 'grove', 'stone_row', 'den'],
  },
  rent_office: {
    name: 'The Rent Office', blurb: 'A brass plate, polished. Behind the door something has been piling up since the door was last opened.', levels: [40, 41], at: by('ruin#4', 'se', 80, { want: 'flat', within: 60 }), r: 175, heart: 'please_push', every: 40,
    packs: [{ who: ['old_clerk'], share: 3 }, { who: ['old_clerk', 'grave_light'], share: 3 }, { who: ['knocker', 'knocker', 'knocker'], share: 2 }, { who: ['old_watch', 'old_watch'], share: 1 }],
    grounds: ['burnt_hamlet*2', 'lamp_row', 'posts', 'farm'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'dawnreach', to: 'candlecross' }];

export const WILD: RegionDraft['wild'] = {
  packs: [
    { who: ['thin_traveller'], share: 4 }, { who: ['gloam_stalker'], share: 3 }, { who: ['gloam_stalker', 'gloam_stalker'], share: 1 }, { who: ['eyeless_boar'], share: 3, levels: [35, 38] }, { who: ['grey_hart'], share: 2 },
    { who: ['soot_moth'], share: 2, levels: [35, 38] }, { who: ['blind_adder'], share: 2, levels: [37, 41] }, { who: ['white_bats'], share: 1, levels: [37, 41] }, { who: ['burnt_out'], share: 1, levels: [38, 41] }, { who: ['snuffer', 'snuffer'], share: 1 },
  ],
  every: 60, calm: 46,
  landmarks: ['chapel_ruin', 'broch', 'beacon', 'chapel_ruin', 'broch', 'beacon'],
  grounds: ['lamp_row*5', 'burnt_hamlet*4', 'burnt_farm*3', 'dead_wood*4', 'chapel_ruin*2', 'burial*3', 'paupers*2', 'posts*2', 'battle*3', 'wall_run*4', 'waiting_rows*2', 'windfall*2', 'hamlet'],
};

const HOUSE: CampDraft['look'] = [['cottage', 0, -3.4], ['lamp_post', 4.6, 1.2], ['fence', -4.4, 2, 0.1], ['log_pile', 4.4, -3.6, 1.5]];
export const CAMPS: readonly CampDraft[] = [
  { area: 'noon_slope', look: [['fence', -4, 0], ['fence', 0, 0], ['fence', 4, 0], ['fence', -4, 3], ['fence', 0, 3], ['fence', 4, 3], ['signpost', 6.8, 1.4]], n: 3, things: { bench: 2 }, at: by('noon_slope', { want: 'flat' }) },
  { area: 'noon_slope', look: 'nest', n: 3, who: ['eyeless_boar', 'eyeless_boar'] },
  { area: 'the_round', look: [['lamp_post', 0, 0], ['cart', 3.4, 1.6, 0.9], ['barrels', -2.4, 1.4]], n: 3, who: ['snuffer', 'snuffer'], levels: [36, 36], at: by('the_round', { want: 'road' }) },
  { area: 'the_round', look: 'watch', n: 1, who: ['old_watch', 'old_watch'], levels: [36, 36] },
  { area: 'high_numbers', look: HOUSE, n: 5, who: ['thin_traveller', 'thin_traveller'], things: { chink: 1, shutter: 1 }, apart: 52 },
  { area: 'high_numbers', look: HOUSE, n: 1, who: ['knocker', 'dead_spark', 'dead_spark'], levels: [37, 37], things: { chink: 1, shutter: 1 }, apart: 52 },
  { area: 'ashgarden', look: [['flower_bed', -2, 0], ['flower_bed', 2, 0], ['flower_bed', -2, 3], ['flower_bed', 2, 3], ['rubble', 5, -2]], n: 5, who: ['snuffed_wick', 'snuffed_wick', 'snuffed_wick'], things: { ash_bed: 1 } },
  { area: 'mourners_row', look: [['gravestone', -6, 0], ['gravestone', -3, 0.3, 0.1], ['gravestone', 0, 0], ['gravestone', 3, -0.2, -0.1], ['gravestone', 6, 0.2]], n: 4, who: ['thin_traveller', 'thin_traveller', 'thin_traveller'] },
  { area: 'black_tents', look: [['war_tent', 0, -5], ['war_tent', 5.4, -1.6, -0.9], ['war_tent', -5.4, -1.6, 0.9], ['crates', 0, 1.6]], n: 4, who: ['snuffer', 'wickcutter', 'evening_voice'], levels: [37, 38] },
  { area: 'blind_church', look: 'graves', n: 3, who: ['grave_light', 'grave_light'], things: { church_stone: 2 } },
  { area: 'blind_church', look: [['abbey_front', 0, 7], ['abbey_wall', -5.6, 2.8, 1.57], ['abbey_wall', 5.6, 2.8, -1.57], ['abbey_tomb', 0, -4.6], ['abbey_saint', -3.2, -5], ['rubble', 4.6, -5.4]], n: 1, who: ['snuffer', 'evening_voice'], at: by('blind_church', { want: 'flat' }) },
  { area: 'sleeping_firs', look: 'stones', n: 2 },
  { area: 'sleeping_firs', look: 'nest', n: 3, who: ['blind_adder', 'blind_adder'] },
  { area: 'wake_garden', look: [['hedge', -4, 0, 1.57], ['hedge', 4, 0, 1.57], ['flower_bed', 0, -2.4], ['statue', 0, 2.4, 0, 0.7]], n: 4, who: ['trimmer', 'sitter'] },
  { area: 'blackwater', look: 'jetty', n: 3, who: ['knocker', 'lampblack'], at: by('blackwater', { want: 'shore' }) },
  { area: 'roperies', look: [['signpost', 0, 0], ['signpost', 5, 1.6], ['fence', 2.4, 0.8, 0.3], ['log_pile', -3, 2]], n: 5, who: ['gloam_stalker', 'white_bats'], things: { cut_rope: 1 } },
  { area: 'lantern_heaps', look: [['loot_pile', 0, 0, 0, 1.5], ['loot_pile', 3.6, 1.4, 1, 1.2], ['loot_pile', -3.2, 2.2, 2, 1.3], ['crates', 0.8, 4.4]], n: 7, who: ['snuffer', 'masked'], things: { dead_lantern: 1 } },
  { area: 'still_pool', look: 'shrine', n: 1 },
  { area: 'curtains', look: [['ruin_house', 0, -4], ['banner', -4, 0], ['banner', 4, 0], ['statue', 0, 3, 0, 0.7], ['hedge', -6, 3, 1.57], ['hedge', 6, 3, 1.57]], n: 5, who: ['guest', 'guest', 'footman'], things: { curtain: 1 } },
  { area: 'curtains', look: [['castle_tower', -7, -6], ['castle_wall', 0, -7], ['castle_tower', 7, -6], ['fountain', 0, 2]], n: 1, who: ['small_orchestra'], levels: [40, 40], at: by('curtains', { want: 'flat' }) },
  { area: 'abbey_ground', look: [['abbey_wall', -3.1, -5], ['abbey_wall', 3.1, -5], ['abbey_pillar', -3.6, 0], ['abbey_pillar', 3.6, 0], ['loot_pile', 0, 1.6]], n: 4, who: ['masked', 'evening_voice', 'snuffer'], levels: [40, 41] },
  { area: 'unlit_tree', look: 'stones', n: 1 },
  { area: 'unlit_tree', look: 'tents', n: 2, who: ['trimmer', 'trimmer', 'sitter'] },
  { area: 'rent_office', look: [['ruin_house', 0, -3], ['crates', 3.6, 0.6], ['crates', -3.4, 1], ['notice_board', 0.4, 3.4]], n: 5, who: ['old_clerk', 'old_clerk'], things: { unopened: 1 } },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'old_swallow', level: 36, area: 'the_round', look: [['lamp_post', 3.4, 0], ['lamp_post', -3.6, 0.6], ['bone_pile', 0, -2.6]] },
  { enemy: 'verdict', level: 37, area: 'ashgarden', look: [['ruin_wall', 0, -3], ['bone_pile', 2, 0.6], ['bone_pile', -2.4, 0.2]] },
  { enemy: 'deacon_hush', level: 38, area: 'blind_church', look: [['throne_ruin', 0, -4], ['candle_cluster', 3, 0], ['candle_cluster', -3, 0]], guards: ['snuffer'] },
  { enemy: 'soft', level: 39, area: 'roperies', look: 'nest', at: by('roperies', { want: 'flat', within: 180 }) },
  { enemy: 'evensong', level: 39, area: 'lantern_heaps', look: [['loot_pile', -4, -2, 0, 1.6], ['loot_pile', 4, -2, 1, 1.6], ['loot_pile', 0, -5, 2, 1.8]] },
  { enemy: 'landlord_north', level: 40, area: 'still_pool', look: 'stones' },
  { enemy: 'mr_fairlight', level: 40, area: 'curtains', look: [['throne_ruin', 0, -3.4], ['banner', -4, -2], ['banner', 4, -2]], guards: ['footman'] },
  { enemy: 'number_212', level: 38, area: 'high_numbers', places: 3 },
  { enemy: 'noon', level: 37, area: 'mourners_row', places: 3 },
  { enemy: 'else_shadow', level: 40, area: 'lantern_heaps', places: 3 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['old_watch', 'old_watch'], level: 36, from: 'the_round', to: 'high_numbers' },
  { who: ['snuffer', 'snuffer', 'evening_voice'], level: 37, from: 'black_tents', to: 'ashgarden' },
  { who: ['trimmer', 'sitter'], level: 38, from: 'wake_garden', to: 'blind_church' },
  { who: ['masked', 'wickcutter'], level: 40, from: 'abbey_ground', to: 'lantern_heaps' },
  { who: ['knocker', 'knocker', 'knocker'], level: 39, from: 'blackwater', to: 'high_numbers' },
];
