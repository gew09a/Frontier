import * as THREE from 'three';
import { VALE_FIELD, VALE_STRUCTURES, WATER_Y, valeGround, valeHeight, valeScatter, type ZoneDef } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { finish, type Steps } from '../../../steps.ts';
import { toonWorldMaterial, worldUniforms } from '../../materials/index.ts';
import { createWorldBatch, kitSteps } from '../frontier/batch.ts';
import { KIT } from '../kit/structures.ts';
import { createLightRig } from '../lights.ts';
import { createSky } from '../sky.ts';

/** Briarvale. A first rough cut: everything stands where it should, nothing looks as it should yet. */
export function* valeSteps(zone: ZoneDef): Steps<EnvironmentView> {
  yield* kitSteps();
  const object = new THREE.Group();
  object.name = `env:${zone.id}`;
  const { data, cols, rows } = VALE_FIELD.grid(), { minX, minZ } = VALE_FIELD.bounds, cell = VALE_FIELD.cell;
  const pos = new Float32Array(cols * rows * 3), col = new Float32Array(cols * rows * 3), index: number[] = [], c = new THREE.Color();
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const i = r * cols + q, x = minX + q * cell, z = minZ + r * cell, g = valeGround(x, z);
    pos.set([x, data[i]!, z], i * 3);
    c.set('#7f9a4a').lerp(new THREE.Color('#5d7446'), g.forest).lerp(new THREE.Color('#c9b04e'), g.farm * 0.6).lerp(new THREE.Color('#3f4350'), g.web * 0.8).lerp(new THREE.Color('#8c857a'), g.stone).lerp(new THREE.Color('#c2b488'), g.shore).lerp(new THREE.Color('#6f7466'), g.grave * 0.7).lerp(new THREE.Color('#55485e'), g.blight * 0.7).lerp(new THREE.Color('#a5835a'), Math.max(g.road, g.town * 0.8));
    c.toArray(col, i * 3);
    if (q + 1 < cols && r + 1 < rows) index.push(i, i + cols + 1, i + 1, i, i + cols, i + cols + 1);
  }
  const land = new THREE.BufferGeometry();
  land.setAttribute('position', new THREE.BufferAttribute(pos, 3)); land.setAttribute('color', new THREE.BufferAttribute(col, 3)); land.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(cols * rows * 3), 3));
  land.setIndex(index); land.computeVertexNormals();
  const terrain = new THREE.Mesh(land, toonWorldMaterial()), water = new THREE.Mesh(new THREE.CircleGeometry(75, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4f86a0' }));
  terrain.receiveShadow = true;
  water.position.set(232, WATER_Y, 48);
  const batch = createWorldBatch(VALE_STRUCTURES.length + valeScatter().length + 20), lights = createLightRig();
  for (const s of VALE_STRUCTURES) { const e = KIT[s.kind]; batch.add(s.kind, s.seed % e.variants, s.x, valeHeight(s.x, s.z), s.z, s.yaw, s.s, 1, 1, 80, 320); }
  for (const p of valeScatter()) { const e = KIT[p.kind]; batch.add(p.kind, p.seed % e.variants, p.x, valeHeight(p.x, p.z) - 0.05, p.z, p.yaw, p.s, p.s, p.s, 58, 250); }
  const sky = createSky({ zenith: '#4f8fc0', mid: '#a9d0d6', horizon: '#e6d6a8', smoke: '#8a7f8a', furnace: '#e8b070' });
  sky.scale.setScalar(3.5);
  object.add(terrain, water, batch.mesh, sky, lights.group);
  let lastX = Infinity, lastZ = Infinity;
  return {
    object, sun: lights.sun, mood: { sky: new THREE.Color('#a9d0d6'), fog: new THREE.Color('#e6d6a8'), fogNear: 80, fogFar: 340, exposure: 1 },
    update(_dt, timeSec, focus) {
      worldUniforms.uTime.value = timeSec;
      if (Math.hypot(focus.x - lastX, focus.z - lastZ) > 7) { lastX = focus.x; lastZ = focus.z; batch.refresh(lastX, lastZ); }
      sky.position.set(focus.x, 0, focus.z);
      lights.follow(focus);
    },
    dispose() { object.removeFromParent(); land.dispose(); batch.dispose(); lights.dispose(); },
  };
}
export const createVale = (zone: ZoneDef): EnvironmentView => finish(valeSteps(zone));
