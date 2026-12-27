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
  | { k: 'toPoint'; zone: ZoneId; x: number; z: number };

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
  | { t: 'devSelf'; god: boolean; oneBlow: boolean; unnoticed: boolean; unseen: boolean; speed: number; xp: number; people: boolean; /** Whom he watches: the pictures are taken from there. */ watching: { id: number; name: string } | null }
  | { t: 'devPeople'; people: DevPerson[] };
