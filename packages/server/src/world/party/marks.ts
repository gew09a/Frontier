import { isDungeon, type MarkCommand, type WireMember, type ZoneId } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import { zoneOf, type World } from '../../sim/world.ts';
import { isMuted, type Member } from './parties.ts';

/** `key`: which copy of a dungeon it lies in. */
export interface Way { zone: ZoneId; key: string; x: number; z: number }

const round = (n: number): number => Math.round(n * 10) / 10;

/**
 * Somebody shows their party a place on the map: for a moment, or as the way to go. Nobody else hears of it.
 * How often is limited where every message is (net/validate.ts).
 */
export function markCommand(w: World, p: PlayerEntity, cmd: MarkCommand): void {
  const { party } = p, me = party?.members.find((m) => m.player === p);
  if (!party || !me) { p.outbox.push({ t: 'notice', text: 'You are not in a party.', kind: 'error' }); return; }
  if (cmd.k === 'unway') {
    me.way = null;
    party.version++;
    return;
  }
  const { minX, maxX, minZ, maxZ } = zoneOf(w, p).def.bounds, x = round(cmd.x), z = round(cmd.z);
  if (cmd.zone !== p.zoneId || x < minX || x > maxX || z < minZ || z > maxZ) {
    // Their client shows its own flag at once. Being told again who is in the party puts it back where it was.
    if (cmd.k === 'way') party.version++;
    return;
  }
  if (cmd.k === 'way') {
    me.way = { zone: p.zoneId, key: p.zoneKey, x, z };
    party.version++;
    return;
  }
  for (const m of party.members) if (m.player && m.player !== p && m.player.zoneKey === p.zoneKey && !isMuted(w, p, m.player)) m.player.outbox.push({ t: 'partyPing', who: me.who, x, z });
}

/** What `to` is told of where a member wants to go. Another copy of the same dungeon is another place. */
export const wayFor = ({ way }: Member, to: PlayerEntity): Pick<WireMember, 'way'> => (way && (!isDungeon(way.zone) || way.key === to.zoneKey) ? { way: { zone: way.zone, x: way.x, z: way.z } } : {});
