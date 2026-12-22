import { NODES, nodePoints, type CollisionWorld, type NodeId } from '@frontier/shared';
import { isClear } from '../sim/ai/steering.ts';

/**
 * Can someone standing here walk away? A coarse best-first search toward the node's waystone or
 * out of the node, whichever is found first. Only runs when buildings change around a player or a
 * saved position is checked, and almost always ends after a few dozen steps.
 */
const STEP = 0.9;
const MAX_CELLS = 5000;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export function canLeave(world: CollisionWorld, id: NodeId, x: number, z: number, r: number): boolean {
  const node = NODES[id], goal = nodePoints(id).respawn;
  if (!isClear(world, x, z, r)) return false;
  const arrived = (px: number, pz: number): boolean => Math.hypot(px - goal.x, pz - goal.z) < 1.5 || Math.hypot(px - node.x, pz - node.z) > node.radius + 6;
  const heading = (px: number, pz: number): number => Math.min(Math.hypot(px - goal.x, pz - goal.z), Math.max(0, node.radius + 6 - Math.hypot(px - node.x, pz - node.z)));
  const seen = new Set([0]);
  const key = (i: number, j: number): number => i * 100_003 + j;
  // Buckets by distance left instead of a heap: small, simple, and good enough for a search this short.
  const open: { i: number; j: number; left: number }[] = [{ i: 0, j: 0, left: heading(x, z) }];
  for (let visited = 0; open.length > 0 && visited < MAX_CELLS; visited++) {
    let best = open.length - 1;
    for (let k = Math.max(0, open.length - 12); k < open.length; k++) if (open[k]!.left < open[best]!.left) best = k;
    const { i, j } = open.splice(best, 1)[0]!;
    if (arrived(x + i * STEP, z + j * STEP)) return true;
    for (const [di, dj] of DIRS) {
      const ni = i + di, nj = j + dj, k = key(ni, nj);
      if (seen.has(k)) continue;
      seen.add(k);
      const nx = x + ni * STEP, nz = z + nj * STEP;
      // Half way too, or a thin fence would fit between two steps.
      if (!isClear(world, nx, nz, r) || !isClear(world, nx - (di * STEP) / 2, nz - (dj * STEP) / 2, r)) continue;
      open.push({ i: ni, j: nj, left: heading(nx, nz) });
    }
  }
  return false;
}

/** The nearest spot within `max` metres that is free and has a way out; the very spot if it is fine. Null if there is none. */
export function findFreeSpot(world: CollisionWorld, id: NodeId, x: number, z: number, r: number, max: number): { x: number; z: number } | null {
  if (canLeave(world, id, x, z, r)) return { x, z };
  for (let d = 0.4; d <= max; d += 0.4) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if (canLeave(world, id, px, pz, r)) return { x: px, z: pz };
    }
  }
  return null;
}
