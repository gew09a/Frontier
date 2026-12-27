import type { DungeonId } from '../dungeons/index.ts';
import type { WireTurn } from '../dungeons/turns.ts';
import type { ClassId } from '../data/types.ts';
import type { ZoneId } from '../zones.ts';

/** Messages about parties and private dungeons. */

/** Up to this many, the leader included. */
export const PARTY_MAX = 5;
/** An invitation nobody answers is off the table after this. */
export const INVITE_MS = 60_000;

export type PartyCommand =
  /** By name, or by entity id for somebody one can see. */
  | { k: 'invite'; name?: string; id?: number }
  | { k: 'accept' }
  | { k: 'decline' }
  | { k: 'leave' }
  /** Leader only. `who`: see WireMember. */
  | { k: 'kick'; who: string }
  | { k: 'lead'; who: string }
  | { k: 'say'; text: string }
  /** Leader only, or anybody without a party: forget the copies nobody is in, so that the next visit begins anew. */
  | { k: 'reset' };

export type PartyClientMsg = { t: 'party'; cmd: PartyCommand };

export interface WireMember {
  /** Names the member in commands. Means nothing else. */
  who: string;
  /** Entity id, null while the line is down. */
  id: number | null;
  name: string;
  classId: ClassId;
  level: number;
  zone: ZoneId | null;
  /** In the same zone as the one who is told, and the same copy of it. */
  here: boolean;
}
export interface WireParty { leader: string; /** Which of them is me. */ me: string; members: WireMember[] }

/** [entity id, health, full health, resource, full resource, x, z, dead ? 1 : 0] */
export type WireVitals = readonly [number, number, number, number, number, number, number, 0 | 1];

/** One pool: its surface runs from `from` to `to` between two server times. */
export interface WirePool { from: number; to: number; start: number; end: number; /** A flood is coming: from when, and when it strikes. Whoever has wet feet then is hit. */ alarm?: readonly [from: number, strikes: number] }
export type BossState = 'up' | 'fight' | 'down';

/** Everything in a dungeon that changes. Always sent whole: it is small, and rare. */
export interface WireDungeon {
  id: DungeonId;
  /** How many people the enemies are measured for. */
  size: number;
  /** Server times. `endedAt`: when the last boss fell. */
  startedAt: number; endedAt: number | null;
  /** Gates that stand open. Both sides build their colliders from this list. */
  open: string[];
  pools: Record<string, WirePool>;
  /** Floors that turn, or are about to. */
  turning?: Record<string, WireTurn>;
  /** Levers thrown, and chests this player has emptied. */
  used: string[];
  bosses: Record<string, BossState>;
  /** Where the dead wake up. */
  checkpoint: string;
}

export type PartyServerMsg =
  /** null: you are on your own. */
  | { t: 'party'; party: WireParty | null }
  /** null: withdrawn, answered or too late. */
  | { t: 'partyInvite'; from: string | null; until: number }
  /** A few times a second, for everybody who is online. */
  | { t: 'partyVitals'; v: WireVitals[] }
  /** On entering a dungeon and after every change. null: outside. */
  | { t: 'dungeon'; state: WireDungeon | null };

export type PartyDevCommand =
  /** Into a dungeon, wherever one stands. */
  | { k: 'dungeon'; id: DungeonId }
  /** Inside one: to a room, with everything on the way done. */
  | { k: 'dungeonAt'; room: string; /** Bosses before that are down and their doors open. */ clear?: boolean };
