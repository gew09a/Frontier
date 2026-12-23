import type { ClassId } from '../data/types.ts';
import type { VendorId } from '../data/vendors.ts';
import type { RealmId, TaleId } from '../realm/ids.ts';
import type { PlaceId } from '../realm/tale.ts';
import { AREAS, TOWN, type AreaId } from './terrain.ts';

/** Who lives in Briarvale. Quests refer to people by these ids (see data/tales.ts). */
export type ValePersonId =
  | 'alda' | 'hobb' | 'ysolde' | 'quillon' | 'tamsin' | 'borin' | 'greta' | 'posy' | 'nell' | 'wren' | 'pip'
  | 'odo' | 'marta' | 'jory' | 'hesk' | 'dunn' | 'elsbeth' | 'vane' | 'cassian' | 'silas' | 'bram';
/** Everybody with a name, the people of the regions included (see realm/tables.ts). */
export type PersonId = ValePersonId | RealmId;

export type Service = 'trade' | 'train' | 'rest' | /** The coach. */ 'travel' | /** Straight to a dungeon: only on servers that take dev commands. */ 'delve' | /** Somebody who has to be taken somewhere: go now. */ 'lead';
/** Body to draw. The client knows these ids; see render/characters. */
export type Look =
  | 'folk_reeve' | 'folk_sergeant' | 'folk_knight' | 'folk_magister' | 'folk_huntress' | 'folk_smith' | 'folk_armorer' | 'folk_innkeeper' | 'folk_grocer' | 'folk_priestess' | 'folk_child'
  | 'folk_farmer' | 'folk_farmwife' | 'folk_trapper' | 'folk_fisher' | 'folk_miner' | 'folk_warden' | 'folk_corporal' | 'folk_monk' | 'folk_peddler' | 'folk_carter'
  /** Whatever else the registry knows. */
  | (string & {});

export interface PersonDef {
  id: PersonId;
  name: string;
  title: string;
  look: Look;
  area: PlaceId;
  /** Worked out from the land when it is first asked for, outside Briarvale. */
  readonly x: number; readonly z: number; readonly yaw: number;
  vendor?: VendorId;
  trainer?: ClassId | 'all';
  inn?: boolean;
  coach?: boolean;
  /** Coaches between all the stables one has been to. */
  stable?: boolean;
  /** Work is posted here; nobody talks. */
  board?: boolean;
  /** Said when there is no quest to talk about; one of them each time. */
  lines: readonly string[];
  /** What they say instead once a quest is done. The last of these that is done counts. */
  after?: readonly { tale: TaleId; lines: readonly string[] }[];
}

const NORTH = Math.PI, EAST = Math.PI / 2, SOUTH = 0;
const list: PersonDef[] = [];
const person = (id: ValePersonId, name: string, title: string, look: Look, area: AreaId, dx: number, dz: number, yaw: number, extra: Pick<PersonDef, 'vendor' | 'trainer' | 'inn' | 'coach'>, ...lines: string[]): void => {
  const c = area === 'larkwell' ? TOWN : AREAS[area];
  list.push({ id, name, title, look, area, x: c.x + dx, z: c.z + dz, yaw, ...extra, lines });
};

