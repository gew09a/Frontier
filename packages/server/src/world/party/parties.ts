import { CLASSES, INVITE_MS, PARTY_MAX, type ClassId, type PartyCommand, type ServerMsg, type WireMateTale, type WireVitals } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { World } from '../../sim/world.ts';
import type { KeptParty, LeftParty } from '../../db/parties.ts';
import { spoken } from '../../net/spoken.ts';
import { adoptCopies, resetCopies } from '../instances/copies.ts';
import { wayFor, type Way } from './marks.ts';
import { forgetSeekers, joinSeeker, seek, tendSeekers } from './seek.ts';

/**
 * Up to five people who play together. A party is a matter of characters, not of connections: whoever
 * drops out stays in it for a while and finds their place when they come back. Kept in memory, because
 * nobody's progress hangs on it. A server that says goodbye writes down who was with whom (db/parties.ts),
 * and the next one takes it from there; only one that is killed ends them.
 */
export interface Member {
  /** Character id, or `#entity` where nothing is saved. */
  who: string;
  name: string; classId: ClassId; level: number;
  /** Null while they are not in the world. */
  player: PlayerEntity | null;
  goneAt: number;
  /** Where they want to go. It goes with them when they leave. */
  way?: Way | null;
}
/** Replaced as a list, never mutated in place while others look at it: `version` goes up with every change. */
export interface Party { id: number; leader: string; members: Member[]; version: number }
interface Invite { party: Party | null; from: string; fromName: string; until: number }
export interface Parties {
  of: Map<string, Party>;
  /** By who was asked. One at a time. */
  invites: Map<string, Invite>;
  next: number;
  /** What `other` is to somebody who asks: `away`: he must not hear that they are here; `mute`: they have blocked him, and he must not hear that either (net/friends.ts). */
  manner(p: PlayerEntity, other: PlayerEntity, byName: boolean): 'away' | 'mute' | null;
}

/** Gone for this long, and the others go on without them. */
export const KEEP_PLACE_MS = 10 * 60_000;
/** Whoever leads and is gone for this long hands it on: without a leader nobody can ask anybody else to come along. */
const LEADS_ON_MS = 2 * 60_000;
const TELL_EVERY_TICKS = 5;

export const createParties = (): Parties => ({ of: new Map(), invites: new Map(), next: 1, manner: () => null });
export const whoIs = (p: PlayerEntity): string => p.characterId ?? `#${p.id}`;

/** `to` has blocked him: what he says goes everywhere else. Nor does `to` hear anybody in the moment before the list of whom he has blocked has come from the database. */
export const isMuted = (w: World, from: PlayerEntity, to: PlayerEntity): boolean => from !== to && w.parties.manner(from, to, false) !== null;

const tell = (p: PlayerEntity | null | undefined, msg: ServerMsg): void => { p?.outbox.push(msg); };
const note = (p: PlayerEntity | null | undefined, text: string, kind: 'info' | 'error' = 'info'): void => tell(p, { t: 'notice', text, kind });
const memberOf = (p: PlayerEntity): Member => ({ who: whoIs(p), name: p.name, classId: p.classId, level: p.level, player: p, goneAt: 0 });
const everyone = function* (w: World): Generator<PlayerEntity> { for (const z of w.zones.values()) yield* z.players.values(); };
const changed = (party: Party): void => { party.version++; };
const announce = (party: Party, text: string, but?: PlayerEntity): void => { for (const m of party.members) if (m.player && m.player !== but) tell(m.player, { t: 'chat', from: '', text, ch: 'party' }); };

/** To somebody whose door stands open (party/seek.ts): asked and answered in one. */
export function joinOpen(w: World, host: PlayerEntity, p: PlayerEntity): void {
  w.parties.invites.set(whoIs(p), { party: host.party, from: whoIs(host), fromName: host.name, until: w.now + INVITE_MS });
  accept(w, p);
}

export function partyCommand(w: World, p: PlayerEntity, cmd: PartyCommand): void {
  const me = whoIs(p), { party } = p, leads = !party || party.leader === me;
  switch (cmd.k) {
    case 'invite': return invite(w, p, cmd.name, cmd.id);
    case 'accept': return accept(w, p);
    case 'decline': {
      const i = w.parties.invites.get(me);
      if (!i) return;
      w.parties.invites.delete(me);
      tell(p, { t: 'partyInvite', from: null, until: 0 });
      note(online(w, i.from), `${p.name} would rather not.`);
      return;
    }
    case 'leave':
      if (!party) return note(p, 'You are not in a party.', 'error');
      return remove(w, party, me, `${p.name} has left the party.`);
    case 'kick': {
      if (!party || !leads) return note(p, 'Only the leader can do that.', 'error');
      const m = party.members.find((x) => x.who === cmd.who);
      if (m && m.who !== me) remove(w, party, m.who, `${m.name} has been removed from the party.`);
      return;
    }
    case 'lead': {
      if (!party || !leads) return note(p, 'Only the leader can do that.', 'error');
      const m = party.members.find((x) => x.who === cmd.who);
      if (!m || !m.player || m.who === me) return;
      party.leader = m.who;
      changed(party);
      announce(party, `${m.name} leads the party now.`);
      return;
    }
    case 'say': {
      const text = spoken(cmd.text);
      if (!party) return note(p, 'You are not in a party.', 'error');
      if (text) for (const m of party.members) if (m.player && !isMuted(w, p, m.player)) tell(m.player, { t: 'chat', from: p.name, text, ch: 'party' });
      return;
    }
    case 'seek': return seek(w, p, cmd.tale);
    case 'join': return joinSeeker(w, p, cmd.id);
    case 'reset': {
      if (!leads) return note(p, 'Only the leader can do that.', 'error');
      const r = resetCopies(w, p);
      return note(p, r === 'inside' ? 'Somebody is still inside.' : r === 'none' ? 'There is nothing to reset.' : 'Done. It will be as if you had never been there.', r === 'done' ? 'info' : 'error');
    }
  }
}

