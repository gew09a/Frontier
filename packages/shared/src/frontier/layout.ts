import { topShare } from '../tops.ts';
import { asin, atan2, cos, hypot, sin, sq } from '../exact.ts';
import type { SignOf } from '../sense/doors.ts';
import { NODES, NODE_IDS, type NodeId, type NodeState, type NodeStates } from '../data/nodes.ts';
import { hashString, mulberry32 } from '../rng.ts';
import type { Collider } from '../world.ts';
import { CITY_FOOTPRINTS, type CityStructureKind } from '../settlements/kinds.ts';
import type { GrowthKind } from '../continent/growth.ts';
import { PLACE_FOOTPRINTS, type PlaceStructureKind } from '../continent/places.ts';
import { HOST_FOOTPRINTS, type HostStructureKind } from '../war/hostKinds.ts';
import { FRONT_FOOTPRINTS, type FrontStructureKind } from '../frontline/kinds.ts';
import { STEPPED, steppedColliders } from '../frontline/stepped.ts';
import { FIND_FOOTPRINTS, type FindStructureKind } from '../finds/footprints.ts';
import { TOWN_FOOTPRINTS, type TownStructureKind } from '../town/kinds.ts';
import { WONDER_FOOTPRINTS, type WonderStructureKind } from '../realm/wonders/kinds.ts';
import { ROADS, ashAt, roadDistance, FRONTIER_BOUNDS } from './terrain.ts';

/**
 * Where every building stands, as a pure function of node state. The server turns structures into
 * colliders, the client turns the same structures into meshes, so what you see is what you bump into.
 */
export type StructureKind =
  // player settlements
  | 'waystone' | 'campfire' | 'tent' | 'cottage' | 'longhouse' | 'storehouse' | 'well' | 'field' | 'windmill' | 'smithy' | 'market' | 'chapel'
  | 'palisade' | 'palisade_gate' | 'stone_wall' | 'stone_gate' | 'watchtower' | 'round_tower' | 'townhouse' | 'guildhall' | 'keep' | 'grand_spire' | 'statue' | 'banner'
  // fallen ground
  | 'ruin_wall' | 'ruin_house' | 'rubble'
  // AI strongholds
  | 'war_tent' | 'spike_wall' | 'spike_gate' | 'ember_brazier' | 'war_banner' | 'bone_totem' | 'obsidian_wall' | 'obsidian_gate' | 'obsidian_tower' | 'dark_keep' | 'cinder_citadel' | 'lava_forge' | 'cage'
  | ValeStructureKind | CityStructureKind | PlaceStructureKind
  | HostStructureKind | FindStructureKind | TownStructureKind | WonderStructureKind | FrontStructureKind;

/** What only stands in Briarvale (see vale/layout.ts). */
export type ValeStructureKind =
  // the town
  | 'fountain' | 'inn' | 'store' | 'armory' | 'mage_tower' | 'training_dummy' | 'archery_butt' | 'weapon_rack' | 'notice_board' | 'lamp_post' | 'signpost' | 'gibbet' | 'cart' | 'barrels' | 'crates' | 'flower_bed' | 'hedge' | 'tavern_table' | 'tree_ring'
  // farm, wood and lake
  | 'barn' | 'haystack' | 'fence' | 'scarecrow' | 'lodge' | 'pelt_rack' | 'log_pile' | 'dock' | 'rowboat' | 'fish_rack'
  // quarry
  | 'mine_entrance' | 'cliff' | 'scaffold' | 'ore_cart' | 'candle_cluster' | 'burrow_hut'
  // webwood
  | 'web_wall' | 'cocoon' | 'bone_pile'
  // bandits
  | 'bandit_tent' | 'barricade' | 'broken_tower' | 'loot_pile'
  // the dead
  | 'crypt' | 'gravestone' | 'iron_fence' | 'angel_statue' | 'castle_wall' | 'castle_tower' | 'castle_gate' | 'throne_ruin' | 'thorn_wall'
  // one of each in the whole world
  | 'straw_king' | 'drowned_spire' | 'faceless_lord' | 'watch_beacon' | 'thorn_arch' | 'stair_tower' | 'oak_stair' | 'cut_stones' | 'burnt_frame' | 'chimney_stack' | 'silk_tree'
  // Fell's Hives and Cobb's Orchard
  | 'skep' | 'bee_bole' | 'mother_hive' | 'lavender' | 'hive_gate' | 'apple_ladder' | 'long_table' | 'cider_press' | 'husband_post' | 'apple_heap'
  // Sowhollow, Highfold, the Tithe Post
  | 'wallow' | 'bramble' | 'sow_nest' | 'dug_pit' | 'fallen_oak' | 'fold_wall' | 'stone_shepherd' | 'hung_flock' | 'tithe_scale' | 'tithe_heap' | 'tithe_desk' | 'queue_rail' | 'duckboard'
  // the Smoulder, the Paymaster's Camp
  | 'clamp' | 'drawn_clamp' | 'sod_hut' | 'coal_sacks' | 'cord_wood' | 'wind_hurdle' | 'pay_wagon' | 'chest_stack' | 'cage_wagon' | 'name_wall' | 'waiting_sail'
  // Candlepit, the Webwood, the Far Shore
  | 'cut_face' | 'crib_wall' | 'pit_gate' | 'stone_sled' | 'web_veil' | 'web_gate' | 'silk_shroud' | 'red_thread' | 'ferry_post' | 'hull_house' | 'candle_boats' | 'driftwood'
  // the Lookout, Redsash Hold, the Barrowfield, Northwatch, Stillmere
  | 'outlook' | 'sash_mast' | 'door_wall' | 'carpet_roof' | 'old_stone' | 'barrow_door' | 'grave_light' | 'shield_rail' | 'war_table' | 'watch_kettle' | 'boardwalk' | 'lake_gate' | 'drying_sail'
  // over the Lark, and where it comes from
  | 'stone_bridge' | 'plank_bridge' | 'spring_head' | 'broad_step' | 'log_step' | 'skull_gate'
  | DownsStructureKind | FensStructureKind | WoodsStructureKind;
