import { hypot } from '../exact.ts';
import type { StructureKind } from '../frontier/layout.ts';

/**
 * The Lark. It comes out of the rock above the burnt village, goes under the north road, round the town, through a cut
 * beside the east road, and through Stillmere into the lake. A man can wade it everywhere, and most people would rather not.
 */
type P = { x: number; z: number; /** Height of the water. */ y: number };
const WAY: readonly (readonly [x: number, z: number, y: number])[] = [
  [-47, 17.5, 9.7], [-41, 21.5, 9.3], [-34, 27, 8.2], [-24, 33.4, 6.9], [-14, 38.4, 5.9], [-5.9, 41.6, 5.45], [4, 46.4, 5.3], [14, 53.4, 5.2], [26, 60, 5.1], [36, 65.4, 5.05], [47, 74, 5.0], [55, 85, 4.9], [66, 94.6, 4.8], [81, 97.4, 4.6], [97, 96.6, 4.4], [112, 94.4, 4.2], [126, 93, 3.9], [138, 92, 3.6], [148, 91, 3.25], [158.4, 91.2, 2.9],
  [167, 94, 2.2], [175, 94.4, 1.5], [181.6, 92.8, 0.95], [186, 90.4, 0.3], [190.4, 88.4, 0],
];
/** Bends rounded off, with a point about every two metres. */
export const BROOK: readonly P[] = ((): P[] => {
  const out: P[] = [];
  for (let i = 0; i + 1 < WAY.length; i++) {
    const a = WAY[Math.max(0, i - 1)]!, b = WAY[i]!, c = WAY[i + 1]!, d = WAY[Math.min(WAY.length - 1, i + 2)]!, n = Math.max(2, Math.round(hypot(c[0] - b[0], c[1] - b[1]) / 2));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (q: 0 | 1): number => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); out.push({ x: f(0), z: f(1), y: b[2] + (c[2] - b[2]) * t }); }
  }
  const last = WAY.at(-1)!; out.push({ x: last[0], z: last[1], y: last[2] }); return out;
})();
/** How far from its middle the water reaches, about, and how deep it is there. */
export const BROOK_HALF = 2.6, BROOK_DEEP = 0.6;
export const BROOK_FAR = 30;
const CELL = 16, key = (x: number, z: number): number => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
let cells: Map<number, number[]> | null = null;
function sorted(): Map<number, number[]> {
  const out = new Map<number, number[]>();
  for (let i = 0; i + 1 < BROOK.length; i++) { const a = BROOK[i]!, b = BROOK[i + 1]!; for (let x = Math.min(a.x, b.x) - BROOK_FAR; x < Math.max(a.x, b.x) + BROOK_FAR + CELL; x += CELL) for (let z = Math.min(a.z, b.z) - BROOK_FAR; z < Math.max(a.z, b.z) + BROOK_FAR + CELL; z += CELL) { const k = key(x, z), l = out.get(k); if (l) l.push(i); else out.set(k, [i]); } }
  return out;
}
/** Out: metres to the middle of the brook (BROOK_FAR at most) and the height of its water there. One object, overwritten by every call. */
const at = { d: BROOK_FAR, y: 0 };
export function brookAt(x: number, z: number): Readonly<{ d: number; y: number }> {
  at.d = BROOK_FAR; const near = (cells ??= sorted()).get(key(x, z)); if (!near) return at;
  let best = BROOK_FAR * BROOK_FAR;
  for (let k = 0; k < near.length; k++) { const a = BROOK[near[k]!]!, b = BROOK[near[k]! + 1]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))), ox = x - a.x - dx * t, oz = z - a.z - dz * t, d2 = ox * ox + oz * oz; if (d2 < best) { best = d2; at.y = a.y + (b.y - a.y) * t; } }
  at.d = Math.sqrt(best); return at;
}
/** Where a road goes over it. The road's own height there is this much above the bed: relief, boards and models all count on it. */
export const BRIDGE_UP = 1.65;
export const BRIDGES: readonly { kind: StructureKind; x: number; z: number; yaw: number }[] = [
  { kind: 'stone_bridge', x: -5.9, z: 41.6, yaw: 0.05 }, { kind: 'plank_bridge', x: 158.6, z: 91.2, yaw: 2.48 - Math.PI }, { kind: 'plank_bridge', x: 181.7, z: 92.8, yaw: 0.36 },
];
