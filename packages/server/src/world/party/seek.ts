import { PARTY_MAX, SEEK, TALES, type ServerMsg, type WireSeeker } from '@frontier/shared';
import { forHowMany } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { World } from '../../sim/world.ts';
import { isMuted, joinOpen, whoIs } from './parties.ts';

/**
 * Who is looking for company, and what for. A war one cannot win alone needs a way to those who are after the same place: whoever looks stands in everybody's
 * log and can be joined without being asked again. Kept in memory, one thing each, and only somebody who can take people in: alone, or leading his party.
 */
interface Seeker { p: PlayerEntity; tale: string; until: number }
const seekers = new WeakMap<World, Map<string, Seeker>>();
const calledAt = new WeakMap<PlayerEntity, number>();
const told = new WeakMap<PlayerEntity, string>();
const EVERY_TICKS = 20, NOBODY = '[]';

const of = (w: World): Map<string, Seeker> => { let m = seekers.get(w); if (!m) seekers.set(w, m = new Map()); return m; };
const people = function* (w: World): Generator<PlayerEntity> { for (const z of w.zones.values()) yield* z.players.values(); };
const tell = (p: PlayerEntity, msg: ServerMsg): void => { p.outbox.push(msg); };
const note = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'info'): void => tell(p, { t: 'notice', text, kind });
const mayTake = (p: PlayerEntity): boolean => !p.party || p.party.leader === whoIs(p);
/** One of them has blocked the other: neither sees the other look, and neither can come to the other. */
const apart = (w: World, a: PlayerEntity, b: PlayerEntity): boolean => isMuted(w, a, b) || isMuted(w, b, a);
const withHim = (p: PlayerEntity): number => p.party?.members.length ?? 1;

/** `tale`: something of mine that is made for more than one. Null: no more. */
export function seek(w: World, p: PlayerEntity, tale: string | null): void {
  const all = of(w), me = whoIs(p);
  if (tale === null) { if (all.delete(me)) tellSeekers(w); return; }
  const d = TALES[tale], many = d?.front ? forHowMany(d.group) : null;
  if (!d || !many || !p.tales.active.some((t) => t.id === tale)) return note(p, 'You don\'t need a group for this quest.', 'error');
  if (!mayTake(p)) return note(p, 'Only the party leader can look for others.', 'error');
  all.set(me, { p, tale, until: w.now + SEEK.forMs });
  tellSeekers(w);
  if (w.now < (calledAt.get(p) ?? -Infinity) + SEEK.callMs) return;
  calledAt.set(p, w.now);
  for (const o of people(w)) if (o !== p && !apart(w, p, o)) tell(o, { t: 'chat', from: '', text: `${p.name} is looking for players: ${d.name}. ${many}. Join from the quest log (L).`, ch: 'system' });
}

/** To somebody who is looking: he has said yes to everybody already. */
export function joinSeeker(w: World, p: PlayerEntity, id: number): void {
  const s = [...of(w).values()].find((x) => x.p.id === id);
  if (!s || s.p === p || apart(w, p, s.p) || !mayTake(s.p)) return note(p, 'This group no longer exists.', 'error');
  if (p.party) return note(p, p.party === s.p.party ? 'You are already in the same party.' : 'You are already in a party. Leave it first.', 'error');
  if (withHim(s.p) >= PARTY_MAX) return note(p, 'This party is full. You can still go there and take part.', 'error');
  joinOpen(w, s.p, p); of(w).delete(whoIs(p));
  tellSeekers(w);
}

/** What somebody is told. Whoever is blocked does not learn why the list is short. */
const listFor = (w: World, p: PlayerEntity): WireSeeker[] => [...of(w).values()].filter((s) => s.p === p || !apart(w, p, s.p)).map((s) => ({ id: s.p.id, name: s.p.name, classId: s.p.classId, tale: s.tale, us: withHim(s.p) }));
function tellSeekers(w: World): void {
  const some = of(w).size > 0;
  for (const p of people(w)) { const list = some ? listFor(w, p) : [], text = JSON.stringify(list); if (text !== (told.get(p) ?? NOBODY)) { told.set(p, text); tell(p, { t: 'seekers', list }); } }
}
/** The client starts from nothing. */
export const forgetSeekers = (p: PlayerEntity): void => { told.delete(p); };

/** Between ticks: whoever has gone, has it behind him or has looked long enough is not looking any more. */
export function tendSeekers(w: World): void {
  if (w.tick % EVERY_TICKS !== 0) return;
  const all = seekers.get(w);
  if (!all) return;
  if (all.size) { const here = new Set(people(w)); for (const [who, s] of all) if (w.now >= s.until || !here.has(s.p) || !mayTake(s.p) || !s.p.tales.active.some((t) => t.id === s.tale)) all.delete(who); }
  tellSeekers(w);
}
