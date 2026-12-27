import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { COUNT } from './tales/count.ts';
import { EGGS } from './tales/eggs.ts';
import { HATBOX } from './tales/hatbox.ts';
import { ONWARD } from './tales/onward.ts';
import { PAPER } from './tales/paper.ts';
import { POT } from './tales/pot.ts';
import { SHH } from './tales/shh.ts';
import { THRUST } from './tales/thrust.ts';
import { WORTH } from './tales/worth.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Wyrmspine, levels 45 to 50: a town in the small of a dead dragon's back, which has lived from her for
 * seventy-one years. "Whose are you?" they ask, and mean which cut. Her children ask the same, and mean it. It
 * ends with the Eldest at the Skull, a supper, and a name. See NOTES.md.
 */
export const WYRMSPINE = region({
  id: 'wyrmspine', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...POT, ...THRUST, ...EGGS, ...SHH, ...PAPER, ...WORTH, ...COUNT, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
