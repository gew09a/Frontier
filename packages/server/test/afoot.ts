import { SWIM_DEPTH, isWall, resolveCollisions, walkOver, type CollisionWorld } from '@frontier/shared';

/** Whether somebody can stand at a place and get away from it, worked out by other means than sim/footing.ts does it. */

export const swims = (w: CollisionWorld, x: number, z: number): boolean => { const q = w.water?.(x, z); return q != null && q.level - SWIM_DEPTH > w.height(x, z); };
export const lava = (w: CollisionWorld, x: number, z: number): boolean => { const q = w.water?.(x, z); return q != null && q.kind === 'lava' && q.depth > 0.2; };
export const holds = (w: CollisionWorld, x: number, z: number): boolean => { const p = resolveCollisions(w, x, z, 0.45); return Math.hypot(p.x - x, p.z - z) < 0.1 && !isWall(w, x, z) && !swims(w, x, z) && !lava(w, x, z); };

/** Walks on a grid from there, and looks whether a road or 60 m of distance comes under his feet. */
export function getsAway(w: CollisionWorld, road: (x: number, z: number) => number, x: number, z: number): boolean {
  // Deep water carries, and there the walls end.
  const feet: CollisionWorld = { ...w, height: (px, pz) => (swims(w, px, pz) ? w.water!(px, pz)!.level - SWIM_DEPTH : w.height(px, pz)) };
  const R = 90, free = (px: number, pz: number): boolean => { if (lava(w, px, pz)) return false; const p = resolveCollisions(w, px, pz, 0.4); return Math.hypot(p.x - px, p.z - pz) < 0.8; };
  // A way a coarse grid steps over is still a way: each finer one gets its turn.
  for (const cell of [1.5, 1, 0.75]) {
    const g = { minX: x - R, minZ: z - R, maxX: x + R, maxZ: z + R, cell, world: feet, free }, walk = walkOver(g, [{ x, z }]);
    for (let i = 0; i < walk.out.length; i++) { if (!walk.out[i]) continue; const px = g.minX + ((i % walk.cols) + 0.5) * g.cell, pz = g.minZ + (Math.floor(i / walk.cols) + 0.5) * g.cell; if (road(px, pz) < 1 || Math.hypot(px - x, pz - z) > 60) return true; }
  }
  return false;
}
