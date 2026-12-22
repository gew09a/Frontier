import * as THREE from 'three';
import type { Bounds, Heightfield } from '@frontier/shared';

/** The small textures every big zone's ground is drawn from. What goes into them is the zone's business. */
export const MASK_CELL = 1.25;
/** How far from a road's edge the mask still knows about it, metres. The shader counts in the same unit. */
const ROAD_REACH = 8;
/** Where the shader puts the edge of a road, metres from the middle line. */
const ROAD_EDGE = 2.45;

/** Heights exactly as the collision knows them. Read texel by texel, never filtered. */
export function heightTexture(field: Pick<Heightfield, 'grid'>): THREE.DataTexture {
  const { data, cols, rows } = field.grid(), t = new THREE.DataTexture(data, cols, rows, THREE.RedFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

export function byteTexture(data: Uint8Array, w: number, h: number, srgb = false): THREE.DataTexture {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export interface MaskRoad { points: readonly { x: number; z: number }[]; /** Half its width. Left out: the usual one. */ half?: number }

/** Red channel of a mask: how close the nearest road is. Each segment stamps its own neighbourhood instead of asking every texel about every road. */
export function stampRoads(m: Uint8Array, w: number, h: number, b: Bounds, roads: readonly MaskRoad[]): void {
  for (const road of roads) for (let s = 0; s + 1 < road.points.length; s++) {
    // A wider road is the same picture further out: its edge has to land where the shader looks for one.
    const wider = (road.half ?? ROAD_EDGE) - ROAD_EDGE, reach = ROAD_REACH + wider;
    const p = road.points[s]!, q = road.points[s + 1]!, dx = q.x - p.x, dz = q.z - p.z, len2 = dx * dx + dz * dz;
    const c0 = Math.max(0, Math.floor((Math.min(p.x, q.x) - reach - b.minX) / MASK_CELL)), c1 = Math.min(w - 1, Math.ceil((Math.max(p.x, q.x) + reach - b.minX) / MASK_CELL));
    const r0 = Math.max(0, Math.floor((Math.min(p.z, q.z) - reach - b.minZ) / MASK_CELL)), r1 = Math.min(h - 1, Math.ceil((Math.max(p.z, q.z) + reach - b.minZ) / MASK_CELL));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const x = b.minX + (c + 0.5) * MASK_CELL, z = b.minZ + (r + 0.5) * MASK_CELL, k = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / len2));
      const v = 255 * Math.min(1, Math.max(0, 1 - (Math.hypot(x - p.x - dx * k, z - p.z - dz * k) - wider) / ROAD_REACH)), i = (r * w + c) * 4;
      if (v > m[i]!) m[i] = v;
    }
  }
}
