import type { DungeonId } from '../dungeons/index.ts';
import type { WireTurn } from '../dungeons/turns.ts';
import type { WireClock } from '../dungeons/clocks.ts';
import type { WireLift } from '../dungeons/lifts.ts';
import type { WireRide } from '../dungeons/rides.ts';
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
  /** Second world: who else is after what I have in hand? `tale` null: I am not looking any more. And to somebody who is looking, by entity id. */
  | { k: 'seek'; tale: string | null }
  | { k: 'join'; id: number }
  /** Leader only, or anybody without a party: forget the copies nobody is in, so that the next visit begins anew. */
  | { k: 'reset' };

/** For how long one goes on looking for others, and how often the call goes out to everybody. */
export const SEEK = { forMs: 30 * 60_000, callMs: 120_000 } as const;
/** Somebody who is looking. `id`: his entity; `us`: so many he has with him, himself included. */
export interface WireSeeker { id: number; name: string; classId: ClassId; tale: string; us: number }

/** How long everybody sees where somebody has pointed. */
export const PING_MS = 8000;
/** A place on the map as one sees it, for my party only. `zone`: which map I was looking at; whoever has gone on to another land meanwhile meant a place that is not there. */
export type MarkCommand =
  /** Look here, now. */
  | { k: 'ping'; zone: ZoneId; x: number; z: number }
  /** This is where we are going. One for each member; it stays until they move it or take it away. */
  | { k: 'way'; zone: ZoneId; x: number; z: number }
  | { k: 'unway' };

/** `partyMark` is a message of its own, so that it has a limit of its own: it rings in the ears of four others. */
export type PartyClientMsg = { t: 'party'; cmd: PartyCommand } | { t: 'partyMark'; cmd: MarkCommand };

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
  /** Where they want to go, if they have said so. Left out as well when it lies in a copy of a dungeon the one who is told is not in. */
  way?: { zone: ZoneId; x: number; z: number };
}
/** How far one of the others is with something I have in my log as well: what is gathered counts for each alone. `who`: see WireMember. */
export interface WireMateTale { who: string; id: string; parts: readonly number[] }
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
  /** When each clock's round began (dungeons/clocks.ts). */
  clocks?: Record<string, WireClock>;
  /** Floors that go up and down, where acts send them (dungeons/lifts.ts). */
  lifts?: Record<string, WireLift>;
  /** Who is being carried where, by entity id. */
  riders?: Record<number, WireRide>;
  /** Winds that have died down for good (WindDef.until). */
  quiet?: string[];
  /** Nobody notices this player for as long as he keeps still. */
  hidden?: true;
  /** Everybody of whom that holds, by entity id, where it can be seen of him (HidingDef.look). */
  covered?: number[];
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
  /** Everybody who is looking for company, always the whole list. */
  | { t: 'seekers'; list: readonly WireSeeker[] }
  /** A few times a second, for everybody who is online. */
  | { t: 'partyVitals'; v: WireVitals[] }
  /** Whenever one of us has got on with something that others of us have to do too. Always all of it. */
  | { t: 'partyTales'; tales: readonly WireMateTale[] }
  /** Somebody else points at a place in the land I am in. `who`: see WireMember. */
  | { t: 'partyPing'; who: string; x: number; z: number }
  /** On entering a dungeon and after every change. null: outside. */
  | { t: 'dungeon'; state: WireDungeon | null };

export type PartyDevCommand =
  /** Into a dungeon, wherever one stands. */
  | { k: 'dungeon'; id: DungeonId }
  /** Inside one: to a room, with everything on the way done. */
  | { k: 'dungeonAt'; room: string; /** Bosses before that are down and their doors open. */ clear?: boolean };
