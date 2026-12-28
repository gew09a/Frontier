import { PLACES, type PlaceId } from '@frontier/shared';
import { lay, type Wish } from './lay.ts';
import { squareOf, type P } from './road.ts';

/** On which way of the Amberveldt whom one meets, in the order in which one goes round it: Haysend, the old grass, Drywell, the wagon, the clay, Windrest, and back. */
const place = (id: string) => (): P => { const { x, z } = PLACES[`amberveldt:${id}` as PlaceId]; return { x, z }; };
const town = (id: string) => (): P => squareOf('amberveldt', id);
const way = (id: string, from: () => P, to: () => P, k: number, r = 70): Wish => ({ id, from, to, k, r });

export const amberSpot = lay('amberveldt', [
  way('stamp', town('haysend'), place('the_lie'), 0.6, 44),
  way('anythingwarm', town('haysend'), place('the_ricks'), 0.5),
  way('bythestone', town('haysend'), place('cold_forge'), 0.55),
  way('coldcandles', town('haysend'), town('ninth_wind'), 0.5),
  way('itsasleep', place('the_lie'), town('ninth_wind'), 0.5),
  way('youhadapie', place('the_lie'), town('haysend'), 0.35),
  way('whatfor', place('the_ricks'), place('long_wait'), 0.55, 40),
  way('afteryou', place('the_ricks'), town('drywell'), 0.6),
  way('fourtwelve', place('long_wait'), town('drywell'), 0.6),
  way('hersister', town('drywell'), place('salt_licks'), 0.5),
  way('heavypockets', place('long_wait'), place('salt_licks'), 0.5),
  way('aftergoat', town('drywell'), place('kettles'), 0.5),
  way('sincedrywell', town('drywell'), town('slow_camp'), 0.6),
  way('seenthelake', place('kettles'), town('slow_camp'), 0.5),
  way('ahatwentby', place('laughing_road'), place('clay_ground'), 0.5),
  way('hedoesntknow', place('kettles'), town('haysend'), 0.5),
  way('race', place('clay_ground'), place('the_straight'), 0.6, 46),
  way('gravy', place('the_straight'), town('windrest'), 0.5),
  way('lostaperson', town('windrest'), place('feather_steps'), 0.5),
  way('notanymore', place('the_straight'), place('whistling_field'), 0.5),
  way('understoodit', place('whistling_field'), town('ninth_wind'), 0.4),
  way('thelark', town('ninth_wind'), place('the_lie'), 0.6),
  way('somethinghot', town('haysend'), place('red_fence'), 0.27),
], () => [], true);
