import { PLACES, type PlaceId } from '@frontier/shared';
import { lay, type Wish } from './lay.ts';
import { squareOf, type P } from './road.ts';

/** On which way of Jadewater whom one meets, in the order in which one goes through it: from the harbour to the palms, to the divers, the apes, the fever house and up to the lamps. */
const place = (id: string) => (): P => { const { x, z } = PLACES[`jadewater:${id}` as PlaceId]; return { x, z }; };
const town = (id: string) => (): P => squareOf('jadewater', id);
const way = (id: string, from: () => P, to: () => P, k: number, r = 70): Wish => ({ id, from, to, k, r });

export const jadeSpot = lay('jadewater', [
  way('front', town('verdance'), place('landing'), 0.7),
  way('aminute', town('verdance'), town('palms'), 0.45),
  way('halcyon', town('palms'), place('punctual_shore'), 0.55),
  way('aseason', place('gardens'), town('verdance'), 0.4),
  way('air', town('breath'), place('courts'), 0.45),
  // Between Verdance and the Courts everybody comes by here, and for a minute there is nobody else.
  way('sweeps', place('courts'), town('verdance'), 0.25, 44),
  way('cheese', place('leaning_house'), town('verdance'), 0.5),
  way('spear', town('breath'), place('knuckles'), 0.5),
  way('halfway', town('fever'), place('last_wet_stone'), 0.5),
  way('soupagain', place('terraces'), town('steps'), 0.5),
  way('drysince', town('verdance'), town('fever'), 0.55),
  way('siege', town('fever'), place('gutters'), 0.45),
  way('whichseason', town('fever'), place('sluices'), 0.55),
  way('freshrain', town('steps'), place('loud_house'), 0.5),
  way('thinsoup', town('steps'), place('stair_mouth'), 0.45),
  way('ninehundred', town('steps'), place('falls'), 0.28),
  way('parrot', town('verdance'), place('gutters'), 0.5),
  way('signpost', town('breath'), town('fever'), 0.5),
  way('callmejack', place('knuckles'), place('courts'), 0.5),
  way('thewax', place('loud_house'), place('temple_yard'), 0.4),
  way('onestep', town('steps'), place('terraces'), 0.6),
  way('ascent', town('steps'), place('temple_yard'), 0.5, 52),
], () => [], true);
