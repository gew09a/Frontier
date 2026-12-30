import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { nodesNear } from '@frontier/shared/crafts';
import { nodeProp, treeProp, VARIANTS } from '../render/crafts/models.ts';
import { propGeometrySliced } from '../render/env/kit/prop.ts';
import { toonStructureMaterial } from '../render/materials/index.ts';

/** &veins=<metres>: ore, plants and the rings on trees round where one stands, as they lie there for somebody who has taken none of it. */
export function placeVeins(q: URLSearchParams, scene: THREE.Scene, at: { x: number; z: number }): void {
  const r = Number(q.get('veins') ?? 0); if (!r) return;
  for (const n of nodesNear('continent', at.x, at.z, r)) {
    const next = propGeometrySliced(n.tree ? treeProp(n.material, false) : nodeProp(n.material, (n.seed % VARIANTS) * 31 + 1, false), 4000); let g = next(); while (!g) g = next();
    const o = new THREE.Mesh(g, toonStructureMaterial()), s = n.tree ? n.tree.r : n.size; o.position.set(n.x, contHeight(n.x, n.z), n.z); o.rotation.y = n.yaw; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; scene.add(o);
  }
}
