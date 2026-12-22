import * as THREE from 'three';
import { mulberry32, type ZoneDef } from '@frontier/shared';
import type { CreateEnvironment, EnvironmentView } from '../../contracts.ts';
import { PAL, tone, toonStructureMaterial, toonWorldMaterial, viewFocus, worldUniforms } from '../materials/index.ts';
import { createMeshBuilder } from '../materials/geo/index.ts';
import { createFrontier } from './frontier/index.ts';
import { flower, grassTuft, pebble, propGeometry } from './kit/index.ts';
import type { Layout } from './layout.ts';
import { createLightRig } from './lights.ts';
import { createMotes } from './motes.ts';
import { sandboxLayout } from './sandbox.ts';
import { scatter } from './scatter.ts';
import { createSky } from './sky.ts';
import { buildTerrain } from './terrain.ts';

export * as propKit from './kit/index.ts';
export { createLightRig, SUN_DIR } from './lights.ts';
export { groundTypeAt, groundTypeIn, type GroundType } from './frontier/ground.ts';
export type { FrontierEnvironment } from './frontier/index.ts';

/** Haze colour, shared by fog, terrain fade and the sky's horizon so the seam never shows. */
const HORIZON = '#d3b39a';

/**
 * Lights (sun + hemisphere) and the sky are children of `object`: adding it to the scene is all the
 * renderer has to do. `mood` is there for fog, clear colour and exposure.
 */
export const createEnvironment: CreateEnvironment = (zone: ZoneDef): EnvironmentView => {
  if (zone.id === 'frontier') return createFrontier(zone);
  const layout: Layout = sandboxLayout(zone);
  const object = new THREE.Group();
  object.name = `env:${zone.id}`;
  const rnd = mulberry32(2024), mat = toonWorldMaterial(), owned: THREE.BufferGeometry[] = [];
  const own = <G extends THREE.BufferGeometry>(g: G): G => { owned.push(g); return g; };
  const still = (o: THREE.Object3D) => { o.matrixAutoUpdate = false; o.updateMatrix(); object.add(o); };

  const terrain = new THREE.Mesh(own(buildTerrain({ bounds: zone.bounds, height: layout.height, tone: layout.tone, cell: 0.78, grow: 1.16, extent: layout.extent, maxCell: 11 })), mat);
  terrain.name = 'terrain'; terrain.receiveShadow = true;
  still(terrain);

  const near = createMeshBuilder(), far = createMeshBuilder();
  layout.dress(near, far);
  const props = new THREE.Mesh(own(near.build(false)), toonStructureMaterial()), skyline = new THREE.Mesh(own(far.build(false)), mat);
  props.name = 'props'; props.castShadow = true; props.receiveShadow = true;
  skyline.name = 'skyline';
  still(props); still(skyline);

  const b = zone.bounds, f = layout.fringe, area = { minX: b.minX - f, maxX: b.maxX + f, minZ: b.minZ - f, maxZ: b.maxZ + f };
  const ground = new THREE.Color();
  // Tufts take the colour of the soil they stand on, a little lighter, so they read as nap rather than noise.
  still(scatter({
    geometry: own(propGeometry(grassTuft(3))), count: layout.grassCount, area, density: layout.grass, height: layout.height, scale: [0.7, 1.45],
    tint: (x, z, r, out) => { layout.tone(x, z, 0, 0, ground); out.copy(ground).lerp(tone(PAL.grassLight), 0.18).multiplyScalar(1.12 + r() * 0.3); },
  }, rnd));
  still(scatter({
    geometry: own(propGeometry(flower(9, '#ffffff'))), count: layout.flowerCount, area, density: layout.flowers, height: layout.height, scale: [0.8, 1.25],
    tint: (_x, _z, r, out) => { const k = r(); out.copy(tone(k < 0.5 ? '#fff0cf' : k < 0.8 ? '#f0b07a' : '#9fd8cf')); },
  }, rnd));
  still(scatter({
    geometry: own(propGeometry(pebble(5))), count: layout.pebbleCount, area, density: () => 0.7, height: layout.height, scale: [0.5, 1.7],
    tint: (x, z, r, out) => { layout.tone(x, z, 0, 0, ground); out.setRGB(0.9, 0.88, 0.86).lerp(ground, 0.35).multiplyScalar(0.8 + r() * 0.35); },
  }, rnd));

  const sky = createSky({ zenith: '#5a86ad', mid: '#a9bfc0', horizon: HORIZON, smoke: '#5d4a5c', furnace: '#e8703c' });
  sky.scale.setScalar(5);
  object.add(sky);
  const motes = createMotes(layout.motes, layout.height, rnd);
  object.add(motes);

  const lights = createLightRig();
  object.add(lights.group);

  return {
    object,
    sun: lights.sun,
    mood: { sky: new THREE.Color('#a9bfc0'), fog: new THREE.Color(HORIZON), fogNear: 34, fogFar: 235, exposure: 1 },
    update(_dt, timeSec, focus) {
      worldUniforms.uTime.value = timeSec;
      viewFocus.on = true; viewFocus.x = focus.x; viewFocus.z = focus.z;
      // A slow gust envelope so the whole field breathes together.
      worldUniforms.uWind.value.z = 0.75 + 0.45 * Math.sin(timeSec * 0.31) + 0.2 * Math.sin(timeSec * 0.83);
      sky.position.set(focus.x, 0, focus.z);
      lights.follow(focus);
    },
    dispose() {
      viewFocus.on = false;
      object.removeFromParent();
      object.traverse((o) => { if (o instanceof THREE.InstancedMesh) o.dispose(); });
      for (const g of owned) g.dispose();
      for (const o of [sky, motes]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); }
      lights.dispose();
    },
  };
};
