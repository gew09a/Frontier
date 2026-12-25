import { cos, sin } from '../exact.ts';
import type { Footprint, StructureKind } from '../frontier/layout.ts';

/**
 * What people have built in the countries of the continent, by who built it. Structures like all others:
 * content and settlements put them down, colliders come from here, models from
 * client/src/render/env/kit/places. Boxes are half extents; every front looks towards +z.
 */
export type PlaceStructureKind =
  // The drowned abbey and its order: pale stone, pointed arches, green water marks (Hollowdown, the Sallowfen)
  | 'abbey_front' | 'abbey_wall' | 'abbey_arch' | 'abbey_pillar' | 'abbey_tower' | 'abbey_tomb' | 'abbey_saint' | 'fallen_bell'
  // The buried kings (the Sunscar)
  | 'tomb_gate' | 'tomb_steps' | 'tomb_wall' | 'tomb_column' | 'obelisk' | 'tomb_guardian' | 'colossus_head' | 'mud_house' | 'wind_tower' | 'awning' | 'cistern'
  // The north: halls, barrows, and the kingdom under the ice (the Highmarch, Frostmere, the Pale Waste)
  | 'mead_hall' | 'barrow_door' | 'rune_stone' | 'carved_post' | 'hide_hut' | 'frozen_wall' | 'frozen_tower' | 'ice_throne'
  // Riders of the gold country (the Amberveldt)
  | 'yurt' | 'rider_tent' | 'wagon_house' | 'horse_line' | 'spirit_poles'
  // On legs, over the water (the Sallowfen)
  | 'stilt_house' | 'stilt_hut' | 'net_rack' | 'marsh_lantern' | 'plank_walk'
  // What the jungle has swallowed (Jadewater)
  | 'temple_stair' | 'temple_gate' | 'temple_wall' | 'temple_face' | 'serpent_pillar' | 'altar_stone' | 'reed_hut'
  // The people under the great trees (the Elderwood)
  | 'tree_house' | 'root_house' | 'living_arch' | 'glow_post'
  // Ways over things
  | 'wood_bridge' | 'stone_bridge' | 'rope_bridge' | 'long_pier';

const box = (hx: number, hz: number, h: number): Footprint => ({ k: 'box', hx, hz, h }), round = (r: number, h: number): Footprint => ({ k: 'circle', r, h }), gate = (open: number, hx: number, hz: number, h: number): Footprint => ({ k: 'gate', open, hx, hz, h }), none: Footprint = { k: 'none' };
export const PLACE_FOOTPRINTS: Readonly<Record<PlaceStructureKind, Footprint>> = {
  abbey_front: gate(1.5, 5.4, 1, 15), abbey_wall: box(3, 0.7, 7), abbey_arch: gate(1.9, 3, 0.6, 7), abbey_pillar: round(0.75, 7), abbey_tower: box(3, 3, 19), abbey_tomb: box(0.75, 1.35, 1.1), abbey_saint: round(0.8, 3.4), fallen_bell: round(1, 1.5),
  tomb_gate: gate(1.9, 5.6, 1.8, 10), tomb_steps: box(6.3, 6.6, 9), tomb_wall: box(3, 0.8, 4.4), tomb_column: round(0.9, 7), obelisk: round(1.1, 12), tomb_guardian: box(1.5, 3.4, 4.6), colossus_head: round(2, 4.4), mud_house: box(3, 2.6, 4), wind_tower: box(1.4, 1.4, 8.5), awning: none, cistern: round(1.4, 1.1),
  mead_hall: box(4.2, 8, 9.5), barrow_door: box(3.4, 2.6, 4), rune_stone: round(0.8, 3.2), carved_post: round(0.35, 4.6), hide_hut: round(2.2, 3.4), frozen_wall: box(3, 1, 7.5), frozen_tower: round(2.9, 15), ice_throne: box(1.7, 1.4, 5),
  yurt: round(2.9, 3.6), rider_tent: box(3, 2, 2.6), wagon_house: box(1.35, 2.7, 3.6), horse_line: box(2.6, 0.3, 1.3), spirit_poles: round(0.3, 1.5),
  stilt_house: box(2.9, 2.6, 6.4), stilt_hut: box(1.9, 1.9, 5), net_rack: box(1.6, 0.35, 1.5), marsh_lantern: round(0.22, 1.5), plank_walk: none,
  temple_stair: box(5.2, 5.8, 8.5), temple_gate: gate(1.8, 3.8, 1.3, 7), temple_wall: box(3, 0.8, 3.6), temple_face: round(2.1, 5), serpent_pillar: round(0.8, 6.4), altar_stone: box(1.5, 0.9, 1.1), reed_hut: round(2.1, 4),
  tree_house: round(2.1, 26), root_house: round(2.7, 5), living_arch: gate(1.7, 2.9, 0.7, 5.4), glow_post: round(0.25, 1.5),
  wood_bridge: none, stone_bridge: none, rope_bridge: none, long_pier: none,
};
export const PLACE_KINDS = Object.keys(PLACE_FOOTPRINTS) as PlaceStructureKind[];
/** How long the ways are, along z, and how wide between their rails: for whoever lays them. Their boards lie at y = 0 at both ends. */
export const PLACE_SPAN: Readonly<Record<'wood_bridge' | 'stone_bridge' | 'rope_bridge' | 'long_pier' | 'plank_walk', { long: number; wide: number; /** How far the middle stands over (or hangs under) the ends. */ rise: number }>> = {
  wood_bridge: { long: 10, wide: 2.8, rise: 0.5 }, stone_bridge: { long: 14, wide: 3.6, rise: 1.1 }, rope_bridge: { long: 16, wide: 1.4, rise: -1.2 }, long_pier: { long: 14, wide: 2.6, rise: 0 }, plank_walk: { long: 4, wide: 1.4, rise: 0 },
};

