import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { ACROSS } from './tales/across.ts';
import { CLASSES } from './tales/classes.ts';
import { CLEAR } from './tales/clear.ts';
import { HATBOX } from './tales/hatbox.ts';
import { HOUSE } from './tales/house.ts';
import { LATCH } from './tales/latch.ts';
import { ROPES } from './tales/ropes.ts';
import { RULING } from './tales/ruling.ts';
import { REPAIR } from './tales/repair.ts';
import { WEIGHT } from './tales/weight.ts';
import { WINDFALL } from './tales/windfall.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Riven, levels 47 to 50: the end of the road, for now. Is it peace, or is it only quiet? Twenty-six years ago
 * a town asked for the noise to stop, and in the morning half of it was gone. What is left is held by ropes, and
 * somebody has the other end. NOTES.md has the whole of it, and the two dungeons below.
 */
export const RIVEN = region({
  id: 'riven', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...HOUSE, ...ROPES, ...WINDFALL, ...WEIGHT, ...CLEAR, ...RULING, ...CLASSES, ...LATCH, ...REPAIR, ...ACROSS, ...HATBOX }, tasks: TASKS,
});
