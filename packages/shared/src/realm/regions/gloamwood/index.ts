import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { CURTAINS } from './tales/curtains.ts';
import { HATBOX } from './tales/hatbox.ts';
import { LENT } from './tales/lent.ts';
import { LESSONS } from './tales/lessons.ts';
import { ONWARD } from './tales/onward.ts';
import { ROLL } from './tales/roll.ts';
import { ROPES } from './tales/ropes.ts';
import { ROW } from './tales/row.ts';
import { SHUTTERS } from './tales/shutters.ts';
import { UNLIT } from './tales/unlit.ts';
import { WAKE } from './tales/wake.ts';
import { WINDOWS } from './tales/windows.ts';
import { OUT } from './tales/out.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Gloam, levels 35 to 41: what the Elderwood would have become. Who put out the light, and where did they lay
 * it? NOTES.md has the whole of it, and what the Wake House and the Unlit Abbey are.
 */
export const GLOAMWOOD = region({
  id: 'gloamwood', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...LENT, ...SHUTTERS, ...ROW, ...WAKE, ...ROPES, ...UNLIT, ...CURTAINS, ...WINDOWS, ...LESSONS, ...ROLL, ...OUT, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