/** What only stands in the Elderwood. */
export type WoodsStructureKind =
  | 'ringed_trunk' | 'named_tree' | 'gold_tree' | 'leaf_drift' | 'tall_fern' | 'moss_gate' | 'root_throne' | 'oak_tower' | 'heart_oak' | 'barrel_stack' | 'resin_still' | 'spoon_table' | 'great_spoon' | 'ear_stone' | 'silk_bale' | 'moth_tree' | 'great_stump' | 'last_lamp' | 'char_ring';
/** What only stands in the Sallowfen, in the same way. */
export type FensStructureKind =
  | 'wreck_prow' | 'reed_stand' | 'reed_bittern' | 'lantern_tree' | 'peat_bank' | 'blind_light' | 'great_bell' | 'shear_legs' | 'sunk_coach' | 'face_post' | 'salt_arch' | 'root_plate' | 'string_house' | 'sunk_house' | 'open_shelf' | 'drowned_wheel' | 'sluice' | 'stopped_whirl';
/** What only stands in Hollowdown: one large thing for every place there (realm/wonders.ts). */
export type DownsStructureKind =
  | 'high_hedge' | 'hedge_arch' | 'topiary' | 'barge' | 'mill_wheel' | 'grand_stand' | 'rosette_post' | 'basket_heap' | 'osier_rack' | 'eel_creel' | 'horn_arch' | 'straw_ewe' | 'tor_stack' | 'ogre_table'
  | 'quay_wall' | 'aunt_stone' | 'triple_tree' | 'wheel_post' | 'penny_hand' | 'hay_cover' | 'harvest_wagon' | 'tread_crane';

/** Footprint in metres at scale 1, before yaw. Boxes are half extents. h < 1.6 does not block sight. */
export type Footprint = { k: 'circle'; r: number; h: number } | { k: 'box'; hx: number; hz: number; h: number } | { k: 'gate'; /** Clear opening half width. */ open: number; hx: number; hz: number; h: number } | { k: 'none' };

