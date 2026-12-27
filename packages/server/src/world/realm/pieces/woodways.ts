import { PEOPLE, PLACES, planOf, type PersonId, type PlaceId } from '@frontier/shared';
import { lay, type Wish } from './lay.ts';
import { squareOf, type P } from './road.ts';
import { WOODWORK } from './woodwork.ts';

/** On which way of the Elderwood whom one meets, in the order of the eleven doors (tales/twig.ts). The ground itself is found by lay.ts, also when the land has moved. */
const place = (id: string) => (): P => { const { x, z } = PLACES[`elderwood:${id}` as PlaceId]; return { x, z }; };
const person = (id: string) => (): P => planOf('elderwood')!.people.get(`elderwood:${id}` as PersonId) ?? PEOPLE[`elderwood:${id}` as PersonId];
const hub = (id: string) => (): P => squareOf('elderwood', id);
const way = (id: string, from: () => P, to: () => P, k: number): Wish => ({ id, from, to, k, r: 70 });

export const spotOf = lay('elderwood', [
  way('tick', hub('thornglade'), place('windfalls'), 0.55),
  way('arrears', hub('thornglade'), hub('five_nights'), 0.45),
  way('letter', hub('five_nights'), place('burning_ground'), 0.45),
  way('linen', hub('thornglade'), place('ringed_acre'), 0.5),
  way('axe', place('ringed_acre'), hub('rootholm'), 0.4),
  way('hide', hub('thornglade'), hub('five_nights'), 0.82),
  way('door', hub('five_nights'), hub('rootholm'), 0.4),
  way('beech', hub('rootholm'), place('greenfall'), 0.45),
  way('blink', place('ringed_acre'), hub('rootholm'), 0.75),
  way('spoon', place('rent_table'), hub('rootholm'), 0.1),
  way('hammer', place('rent_table'), place('moss_gate'), 0.6),
  way('barrel', hub('mossmouth'), place('spill'), 0.6),
  way('it_hums', hub('mossmouth'), place('weeping_rows'), 0.5),
  way('cough', person('wenna'), hub('rootholm'), 0.55),
  way('please', hub('rootholm'), place('ivy_court'), 0.35),
  way('jar', hub('rootholm'), place('ivy_court'), 0.7),
  way('echo', place('ivy_court'), place('speaking_stones'), 0.4),
  way('jury', place('ivy_court'), place('silk_water'), 0.45),
  way('rope', hub('last_sill'), place('dim_edge'), 0.55),
  way('name_sewn_in', place('silk_water'), hub('last_sill'), 0.5),
  way('beetroot', place('silk_water'), hub('rootholm'), 0.3),
  way('dull', place('silk_water'), hub('rootholm'), 0.7),
  way('sorry', place('heart_ground'), place('stumps'), 0.6),
], () => WOODWORK, true);
