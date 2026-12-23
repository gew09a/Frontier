import type { Land } from '@frontier/shared';

/**
 * Can one get there on foot? The whole land on a five metre grid, as the feet find it (with ledges, rivers, roads),
 * and a search from one point over everything that is neither too steep nor too deep.
 */
export const STEP = 5, SIDE = 2049;
/** Deeper than this nobody wades. */
export const WADE = 1.25;
export interface Walk { height: Float32Array; /** Metres of water, 0 where dry; lava counts as bottomless. */ deep: Float32Array; near: Uint8Array; seen: Uint8Array }

export const cellOf = (x: number, z: number): number => Math.max(0, Math.min(SIDE - 1, Math.round((z + 5120) / STEP))) * SIDE + Math.max(0, Math.min(SIDE - 1, Math.round((x + 5120) / STEP)));

export function walkFrom(land: Land, x: number, z: number, climb = 1.1): Walk {
  const n = SIDE * SIDE, height = new Float32Array(n), level = new Float32Array(n), kind = new Uint8Array(n), deep = new Float32Array(n), near = new Uint8Array(n), seen = new Uint8Array(n);
  land.sampleGrid!(-5120, -5120, STEP, SIDE, { height, waterLevel: level, waterKind: kind });
  for (let i = 0; i < n; i++) deep[i] = kind[i] === 5 ? 99 : kind[i] ? Math.max(0, level[i]! - height[i]!) : 0;
  // Roads are narrower than the grid, bridges too: whoever is on one stays on it.
  for (const r of land.roads) for (let i = 0; i + 1 < r.points.length; i++) {
    const a = r.points[i]!, b = r.points[i + 1]!, k = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2);
    for (let q = 0; q <= k; q++) near[cellOf(a.x + ((b.x - a.x) * q) / k, a.z + ((b.z - a.z) * q) / k)] = 1;
  }
  const queue = new Int32Array(n); let head = 0, tail = 0; const start = cellOf(x, z); queue[tail++] = start; seen[start] = 1;
  while (head < tail) {
    const i = queue[head++]!, c = i % SIDE, r = (i - c) / SIDE;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const C = c + dx, R = r + dz; if ((!dx && !dz) || C < 0 || R < 0 || C >= SIDE || R >= SIDE) continue;
      const j = R * SIDE + C; if (seen[j]) continue;
      if (!(near[i] && near[j]) && (deep[j]! > WADE || height[j]! - height[i]! > climb * STEP * (dx && dz ? Math.SQRT2 : 1))) continue;
      seen[j] = 1; queue[tail++] = j;
    }
  }
  return { height, deep, near, seen };
}
