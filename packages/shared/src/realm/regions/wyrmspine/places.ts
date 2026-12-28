import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * How she lies. The head is in the west, the ribs in the east, one hand by the Cinderlands road; Drakewatch is in
 * the small of her back, and the river runs where the marrow did. North, over the shoulder, Scaler's Rest stands on
 * somebody who is only asleep. The further from the town, the older they are.
 * Much of it cannot be climbed: what stands here stands where feet get to.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  drakewatch: {
    name: 'Drakewatch', blurb: 'In the small of her back. It smells of soap, soup and singeing, and people ask whose you are.', kind: 'town', at: by('wyrmspine_town'),
    build: ['fountain', 'notice_board', 'market*3', 'guildhall', 'inn', 'store', 'smithy', 'armory', 'chapel', 'storehouse', 'mage_tower', 'townhouse*5', 'cottage*6', 'longhouse', 'watchtower'], wall: 'stone_wall', guards: 6, villagers: 9,
  },
  ribgate: {
    name: 'Ribgate', blurb: 'The gate is one rib. It took sixty oxen and a summer, and they are still arguing about the angle.', kind: 'village', at: by('ribgate'),
    build: ['well', 'notice_board', 'inn', 'store', 'smithy', 'storehouse', 'market*2', 'townhouse*2', 'cottage*4', 'cart'], guards: 4, villagers: 6,
  },
  scalers_rest: {
    name: 'Scaler\'s Rest', blurb: 'Everybody whispers. Take your boots off. No, now.', kind: 'village', at: by('scalers_rest'),
    build: ['notice_board', 'inn', 'lodge*2', 'cottage*6', 'storehouse', 'pelt_rack*2', 'log_pile'], guards: 2, villagers: 5,
  },
  bonepickers: {
    name: 'Bonepickers\' Camp', blurb: 'Hunters, their fires, and a knight who sells tickets to his grandfather.', kind: 'camp', at: by('wyrmspine_camp_1'),
    build: ['campfire', 'notice_board', 'lodge', 'tent*3', 'cart', 'pelt_rack', 'weapon_rack'], guards: 2, villagers: 2,
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  // ── Round the town: what is left on her, and who helps himself ──
  small_of_back: {
    name: 'The Last of Her', blurb: 'Seams of marrow as deep as a mine, in white bone. Each has a family\'s mark on it, and a padlock.', levels: [45, 46], at: between('drakewatch', 'ribgate', 0.36), r: 150, heart: 'a_door_for_every_family', every: 35,
    packs: [{ who: ['marrow_man', 'marrow_man'], share: 3 }, { who: ['marrow_man', 'marrow_slinger'], share: 2 }, { who: ['bone_beetle', 'bone_beetle', 'bone_beetle'], share: 3 }, { who: ['marrow_worm'], share: 1 }],
    grounds: ['diggings*4', 'bone_field', 'wood_yard'],
  },
  red_terraces: {
    name: 'The Red Terraces', blurb: 'Fields as neat as a drawer. The furrows are eleven feet wide, and end in the print of a chin.', levels: [45, 46], at: by('wyrmspine_landmark_3', 'sw', 35), r: 148, heart: 'to_keep_the_knights_off', every: 37,
    packs: [{ who: ['terrace_ram', 'terrace_ram'], share: 3 }, { who: ['hoodoo'], share: 2, levels: [46, 46] }, { who: ['quill_cat'], share: 2 }, { who: ['bone_beetle', 'bone_beetle', 'bone_beetle'], share: 1 }],
    grounds: ['wall_run*2', 'fields', 'tor'],
  },
  the_molt: {
    name: 'The Molt', blurb: 'They come here to get out of their old skins. It is polite to look the other way.', levels: [46, 47], at: by('wyrmspine_camp_3', 'nw', 55), r: 122, heart: 'look_the_other_way', every: 36,
    packs: [{ who: ['tender_drakeling', 'tender_drakeling'], share: 3 }, { who: ['ridge_drake'], share: 4, levels: [47, 47] }, { who: ['marrow_man', 'marrow_slinger'], share: 1 }],
    grounds: ['bone_field*3', 'den'],
  },
  marrow_run: {
    name: 'The Marrow Run', blurb: 'The river found her empty and moved in. Whatever the vats let go of ends up here, and sits.', levels: [45, 46], at: by('wyrmspine_bridge_1', 's', 55), r: 122, heart: 'it_has_set', long: 1.5, turn: 'n', every: 36,
    packs: [{ who: ['tallow'], share: 4 }, { who: ['marrow_man', 'marrow_man'], share: 2 }, { who: ['marrow_worm'], share: 1 }],
    grounds: ['boats', 'hurdles*2', 'bone_field', 'dead_wood'],
  },
  hatchery_yard: {
    name: 'The Hatchery Yard', blurb: 'Whitewash, geraniums, and a sign: Visitors Welcome on Sundays. Inside, no day is ever Sunday.', levels: [47, 48], at: by('red_hatchery', 'sw', 25), r: 106, heart: 'welcome_on_sundays', every: 33,
    packs: [{ who: ['provident_man', 'provident_man'], share: 3 }, { who: ['provident_man', 'provident_nurse'], share: 3 }, { who: ['under_bearer'], share: 2 }],
    grounds: ['waiting_rows'],
  },
  // ── Where nobody sends one ──
  rope_walk: {
    name: 'The Rope-Walk', blurb: 'Her sinews, hung up to dry, seventy-one years ago. They still go tight when it is about to rain.', levels: [45, 46], at: between('drakewatch', 'wyrmspine_camp_3', 0.44, { aside: 26 }), r: 118, heart: 'it_will_rain', every: 38,
    packs: [{ who: ['quill_cat'], share: 3 }, { who: ['carrion_judge', 'carrion_judge'], share: 3 }, { who: ['marrow_man', 'marrow_slinger'], share: 2 }, { who: ['terrace_ram'], share: 2 }],
    grounds: ['withies*3', 'wood_yard', 'convoy'],
  },
  knobs: {
    name: 'The Knobs of Her Back', blurb: 'One can count them, if one starts at the town. Somebody has, in chalk. He got to thirty and sat down.', levels: [46, 47], at: by('wyrmspine_gate_1'), r: 150, heart: 'then_he_sat_down', every: 38,
    packs: [{ who: ['rib_bats', 'rib_bats'], share: 3 }, { who: ['terrace_ram', 'terrace_ram'], share: 3 }, { who: ['quill_cat'], share: 3 }, { who: ['hoodoo'], share: 1 }],
    grounds: ['bone_field*3', 'tor*2', 'cairns'],
  },
  // ── East: ribs, hunters, and somebody who has lost five ──
  open_hand: {
    name: 'The Open Hand', blurb: 'Four fingers and a thumb, palm up, across the Cinderlands road. People leave pennies in it.', levels: [46, 47], at: by('wyrmspine_ruin_4', 'e', 45), r: 145, heart: 'pennies_in_it', every: 37,
    packs: [{ who: ['quill_cat'], share: 5 }, { who: ['bone_beetle', 'bone_beetle', 'bone_beetle'], share: 2 }, { who: ['rib_giant'], share: 1 }],
    grounds: ['waiting_rows', 'travellers', 'bone_field', 'cairns'],
  },
  the_ribs: {
    name: 'The Ribs', blurb: 'One can walk down the middle, as in a church. They have put their dead in there, there was room.', levels: [46, 47], at: by('wyrmspine_landmark_1', 'e', 38), r: 142, heart: 'as_in_a_church', every: 36,
    packs: [{ who: ['rib_bats', 'rib_bats'], share: 3 }, { who: ['quill_cat'], share: 2 }, { who: ['rib_giant'], share: 1 }, { who: ['bone_beetle', 'bone_beetle', 'bone_beetle'], share: 2 }],
    grounds: ['burial*2', 'paupers', 'bone_field*2', 'chapel_ruin'],
  },
  scorched_tents: {
    name: 'The Scorched Tents', blurb: 'There were thirty hunters. She came in low, on a Thursday, during the soup.', levels: [47, 47], at: by('wyrmspine_camp_2'), r: 128, heart: 'during_the_soup', every: 38,
    packs: [{ who: ['rattle_drake'], share: 2 }, { who: ['tender_drakeling', 'tender_drakeling'], share: 3 }, { who: ['carrion_judge', 'carrion_judge'], share: 3 }],
    grounds: ['battle', 'bone_field*2', 'robbers', 'paupers'],
  },
  burnt_watch: {
    name: 'The Burnt Watch', blurb: 'A tower with its hat off. All round it stand cradles, in rows, and none of them is touched.', levels: [47, 48], at: by('wyrmspine_ruin_2'), r: 150, heart: 'with_its_hat_off', every: 38,
    packs: [{ who: ['rattle_drake'], share: 3 }, { who: ['red_bearer', 'red_bearer'], share: 3 }, { who: ['red_bearer', 'ember_reader'], share: 2 }],
    grounds: ['broch', 'burnt_hamlet', 'battle', 'beacon', 'bone_field'],
  },
  slayers_tomb: {
    name: 'The Dragonslayer\'s Tomb', blurb: 'Fourpence. Children half price, squires free. Kindly do not sit on the sword.', levels: [46, 47], at: by('wyrmspine_ruin_1'), r: 140, heart: 'children_half_price', every: 40,
    packs: [{ who: ['quill_cat'], share: 2 }, { who: ['carrion_judge', 'carrion_judge'], share: 3 }, { who: ['terrace_ram', 'terrace_ram'], share: 1 }, { who: ['marrow_man', 'marrow_slinger'], share: 2 }],
    grounds: ['burial', 'travellers', 'waiting_rows', 'stone_row', 'chapel_ruin'],
  },
  // ── West: her head. The skull itself stands where nobody gets to ──
  long_jaw: {
    name: 'The Long Jaw', blurb: 'A row of teeth, each as high as a house. One has a lamp in it, and one has been polished.', levels: [48, 49], at: by('wyrmspine_landmark_4', 's', 52), r: 122, heart: 'the_same_one_every_night', long: 1.5, turn: 's', every: 34,
    packs: [{ who: ['old_drake'], share: 2, levels: [49, 49] }, { who: ['hoodoo'], share: 4 }, { who: ['ridge_drake'], share: 2 }],
    grounds: ['bone_field*2', 'tor*2', 'lamp_row'],
  },
  // ── North: over the shoulder ──
  counterpane: {
    name: 'The Counterpane', blurb: 'Low round hills, in rows, like a quilt. They go up. A while later they go down.', levels: [47, 48], at: by('scalers_rest', 'n', 300), r: 168, heart: 'where_the_face_is', every: 40,
    packs: [{ who: ['night_borer', 'night_borer'], share: 3 }, { who: ['roc'], share: 1 }, { who: ['terrace_ram', 'terrace_ram'], share: 2 }, { who: ['ridge_drake'], share: 2 }],
    grounds: ['wall_run*2', 'sheepfold', 'tor', 'fields'],
  },
  waiting_room: {
    name: 'The Waiting Room', blurb: 'Stones, in rows, for sitting on. Everybody here has been told that it won\'t be long.', levels: [49, 50], at: by('wyrmspine_ruin_3', 'ne', 268), r: 112, heart: 'it_wont_be_long', every: 35,
    packs: [{ who: ['pale_bearer', 'pale_reader'], share: 3 }, { who: ['old_drake'], share: 2 }, { who: ['pale_bearer'], share: 2 }],
    grounds: ['waiting_rows*3', 'cairns'],
  },
  egg_vault: {
    name: 'The Egg Vault', blurb: 'Where one put the eggs that did not hatch. There is a hollow for each, and a small stone with nothing on it.', levels: [48, 49], at: by('wyrmspine_ruin_3', 'e', 26), r: 140, heart: 'a_hollow_for_each', every: 39,
    packs: [{ who: ['marrow_worm', 'marrow_worm'], share: 2 }, { who: ['carrion_judge', 'carrion_judge', 'carrion_judge'], share: 3 }, { who: ['roc'], share: 1 }, { who: ['ridge_drake'], share: 2 }],
    grounds: ['burial*2', 'bone_field*2', 'stone_row'],
  },
  the_table: {
    name: 'The Way to the Table', blurb: 'A valley worn smooth by people of a certain size, going to a funeral, and coming back slower.', levels: [49, 50], at: between('wyrmgrave', 'wyrmspine_landmark_2', 0.2), r: 152, heart: 'fork_to_the_left', every: 36,
    packs: [{ who: ['leftover'], share: 2 }, { who: ['pale_bearer', 'pale_reader'], share: 3 }, { who: ['pale_bearer', 'pale_bearer'], share: 2 }, { who: ['old_drake'], share: 1 }],
    grounds: ['cairns*2', 'burial', 'stone_row*2', 'waiting_rows'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'stormcrown', to: 'drakewatch' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['terrace_ram'], share: 4, want: 'road' }, { who: ['terrace_ram'], share: 2, want: 'low' }, { who: ['quill_cat'], share: 3, want: 'road' }, { who: ['carrion_judge', 'carrion_judge'], share: 3, want: 'road' }, { who: ['bone_beetle', 'bone_beetle', 'bone_beetle'], share: 2, want: 'road' }, { who: ['ridge_drake'], share: 1, want: 'road' }],
  every: 50,
  landmarks: ['broch', 'beacon', 'chapel_ruin', 'broch', 'beacon', 'broch'],
  grounds: ['bone_field*9', 'tor*5', 'cairns*4', 'burnt_hamlet*2', 'burnt_farm*3', 'fields*3', 'battle*4', 'wall_run*4', 'diggings*3', 'convoy*2', 'travellers*2', 'toll'],
};

