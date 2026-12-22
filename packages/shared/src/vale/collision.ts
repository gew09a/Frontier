import { createCollisionWorld, resolveCollisions, type MutableCollisionWorld } from '../world.ts';
import { valeColliders } from './layout.ts';
import { valeHeight, valeSlope } from './relief.ts';
import { VALE_BOUNDS } from './terrain.ts';

/** Nobody makes camp on a slope steeper than this. */
const LEVEL = 0.62;
/** For placing things: is there room, and does the ground hold? Built once; the zone itself has a world of its own. */
interface Room { free(x: number, z: number, r: number): boolean; settle(x: number, z: number, r: number): { x: number; z: number } }
let room: Room | null = null;
export function collisionOf(): Room {
  if (room) return room;
  const world: MutableCollisionWorld = createCollisionWorld(VALE_BOUNDS, valeColliders(), valeHeight);
  return room = {
    free(x, z, r) { const p = resolveCollisions(world, x, z, r); return p.x === x && p.z === z && valeSlope(x, z) < LEVEL; },
    settle(x, z, r) { const p = resolveCollisions(world, x, z, r); return { x: p.x, z: p.z }; },
  };
}