// Larkwell: offsets from the fountain.
person('alda', 'Reeve Alda Marrin', 'Reeve of Larkwell', 'folk_reeve', 'larkwell', 4.6, 14.2, -2.5, {}, 'Forty years I\'ve kept this ledger. I used to write births in it.', 'If something howls, digs or wears a red sash, I want to hear about it before I hear it.');
person('hobb', 'Sergeant Hobb', 'Town Watch', 'folk_sergeant', 'larkwell', 3.4, -11.4, 0.3, {}, 'The gate opens at dawn and shuts at dusk. If you\'re outside at dusk, make yourself small.', 'The board behind me fills up faster than I can find people to send.');
person('ysolde', 'Dame Ysolde Kerr', 'Warrior Trainer', 'folk_knight', 'larkwell', 34, 5.2, NORTH, { trainer: 'warrior' }, 'Feet first, then the shield. The sword\'s for whoever\'s still standing after that.', 'Don\'t look at the scar, look at my hands. That\'s how I got the scar.');
person('quillon', 'Magister Quillon', 'Mage Trainer', 'folk_magister', 'larkwell', -17.5, 20.5, 2.5, { trainer: 'mage' }, 'Don\'t touch the third shelf. My last apprentice is on the third shelf.', 'Any fool can start a fire. I had a colleague who couldn\'t stop one. This tower used to have a twin.');
person('tamsin', 'Tamsin Vale', 'Ranger Trainer', 'folk_huntress', 'larkwell', -34.5, -14.5, EAST, { trainer: 'ranger' }, 'Breathe out, then let go. If your hands shake afterwards, good. Worry when they stop.', 'You walk like a cart. Things out there have been listening to carts all their lives.');
person('borin', 'Borin Ashhand', 'Weaponsmith', 'folk_smith', 'larkwell', 14.2, -13, -0.8, { vendor: 'weapons' }, 'If it breaks, bring me both halves. IF YOU BREAK, bring me the sword.', 'Greta says I shout. It\'s so I can\'t hear the gate.');
person('greta', 'Greta Ashhand', 'Armourer', 'folk_armorer', 'larkwell', 23, -6.2, -0.9, { vendor: 'armor' }, 'My brother makes the holes. I patch what comes back, and I scrub it first.', 'Stand straight. The last one I measured slouched, and it went in under the arm.');
person('posy', 'Posy Larkin', 'Innkeeper', 'folk_innkeeper', 'larkwell', -15.2, -12, 0.8, { vendor: 'inn', inn: true }, 'Boots off, blades down, bowls up. If you\'re bleeding, bleed near the fire where I can see it.', 'The stew\'s been going since spring. Don\'t ask, just be glad it\'s hot.');
person('nell', 'Nell Barrowby', 'General Goods', 'folk_grocer', 'larkwell', -20.2, 7.2, EAST, { vendor: 'general' }, 'I take coin, tusks and teeth. Not your own, love, not yet.', 'Half this stock belonged to somebody. They\'d want it used.');
person('wren', 'Sister Wren', 'Herbalist', 'folk_priestess', 'larkwell', 20.4, 14.2, -2.4, { vendor: 'herbs' }, 'Drink all of it. The part that burns is the part that works.', 'The chapel\'s always open. The roof saw to that when it came down.');
person('pip', 'Pip', 'Nobody\'s Apprentice', 'folk_child', 'larkwell', -4.2, 6.2, 1.1, {}, 'When I\'m big I\'m going to be a bear. Nobody digs up a bear.', 'I counted the cobbles. I counted the people too. The cobbles are winning.');
// Outside the walls.
person('odo', 'Odo Brannock', 'Farmer', 'folk_farmer', 'goldmeadow', 4.5, -3, 2.4, {}, 'The wheat doesn\'t care who\'s buried under it. I keep telling myself that.');
person('marta', 'Marta Brannock', 'Farmer', 'folk_farmwife', 'goldmeadow', -4.2, 8.5, 2.2, {}, 'He talks to the scarecrow. Lately he waits for it to finish.');
person('jory', 'Jory Wick', 'Trapper', 'folk_trapper', 'southwood', 116 - AREAS.southwood.x + 2.6, 188 - AREAS.southwood.z - 1.6, 3.6, {}, 'Quiet. Hear that? No. Not a bird, not since the new moon.');
person('hesk', 'Old Hesk', 'Fisher', 'folk_fisher', 'stillmere', 172 - AREAS.stillmere.x + 2, 68 - AREAS.stillmere.z - 1.8, -2.2, { vendor: 'fish' }, 'Sixty years I\'ve taken from this lake. I suppose it was keeping count.');
person('dunn', 'Foreman Dunn', 'Candlepit Quarry', 'folk_miner', 'candlepit', -176 - AREAS.candlepit.x - 0.5, 56 - AREAS.candlepit.z + 2, 0.4, {}, 'Good stone down there. Good men in it.');
person('elsbeth', 'Warden Elsbeth', 'Keeper of the Wood', 'folk_warden', 'webwood', -180 - AREAS.webwood.x + 1.6, -56 - AREAS.webwood.z + 1.4, -0.5, {}, 'I knew every tree in there. Something\'s hung things on them.');
person('vane', 'Corporal Vane', 'Northwatch', 'folk_corporal', 'northwatch', 3.6, -2.4, -0.6, {}, 'Two dozen men, one road. We stopped digging single graves in October.');
person('silas', 'Silas Quick', 'Peddler', 'folk_peddler', 'northwatch', -6.4, 6.6, 1.4, { vendor: 'peddler' }, 'Everything on this cart fell off somebody. I never push.');
person('cassian', 'Brother Cassian', 'Keeper of the Barrows', 'folk_monk', 'barrowfield', 196 - AREAS.barrowfield.x + 1.2, -152 - AREAS.barrowfield.z + 2, 1.1, {}, 'I say the words every evening. Lately there\'s a pause after, like somebody\'s thinking it over.');
person('bram', 'Carter Bram', 'The Dawnhold Coach', 'folk_carter', 'dawnroad', 288 - AREAS.dawnroad.x + 3.4, 140 - AREAS.dawnroad.z + 3.4, -2.4, { coach: true }, 'Dawnhold and back, twice a week, if the road\'s still there. I don\'t take the horses past the third milestone after dark.');
void SOUTH;

export const VALE_PEOPLE: Readonly<Record<ValePersonId, PersonDef>> = Object.fromEntries(list.map((p) => [p.id, p])) as Record<ValePersonId, PersonDef>;
export const VALE_PERSON_IDS = list.map((p) => p.id as ValePersonId);
/** Who teaches this class in Larkwell. */
export const trainerOf = (c: ClassId): ValePersonId => VALE_PERSON_IDS.find((id) => VALE_PEOPLE[id].trainer === c)!;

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
