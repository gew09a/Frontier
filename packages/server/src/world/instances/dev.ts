import type { DungeonId } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import { teleportPlayer } from '../../sim/teleport.ts';
import { movePlayer, type World } from '../../sim/world.ts';
import type { Zone } from '../../sim/zone.ts';

const note = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'info'): void => { p.outbox.push({ t: 'notice', text, kind }); };

/** `/dungeon`, and an id or part of one: straight inside. */
export function devDungeon(world: World, p: PlayerEntity, id: DungeonId): void {
  if (p.zoneId === id) return note(p, 'You are in there already.', 'error');
  movePlayer(world, p, id);
}

/** Straight to a room, with the doors on the way open if one likes. For looking at things and for tests. */
export function devDungeonAt(zone: Zone, p: PlayerEntity, room: string, clear: boolean): void {
  const life = zone.dungeon;
  if (!life) return note(p, 'Only in a dungeon.', 'error');
  const at = life.inRoom(room, clear);
  if (!at) return note(p, `There is no room called ${room} here.`, 'error');
  teleportPlayer(zone, p, at.x, at.z, at.yaw);
}
