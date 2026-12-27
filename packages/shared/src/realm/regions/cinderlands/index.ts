import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { BASTION } from './tales/bastion.ts';
import { CUSTOMER } from './tales/customer.ts';
import { DAY } from './tales/day.ts';
import { FIELDS } from './tales/fields.ts';
import { HATBOX } from './tales/hatbox.ts';
import { ONWARD } from './tales/onward.ts';
import { QUAY } from './tales/quay.ts';
import { SHIFT } from './tales/shift.ts';
import { STAIRS } from './tales/stairs.ts';
import { SWEEPS } from './tales/sweeps.ts';
import { OUT } from './tales/out.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Cinderlands, levels 40 to 46: a mountain that used to bury people and feed them, until somebody kind cut a
 * tap into her. Why would anybody want that back? Four hundred people who can only live where it is hot are the
 * reason not to, and what everybody over twenty knows about fresh ash is the answer. See NOTES.md.
 */
export const CINDERLANDS = region({
  id: 'cinderlands', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...FIELDS, ...BASTION, ...STAIRS, ...SHIFT, ...SWEEPS, ...QUAY, ...DAY, ...CUSTOMER, ...OUT, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
