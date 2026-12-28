import { by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Highmarch: one long slope on the west side of the mountains, cut by three valleys. Stanmoor and its
 * Varrick in the middle one, Galehold and its Tolm in the north, between them a ring, a wall and seventy-two years.
 * In the south the road goes past Ledder's Bar and the mines of Craghollow, and over the pass into the gold country.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  stanmoor: {
    name: 'Stanmoor', blurb: 'The hall of the Varrick. Mind the step, somebody famous fell down it. Ask anybody who.', kind: 'town', at: by('town'), wall: 'palisade', postern: 's', guards: 6, villagers: 9,
    build: ['well', 'notice_board', 'market*2', 'banner', 'mead_hall', 'inn', 'store', 'smithy', 'armory', 'storehouse', 'longhouse*3', 'cottage*8', 'carved_post*4', 'barn*2', 'haystack*3', 'field*2'],
  },
  ledders_bar: { name: 'Ledder\'s Bar', blurb: 'One pole across one road. A silver to go through, or a good excuse.', kind: 'village', at: by('camp#3', { want: ['road', 'flat'], within: 130 }), build: ['notice_board', 'banner', 'watchtower', 'townhouse*2', 'store', 'cottage*3', 'cart*2', 'crates*2'], guards: 3, villagers: 4 },
  craghollow: {
    name: 'Craghollow', blurb: 'Forty doors, forty lamps, forty pairs of boots. They count again at six.', kind: 'village', at: by('village#2'), guards: 2, villagers: 5,
    build: ['well', 'notice_board', 'inn', 'smithy', 'store', 'storehouse', 'mine_entrance', 'cottage*9', 'log_pile*3', 'ore_cart*2'],
  },
  galehold: {
    name: 'Galehold', blurb: 'The hall of the Tolm. Everything is tied on, and most of it is singing.', kind: 'village', at: by('village#1'), wall: 'stone_wall', guards: 4, villagers: 6,
    build: ['well', 'notice_board', 'mead_hall', 'inn', 'smithy', 'store', 'longhouse*2', 'cottage*6', 'hide_hut*3', 'carved_post*3', 'storehouse'],
  },
  ring: { name: 'The Clansmen\'s Ring', blurb: 'Neutral ground, by order. The score is chalked on the biggest stone. So is the goat.', kind: 'camp', at: by('camp#1'), build: ['campfire', 'notice_board', 'tent*3', 'rune_stone*4', 'banner'], guards: 2 },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  home_grass: {
    name: 'The Home Grass', blurb: 'The best grazing in the Highmarch, and nine cows who have seen all of it, from both sides.', levels: [20, 21], at: by('landmark#4', { want: 'flat', within: 60 }), r: 185, heart: 'nine_cows', every: 38,
    packs: [{ who: ['hill_ram'], share: 3 }, { who: ['tolm_raider', 'tolm_raider'], share: 3 }, { who: ['tolm_raider', 'tolm_slinger'], share: 3 }, { who: ['scree_wolf', 'scree_wolf'], share: 2 }],
    grounds: ['sheepfold*2', 'summer_huts', 'drove_road', 'pinfold', 'farm'],
  },
  broken_broch: {
    name: 'The Broken Broch', blurb: 'The Tolm broke it. In Galehold you will hear that the Varrick did. It is worth a point.', levels: [20, 21], at: by('ruin#1', { want: 'flat', within: 50 }), r: 180, heart: 'whose_banner', every: 39,
    packs: [{ who: ['scree_wolf', 'scree_wolf'], share: 3 }, { who: ['roof_crow', 'roof_crow'], share: 3 }, { who: ['hill_ram'], share: 2 }, { who: ['tolm_raider'], share: 1 }],
    grounds: ['broch*2', 'burnt_farm', 'wall_run*2', 'battle', 'cairns'],
  },
  tollgate_tower: {
    name: 'Tollgate Tower', blurb: 'The Ledders keep their stock here: ninety-nine verses, and what was left over from cutting them.', levels: [21, 22], at: by('ruin#3', { want: 'flat', within: 50 }), r: 165, heart: 'left_over_lines', every: 38,
    packs: [{ who: ['chorus_man', 'chorus_man'], share: 3 }, { who: ['chorus_man', 'prompter'], share: 3 }, { who: ['royal_stag'], share: 1 }, { who: ['roof_crow', 'roof_crow'], share: 1 }],
    grounds: ['verse_stones*2', 'broch', 'toll', 'robbers', 'mason_yard'],
  },
  march_wall: {
    name: 'The Old March Wall', blurb: 'Both clans knock it down at night. Every morning it is a yard higher.', levels: [22, 23], at: by('ruin#2', { want: 'flat', within: 50 }), r: 170, heart: 'a_yard_higher', long: 1.7, every: 39,
    packs: [{ who: ['tolm_raider', 'tolm_slinger'], share: 2 }, { who: ['varrick_raider', 'varrick_seer'], share: 2 }, { who: ['royal_stag'], share: 2 }, { who: ['shaggy_bull'], share: 2 }],
    grounds: ['wall_run*5', 'battle*2', 'clan_camp', 'burnt_hamlet'],
  },
  seven_cairns: {
    name: 'The Seven Cairns', blurb: 'They lie down at the end of the verse. Somebody is always just starting it again.', levels: [22, 23], at: by('landmark#3', { want: 'flat', within: 60 }), r: 170, heart: 'end_of_the_verse', every: 37,
    packs: [{ who: ['sung_dead', 'sung_dead'], share: 3 }, { who: ['sung_dead', 'sung_archer'], share: 3 }, { who: ['sung_dead'], share: 2 }, { who: ['sung_hero'], share: 1, levels: [23, 23] }],
    grounds: ['cairns*4', 'stone_row*2', 'burial', 'posts'],
  },
  summer_grass: {
    name: 'The Summer Grass', blurb: 'Up to the knee, and full of flowers nobody will admit to having noticed.', levels: [23, 24], at: by('founding#3', 'sw', 100, { want: 'flat', within: 70 }), r: 185, heart: 'nobody_noticed', every: 42,
    packs: [{ who: ['shaggy_bull'], share: 3 }, { who: ['royal_stag', 'royal_stag'], share: 2 }, { who: ['hill_bear'], share: 3 }, { who: ['scree_wolf', 'scree_wolf', 'scree_wolf'], share: 2 }],
    grounds: ['summer_huts*2', 'dew_pond', 'sheepfold', 'clan_camp', 'wind_cross'],
  },
  tips: {
    name: 'The Tips', blurb: 'Everything that was not iron, for two hundred years, in heaps. The oldest ones have trees on.', levels: [24, 25], at: by('craghollow', 's', 340, { want: 'flat', within: 80 }), r: 180, heart: 'two_hundred_years', every: 37,
    packs: [{ who: ['gallery_kin', 'gallery_kin'], share: 4 }, { who: ['gallery_kin', 'gallery_fuse'], share: 3 }, { who: ['pit_beetle', 'pit_beetle'], share: 2 }, { who: ['walking_spoil'], share: 2, levels: [24, 24] }],
    grounds: ['spoil_tips*3', 'diggings*2', 'burnt_hamlet', 'charcoal'],
  },
  upper_grazings: {
    name: 'The Upper Grazings', blurb: 'The best grazing in the Highmarch, according to the Tolm. The same nine cows agree.', levels: [22, 23], at: by('camp#4', { want: 'flat', within: 60 }), r: 180, heart: 'nine_names', every: 38,
    packs: [{ who: ['varrick_raider', 'varrick_raider'], share: 3 }, { who: ['varrick_raider', 'varrick_seer'], share: 3 }, { who: ['shaggy_bull'], share: 1 }, { who: ['hill_bear'], share: 4 }, { who: ['roof_crow', 'roof_crow'], share: 4 }],
    grounds: ['drove_road', 'shearing', 'sheepfold*2', 'wind_cross', 'den'],
  },
  clatter_falls: {
    name: 'Clatter Falls', blurb: 'So loud that one has to shout, and so beautiful that one does. There is still a table.', levels: [23, 24], at: by('landmark#1', { want: 'flat', within: 60 }), r: 165, heart: 'still_a_table', every: 40,
    packs: [{ who: ['sung_dead', 'sung_dead'], share: 2 }, { who: ['crag_harpy', 'crag_harpy'], share: 3 }, { who: ['hill_bear'], share: 2 }, { who: ['fledgling'], share: 2 }],
    grounds: ['cairns*2', 'tor', 'drovers_halt', 'sheep_wash', 'stone_row'],
  },
  cairn_camp: {
    name: 'The Red Camp', blurb: 'Green and blue in one camp, at last. They have painted their faces and sharpened everything.', levels: [24, 25], at: by('camp#2', { want: 'flat', within: 50 }), r: 150, heart: 'sharpened_everything', every: 37,
    packs: [{ who: ['hothead', 'hothead'], share: 3 }, { who: ['hothead', 'red_seer'], share: 3 }, { who: ['hothead'], share: 1 }],
    grounds: ['war_camp*2', 'clan_camp', 'cairns', 'battle'],
  },
  gale_scarp: {
    name: 'The Gale Scarp', blurb: 'From up here one can hear every word they sing down in Galehold. That is the trouble.', levels: [23, 24], at: by('galehold', 'se', 390, { want: 'flat', within: 80 }), r: 175, heart: 'front_row', every: 40,
    packs: [{ who: ['march_ogre'], share: 2 }, { who: ['fledgling', 'fledgling'], share: 5 }, { who: ['crag_harpy'], share: 2 }, { who: ['royal_stag'], share: 1 }],
    grounds: ['tor*3', 'beacon', 'wind_cross', 'cairns'],
  },
  shaft_head: {
    name: 'The Shaft Head', blurb: 'Number Nine. The wheel is turning, and there is nobody at it.', levels: [24, 25], at: by('griffon_shaft'), r: 165, heart: 'nobody_at_it', every: 39,
    packs: [{ who: ['walking_spoil'], share: 3 }, { who: ['fledgling', 'fledgling'], share: 3 }, { who: ['pit_bats', 'pit_bats'], share: 2 }, { who: ['marchwing'], share: 1 }],
    grounds: ['diggings*3', 'spoil_tips*2', 'wood_yard', 'burnt_hamlet'],
  },
  giants_chair: {
    name: 'The Giant\'s Chair', blurb: 'It is a mountain with a dent in it. They take turns.', levels: [24, 25], at: by('landmark#2', { want: 'flat', within: 80 }), r: 175, heart: 'whose_turn', every: 42,
    packs: [{ who: ['walking_spoil', 'walking_spoil'], share: 2 }, { who: ['crag_harpy', 'crag_harpy'], share: 3 }, { who: ['hill_bear'], share: 2 }, { who: ['pass_giant'], share: 1, levels: [25, 25] }],
    grounds: ['tor*4', 'cairns*2', 'broch', 'clan_camp'],
  },
  long_valley: {
    name: 'The Long Valley', blurb: 'Neither clan claims it. Each of them wants it known that this is out of kindness.', levels: [24, 25], at: by('founding#1', 'w', 150, { want: 'flat', within: 80 }), r: 185, heart: 'kindly_left', every: 42,
    packs: [{ who: ['royal_stag', 'royal_stag'], share: 2 }, { who: ['march_ogre'], share: 2 }, { who: ['hill_bear', 'hill_bear'], share: 2 }, { who: ['old_tower'], share: 1 }, { who: ['fledgling', 'fledgling'], share: 1 }],
    grounds: ['drove_road*2', 'summer_huts', 'drovers_halt', 'broch', 'burnt_farm'],
  },
  north_gate: {
    name: 'The North Stones', blurb: 'Two uprights and no lintel. The lintel was the first thing the clans ever quarrelled about.', levels: [24, 25], at: by('gate#1', { want: 'flat', within: 80 }), r: 175, heart: 'item_one', every: 42,
    packs: [{ who: ['march_ogre'], share: 3 }, { who: ['scree_wolf', 'scree_wolf', 'scree_wolf'], share: 3 }, { who: ['old_tower'], share: 2 }, { who: ['shaggy_bull'], share: 1 }],
    grounds: ['stone_row*3', 'verse_stones', 'tor', 'battle'],
  },
  eyries: {
    name: 'The Eyries', blurb: 'Sixty nests. In fifty-eight of them is a miner\'s helmet.', levels: [25, 26], at: by('ruin#4', { want: 'flat', within: 80 }), r: 175, heart: 'sixty_nests', every: 41,
    packs: [{ who: ['marchwing'], share: 3 }, { who: ['fledgling', 'fledgling'], share: 3 }, { who: ['fledgling', 'fledgling', 'fledgling'], share: 1 }, { who: ['crag_harpy', 'crag_harpy'], share: 1 }],
    grounds: ['tor*4', 'den*2', 'diggings'],
  },
  proud_pass: {
    name: 'The Proud Pass', blurb: 'The only way over. They would let you through if you had not looked at them like that.', levels: [25, 26], at: by('waystone#2', { want: ['road', 'flat'], within: 90 }), r: 185, heart: 'eyes_down', long: 1.6, every: 44,
    packs: [{ who: ['pass_giant'], share: 3 }, { who: ['walking_spoil', 'walking_spoil'], share: 3 }, { who: ['crag_harpy', 'crag_harpy'], share: 2 }],
    grounds: ['tor*3', 'toll', 'convoy', 'cairns*2', 'battle'],
  },
  cold_grazing: {
    name: 'The Cold Grazing', blurb: 'Snow till June. Something up here has been trimming the hedges.', levels: [25, 26], at: by('harbour#1', { want: 'flat', within: 90 }), r: 175, heart: 'a_larger_sheep', every: 43,
    packs: [{ who: ['march_ogre', 'march_ogre'], share: 2 }, { who: ['march_ogre'], share: 3 }, { who: ['shaggy_bull', 'shaggy_bull'], share: 2 }, { who: ['scree_wolf', 'scree_wolf', 'scree_wolf'], share: 2 }],
    grounds: ['wind_cross*2', 'sheepfold', 'summer_huts', 'den', 'burnt_farm'],
  },
  ogre_ground: {
    name: 'The Outer Wall', blurb: 'A cliff, a quarter of a mile of it, with everything on it that ever happened here. It is not flattering.', levels: [25, 26], at: by('ogre_halls'), r: 112, heart: 'this_morning', every: 42,
    packs: [{ who: ['ogre_mason'], share: 3 }, { who: ['march_ogre'], share: 2 }, { who: ['ogre_drummer'], share: 2 }, { who: ['ogre_mason', 'ogre_drummer'], share: 1 }],
    grounds: ['tor*3', 'war_camp', 'battle*2', 'wall_run', 'den'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'dawnreach', to: 'stanmoor' }, { from: 'hollowdown', to: 'ledders_bar' }];

