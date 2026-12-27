import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { DRY } from './tales/dry.ts';
import { EYRIE } from './tales/eyrie.ts';
import { HATBOX } from './tales/hatbox.ts';
import { HIGH } from './tales/high.ts';
import { LESSONS } from './tales/lessons.ts';
import { ONWARD } from './tales/onward.ts';
import { QUEUE } from './tales/queue.ts';
import { REPLY } from './tales/reply.ts';
import { SALT } from './tales/salt.ts';
import { SCHOOL } from './tales/school.ts';
import { STRUCK } from './tales/struck.ts';
import { OUT } from './tales/out.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * Stormcrown, levels 42 to 47: weather is livestock, it wants salt, and an old man has been holding the rope by himself.
 * Who is it for? NOTES.md has the whole of it, and what the Cloud Vault and the Anvil of Storms are.
 */
export const STORMCROWN = region({
  id: 'stormcrown', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...STRUCK, ...SCHOOL, ...QUEUE, ...HIGH, ...EYRIE, ...DRY, ...SALT, ...LESSONS, ...REPLY, ...OUT, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
