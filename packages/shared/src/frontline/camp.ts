import type { PersonDef } from '../vale/people.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { hashString } from '../rng.ts';
import { standing } from './install.ts';
import { FRONT_PLAN } from './plan.ts';

/**
 * The camp before the portal, on the first morning, out of what the game has: tents in no order, fires, carts that have not
 * been unloaded, and the people who came through. A first one, to stand in; the layouts of nodes take its place.
 */
const { portal: P } = FRONT_PLAN, home = FRONT_PLAN.nodes[0]!;
/** [kind, right, forward, yaw, scale] from the middle of the camp, forward being where the road goes. */
type Piece = readonly [kind: StructureKind, x: number, z: number, yaw?: number, s?: number];
const PIECES: readonly Piece[] = [
  ['campfire', -7, -3], ['campfire', 12, 8], ['campfire', -15, 15],
  ['tent', -11, -8, 0.7], ['tent', -4, -9.5, 0], ['tent', -13, -1, 1.5], ['tent', 16.5, 4, -1.4], ['tent', 17, 11, -1.9], ['tent', 10, 14, 2.9], ['tent', -20, 12, 1.2], ['tent', -19.5, 19, 2], ['tent', -10, 20, 3], ['tent', 4, 23, 3.1], ['tent', 24, 0, -1.4],
  ['cart', -2, 6, 1.1], ['cart', 6, -9, 0.3], ['cart', 21, 17, -0.8], ['pay_wagon', -25, 3, 1.5], ['cage_wagon', 25, -9, -0.6],
  ['crates', 0, 9, 0.4], ['crates', 3, -6.5, 1.2], ['crates', -23, 7, 0.2], ['crates', 19, -6, 2], ['barrels', 2, 8.5, 0.8], ['barrels', -5, -12.5], ['barrels', 14, -5, 0.4], ['coal_sacks', 5.5, 7, 0.3],
  ['log_pile', 9, 4, 0.2], ['log_pile', -17, 5, 1.7], ['weapon_rack', 13.5, 0.5, -1.2], ['pelt_rack', -8, 12, 0.3], ['watch_kettle', -8.6, -1.2, 0.5], ['war_table', 2, -1.5, 0.2], ['banner', 0, 2.5],
  ['barricade', 24, 24, 0.7], ['barricade', 15, 28, 0.35], ['barricade', 5, 30, 0], ['barricade', -7, 29, -0.2], ['barricade', -18, 26, -0.6], ['barricade', 31, 14, 1.1], ['lamp_post', 3.4, 26, 0], ['lamp_post', -3.4, 18, 0], ['gravestone', -28, 20, 1.4], ['gravestone', -29, 22.4, 1.3], ['gravestone', -28.4, 24.8, 1.5],
];
const c = Math.cos(home.banner.yaw), s = Math.sin(home.banner.yaw);
const at = (x: number, z: number): { x: number; z: number } => ({ x: home.banner.x + x * c + z * s, z: home.banner.z - x * s + z * c });
const piece = ([kind, x, z, yaw = 0, size = 1]: Piece): Structure => ({ kind, ...at(x, z), yaw: home.banner.yaw + yaw, s: size, seed: hashString(`camp ${kind} ${x} ${z}`) });
standing('portal camp', () => ({
  // The portal itself: until there is one of its own, a gate of black glass far too large for people.
  structures: [...PIECES.map(piece), { kind: 'obsidian_gate', x: P.x, z: P.z, yaw: P.yaw, s: 1, seed: 11 }, ...[-1, 1].map((k): Structure => ({ kind: 'obsidian_tower', x: P.x + k * 7.5 * Math.cos(P.yaw), z: P.z - k * 7.5 * Math.sin(P.yaw), yaw: P.yaw, s: 1, seed: 12 + k }))],
  clears: [{ x: home.banner.x, z: home.banner.z, r: 36 }, { x: P.x, z: P.z, r: 18 }],
}));

/** Who is there. Dry, tired, and building already. */
const person = (id: string, name: string, title: string, look: PersonDef['look'], x: number, z: number, yaw: number, lines: readonly string[]): PersonDef => ({ id: `front:${id}` as PersonDef['id'], name, title, look, area: 'larkwell', ...at(x, z), yaw: home.banner.yaw + yaw, lines });
export const CAMP_FOLK: readonly PersonDef[] = [
  person('captain', 'Captain Merrow', 'Has the Say Here', 'folk_sergeant', 1.8, -3.6, 0, ['Behind you is nothing. I have looked. So we go that way.', 'Two roads out of here, and they hold both. Pick the one you like less, then the other one will feel like a rest.', 'There were four thousand of us on the other side this morning. I have stopped counting at three hundred.']),
  person('quartermaster', 'Ansel Pike', 'Quartermaster', 'folk_grocer', 1.2, 10.6, 3, ['Everything we own is on these carts. If you break something, you have broken a tenth of it.', 'Bread today. Tomorrow we shall see who has bread.', 'I wrote a list of what we left behind. It is a very good list.']),
  person('smith', 'Berrit Holt', 'Smith without a Smithy', 'folk_smith', 11, 1.6, -1, ['I carried the anvil through. My husband carried the children. We were both late.', 'Bring me iron and I will bring you something sharp. Until then I bend nails straight.']),
  person('healer', 'Sister Oda', 'Ties Things Up', 'folk_priestess', -9, -5, 0.8, ['Sit down. No, on the crate. The blanket is for people who cannot.', 'It is a good air here. I would not drink the water before it has boiled, and I would not ask what boiled in it.']),
  person('carter', 'Joss Wender', 'Carter', 'folk_carter', -4.2, 7.4, 1.4, ['The oxen walked through it as if it were a barn door. It is only us who screamed.', 'Say where, and I drive there. Say it is safe, and I ask you who told you.']),
  person('scout', 'Little Tamsin', 'Scout', 'folk_huntress', 6, 20.6, 0, ['North there is a fire on a cliff. East there are tents in high grass. Both have dogs.', 'They count us. I saw one count us. He used his fingers, and then he used somebody else\'s.']),
  person('widower', 'Old Harbin', 'Looks at the Portal', 'folk_farmer', -14, -12, 3.4, ['It hums. Do you hear that? It hummed at home as well, and look.', 'If my wife comes through, tell her I am by the fire. Any of the fires.']),
];
