import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { AFTER } from './tales/after.ts';
import { DOORS } from './tales/doors.ts';
import { HATBOX } from './tales/hatbox.ts';
import { HOUSE } from './tales/house.ts';
import { HUTS } from './tales/huts.ts';
import { HYMN } from './tales/hymn.ts';
import { LENT } from './tales/lent.ts';
import { LESSONS } from './tales/lessons.ts';
import { ONWARD } from './tales/onward.ts';
import { TRADE } from './tales/trade.ts';
import { UNDER } from './tales/under.ts';
import { WARM } from './tales/warm.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * Frostmere, levels 30 to 37: how long is a guest a guest? The people round the lake were let stay until the
 * ice goes out, and thought themselves clever. This spring it went. Two dungeons hang on it, neither of them
 * built yet: the Mammoth Vault and the Giant's Kettle (NOTES.md). The region ends without them.
 */
export const FROSTMERE = region({
  id: 'frostmere', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...DOORS, ...TRADE, ...UNDER, ...HUTS, ...HYMN, ...AFTER, ...HOUSE, ...LESSONS, ...LENT, ...WARM, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