const SEAM = [['mine_entrance', 0, -5.5], ['ore_cart', 3.2, -0.5, 0.6], ['fence', -4.4, 1.4, 0.2], ['fence', 0, 3.4, 0], ['barrels', 4.4, 2.4]] as const;
const CRADLES = [['bone_pile', 0, -3], ['crates', -3, 0], ['crates', 0, 1.4], ['crates', 3, 0], ['ember_brazier', 0, 5]] as const;
const NURSERY = [['cage', -3.6, -2], ['cage', 0, -3.6], ['cage', 3.6, -2], ['ember_brazier', 0, 0], ['fence', -3.4, 3.4, 0], ['fence', 3.4, 3.4, 0]] as const;
const DRILL = [['scaffold', 0, -2.6], ['ore_cart', 3.4, 0, 0.8], ['barrels', -3, 0.4], ['candle_cluster', 1.4, 2.4]] as const;
/** Stones to sit on, in rows, and a rail at the front. */
const SEATS = [['gravestone', -4, 0], ['gravestone', -1.4, 0], ['gravestone', 1.4, 0], ['gravestone', 4, 0], ['gravestone', -2.6, 3], ['gravestone', 0, 3], ['gravestone', 2.6, 3], ['iron_fence', -2, -3.4], ['iron_fence', 2, -3.4], ['ember_brazier', 0, -6]] as const;

