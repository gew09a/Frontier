import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Pale Waste, levels 36 to 42: nine hundred years ago a king ordered snow for his wife's birthday, "as much as you
 * have", and nobody has cancelled the order. When is it over? See NOTES.md.
 */
export const PALEWASTE = region({
  id: 'palewaste', hubs: HUBS, areas: AREAS, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: {}, tasks: TASKS,
});
