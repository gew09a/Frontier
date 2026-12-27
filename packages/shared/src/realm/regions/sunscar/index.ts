import { region } from '../../author.ts';
import { ABILITIES, ENEMIES } from './enemies.ts';
import { PEOPLE } from './people.ts';
import { AREAS, CAMPS, ENTRY, HUBS, NAMED, PATROLS, WILD } from './places.ts';
import { CUPS } from './tales/cups.ts';
import { GLASS } from './tales/glass.ts';
import { HATBOX } from './tales/hatbox.ts';
import { HOOK } from './tales/hook.ts';
import { KING } from './tales/king.ts';
import { MEASURE } from './tales/measure.ts';
import { ONWARD } from './tales/onward.ts';
import { PAN } from './tales/pan.ts';
import { SHADE } from './tales/shade.ts';
import { SOLD } from './tales/sold.ts';
import { TOMBS } from './tales/tombs.ts';
import { OUT } from './tales/out.ts';
import { TASKS } from './tasks.ts';
import { GOODS, SPOILS, THINGS, VENDORS } from './things.ts';

/**
 * The Sunscar, levels 28 to 36: desert behind the hills, where one is born owing for a cup of water. It starts as
 * a case: somebody pours one on the ground every night. To whom does one owe it? NOTES.md has the whole of it, and
 * the other half of the stone is in Jadewater.
 */
export const SUNSCAR = region({
  id: 'sunscar', hubs: HUBS, areas: AREAS, entry: ENTRY, wild: WILD, camps: CAMPS, named: NAMED, patrols: PATROLS, people: PEOPLE, things: THINGS, enemies: ENEMIES, abilities: ABILITIES, goods: GOODS, spoils: SPOILS, vendors: VENDORS,
  tales: { ...SHADE, ...MEASURE, ...PAN, ...TOMBS, ...GLASS, ...HOOK, ...KING, ...SOLD, ...OUT, ...CUPS, ...ONWARD, ...HATBOX }, tasks: TASKS,
});