export const FOOTPRINTS: Readonly<Record<StructureKind, Footprint>> = {
  ...PLACE_FOOTPRINTS, ...WONDER_FOOTPRINTS,
  ...HOST_FOOTPRINTS, ...FIND_FOOTPRINTS, ...TOWN_FOOTPRINTS, ...FRONT_FOOTPRINTS,
  waystone: { k: 'circle', r: 0.9, h: 3.4 }, campfire: { k: 'circle', r: 0.7, h: 0.6 }, tent: { k: 'circle', r: 1.7, h: 2.2 },
  cottage: { k: 'box', hx: 3, hz: 2.5, h: 4.6 }, longhouse: { k: 'box', hx: 5.4, hz: 3, h: 5.6 }, storehouse: { k: 'box', hx: 3.4, hz: 2.8, h: 5 },
  well: { k: 'circle', r: 1.1, h: 1.4 }, field: { k: 'none' }, windmill: { k: 'circle', r: 2.4, h: 9 }, smithy: { k: 'box', hx: 3.4, hz: 2.7, h: 4.6 },
  market: { k: 'box', hx: 1.8, hz: 1.1, h: 2.6 }, chapel: { k: 'box', hx: 3.2, hz: 5, h: 10 },
  palisade: { k: 'box', hx: 2.5, hz: 0.35, h: 3 }, palisade_gate: { k: 'gate', open: 2.6, hx: 3.6, hz: 0.6, h: 5 },
  stone_wall: { k: 'box', hx: 2.5, hz: 0.8, h: 5 }, stone_gate: { k: 'gate', open: 3, hx: 4.8, hz: 1.4, h: 8 },
  watchtower: { k: 'circle', r: 1.5, h: 8 }, round_tower: { k: 'circle', r: 2.3, h: 10 }, townhouse: { k: 'box', hx: 2.6, hz: 2.6, h: 7.5 },
  guildhall: { k: 'box', hx: 5, hz: 4, h: 9 }, keep: { k: 'box', hx: 6, hz: 6, h: 17 }, grand_spire: { k: 'circle', r: 6.5, h: 34 }, statue: { k: 'circle', r: 1.3, h: 5 }, banner: { k: 'circle', r: 0.2, h: 1 },
  ruin_wall: { k: 'box', hx: 2.4, hz: 0.6, h: 1.8 }, ruin_house: { k: 'box', hx: 2.8, hz: 2.3, h: 2.4 }, rubble: { k: 'circle', r: 1.2, h: 0.9 },
  war_tent: { k: 'circle', r: 2.2, h: 3.4 }, spike_wall: { k: 'box', hx: 2.5, hz: 0.5, h: 2.6 }, spike_gate: { k: 'gate', open: 3, hx: 4.2, hz: 0.7, h: 5 },
  ember_brazier: { k: 'circle', r: 0.5, h: 1.5 }, war_banner: { k: 'circle', r: 0.35, h: 1.5 }, bone_totem: { k: 'circle', r: 0.7, h: 3.6 },
  obsidian_wall: { k: 'box', hx: 2.5, hz: 1, h: 6.5 }, obsidian_gate: { k: 'gate', open: 3.4, hx: 5.4, hz: 1.7, h: 10 }, obsidian_tower: { k: 'circle', r: 2.4, h: 14 },
  dark_keep: { k: 'box', hx: 6.5, hz: 6, h: 20 }, cinder_citadel: { k: 'circle', r: 10, h: 44 }, lava_forge: { k: 'box', hx: 3.6, hz: 3, h: 5 }, cage: { k: 'circle', r: 1.2, h: 2.6 },
  fountain: { k: 'circle', r: 2.4, h: 1.5 }, inn: { k: 'box', hx: 6.2, hz: 4.4, h: 9.5 }, store: { k: 'box', hx: 4.2, hz: 3, h: 6 }, armory: { k: 'box', hx: 3.6, hz: 3, h: 5.4 }, mage_tower: { k: 'circle', r: 3.2, h: 15 },
  training_dummy: { k: 'circle', r: 0.4, h: 1.5 }, gibbet: { k: 'circle', r: 0.5, h: 4.5 }, archery_butt: { k: 'circle', r: 0.6, h: 1.5 }, weapon_rack: { k: 'box', hx: 1.1, hz: 0.35, h: 1.4 }, notice_board: { k: 'box', hx: 1.1, hz: 0.25, h: 1.5 }, lamp_post: { k: 'circle', r: 0.22, h: 1.5 }, signpost: { k: 'circle', r: 0.22, h: 1.5 },
  cart: { k: 'box', hx: 1.1, hz: 1.9, h: 1.5 }, barrels: { k: 'circle', r: 0.8, h: 1.2 }, crates: { k: 'circle', r: 0.9, h: 1.4 }, flower_bed: { k: 'none' }, hedge: { k: 'box', hx: 1.6, hz: 0.45, h: 1.1 }, tavern_table: { k: 'box', hx: 1.1, hz: 0.85, h: 0.9 }, tree_ring: { k: 'circle', r: 2.4, h: 0.7 },
  barn: { k: 'box', hx: 5, hz: 6.5, h: 9 }, haystack: { k: 'circle', r: 1.3, h: 1.5 }, fence: { k: 'box', hx: 2, hz: 0.14, h: 1.1 }, scarecrow: { k: 'circle', r: 0.3, h: 1.5 }, lodge: { k: 'box', hx: 4, hz: 3, h: 6 }, pelt_rack: { k: 'box', hx: 1.2, hz: 0.3, h: 1.5 }, log_pile: { k: 'box', hx: 1.4, hz: 0.8, h: 1.2 },
  dock: { k: 'none' }, rowboat: { k: 'none' }, fish_rack: { k: 'box', hx: 1.5, hz: 0.35, h: 1.5 },
  mine_entrance: { k: 'box', hx: 3, hz: 1.4, h: 5 }, cliff: { k: 'circle', r: 3.4, h: 8 }, scaffold: { k: 'box', hx: 2, hz: 1.2, h: 1.5 }, ore_cart: { k: 'box', hx: 0.8, hz: 1.2, h: 1.2 }, candle_cluster: { k: 'none' }, burrow_hut: { k: 'circle', r: 1.9, h: 2.6 },
  web_wall: { k: 'none' }, cocoon: { k: 'circle', r: 0.6, h: 1.5 }, bone_pile: { k: 'none' },
  bandit_tent: { k: 'circle', r: 2, h: 2.8 }, barricade: { k: 'box', hx: 2, hz: 0.5, h: 1.5 }, broken_tower: { k: 'circle', r: 4.2, h: 13 }, loot_pile: { k: 'circle', r: 1.1, h: 1.1 },
  crypt: { k: 'box', hx: 2.6, hz: 3.4, h: 5 }, gravestone: { k: 'circle', r: 0.35, h: 1.1 }, iron_fence: { k: 'box', hx: 2, hz: 0.12, h: 1.4 }, angel_statue: { k: 'circle', r: 0.8, h: 3.6 },
  ...CITY_FOOTPRINTS,
  skep: { k: 'circle', r: 0.5, h: 1.3 }, bee_bole: { k: 'box', hx: 2.4, hz: 0.45, h: 2 }, mother_hive: { k: 'circle', r: 2.2, h: 6 }, lavender: { k: 'none' }, hive_gate: { k: 'gate', open: 1.15, hx: 1.95, hz: 0.35, h: 3 }, apple_ladder: { k: 'circle', r: 0.75, h: 3.4 }, long_table: { k: 'box', hx: 2.8, hz: 0.6, h: 0.95 }, cider_press: { k: 'box', hx: 1.6, hz: 1.2, h: 3.9 }, husband_post: { k: 'circle', r: 0.2, h: 2 }, apple_heap: { k: 'circle', r: 1.1, h: 0.5 },
  wallow: { k: 'none' }, bramble: { k: 'circle', r: 1.75, h: 2 }, sow_nest: { k: 'none' }, dug_pit: { k: 'circle', r: 1.5, h: 0.4 }, fallen_oak: { k: 'box', hx: 4.6, hz: 1, h: 2.5 }, fold_wall: { k: 'box', hx: 2, hz: 0.36, h: 1.6 }, stone_shepherd: { k: 'circle', r: 1, h: 4.6 }, hung_flock: { k: 'box', hx: 2, hz: 0.5, h: 2.7 },
  tithe_scale: { k: 'circle', r: 1.6, h: 8 }, tithe_heap: { k: 'circle', r: 1.5, h: 1.6 }, tithe_desk: { k: 'box', hx: 1.7, hz: 1.4, h: 3.4 }, queue_rail: { k: 'box', hx: 2, hz: 0.1, h: 1.1 }, duckboard: { k: 'none' },
  clamp: { k: 'circle', r: 3.3, h: 2.6 }, drawn_clamp: { k: 'circle', r: 1.7, h: 1 }, sod_hut: { k: 'circle', r: 2.4, h: 3.4 }, coal_sacks: { k: 'circle', r: 1.1, h: 1.4 }, cord_wood: { k: 'box', hx: 2, hz: 0.5, h: 1.7 }, wind_hurdle: { k: 'box', hx: 1.6, hz: 0.3, h: 2.1 },
  pay_wagon: { k: 'box', hx: 2.6, hz: 1.35, h: 4.2 }, chest_stack: { k: 'box', hx: 1.8, hz: 0.75, h: 1.4 }, cage_wagon: { k: 'box', hx: 1.9, hz: 1.15, h: 3 }, name_wall: { k: 'box', hx: 2.4, hz: 0.25, h: 3.1 }, waiting_sail: { k: 'none' },
  cut_face: { k: 'box', hx: 3.7, hz: 1.75, h: 4.4 }, crib_wall: { k: 'box', hx: 2.1, hz: 0.6, h: 2.4 }, pit_gate: { k: 'gate', open: 2.6, hx: 4.4, hz: 0.8, h: 6 }, stone_sled: { k: 'box', hx: 1.9, hz: 1, h: 2.1 },
  web_veil: { k: 'box', hx: 4.9, hz: 0.3, h: 8 }, web_gate: { k: 'gate', open: 1.7, hx: 4.9, hz: 0.35, h: 8 }, silk_shroud: { k: 'circle', r: 1, h: 1.8 }, red_thread: { k: 'none' },
  ferry_post: { k: 'box', hx: 1.4, hz: 0.5, h: 5.6 }, hull_house: { k: 'box', hx: 1.9, hz: 3.2, h: 2.8 }, candle_boats: { k: 'box', hx: 1.9, hz: 0.4, h: 1.1 }, driftwood: { k: 'none' },
  outlook: { k: 'none' }, sash_mast: { k: 'circle', r: 0.9, h: 11 }, door_wall: { k: 'box', hx: 2, hz: 0.2, h: 2.3 }, carpet_roof: { k: 'none' }, old_stone: { k: 'circle', r: 0.8, h: 4 }, barrow_door: { k: 'gate', open: 2.1, hx: 4.2, hz: 0.9, h: 6.4 }, grave_light: { k: 'circle', r: 0.35, h: 4 }, shield_rail: { k: 'box', hx: 2, hz: 0.2, h: 1.6 }, war_table: { k: 'circle', r: 1.35, h: 1 }, watch_kettle: { k: 'circle', r: 1.45, h: 1.1 }, boardwalk: { k: 'none' }, lake_gate: { k: 'gate', open: 2.1, hx: 4.1, hz: 0.7, h: 5.4 }, drying_sail: { k: 'circle', r: 0.2, h: 6 }, stone_bridge: { k: 'none' }, plank_bridge: { k: 'none' }, spring_head: { k: 'none' }, broad_step: { k: 'none' }, log_step: { k: 'none' }, skull_gate: { k: 'gate', open: 2.1, hx: 2.8, hz: 0.3, h: 4.4 },
  high_hedge: { k: 'box', hx: 3.55, hz: 0.7, h: 4.3 }, hedge_arch: { k: 'gate', open: 1.6, hx: 3.6, hz: 0.85, h: 5 }, topiary: { k: 'box', hx: 0.95, hz: 0.6, h: 3 }, barge: { k: 'box', hx: 2.1, hz: 6.3, h: 2.2 }, mill_wheel: { k: 'box', hx: 1.2, hz: 3.6, h: 6.2 }, grand_stand: { k: 'box', hx: 5.1, hz: 2.4, h: 5.6 }, rosette_post: { k: 'circle', r: 0.2, h: 4.7 }, basket_heap: { k: 'circle', r: 1.4, h: 1.4 }, osier_rack: { k: 'box', hx: 1.8, hz: 0.85, h: 3 }, eel_creel: { k: 'gate', open: 3.9, hx: 4.8, hz: 1.9, h: 12 }, horn_arch: { k: 'gate', open: 2.05, hx: 2.7, hz: 0.45, h: 4.6 }, straw_ewe: { k: 'circle', r: 0.25, h: 4 }, tor_stack: { k: 'circle', r: 6.2, h: 12 }, ogre_table: { k: 'box', hx: 2.8, hz: 1.5, h: 2.3 },
  quay_wall: { k: 'box', hx: 2.5, hz: 0.8, h: 3.6 }, aunt_stone: { k: 'circle', r: 1.35, h: 5 }, triple_tree: { k: 'gate', open: 2.8, hx: 3.6, hz: 0.35, h: 9 }, wheel_post: { k: 'circle', r: 0.25, h: 6 }, penny_hand: { k: 'circle', r: 1.75, h: 5.6 }, hay_cover: { k: 'box', hx: 2.6, hz: 2.6, h: 7 }, harvest_wagon: { k: 'box', hx: 1.55, hz: 3, h: 4 }, tread_crane: { k: 'box', hx: 1.7, hz: 2.5, h: 8 },
  wreck_prow: { k: 'box', hx: 1.9, hz: 2.6, h: 8 }, reed_stand: { k: 'box', hx: 2.5, hz: 0.4, h: 4.2 }, reed_bittern: { k: 'circle', r: 1.3, h: 7 }, lantern_tree: { k: 'circle', r: 0.35, h: 10 }, peat_bank: { k: 'box', hx: 3.7, hz: 1.7, h: 3.4 }, blind_light: { k: 'circle', r: 3.6, h: 25 }, great_bell: { k: 'circle', r: 2.1, h: 7 }, shear_legs: { k: 'gate', open: 2.3, hx: 3.4, hz: 0.4, h: 9 }, sunk_coach: { k: 'box', hx: 1.3, hz: 1.7, h: 2 }, face_post: { k: 'circle', r: 0.5, h: 4 }, salt_arch: { k: 'gate', open: 3.4, hx: 5, hz: 0.8, h: 13 },
  root_plate: { k: 'box', hx: 4.2, hz: 1.1, h: 9 }, string_house: { k: 'none' }, sunk_house: { k: 'box', hx: 3.1, hz: 2.55, h: 4.6 }, open_shelf: { k: 'box', hx: 2.45, hz: 0.42, h: 4.1 }, drowned_wheel: { k: 'box', hx: 7.8, hz: 1, h: 4.4 }, sluice: { k: 'box', hx: 3, hz: 0.45, h: 6.8 }, stopped_whirl: { k: 'none' },
  ringed_trunk: { k: 'circle', r: 1.35, h: 9 }, named_tree: { k: 'circle', r: 1.15, h: 9 }, gold_tree: { k: 'circle', r: 1.3, h: 9 }, leaf_drift: { k: 'none' }, tall_fern: { k: 'none' }, moss_gate: { k: 'gate', open: 2.9, hx: 5.7, hz: 1.35, h: 11 }, root_throne: { k: 'box', hx: 2.1, hz: 1.05, h: 5 },
  oak_tower: { k: 'circle', r: 3.9, h: 14 }, heart_oak: { k: 'circle', r: 6.2, h: 40 }, barrel_stack: { k: 'box', hx: 2.4, hz: 0.72, h: 2.9 }, resin_still: { k: 'box', hx: 2.85, hz: 1.2, h: 3.2 }, spoon_table: { k: 'box', hx: 3.8, hz: 1.65, h: 1.05 }, great_spoon: { k: 'circle', r: 0.35, h: 5 },
  ear_stone: { k: 'circle', r: 1.35, h: 4.5 }, silk_bale: { k: 'box', hx: 1.42, hz: 0.9, h: 1.7 }, moth_tree: { k: 'circle', r: 1.15, h: 9 }, great_stump: { k: 'circle', r: 2.45, h: 1.2 }, last_lamp: { k: 'circle', r: 0.22, h: 4.6 }, char_ring: { k: 'none' },
  straw_king: { k: 'circle', r: 2.5, h: 8 }, drowned_spire: { k: 'circle', r: 3.4, h: 20 }, faceless_lord: { k: 'circle', r: 3, h: 9 }, watch_beacon: { k: 'circle', r: 2.9, h: 13 }, stair_tower: { k: 'none' }, oak_stair: { k: 'none' }, burnt_frame: { k: 'box', hx: 3.1, hz: 2.7, h: 7 }, chimney_stack: { k: 'circle', r: 0.95, h: 6 }, silk_tree: { k: 'circle', r: 2, h: 34 }, cut_stones: { k: 'circle', r: 1.35, h: 1.5 }, thorn_arch: { k: 'gate', open: 3.4, hx: 5.8, hz: 1.4, h: 8 },
  castle_wall: { k: 'box', hx: 3, hz: 0.9, h: 6 }, castle_tower: { k: 'circle', r: 2.8, h: 12 }, castle_gate: { k: 'gate', open: 3, hx: 4.8, hz: 1.4, h: 8 }, throne_ruin: { k: 'box', hx: 2.6, hz: 1, h: 5 }, thorn_wall: { k: 'circle', r: 1.6, h: 3 },
};