export const WILD: RegionDraft['wild'] = {
  packs: [
    { who: ['hill_ram'], share: 4, levels: [20, 24] }, { who: ['scree_wolf', 'scree_wolf'], share: 3 }, { who: ['roof_crow'], share: 2, levels: [21, 25] }, { who: ['royal_stag'], share: 3, levels: [21, 26] }, { who: ['shaggy_bull'], share: 2, levels: [21, 26] },
    { who: ['hill_bear'], share: 2, levels: [22, 26], want: 'wood' }, { who: ['crag_harpy'], share: 1, levels: [22, 26], want: 'high' }, { who: ['tolm_raider', 'tolm_raider'], share: 1, levels: [20, 23] }, { who: ['varrick_raider', 'varrick_raider'], share: 1, levels: [21, 24] },
  ],
  every: 60, calm: 15,
  landmarks: ['broch', 'beacon', 'broch', 'chapel_ruin', 'beacon', 'broch', 'beacon', 'broch'],
  grounds: ['wall_run*4', 'drove_road*3', 'wind_cross*2', 'summer_huts*2', 'drovers_halt*2', 'sheepfold*3', 'clan_camp*3', 'cairns*5', 'burnt_farm*3', 'broch*3', 'tor*5', 'battle*3', 'burnt_hamlet*2', 'diggings*2', 'toll*2', 'posts', 'convoy', 'beacon*2'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'home_grass', look: 'fold', n: 4, who: ['tolm_raider', 'tolm_slinger'], things: { stolen_cow: 2 }, apart: 70 },
  { area: 'home_grass', look: 'stones', n: 1 },
  { area: 'broken_broch', look: [['broken_tower', 0, 0], ['rubble', 6, 1.4], ['ruin_wall', -6.4, 2, 0.6]], n: 1, at: by('ruin#1', { want: 'flat', within: 30 }), things: { broch_nook: 2 } },
  { area: 'broken_broch', look: 'ruin', n: 3, who: ['scree_wolf', 'scree_wolf'], things: { broch_nook: 1 } },
  { area: 'tollgate_tower', look: 'bandits', n: 3, who: ['chorus_man', 'prompter'], things: { song_sheet: 1, stock_chest: 1 } },
  { area: 'tollgate_tower', look: [['round_tower', 0, 0], ['crates', 4.4, 1], ['cart', -4.6, 1.6, 0.7]], n: 1, things: { stock_chest: 2 }, at: by('ruin#3', { want: 'flat', within: 40 }) },
  { area: 'march_wall', look: [['stone_wall', -5, 0], ['stone_wall', 0, 0], ['stone_wall', 5, 0.3], ['rubble', 7.6, 2]], n: 4, who: ['varrick_raider', 'varrick_seer'], things: { wall_stone: 1 } },
  { area: 'seven_cairns', look: 'stones', n: 4, who: ['sung_dead', 'sung_archer'], things: { cairn_stone: 1 }, apart: 60 },
  { area: 'summer_grass', look: 'fire', n: 2 },
  { area: 'tips', look: 'dig', n: 3, who: ['gallery_kin', 'gallery_fuse'], things: { pit_prop: 1 } },
  { area: 'tips', look: 'warrens', n: 2, who: ['gallery_kin', 'gallery_fuse'], things: { pit_prop: 1 } },
  { area: 'upper_grazings', look: 'fold', n: 4, who: ['varrick_raider', 'varrick_seer'], things: { painted_cow: 2 }, apart: 70 },
  { area: 'upper_grazings', look: 'nest', n: 4, who: ['hill_bear'] },
  { area: 'upper_grazings', look: 'nest', n: 3, who: ['roof_crow', 'roof_crow'] },
  { area: 'cairn_camp', look: 'horde', n: 3, who: ['hothead', 'red_seer'], things: { edge_rack: 2 } },
  { area: 'gale_scarp', look: [['rubble', 0, 0], ['rubble', 2.6, 1, 2], ['log_pile', -3, 1.4], ['campfire', 0.6, 3.4]], n: 3, who: ['march_ogre'], things: { thrown_rock: 1 } },
  { area: 'shaft_head', look: 'dig', n: 3, who: ['walking_spoil', 'pit_bats'] },
  { area: 'giants_chair', look: 'stones', n: 1 },
  { area: 'north_gate', look: [['rune_stone', -3, 0, 0, 1.6], ['rune_stone', 3, 0, 0, 1.6]], n: 2 },
  { area: 'eyries', look: 'nest', n: 6, who: ['fledgling', 'fledgling'], things: { helmet_nest: 1 } },
  { area: 'proud_pass', look: 'cart', n: 3, who: ['pass_giant'], apart: 80 },
  { area: 'ogre_ground', look: [['rune_stone', -4, 0, 0, 1.4], ['rune_stone', 0, -0.4, 0, 1.7], ['rune_stone', 4, 0, 0, 1.4], ['scaffold', 1.4, 2.4]], n: 5, who: ['ogre_mason'], things: { carved_panel: 1 } },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'old_argument', level: 21, area: 'home_grass' },
  { enemy: 'refrain', level: 23, area: 'tollgate_tower', look: 'tents', guards: ['chorus_man'] },
  { enemy: 'gorrin', level: 24, area: 'cairn_camp', look: [['war_tent', 0, -4], ['war_banner', 3, -1], ['war_banner', -3, -1], ['ember_brazier', 0, 1.6]], guards: ['hothead'] },
  { enemy: 'kell', level: 24, area: 'seven_cairns', look: 'barrow' },
  { enemy: 'grandmother_gust', level: 25, area: 'eyries', look: [['bone_pile', 0, 0], ['log_pile', -3, 1]], at: by('eyries', { want: 'flat', within: 190 }) },
  { enemy: 'ugmund', level: 25, area: 'cold_grazing', look: [['throne_ruin', 0, -3], ['bone_pile', 3, 0], ['log_pile', -3.4, 0.4]], guards: ['march_ogre'] },
  { enemy: 'old_upright', level: 26, area: 'proud_pass', at: by('proud_pass', { want: ['road', 'flat'], within: 120 }) },
  { enemy: 'ninth_cow', level: 22, area: 'upper_grazings', places: 4 },
  { enemy: 'nobody', level: 23, area: 'seven_cairns', places: 3 },
  { enemy: 'umpires_goat', level: 21, area: 'march_wall', places: 3 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['tolm_raider', 'tolm_raider', 'tolm_slinger'], level: 21, from: 'home_grass', to: 'broken_broch' },
  { who: ['chorus_man', 'prompter'], level: 22, from: 'tollgate_tower', to: 'ledders_bar' },
  { who: ['varrick_raider', 'varrick_raider'], level: 22, from: 'march_wall', to: 'upper_grazings' },
  { who: ['hothead', 'hothead', 'red_seer'], level: 24, from: 'cairn_camp', to: 'north_gate' },
  { who: ['march_ogre'], level: 25, from: 'ogre_ground', to: 'cold_grazing' },
];
