import * as THREE from 'three';
import { FOREST_TREES, nearAt, neighborHere } from '@frontier/shared/frontline';
import type { Marvel } from '../../env/continent/marvels.ts';
import { loadGiants } from '../../env/giants/material.ts';
import { overhead } from '../../camera.ts';
import { PLAIN } from '../../graphics.ts';
import { createDrifting } from './drifting.ts';
import { createForestLight, type ForestLight } from './forest/light.ts';
import { createGrove } from './forest/trees.ts';

/** What sails down under the crowns: petals of violet and white, and now and then a leaf. */
const PETALS = ['vec3( 0.50, 0.30, 0.72 )', 'vec3( 0.78, 0.74, 0.70 )', 'vec3( 0.46, 0.52, 0.12 )'] as const;
let settling: (() => Promise<void>) | null = null;
/** For pictures: waits until every tree one sees from where the player stands is as fine as it gets. */
export const settleForest = (): Promise<void> => settling?.() ?? Promise.resolve();
/** The Giant Forest. Its crowns are there for its neighbors as well; all the rest only on its own ground. */
export function scene(): Marvel {
  const object = new THREE.Group(); object.name = 'near forest'; void loadGiants(); const grove = createGrove(), petals = PLAIN ? null : createDrifting(PETALS, 260); let light: ForestLight | null = null; object.add(grove.object); settling = grove.settle; if (petals) object.add(petals.object);
  return {
    id: 'near-forest', object,
    update(dt, x, z) {
      const ground = neighborHere('forest'), here = ground && nearAt(x, z)?.id === 'forest'; grove.update(x, z, ground); if (here && !light) { light = createForestLight(); object.add(light.object); } light?.update(x, z, here, dt); petals?.update(dt, here);
      if (here) { let m = 1e9; for (const t of FOREST_TREES) m = Math.min(m, Math.hypot(t.x - x, t.z - z)); overhead.great = Math.min(1, Math.max(0, (230 - m) / 90)); }
    },
    dispose() { settling = null; overhead.great = 0; grove.dispose(); light?.dispose(); petals?.dispose(); },
  };
}
