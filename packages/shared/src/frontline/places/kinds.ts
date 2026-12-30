import type { Good } from '../types.ts';
import type { Corner, Home, PlaceDef, PlaceKind } from './types.ts';

/**
 * The places of the Vhar, out of what the game has already: turf, logs and hides, never a white wall or a straight street, so that nobody
 * takes them for ours. A kind is a list; layouts/natives.ts puts it on the ground, wherever there is room beside a road.
 */
/** Bent tusks and laced hides: what one takes along when the herd moves. */
export const HUT: Home = { kind: 'hide_hut', r: 3.9, door: 3, s: 1.3, hurt: 'bone_pile', mended: 'cottage' }, HUT_LOW: Home = { ...HUT, r: 3.5, door: 2.6, s: 1.1, mended: 'tent' }, /** With room for the beasts. */ WIDE: Home = { ...HUT, r: 4.5, door: 3.6, s: 1.55, hurt: 'rubble' };
/** Of a town, where they stand wall to wall: `flush` means that the row they are in has measured them already. */
export const LOFT: Home = { kind: 'vhar_loft', r: 3.6, door: 3.6, hurt: 'burnt_house', mended: 'townhouse', flush: true }, ROW: Home = { kind: 'vhar_row', r: 4.8, door: 3.9, hurt: 'burnt_house', mended: 'lodge', flush: true }, GREAT: Home = { kind: 'vhar_great', r: 9.4, door: 9.8, hurt: 'burnt_barn', mended: 'mead_hall', flush: true };
export const HIDE: Home = { kind: 'burrow_hut', r: 3.6, door: 2.2, s: 1.15, hurt: 'bone_pile', mended: 'tent' };
export const BYRE: Home = { kind: 'byre', r: 5, door: 3.1, hurt: 'burnt_house', mended: 'byre' };
/** Where a whole kin lives, its dogs and its dead king included. */
export const LODGE: Home = { kind: 'vhar_hall', r: 6.3, door: 6.2, hurt: 'burnt_house', mended: 'lodge' }, HALL: Home = { ...LODGE, r: 6.6, hurt: 'burnt_barn', mended: 'longhouse' };
export const TENT: Home = { kind: 'war_tent', r: 3.4, door: 2.4, s: 1.05, hurt: 'host_tent_burnt', mended: 'tent' };

/** Bones round a light: they talk to somebody there, and nobody knows whether he answers. */
const BONES = [['vhar_post', -2.9, -1.4, 0.5], ['vhar_post', 2.8, -1.8, -0.5], ['carved_post', 0, -2.9, 0, 1.1], ['ember_brazier', 0, 0]] as const;
const BELL = [['great_bell', 0, 0, 0, 0.62]] as const;

