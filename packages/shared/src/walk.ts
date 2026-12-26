import { getsUp, isWall } from './movement.ts';
import type { CollisionWorld } from './world.ts';

/**
 * Where one gets to on foot from a place, and from where one gets back there, on a grid: up by the rule of the feet (movement.ts), down
 * anywhere, and whoever is on a wall only goes down it. `out` without `home` is a hole.
 */
export interface Walk { readonly cols: number; readonly rows: number; readonly out: Uint8Array; readonly home: Uint8Array; at(x: number, z: number): number; /** Somebody gets within so many metres of it, and back. */ near(x: number, z: number, within: number): boolean }
export interface WalkGround { readonly minX: number; readonly minZ: number; readonly maxX: number; readonly maxZ: number; readonly cell: number; readonly world: CollisionWorld; /** Nothing stands there, and it is no lava. */ free(x: number, z: number): boolean }

export function walkOver(g: WalkGround, from: readonly { x: number; z: number }[]): Walk {
  const { minX, minZ, cell, world } = g, cols = Math.ceil((g.maxX - minX) / cell), rows = Math.ceil((g.maxZ - minZ) / cell), size = cols * rows, open = new Uint8Array(size), high = new Float32Array(size), wall = new Uint8Array(size);
  const X = (i: number): number => minX + ((i % cols) + 0.5) * cell, Z = (i: number): number => minZ + (Math.floor(i / cols) + 0.5) * cell;
  const at = (x: number, z: number): number => Math.max(0, Math.min(rows - 1, Math.floor((z - minZ) / cell))) * cols + Math.max(0, Math.min(cols - 1, Math.floor((x - minX) / cell)));
  for (let i = 0; i < size; i++) { const x = X(i), z = Z(i); high[i] = world.height(x, z); open[i] = g.free(x, z) ? 1 : 0; wall[i] = open[i] && isWall(world, x, z) ? 1 : 0; }
  const beside = (i: number, k: number): number => (k === 0 ? (i % cols > 0 ? i - 1 : -1) : k === 1 ? (i % cols < cols - 1 ? i + 1 : -1) : k === 2 ? i - cols : i + cols < size ? i + cols : -1);
  /** The way down a wall, not along it. */
  const falls = (i: number, n: number): boolean => { let most = 0; for (let k = 0; k < 4; k++) { const o = beside(i, k); if (o >= 0) most = Math.max(most, high[i]! - high[o]!); } return high[i]! - high[n]! >= 0.6 * most; };
  const goes = (i: number, n: number): boolean => (high[n]! <= high[i]! ? !wall[i] || falls(i, n) : !wall[n] && getsUp(world, X(i), Z(i), X(n), Z(n)));
  const flood = (back: boolean): Uint8Array => {
    const seen = new Uint8Array(size), queue: number[] = []; for (const f of from) { const i = at(f.x, f.z); if (!seen[i]) { seen[i] = 1; queue.push(i); } }
    for (let i = queue.pop(); i !== undefined; i = queue.pop()) for (let k = 0; k < 4; k++) { const n = beside(i, k); if (n >= 0 && open[n] && !seen[n] && (back ? goes(n, i) : goes(i, n))) { seen[n] = 1; queue.push(n); } }
    return seen;
  };
  const out = flood(false), home = flood(true);
  return { cols, rows, out, home, at, near(x, z, within) { for (let dx = -within; dx <= within; dx += cell / 2) for (let dz = -within; dz <= within; dz += cell / 2) { if (dx * dx + dz * dz > within * within) continue; const i = at(x + dx, z + dz); if (out[i] && home[i]) return true; } return false; } };
}
