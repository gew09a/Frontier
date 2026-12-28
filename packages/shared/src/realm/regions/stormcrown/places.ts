import { by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of Stormcrown: peaks from end to end, and three ways up that do not meet. In the north Highanvil, where the
 * lightning goes home to. In the south-west the road from the Highmarch ends in a queue. In the south-east, by a tarn
 * above the clouds, is a gate, and somebody has oiled it. Between them graze the weather.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  highanvil: {
    name: 'Highanvil', blurb: 'Everybody here has been struck at least once. Touch the ground before you touch anybody.', kind: 'town', at: by('town'), wall: 'stone_wall', guards: 6, villagers: 8,
    build: ['well', 'notice_board', 'market', 'banner', 'mead_hall', 'inn', 'store', 'smithy*2', 'armory', 'storehouse', 'longhouse*3', 'cottage*7', 'watchtower*3', 'carved_post*3', 'log_pile*2'],
  },
  thunder_steps: {
    name: 'Thunder Steps', blurb: 'One street, in order of arrival. Please do not push. Nobody has moved since the wet spring.', kind: 'village', at: by('village#2'), guards: 2, villagers: 7,
    build: ['notice_board', 'campfire', 'inn', 'store', 'townhouse*2', 'cottage*8', 'storehouse', 'fence*3', 'barrels*2'],
  },
  eyrie: {
    name: 'The Eyrie', blurb: 'A gate, a yard, a kettle on. Below the wall there is only cloud, and it is being called by name.', kind: 'village', at: by('village#1'), guards: 1, villagers: 4,
    build: ['well', 'notice_board', 'lodge', 'longhouse', 'inn', 'store', 'cottage*4', 'hide_hut*3', 'barn*2', 'haystack*3', 'fence*2'],
  },
  rod_camp: { name: 'Rod Camp', blurb: 'Four hours on, four hours off, soup in between. Do not lean the rods together.', kind: 'camp', at: by('camp#3'), build: ['campfire', 'notice_board', 'tent*3', 'watchtower', 'weapon_rack', 'crates'], guards: 2 },
  climbers_rest: { name: 'Climbers\' Rest', blurb: 'The last hut. After this there is nothing but the view, and people who want their name on it.', kind: 'camp', at: by('camp#2'), build: ['campfire', 'notice_board', 'lodge', 'tent*2', 'log_pile*2', 'signpost'], guards: 1 },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  iron_gate: {
    name: 'The Iron Gate', blurb: 'A mile of spikes, each with a wire on it. If your hair stands up, sit down.', levels: [42, 43], at: by('gate#1', 'se', 150, { want: 'flat', within: 50 }), r: 150, heart: 'they_sent_what_they_had', every: 32,
    packs: [{ who: ['stray_squall'], share: 5 }, { who: ['storm_crow', 'storm_crow'], share: 2 }, { who: ['summit_wolf', 'summit_wolf'], share: 1 }, { who: ['scree_walker'], share: 1 }],
    grounds: ['posts*3', 'battle', 'tor'],
  },
  school: {
    name: 'The Lightning School', blurb: 'Four walls, forty desks, no roof. There was never any point in the roof.', levels: [42, 43], at: by('ruin#1', { want: 'flat', within: 60 }), r: 170, heart: 'out_in_the_sea', every: 38,
    packs: [{ who: ['spark', 'spark', 'spark'], share: 3 }, { who: ['spark', 'spark', 'spark', 'spark'], share: 2 }, { who: ['stray_squall'], share: 2 }, { who: ['prefect'], share: 1, levels: [43, 43] }],
    grounds: ['waiting_rows*3', 'burnt_hamlet', 'wall_run'],
  },
  observatory: {
    name: 'The Fallen Observatory', blurb: 'It was built to look at the stars. The clouds kept getting in the way, and were noted as a nuisance.', levels: [42, 43], at: by('ruin#2', 'n', 50, { want: 'flat', within: 60 }), r: 165, heart: 'noted_as_a_nuisance', every: 39,
    packs: [{ who: ['scree_walker'], share: 3 }, { who: ['cloud_moth', 'cloud_moth'], share: 3 }, { who: ['storm_crow', 'storm_crow'], share: 2 }, { who: ['crown_ram'], share: 1 }],
    grounds: ['broch*2', 'chapel_ruin', 'wall_run', 'beacon'],
  },
  rod_ridge: {
    name: 'The Rod Line', blurb: 'A row of people on a ridge in the rain, holding up iron. They wave.', levels: [42, 43], at: by('rod_camp', 'ne', 165, { want: 'flat', within: 50 }), r: 160, heart: 'one_night_off', every: 38,
    packs: [{ who: ['stray_squall', 'spark', 'spark'], share: 3 }, { who: ['stray_squall'], share: 3 }, { who: ['snow_yearling'], share: 2, levels: [43, 43] }, { who: ['crown_ram'], share: 1 }],
    grounds: ['posts*3', 'cairns', 'beacon'],
  },
  cloud_camp: {
    name: 'The Foot of It', blurb: 'Where people stop, look up, and remember something at home.', levels: [42, 43], at: by('camp#1', { want: 'flat', within: 60 }), r: 170, heart: 'something_at_home', every: 42,
    packs: [{ who: ['crown_ram', 'crown_ram'], share: 2 }, { who: ['summit_wolf', 'summit_wolf'], share: 3 }, { who: ['rain_thief'], share: 2, levels: [43, 43] }, { who: ['cloud_moth'], share: 1 }],
    grounds: ['travellers*2', 'clan_camp', 'cairns'],
  },
  dry_camp: {
    name: 'The Dry Camp', blurb: 'Nets, jars, and a great many empty barrels. They wash the plates with sand, from habit.', levels: [43, 44], at: by('ruin#4', { want: 'flat', within: 70 }), r: 170, heart: 'a_cupful', every: 37,
    packs: [{ who: ['rain_thief', 'cloud_netter'], share: 4 }, { who: ['rain_thief', 'rain_thief'], share: 3 }, { who: ['well_singer', 'rain_thief'], share: 2, levels: [44, 44] }],
    grounds: ['robbers*2', 'wood_yard', 'clan_camp'],
  },
  widow_tarn: {
    name: 'Widow Tarn', blurb: 'Suds. A very long line, and something on it that is still dripping.', levels: [43, 44], at: by('landmark#2', 'nw', 100, { want: 'flat', within: 60 }), r: 160, heart: 'whites_on_a_monday', every: 40,
    packs: [{ who: ['cloud_moth', 'cloud_moth'], share: 4 }, { who: ['snow_yearling'], share: 2 }, { who: ['gale_harpy'], share: 2 }, { who: ['unmilked'], share: 1, levels: [44, 44] }],
    grounds: ['withies*3', 'boats', 'burnt_farm'],
  },
  drying_ground: {
    name: 'The Drying Ground', blurb: 'Pegs as long as an arm. Whatever hung here has been taken in, or has left.', levels: [43, 44], at: by('town', 'se', 190, { want: 'flat', within: 40 }), r: 160, heart: 'it_turns_by_itself', every: 32,
    packs: [{ who: ['gale_harpy', 'gale_harpy'], share: 3 }, { who: ['cloud_moth', 'cloud_moth'], share: 2 }, { who: ['roc_chick', 'roc_chick'], share: 3 }, { who: ['fold_wall'], share: 1 }],
    grounds: ['withies', 'clan_camp'],
  },
  hanging_floors: {
    name: 'The Hanging Floors', blurb: 'Ledge above ledge, and on each of them somebody has hung up weather, and labelled it.', levels: [44, 45], at: by('cloud_vault'), r: 165, heart: 'not_sent', every: 38,
    packs: [{ who: ['mutter', 'mutter'], share: 3 }, { who: ['mutter'], share: 2 }, { who: ['unmilked'], share: 3 }, { who: ['hail_ewe'], share: 2 }],
    grounds: ['tor*3', 'diggings', 'withies'],
  },
  folds: {
    name: 'The Folds', blurb: 'Dry stone walls, in rings. Seventy years ago they stayed where they were put.', levels: [44, 45], at: by('landmark#4', { want: 'flat', within: 60 }), r: 165, heart: 'it_got_up', every: 39,
    packs: [{ who: ['fold_wall'], share: 4 }, { who: ['fold_wall', 'fold_wall'], share: 1 }, { who: ['stray_squall', 'stray_squall'], share: 2 }, { who: ['hail_ewe'], share: 2 }],
    grounds: ['sheepfold*5', 'wall_run*2'],
  },
  stone_choir: {
    name: 'The Stone Choir', blurb: 'They are always about to begin.', levels: [44, 45], at: by('ruin#3', 'w', 20, { want: 'flat', within: 50 }), r: 165, heart: 'about_to_begin', every: 42,
    packs: [{ who: ['choir_stone'], share: 3 }, { who: ['gale_harpy', 'gale_harpy'], share: 3 }, { who: ['fold_wall'], share: 2 }, { who: ['snow_yearling', 'snow_yearling'], share: 1 }],
    grounds: ['stone_row*4', 'cairns'],
  },
  near_cloud: {
    name: 'The Near Cloud', blurb: 'Pasture. It gives a little under the foot. Mind where you tread, they are lying down.', levels: [44, 45], at: by('eyrie', 's', 230, { want: 'flat', within: 50 }), r: 150, heart: 'from_the_left', every: 30,
    packs: [{ who: ['stray_squall', 'stray_squall'], share: 4 }, { who: ['unmilked'], share: 3 }, { who: ['snow_yearling', 'snow_yearling'], share: 2 }, { who: ['hail_ewe'], share: 1 }],
    grounds: ['sheepfold*3', 'wall_run', 'clan_camp'],
  },
  long_drive: {
    name: 'The Long Drive', blurb: 'The way down, forty paces wide, worn into the rock by something that never touched it.', levels: [44, 45], at: by('waystone#1', 'se', 120, { want: 'flat', within: 20 }), r: 175, heart: 'who_gets_what', every: 42,
    packs: [{ who: ['unmilked'], share: 3 }, { who: ['rain_thief', 'cloud_netter'], share: 2 }, { who: ['hail_ewe', 'hail_ewe'], share: 2 }, { who: ['weather_drake'], share: 1, levels: [45, 45] }],
    grounds: ['cairns*2', 'tor*2', 'posts', 'convoy'],
  },
  last_pitch: {
    name: 'The Last Pitch', blurb: 'Rope, a glove, a tin of biscuits, and a small flag, in case that was as far as one got.', levels: [44, 45], at: by('climbers_rest', 'sw', 165, { want: 'flat', within: 50 }), r: 155, heart: 'up_here', every: 32,
    packs: [{ who: ['nearly_there', 'nearly_there'], share: 3 }, { who: ['summit_wolf', 'summit_wolf', 'summit_wolf'], share: 2 }, { who: ['roc_chick', 'roc_chick'], share: 2 }, { who: ['nearly_there'], share: 1 }],
    grounds: ['travellers', 'cairns*2', 'paupers', 'tor'],
  },
  ledges: {
    name: 'Her Ledges', blurb: 'Ribs, bells, half a cart. She likes to eat with a view.', levels: [45, 46], at: by('founding#2', { want: 'flat', within: 70 }), r: 175, heart: 'like_a_nail_into_cheese', every: 36,
    packs: [{ who: ['roc_chick', 'roc_chick'], share: 3 }, { who: ['roc'], share: 3 }, { who: ['weather_drake'], share: 2 }],
    grounds: ['bone_field*2', 'tor*2', 'den'],
  },
  overdue: {
    name: 'The Overdue', blurb: 'They should have been down in the valleys years ago. They know it. They are very tight.', levels: [45, 46], at: by('founding#1', 'se', 60, { want: 'flat', within: 25 }), r: 160, heart: 'since_the_fourteenth_of_april', every: 40,
    packs: [{ who: ['unmilked', 'unmilked'], share: 3 }, { who: ['thunderhead'], share: 3 }, { who: ['hail_ewe', 'hail_ewe'], share: 2 }],
    grounds: ['tor*3', 'cairns', 'windfall'],
  },
  hammerhead: {
    name: 'Hammerhead', blurb: 'The last shoulder before the valleys. From here one sees where it rained, and where it did not.', levels: [45, 46], at: by('landmark#3', 's', 80, { want: 'flat', within: 60 }), r: 170, heart: 'where_it_rained', every: 42,
    packs: [{ who: ['weather_drake'], share: 3 }, { who: ['mountain_giant'], share: 2 }, { who: ['rain_thief', 'cloud_netter', 'well_singer'], share: 2 }],
    grounds: ['tor*2', 'beacon', 'battle*2', 'wall_run'],
  },
  crown: {
    name: 'The Top', blurb: 'The highest ground that one can walk to. There is a chair.', levels: [46, 47], at: by('founding#1', 'w', 125, { want: 'flat', within: 25 }), r: 155, heart: 'a_stone_a_night', every: 34,
    packs: [{ who: ['thunderhead'], share: 3 }, { who: ['mountain_giant'], share: 2 }, { who: ['unmilked', 'unmilked'], share: 2 }],
    grounds: ['cairns', 'tor'],
  },
  anvil_ground: {
    name: 'The Ring and the Rope', blurb: 'A rope as thick as a leg goes straight up into a red cloud. It is humming.', levels: [46, 47], at: by('anvil_of_storms', { want: 'flat', within: 60 }), r: 160, heart: 'hold_on', every: 34,
    packs: [{ who: ['thunderhead'], share: 3 }, { who: ['thunderhead', 'spark', 'spark', 'spark'], share: 1 }, { who: ['unmilked', 'unmilked'], share: 3 }],
    grounds: ['war_camp', 'foundry', 'tor', 'battle'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'highmarch', to: 'thunder_steps' }];

export const WILD: RegionDraft['wild'] = {
  packs: [
    { who: ['stray_squall'], share: 4 }, { who: ['crown_ram'], share: 3, levels: [42, 45] }, { who: ['summit_wolf', 'summit_wolf'], share: 3 }, { who: ['storm_crow'], share: 2 }, { who: ['cloud_moth'], share: 2 }, { who: ['scree_walker'], share: 2 },
    { who: ['roc_chick'], share: 1, levels: [43, 47] }, { who: ['unmilked'], share: 1, levels: [43, 47] },
  ],
  every: 62, calm: 36,
  landmarks: ['broch', 'beacon', 'broch', 'beacon', 'broch', 'beacon'],
  grounds: ['tor*7', 'cairns*6', 'wall_run*5', 'sheepfold*4', 'clan_camp*4', 'posts*3', 'broch*2', 'burnt_farm*2', 'battle*3', 'bone_field*2', 'travellers*2', 'beacon*2', 'toll'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'iron_gate', look: [['carved_post', 0, 0], ['carved_post', 4, 1], ['carved_post', -4, 0.6]], n: 4, who: ['storm_crow', 'storm_crow'], things: { ground_spike: 1 } },
  { area: 'school', look: [['ruin_wall', -5, -4], ['ruin_wall', 5, -4], ['ruin_wall', 0, -6], ['crates', -2, 0], ['crates', 0, 0], ['crates', 2, 0], ['notice_board', 0, -4]], n: 3, who: ['spark', 'spark', 'spark', 'spark'] },
  { area: 'observatory', look: [['broken_tower', 0, 0], ['rubble', 6, 1.6], ['ruin_wall', -6.4, 2, 0.6]], n: 1, at: by('ruin#2', { want: 'flat', within: 40 }), things: { lens: 2 } },
  { area: 'observatory', look: 'ruin', n: 3, who: ['scree_walker'], things: { lens: 1 } },
  { area: 'rod_ridge', look: [['weapon_rack', 0, 0], ['watchtower', 4.4, -2], ['campfire', -2.6, 1.4]], n: 2, who: ['stray_squall', 'spark', 'spark'] },
  { area: 'cloud_camp', look: 'tents', n: 2 },
  { area: 'dry_camp', look: 'tents', n: 5, who: ['rain_thief', 'cloud_netter', 'rain_thief'], things: { netted_calf: 1 } },
  { area: 'widow_tarn', look: [['fish_rack', -2, 0], ['fish_rack', 2, 0.4], ['barrels', 0, 2.4]], n: 4, who: ['cloud_moth', 'cloud_moth'], things: { washing: 1 } },
  { area: 'drying_ground', look: [['fish_rack', -3, 0], ['fish_rack', 0, 0], ['fish_rack', 3, 0]], n: 4, who: ['gale_harpy', 'gale_harpy'], things: { lost_bell: 2 } },
  { area: 'hanging_floors', look: [['gibbet', -3, 0], ['gibbet', 0, 0.6], ['gibbet', 3, 0], ['barrels', 0, 3]], n: 5, who: ['mutter', 'mutter'], things: { storm_label: 1 } },
  { area: 'folds', look: 'fold', n: 4, who: ['fold_wall'], things: { fallen_stone: 1 }, apart: 64 },
  { area: 'stone_choir', look: 'stones', n: 3, who: ['choir_stone'], things: { humming_stone: 1 } },
  { area: 'near_cloud', look: 'fold', n: 3, who: ['stray_squall', 'stray_squall'], things: { hollow_lick: 1 }, apart: 70 },
  { area: 'long_drive', look: 'cart', n: 2, who: ['rain_thief', 'cloud_netter'] },
  { area: 'last_pitch', look: 'fire', n: 3, who: ['nearly_there', 'nearly_there'] },
  { area: 'drying_ground', look: 'nest', n: 3, who: ['roc_chick', 'roc_chick'] },
  { area: 'ledges', look: 'nest', n: 4, who: ['roc_chick', 'roc_chick'] },
  { area: 'overdue', look: 'stones', n: 3, who: ['thunderhead'] },
  { area: 'crown', look: 'stones', n: 2, who: ['mountain_giant'] },
  { area: 'crown', look: 'stones', n: 1, who: ['mountain_giant', 'mountain_giant'] },
  { area: 'crown', look: [['tent', -2.4, -1], ['campfire', 0, 1.4], ['fence', 3, -1], ['banner', 4.4, 1.6], ['banner', 5.6, 0.8], ['banner', 5, 2.8]], n: 1, at: by('crown', { want: 'flat', within: 30 }) },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'headmaster', level: 43, area: 'school', look: [['ruin_wall', 0, -4], ['notice_board', 0, -2.4], ['crates', 2.4, 0]], guards: ['prefect'], at: by('school', { want: 'flat', within: 90 }) },
  { enemy: 'number_one', level: 43, area: 'rod_ridge', look: [['ruin_wall', 0, -3], ['signpost', 2, 0], ['fence', -3, 1.4]], at: by('thunder_steps', 'e', 150, { want: 'flat', within: 80 }) },
  { enemy: 'aunt_hail', level: 44, area: 'widow_tarn', at: by('widow_tarn', { want: 'flat', within: 130 }) },
  { enemy: 'harl_dry_well', level: 44, area: 'dry_camp', look: [['war_tent', 0, -4], ['barrels', 3, 0], ['barrels', -3, 0.4], ['campfire', 0, 2]], guards: ['rain_thief'], at: by('dry_camp', { want: 'flat', within: 130 }) },
  { enemy: 'long_fold', level: 45, area: 'folds', at: by('folds', { want: 'flat', within: 140 }) },
  { enemy: 'the_mutter', level: 45, area: 'hanging_floors', look: 'graves', at: by('hanging_floors', { want: 'flat', within: 140 }) },
  { enemy: 'her_upstairs', level: 46, area: 'ledges', look: 'nest', at: by('ledges', { want: 'flat', within: 150 }) },
  { enemy: 'fine_day', level: 43, area: 'cloud_camp', places: 3 },
  { enemy: 'last_weeks_fog', level: 44, area: 'stone_choir', places: 2 },
  { enemy: 'other_shoe', level: 46, area: 'overdue', places: 2 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['stray_squall', 'spark', 'spark'], level: 42, from: 'iron_gate', to: 'highanvil' },
  { who: ['rain_thief', 'cloud_netter'], level: 44, from: 'dry_camp', to: 'cloud_camp' },
  { who: ['unmilked'], level: 45, from: 'near_cloud', to: 'long_drive' },
  { who: ['hail_ewe', 'hail_ewe'], level: 45, from: 'long_drive', to: 'overdue' },
];