export interface Structure { kind: StructureKind; x: number; z: number; yaw: number; s: number; /** Stable per slot: pick colour/shape variants from it. */ seed: number; /** A house whose door is shut: somebody's home, and no way in. */ shut?: boolean; /** What hangs over the door, and can be bought or learnt behind it (sense/doors.ts); null where nobody sells anything. */ sign?: SignOf | null }

/** Directions (radians, atan2(x, z)) in which roads leave a node. Gates go here; nothing else does. */
export const roadExits: Readonly<Record<NodeId, number[]>> = Object.fromEntries(NODE_IDS.map((id) => {
  const n = NODES[id];
  return [id, ROADS.filter((r) => r.a === id || r.b === id).map((r) => {
    const pts = r.a === id ? r.points : [...r.points].reverse();
    const p = pts.find((q) => hypot(q.x - n.x, q.z - n.z) > n.radius * 0.7) ?? pts[1]!;
    return atan2(p.x - n.x, p.z - n.z);
  })];
})) as Record<NodeId, number[]>;

const wrap = (a: number) => atan2(sin(a), cos(a));

/** Direction of the storehouse: the middle of the widest gap between roads, so carts never block a gate. */
const storeAngle: Readonly<Record<NodeId, number>> = Object.fromEntries(NODE_IDS.map((id) => {
  const e = [...roadExits[id]].sort((a, b) => a - b);
  let best = 0, gap = -1;
  e.forEach((a, i) => {
    const g = (i + 1 < e.length ? e[i + 1]! : e[0]! + Math.PI * 2) - a;
    if (g > gap) { gap = g; best = a + g / 2; }
  });
  // On a node with one very wide gap the landmark wants the middle: stand a third of the way in instead.
  return [id, wrap(gap > Math.PI * 0.9 ? best - gap / 5 : best)];
})) as Record<NodeId, number>;