const online = (w: World, who: string): PlayerEntity | null => { for (const p of everyone(w)) if (whoIs(p) === who) return p; return null; };

function invite(w: World, p: PlayerEntity, name: string | undefined, id: number | undefined): void {
  const { party } = p, me = whoIs(p);
  if (party && party.leader !== me) return note(p, 'Only the leader can invite people.', 'error');
  if (party && party.members.length >= PARTY_MAX) return note(p, 'Your party is full.', 'error');
  const wanted = name?.normalize('NFKC').toLowerCase();
  let other: PlayerEntity | null = null;
  for (const o of everyone(w)) if (id !== undefined ? o.id === id : o.name.toLowerCase() === wanted) { other = o; break; }
  const manner = other && other !== p ? w.parties.manner(p, other, id === undefined) : null;
  if (!other || manner === 'away') return note(p, name ? `Nobody called ${name} is here at the moment.` : 'There is nobody there.', 'error');
  if (other === p) return note(p, 'You are in good company already.', 'error');
  if (other.party) return note(p, other.party === party ? `${other.name} is with you already.` : `${other.name} is in a party.`, 'error');
  // One nobody sees, under a name of its own: whoever is blocked hears what he would hear if they just did not answer.
  const theirs = whoIs(other), unseen = `${theirs}|${me}`, isOpen = (key: string): boolean => (w.parties.invites.get(key)?.until ?? 0) > w.now;
  if (isOpen(theirs) || isOpen(unseen)) return note(p, `${other.name} has been asked by somebody else just now.`, 'error');
  w.parties.invites.set(manner === 'mute' ? unseen : theirs, { party, from: me, fromName: p.name, until: w.now + INVITE_MS });
  if (manner !== 'mute') tell(other, { t: 'partyInvite', from: p.name, until: w.now + INVITE_MS });
  note(p, `You have asked ${other.name} to join you.`);
}

function accept(w: World, p: PlayerEntity): void {
  const me = whoIs(p), i = w.parties.invites.get(me);
  w.parties.invites.delete(me);
  tell(p, { t: 'partyInvite', from: null, until: 0 });
  if (!i || i.until <= w.now) return note(p, 'That invitation is no longer open.', 'error');
  if (p.party) return note(p, 'You are in a party already.', 'error');
  const host = online(w, i.from);
  // The one who asked may have joined somebody else, or left, in the meantime.
  let party = w.parties.of.get(i.from) ?? null;
  if (party ? party.leader !== i.from && party !== i.party : !host) return note(p, `${i.fromName} is gone.`, 'error');
  if (party && party.members.length >= PARTY_MAX) return note(p, 'That party is full by now.', 'error');
  if (!party) {
    party = { id: w.parties.next++, leader: i.from, members: [memberOf(host!)], version: 0 };
    host!.party = party;
    w.parties.of.set(i.from, party);
    adoptCopies(w, party, i.from);
  }
  party.members = [...party.members, memberOf(p)];
  p.party = party;
  w.parties.of.set(me, party);
  changed(party);
  announce(party, `${p.name} has joined the party.`);
}

function remove(w: World, party: Party, who: string, text: string): void {
  const m = party.members.find((x) => x.who === who);
  if (!m) return;
  announce(party, text);
  party.members = party.members.filter((x) => x !== m);
  w.parties.of.delete(who);
  if (m.player) { m.player.party = null; tell(m.player, { t: 'party', party: null }); }
  if (party.leader === who) party.leader = (party.members.find((x) => x.player) ?? party.members[0])?.who ?? '';
  changed(party);
  // One alone is no party.
  if (party.members.length === 1) {
    const last = party.members[0]!;
    announce(party, 'The party is over.');
    party.members = [];
    w.parties.of.delete(last.who);
    if (last.player) { last.player.party = null; tell(last.player, { t: 'party', party: null }); }
    party.leader = last.who;
  }
}

/** Somebody enters the world, or comes back to it: they find their place. */
export function rejoinParty(w: World, p: PlayerEntity): void {
  const party = w.parties.of.get(whoIs(p)), m = party?.members.find((x) => x.who === whoIs(p));
  if (!party || !m) return;
  m.player = p;
  m.goneAt = 0;
  p.party = party;
  changed(party);
}

