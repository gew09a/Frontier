import type { LandDef } from '../types.ts';
import { land } from './laying.ts';

/** The Far Shore: where the portal stands. Five kilometres of it, from the black strand to the cliffs behind the High Seat. */
export const SHORE: LandDef = land({
  id: 'shore', name: 'The Far Shore', blurb: 'Somebody else\'s country, and we came through the wall of it.', people: 'the Vhar',
  // Eleven countries on one piece of land, each with a light, a ground and growth of its own. What lives there grows with the way from the portal.
  countries: [
    { id: 'f_strand', name: 'The Black Strand', power: [85, 105], blurb: 'Where we came ashore, if one can call a hole in the air a shore.' },
    { id: 'f_longgrass', name: 'The Long Grass', power: [100, 120], blurb: 'Grass to the shoulder, red in the evening. Something walks in it that is not the wind.' },
    { id: 'f_bellows', name: 'The Bellows', power: [115, 135], blurb: 'The ground breathes here, and they have built their forges on its breath.' },
    { id: 'f_underbough', name: 'Underbough', power: [115, 135], blurb: 'Trees one would have to walk around, if there were time to walk around them.' },
    { id: 'f_shoulder', name: 'The Shoulder', power: [135, 155], blurb: 'Two gates in one mountain. They hold both.' },
    { id: 'f_seat', name: 'The High Seat', power: [155, 170], blurb: 'Their warlords sit here, under a mountain that has forgotten how to fall.' },
    { id: 'f_teeth', name: 'The Teeth', power: [95, 115], blurb: 'Black rock with the sea between it, and salt on everything. It has eaten larger boats than ours.' },
    { id: 'f_fen', name: 'The Low Water', power: [110, 130], blurb: 'Half of it is land and half of it is not, and in the morning it is the other half.' },
    { id: 'f_falls', name: 'The Deaf Valley', power: [120, 140], blurb: 'A river falls off a mountain at the top of it. One hears nothing else, and then one hears nothing.' },
    { id: 'f_drums', name: 'Drum Country', power: [145, 165], blurb: 'Red ground, flat and hollow. It carries every step one takes to somebody who is listening.' },
    { id: 'f_steps', name: 'The Baskets', power: [130, 150], blurb: 'A valley that cannot be seen from anywhere. They have carried it up here, soil and all, on their backs.' },
  ],
  nodes: [
    { name: 'Threshold', blurb: 'There is a hole in the air here, and our whole world is on the wrong side of it.', ring: 0, good: 'salt', mark: 'portal' },
    { name: 'Gull Stair', blurb: 'They watch the sea from up here. They were looking the wrong way.', ring: 1, good: 'stone', mark: 'great_horns', place: 'post', lord: 'orsk' },
    { name: 'Red Meadow', blurb: 'It was red before we came. Nobody is going to believe that.', ring: 1, good: 'hides', mark: 'rib_pair', place: 'village', lord: 'hekka' },
    { name: 'The Bellows', blurb: 'Fire comes out of the ground by itself, so they never had to learn to be careful with it.', ring: 2, good: 'iron', mark: 'stacked_hearths', place: 'works', lord: 'varruk' },
    { name: 'Underbough', blurb: 'Six men went round one of the trees to see how thick it is. They were back for supper.', ring: 2, good: 'timber', mark: 'giant', place: 'works', lord: 'sedge' },
    { name: 'Longbridge', blurb: 'One bridge, and it is theirs. Whoever has it eats.', ring: 2, good: 'grain', mark: 'barge_scale', place: 'village', lord: 'ghent' },
    { name: 'Windgate', blurb: 'The upper gate. The wind has been trying to get through it for longer than we have.', ring: 3, good: 'horn', mark: 'north_stones', place: 'post', lord: 'urda' },
    { name: 'Cold Lantern', blurb: 'There is a light in it at night. Nobody has ever seen one of them light it.', ring: 3, good: 'herbs', mark: 'cape_light', place: 'village', lord: 'lampwright' },
    { name: 'The High Seat', blurb: 'Eight warlords and one chair. That is how we knew they could be beaten.', ring: 4, good: 'iron', mark: 'stone_chair', place: 'town', lord: 'maugrim' },
    { name: 'Salt Teeth', blurb: 'They scrape it off the rocks at low water and run when it comes back. The slow ones are why it is white.', ring: 1, good: 'salt', mark: 'needle_stack', place: 'post', lord: 'yrsa' },
    { name: 'The Tan Pits', blurb: 'One smells it for an hour before one sees it. After a week there one could walk past their dogs.', ring: 2, good: 'hides', mark: 'tipped_vat', place: 'works', lord: 'murk' },
    { name: 'Drumfield', blurb: 'Everybody they have left sleeps here, and they sleep in turns.', ring: 3, good: 'horn', mark: 'colossus_feet', place: 'warcamp', lord: 'harrak' },
    { name: 'Stepfield', blurb: 'Forty fields, one above the other, and not one of them wider than a cart. I could cry.', ring: 3, good: 'grain', mark: 'letter_elm', place: 'village', lord: 'ilsk' },
    { name: 'Deafwater', blurb: 'They talk with their hands up here. We thought they were waving, the first time.', ring: 2, good: 'stone', mark: 'listening_horn', place: 'post', lord: 'hush' },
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
    [0, 1, 'wreck_prow', 1.5], [0, 2, 'tusk_pair'], [0, 9, 'crab_hull'], [1, 2, 'lying_lion'], [1, 3, 'obelisk', 1.2], [2, 9, 'licked_salt'], [2, 5, 'antler_seat'], [2, 10, 'locked_well'], [9, 10, 'resting_lamps'], [3, 13, 'slag_sitter'], [3, 5, 'horn_arch'],
    [13, 6, 'hammer_rock'], [5, 7, 'verse_cairn'], [5, 10, 'counting_cow'], [5, 4, 'threaded_rock'], [10, 4, 'seated_giant'], [4, 7, 'moss_chair'], [4, 12, 'swept_mouth'], [6, 7, 'helmet_nest'], [6, 8, 'hung_stones'], [7, 8, 'wall_throne'], [7, 11, 'open_hand'], [12, 11, 'carved_cliff'], [11, 8, 'jaw_row'],
    [8, 'larder.0', 'broken_tower'],
  ],
}, (n) => `n${n}`);
