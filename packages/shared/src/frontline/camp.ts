import type { PersonDef } from '../vale/people.ts';
import { standing } from './install.ts';
import { FRONT_HOME, FRONT_PLAN } from './plan.ts';

/**
 * The portal, and those before it who have a name. The camp itself is a node like the others (layouts/).
 */
const { portal: P } = FRONT_PLAN, home = FRONT_HOME;
const c = Math.cos(home.banner.yaw), s = Math.sin(home.banner.yaw);
const at = (x: number, z: number): { x: number; z: number } => ({ x: home.banner.x + x * c + z * s, z: home.banner.z - x * s + z * c });
// The portal itself hangs in the layout of the first node (layouts/ours.ts) and is drawn by render/frontline/portal.ts. Here is only that nothing grows there.
standing('portal camp', () => ({ structures: [], clears: [{ x: P.x, z: P.z, r: 18 }] }));

/** Who is there. Dry, tired, and building already. */
const person = (id: string, name: string, title: string, look: PersonDef['look'], x: number, z: number, yaw: number, lines: readonly string[]): PersonDef => ({ id: `front:${id}` as PersonDef['id'], name, title, look, area: 'larkwell', ...at(x, z), yaw: home.banner.yaw + yaw, lines });
export const CAMP_FOLK: readonly PersonDef[] = [
  person('captain', 'Captain Merrow', 'Has the Say Here', 'folk_sergeant', 1.8, -3.6, 0, ['Behind you is nothing. I have looked. So we go that way.', 'Two roads out of here, and they hold both. Pick the one you like less, then the other one will feel like a rest.', 'There were four thousand of us on the other side this morning. I have stopped counting at three hundred.']),
  person('quartermaster', 'Ansel Pike', 'Quartermaster', 'folk_grocer', 1.2, 10.6, 3, ['Everything we own is on these carts. If you break something, you have broken a tenth of it.', 'Bread today. Tomorrow we shall see who has bread.', 'I wrote a list of what we left behind. It is a very good list.']),
  person('smith', 'Berrit Holt', 'Smith without a Smithy', 'folk_smith', 11, 1.6, -1, ['I carried the anvil through. My husband carried the children. We were both late.', 'Bring me iron and I will bring you something sharp. Until then I bend nails straight.']),
  person('healer', 'Sister Oda', 'Ties Things Up', 'folk_priestess', -9, -5, 0.8, ['Sit down. No, on the crate. The blanket is for people who cannot.', 'It is a good air here. I would not drink the water before it has boiled, and I would not ask what boiled in it.']),
  person('carter', 'Joss Wender', 'Carter', 'folk_carter', -4.2, 7.4, 1.4, ['The oxen walked through it as if it were a barn door. It is only us who screamed.', 'Say where, and I drive there. Say it is safe, and I ask you who told you.']),
  person('scout', 'Little Tamsin', 'Scout', 'folk_huntress', 4, 26, 0, ['North there is a fire on a cliff. East there are tents in high grass. Both have dogs.', 'They count us. I saw one count us. He used his fingers, and then he used somebody else\'s.']),
  person('widower', 'Old Harbin', 'Looks at the Portal', 'folk_farmer', 44, 1.5, 1.64, ['It hums. Do you hear that? It hummed at home as well, and look.', 'If my wife comes through, tell her I am by the fire. Any of the fires.']),
];
