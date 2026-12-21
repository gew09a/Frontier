import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import { toonWorldMaterial } from '../materials/index.ts';

export interface ScatterSpec {
  geometry: THREE.BufferGeometry;
  count: number;
  area: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Probability 0..1 of keeping a candidate. */
  density(x: number, z: number): number;
  height(x: number, z: number): number;
  scale: readonly [number, number];
  tint(x: number, z: number, rnd: Rng, out: THREE.Color): void;
  castShadow?: boolean;
}

/** Rejection-sampled InstancedMesh. One draw call however many instances. */
export function scatter(s: ScatterSpec, rnd: Rng): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(s.geometry, toonWorldMaterial(), s.count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), k = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  let n = 0;
  for (let tries = 0; n < s.count && tries < s.count * 30; tries++) {
    const x = s.area.minX + rnd() * (s.area.maxX - s.area.minX), z = s.area.minZ + rnd() * (s.area.maxZ - s.area.minZ);
    if (rnd() > s.density(x, z)) continue;
    const size = s.scale[0] + (s.scale[1] - s.scale[0]) * rnd() ** 1.5;
    m.compose(p.set(x, s.height(x, z), z), q.setFromAxisAngle(up, rnd() * Math.PI * 2), k.setScalar(size));
    mesh.setMatrixAt(n, m);
    s.tint(x, z, rnd, c);
    mesh.setColorAt(n, c);
    n++;
  }
  mesh.count = n;
  mesh.receiveShadow = true;
  mesh.castShadow = s.castShadow ?? false;
  mesh.computeBoundingSphere();
  return mesh;
}
