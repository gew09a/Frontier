import type { NodeId } from '@frontier/shared';
import type { Zone } from './zone.ts';

/**
 * Ground that enemies never enter. Two strengths: around every spawn point there is a small circle
 * they stop at, and a player-held town is a refuge they do not even look into. A siege can shrink it (world/refuge.ts).
 */
export interface SafeCircle { /** Null in the sandbox. */ node: NodeId | null; x: number; z: number; r: number; town: boolean }

/**
 * A continent has a hundred of them, and every enemy that walks asks. So a long list is sorted into
 * squares the first time it is asked. The list itself is what the squares are remembered by: a long one
 * is replaced when it changes, never edited.
 */
const LONG = 24, SQUARE = 128, FAR_MARGIN = 14;
const NONE: readonly SafeCircle[] = [];
const squares = new WeakMap<readonly SafeCircle[], Map<number, SafeCircle[]>>();
const squareKey = (i: number, j: number): number => (i + 4096) * 8192 + (j + 4096);
function around(all: readonly SafeCircle[], x: number, z: number): readonly SafeCircle[] {
  let index = squares.get(all);
  if (!index) {
    index = new Map();
    for (const c of all) {
      const reach = c.r + FAR_MARGIN;
      for (let i = Math.floor((c.x - reach) / SQUARE); i <= Math.floor((c.x + reach) / SQUARE); i++) for (let j = Math.floor((c.z - reach) / SQUARE); j <= Math.floor((c.z + reach) / SQUARE); j++) {
        const k = squareKey(i, j), list = index.get(k);
        if (list) list.push(c); else index.set(k, [c]);
      }
    }
    squares.set(all, index);
  }
  return index.get(squareKey(Math.floor(x / SQUARE), Math.floor(z / SQUARE))) ?? NONE;
}

/** Another place enemies keep away from, or (null) one less. For places that come and go while the game runs. */
export function setSafe(zone: Zone, old: SafeCircle | null, now: SafeCircle | null): void {
  zone.safe = [...zone.safe.filter((c) => c !== old), ...(now ? [now] : [])];
}

/** The safe circle that matters for someone at (x, z): the one they are in, or about to touch. */
export function nearbySafe(zone: Zone, x: number, z: number, margin = 3): SafeCircle | undefined {
  // At most one per node, and nodes are far apart: the first match is the only one.
  for (const c of zone.safe.length > LONG && margin <= FAR_MARGIN ? around(zone.safe, x, z) : zone.safe) {
    const dx = x - c.x, dz = z - c.z, reach = c.r + margin;
    if (dx * dx + dz * dz < reach * reach) return c;
  }
  return undefined;
}

export const inTown = (zone: Zone, x: number, z: number): boolean => nearbySafe(zone, x, z, 0)?.town === true;