class Builder {
  readonly out: Structure[] = [];
  private readonly n: { x: number; z: number };
  private readonly rng: () => number;
  private readonly exits: number[];
  /** Spots players and quests rely on: respawn, elder, storehouse chest. Nothing is built on them. */
  private readonly keepFree: readonly { x: number; z: number }[];
  constructor(id: NodeId, salt: string) { const p = nodePoints(id); this.keepFree = [p.giver, p.storehouse, p.respawn]; this.n = NODES[id]; this.rng = mulberry32(hashString(`${id}:${salt}`)); this.exits = roadExits[id]; }

  at(kind: StructureKind, dx: number, dz: number, yaw = 0, s = 1): void {
    this.out.push({ kind, x: this.n.x + dx, z: this.n.z + dz, yaw, s, seed: Math.floor(this.rng() * 1e9) });
  }
  polar(kind: StructureKind, a: number, d: number, yaw?: number, s = 1): void {
    // Default: front (+z local) faces the node centre.
    this.at(kind, sin(a) * d, cos(a) * d, yaw ?? a + Math.PI, s);
  }
  private clearOfRoad(a: number, d: number, halfWidth: number): boolean {
    // True distance from the road's centre line, not arc length: the two differ a lot for wide buildings close in.
    return this.exits.every((e) => { const w = Math.abs(wrap(a - e)); return (w < Math.PI / 2 ? sin(w) : 1) * d > halfWidth + 2.6; });
  }
  private clearOfOthers(a: number, d: number, r: number): boolean {
    const x = this.n.x + sin(a) * d, z = this.n.z + cos(a) * d;
    for (const p of this.keepFree) if (hypot(p.x - x, p.z - z) < r + 1.8) return false;
    return this.out.every((o) => {
      const f = FOOTPRINTS[o.kind];
      const or = (f.k === 'circle' ? f.r : f.k === 'none' ? 2 : hypot(f.hx, f.hz) * 0.88) * o.s;
      return hypot(o.x - x, o.z - z) > or + r + 0.9;
    });
  }
  /** Place `count` of a kind on rings between d0 and d1, off the roads and off each other. */
  scatter(kinds: StructureKind[], count: number, d0: number, d1: number, faceIn = true): void {
    for (let i = 0, placed = 0; placed < count && i < count * 90; i++) {
      // Move on to the next kind when one keeps failing, or a big hall with no room would block every house after it.
      const kind = kinds[(placed + Math.floor(i / 40)) % kinds.length]!;
      const f = FOOTPRINTS[kind];
      const r = f.k === 'circle' ? f.r : f.k === 'none' ? 3 : hypot(f.hx, f.hz) * 0.88;
      const a = this.rng() * Math.PI * 2, d = d0 + this.rng() * (d1 - d0);
      if (!this.clearOfRoad(a, d, r) || !this.clearOfOthers(a, d, r)) continue;
      this.polar(kind, a, d, faceIn ? a + Math.PI + (this.rng() - 0.5) * 0.5 : this.rng() * Math.PI * 2, 0.94 + this.rng() * 0.12);
      placed++;
    }
  }
  /**
   * The piece that gives a tier its skyline. Placed before walls and houses, as far from the roads
   * as it can stand; a round one may shrink a little where many roads meet, but it is never left out.
   */
  landmark(kind: StructureKind, d0: number, d1: number, inside: number): void {
    const f = FOOTPRINTS[kind];
    if (f.k !== 'circle' && f.k !== 'box') throw new Error(`bad landmark ${kind}`);
    const size = f.k === 'circle' ? f.r : hypot(f.hx, f.hz) * 0.88;
    let best = null as { a: number; d: number; s: number; score: number } | null;
    for (const s of f.k === 'circle' ? [1, 0.88, 0.76, 0.66] : [1]) {
      const r = size * s;
      for (let d = d0; d <= d1; d += 0.5) {
        if (d + r > inside) continue;
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const road = Math.min(...this.exits.map((e) => { const w = Math.abs(wrap(a - e)); return (w < Math.PI / 2 ? sin(w) : 1) * d - r; }));
          // Cheap test first: most candidates are already worse than the best one.
          if ((!best || road > best.score) && this.clearOfOthers(a, d, r)) best = { a, d, s, score: road };
        }
      }
      if (best && best.score > 2.6) break;
    }
    if (best) this.polar(kind, best.a, best.d, undefined, best.s);
  }
  /** Closed wall ring with a gate on every road and optional towers. */
  ring(wall: StructureKind, gate: StructureKind, radius: number, tower: StructureKind | null, towers: number): void {
    const g = FOOTPRINTS[gate], w = FOOTPRINTS[wall];
    if (g.k !== 'gate' || w.k !== 'box') throw new Error(`bad ring ${wall}/${gate}`);
    const gateHalf = asin(Math.min(1, g.hx / radius));
    for (const e of this.exits) this.polar(gate, e, radius, e);
    const sorted = [...this.exits].map(wrap).sort((a, b) => a - b);
    sorted.forEach((e, i) => {
      const from = e + gateHalf, next = i + 1 < sorted.length ? sorted[i + 1]! : sorted[0]! + Math.PI * 2;
      const arc = next - gateHalf - from;
      if (arc <= 0.02) return;
      const count = Math.max(1, Math.round((arc * radius) / (w.hx * 2 * 0.98)));
      for (let k = 0; k < count; k++) this.polar(wall, from + (arc * (k + 0.5)) / count, radius, from + (arc * (k + 0.5)) / count, (arc * radius) / (count * w.hx * 2 * 0.98));
    });
    if (!tower) return;
    for (let i = 0; i < towers; i++) {
      const a = (i / towers) * Math.PI * 2 + 0.2;
      if (this.exits.every((e) => Math.abs(wrap(a - e)) > gateHalf + 0.16)) this.polar(tower, a, radius);
    }
  }
}

