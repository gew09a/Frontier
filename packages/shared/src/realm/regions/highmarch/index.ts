import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { CAIRNS } from './tales/cairns.ts';
import { ENDING } from './tales/ending.ts';
import { EXACT } from './tales/exact.ts';
import { FEUD } from './tales/feud.ts';
import { HALL } from './tales/hall.ts';
import { HATBOX } from './tales/hatbox.ts';
import { LESSONS } from './tales/lessons.ts';
import { ONWARD } from './tales/onward.ts';
import { PASS } from './tales/pass.ts';
import { SKARN } from './tales/skarn.ts';
import { SO } from './tales/so.ts';
import { THIRD } from './tales/third.ts';
import { VERSES } from './tales/verses.ts';
import { OUT } from './tales/out.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Highmarch, levels 20 to 26: two clans, a song of ninety-nine verses about a wedding, and ogres who were there.
 * How did it really go? NOTES.md has the whole of it, and what Griffon Shaft and the Ogre Halls are.
 */
export const HIGHMARCH = region({
  id: 'highmarch', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  thread: 'How did it really go? Ending {n} of {of}',
  tales: { ...ENDING, ...HALL, ...FEUD, ...VERSES, ...SKARN, ...CAIRNS, ...EXACT, ...PASS, ...SO, ...LESSONS, ...THIRD, ...OUT, ...HATBOX, ...ONWARD }, tasks: TASKS,
});
