import type { StructureKind } from '../frontier/layout.ts';
import { WONDER_STANDS } from '../realm/wonders/kinds.ts';

/**
 * How everything stands that somebody has put down, asked before anything is drawn on a slope:
 *   level  upright, whatever the hill does: whatever has a plinth, a floor, legs, water or a flame in it. Under it goes a base down to
 *          the lowest ground (client kit/base.ts), and where that would be too much of a base, the thing goes somewhere else (realm/sense.ts);
 *   along  follows the ground piece by piece: walls, fences, beds, paving. Its uprights stay upright. Nothing else is ever skewed;
 *   lies   a stiff body somebody has set down or that has fallen: turned with the hill as a whole, up to where it would slide away;
 *   grown  its trunk is upright and its roots go along with the ground (client env/lie.ts).
 * There is no other way and no default: a kind that is missing here does not compile.
 */
export type Stands = 'level' | 'along' | 'lies' | 'grown';
const all = <K extends string, W extends Stands>(how: W, names: readonly K[]): Record<K, W> => Object.fromEntries(names.map((k) => [k, how])) as Record<K, W>;

export const STANDS = {
  // Houses, halls and whatever has a floor
  ...all('level', ['abbey_front', 'abbey_pillar', 'abbey_tower', 'abbey_tomb', 'abbey_saint', 'abbey_arch', 'tomb_steps', 'tomb_gate', 'tomb_column', 'tomb_guardian', 'obelisk', 'mud_house', 'wind_tower', 'mead_hall', 'hide_hut', 'frozen_tower', 'ice_throne', 'wagon_house', 'stilt_house', 'stilt_hut', 'temple_stair', 'temple_gate', 'temple_face', 'serpent_pillar', 'reed_hut', 'tree_house', 'root_house', 'living_arch', 'yurt', 'burnt_house', 'burnt_barn', 'hen_house', 'shed', 'pig_sty', 'dovecote', 'town_hall', 'great_tower', 'great_gate', 'merchant_house', 'gable_house', 'high_house', 'minster', 'byre', 'tithe_barn', 'tolbooth', 'lane_arch', 'alley_arch', 'yard_gate', 'outer_stair', 'corner_front', 'cottage', 'longhouse', 'storehouse', 'windmill', 'smithy', 'chapel', 'watchtower', 'round_tower', 'townhouse', 'guildhall', 'keep', 'grand_spire', 'ruin_house', 'dark_keep', 'lava_forge', 'inn', 'store', 'armory', 'mage_tower', 'barn', 'lodge', 'mine_entrance', 'burrow_hut', 'broken_tower', 'crypt', 'watch_house', 'stables', 'warehouse', 'harbour_house', 'fine_house', 'worksite', 'sod_hut', 'hull_house', 'sunk_house', 'string_house', 'oak_tower', 'stair_tower', 'oak_stair', 'castle_tower', 'castle_gate', 'drowned_spire', 'chimney_stack', 'burnt_frame', 'grand_stand']),
  // Gates
  ...all('level', ['stone_gate', 'palisade_gate', 'spike_gate', 'obsidian_gate', 'vhar_gate', 'old_gate', 'old_shut_gate', 'old_bridgehead', 'field_gate', 'vhar_wargate', 'vhar_wargate_high', 'vhar_wargate_great', 'garden_gate', 'rose_arch', 'hive_gate', 'pit_gate', 'web_gate', 'lake_gate', 'skull_gate', 'horn_arch', 'front_portal', 'hedge_arch', 'salt_arch', 'thorn_arch', 'moss_gate', 'barrow_door', 'triple_tree', 'shear_legs', 'eel_creel', 'gate_post']),
  // The Host
  ...all('level', ['front_drum', 'host_tower', 'host_beacon', 'host_beacon_cold', 'host_pavilion', 'host_scaffold', 'host_hall', 'host_hall_burnt', 'host_forge', 'host_kiln', 'host_kiln_cold', 'vhar_hall', 'vhar_loft', 'vhar_row', 'vhar_great', 'vhar_stakes', 'vhar_mast', 'vhar_post', 'vhar_hide', 'vhar_furnace', 'vhar_tower', 'old_tower', 'old_watchtower', 'field_lookout', 'vhar_seat', 'host_crane', 'host_post', 'host_gate', 'host_gate_burnt', 'host_tollbar', 'host_cage', 'host_cage_open', 'host_gatehouse', 'host_gatehouse_free', 'host_bastion', 'host_bastion_cold', 'host_barracks', 'host_banner', 'host_hearth', 'host_hearth_out', 'host_board', 'host_rack', 'host_tower_burnt', 'free_banner', 'kiln_great', 'kiln_wall', 'kiln_tower', 'kiln_seat', 'kiln_stack', 'kiln_gate', 'obsidian_tower', 'cinder_citadel', 'crow_tree']),
  // Masonry, water, fire, and what is carved
  ...all('level', ['well', 'fountain', 'cistern', 'pump', 'trough', 'pond', 'spring_head', 'f_basin', 'statue', 'angel_statue', 'waystone', 'stone_shepherd', 'altar_stone', 'rune_stone', 'old_stone', 'ear_stone', 'aunt_stone', 'market_cross', 'bread_oven', 'ember_brazier', 'candle_cluster', 'grave_light', 'clamp', 'drawn_clamp', 'straw_king', 'faceless_lord', 'watch_beacon', 'blind_light', 'throne_ruin', 'root_throne', 'penny_hand', 'cut_face', 'cliff', 'peat_bank', 'tor_stack', 'great_bell', 'bee_bole', 'mother_hive', 'skep', 'crib_wall', 'steps', 'broad_step', 'log_step', 'terrace_step', 'name_wall', 'planter_box', 'tree_ring', 'f_idol', 'f_asking', 'f_shrine', 'f_cairn', 'f_carved']),
  // On legs, on posts, on a mast
  ...all('level', ['market', 'awning', 'produce', 'hay_cover', 'scaffold', 'crane', 'tread_crane', 'mill_wheel', 'drowned_wheel', 'sluice', 'cider_press', 'resin_still', 'barrel_stack', 'spoon_table', 'great_spoon', 'last_lamp', 'long_table', 'ogre_table', 'war_table', 'tavern_table', 'tithe_scale', 'tithe_desk', 'hung_flock', 'spirit_poles', 'weapon_rack', 'tool_rack', 'osier_rack', 'open_shelf', 'marsh_lantern', 'glow_post', 'lantern_tree', 'carved_post', 'street_sign', 'ale_pole', 'bollard', 'banner', 'war_banner', 'bone_totem', 'gibbet', 'notice_board', 'lamp_post', 'signpost', 'scarecrow', 'training_dummy', 'archery_butt', 'cage', 'stocks', 'apple_ladder', 'husband_post', 'ferry_post', 'sash_mast', 'rosette_post', 'straw_ewe', 'wheel_post', 'face_post', 'topiary', 'reed_stand', 'reed_bittern', 'watch_kettle', 'web_veil', 'drying_sail', 'waiting_sail', 'carpet_roof', 'outlook', 'anvil_block', 'grind_stone', 'compost', 'cold_frame', 'f_pennant', 'f_lookout', 'f_page', 'f_notice', 'f_ribbons', 'f_bell', 'f_hive', 'f_winch', 'f_grave']),
  // In the water and over it: that says how high they are
  ...all('level', ['dock', 'jetty', 'quay', 'boardwalk', 'bridge', 'stone_bridge', 'wood_bridge', 'rope_bridge', 'plank_bridge', 'boat', 'rowboat', 'barge', 'f_raft', 'candle_boats', 'stopped_whirl']),

  // In rows, piece after piece
  ...all('along', ['abbey_wall', 'tomb_wall', 'frozen_wall', 'temple_wall', 'host_palisade', 'host_palisade_burnt', 'host_stakes', 'host_wall', 'host_wall_broken', 'fruit_wall', 'palisade', 'stone_wall', 'ruin_wall', 'spike_wall', 'obsidian_wall', 'vhar_wall', 'old_wall', 'field_palisade', 'field_half_palisade', 'field_stakes', 'field_barricade', 'vhar_fence', 'hedge', 'high_hedge', 'fence', 'web_wall', 'barricade', 'iron_fence', 'low_wall', 'fold_wall', 'queue_rail', 'wind_hurdle', 'door_wall', 'shield_rail', 'quay_wall', 'castle_wall', 'thorn_wall', 'wattle', 'bean_row', 'wash_line', 'horse_line', 'net_rack', 'fish_rack', 'pelt_rack', 'red_thread', /* boards over a brook, from the one bank to the other */ 'long_pier']),
  // Flat on the ground
  ...all('along', ['field', 'corn', 'garden', 'veg_bed', 'herb_patch', 'flower_bed', 'flower_border', 'duckboard', 'plank_walk', 'char_ring', 'leaf_drift', 'wallow', 'dug_pit', 'host_pit', 'dung_heap', 'f_mound']),

  // Set down, tipped out, fallen over
  ...all('lies', ['tent', 'rider_tent', 'bandit_tent', 'war_tent', 'host_tent', 'host_tent_burnt', 'free_shelter', 'cart', 'hand_cart', 'ore_cart', 'pay_wagon', 'cage_wagon', 'harvest_wagon', 'host_wagon', 'front_wagon', 'field_cart', 'f_wagon', 'stone_sled', 'sunk_coach', 'host_engine', 'host_engine_burnt', 'wreck_prow', 'colossus_head', 'fallen_bell', 'fallen_oak', 'field_stumps', 'root_plate', 'crates', 'barrels', 'rain_barrel', 'sack_heap', 'coal_sacks', 'basket_heap', 'chest_stack', 'silk_bale', 'log_pile', 'cord_wood', 'haystack', 'cut_stones', 'felled', 'driftwood', 'rubble', 'bone_pile', 'loot_pile', 'campfire', 'bench', 'stone_bench', 'chop_block', 'cocoon', 'silk_shroud', 'host_dump', 'host_slag', 'host_pots', 'apple_heap', 'tithe_heap', 'sow_nest', 'f_ribs', 'f_spill', 'f_cloak', 'f_trapdoor', 'f_strongbox', 'f_dugout', 'f_bottle', 'f_snare', 'f_nest', 'f_ore', 'f_goat', 'f_bones', 'f_dice', 'f_rod', 'gravestone']),

  ...all('grown', ['ringed_trunk', 'named_tree', 'gold_tree', 'moth_tree', 'silk_tree', 'heart_oak', 'great_stump', 'tall_fern', 'garden_bush', 'bramble', 'lavender', 'f_herb', 'f_fruit']),
  // What the places are known for says it itself
  ...WONDER_STANDS,
} as const satisfies Readonly<Record<StructureKind, Stands>>;
export const standsOf = (kind: StructureKind): Stands => STANDS[kind];
