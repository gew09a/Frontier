import * as THREE from 'three';
import { FOREST_TREES, forestForm, nearAt, neighborHere, type Tree } from '@frontier/shared/frontline';
import { contHeight } from '@frontier/shared';
import type { Marvel } from '../../env/continent/marvels.ts';
import { loadGiants } from '../../env/giants/material.ts';
import { overhead } from '../../camera.ts';
import { PLAIN } from '../../graphics.ts';
import { createDrifting } from './drifting.ts';
import { createForestLight, type ForestLight } from './forest/light.ts';
import { createFelled } from './forest/felled.ts';
import { createLedge } from './forest/ledge.ts';
import { createSmoke } from './forest/smoke.ts';
import { createGrove } from './forest/trees.ts';
import { createWorks } from './forest/works.ts';
import { lightUniforms } from '../../env/continent/light.ts';
import { createLife, type Life } from '../../env/giants/life.ts';

/** What sails down under the crowns: petals of violet and white, and now and then a leaf. */
const PETALS = ['vec3( 0.50, 0.30, 0.72 )', 'vec3( 0.78, 0.74, 0.70 )', 'vec3( 0.46, 0.52, 0.12 )'] as const;
let settling: (() => Promise<void>) | null = null;
/** For pictures: waits until every tree one sees from where the player stands is as fine as it gets. */
export const settleForest = (): Promise<void> => settling?.() ?? Promise.resolve();
/** The Giant Forest. Its crowns are there for its neighbors as well; all the rest only on its own ground. */
export function scene(): Marvel {
  const object = new THREE.Group(); object.name = 'near forest'; void loadGiants(); const grove = createGrove(), petals = PLAIN ? null : createDrifting(PETALS, 260); let light: ForestLight | null = null, birds: { of: Tree; life: Life } | null = null; const felled = createFelled(), ledge = createLedge(), works = createWorks(), smoke = PLAIN ? null : createSmoke(); object.add(grove.object, felled.object, ledge.object, works.object); if (smoke) object.add(smoke.mesh); settling = async () => { await Promise.all([grove.settle(), felled.settle(), ledge.settle()]); }; if (petals) object.add(petals.object);
  return {
    id: 'near-forest', object,
    update(dt, x, z) {
      const ground = neighborHere('forest'), here = ground && nearAt(x, z)?.id === 'forest'; grove.update(x, z, ground); felled.update(x, z, ground); ledge.update(x, z, ground); works.update?.(dt, x, z); if (smoke) smoke.mesh.visible = here; if (here && !light) { light = createForestLight(); object.add(light.object); } light?.update(x, z, here, dt); petals?.update(dt, here);
      // Birds round the crown next to one, and shreds of cloud at half her height: nobody takes her for a small one then.
      if (here) {
        let m = 1e9, next: Tree | null = null; for (const t of FOREST_TREES) { const d = Math.hypot(t.x - x, t.z - z); if (d < m) m = d; if (t.shape !== 'stump' && (!next || d < Math.hypot(next.x - x, next.z - z))) next = t; }
        if (!PLAIN && next && next !== birds?.of && (!birds || Math.hypot(birds.of.x - x, birds.of.z - z) > Math.hypot(next.x - x, next.z - z) + 40)) { birds?.life.dispose(); birds = { of: next, life: createLife(forestForm(next), [], contHeight) }; object.add(birds.life.object); }
        overhead.great = Math.min(1, Math.max(0, (230 - m) / 90));
      }
      if (birds) { birds.life.object.visible = here; if (here) birds.life.update(1 - lightUniforms.uNight.value, lightUniforms.uSunCol.value, lightUniforms.uSkyLow.value, Math.hypot(birds.of.x - x, birds.of.z - z), lightUniforms.uSunDir.value); }
    },
    dispose() { settling = null; overhead.great = 0; grove.dispose(); felled.dispose(); ledge.dispose(); works.dispose(); smoke?.dispose(); birds?.life.dispose(); light?.dispose(); petals?.dispose(); },
  };
}
