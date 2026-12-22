import * as THREE from 'three';
import { biomeMix, contHeight, contRoads, waterAt, type Land, type ZoneDef } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { finish, type Steps } from '../../../steps.ts';
import { viewFocus, worldUniforms } from '../../materials/index.ts';
import { createAtmosphere, type Atmosphere } from './atmosphere.ts';
import { loadGrounds } from './grounds.ts';
import { createTerrain, type Terrain } from './terrain.ts';
import { createWays, type Ways } from './ways.ts';

/**
 * The Aldermark: ten kilometres square, drawn round the eye. Nothing is ever there as a whole; all of
 * it is worked out from the land's functions when somebody comes near, a little in every frame.
 */
export interface ContinentEnvironment extends EnvironmentView {
  readonly terrain: Terrain; readonly ways: Ways; readonly air: Atmosphere;
  /** Work until everything one sees from here is there. For loading, travel and pictures. */
  settle(focus: THREE.Vector3, eye: THREE.Vector3): Steps<void>;
}
/** What one frame may spend on new land, ms. */
const SLICE_MS = 1.8;

/** The pieces the land is drawn from. Left out: the land that is installed. */
export interface ContinentSource { land: Pick<Land, 'height' | 'water' | 'biomes' | 'roads'> }
const installed = (): ContinentSource => ({ land: { height: contHeight, water: waterAt, biomes: biomeMix, roads: contRoads() } });

export function* continentSteps(zone: ZoneDef, source: ContinentSource = installed()): Steps<ContinentEnvironment> {
  const object = new THREE.Group();
  object.name = `env:${zone.id}`;
  const terrain = createTerrain(source.land);
  yield 0.02;
  const ways = createWays(source.land.roads);
  yield 0.06;
  const air = createAtmosphere();
  object.add(terrain.object, air.object);
  const eye = new THREE.Vector3(), self: ContinentEnvironment = {
    object, terrain, ways, air, sun: air.sun, mood: air.mood,
    update(dt, timeSec, focus, camera) {
      worldUniforms.uTime.value = timeSec;
      viewFocus.on = true; viewFocus.x = focus.x; viewFocus.z = focus.z;
      if (camera) eye.copy(camera.position); else eye.set(focus.x, focus.y + 3, focus.z);
      const until = performance.now() + SLICE_MS;
      terrain.look(eye); ways.update(focus.x, focus.z);
      if (!ways.work(until)) terrain.work(until);
      air.update(dt, focus, eye, Math.max(0, source.land.height(focus.x, focus.z)));
    },
    *settle(focus, at) {
      eye.copy(at);
      ways.update(focus.x, focus.z);
      while (ways.work(0)) yield 0.02;
      terrain.look(eye);
      while (terrain.work(0)) yield terrain.ready;
    },
    dispose() {
      viewFocus.on = false;
      worldUniforms.uHaze.value.set(0, 0, 0, 0); worldUniforms.uHazeSun.value.set(0, 0, 0, 0); worldUniforms.uPall.value.set(0.86, 0.88, 0.92, 0.66);
      object.removeFromParent();
      terrain.dispose(); ways.dispose(); air.dispose();
    },
  };
  const spawn = new THREE.Vector3(zone.spawn.x, source.land.height(zone.spawn.x, zone.spawn.z), zone.spawn.z), work = self.settle(spawn, spawn.clone().setY(spawn.y + 4));
  for (let s = work.next(); !s.done; s = work.next()) yield 0.1 + 0.88 * s.value;
  return self;
}
export const createContinent = (zone: ZoneDef, source?: ContinentSource): ContinentEnvironment => finish(continentSteps(zone, source));

/** For the world loader: its own downloads first. */
export async function loadContinent(): Promise<(zone: ZoneDef) => Steps<EnvironmentView>> {
  await loadGrounds();
  return (zone) => continentSteps(zone);
}
