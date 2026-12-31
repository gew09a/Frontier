import type { LandDef } from '../types.ts';
import { land } from './laying.ts';

/** The Saltmouth Coast: where the portal stands. Five by six kilometres between the sea in the west and mountains on every other side. */
export const SHORE: LandDef = land({
  id: 'shore', name: 'The Saltmouth Coast', blurb: 'A green coast between the sea and the mountains, held by the Vhar.', people: 'the Vhar',
  // One country in five kinds of ground. Those that were here before (fire, dry hills, ...) are not on this map: whatever belonged to them lies in gear/goods/index.ts, `STANDS_IN`, or rests.
  countries: [
    { id: 'f_strand', name: 'The Shore', power: [85, 120], blurb: 'Beaches, dunes and low cliffs along the western sea.' },
    { id: 'f_longgrass', name: 'The Farmland', power: [88, 155], blurb: 'Fields and pastures between the villages.' },
    { id: 'f_underbough', name: 'The Greenwood', power: [95, 150], blurb: 'Broadleaf forest on the hills of the coast.' },
    { id: 'f_fen', name: 'The River Marsh', power: [88, 155], blurb: 'Wet ground along the river.' },
    { id: 'f_shoulder', name: 'The Foothills', power: [115, 165], blurb: 'Fir forest and heath below the mountains.' },
  ],
  nodes: [
    { name: 'Portal Camp', blurb: 'Our camp around the portal.', ring: 0, good: 'salt', mark: 'portal', moved: { yard: [-153.3, -848.3, 2.32], workshop: [-142.3, -830.3, -1.77], board: [-150.3, -863.3, 0.3] } },
    { name: 'Northwatch', blurb: 'A Vhar watch post in the hills above the coast.', ring: 1, good: 'stone', mark: 'poplar_beacon', place: 'post', lord: 'orsk' },
    { name: 'Greenfield', blurb: 'A farming village held by the Vhar.', ring: 1, good: 'grain', mark: 'windmill', place: 'village', lord: 'hekka' },
    { name: 'Northwood Mill', blurb: 'A sawmill at the edge of the northern woods.', ring: 2, good: 'timber', mark: 'oak_tower', place: 'works', lord: 'varruk' },
    { name: 'Stonehill Quarry', blurb: 'A stone quarry in the hills.', ring: 2, good: 'stone', mark: 'tread_crane', place: 'works', lord: 'sedge' },
    { name: 'Longbridge', blurb: 'A village at the crossroads in the middle of the coast.', ring: 2, good: 'grain', mark: 'chapel', place: 'village', lord: 'ghent' },
    { name: 'Highridge Mine', blurb: 'An iron mine below the eastern mountains.', ring: 3, good: 'iron', mark: 'north_stones', place: 'post', lord: 'urda' },
    { name: 'Eastbrook', blurb: 'A village by the river.', ring: 3, good: 'herbs', mark: 'salt_chapel', place: 'village', lord: 'lampwright' },
    { name: 'Eastgate', blurb: 'The fortress that guards the road east.', ring: 4, good: 'iron', mark: 'castle_tower', place: 'town', lord: 'maugrim' },
    { name: 'Saltmouth', blurb: 'A port town at the mouth of the river.', ring: 1, good: 'salt', mark: 'cape_light', place: 'village', lord: 'yrsa' },
    { name: 'Southwood Camp', blurb: 'A Vhar logging camp in the southern woods.', ring: 2, good: 'hides', mark: 'heart_oak', place: 'works', lord: 'murk' },
    { name: 'Vhar War Camp', blurb: 'The main camp of the Vhar army on the coast.', ring: 3, good: 'horn', mark: 'unfinished_broch', place: 'warcamp', lord: 'harrak' },
    { name: 'Southford', blurb: 'A village in the southern valley.', ring: 3, good: 'grain', mark: 'letter_elm', place: 'village', lord: 'ilsk' },
    { name: 'Riverwatch', blurb: 'A Vhar watch post above the river.', ring: 2, good: 'stone', mark: 'broken_tower', place: 'post', lord: 'hush' },
  ],
  // Each near the place it belongs to, off the roads and off the lines, spread over the whole coast (server/test/frontSpots.test.ts looks). Two caves lie where the map has made room for them. Last: what sort of cave it is, or the hills would have six old mines.
  wilds: [
    ['den_cliff', 'den', 1, 1.57, [-1285, -1020, 20]], ['den_slag', 'den', 3, -1.57, [1740, -2820, 20]], ['den_bough', 'den', 4, 1.96, [1235, 580, 20]], ['den_hollow', 'den', 4, -0.39, [1225, 230, 20]],
    ['den_grass', 'den', 5, -0.79, [1765, -780, 20]], ['den_shoulder', 'den', 7, -0.79, [2080, -465, 20]], ['den_seat', 'den', 8, -2.36, [2605, 635, 20]], ['den_salt', 'den', 9, 2.75, [380, 1345, 20]],
    ['den_fen', 'den', 10, 3.14, [1340, 1920, 20]], ['den_drums', 'den', 11, 0.39, [2250, 2445, 20]], ['den_steps', 'den', 12, -2.41, [1700, 3220, 20]], ['den_falls', 'den', 13, 0.39, [2935, -1665, 20]],
    ['cave_sea', 'cave', 0, -0.79, [-123, -1182, 12]], ['cave_anvil', 'cave', 0, -0.39, [530, -221, 12]], ['cave_roots', 'cave', 1, 0.79, [-1084, -1694, 12], 'grass'], ['cave_falls', 'cave', 13, -1.56, [2425, -1380, 12]],
    ['cave_north', 'cave', 3, 1.57, [711, -2632, 12], 'drums'], ['cave_drums', 'cave', 11, 1.57, [1913, 1300, 12], 'drums'], ['cave_steps', 'cave', 12, 0, [338, 3025, 12]], ['cave_east', 'cave', 6, -1.18, [3277, -436, 12]],
    ['cave_slag', 'cave', 3, -1.18, [1471, -3200, 12]], ['cave_gorge', 'cave', 2, undefined, undefined, 'salt'],
    ['ruin_strand', 'ruin', 1, -0.45, [-605, -2285, 22]], ['ruin_grass', 'ruin', 2, 0.39, [195, -2220, 22]], ['ruin', 'ruin', 4, 0.43, [1580, 625, 22]], ['ruin_shoulder', 'ruin', 6, -3.03, [2810, -120, 22]],
    ['ruin_fen', 'ruin', 10, 2.22, [500, 1840, 22]], ['ruin_drums', 'ruin', 11, -2.43, [2390, 2230, 22]],
    ['rift_strand', 'rift', 0, -1.18, [295, -1035, 15]], ['rift_grass', 'rift', 2, -1.59, [920, -1690, 15]], ['rift_slag', 'rift', 3, -2.07, [1790, -1995, 15]], ['rift_bough', 'rift', 4, 3.14, [1650, 1265, 15]],
    ['rift_shoulder', 'rift', 7, 1.35, [1655, 55, 15]], ['rift_salt', 'rift', 9, 0.25, [110, 210, 15]], ['rift_fen', 'rift', 10, 2.79, [820, 2020, 15]], ['rift_steps', 'rift', 12, 2.75, [275, 2580, 15]],
    ['cache_teeth', 'cache', 0, -2.43, [325, -405, 20]], ['cache_anvil', 'cache', 2, 0.94, [-40, -2195, 20]], ['cache', 'cache', 3, -1.33, [1955, -2475, 20]], ['cache_falls', 'cache', 13, -0.74, [2765, -2065, 20]],
    ['cache_west', 'cache', 1, 1.07, [-2490, -2230, 20]],
  ],
  wayside: [
    [0, 1, 'old_stone', 2.2], [0, 2, 'ruin_house', 1.2], [0, 9, 'wreck_prow'], [1, 2, 'burnt_frame'], [2, 3, 'market_cross', 1.6], [2, 5, 'dovecote', 1.6], [3, 13, 'tor_stack'], [3, 5, 'chimney_stack', 1.3], [5, 13, 'broken_tower'], [13, 6, 'old_stone', 2.6], [5, 7, 'great_bell'], [5, 9, 'tithe_barn'], [5, 4, 'crypt'], [9, 10, 'market_cross', 1.6], [10, 4, 'tor_stack'], [4, 7, 'stave_church'], [10, 12, 'dovecote', 1.6], [4, 11, 'gibbet', 1.3], [6, 7, 'ruin_house', 1.2], [6, 8, 'watch_beacon'], [7, 8, 'round_tower'], [12, 11, 'burnt_frame'], [11, 8, 'gibbet', 1.3],
  ],
}, (n) => `n${n}`);
