import type { DungeonDef } from './types.ts';
import type { CollisionWorld } from '../world.ts';

/**
 * Floors that turn. How fast each of them goes is a small state both sides hear of (WireDungeon.turning), and both let
 * their movement step ask the same function: so whoever stands on one is carried without a jerk, and nobody is thrown by it.
 */
export interface WireTurn { /** Share of its full speed, from and to: 1 clockwise from above, -1 the other way, 0 stands. */ from: number; to: number; start: number; end: number }

export function turnShare(w: WireTurn, now: number): number {
  if (now >= w.end) return w.to;
  if (now <= w.start) return w.from;
  const t = (now - w.start) / (w.end - w.start);
  return w.from + (w.to - w.from) * (t * t * (3 - 2 * t));
}

/** For the collision world of both sides: what the floor does under a place, m/s, or null where it stands still. One object, overwritten by every answer. */
export function turningFloor(def: Pick<DungeonDef, 'turns'>, state: () => Readonly<Record<string, WireTurn>> | undefined, now: () => number): NonNullable<CollisionWorld['turns']> {
  const v = { x: 0, z: 0 }, list = def.turns ?? [];
  return (x, z) => {
    const all = state();
    if (!all) return null;
    for (const t of list) {
      const w = all[t.id];
      if (!w || (w.from === 0 && w.to === 0)) continue;
      const dx = x - t.x, dz = z - t.z, r = Math.hypot(dx, dz);
      if (r < t.from || r > t.to) continue;
      const a = (t.mps / t.to) * turnShare(w, now());
      if (a === 0) return null;
      v.x = dz * a; v.z = -dx * a;
      return v;
    }
    return null;
  };
}
