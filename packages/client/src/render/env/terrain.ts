import * as THREE from 'three';
import type { Bounds } from '@frontier/shared';
import { jitter } from './noise.ts';

export interface TerrainSpec {
  bounds: Bounds;
  /** Full visual height, including scenery beyond the bounds. Must equal zone.height inside them. */
  height(x: number, z: number): number;
  /** Facet colour (linear) written to `out`; returns an emissive amount. */
  tone(x: number, z: number, y: number, slope: number, out: THREE.Color): number;
  /** Cell size inside the bounds, growth per cell outside, and how far past the bounds to go. */
  cell: number; grow: number; extent: number; maxCell: number;
}

function axis(min: number, max: number, s: TerrainSpec): number[] {
  const n = Math.round((max - min) / s.cell), out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(min + ((max - min) * i) / n);
  let step = s.cell, a = min, b = max;
  while (b < max + s.extent) { step = Math.min(s.maxCell, step * s.grow); a -= step; b += step; out.unshift(a); out.push(b); }
  return out;
}

/**
 * Faceted heightfield. Vertices are nudged off the grid and diagonals vary so the facets read as
 * chiselled ground instead of a lattice; heights are sampled at the nudged spot, so the surface
 * still agrees with the collision height everywhere it matters.
 */
export function buildTerrain(s: TerrainSpec): THREE.BufferGeometry {
  const xs = axis(s.bounds.minX, s.bounds.maxX, s), zs = axis(s.bounds.minZ, s.bounds.maxZ, s);
  const nx = xs.length, nz = zs.length, px = new Float32Array(nx * nz), py = new Float32Array(nx * nz), pz = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const sx = Math.min(xs[i]! - (xs[i - 1] ?? xs[i]! - 1), (xs[i + 1] ?? xs[i]! + 1) - xs[i]!), sz = Math.min(zs[j]! - (zs[j - 1] ?? zs[j]! - 1), (zs[j + 1] ?? zs[j]! + 1) - zs[j]!);
    const k = j * nx + i;
    px[k] = xs[i]! + jitter(xs[i]!, zs[j]!, 1) * sx * 0.62; pz[k] = zs[j]! + jitter(xs[i]!, zs[j]!, 2) * sz * 0.62;
    py[k] = s.height(px[k]!, pz[k]!);
  }
  const tris = (nx - 1) * (nz - 1) * 2, pos = new Float32Array(tris * 9), nor = new Float32Array(tris * 9), col = new Float32Array(tris * 9), fx = new Float32Array(tris * 9);
  const c = new THREE.Color();
  let o = 0;
  const tri = (a: number, b: number, d: number): void => {
    const ax = px[a]!, ay = py[a]!, az = pz[a]!, ux = px[b]! - ax, uy = py[b]! - ay, uz = pz[b]! - az, vx = px[d]! - ax, vy = py[d]! - ay, vz = pz[d]! - az;
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const cx = ax + (ux + vx) / 3, cy = ay + (uy + vy) / 3, cz = az + (uz + vz) / 3;
    const glow = s.tone(cx, cz, cy, 1 - y, c), shade = 1 + jitter(cx, cz, 3) * 0.1;
    for (const k of [a, b, d]) {
      pos[o] = px[k]!; pos[o + 1] = py[k]!; pos[o + 2] = pz[k]!;
      nor[o] = x; nor[o + 1] = y; nor[o + 2] = z;
      col[o] = c.r * shade; col[o + 1] = c.g * shade; col[o + 2] = c.b * shade;
      fx[o] = glow; fx[o + 2] = 1;
      o += 3;
    }
  };
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
    if (jitter(xs[i]!, zs[j]!, 4) > 0) { tri(a, d, e); tri(a, e, b); } else { tri(a, d, b); tri(b, d, e); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3));
  g.computeBoundingSphere();
  return g;
}
