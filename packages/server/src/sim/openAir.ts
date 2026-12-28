import { insideHouse, resolveCollisions } from '@frontier/shared';
import type { Zone } from './zone.ts';

/** Metres before a door: whoever is put there stands beside the steps, not in the frame. */
const BEFORE = 2.2;

/**
 * Where somebody who has to appear near here may stand: not in a wall, and not in anybody's parlour either. In the towns of
 * the continent every house is hollow, so that being free of walls is not yet being outside; whoever would come up indoors
 * comes up in the street, before that house's door.
 */
export function openAir(zone: Zone, x: number, z: number, r: number): { x: number; z: number } {
  // `resolveCollisions` answers with one and the same object every time; whoever asks here may keep what he gets.
  const at = { ...resolveCollisions(zone.collision, x, z, r) }, h = zone.realm && !zone.vale ? insideHouse(at.x, at.z) : null;
  if (!h) return at;
  // Between a post and a market stall one is pushed from one to the other: only where he comes to rest he stands.
  const rest = (x: number, z: number): { x: number; z: number } | null => { let p = { ...resolveCollisions(zone.collision, x, z, r) }; for (let i = 0; i < 4; i++) { const q = resolveCollisions(zone.collision, p.x, p.z, r); if (Math.hypot(q.x - p.x, q.z - p.z) < 0.02) return p; p = { ...q }; } return null; };
  const { s, room, front } = h, c = Math.cos(s.yaw), n = Math.sin(s.yaw), v = front + BEFORE;
  // Beside each other, as they would have been in there.
  for (const aside of [(x - s.x) * c - (z - s.z) * n, 0, 2.5, -2.5]) {
    const u = (room.door[0] + Math.max(-3, Math.min(3, aside / s.s))) * s.s, p = rest(s.x + u * c + v * n, s.z - u * n + v * c);
    if (p && !insideHouse(p.x, p.z)) return p;
  }
  return at;
}
