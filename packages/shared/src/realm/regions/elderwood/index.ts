import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { COURT } from './tales/court.ts';
import { HARBOUR } from './tales/harbour.ts';
import { HATBOX } from './tales/hatbox.ts';
import { HEDGE } from './tales/hedge.ts';
import { IDLE } from './tales/idle.ts';
import { LEAVES } from './tales/leaves.ts';
import { LESSONS } from './tales/lessons.ts';
import { NORTH } from './tales/north.ts';
import { ONWARD } from './tales/onward.ts';
import { PLANTED } from './tales/planted.ts';
import { RENT } from './tales/rent.ts';
import { SILK } from './tales/silk.ts';
import { TWIG } from './tales/twig.ts';
import { WALKERS } from './tales/walkers.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Elderwood, levels 14 to 20: people who live in living trees, on what the trees can spare, and who have been
 * given notice. Did anybody ask? NOTES.md has the whole of it, and what Silkfall and the Hollow Heart are.
 */
export const ELDERWOOD = region({
  id: 'elderwood', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  thread: 'Did anybody ask? Door {n} of {of}',
  tales: { ...TWIG, ...HEDGE, ...RENT, ...HARBOUR, ...SILK, ...PLANTED, ...WALKERS, ...NORTH, ...LESSONS, ...IDLE, ...COURT, ...LEAVES, ...HATBOX, ...ONWARD }, tasks: TASKS,
});
