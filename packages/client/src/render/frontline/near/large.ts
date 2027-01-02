import * as THREE from 'three';
import type { Seat } from '@frontier/shared/frontline';
import { runSteps } from '../../../steps.ts';
import { PLAIN } from '../../graphics.ts';
import { fetchBlock, halved, skinSteps, type Block } from './skin.ts';

/** From where on it is the one with a quarter of the corners, and the one with a sixteenth; and how much earlier the whole one is made. */
const FINE_M = 520, MIDDLE_M = 1300, EARLY_M = 260;
/** A large shape (shared/frontline/near/sights), drawn: far off at once, near by when somebody comes. */
export function createLarge(seat: Seat, url: string, material: THREE.Material): { object: THREE.Object3D; dispose(): void } {
  const lod = new THREE.LOD(); lod.name = `large-${seat.id}`; lod.position.set(seat.x, seat.y, seat.z); lod.rotation.y = seat.yaw; lod.updateMatrixWorld(true); let gone = false, asked_ = false; const made: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, from: number, shade: boolean): THREE.Mesh => { const m = new THREE.Mesh(g, material); m.name = `${lod.name}-${from}`; m.castShadow = shade; m.receiveShadow = true; m.matrixAutoUpdate = false; made.push(g); lod.addLevel(m, from); m.updateMatrixWorld(true); return m; };
  const skin = (b: Block, air: Block): Promise<THREE.BufferGeometry> => runSteps(skinSteps(b, air), () => 3, () => {});
  void (async () => {
    const fine = await fetchBlock(url), half = halved(fine), quarter = halved(half); if (gone) return;
    const far = await skin(quarter, quarter); if (gone) return; add(far, 0, false); const middle = await skin(half, quarter); if (gone) return; lod.levels.length = 0; lod.clear(); made.length = 0; add(middle, 0, true); add(far, MIDDLE_M, false);
    if (PLAIN) return; const was = lod.update.bind(lod), at = new THREE.Vector3();
    lod.update = (camera) => {
      was(camera); if (asked_ || at.setFromMatrixPosition(camera.matrixWorld).distanceTo(lod.position) > FINE_M + EARLY_M) return; asked_ = true;
      void skin(fine, quarter).then((g) => { if (gone) { g.dispose(); return; } lod.levels[0]!.distance = FINE_M; add(g, 0, true); });
    };
  })().catch((e: unknown) => { console.warn(`${lod.name} could not be made:`, e); });
  return { object: lod, dispose() { gone = true; for (const g of made) g.dispose(); } };
}
