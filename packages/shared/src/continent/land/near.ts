import type { LineSet } from './data.ts';

/** Side of a tile of ground, metres; the same squares trees are planted in. */
export const TILE_M = 64, TILES = 160, HALF_M = 5120;
export const tileOf = (v: number): number => { const t = Math.floor((v + HALF_M) / TILE_M); return t < 0 ? 0 : t >= TILES ? TILES - 1 : t; };

/** Which pieces of which lines matter in each tile: lists one after another, and where each begins. */
export interface Near { from: Int32Array; /** Index of a piece's first point; its second is the next one. */ piece: Int32Array }

export function indexLines(l: LineSet, reach: (half: number) => number): Near {
  const count = new Int32Array(TILES * TILES + 1);
  const each = (visit: (tile: number, i: number) => void): void => {
    for (let k = 0; k + 1 < l.start.length; k++) for (let i = l.start[k]!; i + 1 < l.start[k + 1]!; i++) {
      const r = reach(Math.max(l.half[i]!, l.half[i + 1]!)), x0 = tileOf(Math.min(l.x[i]!, l.x[i + 1]!) - r), x1 = tileOf(Math.max(l.x[i]!, l.x[i + 1]!) + r), z0 = tileOf(Math.min(l.z[i]!, l.z[i + 1]!) - r), z1 = tileOf(Math.max(l.z[i]!, l.z[i + 1]!) + r);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) visit(z * TILES + x, i);
    }
  };
  each((t) => { count[t + 1]!++; });
  for (let t = 0; t < TILES * TILES; t++) count[t + 1]! += count[t]!;
  const at = count.slice(), piece = new Int32Array(count[TILES * TILES]!);
  each((t, i) => { piece[at[t]!++] = i; });
  return { from: count, piece };
}

/** The nearest piece of a line around a point. One object, overwritten by every call. */
export const hit = { piece: -1, t: 0, d: Infinity, half: 0, level: 0 };
/** Metres from the middle of the nearest line in `tile`; compares by the distance to its edge, so a wide river beats a brook. */
export function nearestLine(l: LineSet, near: Near, tile: number, x: number, z: number): typeof hit {
  let best = Infinity; hit.piece = -1; hit.d = Infinity;
  for (let k = near.from[tile]!, end = near.from[tile + 1]!; k < end; k++) {
    const i = near.piece[k]!, ax = l.x[i]!, az = l.z[i]!, dx = l.x[i + 1]! - ax, dz = l.z[i + 1]! - az, len = dx * dx + dz * dz;
    let t = len > 0 ? ((x - ax) * dx + (z - az) * dz) / len : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ox = x - ax - dx * t, oz = z - az - dz * t, half = l.half[i]! + (l.half[i + 1]! - l.half[i]!) * t, d = Math.sqrt(ox * ox + oz * oz), e = d - half;
    if (e < best) { best = e; hit.piece = i; hit.t = t; hit.d = d; hit.half = half; }
  }
  if (hit.piece >= 0) hit.level = l.level[hit.piece]! + (l.level[hit.piece + 1]! - l.level[hit.piece]!) * hit.t;
  return hit;
}