function playerSettlement(id: NodeId, tier: number): Structure[] {
  const b = new Builder(id, 'town');
  // The waystone is the respawn point and never moves. Quest giver and storehouse sit beside it at every tier.
  b.at('waystone', 0, 0);
  if (tier === 0) {
    b.scatter(['campfire', 'banner'], 2, 3.5, 6);
    b.scatter(['tent'], 3, 7, 11);
    return b.out;
  }
  b.polar('storehouse', storeAngle[id], 12.5);
  b.scatter(['banner'], 2, 3.2, 5.5);
  if (tier === 1) {
    b.scatter(['well'], 1, 7, 9);
    b.scatter(['longhouse', 'cottage', 'cottage', 'cottage', 'cottage', 'cottage'], 7, 12, 21);
    b.scatter(['windmill', 'field', 'field', 'field'], 4, 22, 28);
    return b.out;
  }
  if (tier === 2) {
    b.landmark('guildhall', 13, 19, 25);
    b.ring('palisade', 'palisade_gate', 27, 'watchtower', 6);
    b.scatter(['chapel', 'smithy', 'longhouse'], 3, 12, 20);
    b.scatter(['well', 'market'], 4, 7.5, 11);
    b.scatter(['cottage', 'townhouse'], 11, 11, 23);
    return b.out;
  }
  if (tier === 3) {
    b.landmark('keep', 14, 20, 27);
    b.ring('stone_wall', 'stone_gate', 30, 'round_tower', 8);
    b.scatter(['statue', 'well'], 2, 7, 10);
    b.scatter(['chapel', 'guildhall', 'smithy', 'market', 'market', 'market'], 6, 10, 22);
    b.scatter(['townhouse', 'townhouse', 'longhouse'], 15, 11, 26);
    return b.out;
  }
  b.landmark('grand_spire', 14, 20, 28);
  b.landmark('keep', 14, 20, 28);
  b.ring('stone_wall', 'stone_gate', 31, 'round_tower', 14);
  b.scatter(['statue', 'well', 'statue'], 3, 7, 10);
  b.scatter(['guildhall', 'chapel', 'guildhall'], 3, 13, 23);
  b.scatter(['market'], 4, 7, 11);
  b.scatter(['townhouse'], 20, 10, 27);
  return b.out;
}

