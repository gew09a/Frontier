import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { EDGES } from './tales/edges.ts';
import { FLAME } from './tales/flame.ts';
import { GRASS } from './tales/grass.ts';
import { HATBOX } from './tales/hatbox.ts';
import { ONWARD } from './tales/onward.ts';
import { PUSHED } from './tales/pushed.ts';
import { QUEUE } from './tales/queue.ts';
import { ROPE } from './tales/rope.ts';
import { SADDLE } from './tales/saddle.ts';
import { THIRTEEN } from './tales/thirteen.ts';
import { TURN } from './tales/turn.ts';
import { WITH } from './tales/with.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Amberveldt, levels 24 to 30: grass that has to burn once a year, in turns, and a town that has not had its turn for
 * thirty years. What the man at the gate gives one for a flint in the first tale is what the last one is about.
 * NOTES.md has the plan, and the two dungeons.
 */
export const AMBERVELDT = region({
  id: 'amberveldt', thread: 'Lubin\'s token, turn {n} of {of}', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...FLAME, ...QUEUE, ...WITH, ...ROPE, ...SADDLE, ...THIRTEEN, ...TURN, ...EDGES, ...PUSHED, ...GRASS, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
