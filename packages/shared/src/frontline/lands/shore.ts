import { LAID, LAID_SPOTS, LAID_WAYS } from '../laid.ts';
import type { LandDef } from '../types.ts';
import { laying } from './laying.ts';

/** The Far Shore: where the portal stands. Nine nodes, and for each what it is called, what it gives and what one knows it by. */
const { node, ways, wild, wayside } = laying('shore', LAID, (n) => `n${n}`);
export const SHORE: LandDef = {
  id: 'shore', name: 'The Far Shore', blurb: 'Somebody else\'s country, and we came through the wall of it.', people: 'the Vhar',
  nodes: [
    node(0, 'threshold', { name: 'Threshold', blurb: 'There is a hole in the air here, and our whole world is on the wrong side of it.', ring: 0, good: 'salt', mark: 'portal' }),
    node(1, 'gullstair', { name: 'Gull Stair', blurb: 'They watch the sea from up here. They were looking the wrong way.', ring: 1, good: 'stone', mark: 'great_horns', place: 'post', lord: 'orsk' }),
    node(2, 'redmeadow', { name: 'Red Meadow', blurb: 'It was red before we came. Nobody is going to believe that.', ring: 1, good: 'hides', mark: 'rib_pair', place: 'village', lord: 'hekka' }),
    node(3, 'bellows', { name: 'The Bellows', blurb: 'Fire comes out of the ground by itself, so they never had to learn to be careful with it.', ring: 2, good: 'iron', mark: 'stacked_hearths', place: 'works', lord: 'varruk' }),
    node(4, 'underbough', { name: 'Underbough', blurb: 'Six men went round one of the trees to see how thick it is. They were back for supper.', ring: 2, good: 'timber', mark: 'giant', place: 'works', lord: 'sedge' }),
    node(5, 'longbridge', { name: 'Longbridge', blurb: 'One bridge, and it is theirs. Whoever has it eats.', ring: 2, good: 'grain', mark: 'barge_scale', place: 'village', lord: 'ghent' }),
    node(6, 'windgate', { name: 'Windgate', blurb: 'The upper gate. The wind has been trying to get through it for longer than we have.', ring: 3, good: 'horn', mark: 'north_stones', place: 'post', lord: 'urda' }),
    node(7, 'coldlantern', { name: 'Cold Lantern', blurb: 'There is a light in it at night. Nobody has ever seen one of them light it.', ring: 3, good: 'herbs', mark: 'cape_light', place: 'village', lord: 'lampwright' }),
    node(8, 'highseat', { name: 'The High Seat', blurb: 'Eight warlords and one chair. That is how we knew they could be beaten.', ring: 4, good: 'iron', mark: 'stone_chair', place: 'town', lord: 'maugrim' }),
  ],
  // In the order of their numbers.
  ways: ways(['threshold', 'gullstair', 'redmeadow', 'bellows', 'underbough', 'longbridge', 'windgate', 'coldlantern', 'highseat'], LAID_WAYS),
  wilds: [
    wild('w_grass_den', 'den', 5, LAID_SPOTS.den_grass, 2.4), wild('w_shoulder_den', 'den', 7, LAID_SPOTS.den_shoulder, -1.2), wild('w_cache', 'cache', 3, LAID_SPOTS.cache, 0), wild('w_ruin', 'ruin', 4, LAID_SPOTS.ruin, 0.6),
    wild('w_rift_strand', 'rift', 0, LAID_SPOTS.rift_strand, 0), wild('w_rift_grass', 'rift', 2, LAID_SPOTS.rift_grass, 0), wild('w_rift_bough', 'rift', 4, LAID_SPOTS.rift_bough, 0),
  ],
  // Halfway along every road stands one thing from before the war that one remembers the road by.
  wayside: wayside([
    [0, 1, 'wreck_prow', 1.5], [0, 2, 'tusk_pair'], [1, 2, 'colossus_feet'], [1, 3, 'obelisk', 1.2], [2, 4, 'threaded_rock'], [2, 5, 'antler_seat'], [3, 5, 'horn_arch'],
    [3, 6, 'hammer_rock'], [4, 5, 'seated_giant'], [4, 7, 'moss_chair'], [5, 7, 'verse_cairn'], [6, 7, 'helmet_nest'], [6, 8, 'hung_stones'], [7, 8, 'wall_throne'],
  ]),
  gates: [],
};
