import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, TRACKS, WILD } from './places.ts';
import { BURNING } from './tales/burning.ts';
import { HATBOX } from './tales/hatbox.ts';
import { KEEP } from './tales/keep.ts';
import { LIGHT } from './tales/light.ts';
import { MUD } from './tales/mud.ts';
import { ONWARD } from './tales/onward.ts';
import { PEAT } from './tales/peat.ts';
import { ROWS } from './tales/rows.ts';
import { STILTS } from './tales/stilts.ts';
import { TIDE } from './tales/tide.ts';
import { WAITING } from './tales/waiting.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Sallowfen, levels 12 to 18: where everything arrives that the river brings down. The fen lives off it, by
 * one law, and says that the river gives up here. It never did. Ninety years ago they hung hurdles in its hundred
 * mouths, and since then somebody has had to hold them, and to keep what comes. NOTES.md has the whole of it.
 */
export const SALLOWFEN = region({
  id: 'sallowfen', hubs: HUBS, areas: AREAS, entry: ENTRY, lanes: TRACKS, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  thread: 'The light in the south, night {n} of {of}',
  tales: { ...KEEP, ...LIGHT, ...ROWS, ...PEAT, ...MUD, ...STILTS, ...WAITING, ...BURNING, ...TIDE, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