export const CAMPS: readonly CampDraft[] = [
  { area: 'small_of_back', look: SEAM, n: 4, who: ['marrow_man', 'marrow_man', 'marrow_slinger'], things: { marrow_seam: 2 }, apart: 44 },
  { area: 'red_terraces', look: 'farm', n: 1 },
  { area: 'red_terraces', look: 'nest', n: 2, who: ['quill_cat'] },
  { area: 'the_molt', look: 'nest', n: 3, who: ['tender_drakeling', 'tender_drakeling'], things: { old_skin: 2 }, apart: 42 },
  { area: 'the_molt', look: 'nest', n: 2, who: ['ridge_drake'], levels: [47, 47], apart: 42 },
  { area: 'marrow_run', look: 'wreck', n: 3, who: ['tallow', 'tallow'], apart: 44 },
  { area: 'hatchery_yard', look: NURSERY, n: 3, who: ['provident_man', 'provident_nurse'], things: { egg_basket: 2 }, apart: 42 },
  { area: 'rope_walk', look: [['scaffold', -6, 0, 0.1], ['scaffold', 0, 0, 0.1], ['scaffold', 6, 0, 0.1], ['log_pile', 2, 3.4, 0.3], ['barrels', -3, 3.6]], n: 2, apart: 60 },
  { area: 'knobs', look: [['gravestone', 0, 0, 0, 1.6], ['cart', 4, 1.6, 0.8], ['campfire', -2.6, 2.4]], n: 1 },
  { area: 'open_hand', look: 'shrine', n: 1 },
  { area: 'open_hand', look: 'cart', n: 2, who: ['bone_beetle', 'bone_beetle', 'bone_beetle'] },
  { area: 'the_ribs', look: 'graves', n: 3, who: ['rib_bats', 'rib_bats'], apart: 52 },
  { area: 'scorched_tents', look: 'tents', n: 4, who: ['carrion_judge', 'carrion_judge'], things: { hunters_tag: 2 }, apart: 40 },
  { area: 'burnt_watch', look: CRADLES, n: 4, who: ['red_bearer', 'red_bearer'], things: { cradle: 2 }, apart: 46 },
  { area: 'slayers_tomb', look: 'barrow', n: 1 },
  { area: 'slayers_tomb', look: 'bandits', n: 2, who: ['marrow_man', 'marrow_man', 'marrow_slinger'], apart: 50 },
  { area: 'long_jaw', look: 'nest', n: 3, who: ['ridge_drake'], apart: 44 },
  { area: 'long_jaw', look: 'bare', n: 4, who: ['hoodoo'], apart: 40 },
  { area: 'counterpane', look: DRILL, n: 4, who: ['night_borer', 'night_borer'], things: { drill: 2 }, apart: 48 },
  { area: 'waiting_room', look: SEATS, n: 3, who: ['pale_bearer', 'pale_reader'], things: { promise_stone: 3 }, apart: 44 },
  { area: 'egg_vault', look: 'stones', n: 2 },
  { area: 'the_table', look: 'stones', n: 2, who: ['pale_bearer', 'pale_reader'] },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'tallow_alderman', level: 46, area: 'marrow_run', look: 'wreck', guards: ['tallow'] },
  { enemy: 'corporal_marrow', level: 46, area: 'small_of_back', look: 'fire', at: by('small_of_back', { want: 'flat', within: 140 }), guards: ['marrow_slinger'] },
  { enemy: 'weathercock', level: 46, area: 'the_molt', look: 'nest', at: by('the_molt', { want: 'flat' }) },
  { enemy: 'mother_knuckle', level: 47, area: 'open_hand', look: 'warrens', at: by('open_hand', { want: 'flat' }) },
  { enemy: 'rattle', level: 48, area: 'burnt_watch', look: CRADLES, at: by('burnt_watch', { want: 'flat' }) },
  { enemy: 'night_foreman', level: 48, area: 'counterpane', look: DRILL, at: by('counterpane', { want: 'flat' }), guards: ['night_borer'] },
  { enemy: 'farthing', level: 49, area: 'egg_vault', look: [['loot_pile', 3, -2], ['loot_pile', -3.4, -1.6], ['crates', 0, -4]], at: by('egg_vault', { want: 'flat' }), guards: ['under_bearer'] },
  { enemy: 'third_notice', level: 49, area: 'waiting_room', look: SEATS, at: by('waiting_room', { want: 'flat' }), guards: ['pale_reader'] },
  { enemy: 'candle', level: 50, area: 'the_table', look: [['ember_brazier', -7, -3], ['ember_brazier', 7, -3], ['bone_totem', -9, 3], ['bone_totem', 9, 3]], at: by('wyrmgrave', 's', 34, { want: 'flat', within: 40 }), every: 6 },
  { enemy: 'thimble', level: 46, area: 'red_terraces', places: 4 },
  { enemy: 'left_boot', level: 47, area: 'slayers_tomb', places: 4 },
  { enemy: 'second_helping', level: 50, area: 'the_table', at: by('the_table', { want: 'flat', within: 130 }), places: 1 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['marrow_man', 'marrow_slinger'], level: 46, from: 'small_of_back', to: 'marrow_run' },
  { who: ['red_bearer', 'red_bearer'], level: 48, from: 'burnt_watch', to: 'scorched_tents' },
  { who: ['provident_man', 'provident_man'], level: 47, from: 'hatchery_yard', to: 'small_of_back' },
  { who: ['pale_bearer', 'pale_bearer', 'pale_reader'], level: 50, from: 'the_table', to: 'waiting_room' },
  { who: ['old_drake'], level: 49, from: 'egg_vault', to: 'waiting_room' },
];
