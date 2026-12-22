import type { NodeId } from '@frontier/shared';
import type { Zone } from './zone.ts';

/**
 * Ground that enemies never enter. Two strengths: around every spawn point there is a small circle
 * they stop at, and a player-held town is a refuge they do not even look into. A siege can shrink it (world/refuge.ts).
 */
export interface SafeCircle { /** Null in the sandbox. */ node: NodeId | null; x: number; z: number; r: number; town: boolean }

/** The safe circle that matters for someone at (x, z): the one they are in, or about to touch. */
export function nearbySafe(zone: Zone, x: number, z: number, margin = 3): SafeCircle | undefined {
  // At most one per node, and nodes are far apart: the first match is the only one.
  for (const c of zone.safe) {
    const dx = x - c.x, dz = z - c.z, reach = c.r + margin;
    if (dx * dx + dz * dz < reach * reach) return c;
  }
  return undefined;
}

export const inTown = (zone: Zone, x: number, z: number): boolean => nearbySafe(zone, x, z, 0)?.town === true;
