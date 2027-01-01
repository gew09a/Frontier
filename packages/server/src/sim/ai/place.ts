import { resolveCollisions } from '@frontier/shared';
import type { EnemyEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';
import { isBeyond } from './types.ts';

/** He has no place to keep to any more, and comes down if it was a high one. */
export function leavePlace(zone: Zone, e: EnemyEntity): void { if (!e.stand) return; delete e.stand; if (e.perch === undefined) return; delete e.perch; const c = resolveCollisions(zone.collision, e.move.x, e.move.z, e.radius); e.move.x = c.x; e.move.z = c.z; e.move.y = zone.collision.height(c.x, c.z); zone.grid.update(e); }

/** What the works are good for: of whatever comes from the other side of them, or up to a platform from further off than this, so much gets to him. Ours have theirs (world/frontline/outposts/ours/behind.ts). */
const COVER = 0.5, CLOSE_M = 5, THERE_M = 1.6;
export function coverOf(zone: Zone, by: number, e: EnemyEntity): number {
  const s = e.stand, a = s && zone.entities.get(by); if (!s || !a) return 1; if (s.up !== undefined) return e.perch !== undefined && Math.hypot(a.move.x - s.x, a.move.z - s.z) > CLOSE_M ? COVER : 1;
  return s.over !== undefined && isBeyond(s, a.move) && Math.hypot(e.move.x - s.x, e.move.z - s.z) < THERE_M ? COVER : 1;
}
