import { STEP_UP, copyMoveState, createMoveState, resolveCollisions, type Built } from '@frontier/shared';
import type { Entity } from './entities.ts';
import { stir } from './regions.ts';
import type { Zone } from './zone.ts';

/**
 * Something goes up, changes or (null) comes down on the continent while people walk about in it. Both
 * sides do it with the same list under the same name: tell the clients in a message of your own, in the
 * same tick (what goes into `outbox` arrives before the snapshot), and have the client call `landBuilt`
 * (client/src/game/landCollision.ts) when that message comes in.
 */
export function buildOn(zone: Zone, key: string, built: Built | null): void {
  if (!zone.land) throw new Error(`${zone.def.id} is not built cell by cell`);
  zone.land.put(key, built);
  const list = built?.colliders ?? [];
  if (list.length === 0 && !built?.clears?.length) return;
  const xs = [...list, ...(built!.clears ?? [])].map((c) => c.x), zs = [...list, ...(built!.clears ?? [])].map((c) => c.z);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2, r = Math.hypot(Math.max(...xs) - x, Math.max(...zs) - z) + 64;
  stir(zone, x, z, r);
  // Nobody stays inside a wall. The client does the same by itself, and what is left of a difference it slides away.
  for (const e of zone.grid.query(x, z, r, [])) if (e.kind !== 'object') stepAside(zone, e);
}

function stepAside(zone: Zone, e: Entity): void {
  const free = resolveCollisions(zone.collision, e.move.x, e.move.z, e.radius, e.move.y, e.move.y + STEP_UP);
  if (Math.hypot(free.x - e.move.x, free.z - e.move.z) < 1e-6) return;
  const { mode, grounded, y } = e.move;
  copyMoveState(createMoveState(free.x, free.z, e.move.yaw, zone.collision), e.move);
  if (!grounded) { e.move.mode = mode; e.move.grounded = false; e.move.y = Math.max(y, e.move.y); }
  zone.grid.update(e);
}
