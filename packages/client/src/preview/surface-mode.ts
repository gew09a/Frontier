import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { block, clump, card, createMeshBuilder, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../render/materials/geo/index.ts';
import { CARDS, SURFACES } from '../render/materials/surfaces.ts';
import { structureDepthMaterial, toonStructureMaterial } from '../render/materials/index.ts';
import type { EnvModeContext } from './env-mode.ts';

/** ?mode=surfaces: every surface on a wall, a pillar and a boulder. ?mode=surfaces&cards=1: the foliage cards, alone and as a crown. */
export function surfaceScene({ q, scene, camera }: EnvModeContext): void {
  const mb = createMeshBuilder(false), r = mulberry32(5), put = (poly: Poly, paint: Paint, p: V3, yaw = 0) => mb.place(poly, paint, { p, r: [0, yaw, 0] });
  if (q.has('cards')) {
    CARDS.forEach((k, i) => put(card(k, [0, 0, 0], [0, 1, 0], [0, 0, 1], 2, 2), { c: '#6f7a48', v: 0 }, [(i - 1.5) * 2.4 - 1, 0, 0]));
    CARDS.slice(0, 3).forEach((k, i) => {
      const x = 7 + i * 5, mid: V3 = [0, 3.4, 0];
      put(tube([[0, -0.2, 0], [0.1, 1.4, 0], [0, 3.6, 0]], [0.34, 0.24, 0.1], 8), { c: '#4d4034', surf: 'bark' }, [x, 0, -2]);
      put(clump(r, k, mid, [1.7, 1.3, 1.7], 46, 1.35), { c: ['#5b6638', '#33423a', '#6b5a3a'][i]!, v: 0.12, round: mid, sway: (_x, y) => y * 0.01 }, [x, 0, -2]);
    });
  } else SURFACES.forEach((surf, i) => {
    const x = ((i % 7) - 3) * 3.3, z = i < 7 ? -3.5 : 2.5, paint: Paint = { c: surf === 'turf' || surf === 'leaf' ? '#5c6638' : surf === 'timber' || surf === 'bark' || surf === 'earth' || surf === 'thatch' ? '#6b5236' : '#8a8274', surf, v: 0.06 };
    put(block(1.7, 2.2, 0.3, { y0: 0, bev: 0.05 }), paint, [x - 0.4, 0, z - 0.7]);
    put(loft([{ y: 0, r: 0.34 }, { y: 1.5, r: 0.27 }], { n: 9 }), paint, [x + 1.0, 0, z - 0.2]);
    put(xf(rock(r, 0.55, { detail: 2, cuts: 6, rough: 0.05 }), { p: [0, 0.3, 0] }), paint, [x - 0.2, 0, z + 0.4]);
  });
  const mesh = new THREE.Mesh(mb.build(false), toonStructureMaterial());
  mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = structureDepthMaterial();
  scene.add(mesh);
  camera.fov = 40; camera.position.set(q.has('cards') ? 5 : 0, 4.5, q.has('cards') ? 15 : 13); camera.lookAt(q.has('cards') ? 5 : 0, q.has('cards') ? 2 : 0.6, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
