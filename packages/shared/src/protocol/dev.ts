import type { ClassId } from '../data/types.ts';
import type { ZoneId } from '../zones.ts';

/**
 * The desk of the one who runs the game (server/src/dev/desk.ts). Only his client is ever told that there is one: to everybody
 * else none of these messages goes out, and none of these commands is answered.
 */

/** What he can switch on for himself. All of it is over when he leaves. `god`, `speed` and `xp` have commands of their own. */
export type OwnSwitch = /** One blow, and whatever he fights is down. */ 'oneBlow' | /** Enemies do not notice him. */ 'unnoticed' | /** Players do not see him. */ 'unseen';

export type OwnerDevCommand =
  | { k: 'self'; what: OwnSwitch; on: boolean }
  /** Everybody who is playing, about once a second, until he turns it off. */
  | { k: 'people'; on: boolean }
  /** `id`: entity id, as in DevPerson. */
  | { k: 'person'; do: 'goto' | 'bring' | 'watch' | 'heal' | 'free' | 'kick'; id: number }
  /** 0: may write again. */
  | { k: 'mute'; id: number; minutes: number }
  /** Back to where he was before he began to watch. */
  | { k: 'unwatch' }
  /** To a point of a map. */
  | { k: 'toPoint'; zone: ZoneId; x: number; z: number }
  /** A quest as if I had never had it. */
  | { k: 'untale'; id: string }
  // From here on it is felt by everybody.
  /** Enemies before me, by their id. */
  | { k: 'spawn'; id: string; n: number; level?: number }
  /** This one goes, without a fight. Without `id`: all I have called. */
  | { k: 'remove'; id?: number }
  /** The dungeon I am in begins anew, for everybody in it. */
  | { k: 'resetDungeon' }
  /** The hour (0 to 24) and the weather over everybody. Neither of the two: both are given back. */
  | { k: 'sky'; hour?: number; weather?: 'rain' | 'clear' | 'own' }
  /** To everybody who is playing. */
  | { k: 'announce'; text: string }
  // And this is only looked at.
  | { k: 'health' }
  /** What players have written to the developer in the last days. */
  | { k: 'letters'; days: number }
  /** Every account there is, a page at a time. `q`: part of the name of the account or of one of its characters. `again`: the same question once more, by itself. */
  | ({ k: 'accounts'; again?: true } & AccountQuestion);

export const ACCOUNT_SORTS = ['last', 'created', 'played', 'level'] as const, ACCOUNT_FILTERS = ['all', 'now', 'day', 'week', 'never'] as const;
export type AccountSort = /** Who is here, then who was here last. */ (typeof ACCOUNT_SORTS)[number];
export type AccountFilter = /** `never`: made, and never came into the world. */ (typeof ACCOUNT_FILTERS)[number];
export interface AccountQuestion { q: string; sort: AccountSort; filter: AccountFilter; /** From 0. */ page: number }
export const ACCOUNTS_A_PAGE = 100;

export type HeldWeather = 'rain' | 'clear' | null;
export interface DevHealth {
  players: number; /** Seconds since the server began. */ since: number;
  /** ms for one step of the world; there are 50 for each. */
  step: { mean: number; p95: number; max: number };
  /** In a sentence: is it the game or the machine? */
  says: string;
  /** Megabytes in use, set aside, and the whole process. */
  heap: number; room: number; whole: number;
  /** Characters whose last state is not in the database yet. Null: nothing is saved here. */
  unsaved: number | null;
}
/** Written by players. To be read, and nothing else: nothing acts on it. */
export interface DevLetter { at: string; kind: string; name: string | null; level: number | null; where: string | null; text: string }

/** `at`: where he is, or was when he was last saved; null: nobody knows. `gone`: deleted by whoever it belonged to. `fresh`: never entered the world. */
export interface DevAccountCharacter { name: string; classId: ClassId; level: number; at: string | null; gone: boolean; fresh: boolean; /** Is being played. */ on: boolean }
/** What the one who runs the game sees of an account: no id, no address, nothing one could log in with. Times are ms since 1970. */
export interface DevAccount {
  name: string; created: number;
  /** In the world, that is; null: never. */
  last: number | null;
  /** Entity id of the character that is being played, as in DevPerson. */
  here: number | null;
  /** It is his own. */
  me: boolean;
  /** Seconds played, as far as they have been counted. */
  played: number;
  characters: DevAccountCharacter[];
  /** So many more characters than are listed. */
  more: number;
}
export interface DevAccounts {
  /** Of all accounts, whatever was asked for: how many there are, are here, were here in the last 24 hours and 7 days, never came in, and were made in the last 7 days. */
  counts: { all: number; now: number; day: number; week: number; never: number; made: number };
  /** How many fit the question, and those on this page of it. */
  hits: number; rows: DevAccount[];
  /** Since when time played is counted. */
  since: number | null;
}

/** Minutes somebody can be kept from writing in one go. */
export const MUTE_MAX_MIN = 1440;

/** Somebody who is playing. No account, no address: what a player shows, and where he is. */
export interface DevPerson {
  /** Entity id. */
  id: number;
  name: string; classId: ClassId; level: number;
  zone: ZoneId;
  /** In the same zone as the one who is told, and the same copy of it. */
  here: boolean;
  x: number; z: number;
  /** In words. */
  at: string;
  /** Seconds since he came. */
  since: number;
  /** Round trip in ms. */
  ping: number;
  dead: boolean;
  /** Minutes for which he cannot write any more. 0: he can. */
  muted: number;
}

export type OwnerServerMsg =
  /** What he has switched on. On entering, and after every change: this is what tells his client that there is a desk. */
  | { t: 'devSelf'; god: boolean; oneBlow: boolean; unnoticed: boolean; unseen: boolean; speed: number; xp: number; people: boolean; /** Enemies I have called that are still about. */ called: number; /** Whom he watches: the pictures are taken from there. */ watching: { id: number; name: string } | null }
  | { t: 'devPeople'; people: DevPerson[] }
  | { t: 'devHealth'; health: DevHealth }
  | { t: 'devLetters'; letters: DevLetter[] }
  /** Null: the database is slow, or away. With the question it answers. */
  | { t: 'devAccounts'; to: AccountQuestion; list: DevAccounts | null }
  /** To everybody: the clock on the server's wall has been set, or the weather is held. `held`: it is not as it would be by itself. */
  | { t: 'sky'; wall: number; weather: HeldWeather; held: boolean };
