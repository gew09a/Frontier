import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Cinderlands. Old Mother stands in the middle, and red rivers run from her to the sea and cut
 * the country in pieces. South of them are the farmers, and the town that was buried; north-west is Slagholm with
 * its stairs; north-east the Foundry, on the river it lives from, and the sweepers on their hill. The Quay lies
 * by itself between two arms of the red. One walks round: nobody has ever bridged her but once.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  cinderwell: {
    name: 'Cinderwell', blurb: 'One storey high, and every roof as steep as a hat. They measure their years in fingers.', kind: 'village', at: by('cinderwell'),
    build: ['well', 'notice_board', 'inn', 'longhouse', 'smithy', 'storehouse', 'cottage*7', 'barn*2', 'field*3', 'haystack*2'], guards: 2, villagers: 6,
  },
  slagholm: {
    name: 'Slagholm', blurb: 'The town with stairs. Do be careful with the jug, that is somebody\'s grandmother.', kind: 'town', at: by('cinderlands_town'),
    build: ['fountain', 'notice_board', 'market*3', 'guildhall', 'inn', 'lava_forge', 'store', 'armory', 'chapel', 'storehouse', 'mage_tower', 'townhouse*9', 'cottage*3', 'longhouse', 'round_tower'], wall: 'stone_wall', guards: 6, villagers: 10,
  },
  ember_quay: {
    name: 'Ember Quay', blurb: 'Passages sold to anywhere it does not rain stones. Mind the luggage, not all of it has an owner.', kind: 'village', at: by('ember_quay'),
    build: ['campfire', 'notice_board', 'inn', 'store', 'storehouse', 'townhouse*2', 'cottage*5', 'watchtower', 'cart', 'crates*2'], guards: 2, villagers: 6,
  },
  nine_brooms: {
    name: 'Nine Brooms', blurb: 'Forty ladders with nothing to lean them on, and the best view of her there is.', kind: 'camp', at: by('cinderlands_camp_4'),
    build: ['campfire', 'notice_board', 'lodge', 'tent*3', 'cart', 'barrels', 'crates'], guards: 2, villagers: 2,
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  // ── South: the fields, the bowls, and what was a town ──
  long_acres: {
    name: 'The Long Acres', blurb: 'The best soil on the continent, and none of it younger than eleven years.', levels: [40, 41], at: between('cinderwell', 'cinderlands_founding_2', 0.62), r: 195, heart: 'fingers_and_falls', every: 39,
    packs: [{ who: ['clinker_beetle', 'clinker_beetle', 'clinker_beetle'], share: 4 }, { who: ['soot_ram'], share: 2 }, { who: ['cinderwick', 'cinderwick'], share: 3 }, { who: ['furrow_worm'], share: 1, levels: [41, 41] }],
    grounds: ['fields*5', 'farm*2', 'burnt_farm', 'mill', 'hedge_lane'],
  },
  pumice_fields: {
    name: 'The Pumice Fields', blurb: 'Boulders one can carry under one arm. The children here grow up with odd ideas of themselves.', levels: [40, 41], at: by('cinderlands_landmark_3'), r: 175, heart: 'on_three_stools', every: 40,
    packs: [{ who: ['ash_kite', 'ash_kite'], share: 3 }, { who: ['ash_kite'], share: 2 }, { who: ['cinder_hound', 'cinder_hound'], share: 3 }, { who: ['soot_ram'], share: 1 }],
    grounds: ['tor*4', 'fields*2', 'diggings', 'wall_run'],
  },
  smelters_camp: {
    name: 'The Clinker Heaps', blurb: 'What a foundry spits out. Some of it is still warm, and some of it has found its feet.', levels: [40, 41], at: by('cinderlands_camp_1'), r: 165, heart: 'found_its_feet', every: 38,
    packs: [{ who: ['slagjack'], share: 2 }, { who: ['slagjack', 'slagjack_slinger'], share: 3 }, { who: ['cinder_hound', 'cinder_hound'], share: 2 }, { who: ['clinker_beetle', 'clinker_beetle', 'clinker_beetle'], share: 1 }],
    grounds: ['foundry*3', 'diggings', 'war_camp'],
  },
  waiting_ground: {
    name: 'The Waiting Ground', blurb: 'Two hundred people with a bowl each, looking up. It has been very fine weather.', levels: [41, 42], at: between('cinderwell', 'cinderlands_landmark_3', 0.45, { aside: -110 }), r: 105, heart: 'what_the_bowls_are_for', long: 1.3, turn: 'n', every: 35,
    packs: [{ who: ['bowl_bearer'], share: 3 }, { who: ['bowl_bearer', 'barefoot'], share: 3 }, { who: ['barefoot', 'barefoot'], share: 2 }],
    grounds: ['waiting_rows*2', 'travellers'],
  },
  buried_bastion: {
    name: 'The Buried Bastion', blurb: 'Under it, three hundred and twelve people and a garrison. Only the wall top shows, and a man on it.', levels: [41, 42], at: by('cinderlands_ruin_3'), r: 160, heart: 'still_at_his_post', every: 38,
    packs: [{ who: ['casting'], share: 4 }, { who: ['casting', 'casting'], share: 2 }, { who: ['wall_casting'], share: 1, levels: [42, 42] }],
    grounds: ['battle*2', 'burnt_hamlet', 'diggings', 'paupers'],
  },
  black_forge: {
    name: 'The Black Forge', blurb: 'Where they cast the first gate, in iron. She drank it the same afternoon.', levels: [41, 42], at: by('cinderlands_ruin_1'), r: 160, heart: 'she_drank_it', every: 40,
    packs: [{ who: ['house_fire'], share: 3, levels: [42, 42] }, { who: ['cinder_hound', 'cinder_hound'], share: 2 }, { who: ['cinderwick', 'cinderwick', 'cinderwick'], share: 3 }],
    grounds: ['foundry*3', 'broch', 'battle'],
  },
  throat_road: {
    name: 'Her Throat', blurb: 'The sweeps cut a stair here, to go down and listen to her. There is a door on it now.', levels: [42, 43], at: by('old_mothers_throat', 'ne', 135), r: 145, heart: 'listening_to_her', every: 40,
    packs: [{ who: ['sluiceman', 'sluice_archer'], share: 2, levels: [43, 43] }, { who: ['cinderwick', 'cinderwick', 'cinderwick'], share: 3 }, { who: ['house_fire'], share: 3 }],
    grounds: ['toll', 'tor*2', 'diggings', 'waiting_rows'],
  },
  // ── The road north ──
  clinker_halt: {
    name: 'The Sinking Road', blurb: 'They have mended it eleven times. There is a good deal of road under the road by now.', levels: [42, 43], at: by('cinderlands_camp_2'), r: 170, heart: 'the_road_under_it', every: 39,
    packs: [{ who: ['cinder_hound', 'cinder_hound'], share: 3 }, { who: ['house_fire'], share: 3 }, { who: ['vent_ooze'], share: 2 }, { who: ['furrow_worm'], share: 1 }],
    grounds: ['burnt_hamlet', 'convoy', 'foundry', 'travellers', 'wall_run'],
  },
  yellow_vents: {
    name: 'The Yellow Vents', blurb: 'Sulphur, by the sackful. One gets used to the smell, and then one ought to leave.', levels: [42, 43], at: by('slagholm', 'sw', 430), r: 170, heart: 'one_gets_used_to_it', every: 38,
    packs: [{ who: ['vent_ooze'], share: 3 }, { who: ['sulphur_moth'], share: 3 }, { who: ['sulphur_moth', 'vent_ooze'], share: 2 }],
    grounds: ['diggings*3', 'tor*2', 'robbers'],
  },
  looking_glass: {
    name: 'The Looking-Glass', blurb: 'A flow ran out over a beach of sand here once. One can see what it ran over.', levels: [43, 44], at: by('slagholm', 'e', 440), r: 170, heart: 'what_it_ran_over', every: 42,
    packs: [{ who: ['glassback', 'glassback'], share: 3 }, { who: ['glassback'], share: 3 }, { who: ['ash_devil'], share: 2, levels: [44, 44] }, { who: ['obsidian_walker'], share: 1, levels: [44, 44] }],
    grounds: ['tor*3', 'stone_row', 'bone_field'],
  },
  cold_shoulder: {
    name: 'The Cold Shoulder', blurb: 'The side of her that faces the sea. Drakes sit there in a row and look at people\'s chimneys.', levels: [43, 44], at: by('cinderlands_landmark_1', 'n', 1110), r: 190, heart: 'please_take_turns', every: 43,
    packs: [{ who: ['shivering_drakeling', 'shivering_drakeling'], share: 3 }, { who: ['shivering_drakeling'], share: 2 }, { who: ['gutter_drake'], share: 2, levels: [44, 44] }],
    grounds: ['tor*3', 'bone_field*2', 'beacon', 'cairns'],
  },
  old_mother: {
    name: 'Old Mother', blurb: 'Nobody here points at her. They tip their hat, or they look at the ground.', levels: [45, 46], at: between('cinderlands_camp_2', 'cinderlands_ruin_2', 0.3), r: 185, heart: 'hats_off', every: 41,
    packs: [{ who: ['homeless_hearth'], share: 5 }, { who: ['homeless_hearth', 'cinderwick', 'cinderwick'], share: 3 }, { who: ['salamander', 'salamander'], share: 2 }, { who: ['slag_brute'], share: 1 }],
    grounds: ['tor*3', 'cairns*2', 'waiting_rows', 'stone_row'],
  },
  // ── North-east: the river, the Works, and those who live from her otherwise ──
  glass_chapel: {
    name: 'The Glass Chapel', blurb: 'The sisters kept the sick warm here, two hundred years ago. They are still standing about.', levels: [43, 44], at: by('cinderlands_ruin_2'), r: 170, heart: 'she_is_on_nights', every: 40,
    packs: [{ who: ['pane_sister'], share: 3 }, { who: ['glassback'], share: 2 }, { who: ['pane_sister', 'pane_sister'], share: 2, levels: [44, 44] }],
    grounds: ['chapel_ruin*2', 'burial', 'paupers*2'],
  },
  foundry_yard: {
    name: 'The Foundry Yard', blurb: 'One gate, two whistles and a wall. Very well guarded, for a place nobody wants to go into.', levels: [44, 45], at: by('ash_foundry', 'e', 115), r: 145, heart: 'the_other_whistle', every: 38,
    packs: [{ who: ['sluiceman', 'sluice_archer'], share: 4 }, { who: ['sluiceman', 'sluiceman'], share: 2 }, { who: ['night_stoker'], share: 2 }],
    grounds: ['foundry*3', 'war_camp'],
  },
  low_kilns: {
    name: 'The Low Kilns', blurb: 'Forty little ovens, all lit. Nobody has stoked them since the spring.', levels: [43, 44], at: between('ash_foundry', 'cinderlands_ruin_4', 0.62), r: 165, heart: 'forty_ovens', every: 38,
    packs: [{ who: ['cinderwick', 'cinderwick', 'cinderwick'], share: 4 }, { who: ['house_fire'], share: 3 }, { who: ['salamander'], share: 1 }],
    grounds: ['charcoal*2', 'foundry*3', 'burnt_farm'],
  },
  red_seam: {
    name: 'The Red Seam', blurb: 'Here Quarrel cut her, and hung a gate in it, so that she would run and never fill.', levels: [45, 46], at: by('cinderlands_landmark_2', 'ne', 135), r: 165, heart: 'the_second_gate', every: 40,
    packs: [{ who: ['salamander', 'salamander'], share: 3 }, { who: ['sluiceman', 'sluice_archer', 'night_stoker'], share: 3 }, { who: ['hearth_fat'], share: 1 }, { who: ['slag_brute'], share: 2 }],
    grounds: ['foundry', 'tor*2', 'diggings', 'battle'],
  },
  last_farm: {
    name: 'Nobody\'s Village', blurb: 'Eleven houses, swept and locked, with the keys under the pots. They meant to be back by spring.', levels: [44, 45], at: by('cinderlands_ruin_4'), r: 175, heart: 'back_by_spring', every: 42,
    packs: [{ who: ['ash_devil'], share: 3 }, { who: ['house_fire', 'house_fire'], share: 2 }, { who: ['furrow_worm'], share: 1 }, { who: ['ash_kite', 'ash_kite', 'ash_kite'], share: 2 }],
    grounds: ['farm*2', 'hamlet', 'fields*2', 'burnt_farm'],
  },
  far_ledge: {
    name: 'The Far Ledge', blurb: 'All the ash that ever blew east lies here, and nothing has ever been sown in it.', levels: [45, 46], at: by('cinderlands_landmark_4'), r: 190, heart: 'nothing_was_ever_sown', every: 45,
    packs: [{ who: ['obsidian_walker'], share: 2 }, { who: ['ash_devil', 'ash_devil'], share: 3 }, { who: ['gutter_drake'], share: 1 }, { who: ['slag_brute'], share: 2 }],
    grounds: ['tor*2', 'bone_field*2', 'burnt_hamlet', 'dead_wood'],
  },
  sweepings: {
    name: 'The Sweepings', blurb: 'Everything that ever came off a roof in Slagholm, tipped in one place for four hundred years.', levels: [44, 45], at: by('nine_brooms', 'n', 330), r: 160, heart: 'from_four_hundred_roofs', every: 41,
    packs: [{ who: ['ash_devil'], share: 4 }, { who: ['ash_devil', 'ash_devil'], share: 1 }, { who: ['slag_brute'], share: 2 }],
    grounds: ['diggings*3', 'foundry*2', 'wood_yard'],
  },
  steaming_shore: {
    name: 'The Steaming Shore', blurb: 'Where the red meets the sea and neither gives way. Supper is done in a minute.', levels: [44, 45], at: by('cinderlands_gate_1', { want: 'shore' }), r: 150, heart: 'done_in_a_minute', every: 42,
    packs: [{ who: ['stone_crab', 'stone_crab'], share: 3 }, { who: ['stone_crab'], share: 2 }, { who: ['salamander'], share: 3 }],
    grounds: ['boats*2', 'wreck_line', 'tor', 'war_camp'],
  },
  // ── Where nobody sends one ──
  allotment: {
    name: 'An Allotment', blurb: 'Beans, in rows, and a hat on a stick. It is signed: Please water. Back soon.', levels: [44, 45], at: by('cinderlands_founding_1', 'ne', 270), r: 155, heart: 'please_water', every: 46,
    packs: [{ who: ['soot_ram', 'soot_ram'], share: 3 }, { who: ['ash_devil'], share: 2 }, { who: ['cinder_hound', 'cinder_hound', 'cinder_hound'], share: 2 }],
    grounds: ['fields*3', 'farm', 'burnt_farm', 'hedge_lane'],
  },
  waving_point: {
    name: 'Waving Point', blurb: 'One can see a ship from here for an hour and ten minutes. People used to bring sandwiches.', levels: [43, 44], at: by('ember_quay', 'e', 370), r: 150, heart: 'to_save_the_arm', every: 43,
    packs: [{ who: ['ash_kite', 'ash_kite', 'ash_kite'], share: 3 }, { who: ['stone_crab'], share: 2, levels: [44, 44] }, { who: ['cinder_hound', 'cinder_hound'], share: 2 }],
    grounds: ['beacon', 'boats', 'waiting_rows', 'burnt_hamlet'],
  },
  // ── East ──
  left_tents: {
    name: 'The Tents of the Leaving', blurb: 'Everybody here has a ticket for Thursday. Several of them have had it for years.', levels: [42, 43], at: by('cinderlands_camp_3', 'sw', 85), r: 112, heart: 'open_on_thursday', long: 1.6, turn: 'e', every: 34,
    packs: [{ who: ['slagjack', 'slagjack_slinger'], share: 4 }, { who: ['slagjack', 'slagjack'], share: 2 }, { who: ['ash_kite', 'ash_kite'], share: 2 }],
    grounds: ['travellers*2', 'parade', 'convoy'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'wyrmspine', to: 'cinderwell' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['soot_ram'], share: 3 }, { who: ['cinder_hound', 'cinder_hound'], share: 3 }, { who: ['cinder_hound'], share: 2 }, { who: ['cinderwick', 'cinderwick'], share: 2 }, { who: ['clinker_beetle', 'clinker_beetle', 'clinker_beetle'], share: 2 }, { who: ['furrow_worm'], share: 1 }],
  every: 56,
  landmarks: ['foundry', 'broch', 'foundry', 'beacon', 'broch', 'foundry', 'beacon'],
  grounds: ['burnt_farm*5', 'burnt_hamlet*3', 'foundry*5', 'fields*4', 'tor*5', 'battle*5', 'war_camp*3', 'diggings*3', 'dead_wood*3', 'bone_field*2', 'convoy*2', 'wall_run*3', 'toll*2'],
};