function ruins(id: NodeId): Structure[] {
  const b = new Builder(id, 'ruins');
  b.at('waystone', 0, 0); b.scatter(['campfire'], 1, 4.5, 6);
  b.scatter(['ruin_house', 'ruin_wall', 'rubble', 'rubble'], 22, 8, 27, false);
  return b.out;
}

function stronghold(id: NodeId, level: number): Structure[] {
  const b = new Builder(id, 'stronghold');
  if (id === 'cinder_throne') {
    b.at('cinder_citadel', 0, -14);
    b.ring('obsidian_wall', 'obsidian_gate', 38, 'obsidian_tower', 14);
    b.scatter(['dark_keep', 'lava_forge', 'lava_forge'], 4, 22, 28);
    b.scatter(['bone_totem', 'ember_brazier', 'war_banner', 'cage'], 16, 12, 34);
    return b.out;
  }
  if (level === 1) {
    b.ring('spike_wall', 'spike_gate', 18, null, 0);
    b.scatter(['war_tent'], 4, 8, 14); b.scatter(['ember_brazier', 'war_banner', 'bone_totem', 'cage'], 7, 5, 15);
    b.polar('watchtower', roadExits[id][0]! + 0.5, 15);
    return b.out;
  }
  if (level === 2) {
    b.landmark('dark_keep', 11, 16, 23);
    b.ring('obsidian_wall', 'obsidian_gate', 25, 'obsidian_tower', 6);
    b.scatter(['lava_forge', 'war_tent', 'war_tent', 'war_tent', 'war_tent'], 5, 10, 21);
    b.scatter(['ember_brazier', 'war_banner', 'bone_totem', 'cage'], 12, 6, 22);
    return b.out;
  }
  b.landmark('cinder_citadel', 13, 19, 27);
  b.landmark('dark_keep', 13, 19, 27);
  b.ring('obsidian_wall', 'obsidian_gate', 30, 'obsidian_tower', 12);
  b.scatter(['lava_forge'], 2, 13, 24);
  b.scatter(['war_tent'], 5, 12, 26); b.scatter(['ember_brazier', 'war_banner', 'bone_totem', 'cage'], 16, 7, 27);
  return b.out;
}

export function nodeLayout(id: NodeId, s: Pick<NodeState, 'owner' | 'tier' | 'stronghold' | 'ruined'>): Structure[] {
  if (s.owner === 'ai') return stronghold(id, s.stronghold);
  return s.ruined ? ruins(id) : playerSettlement(id, s.tier);
}

