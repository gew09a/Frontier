import type { LandDef } from '../types.ts';
import { land } from './laying.ts';

/** The Far Shore: where the portal stands. */
export const SHORE: LandDef = land({
  id: 'shore', name: 'The Far Shore', blurb: 'Somebody else\'s country, and we came through the wall of it.', people: 'the Vhar',
  // Six countries on one piece of land, each with a light, a ground and growth of its own.
  countries: [
    { id: 'f_strand', name: 'The Black Strand', power: [85, 105], blurb: 'Where we came ashore, if one can call a hole in the air a shore.' },
    { id: 'f_longgrass', name: 'The Long Grass', power: [100, 120], blurb: 'Grass to the shoulder, red in the evening. Something walks in it that is not the wind.' },
    { id: 'f_bellows', name: 'The Bellows', power: [115, 135], blurb: 'The ground breathes here, and they have built their forges on its breath.' },
    { id: 'f_underbough', name: 'Underbough', power: [115, 135], blurb: 'Trees one would have to walk around, if there were time to walk around them.' },
    { id: 'f_shoulder', name: 'The Shoulder', power: [135, 155], blurb: 'Two gates in one mountain. They hold both.' },
    { id: 'f_seat', name: 'The High Seat', power: [155, 170], blurb: 'Their warlords sit here, under a mountain that has forgotten how to fall.' },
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
  ],
  wilds: [['den_grass', 'den', 5, 2.4], ['den_shoulder', 'den', 7, -1.2], ['cache', 'cache', 3], ['ruin', 'ruin', 4, 0.6], ['rift_strand', 'rift', 0], ['rift_grass', 'rift', 2], ['rift_bough', 'rift', 4]],
  wayside: [
    [0, 1, 'wreck_prow', 1.5], [0, 2, 'tusk_pair'], [1, 2, 'colossus_feet'], [1, 3, 'obelisk', 1.2], [2, 4, 'threaded_rock'], [2, 5, 'antler_seat'], [3, 5, 'horn_arch'],
    [3, 6, 'hammer_rock'], [4, 5, 'seated_giant'], [4, 7, 'moss_chair'], [5, 7, 'verse_cairn'], [6, 7, 'helmet_nest'], [6, 8, 'hung_stones'], [7, 8, 'wall_throne'],
    [8, 'larder.0', 'broken_tower'],
  ],
}, (n) => `n${n}`);