/** The last of a street: chimneys stick out longest. */
const STREET = [['ruin_wall', -4, 0, 0.1], ['ruin_wall', 4, -0.6, -0.2], ['ruin_house', 0, -6, 0.1], ['rubble', -1, 2.6], ['rubble', 5.4, 3]] as const;
const KILN = [['burrow_hut', 0, 0], ['burrow_hut', 5.6, 1.2, 0.6], ['log_pile', -4.2, 1, 1.2], ['ember_brazier', 2.6, 4], ['crates', -3, -3.6]] as const;
const PIPES = [['scaffold', 0, -4], ['ore_cart', 3.6, 0.8, 0.5], ['ember_brazier', -3, 1.4], ['crates', -4.8, -2], ['barricade', 0, 6.4]] as const;
const BOWLS = [['candle_cluster', 0, 0], ['tent', -4.6, -2, 0.9], ['tent', 4.4, -2.6, -0.8], ['candle_cluster', 2, 2.6], ['bone_totem', 0, -5]] as const;
/** Locked, and the key under the pot. */
const HOUSE = [['cottage', 0, -4], ['barrels', 4.2, -2.6], ['fence', -4.4, 3, 0.2], ['fence', 0, 4.4, 0], ['log_pile', -4.4, -3.4, 1.3]] as const;
/** The gate: two towers of slag, and what is hung between them. */
const GATE = [['obsidian_tower', -7, -4], ['obsidian_tower', 7, -4], ['obsidian_gate', 0, -5], ['ember_brazier', -3.4, 2.6], ['ember_brazier', 3.4, 2.6], ['scaffold', -8, 3.4, 0.9]] as const;

