import { resolveCollisions, type CollisionWorld } from '@frontier/shared';

export interface KeepOut { x: number; z: number; r: number }

const CLEARANCE = 0.1;
/** Metres ahead to test. Every step stays within the collider grid's lookup padding. */
const PROBES = [0.4, 0.9, 1.5] as const;
/** Deviations from the straight line, smallest first. */
const FAN = [0.35, 0.7, 1.05, 1.4, 1.65, 1.95, 2.4] as const;

/** Could a body of radius r stand here without touching geometry or the keep-out circle? */
export function isClear(world: CollisionWorld, x: number, z: number, r: number, keepOut?: KeepOut): boolean {
  if (keepOut && Math.hypot(x - keepOut.x, z - keepOut.z) < keepOut.r) return false;
  const p = resolveCollisions(world, x, z, r);
  return Math.abs(p.x - x) < 1e-6 && Math.abs(p.z - z) < 1e-6;
}

function pathClear(world: CollisionWorld, x: number, z: number, dx: number, dz: number, dist: number, r: number, keepOut?: KeepOut): boolean {
  for (const probe of PROBES) {
    const d = Math.min(probe, dist);
    if (!isClear(world, x + dx * d, z + dz * d, r, keepOut)) return false;
    if (d === dist) break;
  }
  return true;
}

const out = { x: 0, z: 0, side: 0 };

/**
 * Turn "go toward (gx, gz)" into a direction that misses colliders. Local and cheap: our props
 * are convex and spaced out, so a fan of probes is enough and no navmesh is needed.
 *
 * `side` is the caller's memory: 0 while the way is clear, otherwise the side (-1 / 1) it is
 * going around on. Sticking to that side is what gets a body past a long wall: the "shorter" way
 * flips as soon as it has moved a step, and it would shuffle in place forever.
 * Returns a shared object; (0, 0) means boxed in.
 */
export function steerToward(world: CollisionWorld, x: number, z: number, gx: number, gz: number, r: number, side: number, keepOut?: KeepOut): { x: number; z: number; side: number } {
  const dist = Math.hypot(gx - x, gz - z);
  out.side = 0;
  out.x = 0;
  out.z = 0;
  if (dist < 1e-4) return out;
  const dx = (gx - x) / dist, dz = (gz - z) / dist;
  const body = r + CLEARANCE;
  if (pathClear(world, x, z, dx, dz, dist, body, keepOut)) { out.x = dx; out.z = dz; return out; }

  const detour = (angle: number, s: number): boolean => {
    const c = Math.cos(angle), sn = Math.sin(angle) * s;
    const tx = dx * c + dz * sn, tz = dz * c - dx * sn;
    // A detour must be walkable for its full probe length, not just up to the goal.
    if (!pathClear(world, x, z, tx, tz, Infinity, body, keepOut)) return false;
    out.x = tx;
    out.z = tz;
    out.side = s;
    return true;
  };
  if (side !== 0) for (const angle of FAN) if (detour(angle, side)) return out;
  // First contact, or that side is a dead end: whichever way needs the smaller turn.
  for (const angle of FAN) if (detour(angle, 1) || detour(angle, -1)) return out;
  return out;
}