/** Somebody has left the world for good, or for now. */
export function leaveWorldParty(w: World, p: PlayerEntity): void {
  const who = whoIs(p), { party } = p;
  w.parties.invites.delete(who);
  if (!party) return;
  p.party = null;
  // Without a character id nobody can come back.
  if (p.characterId === null) { party.members.find((m) => m.who === who)!.player = null; return remove(w, party, who, `${p.name} is gone.`); }
  const m = party.members.find((x) => x.who === who);
  if (!m) return;
  m.player = null;
  m.goneAt = w.now;
  changed(party);
}

/** Those that a goodbye must not end, for whoever writes them down. Without a character id nobody can come back. */
export function partiesNow(w: World): LeftParty[] {
  const saved = (who: string): boolean => !who.startsWith('#');
  return [...new Set(w.parties.of.values())].map((p) => ({ leader: p.leader, members: p.members.map((m) => m.who).filter(saved) })).filter((p) => p.members.length > 1);
}
/** As if everybody's line had dropped, as long ago as the last server has been gone. */
export function resumeParties(w: World, kept: readonly KeptParty[]): void {
  for (const { leader, members, leftMs } of kept) {
    const party: Party = { id: w.parties.next++, leader, version: 0, members: members.map((m): Member => ({ ...m, player: null, goneAt: w.now - KEEP_PLACE_MS + Math.min(KEEP_PLACE_MS, leftMs) })) };
    for (const m of members) w.parties.of.set(m.who, party);
  }
}

/** What each client was last told. */
const told = new WeakMap<PlayerEntity, { party: Party | null; version: number; zones: string; tales: string }>();
const NO_TALES = '[]';
/** The client starts from nothing. */
export const forgetParty = (p: PlayerEntity): void => { told.delete(p); forgetSeekers(p); };

/** Between ticks: who is where and how they are doing. */
export function tendParties(w: World): void {
  for (const [who, i] of w.parties.invites) if (i.until <= w.now) { w.parties.invites.delete(who); tell(online(w, who), { t: 'partyInvite', from: null, until: 0 }); }
  tendSeekers(w);
  if (w.parties.of.size === 0) return;
  const seen = new Set<Party>();
  for (const party of w.parties.of.values()) {
    if (seen.has(party)) continue;
    seen.add(party);
    for (const m of [...party.members]) {
      if (m.player) { if (m.level !== m.player.level) { m.level = m.player.level; changed(party); } } else if (w.now - m.goneAt > KEEP_PLACE_MS) remove(w, party, m.who, `${m.name} has been away for too long.`);
    }
    const first = party.members.find((m) => m.who === party.leader), next = first && !first.player && w.now - first.goneAt > LEADS_ON_MS ? party.members.find((m) => m.player) : undefined;
    if (next) { party.leader = next.who; changed(party); announce(party, `${next.name} leads the party now.`); }
    const zones = party.members.map((m) => m.player?.zoneKey ?? '-').join(), vitals = w.tick % TELL_EVERY_TICKS === 0;
    let v: WireVitals[] | null = null;
    for (const m of party.members) {
      const p = m.player;
      if (!p) continue;
      const last = told.get(p);
      if (last?.party !== party || last.version !== party.version || last.zones !== zones) {
        told.set(p, { party, version: party.version, zones, tales: last?.party === party ? last.tales : NO_TALES });
        tell(p, { t: 'party', party: { leader: party.leader, me: m.who, members: party.members.map((o) => ({ who: o.who, id: o.player?.id ?? null, name: o.name, classId: o.classId, level: o.level, zone: o.player?.zoneId ?? null, here: o.player?.zoneKey === p.zoneKey, ...wayFor(o, p) })) } });
      }
      // Also with every new roster: who has gone to another land has a new place with it. The old one, read on the new map, would be somewhere he has never been.
      if (vitals || told.get(p) !== last) tell(p, { t: 'partyVitals', v: v ??= party.members.flatMap((o) => (o.player ? [vitalsOf(o.player)] : [])) });
      if (vitals) {
        const tales = talesBeside(party, m, p), text = JSON.stringify(tales), now = told.get(p)!;
        if (text !== now.tales) { now.tales = text; tell(p, { t: 'partyTales', tales }); }
      }
    }
  }
}

/** What the others have in hand of all that he has in hand himself. */
const talesBeside = (party: Party, me: Member, p: PlayerEntity): WireMateTale[] => party.members.flatMap((o) => (o === me || !o.player ? [] : o.player.tales.active.filter((t) => p.tales.active.some((q) => q.id === t.id)).map((t): WireMateTale => ({ who: o.who, id: t.id, parts: t.parts }))));

const round = (n: number): number => Math.round(n * 10) / 10;
function vitalsOf(p: PlayerEntity): WireVitals {
  return [p.id, p.state === 'dead' ? 0 : Math.max(1, Math.round(p.hp)), Math.round(p.stats.maxHp), Math.floor(p.self.res), p.self.mres || CLASSES[p.classId].resource.max, round(p.move.x), round(p.move.z), p.state === 'dead' ? 1 : 0];
}