export const CAMPS: readonly CampDraft[] = [
  { area: 'long_acres', look: 'farm', n: 2, who: ['clinker_beetle', 'clinker_beetle', 'clinker_beetle'], things: { rye_sheaf: 1 }, apart: 90 },
  { area: 'long_acres', look: [['haystack', 0, 0], ['haystack', 3.4, 1.4], ['cart', -3.6, 0.6, 0.4]], n: 4, who: ['cinderwick', 'cinderwick'], things: { smoking_rick: 2 }, apart: 56 },
  { area: 'pumice_fields', look: 'nest', n: 4, who: ['ash_kite', 'ash_kite'], apart: 56 },
  { area: 'smelters_camp', look: 'bandits', n: 3, who: ['slagjack', 'slagjack_slinger'], things: { old_iron: 2 }, apart: 56 },
  { area: 'smelters_camp', look: 'dig', n: 1, who: ['cinder_hound', 'cinder_hound'] },
  { area: 'waiting_ground', look: BOWLS, n: 4, who: ['bowl_bearer', 'barefoot'], things: { waiting_bowl: 2 }, apart: 44 },
  { area: 'buried_bastion', look: STREET, n: 5, who: ['casting', 'casting'], things: { hollow: 2 }, apart: 46 },
  { area: 'black_forge', look: 'ruin', n: 3, who: ['house_fire', 'cinderwick'], levels: [42, 42], things: { iron_ledger: 2 }, apart: 56 },
  { area: 'throat_road', look: 'watch', n: 1, who: ['sluiceman', 'sluice_archer'], levels: [43, 43] },
  { area: 'clinker_halt', look: STREET, n: 3, who: ['house_fire'], apart: 60 },
  { area: 'yellow_vents', look: 'dig', n: 3, who: ['vent_ooze', 'sulphur_moth'], things: { vent_hole: 1 }, apart: 64 },
  { area: 'looking_glass', look: 'stones', n: 1, who: ['obsidian_walker'], levels: [44, 44], at: by('looking_glass') },
  { area: 'cold_shoulder', look: 'nest', n: 4, who: ['shivering_drakeling', 'shivering_drakeling'], apart: 56 },
  { area: 'old_mother', look: STREET, n: 5, who: ['homeless_hearth', 'homeless_hearth'], apart: 52 },
  { area: 'glass_chapel', look: 'ruin', n: 4, who: ['pane_sister', 'pane_sister'], things: { bed_card: 2 }, apart: 52 },
  { area: 'foundry_yard', look: PIPES, n: 4, who: ['sluiceman', 'sluiceman', 'sluice_archer'], things: { shift_box: 1 }, apart: 50 },
  { area: 'foundry_yard', look: 'watch', n: 1, who: ['sluice_archer', 'sluiceman'] },
  { area: 'low_kilns', look: KILN, n: 5, who: ['cinderwick', 'cinderwick', 'house_fire'], apart: 50 },
  { area: 'red_seam', look: PIPES, n: 3, who: ['night_stoker', 'sluiceman', 'sluice_archer'], apart: 56 },
  { area: 'last_farm', look: HOUSE, n: 6, things: { cold_hearth: 1 }, apart: 40 },
  { area: 'last_farm', look: 'cart', n: 2, who: ['ash_devil'] },
  { area: 'far_ledge', look: 'stones', n: 2, who: ['obsidian_walker'] },
  { area: 'sweepings', look: [['log_pile', 0, 0, 0.4], ['log_pile', 2, 2.2, 1.6], ['cart', -4, 0.6, 1], ['crates', 3.8, -2]], n: 4, who: ['ash_devil'], things: { good_ash: 2 }, apart: 48 },
  { area: 'steaming_shore', look: 'wreck', n: 2, who: ['stone_crab', 'stone_crab'], at: by('steaming_shore', { want: 'shore' }) },
  { area: 'allotment', look: [['field', 0, 0], ['field', 0, 9.4], ['scarecrow', 2, 1], ['tent', -8, -2, 1], ['barrels', -7, 3], ['fence', 7, 0, 1.57], ['fence', 7, 4.2, 1.57]], n: 1, at: by('allotment') },
  { area: 'waving_point', look: [['signpost', 0, 0], ['log_pile', -3, 1, 0.2], ['campfire', 2, 2.4]], n: 2 },
  { area: 'left_tents', look: 'tents', n: 2, apart: 40 },
  { area: 'left_tents', look: 'bandits', n: 4, who: ['slagjack', 'slagjack', 'slagjack_slinger'], things: { lost_trunk: 2 }, apart: 42 },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'old_harrow', level: 42, area: 'long_acres', look: [['rubble', -4, 0], ['rubble', 4.4, 1.6], ['rubble', 0.6, -5]] },
  { enemy: 'jonas_brim', level: 42, area: 'waiting_ground', look: 'tents', at: by('waiting_ground'), guards: ['barefoot'] },
  { enemy: 'captain_dray', level: 42, area: 'buried_bastion', look: 'ruin', at: by('buried_bastion') },
  { enemy: 'cass_tongs', level: 43, area: 'left_tents', look: 'cart', at: by('left_tents', { want: 'flat' }), guards: ['slagjack_slinger'] },
  { enemy: 'granny_flue', level: 44, area: 'low_kilns', look: 'warrens', guards: ['cinderwick', 'cinderwick'] },
  { enemy: 'prioress_lucent', level: 44, area: 'glass_chapel', look: 'shrine', at: by('glass_chapel'), guards: ['pane_sister'] },
  { enemy: 'smutch', level: 44, area: 'cold_shoulder', look: 'nest', at: by('cold_shoulder', { want: 'flat' }) },
  { enemy: 'yardmaster_brandle', level: 45, area: 'foundry_yard', look: 'watch', at: by('foundry_yard', { want: 'flat' }), guards: ['sluice_archer'] },
  { enemy: 'roof_taker', level: 45, area: 'sweepings', look: 'bare', at: by('sweepings') },
  { enemy: 'his_warmth', level: 45, area: 'red_seam', look: [['ember_brazier', 0, -4], ['bone_totem', 4.4, -2], ['bone_pile', -4, -2.6], ['bone_pile', 3, 3]], at: by('cinderlands_landmark_2', 'e', 85, { want: 'flat', within: 60 }), guards: ['hearth_fat'] },
  { enemy: 'emmet_quarrel', level: 46, area: 'red_seam', look: GATE, at: by('cinderlands_landmark_2', 's', 14, { want: 'flat', within: 34 }), guards: ['night_stoker', 'sluiceman'] },
  { enemy: 'aunt_clinker', level: 41, area: 'smelters_camp', places: 4 },
  { enemy: 'toasting_fork', level: 44, area: 'low_kilns', places: 3 },
  { enemy: 'the_paperweight', level: 45, area: 'far_ledge', places: 4 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['slagjack', 'slagjack'], level: 41, from: 'smelters_camp', to: 'long_acres' },
  { who: ['sluiceman', 'sluiceman', 'sluice_archer'], level: 45, from: 'foundry_yard', to: 'red_seam' },
  { who: ['cinderwick', 'cinderwick', 'cinderwick'], level: 44, from: 'low_kilns', to: 'glass_chapel' },
  { who: ['gutter_drake'], level: 44, from: 'cold_shoulder', to: 'looking_glass' },
  { who: ['ash_devil'], level: 45, from: 'last_farm', to: 'far_ledge' },
];
