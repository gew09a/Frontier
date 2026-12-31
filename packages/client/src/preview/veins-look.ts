import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { nodesNear } from '@frontier/shared/crafts';
import { LARGE, nodeProp, treeProp, VARIANTS } from '../render/crafts/models.ts';
import { propGeometrySliced } from '../render/env/kit/prop.ts';
import { toonSoughtMaterial } from '../render/materials/index.ts';

const there = new Set<string>();
/** &veins=<metres>: ore, plants and the rings on trees round where one stands, as they lie there for somebody who has taken none of it. Asked for every view. */
export function placeVeins(q: URLSearchParams, scene: THREE.Scene, at: { x: number; z: number }): void {
  const r = Number(q.get('veins') ?? 0); if (!r) return;
  for (const n of nodesNear('continent', at.x, at.z, r)) {
    if (there.has(n.id)) continue; there.add(n.id);
    const next = propGeometrySliced(n.tree ? treeProp(n.material, false) : nodeProp(n.material, (n.seed % VARIANTS) * 31 + 1, false), 4000); let g = next(); while (!g) g = next();
    const o = new THREE.Mesh(g, toonSoughtMaterial()), s = n.tree ? n.tree.r : n.size * (LARGE[n.material.family] ?? 1); o.position.set(n.x, contHeight(n.x, n.z) - (n.tree ? 0.05 : 0.03), n.z); o.rotation.y = n.yaw; o.scale.set(s, n.tree ? 1 : s, s); o.castShadow = o.receiveShadow = true; scene.add(o);
  }
}