export const PLACES: Readonly<Record<PlaceKind, PlaceDef>> = {
  village: {
    word: 'Village', homes: [HUT, BYRE, HUT_LOW, HIDE, LODGE, HUT, WIDE, LODGE, HUT, HIDE, HUT_LOW, BYRE, WIDE, HUT, HUT_LOW], close: [HUT_LOW, HIDE, HUT, HUT_LOW, WIDE], racks: 9, masts: 2, pens: 4,
    seat: { kind: 'vhar_hall', hurt: 'burnt_house' },
    plots: {
      barracks: { pieces: [['vhar_hall', 0, -0.6]], hurt: 'burnt_house' }, workshop: { pieces: [['free_shelter', -1.6, -0.6, 0.1, 1.2], ['vhar_hide', 2.4, -1.4, 0.2], ['chop_block', 1.8, 1.2]], hurt: 'rubble' },
      palisade: { pieces: [['haystack', -3.2, 0.2], ['haystack', -0.4, -0.6, 1], ['hand_cart', 2.6, 0.4, 1.2]], hurt: null }, shrine: { pieces: BONES, hurt: 'bone_pile' }, board: { pieces: BELL, hurt: null },
    },
    wall: { kind: 'field_palisade', gate: 'field_gate', share: [0, 0.12, 0.5, 1], gates: 2, tower: 'field_lookout', towers: [0, 0, 2, 3] },
    lots: [0, 0, 2, 3], corners: 2, fields: 2, folk: 6, dogs: 2, children: 3,
  },
  works: {
    word: 'Work camp', homes: [LODGE, WIDE, HUT_LOW, HUT, HIDE, WIDE, LODGE, HUT, HIDE], close: [HUT_LOW, WIDE, HUT, HIDE], racks: 6, masts: 1, pens: 2,
    seat: { kind: 'vhar_hall', hurt: 'burnt_barn' },
    plots: {
      barracks: { pieces: [['vhar_hall', 0, -0.6]], hurt: 'burnt_house' }, workshop: { pieces: [['vhar_furnace', 0, 0]], hurt: 'burnt_house' },
      palisade: { pieces: [['ore_cart', -4, 0, 0.6], ['cut_stones', 0, -0.4], ['ore_cart', 3.6, 0.4, -0.5]], hurt: null }, shrine: { pieces: BONES, hurt: 'bone_pile' }, board: { pieces: BELL, hurt: null },
    },
    wall: { kind: 'field_palisade', gate: 'field_gate', share: [0.25, 0.4, 0.8, 1], gates: 0, tower: 'field_lookout', towers: [1, 1, 2, 4] },
    lots: [0, 1, 2, 3], corners: 4, fields: 0, folk: 4, dogs: 1, children: 0,
  },
  post: {
    word: 'Fort', homes: [HUT, LODGE, HIDE, HUT_LOW], close: [HUT_LOW, HIDE, HUT], racks: 5, masts: 1, pens: 1,
    seat: { kind: 'war_tent', s: 1.6, hurt: 'host_tent_burnt' },
    plots: {
      barracks: { pieces: [['vhar_hall', 0, -0.6]], hurt: 'burnt_house' }, workshop: { pieces: [['free_shelter', -1.6, -0.6, 0.1, 1.2], ['weapon_rack', 2.2, -1.2], ['weapon_rack', 2.4, 0.8, 0.3]], hurt: 'rubble' },
      palisade: { pieces: [['field_lookout', 0, 0]], hurt: 'host_tower_burnt' }, shrine: { pieces: BONES, hurt: 'bone_pile' }, board: { pieces: BELL, hurt: null },
    },
    wall: { kind: 'field_palisade', gate: 'field_gate', share: [0.4, 0.55, 0.9, 1], gates: 0, tower: 'field_lookout', towers: [1, 2, 3, 4] },
    lots: [1, 1, 2, 3], corners: 1, fields: 0, folk: 2, dogs: 2, children: 0,
  },
  town: {
    word: 'Fortress', homes: [HALL, LODGE, HUT, LODGE, WIDE, BYRE, HUT_LOW, LODGE, HUT, HIDE, WIDE, HALL, HUT_LOW, HUT, LODGE, WIDE, BYRE, HUT_LOW, LODGE, HUT, HIDE, WIDE], close: [HUT, HUT_LOW, HIDE, HUT, HUT_LOW], racks: 10, masts: 2, pens: 2,
    // Before the stair of the temple, and nothing in the way of the eye.
    seat: { kind: 'vhar_altar', hurt: 'rubble' },
    plots: {
      barracks: { pieces: [['vhar_hall', 0, -0.6]], hurt: 'burnt_barn' }, workshop: { pieces: [['vhar_furnace', 0, 0]], hurt: 'burnt_house' },
      palisade: { pieces: [['host_dump', -3.6, 0], ['host_rack', 0.4, 0.2], ['host_dump', 4, 0, 0.3]], hurt: 'rubble' }, shrine: { pieces: BONES, hurt: 'bone_pile' }, board: { pieces: BELL, hurt: null },
    },
    wall: { kind: 'old_wall', gate: 'old_gate', share: [1, 1, 1, 1], gates: 0, tower: 'old_tower', towers: [16, 16, 16, 16], stays: true },
    lots: [1, 2, 3, 4], corners: 2, fields: 2, folk: 8, dogs: 2, children: 4,
  },
  warcamp: {
    word: 'War camp', homes: [TENT, TENT, TENT, TENT, TENT, TENT], close: [], racks: 5, masts: 1, pens: 0,
    seat: { kind: 'host_pavilion', hurt: 'host_tent_burnt' },
    plots: {
      barracks: { pieces: [['war_tent', -3, -0.6], ['war_tent', 1.6, -0.8, 0.2], ['host_rack', 4.6, 1.6]], hurt: 'host_tent_burnt' }, workshop: { pieces: [['host_forge', 0, 0]], hurt: 'burnt_house' },
      palisade: { pieces: [['field_lookout', 0, 0]], hurt: 'host_tower_burnt' }, shrine: { pieces: BONES, hurt: 'bone_pile' }, board: { pieces: [['host_board', 0, -0.4], ['ember_brazier', 1.9, 0.2]], hurt: null },
    },
    wall: { kind: 'field_palisade', gate: 'field_gate', share: [0.7, 0.8, 1, 1], gates: 0, tower: 'field_lookout', towers: [2, 2, 4, 4] },
    lots: [3, 3, 4, 5], corners: 0, fields: 0, folk: 0, dogs: 2, children: 0,
  },
};

