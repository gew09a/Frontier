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
export function buildOn(zone: Zone, key: string, built: Built | null): void { const round = putUp(zone, key, built); if (round) for (const next of AFTER) next(zone, round, () => true); }

/** The ground a building covers, with some air round it. */
export interface Round { readonly x: number; readonly z: number; readonly r: number; /** Who has still to be asked whether he stands in a wall. */ left?: Entity[] }
/** The first of it, for whoever has a whole town to put up: the walls. In the next ticks the rest has to follow, one after the other: `AFTER`. */
export function putUp(zone: Zone, key: string, built: Built | null): Round | null {
  if (!zone.land) throw new Error(`${zone.def.id} is not built cell by cell`);
  zone.land.put(key, built);
  const list = built?.colliders ?? [];
  if (list.length === 0 && !built?.clears?.length) return null;
  const xs = [...list, ...(built!.clears ?? [])].map((c) => c.x), zs = [...list, ...(built!.clears ?? [])].map((c) => c.z);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2, r = Math.hypot(Math.max(...xs) - x, Math.max(...zs) - z) + 64;
  return { x, z, r };
}
/** Nobody stays inside a wall, the players first. The client does the same by itself, and what is left of a difference it slides away. The first to ask in a street has it worked out, so this takes a while. */
function stepOut(zone: Zone, at: Round, more: () => boolean): boolean {
  const left = at.left ??= zone.grid.query(at.x, at.z, at.r, []).filter((e) => e.kind !== 'object').sort((a, b) => Number(a.kind === 'player') - Number(b.kind === 'player'));
  while (left.length > 0) { const e = left.pop()!; if (zone.entities.get(e.id) === e) stepAside(zone, e); if (!more()) break; }
  if (left.length > 0) return false; delete at.left; return true;
}
/** Whoever is there steps aside, then the people come who live there now, and see that they stand in no wall either. Each says whether it is done; `more`: whether there is time left. */
export const AFTER: readonly ((zone: Zone, at: Round, more: () => boolean) => boolean)[] = [stepOut, (zone, at) => { stir(zone, at.x, at.z, at.r); return true; }, stepOut];

function stepAside(zone: Zone, e: Entity): void {
  const free = resolveCollisions(zone.collision, e.move.x, e.move.z, e.radius, e.move.y, e.move.y + STEP_UP);
  if (Math.hypot(free.x - e.move.x, free.z - e.move.z) < 1e-6) return;
  const { mode, grounded, y } = e.move;
  copyMoveState(createMoveState(free.x, free.z, e.move.yaw, zone.collision), e.move);
  if (!grounded) { e.move.mode = mode; e.move.grounded = false; e.move.y = Math.max(y, e.move.y); }
  zone.grid.update(e);
}
