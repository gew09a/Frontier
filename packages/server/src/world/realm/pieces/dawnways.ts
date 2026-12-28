import { PLACES, type PlaceId } from '@frontier/shared';
import { DAWNPLAY } from './dawnplay.ts';
import { lay, type Wish } from './lay.ts';
import { squareOf, type P } from './road.ts';

/** On which way of Dawnreach whom one meets. The ground itself is found by lay.ts, clear of the five that one lends a hand with, also when the land has moved. */
const place = (id: string) => (): P => { const { x, z } = PLACES[`dawnreach:${id}` as PlaceId]; return { x, z }; };
const town = (id: string) => (): P => squareOf('dawnreach', id);
const way = (id: string, from: () => P, to: () => P, k: number): Wish => ({ id, from, to, k, r: 70 });

export const dawnSpot = lay('dawnreach', [
  way('aloud', town('fairlode'), place('letter_elm'), 0.37),
  way('noon', town('fairlode'), place('burnt_farms'), 0.43),
  way('onion', town('long_quern'), place('hop_gardens'), 0.46),
  way('left', place('muster_fields'), place('hop_gardens'), 0.39),
  way('nine', place('customs_house'), place('letter_elm'), 0.35),
  way('clara', place('cloister'), place('lampwater'), 0.4),
  way('trace', place('hop_gardens'), place('long_leave'), 0.63),
  way('laughs', town('aldercote'), place('lampwater'), 0.57),
  way('poplars', town('dawnhold'), place('beacon'), 0.37),
  way('heel', place('bleachfields'), place('landings'), 0.48),
  way('chin', place('terraces'), place('slow_meadows'), 0.12),
  way('queue', place('slow_meadows'), town('dawnhold'), 0.41),
  way('skin', place('burnt_farms'), place('long_leave'), 0.23),
  way('medal', town('aldercote'), place('beacon'), 0.51),
  way('spade', place('crown_hill'), place('the_chase'), 0.5),
  way('sweeps', town('dawnhold'), place('hop_gardens'), 0.48),
  way('excellent', town('long_quern'), place('letter_elm'), 0.33),
  way('coat', town('aldercote'), town('dawnhold'), 0.13),
  way('gazette', town('dawnhold'), town('fairlode'), 0.11),
  way('sizes', town('dawnhold'), place('muster_fields'), 0.52),
  way('kettle', town('fairlode'), town('dawnhold'), 0.26),
  way('twice', town('dawnhold'), place('bleachfields'), 0.29),
], () => DAWNPLAY, true);