/** [kind, right, forward, yaw, scale]: metres from the middle of a place, front towards +z. */
export type PlacePiece = readonly [kind: StructureKind, x: number, z: number, yaw?: number, s?: number];
const E = Math.PI / 2, ring = (kind: StructureKind, n: number, d: number, from = 0, turn = Math.PI): PlacePiece[] => Array.from({ length: n }, (_, i): PlacePiece => { const a = from + (i / n) * Math.PI * 2; return [kind, sin(a) * d, cos(a) * d, a + turn]; });
/** Places that are ready to be put down, one or two for each people. They also show how the pieces are meant to be used. */
export const PLACE_LOOKS: Readonly<Record<string, readonly PlacePiece[]>> = {
  abbey_ruin: [['abbey_front', 0, 11], ['abbey_wall', -5.6, 6.6, E], ['abbey_wall', -5.6, 0.6, E], ['abbey_wall', 5.6, 6.6, -E], ['abbey_arch', 0, -6.5], ['abbey_pillar', -2.9, 4], ['abbey_pillar', 2.9, 4], ['abbey_pillar', -2.9, -1.2], ['abbey_tower', 9.4, 9], ['abbey_tomb', 0, -9.6], ['abbey_saint', -3.4, -9.8], ['fallen_bell', 6.6, 2.4, 1], ['rubble', 5.4, -2], ['rubble', -7.6, -5.4]],
  king_tomb: [['tomb_steps', 0, -9], ['tomb_gate', 0, 2.5], ['tomb_wall', -8.6, 2.5], ['tomb_wall', 8.6, 2.5], ['tomb_guardian', -3.6, 9.5, 0.12], ['tomb_guardian', 3.6, 9.5, -0.12], ['obelisk', -6.6, 14], ['obelisk', 6.6, 14], ['tomb_column', -8, -3], ['tomb_column', 8, -3], ['colossus_head', 11.5, 8, -0.6]],
  desert_village: [['cistern', 0, 0], ['mud_house', -7, -4, 0.5], ['mud_house', 6.8, -4.6, -0.4], ['mud_house', -0.4, -9.4], ['wind_tower', 3.8, -8.6], ['awning', -3.4, 3.4, 0.4], ['awning', 4, 3.6, -0.5], ['barrels', 2.4, -3], ['crates', -2.8, -3.2]],
  north_hall: [['mead_hall', 0, -6], ['carved_post', -3.4, 4.4], ['carved_post', 3.4, 4.4], ['rune_stone', -7.4, 2.2, 0.5], ['campfire', 0, 7.4], ['log_pile', 6.6, -2, E], ['pelt_rack', -7, -4, 1]],
  barrow_field: [['barrow_door', 0, -6], ['barrow_door', -9.4, -1.4, 0.8], ['barrow_door', 9.6, -2, -0.7], ...ring('rune_stone', 5, 5.6, 0.4), ['bone_pile', 2.6, -1.4]],
  hunters_camp: [['campfire', 0, 0], ['hide_hut', -4.8, -3.2, 0.9], ['hide_hut', 4.4, -4, -0.7], ['pelt_rack', 4.8, 2, -0.9], ['log_pile', -4.6, 2.8, 0.4], ['carved_post', 0.4, -5.4]],
  frozen_court: [['ice_throne', 0, -8.4], ['frozen_wall', -5.8, -5, E], ['frozen_wall', -5.8, 1, E], ['frozen_wall', 5.8, -5, -E], ['frozen_tower', -7.6, 7], ['frozen_tower', 7.8, -10.6], ['rubble', 4.6, 3]],
  rider_camp: [['campfire', 0, 0], ['yurt', -6, -3.6, 1], ['yurt', 5.8, -4.2, -0.9], ['yurt', 0.4, -8.6, 0], ['rider_tent', -5.6, 5, 2.2], ['wagon_house', 7.4, 3.2, -1.4], ['horse_line', 1.4, 8.4, 0.2], ['spirit_poles', -2.4, 4.4], ['spirit_poles', 2.8, 3.8]],
  fen_village: [['stilt_house', -5.6, -4.4, 0.7], ['stilt_house', 5.4, -5, -0.6], ['stilt_hut', 0, -9.2, 0], ['net_rack', -4.4, 3, 0.4], ['marsh_lantern', -1.8, -1], ['marsh_lantern', 2, 2.6], ['plank_walk', 0, 0, 0], ['plank_walk', 0, 4, 0], ['plank_walk', -2.6, -2.6, 0.8], ['plank_walk', 2.6, -2.8, -0.8]],
  sunken_temple: [['temple_stair', 0, -9], ['temple_gate', 0, 6.6], ['temple_wall', -7, 6.6], ['temple_wall', 7, 6.6], ['temple_wall', -9.6, 3.2, E], ['serpent_pillar', -4, 0.8], ['serpent_pillar', 4, 0.8], ['altar_stone', 0, -1.4], ['temple_face', 9.8, -1, -0.9], ['rubble', -6.4, -2.6]],
  reed_village: [['campfire', 0, 0], ...ring('reed_hut', 4, 7, 0.6), ['altar_stone', 0, -3.4], ['serpent_pillar', 3.4, 2.6]],
  tree_village: [['tree_house', -7, -5, 0.8], ['tree_house', 8, -6.4, -0.7], ['root_house', 0.6, -11, 0], ['living_arch', 0, 6.4], ['glow_post', -2.4, 2.4], ['glow_post', 2.6, 1.2], ['glow_post', -1, -4.6], ['well', 3, -2.4]],
};
