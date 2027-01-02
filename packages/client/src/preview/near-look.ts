import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { NEAR_GOODS, nearWalls } from '@frontier/shared/frontline';
import { LARGE, nodeProp, treeProp } from '../render/crafts/models.ts';
import { propGeometrySliced } from '../render/env/kit/prop.ts';
import { structureFeed } from '../render/env/continent/feed.ts';
import { toonSoughtMaterial } from '../render/materials/index.ts';

/** The walls between the pastures of the Western Cape. */
export const showWalls = (): void => { structureFeed.add({ id: 'near walls', structures: nearWalls }); };

/** &goods=vale_redoak:4:12[:size][:ring],…: the raw goods of the zones round the coast as one finds them, so many metres to the right of where one stands and before it. `ring`: the cut round a tree that stands there. */
const there = new THREE.Group();
export function placeGoods(q: URLSearchParams, scene: THREE.Scene, at: { x: number; z: number; yaw: number }): void {
  there.clear(); scene.add(there); const c = Math.cos(at.yaw), n = Math.sin(at.yaw);
  for (const [i, w] of (q.get('goods') ?? '').split(',').filter(Boolean).entries()) {
    const [id, right = '0', ahead = '10', size = '1', ring] = w.split(':'), good = NEAR_GOODS.find((g) => g.id === id); if (!good || good.family === 'hide') continue;
    const m = { id: good.id, family: good.family } as unknown as Parameters<typeof nodeProp>[0], next = propGeometrySliced(ring ? treeProp(m, false) : nodeProp(m, i * 31 + 1, false), 4000); let g = next(); while (!g) g = next();
    const x = at.x + n * Number(ahead) - c * Number(right), z = at.z + c * Number(ahead) + n * Number(right), o = new THREE.Mesh(g, toonSoughtMaterial()), s = Number(size) * (ring ? 1 : LARGE[good.family] ?? 1);
    o.position.set(x, contHeight(x, z) - 0.04, z); o.rotation.y = i * 1.9; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; there.add(o);
  }
}
