import * as THREE from 'three';
import { mulberry32, patches } from '@frontier/shared';
import { createWorldMaterial } from '../render/materials/index.ts';
import { coverProp, type CoverPart } from '../render/env/kit/biomes/index.ts';
import { propGeometry } from '../render/env/kit/prop.ts';

/** The ground cover of one country round a point, standing still. The game does the same in a shader that follows the player. */
const TILE = 62, geometries = new Map<string, THREE.BufferGeometry>(), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
let material: THREE.Material | null = null;
export function coverMeshes(parts: readonly CoverPart[], x: number, z: number, height: (x: number, z: number) => number, clear: (x: number, z: number, id: string) => boolean, soil: string): THREE.InstancedMesh[] {
  const out: THREE.InstancedMesh[] = [], ground = new THREE.Color(soil), a = new THREE.Color(), b = new THREE.Color();
  material ??= createWorldMaterial({ key: 'wildcover' });
  parts.forEach((c, j) => {
    const blooms = c.bloom ?? ['#e8e0d0'], n = Math.round(c.n / blooms.length);
    blooms.forEach((bloom, q) => {
      const key = `${c.id}:${bloom}`, r = mulberry32(900 + j * 31 + q * 7), spots: [number, number][] = [];
      let g = geometries.get(key);
      if (!g) { g = propGeometry(coverProp(c.id, bloom)); geometries.set(key, g); }
      for (let i = 0; i < n * 6 && spots.length < n; i++) {
        const px = x + (r() - 0.5) * TILE, pz = z + (r() - 0.5) * TILE, patch = c.patch ?? 0;
        // Each colour of petal has drifts of its own.
        if (patches(px, pz, c.patchM ?? 8, 60 + j * 5 + q) + (r() - 0.5) * 0.24 < patch * 0.62 - (1 - patch) * 0.3 || !clear(px, pz, c.id)) continue;
        spots.push([px, pz]);
      }
      const m = new THREE.InstancedMesh(g, material!, Math.max(1, spots.length));
      m.count = spots.length;
      spots.forEach(([px, pz], i) => {
        const s = c.scale[0] + (c.scale[1] - c.scale[0]) * r() ** 1.5;
        m.setMatrixAt(i, M.compose(P.set(px, height(px, pz), pz), Q.setFromAxisAngle(UP, r() * 6.283), S.setScalar(s)));
        m.setColorAt(i, a.set(c.tint[0]).lerp(b.set(c.tint[1]), r()).lerp(ground, c.ground ?? 0));
      });
      m.receiveShadow = true; m.computeBoundingSphere(); out.push(m);
    });
  });
  return out;
}
