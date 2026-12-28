import type { Steps } from '../../../../steps.ts';
import type { V3 } from './field.ts';

/**
 * The ground one walks on, as heights on a grid. The skin that is drawn of it has its corners on the very points of the grid and is split along
 * the same diagonals, so nobody floats and nobody wades.
 */
export interface Land {
  readonly x0: number; readonly z0: number; readonly cell: number; readonly cols: number; readonly rows: number;
  readonly h: Float32Array;
  /** Metres to where one can no longer stand, below zero out there. */
  readonly walk: Float32Array;
}
export function landHeight(l: Land, x: number, z: number): number {
  const u = Math.max(0, Math.min(l.cols - 1.001, (x - l.x0) / l.cell)), v = Math.max(0, Math.min(l.rows - 1.001, (z - l.z0) / l.cell)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * l.cols + i, a = l.h[k]!, b = l.h[k + 1]!, c = l.h[k + l.cols]!, d = l.h[k + l.cols + 1]!;
  return p > q ? a + (b - a) * p + (d - b) * q : a + (c - a) * q + (d - c) * p;
}
export function landWalk(l: Land, x: number, z: number): number {
  const u = (x - l.x0) / l.cell, v = (z - l.z0) / l.cell; if (u < 0 || v < 0 || u >= l.cols - 1 || v >= l.rows - 1) return -9;
  const i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * l.cols + i, a = l.walk[k]! + (l.walk[k + 1]! - l.walk[k]!) * p, c = l.walk[k + l.cols]! + (l.walk[k + l.cols + 1]! - l.walk[k + l.cols]!) * p;
  return a + (c - a) * q;
}
/**
 * Does the ground cover what is there? Its own skin just under it, yes. Not what lies deeper: that is the side of a cliff which has been set back under its edge,
 * and one looks at it from below. Nor anything near an edge, where a cliff begins.
 */
export function buried(l: Land, x: number, y: number, z: number): boolean {
  if (landWalk(l, x, z) <= 0.8) return false; const h = landHeight(l, x, z); if (y >= h + 0.04 || y < h - 2.4) return false;
  // The edge of a cliff is a line one could step over with the first ring alone.
  for (const r of [0.6, 1.2, 1.9, 2.6]) for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; if (landWalk(l, x + Math.sin(a) * r, z + Math.cos(a) * r) <= 0) return false; }
  return true;
}
/** How steep it is there, metres up for each along. */
export function landSlope(l: Land, x: number, z: number, e = 1): number { return Math.hypot(landHeight(l, x + e, z) - landHeight(l, x - e, z), landHeight(l, x, z + e) - landHeight(l, x, z - e)) / (2 * e); }

/** Steeper than this the land is rock, and the rock is drawn instead (rock.ts). */
export const STEEP = 1.15;
export interface GroundPiece { pos: number[]; nor: number[]; idx: number[] }
/** `most`: how large a square may be where the land is level, in points of the grid. */
export function* groundSteps(l: Land, chunk: number, part: (x: number, z: number) => number, count: number, seen: (x: number, z: number) => boolean): Steps<GroundPiece[]> {
  const out: GroundPiece[] = Array.from({ length: count }, () => ({ pos: [], nor: [], idx: [] })), made: Map<number, number>[] = Array.from({ length: count }, () => new Map()), e = l.cell;
  void chunk;
  const h = (i: number, j: number): number => l.h[Math.max(0, Math.min(l.rows - 1, j)) * l.cols + Math.max(0, Math.min(l.cols - 1, i))]!;
  for (let j = 0; j < l.rows - 1; j++) {
    for (let i = 0; i < l.cols - 1; i++) {
      const x = l.x0 + (i + 0.5) * e, z = l.z0 + (j + 0.5) * e;
      if (!seen(x, z)) continue;
      const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1), s = Math.max(Math.abs(a - b), Math.abs(a - c), Math.abs(d - b), Math.abs(d - c)) / e;
      if (s > STEEP * 1.7) continue;
      const p = part(x, z); if (p < 0) continue;
      const w = out[p]!, m = made[p]!, corner = (ci: number, cj: number): number => {
        const k = cj * l.cols + ci, had = m.get(k); if (had !== undefined) return had;
        const at = w.pos.length / 3, dx = (h(ci + 1, cj) - h(ci - 1, cj)) / (2 * e), dz = (h(ci, cj + 1) - h(ci, cj - 1)) / (2 * e), n = Math.hypot(dx, 1, dz);
        w.pos.push(l.x0 + ci * e, h(ci, cj), l.z0 + cj * e); w.nor.push(-dx / n, 1 / n, -dz / n); m.set(k, at); return at;
      };
      const A = corner(i, j), B = corner(i + 1, j), C = corner(i, j + 1), D = corner(i + 1, j + 1);
      w.idx.push(A, C, D, A, D, B);
    }
    if (j % 24 === 23) yield j / l.rows;
  }
  return out;
}
export type { V3 };
