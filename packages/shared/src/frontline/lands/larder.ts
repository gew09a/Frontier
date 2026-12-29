import type { LandDef } from '../types.ts';
import { land } from './laying.ts';

/** The Larder: behind the High Seat, through a pass and down to an eastern sea. Green, fat, and all of it under the plough. */
export const LARDER: LandDef = land({
  id: 'larder', name: 'The Larder', blurb: 'So this is what the High Seat was sitting in front of. They have butter.', people: 'the Vhar', power: { picket: [135, 145], post: [145, 150], works: [150, 160], village: [150, 160], warcamp: [160, 165], town: [165, 170] }, least: 1,
  countries: [{ id: 'f_larder', name: 'The Larder', power: [140, 170], blurb: 'Green down to the water, and somebody has mown it. One had almost forgotten that people do that.' }],
  nodes: [
    { name: 'The Cutting', blurb: 'They cut a road through a mountain to get their cheese up. Think about that before you call them savages.', ring: 1, good: 'stone', mark: 'north_stones', place: 'post', lord: 'brannoch' },
    { name: 'Sour Mill', blurb: 'It grinds day and night. The miller has not noticed the war yet, or he has, and it is good for business.', ring: 2, good: 'grain', mark: 'stacked_hearths', place: 'works', lord: 'miller' },
    { name: 'Tallow Green', blurb: 'Every candle in their country comes from here. One smells it before one sees it.', ring: 2, good: 'hides', mark: 'rib_pair', place: 'village', lord: 'tallow' },
    { name: 'Eel Weir', blurb: 'They stand in the water up to the chest and wait. That is the whole trick, with eels and with us.', ring: 3, good: 'salt', mark: 'cape_light', place: 'village', lord: 'skell' },
    { name: 'The Long Table', blurb: 'Two hundred paces of oak, and everybody they have ever beaten carved underneath. There is room.', ring: 4, good: 'timber', mark: 'great_horns', place: 'town', lord: 'brede' },
  ],
  wilds: [['den_reeds', 'den', 3, 1.1], ['barrow', 'ruin', 4, 0.4], ['loft', 'cache', 1], ['rift_fields', 'rift', 2]],
  wayside: [[0, 1, 'horn_arch'], [0, 2, 'antler_seat'], [1, 2, 'moss_chair'], [1, 4, 'seated_giant'], [2, 3, 'wreck_prow', 1.4], [3, 4, 'verse_cairn']],
});
