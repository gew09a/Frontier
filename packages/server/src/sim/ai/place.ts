import { resolveCollisions } from '@frontier/shared';
import type { EnemyEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';

/** He has no place to keep to any more, and comes down if it was a high one. */
export function leavePlace(zone: Zone, e: EnemyEntity): void { if (!e.stand) return; delete e.stand; if (e.perch === undefined) return; delete e.perch; const c = resolveCollisions(zone.collision, e.move.x, e.move.z, e.radius); e.move.x = c.x; e.move.z = c.z; e.move.y = zone.collision.height(c.x, c.z); zone.grid.update(e); }
