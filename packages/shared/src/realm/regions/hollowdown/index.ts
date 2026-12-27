import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, TRACKS, NAMED, PATROLS, WILD } from './places.ts';
import { COUNT } from './tales/count.ts';
import { DEAD } from './tales/dead.ts';
import { FOLDS } from './tales/folds.ts';
import { FAIR } from './tales/fair.ts';
import { HATBOX } from './tales/hatbox.ts';
import { LANES } from './tales/lanes.ts';
import { ONWARD } from './tales/onward.ts';
import { RIVER } from './tales/river.ts';
import { ROADS } from './tales/roads.ts';
import { TASKS } from './tasks.ts';
import { BELOW, UNDER } from './underfold.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * Hollowdown, levels 8 to 14: sheep country on the Wend. What the river brings down, and why. The abbey of Saint
 * Orla buried the drowned for four hundred years, until an abbot found it cheaper to weight them and put them
 * back. Two winters ago the river came to return them. It ends in the Drowned Abbey (shared/src/dungeons/abbey).
 */
export const HOLLOWDOWN = region({
  id: 'hollowdown', hubs: HUBS, areas: AREAS, entry: ENTRY, lanes: TRACKS, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, below: BELOW, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...ROADS, ...FOLDS, ...RIVER, ...DEAD, ...COUNT, ...LANES, ...FAIR, ...UNDER, ...HATBOX, ...ONWARD }, tasks: TASKS,
});
