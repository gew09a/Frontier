import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { APES } from './tales/apes.ts';
import { COMPANY } from './tales/company.ts';
import { COURTS } from './tales/courts.ts';
import { CUSTODY } from './tales/custody.ts';
import { FEVER } from './tales/fever.ts';
import { HATBOX } from './tales/hatbox.ts';
import { LANTERNS } from './tales/lanterns.ts';
import { MINDING } from './tales/minding.ts';
import { ONWARD } from './tales/onward.ts';
import { PALMS } from './tales/palms.ts';
import { TEMPLE } from './tales/temple.ts';
import { VERDANCE } from './tales/verdance.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * Jadewater, levels 26 to 32: jungle on the south coast, where it has not stopped raining for two hundred years.
 * When does a thing one is minding become one's own? A shop, a company, a serpent's supper, and the rain, which
 * a neighbour left here for one season. NOTES.md has the whole of it. It ends in the Temple of Rain.
 */
export const JADEWATER = region({
  id: 'jadewater', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...VERDANCE, ...PALMS, ...COURTS, ...APES, ...FEVER, ...COMPANY, ...LANTERNS, ...TEMPLE, ...CUSTODY, ...MINDING, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
