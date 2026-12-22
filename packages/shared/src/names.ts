import { ENEMIES } from './data/enemies.ts';
import { NODES } from './data/nodes.ts';

/**
 * Names nobody may take, because players believe what they are told by them: people and places of
 * the world, the senders of news, and whoever runs the server.
 */

/** Everyone who stands in a town or speaks in the chat. server/test/names.test.ts compares this with the running world. */
const WORLD_VOICES = [
  'Town Crier', 'Crier', 'Rumor', 'Rumour', 'Elder', 'Elder Maren', 'Miller Tobin', 'Reeve Isolde', 'Warden Hask', 'Captain Brea', 'Ferrywoman Oda', 'Scout Ferrin', 'Old Corvane',
  'Town Guard', 'Guard', 'Trader', 'Merchant', 'Villager', 'Storehouse', 'Supply Crate', 'Waystone', 'Cinder Throne', 'Ashen Legion', 'Frontier', 'You', 'Player', 'Everyone', 'Nobody',
];
/** Reserved as any word of a name: "GM Tom" is as bad as "GM". */
const STAFF = ['gm', 'dm', 'admin', 'administrator', 'moderator', 'mod', 'system', 'server', 'support', 'staff', 'developer', 'dev', 'official', 'gamemaster', 'dungeonmaster'];

/** Letters that look like a Latin one, in small letters: Cyrillic, Greek, and Latin ones with a stroke. Accents are gone by then. */
const TWINS: Readonly<Record<string, string>> = Object.fromEntries(Object.entries({
  a: 'аα', b: 'вβ', c: 'сϲ', d: 'ԁđ', e: 'еεє', g: 'ԍ', h: 'һнη', i: 'іιı', j: 'ј', k: 'кκ', l: 'łӏ', m: 'мμ', n: 'пν', o: 'оοσø', p: 'рρ', r: 'г', s: 'ѕ', t: 'тτ', u: 'ц', w: 'ωш', x: 'хχ', y: 'уυγ', z: 'ζ',
}).flatMap(([latin, twins]) => [...twins].map((t) => [t, latin])));

/** What a name looks like at a glance: no case, accents, spaces or punctuation, and one letter for all that are easily confused. */
export function lookOf(name: string): string {
  const plain = name.normalize('NFKD').toLowerCase().replace(/[^\p{L}]/gu, '');
  return [...plain].map((c) => TWINS[c] ?? c).join('').replaceAll('l', 'i').replaceAll('rn', 'm').replaceAll('vv', 'w');
}

const taken = new Set([...WORLD_VOICES, ...STAFF, ...Object.values(ENEMIES).map((e) => e.name), ...Object.values(NODES).map((n) => n.name)].map(lookOf));
const titles = new Set(STAFF.map(lookOf));
/** "GMTom" and "TomGM" are two words as well. */
const words = (name: string): string[] => name.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2').split(/[^\p{L}\p{M}]+/u);

export const isReservedName = (name: string): boolean => taken.has(lookOf(name)) || words(name).some((w) => titles.has(lookOf(w)));
