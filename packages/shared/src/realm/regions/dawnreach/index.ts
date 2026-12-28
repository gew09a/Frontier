import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { HATBOX } from './tales/hatbox.ts';
import { HOUSESTYLE } from './tales/housestyle.ts';
import { BOOTS } from './tales/boots.ts';
import { COUNTRY } from './tales/country.ts';
import { EVENING } from './tales/evening.ts';
import { LEAVE } from './tales/leave.ts';
import { LETTERS } from './tales/letters.ts';
import { ONWARD } from './tales/onward.ts';
import { PROMISES } from './tales/promises.ts';
import { ROLL } from './tales/roll.ts';
import { STRAW } from './tales/straw.ts';
import { OUT } from './tales/out.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * Dawnreach, levels 18 to 24: corn, three rivers, and the capital. Who writes the soldiers' letters, and who would
 * rather not know. It begins and ends on a drum in the Muster Fields. NOTES.md has the plan, and the two dungeons.
 */
export const DAWNREACH = region({
  id: 'dawnreach', thread: 'A letter for Tom Pole, address {n} of {of}', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...STRAW, ...LETTERS, ...LEAVE, ...PROMISES, ...BOOTS, ...EVENING, ...ROLL, ...COUNTRY, ...HOUSESTYLE, ...OUT, ...HATBOX, ...ONWARD }, tasks: TASKS,
});