/** How the good of the place comes about, in hands that do not ask how it grows back. */
export const CORNERS: Readonly<Record<Good, readonly Corner[]>> = {
  timber: [
    { r: 5.2, pieces: [['log_pile', -2.4, -2, 0.1], ['log_pile', 1.2, -2.6, -0.1], ['cord_wood', 3.4, 0, 1.5], ['chop_block', -1.6, 1]], hands: [['chop', -0.6, 1, -1.6, 1], ['chop', 1.6, 0.6, 1.4, -2]] },
    { r: 6, pieces: [['clamp', 0, -1.6, 0, 0.9], ['cord_wood', 4, 1.6, 1.3], ['coal_sacks', -3.6, 1.8]], hands: [['dig', 1.6, 2.4, 0, -1], ['sit', -2, 2.8, 0, 0]] },
  ],
  iron: [
    { r: 5.8, pieces: [['vhar_furnace', 0, -1.6], ['coal_sacks', -4.2, 1.4], ['ore_cart', 4, 1.6, 0.5]], hands: [['hammer', -1.2, 2.4, 0, 0], ['hammer', 1.4, 2.2, 0, 0]] },
    { r: 5, pieces: [['ore_cart', -2.6, -1, 0.5], ['cut_stones', 0.4, -2.4], ['ore_cart', 2.8, 0.6, -0.4]], hands: [['hammer', 0.4, -0.4, 0.4, -2.4], ['dig', -1, 1.4, -2, 0]] },
  ],
  hides: [
    { r: 6, pieces: [['wattle', -4.2, 0, 1.57], ['wattle', 4.2, 0, 1.57], ['wattle', -2.6, -4, 0], ['wattle', 1, -4, 0], ['trough', 0.4, 2.6]], hands: [['talk', 2.4, 3.6, 0, 0]], beasts: ['front_ox', 'front_ox_dark', 'front_ox'] },
    { r: 5, pieces: [['vhar_hide', -2.4, -2, 0.15], ['vhar_hide', 0.9, -2.6, -0.1], ['pelt_rack', 3.2, 0, 1.2], ['chop_block', -2.4, 1.2], ['bone_pile', 1.6, 1.8]], hands: [['hammer', -1.4, 1.4, -2.4, 1.2], ['dig', 0.6, -0.8, 0.8, -2.6]] },
  ],
  stone: [
    { r: 5.2, pieces: [['cut_stones', -2.4, -1.6], ['cut_stones', 1.6, -2.2, 1], ['stone_sled', 2.4, 1.2, 0.8], ['rubble', -2.8, 1.6]], hands: [['hammer', -1, -0.4, -2.4, -1.6], ['hammer', 0.6, -0.4, 1.6, -2.2]] },
  ],
  herbs: [
    { r: 5, pieces: [['herb_patch', -2.4, -1.6], ['herb_patch', 1, -1.8], ['basket_heap', 3.2, 0.8], ['tool_rack', -3.4, 1.2, 1.4]], hands: [['dig', -1.8, 0.2, -2.4, -1.6], ['dig', 1.2, 0, 1, -1.8]] },
    { r: 5, pieces: [['resin_still', 0, -2], ['barrels', 3.4, 0], ['sack_heap', -3.2, 0.4]], hands: [['talk', 0.6, 0.6, 0, -2]] },
  ],
  grain: [
    { r: 5, pieces: [['haystack', -2.6, -1.8], ['haystack', 0.8, -2.4, 1], ['sack_heap', 3, 0], ['hand_cart', -2.6, 1.6, 0.8]], hands: [['sweep', 0, 0.4, 0.8, -2], ['dig', 1.8, 1.4, 3, 0]] },
  ],
  salt: [
    { r: 5, pieces: [['sack_heap', -2.2, -1.6], ['sack_heap', 0.4, -2.2, 1], ['barrels', 2.8, -0.6], ['hand_cart', -2.6, 1.4, 0.4]], hands: [['sweep', 0.4, 0.4, 0, -2], ['talk', 1.8, 1.4, 0, 0]] },
  ],
  horn: [
    { r: 5, pieces: [['bone_pile', -2.2, -1.6], ['pelt_rack', 1.4, -2.2], ['barrels', 3.2, 0.6], ['bone_pile', 2.4, 1.8, 1]], hands: [['hammer', -0.8, -0.2, -2.2, -1.6], ['sit', 1, 1, 0, 0]] },
  ],
};
/** What lies and stands beside a house. */
export const ODDS = ['haystack', 'chop_block', 'vhar_hide', 'dung_heap', 'sack_heap', 'hand_cart', 'log_pile', 'pelt_rack', 'bone_pile'] as const;
