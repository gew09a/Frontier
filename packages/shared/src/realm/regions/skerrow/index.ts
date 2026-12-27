import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { DUES } from './tales/dues.ts';
import { CHAPEL } from './tales/chapel.ts';
import { CHARLOTTE } from './tales/charlotte.ts';
import { CLIFFS } from './tales/cliffs.ts';
import { HATBOX } from './tales/hatbox.ts';
import { HAVEN } from './tales/haven.ts';
import { LIGHTS } from './tales/lights.ts';
import { ONWARD } from './tales/onward.ts';
import { SKERRY } from './tales/skerry.ts';
import { THURSDAY } from './tales/thursday.ts';
import { OUT } from './tales/out.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * Skerrow, levels 16 to 22: forty ships lost a year, a town full of widows, and not one body. The men are alive,
 * on Cold Skerry, officially deceased; it was meant to be for one winter. One of them did drown, and nobody has
 * dared to tell his widow, who has known it for eight years. NOTES.md has the whole of it.
 *
 * The way through it is a clock (tales/charlotte.ts): a ship lies at anchor in the fjord, and her mourning cards are printed already, for Thursday.
 */
export const SKERROW = region({
  id: 'skerrow', thread: 'Till Thursday, tide {n} of {of}', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...CHARLOTTE, ...HAVEN, ...CLIFFS, ...THURSDAY, ...CHAPEL, ...SKERRY, ...LIGHTS, ...DUES, ...OUT, ...HATBOX, ...ONWARD }, tasks: TASKS,
});
