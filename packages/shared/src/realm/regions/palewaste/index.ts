import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { DINNER } from './tales/dinner.ts';
import { HATBOX } from './tales/hatbox.ts';
import { LESSONS } from './tales/lessons.ts';
import { NAMES } from './tales/names.ts';
import { ONWARD } from './tales/onward.ts';
import { ORDER } from './tales/order.ts';
import { OUT } from './tales/out.ts';
import { PRESENTLY } from './tales/presently.ts';
import { RATIONS } from './tales/rations.ts';
import { RELIEF } from './tales/relief.ts';
import { SERVICE } from './tales/service.ts';
import { SWEET } from './tales/sweet.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Pale Waste, levels 36 to 42: nine hundred years ago a king ordered snow for his wife's birthday, "as much as you
 * have", and nobody has cancelled the order. When is it over? See NOTES.md.
 */
export const PALEWASTE = region({
  id: 'palewaste', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...SERVICE, ...RELIEF, ...PRESENTLY, ...NAMES, ...ORDER, ...SWEET, ...DINNER, ...LESSONS, ...RATIONS, ...OUT, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
