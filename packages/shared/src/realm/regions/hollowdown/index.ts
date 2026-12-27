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
 *
 * The way through it is a hazel stick: the Bailiff's clerk went from door to door with it, one notch for each, and how many are gone from there. The Host
 * fetched him before he had cut the first. Whoever takes it on cuts ten, counted as sheep are counted there (yan, tan, tethera): four on the dry side for
 * what went, six on the wet side for what the river brought. `page` on a tale makes it one of these; docs/down-hour.md has the list.
 */
export const HOLLOWDOWN = region({
  id: 'hollowdown', thread: 'The clerk\'s stick, notch {n} of {of}', hubs: HUBS, areas: AREAS, entry: ENTRY, lanes: TRACKS, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, below: BELOW, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...ROADS, ...FOLDS, ...RIVER, ...DEAD, ...COUNT, ...LANES, ...FAIR, ...UNDER, ...HATBOX, ...ONWARD }, tasks: TASKS,
});