/** Interactable spots, fixed for the life of the node so quests can point at them. */
export function nodePoints(id: NodeId): { giver: { x: number; z: number; yaw: number }; storehouse: { x: number; z: number }; respawn: { x: number; z: number } } {
  const n = NODES[id];
  const a = storeAngle[id];
  // The chest stands in front of the storehouse door; the elder beside the waystone, facing the respawn spot.
  return { giver: { x: n.x + 3.4, z: n.z - 2.6, yaw: Math.PI * 0.8 }, storehouse: { x: n.x + sin(a) * 8.3, z: n.z + cos(a) * 8.3 }, respawn: { x: n.x, z: n.z + 4.5 } };
}

/** `rest`: metres the floor of a thing is above the ground at its middle, where there is a hill (sense/lean.ts, restOf). Feet stand on it as high as it is drawn. */
export function structureColliders(list: readonly Structure[], rest?: (s: Structure) => number): Collider[] {
  const out: Collider[] = [];
  for (const o of list) {
    const f = FOOTPRINTS[o.kind];
    if (f.k === 'none') continue;
    if (o.kind in STEPPED) { out.push(...steppedColliders(o)); continue; }
    const share = rest ? topShare(o.kind) : undefined, by = share === undefined ? 0 : rest!(o), top = Math.abs(by) < 0.02 ? {} : { top: f.h * (f.k === 'circle' ? o.s : 1) * share! + by };
    if (f.k === 'circle') { out.push({ k: 'circle', x: o.x, z: o.z, r: f.r * o.s, h: f.h * o.s, tag: o.kind, ...top }); continue; }
    if (f.k === 'box') { out.push({ k: 'box', x: o.x, z: o.z, hx: f.hx * o.s, hz: f.hz, yaw: o.yaw, h: f.h, tag: o.kind, ...top }); continue; }
    // A gate is two posts either side of an opening.
    const half = (f.hx - f.open) / 2, mid = f.open + half;
    for (const side of [-1, 1]) out.push({ k: 'box', x: o.x + cos(o.yaw) * mid * side, z: o.z - sin(o.yaw) * mid * side, hx: half, hz: f.hz, yaw: o.yaw, h: f.h, tag: o.kind });
  }
  return out;
}

/** What the old frontier and Briarvale are planted with. */
export type HomeScatterKind = 'tree' | 'pine' | 'deadtree' | 'boulder' | 'obsidian'
  /** Briarvale only. */
  | 'oak' | 'beech' | 'fir' | 'snag' | 'birch' | 'willow' | 'webtree';
/** The rest grows on the continent: continent/growth.ts. */
export type ScatterKind = HomeScatterKind | GrowthKind;
export interface ScatterProp { kind: ScatterKind; x: number; z: number; r: number; h: number; s: number; yaw: number; seed: number }

let scattered: ScatterProp[] | null = null;

/** Wild trees and rocks between the nodes. Never on a road or inside a node's building ground. */
export function worldScatter(): readonly ScatterProp[] {
  if (scattered) return scattered;
  const rng = mulberry32(424242);
  const out: ScatterProp[] = [];
  const b = FRONTIER_BOUNDS;
  for (let i = 0; i < 9000 && out.length < 720; i++) {
    const x = b.minX + 4 + rng() * (b.maxX - b.minX - 8), z = b.minZ + 4 + rng() * (b.maxZ - b.minZ - 8);
    if (roadDistance(x, z) < 5.5) continue;
    if (NODE_IDS.some((id) => hypot(NODES[id].x - x, NODES[id].z - z) < NODES[id].radius + 7)) continue;
    // Clumps: woods and rock fields with open ground between, not even noise.
    const wood = sin(x * 0.052 + 2) + cos(z * 0.047 - 1) + sin((x + z) * 0.031);
    if (rng() > 0.25 + wood * 0.35) continue;
    if (out.some((o) => sq(o.x - x) + sq(o.z - z) < 12)) continue;
    const ash = ashAt(x, z), roll = rng();
    const kind: HomeScatterKind = ash > 0.6 ? (roll < 0.5 ? 'deadtree' : roll < 0.8 ? 'obsidian' : 'boulder') : ash > 0.25 ? (roll < 0.45 ? 'pine' : roll < 0.75 ? 'deadtree' : 'boulder') : roll < 0.5 ? 'tree' : roll < 0.82 ? 'pine' : 'boulder';
    const s = 0.8 + rng() * 0.6;
    const base = { tree: { r: 0.55, h: 5.5 }, pine: { r: 0.5, h: 6.5 }, deadtree: { r: 0.45, h: 4 }, boulder: { r: 1.2, h: 2.2 }, obsidian: { r: 0.9, h: 3 } }[kind as 'tree' | 'pine' | 'deadtree' | 'boulder' | 'obsidian'];
    out.push({ kind, x, z, r: base.r * s, h: base.h * s, s, yaw: rng() * Math.PI * 2, seed: Math.floor(rng() * 1e9) });
  }
  scattered = out;
  return out;
}

/** The part of the map that never changes. Comes first in every collision index, on both sides. */
export const scatterColliders = (): Collider[] => worldScatter().map((p) => ({ k: 'circle', x: p.x, z: p.z, r: p.r, h: p.h, tag: p.kind }));

export function frontierColliders(states: NodeStates): Collider[] {
  return [
    ...scatterColliders(),
    ...NODE_IDS.flatMap((id) => structureColliders(nodeLayout(id, states[id]))),
  ];
}

