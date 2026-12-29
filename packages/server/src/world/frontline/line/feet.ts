import { contSlope, depthAt, resolveCollisions } from '@frontier/shared';
import type { Zone } from '../../../sim/zone.ts';

/** Somebody can stand there: not on a cliff, not in the water, not in a tree. */
export function isWalkable(zone: Zone, x: number, z: number): boolean { if (contSlope(x, z, 2) > 0.7 || depthAt(x, z) > 0.6) return false; const q = resolveCollisions(zone.collision, x, z, 0.5); return Math.hypot(q.x - x, q.z - z) < 0.8; }
