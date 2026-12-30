import type { LandDef } from '../types.ts';
import { land } from './laying.ts';

/** The Far Shore: where the portal stands. Five kilometres of it, from the black strand to the cliffs behind the High Seat. */
export const SHORE: LandDef = land({
  id: 'shore', name: 'The Saltmouth Coast', blurb: 'A green coast between the sea and the mountains, held by the Vhar.', people: 'the Vhar',
  // One country in five kinds of ground. The others are not on this map; they wait for zones of their own.
  countries: [
    { id: 'f_strand', name: 'The Shore', power: [85, 110], blurb: 'Beaches, dunes and low cliffs along the western sea.' },
    { id: 'f_longgrass', name: 'The Farmland', power: [95, 130], blurb: 'Fields and pastures between the villages.' },
    { id: 'f_underbough', name: 'The Greenwood', power: [100, 140], blurb: 'Broadleaf forest on the hills of the coast.' },
    { id: 'f_fen', name: 'The River Marsh', power: [105, 145], blurb: 'Wet ground along the river.' },
    { id: 'f_shoulder', name: 'The Foothills', power: [115, 160], blurb: 'Fir forest and heath below the mountains.' },
    { id: 'f_bellows', name: 'The Fire Lands', power: [115, 135], blurb: 'Not part of this zone.' },
    { id: 'f_seat', name: 'The Eastern Heights', power: [155, 170], blurb: 'Not part of this zone.' },
    { id: 'f_teeth', name: 'The Rocky Shore', power: [95, 115], blurb: 'Not part of this zone.' },
    { id: 'f_falls', name: 'The Upper Valley', power: [120, 140], blurb: 'Not part of this zone.' },
    { id: 'f_drums', name: 'The Dry Hills', power: [145, 165], blurb: 'Not part of this zone.' },
    { id: 'f_steps', name: 'The Southern Valley', power: [130, 150], blurb: 'Not part of this zone.' },
  ],
  nodes: [
    { name: 'Portal Camp', blurb: 'Our camp around the portal.', ring: 0, good: 'salt', mark: 'portal' },
    { name: 'Northwatch', blurb: 'A Vhar watch post in the hills above the coast.', ring: 1, good: 'stone', mark: 'great_horns', place: 'post', lord: 'orsk' },
    { name: 'Greenfield', blurb: 'A farming village held by the Vhar.', ring: 1, good: 'grain', mark: 'rib_pair', place: 'village', lord: 'hekka' },
    { name: 'Northwood Mill', blurb: 'A sawmill at the edge of the northern woods.', ring: 2, good: 'timber', mark: 'stacked_hearths', place: 'works', lord: 'varruk' },
    { name: 'Stonehill Quarry', blurb: 'A stone quarry in the hills.', ring: 2, good: 'stone', mark: 'threaded_rock', place: 'works', lord: 'sedge' },
    { name: 'Longbridge', blurb: 'A village at the crossroads in the middle of the coast.', ring: 2, good: 'grain', mark: 'barge_scale', place: 'village', lord: 'ghent' },
    { name: 'Highridge Mine', blurb: 'An iron mine below the eastern mountains.', ring: 3, good: 'iron', mark: 'north_stones', place: 'post', lord: 'urda' },
    { name: 'Eastbrook', blurb: 'A village by the river.', ring: 3, good: 'herbs', mark: 'cape_light', place: 'village', lord: 'lampwright' },
    { name: 'Eastgate', blurb: 'The fortress that guards the road east.', ring: 4, good: 'iron', mark: 'stone_chair', place: 'town', lord: 'maugrim' },
    { name: 'Saltmouth', blurb: 'A port town at the mouth of the river.', ring: 1, good: 'salt', mark: 'needle_stack', place: 'village', lord: 'yrsa' },
    { name: 'Southwood Camp', blurb: 'A Vhar logging camp in the southern woods.', ring: 2, good: 'hides', mark: 'tipped_vat', place: 'works', lord: 'murk' },
    { name: 'Vhar War Camp', blurb: 'The main camp of the Vhar army on the coast.', ring: 3, good: 'horn', mark: 'colossus_feet', place: 'warcamp', lord: 'harrak' },
    { name: 'Southford', blurb: 'A village in the southern valley.', ring: 3, good: 'grain', mark: 'letter_elm', place: 'village', lord: 'ilsk' },
    { name: 'Riverwatch', blurb: 'A Vhar watch post above the river.', ring: 2, good: 'stone', mark: 'listening_horn', place: 'post', lord: 'hush' },
  ],
  wilds: [
    ['den_grass', 'den', 5, 2.4], ['den_shoulder', 'den', 7, -1.2], ['cache', 'cache', 3], ['ruin', 'ruin', 4, 0.6], ['rift_strand', 'rift', 0], ['rift_grass', 'rift', 2], ['rift_bough', 'rift', 4],
    ['den_cliff', 'den', 1, 0.8], ['den_salt', 'den', 9, 1.9], ['den_slag', 'den', 3, 0.4], ['den_fen', 'den', 10, 2.7], ['den_bough', 'den', 4, 1.3], ['den_hollow', 'den', 4, -0.4], ['den_falls', 'den', 13, -1.6], ['den_drums', 'den', 11, -2.2], ['den_steps', 'den', 12, -1.4], ['den_seat', 'den', 8, -1.9],
    ['cave_sea', 'cave', 0], ['cave_anvil', 'cave', 2], ['cave_slag', 'cave', 3], ['cave_falls', 'cave', 13], ['cave_roots', 'cave', 4], ['cave_gorge', 'cave', 5], ['cave_steps', 'cave', 12], ['cave_drums', 'cave', 11],
    ['ruin_strand', 'ruin', 1, 2.1], ['ruin_grass', 'ruin', 2, -0.7], ['ruin_fen', 'ruin', 10, 1.2], ['ruin_shoulder', 'ruin', 6, 2.6], ['ruin_drums', 'ruin', 11, -1.5],
    ['rift_salt', 'rift', 9], ['rift_fen', 'rift', 10], ['rift_slag', 'rift', 3], ['rift_shoulder', 'rift', 7], ['rift_steps', 'rift', 12],
    ['cache_teeth', 'cache', 0], ['cache_anvil', 'cache', 2], ['cache_falls', 'cache', 13],
  ],
  wayside: [
    [0, 1, 'wreck_prow'], [0, 2, 'tusk_pair'], [0, 9, 'crab_hull'], [1, 2, 'lying_lion'], [2, 3, 'obelisk'], [2, 5, 'antler_seat'], [3, 13, 'slag_sitter'], [3, 5, 'horn_arch'], [5, 13, 'listening_horn'], [13, 6, 'hammer_rock'], [5, 7, 'verse_cairn'], [5, 9, 'locked_well'], [5, 4, 'threaded_rock'], [9, 10, 'resting_lamps'], [10, 4, 'seated_giant'], [4, 7, 'moss_chair'], [10, 12, 'licked_salt'], [4, 11, 'swept_mouth'], [6, 7, 'helmet_nest'], [6, 8, 'hung_stones'], [7, 8, 'wall_throne'], [12, 11, 'carved_cliff'], [11, 8, 'jaw_row'],
  ],
}, (n) => `n${n}`);
