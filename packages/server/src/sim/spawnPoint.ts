import { resolveCollisions } from '@frontier/shared';
import type { Zone } from './zone.ts';

const GOLDEN_ANGLE = 2.399963;

/** A free-ish spot around the zone spawn: successive arrivals fan out instead of stacking. */
export function spawnPoint(zone: Zone, n: number): { x: number; z: number; yaw: number } {
  const { x, z, yaw } = zone.def.spawn;
  const a = n * GOLDEN_ANGLE, r = n === 0 ? 0 : 0.7 + 0.25 * (n % 4);
  const p = resolveCollisions(zone.collision, x + Math.sin(a) * r, z + Math.cos(a) * r, 0.5);
  return { x: p.x, z: p.z, yaw };
}
