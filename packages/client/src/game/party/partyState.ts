import { PING_MS, trueX } from '@frontier/shared';
import type { ClassId, PartyServerMsg, WireParty, WireVitals, ZoneId } from '@frontier/shared';

/** What this client knows about its party: who, and how they are doing right now. */
export interface PartyMemberView {
  readonly who: string;
  readonly name: string;
  readonly classId: ClassId;
  readonly level: number;
  /** Entity id, null while their line is down. Only entities that are `here` and near are also in state.entities. */
  readonly id: number | null;
  readonly zone: ZoneId | null;
  /** In my zone, and in the same copy of it. */
  readonly here: boolean;
  readonly isMe: boolean;
  readonly leads: boolean;
  /** Mutable on purpose: they change a few times a second, and whoever draws them asks every frame anyway. */
  hp: number; maxHp: number; res: number; maxRes: number;
  x: number; z: number;
  dead: boolean;
  /** Where they want us to go. Mine is changed here before the server has said so. */
  way?: { readonly zone: ZoneId; readonly x: number; readonly z: number } | undefined;
}
/** Somebody has pointed at a place in the land I am in. `at`: performance.now() of that moment. */
export interface PingView { readonly who: string; readonly x: number; readonly z: number; readonly at: number }
/** One for each of us: whoever points again no longer means the old place. */
export const pinged = (pings: readonly PingView[], one: PingView): readonly PingView[] => [...pings.filter((p) => p.who !== one.who && one.at - p.at < PING_MS), one];
/** A new object whenever somebody comes, goes, moves to another zone or takes the lead. Me first, then in the order they joined. */
export interface PartyView { readonly members: readonly PartyMemberView[]; readonly leading: boolean }
export interface InviteView { readonly from: string; readonly until: number }

const apply = (m: PartyMemberView, v: WireVitals): void => { [, m.hp, m.maxHp, m.res, m.maxRes, m.x, m.z] = v; m.x = trueX(m.x); m.dead = v[7] === 1; };

export function partyView(wire: WireParty | null, old: PartyView | null, last: readonly WireVitals[]): PartyView | null {
  if (!wire) return null;
  const members = wire.members.map((m): PartyMemberView => {
    const was = old?.members.find((o) => o.who === m.who), v: PartyMemberView = {
      ...m, isMe: m.who === wire.me, leads: m.who === wire.leader, hp: was?.hp ?? 1, maxHp: was?.maxHp ?? 1, res: was?.res ?? 0, maxRes: was?.maxRes ?? 1, x: was?.x ?? 0, z: was?.z ?? 0, dead: was?.dead ?? false,
    }, now = last.find((x) => x[0] === m.id);
    if (now) apply(v, now);
    return v;
  });
  return { members: [...members.filter((m) => m.isMe), ...members.filter((m) => !m.isMe)], leading: wire.leader === wire.me };
}

export function applyVitals(party: PartyView | null, msg: Extract<PartyServerMsg, { t: 'partyVitals' }>): void {
  for (const m of party?.members ?? []) { const v = msg.v.find((x) => x[0] === m.id); if (v) apply(m, v); }
}

/** What somebody typed into the chat, if it is a command. Null: it is something to say. */
export type Slash =
  | { k: 'party'; cmd: import('@frontier/shared').PartyCommand }
  | { k: 'dungeon'; id: string } | { k: 'room'; room: string; clear: boolean }
  | { k: 'whisper'; text: string } | { k: 'reply'; text: string } | { k: 'friend'; cmd: import('@frontier/shared').FriendCommand }
  | { k: 'trade'; name: string }
  /** Whom I have blocked only my own list knows (WireKnown.who). */
  | { k: 'unblock'; name: string }
  | { k: 'help' } | { k: 'unknown'; word: string };
export function slashOf(text: string): Slash | null {
  const m = /^\/(\S+)\s*(.*)$/.exec(text.trim());
  if (!m) return null;
  const word = m[1]!.toLowerCase(), rest = m[2]!.trim();
  switch (word) {
    case 'invite': case 'inv': case 'i': return rest ? { k: 'party', cmd: { k: 'invite', name: rest } } : { k: 'help' };
    case 'p': case 'party': return rest ? { k: 'party', cmd: { k: 'say', text: rest } } : { k: 'help' };
    case 'accept': case 'join': return { k: 'party', cmd: { k: 'accept' } };
    case 'decline': return { k: 'party', cmd: { k: 'decline' } };
    case 'leave': return { k: 'party', cmd: { k: 'leave' } };
    case 'w': case 'whisper': case 'tell': case 'msg': return rest ? { k: 'whisper', text: rest } : { k: 'help' };
    case 'r': case 'reply': return { k: 'reply', text: rest };
    case 'friend': return rest ? { k: 'friend', cmd: { k: 'ask', name: rest.slice(0, 32) } } : { k: 'help' };
    case 'block': return rest ? { k: 'friend', cmd: { k: 'block', name: rest.slice(0, 32) } } : { k: 'help' };
    case 'unblock': return rest ? { k: 'unblock', name: rest.slice(0, 32) } : { k: 'help' };
    case 'trade': return { k: 'trade', name: rest.slice(0, 32) };
    case 'reset': return { k: 'party', cmd: { k: 'reset' } };
    case 'dungeon': return { k: 'dungeon', id: rest };
    case 'room': return { k: 'room', room: rest.split(/\s+/)[0] ?? '', clear: /\bclear\b/.test(rest) };
    case 'help': case '?': return { k: 'help' };
    default: return { k: 'unknown', word };
  }
}
export const SLASH_HELP = 'To one: /w name text, /r text. Friends: /friend name, /block name, /unblock name. Things: /trade name. Party: /invite name, /p text, /accept, /decline, /leave, /reset';
