import type { ClientEntity } from '../../contracts.ts';

/** Raiders this close to each other come together when one of them is hit. */
const PACK_M = 9;
/** Up to this level a pack is a death sentence, and nobody has told the player yet. */
const LEARNING = 3;
/** Metres one would rather walk than take on one more of them at once, or one a level higher. */
const FRIEND_M = 14, LEVEL_M = 9;

/** How far away an enemy feels to a player of this level: beginners are shown the lonely ones first. */
export function preyDistance(e: ClientEntity, me: ClientEntity, foes: Iterable<ClientEntity>): number {
  let d = Math.hypot(e.x - me.x, e.z - me.z);
  if (me.level > LEARNING) return d;
  for (const o of foes) if (o !== e && o.hostile && o.state !== 'dead' && Math.hypot(o.x - e.x, o.z - e.z) < PACK_M) d += FRIEND_M;
  return d + Math.max(0, e.level - me.level) * LEVEL_M;
}
