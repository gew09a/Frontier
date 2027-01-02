import { atan2 } from '../exact.ts';
import type { PersonDef } from '../vale/people.ts';
import { standing } from './install.ts';
import { FRONT_HOME, FRONT_PLAN } from './plan.ts';
import { LAMP } from './tales/shore/nodes.ts';

/**
 * The portal, and those before it who have a name. The camp itself is a node like the others (layouts/).
 */
const { portal: P } = FRONT_PLAN, home = FRONT_HOME;
const c = Math.cos(home.banner.yaw), s = Math.sin(home.banner.yaw);
const at = (x: number, z: number): { x: number; z: number } => ({ x: home.banner.x + x * c + z * s, z: home.banner.z - x * s + z * c });
// The portal itself hangs in the layout of the first node (layouts/ours.ts) and is drawn by render/frontline/portal.ts. Here is only that nothing grows there.
// And the outermost lamp, down by the water (tales/shore/pages.ts).
standing('portal camp', () => ({ structures: [{ kind: 'lamp_post', x: LAMP.x, z: LAMP.z, yaw: atan2(home.banner.x - LAMP.x, home.banner.z - LAMP.z), s: 1, seed: 11 }], clears: [{ x: P.x, z: P.z, r: 18 }, { x: LAMP.x, z: LAMP.z, r: 9 }] }));

/** Who is there. Dry, tired, and building already. */
const person = (id: string, name: string, title: string, look: PersonDef['look'], x: number, z: number, yaw: number, lines: readonly string[]): PersonDef => ({ id: `front:${id}` as PersonDef['id'], name, title, look, area: 'larkwell', ...at(x, z), yaw: home.banner.yaw + yaw, lines });
export const CAMP_FOLK: readonly PersonDef[] = [
  person('captain', 'Captain Merrow', 'Captain', 'folk_captain', 1.8, -3.6, 0, ['Stay alert. The Vhar could attack at any time.']),
  person('quartermaster', 'Ansel Pike', 'Quartermaster', 'folk_grocer_m', 1.2, 10.6, 3, ['Bring me any materials you can spare. The camp needs them.']),
  person('smith', 'Berrit Holt', 'Blacksmith', 'folk_smith', 16.1, 1.7, 1.9, ['This is the crafting bench. Bring iron and wood, and you can make your own gear here.']),
  person('healer', 'Sister Oda', 'Healer', 'folk_priestess', -9, -5, 0.8, ['Are you hurt? Let me take a look.']),
  person('carter', 'Joss Wender', 'Carter', 'folk_carter', -4.2, 7.4, 1.4, ['The wagons leave as soon as the road is clear.']),
  person('scout', 'Tamsin Reed', 'Scout', 'folk_huntress', 4, 26, 0, ['Stay off the roads if you\'re alone. The Vhar patrol them.']),
  person('widower', 'Old Harbin', 'Farmer', 'folk_farmer', 44, 1.5, 1.64, ['I\'m waiting for my wife. She should have come through the portal by now.']),
];
