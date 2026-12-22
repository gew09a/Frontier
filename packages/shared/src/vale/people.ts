import type { ClassId } from '../data/types.ts';
import type { VendorId } from '../data/vendors.ts';
import { AREAS, TOWN, type AreaId } from './terrain.ts';

/** Who lives in Briarvale. Quests refer to people by these ids (see data/tales.ts). */
export type PersonId =
  | 'alda' | 'hobb' | 'ysolde' | 'quillon' | 'tamsin' | 'borin' | 'greta' | 'posy' | 'nell' | 'wren' | 'pip'
  | 'odo' | 'marta' | 'jory' | 'hesk' | 'dunn' | 'elsbeth' | 'vane' | 'cassian' | 'silas' | 'bram';

export type Service = 'trade' | 'train' | 'rest' | /** The coach to Dawnhold. */ 'travel';
/** Body to draw. The client knows these ids; see render/characters. */
export type Look =
  | 'folk_reeve' | 'folk_sergeant' | 'folk_knight' | 'folk_magister' | 'folk_huntress' | 'folk_smith' | 'folk_armorer' | 'folk_innkeeper' | 'folk_grocer' | 'folk_priestess' | 'folk_child'
  | 'folk_farmer' | 'folk_farmwife' | 'folk_trapper' | 'folk_fisher' | 'folk_miner' | 'folk_warden' | 'folk_corporal' | 'folk_monk' | 'folk_peddler' | 'folk_carter';

export interface PersonDef {
  id: PersonId;
  name: string;
  title: string;
  look: Look;
  area: AreaId;
  x: number; z: number; yaw: number;
  vendor?: VendorId;
  trainer?: ClassId;
  inn?: boolean;
  coach?: boolean;
  /** Said when there is no quest to talk about; one of them each time. */
  lines: readonly string[];
}

const NORTH = Math.PI, EAST = Math.PI / 2, SOUTH = 0;
const list: PersonDef[] = [];
const person = (id: PersonId, name: string, title: string, look: Look, area: AreaId, dx: number, dz: number, yaw: number, extra: Pick<PersonDef, 'vendor' | 'trainer' | 'inn' | 'coach'>, ...lines: string[]): void => {
  const c = area === 'larkwell' ? TOWN : AREAS[area];
  list.push({ id, name, title, look, area, x: c.x + dx, z: c.z + dz, yaw, ...extra, lines });
};

// Larkwell: offsets from the fountain.
person('alda', 'Reeve Alda Marrin', 'Reeve of Larkwell', 'folk_reeve', 'larkwell', 4.6, 14.2, -2.5, {}, 'Forty years I have kept the ledgers of this town. I would like to keep them another ten.', 'If something howls, digs or wears a red sash, I want to hear about it.');
person('hobb', 'Sergeant Hobb', 'Town Watch', 'folk_sergeant', 'larkwell', 3.4, -11.4, 0.3, {}, 'Gate opens at dawn, shuts at dusk, and I am tired at both.', 'The board behind me fills up faster than I can read it.');
person('ysolde', 'Dame Ysolde Kerr', 'Warrior Trainer', 'folk_knight', 'larkwell', 34, 5.2, NORTH, { trainer: 'warrior' }, 'Feet first. Then the shield. The sword is what is left over.', 'The dummies never complain. Learn from them.');
person('quillon', 'Magister Quillon', 'Mage Trainer', 'folk_magister', 'larkwell', -17.5, 20.5, 2.5, { trainer: 'mage' }, 'Do not touch the third shelf. Do not ask about the third shelf.', 'Fire is easy. Stopping is what I teach.');
person('tamsin', 'Tamsin Vale', 'Ranger Trainer', 'folk_huntress', 'larkwell', -34.5, -14.5, EAST, { trainer: 'ranger' }, 'Breathe out. Then let go. Everything else is feathers.', 'You walk like a cart. We can work on that.');
person('borin', 'Borin Ashhand', 'Weaponsmith', 'folk_smith', 'larkwell', 14.2, -13, -0.8, { vendor: 'weapons' }, 'If it breaks, bring me both halves.', 'Greta says I shout. I SAY IT IS THE HAMMERS.');
person('greta', 'Greta Ashhand', 'Armourer', 'folk_armorer', 'larkwell', 23, -6.2, -0.9, { vendor: 'armor' }, 'My brother makes the holes. I make what keeps them out.', 'Stand straight. How am I supposed to measure that?');
person('posy', 'Posy Larkin', 'Innkeeper', 'folk_innkeeper', 'larkwell', -15.2, -12, 0.8, { vendor: 'inn', inn: true }, 'Boots off, blades down, bowls up. Those are the rules.', 'The stew has been going since spring. It only gets better.');
person('nell', 'Nell Barrowby', 'General Goods', 'folk_grocer', 'larkwell', -20.2, 7.2, EAST, { vendor: 'general' }, 'If I do not have it, you do not need it.', 'No, I will not take a tusk for a loaf. Two tusks.');
person('wren', 'Sister Wren', 'Herbalist', 'folk_priestess', 'larkwell', 20.4, 14.2, -2.4, { vendor: 'herbs' }, 'Drink all of it. Yes, the bottom too.', 'The chapel is always open. The roof sees to that.');
person('pip', 'Pip', 'Nobody\'s Apprentice', 'folk_child', 'larkwell', -4.2, 6.2, 1.1, {}, 'When I am big I am going to be a bear.', 'I have counted all the cobbles. There is one missing.');
// Outside the walls.
person('odo', 'Odo Brannock', 'Farmer', 'folk_farmer', 'goldmeadow', 4.5, -3, 2.4, {}, 'Wheat grows by itself. It is everything else that needs watching.');
person('marta', 'Marta Brannock', 'Farmer', 'folk_farmwife', 'goldmeadow', -4.2, 8.5, 2.2, {}, 'He talks to the scarecrow. I have heard them.');
person('jory', 'Jory Wick', 'Trapper', 'folk_trapper', 'southwood', 116 - AREAS.southwood.x + 2.6, 188 - AREAS.southwood.z - 1.6, 3.6, {}, 'Quiet. You hear that? No. That is the trouble.');
person('hesk', 'Old Hesk', 'Fisher', 'folk_fisher', 'stillmere', 172 - AREAS.stillmere.x + 2, 68 - AREAS.stillmere.z - 1.8, -2.2, { vendor: 'fish' }, 'Sixty years on this lake, and it has never once said thank you.');
person('dunn', 'Foreman Dunn', 'Candlepit Quarry', 'folk_miner', 'candlepit', -176 - AREAS.candlepit.x - 0.5, 56 - AREAS.candlepit.z + 2, 0.4, {}, 'Good stone down there. Good men worked it. Now look.');
person('elsbeth', 'Warden Elsbeth', 'Keeper of the Wood', 'folk_warden', 'webwood', -180 - AREAS.webwood.x + 1.6, -56 - AREAS.webwood.z + 1.4, -0.5, {}, 'I knew every tree in there by name. They do not answer any more.');
person('vane', 'Corporal Vane', 'Northwatch', 'folk_corporal', 'northwatch', 3.6, -2.4, -0.6, {}, 'Two dozen men, one road, and the bandits have better boots.');
person('silas', 'Silas Quick', 'Peddler', 'folk_peddler', 'northwatch', -6.4, 6.6, 1.4, { vendor: 'peddler' }, 'Everything here is legal somewhere.');
person('cassian', 'Brother Cassian', 'Keeper of the Barrows', 'folk_monk', 'barrowfield', 196 - AREAS.barrowfield.x + 1.2, -152 - AREAS.barrowfield.z + 2, 1.1, {}, 'I say the words every evening. Lately somebody answers.');
person('bram', 'Carter Bram', 'The Dawnhold Coach', 'folk_carter', 'dawnroad', 288 - AREAS.dawnroad.x + 3.4, 140 - AREAS.dawnroad.z + 3.4, -2.4, { coach: true }, 'Dawnhold and back, twice a week, if the road is still there.');
void SOUTH;

