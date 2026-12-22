import { createCollisionWorld, resolveCollisions, type MutableCollisionWorld } from '../world.ts';
import { valeColliders } from './layout.ts';
import { VALE_BOUNDS, valeHeight } from './terrain.ts';

/** For placing things: is there room? Built once; the zone itself has a world of its own. */
interface Room { free(x: number, z: number, r: number): boolean; settle(x: number, z: number, r: number): { x: number; z: number } }
let room: Room | null = null;
export function collisionOf(): Room {
  if (room) return room;
  const world: MutableCollisionWorld = createCollisionWorld(VALE_BOUNDS, valeColliders(), valeHeight);
  return room = {
    free(x, z, r) { const p = resolveCollisions(world, x, z, r); return p.x === x && p.z === z; },
    settle(x, z, r) { const p = resolveCollisions(world, x, z, r); return { x: p.x, z: p.z }; },
  };
}
