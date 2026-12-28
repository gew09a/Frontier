import { hypot } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import type { HoldDef, HoldId, HoldKind } from './types.ts';
import { AT_HOME } from '../which.ts';
import { FRONT_HOLDS } from '../frontline/holds.ts';

/**
 * Every hold of the Host on the Aldermark. The spots were found by scripts/war/place.ts (sites of the land, roads,
 * bridges, hills with a view, and the gaps between what the regions' books have put down), the names by hand. What
 * counts is this table: quests, layouts and saved states point at the ids. Look at it with scripts/war/map.ts.
 */
interface Row extends Omit<HoldDef, 'feeds'> { from: HoldId | null }
/** `from`: the hold that sends it bread, boots and orders. */
const hold = (region: RegionId, kind: HoldKind, id: HoldId, name: string, x: number, z: number, yaw: number, r: number, level: number, from: HoldId | null, more: Pick<HoldDef, 'trade' | 'site'> = {}): Row => ({ id, region, kind, name, x, z, yaw, r, level, from, ...more });

const ALL: readonly Row[] = [
  // hollowdown
  hold('hollowdown', 'camp', 'sodden_row', 'Sodden Row', -3630, 3000, -0.18, 26, 10, 'fort_ledger', { site: 'hollowdown_founding' }),
  hold('hollowdown', 'camp', 'rams_loss', 'Ram\'s Loss', -2800, 2520, -1.2, 26, 10, 'fort_ledger', { site: 'hollowdown_founding_2' }),
  hold('hollowdown', 'camp', 'thistle_levy', 'Thistle Levy', -660, 2310, -0.21, 26, 9, 'palisade_nine', { site: 'hollowdown_founding_3' }),
  hold('hollowdown', 'toll', 'pennygate', 'Pennygate', -1702, 1256, -0.21, 20, 13, 'fort_ledger'),
  hold('hollowdown', 'toll', 'wool_gate', 'The Wool Gate', -1308, 2651, 0.04, 20, 12, 'palisade_nine'),
  hold('hollowdown', 'stronghold', 'tallow_keep', 'Tallow Keep', -1933, 1580, 1.93, 76, 14, 'kiln'),
  hold('hollowdown', 'stronghold', 'cold_shears', 'Cold Shears', -3591, 1252, 0.92, 76, 14, 'kiln'),
  hold('hollowdown', 'fort', 'fort_ledger', 'Fort Ledger', -2422, 1195, 0.68, 40, 11, 'cold_shears'),
  hold('hollowdown', 'fort', 'crookback_fort', 'Crookback Fort', -1077, 1587, -0.02, 40, 12, 'tallow_keep'),
  hold('hollowdown', 'fort', 'palisade_nine', 'Palisade Nine', -1308, 2218, -1.4, 40, 11, 'tallow_keep'),
  hold('hollowdown', 'watch', 'lambing_beacon', 'Lambing Beacon', -3575, 1743, 2.05, 16, 8, 'fort_ledger'),
  hold('hollowdown', 'watch', 'widows_candle', 'Widow\'s Candle', -1571, 2899, 1.98, 16, 11, 'palisade_nine'),
  hold('hollowdown', 'works', 'stinking_vats', 'The Stinking Vats', -3550, 2650, -0.49, 34, 11, 'fort_ledger', { trade: 'tannery' }),
  // sallowfen
  hold('sallowfen', 'camp', 'duckboard_camp', 'Duckboard Camp', -2440, 3300, -0.99, 26, 14, 'mudwall', { site: 'sallowfen_founding_1' }),
  hold('sallowfen', 'camp', 'low_tide_lines', 'Low Tide Lines', -2610, 4690, -0.02, 26, 17, 'stilt_fort', { site: 'sallowfen_founding_2' }),
  hold('sallowfen', 'toll', 'causeway_bar', 'The Causeway Bar', -2835, 3295, 1.04, 20, 15, 'fort_leech'),
  hold('sallowfen', 'stronghold', 'mudwall', 'Mudwall', -2146, 3744, -0.95, 76, 18, 'kiln'),
  hold('sallowfen', 'fort', 'fort_leech', 'Fort Leech', -3387, 3473, -2.55, 40, 15, 'mudwall'),
  hold('sallowfen', 'fort', 'stilt_fort', 'Stilt Fort', -4019, 3947, 2.87, 40, 14, 'mudwall'),
  hold('sallowfen', 'watch', 'dry_knoll_beacon', 'Dry Knoll Beacon', -1765, 3403, -0.79, 16, 15, 'mudwall'),
  hold('sallowfen', 'watch', 'eel_light', 'Eel Light', -3360, 4552, -0.5, 16, 17, 'stilt_fort'),
  hold('sallowfen', 'works', 'blackspade_cuttings', 'Blackspade Cuttings', -3024, 4172, -0.4, 34, 16, 'stilt_fort', { trade: 'peat' }),
  hold('sallowfen', 'works', 'long_trench', 'The Long Trench', -3392, 4209, 0.31, 34, 16, 'fort_leech', { trade: 'peat' }),
  hold('sallowfen', 'works', 'sump', 'The Sump', -2295, 4253, -3, 34, 16, 'mudwall', { trade: 'peat' }),
  // elderwood
  hold('elderwood', 'camp', 'stump_camp', 'Stump Camp', -3520, 990, 1.78, 26, 15, 'fort_splinter', { site: 'elderwood_founding_1' }),
  hold('elderwood', 'camp', 'axe_row', 'Axe Row', -3340, -1300, 2.13, 26, 19, 'sawpit_fort', { site: 'elderwood_founding_2' }),
  hold('elderwood', 'camp', 'rootpit', 'Rootpit', -2980, 50, 0.07, 26, 17, 'sawpit_fort', { site: 'elderwood_founding_3' }),
  hold('elderwood', 'toll', 'split_trunk', 'The Split Trunk', -3452, 186, -2.78, 20, 18, 'sawpit_fort'),
  hold('elderwood', 'toll', 'bracken_bar', 'Bracken Bar', -3174, -540, -3.14, 20, 19, 'sawpit_fort'),
  hold('elderwood', 'stronghold', 'hewn_hall', 'Hewn Hall', -2860, 727, -1.64, 76, 20, 'kiln'),
  hold('elderwood', 'fort', 'fort_splinter', 'Fort Splinter', -4111, 499, -2.77, 40, 18, 'hewn_hall'),
  hold('elderwood', 'fort', 'sawpit_fort', 'Sawpit Fort', -3856, 133, 0.35, 40, 18, 'hewn_hall'),
  hold('elderwood', 'watch', 'crow_platform', 'Crow Platform', -4175, 859, -0.5, 16, 17, 'fort_splinter'),
  hold('elderwood', 'watch', 'high_stand', 'The High Stand', -2849, -390, -1.82, 16, 17, 'sawpit_fort'),
  hold('elderwood', 'works', 'long_saw_yard', 'Long Saw Yard', -3592, -542, 0.76, 34, 19, 'sawpit_fort', { trade: 'timber' }),
  hold('elderwood', 'works', 'barkstrip', 'Barkstrip', -2743, -1088, -1.73, 34, 18, 'sawpit_fort', { trade: 'timber' }),
  // skerrow
  hold('skerrow', 'camp', 'torn_net_camp', 'Torn Net Camp', -3470, -1970, 0.85, 26, 17, 'fort_barnacle', { site: 'skerrow_founding_1' }),
  hold('skerrow', 'camp', 'windbreak', 'Windbreak', -4790, -1990, -0.7, 26, 19, 'cordage_fort', { site: 'skerrow_founding_2' }),
  hold('skerrow', 'toll', 'herring_gate', 'The Herring Gate', -3985, -3033, -2.71, 20, 20, 'cordage_fort'),
  hold('skerrow', 'stronghold', 'saltjaw', 'Saltjaw', -3478, -1642, -0.74, 62, 22, 'kiln'),
  hold('skerrow', 'fort', 'fort_barnacle', 'Fort Barnacle', -3084, -1976, -1.6, 40, 18, 'saltjaw'),
  hold('skerrow', 'fort', 'cordage_fort', 'Cordage Fort', -3832, -2484, -2.46, 40, 18, 'saltjaw'),
  hold('skerrow', 'watch', 'false_light', 'False Light', -4075, -2273, 2.56, 16, 18, 'cordage_fort'),
  hold('skerrow', 'watch', 'kittiwake_beacon', 'Kittiwake Beacon', -4434, -1971, 0.55, 16, 19, 'cordage_fort'),
  hold('skerrow', 'works', 'mastwood_yard', 'Mastwood Yard', -4333, -2378, 1.98, 34, 18, 'cordage_fort', { trade: 'timber' }),
  hold('skerrow', 'works', 'pitch_pots', 'The Pitch Pots', -3390, -2934, -0.47, 34, 18, 'cordage_fort', { trade: 'resin' }),
  // dawnreach
  hold('dawnreach', 'camp', 'stubble_camp', 'Stubble Camp', -2360, 940, 0.17, 26, 19, 'barrel_fort', { site: 'dawnreach_founding_1' }),
  hold('dawnreach', 'camp', 'greyfield_tents', 'Greyfield Tents', -970, -1990, -2.78, 26, 23, 'fort_inkwell', { site: 'dawnreach_founding_2' }),
  hold('dawnreach', 'camp', 'quartermasters_rest', 'Quartermaster\'s Rest', -2240, -1100, 2.07, 26, 23, 'fort_inkwell', { site: 'dawnreach_founding_3' }),
  hold('dawnreach', 'toll', 'eastern_count', 'The Eastern Count', -782, -229, 1.88, 20, 22, 'barrel_fort'),
  hold('dawnreach', 'toll', 'riverhand_toll', 'Riverhand Toll', -1537, 561, 2.85, 20, 20, 'barrel_fort'),
  hold('dawnreach', 'stronghold', 'ashhand_keep', 'Ashhand Keep', -2705, -1551, 2.53, 76, 24, 'kiln'),
  hold('dawnreach', 'stronghold', 'taxmans_hill', 'Taxman\'s Hill', -1554, -649, -0.53, 76, 24, 'kiln'),
  hold('dawnreach', 'fort', 'fort_inkwell', 'Fort Inkwell', -2229, -1500, 2.58, 40, 24, 'ashhand_keep'),
  hold('dawnreach', 'fort', 'barrel_fort', 'Barrel Fort', -552, 285, -0.13, 40, 22, 'taxmans_hill'),
  hold('dawnreach', 'fort', 'listening_fort', 'The Listening Fort', -1795, -1066, -1.15, 40, 24, 'taxmans_hill'),
  hold('dawnreach', 'watch', 'hayrick_beacon', 'Hayrick Beacon', -2578, -763, -0.74, 16, 22, 'listening_fort'),
  hold('dawnreach', 'watch', 'cinder_basket', 'Cinder Basket', -1278, -1635, 3.02, 16, 23, 'listening_fort'),
  hold('dawnreach', 'works', 'hide_and_lime', 'Hide and Lime', -2441, 616, -0.69, 34, 19, 'barrel_fort', { trade: 'tannery' }),
  // highmarch
  hold('highmarch', 'camp', 'goatless_camp', 'Goatless Camp', 980, 830, 1.28, 26, 25, 'fort_headcount', { site: 'highmarch_founding_1' }),
  hold('highmarch', 'camp', 'pinefoot_camp', 'Pinefoot Camp', -360, -1500, 0.32, 26, 25, 'iron_byre', { site: 'highmarch_founding_2' }),
  hold('highmarch', 'camp', 'lower_picket', 'Lower Picket', -140, 2050, -0.23, 26, 23, 'fort_headcount', { site: 'highmarch_founding_3' }),
  hold('highmarch', 'toll', 'drovers_bar', 'The Drovers\' Bar', -412, 1686, 2.09, 20, 23, 'fort_headcount'),
  hold('highmarch', 'stronghold', 'iron_byre', 'Iron Byre', -339, -1012, 0.34, 76, 26, 'kiln'),
  hold('highmarch', 'fort', 'fort_headcount', 'Fort Headcount', -52, 750, -1.98, 40, 22, 'iron_byre'),
  hold('highmarch', 'fort', 'bogside_fort', 'Bogside Fort', 30, 60, 2.86, 40, 23, 'iron_byre'),
  hold('highmarch', 'watch', 'marchgate_beacon', 'Marchgate Beacon', -677, 770, 3.13, 16, 21, 'fort_headcount'),
  hold('highmarch', 'watch', 'cold_ear', 'Cold Ear', -347, 1029, -0.78, 16, 21, 'fort_headcount'),
  hold('highmarch', 'works', 'long_slide', 'The Long Slide', 805, 1192, -0.65, 34, 25, 'fort_headcount', { trade: 'timber' }),
  hold('highmarch', 'works', 'sapling_yard', 'Sapling Yard', 120, 935, 0.2, 34, 22, 'fort_headcount', { trade: 'timber' }),
  hold('highmarch', 'works', 'wedge_and_maul', 'Wedge and Maul', 570, 918, -0.76, 34, 24, 'fort_headcount', { trade: 'timber' }),
  // amberveldt
  hold('amberveldt', 'camp', 'dry_halter', 'Dry Halter', 2880, 1450, 2.42, 26, 26, 'palisade_thirty', { site: 'amberveldt_founding_1' }),
  hold('amberveldt', 'camp', 'flattened_grass', 'Flattened Grass', 1660, 1830, -0.18, 26, 27, 'waterhole_fort', { site: 'amberveldt_founding_2' }),
  hold('amberveldt', 'camp', 'horse_lines', 'Horse Lines', 2290, 250, 2.71, 26, 27, 'waterhole_fort', { site: 'amberveldt_founding_3' }),
  hold('amberveldt', 'toll', 'dustgate', 'Dustgate', 3668, 871, 1.41, 20, 30, 'palisade_thirty'),
  hold('amberveldt', 'toll', 'pass_book', 'The Pass Book', 1661, 574, 2.41, 20, 26, 'waterhole_fort'),
  hold('amberveldt', 'stronghold', 'wheelwreck', 'Wheelwreck', 3555, 1881, -2.59, 76, 30, 'kiln'),
  hold('amberveldt', 'stronghold', 'bitter_kraal', 'Bitter Kraal', 2647, -984, -0.52, 76, 30, 'kiln'),
  hold('amberveldt', 'fort', 'fort_harness', 'Fort Harness', 2750, 87, -2.89, 40, 28, 'bitter_kraal'),
  hold('amberveldt', 'fort', 'palisade_thirty', 'Palisade Thirty', 3308, 1274, 0.59, 40, 27, 'wheelwreck'),
  hold('amberveldt', 'fort', 'waterhole_fort', 'Waterhole Fort', 2278, 649, -0.48, 40, 29, 'wheelwreck'),
  hold('amberveldt', 'watch', 'upper_lamp', 'The Upper Lamp', 1440, 978, -2, 16, 25, 'waterhole_fort'),
  hold('amberveldt', 'watch', 'lower_lamp', 'The Lower Lamp', 1303, 1244, -2.56, 16, 25, 'waterhole_fort'),
  hold('amberveldt', 'works', 'hidescrape', 'Hidescrape', 2296, 1874, 0.38, 34, 27, 'palisade_thirty', { trade: 'tannery' }),
  hold('amberveldt', 'works', 'glue_yard', 'Glue Yard', 2587, 433, 0.73, 34, 29, 'waterhole_fort', { trade: 'tannery' }),
  // jadewater
  hold('jadewater', 'camp', 'leaking_tents', 'Leaking Tents', 1310, 4180, -2.7, 26, 30, 'green_stockade', { site: 'jadewater_founding_1' }),
  hold('jadewater', 'camp', 'rustwater_camp', 'Rustwater Camp', 300, 2540, -0.79, 26, 29, 'fort_mildew', { site: 'jadewater_founding_2' }),
  hold('jadewater', 'camp', 'last_dry_camp', 'Last Dry Camp', 1870, 3120, -0.19, 26, 30, 'fort_billhook', { site: 'jadewater_founding_3' }),
  hold('jadewater', 'toll', 'frog_gate', 'The Frog Gate', 87, 3894, 2.36, 20, 30, 'bittern_fort'),
  hold('jadewater', 'toll', 'orchid_toll', 'Orchid Toll', -865, 3159, 0.69, 20, 29, 'fort_mildew'),
  hold('jadewater', 'stronghold', 'green_stockade', 'Green Stockade', 589, 4287, -3.06, 76, 32, 'kiln'),
  hold('jadewater', 'stronghold', 'mouldering_keep', 'Mouldering Keep', -939, 4085, 2.02, 76, 32, 'kiln'),
  hold('jadewater', 'fort', 'fort_mildew', 'Fort Mildew', -510, 3176, -0.48, 40, 30, 'mouldering_keep'),
  hold('jadewater', 'fort', 'bittern_fort', 'Bittern Fort', -207, 3832, 1.84, 40, 29, 'green_stockade'),
  hold('jadewater', 'fort', 'fort_billhook', 'Fort Billhook', 1498, 3416, -0.73, 40, 31, 'green_stockade'),
  hold('jadewater', 'watch', 'heron_lamp', 'Heron Lamp', 1281, 4724, 0.71, 16, 29, 'green_stockade'),
  hold('jadewater', 'watch', 'dry_season_beacon', 'Dry Season Beacon', 1290, 2402, -0.15, 16, 30, 'fort_billhook'),
  hold('jadewater', 'works', 'bleeding_trees', 'The Bleeding Trees', -197, 2827, 0.77, 34, 29, 'fort_mildew', { trade: 'resin' }),
  hold('jadewater', 'works', 'sticky_yard', 'Sticky Yard', -454, 2584, 0.73, 34, 29, 'fort_mildew', { trade: 'resin' }),
  // sunscar
  hold('sunscar', 'camp', 'awning_camp', 'Awning Camp', 2640, 3340, -2.03, 26, 30, 'fort_thirst', { site: 'sunscar_founding_1' }),
  hold('sunscar', 'camp', 'half_ration', 'Half Ration', 3430, 2430, -0.08, 26, 32, 'fort_thirst', { site: 'sunscar_founding_2' }),
  hold('sunscar', 'camp', 'scorpion_boots', 'Scorpion Boots', 3550, 3870, -0.35, 26, 32, 'red_step_fort', { site: 'sunscar_founding_3' }),
  hold('sunscar', 'toll', 'reed_gate', 'The Reed Gate', 2841, 2084, -0.02, 20, 32, 'fort_thirst'),
  hold('sunscar', 'toll', 'one_cup_toll', 'One Cup Toll', 2413, 2969, 2.93, 20, 32, 'fort_thirst'),
  hold('sunscar', 'stronghold', 'sandlock', 'Sandlock', 3505, 4310, 2.46, 76, 36, 'kiln'),
  hold('sunscar', 'stronghold', 'bleached_keep', 'The Bleached Keep', 4174, 3097, 0.28, 76, 36, 'kiln'),
  hold('sunscar', 'fort', 'fort_thirst', 'Fort Thirst', 2832, 2874, -2.66, 40, 32, 'bleached_keep'),
  hold('sunscar', 'fort', 'shade_fort', 'Shade Fort', 2728, 4229, 2.33, 40, 32, 'sandlock'),
  hold('sunscar', 'fort', 'red_step_fort', 'Red Step Fort', 3953, 4105, -0.84, 40, 34, 'sandlock'),
  hold('sunscar', 'watch', 'mirror_post', 'Mirror Post', 2196, 2374, 0.05, 16, 31, 'fort_thirst'),
  hold('sunscar', 'watch', 'east_glare', 'East Glare', 4351, 2570, 0.44, 16, 34, 'bleached_keep'),
  hold('sunscar', 'works', 'drying_frames', 'The Drying Frames', 1753, 2311, -0.42, 34, 31, 'fort_thirst', { trade: 'tannery' }),
  // frostmere
  hold('frostmere', 'camp', 'blue_toes', 'Blue Toes', -1470, -4190, -0.77, 26, 33, 'rimewall', { site: 'frostmere_founding_1' }),
  hold('frostmere', 'camp', 'kettle_camp', 'Kettle Camp', -1040, -3400, -1.63, 26, 35, 'rimewall', { site: 'frostmere_founding_2' }),
  hold('frostmere', 'camp', 'shovel_camp', 'Shovel Camp', 590, -2630, 0.5, 26, 37, 'fort_mitten', { site: 'frostmere_founding_3' }),
  hold('frostmere', 'toll', 'frozen_bar', 'The Frozen Bar', 630, -3698, 0.69, 20, 32, 'fort_mitten'),
  hold('frostmere', 'toll', 'sledge_toll', 'Sledge Toll', -1249, -2464, 2.5, 20, 35, 'icehouse_fort'),
  hold('frostmere', 'stronghold', 'rimewall', 'Rimewall', -1592, -3156, 1.74, 76, 37, 'kiln'),
  hold('frostmere', 'fort', 'fort_mitten', 'Fort Mitten', 308, -2277, -2.07, 40, 34, 'rimewall'),
  hold('frostmere', 'fort', 'icehouse_fort', 'Icehouse Fort', -588, -2624, 0.17, 40, 37, 'rimewall'),
  hold('frostmere', 'watch', 'whiteout_beacon', 'Whiteout Beacon', -254, -3544, -0.58, 16, 35, 'icehouse_fort'),
  hold('frostmere', 'watch', 'numb_hand', 'Numb Hand', -1672, -3678, 2.78, 16, 31, 'rimewall'),
  hold('frostmere', 'works', 'frostsaw', 'Frostsaw', -476, -3319, -0.33, 34, 33, 'icehouse_fort', { trade: 'timber' }),
  hold('frostmere', 'works', 'tusk_pits', 'The Tusk Pits', -13, -3198, -0.09, 34, 35, 'fort_mitten', { trade: 'bone' }),
  // gloamwood
  hold('gloamwood', 'camp', 'no_lamps', 'No Lamps', -2900, -3500, 0.03, 26, 39, 'fort_tinder', { site: 'gloamwood_founding_1' }),
  hold('gloamwood', 'camp', 'counted_twice', 'Counted Twice', -2520, -3240, 0.79, 26, 39, 'whisper_fort', { site: 'gloamwood_founding_2' }),
  hold('gloamwood', 'stronghold', 'blind_keep', 'The Blind Keep', -1776, -1589, 3.11, 76, 41, 'kiln'),
  hold('gloamwood', 'fort', 'fort_tinder', 'Fort Tinder', -2642, -1980, 1.43, 40, 39, 'blind_keep'),
  hold('gloamwood', 'fort', 'whisper_fort', 'Whisper Fort', -1990, -2383, 0.31, 40, 39, 'blind_keep'),
  hold('gloamwood', 'watch', 'only_light', 'The Only Light', -3025, -3101, -0.79, 16, 38, 'fort_tinder'),
  hold('gloamwood', 'watch', 'moth_beacon', 'Moth Beacon', -2745, -2611, -0.31, 16, 37, 'fort_tinder'),
  hold('gloamwood', 'works', 'black_sap_yard', 'Black Sap Yard', -1973, -2756, -0.31, 34, 40, 'whisper_fort', { trade: 'resin' }),
  hold('gloamwood', 'works', 'cold_turf_cuttings', 'Cold Turf Cuttings', -1955, -3100, 0.61, 34, 39, 'whisper_fort', { trade: 'peat' }),
  hold('gloamwood', 'camp', 'roll_call', 'Roll Call', -3176, -3547, 0.59, 26, 39, 'fort_tinder'),
  hold('gloamwood', 'camp', 'back_to_back', 'Back to Back', -1803, -2309, -0.49, 26, 37, 'whisper_fort'),
  // palewaste
  hold('palewaste', 'camp', 'ice_cellar_camp', 'Ice Cellar Camp', 420, -3870, 2.58, 26, 38, 'palisade_sixty', { site: 'palewaste_founding_1' }),
  hold('palewaste', 'camp', 'forgotten_picket', 'The Forgotten Picket', -2660, -4110, -0.06, 26, 38, 'fort_hoarfrost', { site: 'palewaste_founding_2' }),
  hold('palewaste', 'toll', 'kings_arrears', 'The King\'s Arrears', -626, -4114, 1.67, 20, 39, 'palisade_sixty'),
  hold('palewaste', 'toll', 'crevasse_gate', 'Crevasse Gate', -1065, -3972, 2.2, 20, 39, 'palisade_sixty'),
  hold('palewaste', 'stronghold', 'court_of_shovels', 'Court of Shovels', 458, -4318, -0.77, 76, 42, 'kiln'),
  hold('palewaste', 'fort', 'fort_hoarfrost', 'Fort Hoarfrost', -1912, -4004, 2.69, 40, 38, 'court_of_shovels'),
  hold('palewaste', 'fort', 'palisade_sixty', 'Palisade Sixty', -52, -4122, -2.93, 40, 41, 'court_of_shovels'),
  hold('palewaste', 'watch', 'sea_ice_beacon', 'Sea Ice Beacon', -2075, -4596, -0.61, 16, 41, 'fort_hoarfrost'),
  hold('palewaste', 'watch', 'pale_lantern', 'Pale Lantern', -5, -4545, 0.3, 16, 38, 'palisade_sixty'),
  hold('palewaste', 'works', 'grave_quarry', 'The Grave Quarry', -2333, -3908, 2.39, 34, 37, 'fort_hoarfrost', { trade: 'bone' }),
  hold('palewaste', 'works', 'knucklebone_works', 'Knucklebone Works', 898, -4256, 0.78, 34, 40, 'court_of_shovels', { trade: 'bone' }),
  // cinderlands
  hold('cinderlands', 'kiln', 'kiln', 'The Kiln', 3270, -3195, 0.85, 160, 50, null),
  hold('cinderlands', 'camp', 'warm_ground', 'Warm Ground', 4165, -4035, -0.49, 26, 44, 'soot_fort', { site: 'cinderlands_founding_1' }),
  hold('cinderlands', 'camp', 'firewatch_camp', 'Firewatch Camp', 2350, -2690, 2.44, 26, 41, 'fort_crucible', { site: 'cinderlands_founding_2' }),
  hold('cinderlands', 'toll', 'slag_gate', 'The Slag Gate', 2875, -2566, 1.62, 20, 42, 'fort_crucible'),
  hold('cinderlands', 'stronghold', 'bellows', 'The Bellows', 2924, -4060, -0.49, 76, 46, 'kiln'),
  hold('cinderlands', 'stronghold', 'quench', 'The Quench', 4414, -3253, 1.45, 76, 46, 'kiln'),
  hold('cinderlands', 'fort', 'fort_tongs', 'Fort Tongs', 3947, -2941, -0.82, 40, 46, 'quench'),
  hold('cinderlands', 'fort', 'fort_crucible', 'Fort Crucible', 2504, -3746, 0.87, 40, 44, 'bellows'),
  hold('cinderlands', 'fort', 'soot_fort', 'Soot Fort', 4244, -3623, -0.22, 40, 46, 'quench'),
  hold('cinderlands', 'watch', 'pilot_light', 'The Pilot Light', 3636, -2277, 0.73, 16, 42, 'fort_crucible'),
  hold('cinderlands', 'watch', 'quay_beacon', 'Quay Beacon', 4013, -2324, 2.94, 16, 43, 'fort_crucible'),
  hold('cinderlands', 'works', 'ash_sifters', 'Ash Sifters', 3371, -4073, -0.78, 34, 44, 'bellows', { trade: 'ash' }),
  hold('cinderlands', 'works', 'bone_ash_yard', 'Bone Ash Yard', 4495, -4078, -0.65, 34, 45, 'soot_fort', { trade: 'bone' }),
  hold('cinderlands', 'works', 'clay_pits', 'The Clay Pits', 3765, -4123, -0.55, 34, 44, 'fort_crucible', { trade: 'quarry' }),
  // stormcrown
  hold('stormcrown', 'camp', 'thin_air', 'Thin Air', 1570, -70, 2.35, 26, 45, 'fort_harness', { site: 'stormcrown_founding_1' }),
  hold('stormcrown', 'camp', 'tied_down', 'Tied Down', 1365, -1965, 0.63, 26, 45, 'rodhouse', { site: 'stormcrown_founding_2' }),
  hold('stormcrown', 'stronghold', 'rodhouse', 'The Rodhouse', 1057, -118, -0.29, 50, 47, 'kiln'),
  hold('stormcrown', 'watch', 'cloud_foot_beacon', 'Cloud Foot Beacon', 653, -2240, 1.83, 16, 44, 'fort_mitten'),
  hold('stormcrown', 'watch', 'first_step_beacon', 'First Step Beacon', 694, 102, -2.74, 16, 43, 'rodhouse'),
  hold('stormcrown', 'works', 'chisel_meadow', 'Chisel Meadow', 1045, 577, -0.74, 34, 43, 'waterhole_fort', { trade: 'quarry' }),
  hold('stormcrown', 'works', 'windfall_yard', 'Windfall Yard', 1162, 868, 0.64, 34, 44, 'waterhole_fort', { trade: 'timber' }),
  // wyrmspine
  hold('wyrmspine', 'camp', 'rib_camp', 'Rib Camp', 1980, -3180, 0.85, 26, 49, 'fort_vertebra', { site: 'wyrmspine_founding_1' }),
  hold('wyrmspine', 'camp', 'shed_skin', 'Shed Skin', 880, -3750, -1.36, 26, 46, 'palisade_sixty', { site: 'wyrmspine_founding_2' }),
  hold('wyrmspine', 'toll', 'jawgate', 'The Jawgate', 1453, -2794, 2.23, 20, 48, 'fort_vertebra'),
  hold('wyrmspine', 'stronghold', 'scalebreak', 'Scalebreak', 2098, -1913, 1.7, 62, 50, 'kiln'),
  hold('wyrmspine', 'fort', 'fort_vertebra', 'Fort Vertebra', 2101, -2381, -2.69, 40, 50, 'scalebreak'),
  hold('wyrmspine', 'watch', 'quiet_beacon', 'Quiet Beacon', 2027, -2832, -1.75, 16, 48, 'fort_vertebra'),
  hold('wyrmspine', 'watch', 'singed_beacon', 'Singed Beacon', 2188, -2920, -1.46, 16, 48, 'fort_vertebra'),
  // riven
  hold('riven', 'camp', 'four_winds_camp', 'Four Winds Camp', 3135, -1485, 0.59, 26, 49, 'splint', { site: 'riven_founding_2' }),
  hold('riven', 'toll', 'gap_gate', 'The Gap Gate', 3673, 527, 1.42, 20, 49, 'fort_plumbline'),
  hold('riven', 'stronghold', 'splint', 'The Splint', 2945, -1717, 0.74, 62, 50, 'kiln'),
  hold('riven', 'fort', 'fort_plumbline', 'Fort Plumbline', 3718, 231, -1.13, 40, 50, 'wheelwreck'),
  hold('riven', 'watch', 'tremor_beacon', 'Tremor Beacon', 3589, -189, 1, 16, 50, 'fort_plumbline'),
  hold('riven', 'watch', 'last_beacon', 'Last Beacon', 4063, 852, -0.33, 16, 50, 'fort_plumbline'),
  hold('riven', 'works', 'seam_below', 'The Seam Below', 3939, 315, 0.89, 34, 50, 'fort_plumbline', { trade: 'mine' }),
  hold('riven', 'camp', 'shifting_tents', 'Shifting Tents', 3364, -648, -2.22, 26, 50, 'fort_plumbline'),
];

