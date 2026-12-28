import { PEOPLE, PLACES, planOf, type PersonId, type PlaceId } from '@frontier/shared';
import { DROVE } from './drove.ts';
import { FOURTH } from './fourth.ts';
import { GOOSE } from './goose.ts';
import { HUE } from './hue.ts';
import { lay, type Wish } from './lay.ts';
import { roadFrom, squareOf, type P } from './road.ts';
import { TUESDAY } from './tuesday.ts';

/** On which way of Hollowdown whom one meets, in the order in which one goes through it. The five of the coach road have their own spots, and two of roadside.ts want the road itself. */
const place = (id: string) => (): P => { const { x, z } = PLACES[`hollowdown:${id}` as PlaceId]; return { x, z }; };
const person = (id: string) => (): P => planOf('hollowdown')!.people.get(`hollowdown:${id}` as PersonId) ?? PEOPLE[`hollowdown:${id}` as PersonId];
const town = (id: string) => (): P => squareOf('hollowdown', id);
const way = (id: string, from: () => P, to: () => P, k: number, r = 70): Wish => ({ id, from, to, k, r });

/** She follows him along the road, and the men come by the cart track. */
export const EWE_AT = (): P => roadFrom('wethercross', 'milestone', 390), MEN_AT = (): P => roadFrom('wethercross', 'staithe', 300);

export const spotOf = lay('hollowdown', [
  way('tape', person('frye'), town('high_fold'), 0.24),
  way('shift', person('frye'), place('white_ewe'), 0.42),
  way('seven', person('frye'), town('high_fold'), 0.45),
  way('knock', person('perkin'), town('wethercross'), 0.55),
  way('twenty', person('tully'), place('gallows_rise'), 0.8),
  way('hedge', person('tully'), place('nine_aunts'), 0.5),
  way('flour', place('millrace'), town('staithe'), 0.55),
  way('pew', town('staithe'), person('wilmot'), 0.4),
  way('pairs', town('staithe'), place('osiers'), 0.95),
  way('third', person('wilmot'), place('barge_graves'), 0.6),
  way('tenor', town('staithe'), person('withy'), 0.62, 40),
  way('ticket', person('withy'), place('old_bed'), 0.6),
  way('verse', person('martin'), place('abbey_water'), 0.5),
  way('dog', town('wethercross'), place('home_farms'), 0.5),
  way('parish', place('home_farms'), town('oxcombe'), 0.45, 56),
  way('husband', town('oxcombe'), place('old_bed'), 0.4),
  way('purple', place('wether_tor'), person('frye'), 0.35),
  way('twopence', person('wilmot'), town('high_fold'), 0.4),
  way('wether', place('nine_aunts'), person('perkin'), 0.4),
], () => [FOURTH, GOOSE, HUE, DROVE, TUESDAY, { at: EWE_AT(), r: 70 }, { at: MEN_AT(), r: 70 }]);
