import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { LODGE, LONG_FALL, nearAt, OAK } from '@frontier/shared/frontline';
import type { Marvel } from '../../env/continent/marvels.ts';
import { propGeometry } from '../../env/kit/prop.ts';
import { overhead } from '../../camera.ts';
import { toonStructureMaterial } from '../../materials/index.ts';
import { PLAIN } from '../../graphics.ts';
import { createDrifting } from './drifting.ts';
import { lodge, oakLeaves } from './eastwoodKit.ts';
import { createLarge } from './large.ts';
import { createLongFall } from './longFall.ts';
import { greatBanner } from './moorKit.ts';
import { stoneMaterial } from './stone.ts';

/** Banners the Vhar have let down over the wall beside the fall: metres to the side of it, how far below the edge, how large. */
const HUNG: readonly (readonly [aside: number, below: number, size: number])[] = [[-96, 36, 2.3], [-150, 58, 2.0], [104, 42, 2.2]];
function hung(material: THREE.Material): THREE.Mesh[] {
  const shape = propGeometry(greatBanner()), [dx, dz] = LONG_FALL.out, sx = dz, sz = -dx, out: THREE.Mesh[] = [];
  for (const [aside, below, size] of HUNG) {
    // From before the wall back to where it stands that high.
    let m = 150, y = 0; const at = (q: number): number => contHeight(LONG_FALL.x + sx * aside + dx * q, LONG_FALL.z + sz * aside + dz * q); const top = Math.max(...Array.from({ length: 40 }, (_, i) => at(-60 + i * 4))) - below; while (m > -90 && (y = at(m)) < top) m -= 2; if (y < top) continue;
    const b = new THREE.Mesh(shape, material); b.name = 'banner on the wall'; b.position.set(LONG_FALL.x + sx * aside + dx * (m + 5), top, LONG_FALL.z + sz * aside + dz * (m + 5)); b.rotation.y = Math.atan2(dx, dz); b.scale.setScalar(size); b.matrixAutoUpdate = false; b.updateMatrix(); out.push(b);
  }
  return out;
}
/** Eastwood Vale. */
export function scene(): Marvel {
  const object = new THREE.Group(); object.name = 'near eastwood'; const wood = stoneMaterial({ key: 'great-oak', wood: true, dark: '#3b2c22', pale: '#7d6650', rust: '#6a4a30', moss: ['#4a4a22', '#7c7234'], bloom: '#8a4a20', bloomed: 0 }), kit = toonStructureMaterial(), oak = createLarge(OAK, new URL('./blocks/oak.bin', import.meta.url).href, wood), own: THREE.Mesh[] = [];
  const add = (g: THREE.BufferGeometry, name: string, x: number, y: number, z: number, yaw: number, s = 1): void => { const m = new THREE.Mesh(g, kit); m.name = name; m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); own.push(m); };
  for (let v = 0; v < 3; v++) add(propGeometry(oakLeaves(v)), `leaves of the oak ${v}`, OAK.x, OAK.y, OAK.z, OAK.yaw);
  const c = Math.cos(LODGE.yaw), s = Math.sin(LODGE.yaw), y = contHeight(LODGE.x, LODGE.z); add(propGeometry(lodge((a, b) => (contHeight(LODGE.x + (c * a + s * b) * LODGE.s, LODGE.z + (c * b - s * a) * LODGE.s) - y) / LODGE.s)), 'the lodge', LODGE.x, y, LODGE.z, LODGE.yaw, LODGE.s);
  const red = hung(kit), fall = createLongFall(LONG_FALL), leaves = PLAIN ? null : createDrifting(); object.add(oak.object, ...own, ...red, fall.object); if (leaves) object.add(leaves.object);
  return { id: 'near-eastwood', object, update(dt, x, z) { const m = Math.min(Math.hypot(LONG_FALL.x - x, LONG_FALL.z - z) / 2, Math.hypot(LODGE.x - x, LODGE.z - z), Math.hypot(OAK.x - x, OAK.z - z)), at = nearAt(x, z)?.id, here = at === 'eastwood'; /* From the forest behind the mountains nothing of it is to be seen. */ object.visible = at !== 'forest'; if (here) overhead.great = Math.min(1, Math.max(0, (260 - m) / 110)); leaves?.update(dt, here); }, dispose() { overhead.great = 0; oak.dispose(); for (const m of own) m.geometry.dispose(); red[0]?.geometry.dispose(); fall.dispose(); leaves?.dispose(); wood.dispose(); } };
}
