import type { TelegraphShape } from '@frontier/shared';
import { clamp01 } from './core/ease.ts';

/**
 * Pure geometry of ground warnings. The decal shader mirrors `shapeSdf` line for line; the unit
 * test holds this copy against the server's own `insideShape`, so what is painted red is exactly
 * what hurts.
 */

/** World offset → shape space: x across, z along the facing. Same convention as insideShape. */
export function toShapeSpace(dx: number, dz: number, yaw: number, out: { x: number; z: number }): void {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  out.x = dx * c - dz * s;
  out.z = dx * s + dz * c;
}

/** Signed distance to the outline in metres, negative inside. */
export function shapeSdf(shape: TelegraphShape, x: number, z: number): number {
  switch (shape.k) {
    case 'circle': return Math.hypot(x, z) - shape.r;
    case 'ring': { const d = Math.hypot(x, z); return Math.max(d - shape.r, shape.inner - d); }
    case 'cone': {
      const sx = Math.sin(shape.angle / 2), cz = Math.cos(shape.angle / 2), ax = Math.abs(x);
      const arc = Math.hypot(ax, z) - shape.r;
      const t = Math.min(shape.r, Math.max(0, ax * sx + z * cz));
      const side = Math.hypot(ax - sx * t, z - cz * t) * Math.sign(cz * ax - sx * z);
      return Math.max(arc, side);
    }
    case 'line': {
      const qx = Math.abs(x) - shape.width / 2, qz = Math.abs(z - shape.len / 2) - shape.len / 2;
      return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
    }
  }
}

/** Where the fill front passes a point: 0 at the origin, 1 at the far edge. */
export function sweepAt(shape: TelegraphShape, x: number, z: number): number {
  switch (shape.k) {
    case 'circle': case 'cone': return Math.hypot(x, z) / shape.r;
    case 'ring': return (Math.hypot(x, z) - shape.inner) / (shape.r - shape.inner);
    case 'line': return z / shape.len;
  }
}

/** Half extents of the ground patch and how far its centre sits along the facing. */
export function shapePatch(shape: TelegraphShape, margin: number): { halfX: number; halfZ: number; offZ: number } {
  switch (shape.k) {
    case 'circle': case 'ring': return { halfX: shape.r + margin, halfZ: shape.r + margin, offZ: 0 };
    case 'line': return { halfX: shape.width / 2 + margin, halfZ: shape.len / 2 + margin, offZ: shape.len / 2 };
    case 'cone': {
      const h = shape.angle / 2, x = h >= Math.PI / 2 ? shape.r : shape.r * Math.sin(h), z0 = Math.min(0, shape.r * Math.cos(h));
      return { halfX: x + margin, halfZ: (shape.r - z0) / 2 + margin, offZ: (shape.r + z0) / 2 };
    }
  }
}

/** Linear on purpose: a steady front lets the player judge the remaining time from its speed. */
export function telegraphProgress(now: number, start: number, end: number): number {
  return end <= start ? 1 : clamp01((now - start) / (end - start));
}

/** Pack a shape for the shader: [style id, p0, p1]. */
export function shapeParams(shape: TelegraphShape): readonly [number, number, number] {
  switch (shape.k) {
    case 'circle': return [0, shape.r, 0];
    case 'cone': return [1, shape.r, shape.angle / 2];
    case 'ring': return [2, shape.r, shape.inner];
    case 'line': return [3, shape.len, shape.width / 2];
  }
}
