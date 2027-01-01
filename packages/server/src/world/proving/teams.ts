import type { PlayerEntity } from '../../sim/entities.ts';
import type { World } from '../../sim/world.ts';
import { whoIs, type Party } from '../party/parties.ts';

/** Whoever fights on one side is one party without anybody asking: so he has the others in his frames, and whoever mends can reach them by F2 to F5. Silent, because it happens with every change. */
export function disband(w: World, people: Iterable<PlayerEntity>): void {
  for (const p of people) {
    const { party } = p;
    if (!party) continue;
    for (const m of party.members) { w.parties.of.delete(m.who); if (m.player) { m.player.party = null; m.player.outbox.push({ t: 'party', party: null }); } }
    party.members = [];
  }
}
export function band(w: World, people: readonly PlayerEntity[]): void {
  disband(w, people);
  if (people.length < 2) return;
  const party: Party = { id: w.parties.next++, leader: whoIs(people[0]!), version: 0, members: people.map((p) => ({ who: whoIs(p), name: p.name, classId: p.classId, level: p.level, player: p, goneAt: 0 })) };
  for (const p of people) { p.party = party; w.parties.of.set(whoIs(p), party); }
}