const ROWS: readonly Row[] = AT_HOME ? ALL : FRONT_HOLDS;
export const HOLDS: readonly HoldDef[] = ROWS.map(({ from: _, ...h }) => ({ ...h, feeds: ROWS.filter((r) => r.from === h.id).map((r) => r.id) }));
const byId = new Map(HOLDS.map((h) => [h.id, h])), from = new Map(ROWS.map((r) => [r.id, r.from]));
export const holdDef = (id: HoldId): HoldDef | undefined => byId.get(id);
/** Who supplies it. Null for the Kiln. */
export const fedBy = (id: HoldId): HoldDef | null => { const f = from.get(id); return f ? byId.get(f) ?? null : null; };
export const KILN = 'kiln';

const byRegion = new Map<RegionId, HoldDef[]>();
for (const h of HOLDS) { const l = byRegion.get(h.region); if (l) l.push(h); else byRegion.set(h.region, [h]); }
export const holdsOf = (region: RegionId): readonly HoldDef[] => byRegion.get(region) ?? [];

/** Cells of 64 m, as the land counts them. */
const CELL = 64, cells = new Map<number, HoldDef[]>(), NONE: readonly HoldDef[] = [], key = (cx: number, cz: number): number => cx * 4096 + cz;
for (const h of HOLDS) for (let cx = Math.floor((h.x - h.r) / CELL); cx <= Math.floor((h.x + h.r) / CELL); cx++) for (let cz = Math.floor((h.z - h.r) / CELL); cz <= Math.floor((h.z + h.r) / CELL); cz++) { const k = key(cx, cz), l = cells.get(k); if (l) l.push(h); else cells.set(k, [h]); }
/** The holds whose ground reaches into this cell. */
export const holdsAt = (cx: number, cz: number): readonly HoldDef[] => cells.get(key(cx, cz)) ?? NONE;
/** The hold whose ground this is, with `more` metres round it. */
export function holdOn(x: number, z: number, more = 0): HoldDef | null {
  let best: HoldDef | null = null, d = Infinity;
  for (let cx = Math.floor((x - more) / CELL); cx <= Math.floor((x + more) / CELL); cx++) for (let cz = Math.floor((z - more) / CELL); cz <= Math.floor((z + more) / CELL); cz++) for (const h of holdsAt(cx, cz)) { const e = hypot(h.x - x, h.z - z) - h.r; if (e <= more && e < d) { d = e; best = h; } }
  return best;
}
export const holdOfSite = (site: string): HoldDef | null => HOLDS.find((h) => h.site === site) ?? null;
