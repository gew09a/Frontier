import type { ClassId } from '../data/types.ts';

/** Messages about friends, about who is playing, and what one whispers to somebody. */

export const FRIENDS_MAX = 100;
/** So many requests in so many minutes, whether they found somebody or not. */
export const ASKS_MAX = 10, ASKS_MINUTES = 10;

/** `who`: see WireFriend. A name is that of a character, however it is written. */
export type FriendCommand =
  | { k: 'ask'; name: string }
  | { k: 'accept' | 'refuse' | 'withdraw' | 'remove' | 'unblock'; who: string }
  /** Somebody of my lists, or by the name of somebody who is playing. */
  | { k: 'block'; who?: string; name?: string }
  /** May strangers see me among those who are playing? */
  | { k: 'listed'; on: boolean }
  /** What my window shows: it is kept fresh for as long as that. null: it is shut. */
  | { k: 'look'; at: 'friends' | 'world' | null };

export type FriendClientMsg =
  | { t: 'friend'; cmd: FriendCommand }
  /** `to` null: the text begins with the name. Names may have spaces in them, and only the server knows who is here. */
  | { t: 'whisper'; to: string | null; text: string };

export interface WireKnown {
  /** Names the account in commands. Means nothing else, and to nobody else. */
  who: string;
  name: string; classId: ClassId; level: number;
}
/** With the character he plays now, or played last. */
export interface WireFriend extends WireKnown {
  /** Where he is. null: he is not here. */
  at: string | null;
  /** For how many seconds he has been gone. null: he is here, or nobody knows. */
  gone: number | null;
}
export interface WirePerson {
  name: string; classId: ClassId; level: number;
  /** The country. */
  at: string;
  /** What he is to me. */
  is: 'friend' | 'asked' | 'asks' | 'blocked' | null;
}

export type FriendServerMsg =
  /** Always whole: on entering, and after every change. */
  | { t: 'friends'; friends: WireFriend[]; /** Who would like to be my friend. */ asks: WireKnown[]; /** Whom I have asked. */ asked: WireKnown[]; blocked: WireKnown[]; listed: boolean; /** False where nothing is saved: there are no friends there. */ kept: boolean }
  /** Everybody else who is playing and does not mind being seen. Only while I look. */
  | { t: 'around'; people: WirePerson[] }
  /** The answer to a command. */
  | { t: 'friendWord'; ok: boolean; text: string }
  /** `out`: I have said it to them. */
  | { t: 'whisper'; name: string; text: string; out: boolean };
