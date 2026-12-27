import * as THREE from 'three';
import type { Bounds } from '@frontier/shared';
import { createWorldMaterial } from '../materials/index.ts';
import { LATE } from '../order.ts';
import { jitter } from './noise.ts';

export interface TerrainSpec {
  bounds: Bounds;
  /** Full visual height, including scenery beyond the bounds. Must equal zone.height inside them. */
  height(x: number, z: number): number;
  /** Colour of the soil (linear) written to `out`; returns an emissive amount. */
  tone(x: number, z: number, y: number, slope: number, out: THREE.Color): number;
  /** How far the turf has gone and bare soil shows, 0..1. */
  bare(x: number, z: number): number;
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
 * Smooth heightfield. Vertices are nudged off the grid and diagonals vary, so no lattice shows in
 * the light; heights are sampled at the nudged spot, so the surface still agrees with the collision
 * height everywhere it matters.
 */
export function buildTerrain(s: TerrainSpec): THREE.BufferGeometry {
  const xs = axis(s.bounds.minX, s.bounds.maxX, s), zs = axis(s.bounds.minZ, s.bounds.maxZ, s);
  const nx = xs.length, nz = zs.length, n = nx * nz, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fx = new Float32Array(n * 3), idx: number[] = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const sx = Math.min(xs[i]! - (xs[i - 1] ?? xs[i]! - 1), (xs[i + 1] ?? xs[i]! + 1) - xs[i]!), sz = Math.min(zs[j]! - (zs[j - 1] ?? zs[j]! - 1), (zs[j + 1] ?? zs[j]! + 1) - zs[j]!);
    const o = (j * nx + i) * 3, x = xs[i]! + jitter(xs[i]!, zs[j]!, 1) * sx * 0.62, z = zs[j]! + jitter(xs[i]!, zs[j]!, 2) * sz * 0.62;
    pos[o] = x; pos[o + 1] = s.height(x, z); pos[o + 2] = z;
  }
  const tri = (a: number, b: number, d: number): void => {
    idx.push(a, b, d);
    const A = a * 3, B = b * 3, D = d * 3, ux = pos[B]! - pos[A]!, uy = pos[B + 1]! - pos[A + 1]!, uz = pos[B + 2]! - pos[A + 2]!, vx = pos[D]! - pos[A]!, vy = pos[D + 1]! - pos[A + 1]!, vz = pos[D + 2]! - pos[A + 2]!;
    for (const q of [A, B, D]) { nor[q]! += uy * vz - uz * vy; nor[q + 1]! += uz * vx - ux * vz; nor[q + 2]! += ux * vy - uy * vx; }
  };
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
    if (jitter(xs[i]!, zs[j]!, 4) > 0) { tri(a, d, e); tri(a, e, b); } else { tri(a, d, b); tri(b, d, e); }
  }
  const c = new THREE.Color();
  for (let o = 0; o < n * 3; o += 3) {
    const l = Math.hypot(nor[o]!, nor[o + 1]!, nor[o + 2]!) || 1;
    nor[o]! /= l; nor[o + 1]! /= l; nor[o + 2]! /= l;
    fx[o] = s.tone(pos[o]!, pos[o + 2]!, pos[o + 1]!, 1 - nor[o + 1]!, c); fx[o + 2] = s.bare(pos[o]!, pos[o + 2]!);
    c.multiplyScalar(1 + jitter(pos[o]!, pos[o + 2]!, 3) * 0.05).toArray(col, o);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** Turf and soil laid over one another by their own height, rock where it is steep. The colours come with the mesh. */
const GROUND = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vWorld.xz;
  float n = texture( uSurfTint, vec3( wp / 29.0, float( SURF_EARTH ) ) ).a;
  Surf turf = surfFlat( SURF_TURF, wp, 1.0 ), soil = surfFlat( SURF_EARTH, wp, 1.2 );
  float bare = clamp( vBare + ( n - 0.5 ) * 0.5, 0.0, 1.0 );
  Surf s = surfOver( turf, soil, bare, 0.16 );
  float steep = smoothstep( 0.84, 0.70, vUp.y + ( n - 0.5 ) * 0.12 );
  if ( steep > 0.0 ) s = surfOver( s, surfRound( SURF_STONE, vWorld, vUp, 1.6 ), steep, 0.2 );
  float close = 1.0 - smoothstep( 40.0, 110.0, vViewPosition.z );
  diffuseColor.rgb *= mix( vec3( 1.0 ), s.tint * s.open, 0.45 + 0.55 * close ) * ( 0.84 + 0.32 * n );
  sPos = vWorld; sSlope = s.slope * close; sGloss = mix( 0.1, 0.45, bare );
}
`;
export function yardMaterial(): THREE.MeshToonMaterial {
  return createWorldMaterial({
    key: 'yard', late: LATE.ground,
    patch: (s) => {
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vWorld;\nvarying vec3 vUp;\nvarying float vBare;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvWorld = position; vUp = normal; vBare = aFx.z;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vWorld;\nvarying vec3 vUp;\nvarying float vBare;\nvoid main() {').replace('#include <color_fragment>', GROUND);
    },
  });
}