export const PEOPLE: Readonly<Record<PersonId, PersonDef>> = Object.fromEntries(list.map((p) => [p.id, p])) as Record<PersonId, PersonDef>;
export const PERSON_IDS = list.map((p) => p.id);
export const trainerOf = (c: ClassId): PersonId => list.find((p) => p.trainer === c)!.id;

/** Watchmen at the gates, looking out. They shoot whatever chases somebody home. */
export const VALE_GUARDS: readonly { x: number; z: number; yaw: number }[] = [
  ...[[-4.4, -43, NORTH], [4.4, -43, NORTH], [43, -4.4, EAST], [43, 4.9, EAST], [-43, -4.9, -EAST], [-43, 4.4, -EAST]].map(([x, z, yaw]) => ({ x: TOWN.x + x!, z: TOWN.z + z!, yaw: yaw! })),
  { x: AREAS.northwatch.x - 3.2, z: AREAS.northwatch.z + 13.4, yaw: 0 }, { x: AREAS.northwatch.x + 13, z: AREAS.northwatch.z - 6, yaw: 2.23 }, { x: AREAS.northwatch.x - 9, z: AREAS.northwatch.z - 11.5, yaw: -2.62 },
];
/** People who just live there, somewhere around these places. */
export const VALE_VILLAGERS: readonly { x: number; z: number }[] = [[-7, -14], [10, 1.5], [-15, 13], [21, 1.5], [-3, -27], [-31, 1.8], [31, 26], [6, 35]].map(([x, z]) => ({ x: TOWN.x + x!, z: TOWN.z + z! }))
  .concat([{ x: AREAS.goldmeadow.x - 21, z: AREAS.goldmeadow.z + 6 }, { x: 167, z: 78 }, { x: 178, z: 72 }]);

export const VALE_SPAWN = { x: TOWN.x, z: TOWN.z + 11, yaw: NORTH } as const;
/** Where the dead wake up: the nearest of these. */
export const VALE_RESPAWNS: readonly { x: number; z: number; yaw: number }[] = [
  VALE_SPAWN, { x: AREAS.goldmeadow.x + 1, z: AREAS.goldmeadow.z - 2, yaw: 0 }, { x: 113, z: 186, yaw: 0.6 }, { x: 170, z: 71, yaw: 1.2 }, { x: AREAS.northwatch.x - 2.4, z: AREAS.northwatch.z + 6, yaw: NORTH }, { x: -173, z: 58, yaw: -1.6 }, { x: -178, z: -52.5, yaw: NORTH }, { x: 193, z: -149, yaw: 1.8 }, { x: 288, z: 141, yaw: -EAST },
];
