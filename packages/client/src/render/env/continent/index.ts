import * as THREE from 'three';
import { biomeMix, cellGround, contHeight, contRoadDistance, contRoads, waterAt, type Land, type ScatterProp, type ZoneDef } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { finish, type Steps } from '../../../steps.ts';
import { viewFocus, worldUniforms } from '../../materials/index.ts';
import { CARD_LAYER } from '../../materials/surfaces.ts';
import { createPuffs } from '../frontier/puffs.ts';
import { createAtmosphere, type Atmosphere } from './atmosphere.ts';
import { createBuiltView } from './built.ts';
import { createCells } from './cells.ts';
import { structureFeed } from './feed.ts';
import { loadGrounds } from './grounds.ts';
import { createPortraits, type Portraits } from './impostor.ts';
import { createModels, type Models } from './models.ts';
import { createTerrain, type Terrain } from './terrain.ts';
import { createWays, type Yard } from './ways.ts';
import { createWoods, type Woods } from './woods.ts';

export { structureFeed, type Built, type StructureSource } from './feed.ts';

/**
 * The Aldermark: ten kilometres square, drawn round the eye. Nothing is ever there as a whole; all of
 * it is worked out from the land's functions when somebody comes near, a little in every frame.
 */
export interface ContinentEnvironment extends EnvironmentView {
  readonly terrain: Terrain; readonly air: Atmosphere; readonly models: Models; readonly woods: Woods; readonly portraits: Portraits;
  /** Work until everything one sees from here is there. For loading, travel and pictures. */
  settle(focus: THREE.Vector3, eye: THREE.Vector3): Steps<void>;
}
/** What one frame may spend on new land, ms. */
const SLICE_MS = 1.8;
/** The eye may move this far before trees choose anew between model and card. */
const STIR_M = 5;

/** The pieces the land is drawn from. Left out: the land that is installed, and what stands on it. */
export interface ContinentSource { land: Pick<Land, 'height' | 'water' | 'biomes' | 'road' | 'roads'>; trees(cx: number, cz: number): readonly ScatterProp[] }
const installed = (): ContinentSource => ({ land: { height: contHeight, water: waterAt, biomes: biomeMix, road: contRoadDistance, roads: contRoads() }, trees: (cx, cz) => cellGround(cx, cz).scatter });

export function* continentSteps(zone: ZoneDef, source: ContinentSource = installed()): Steps<ContinentEnvironment> {
  const object = new THREE.Group(), { land } = source;
  object.name = `env:${zone.id}`;
  const terrain = createTerrain(land);
  yield 0.02;
  const ways = createWays(land.roads);
  yield 0.05;
  const air = createAtmosphere(), models = createModels(), portraits = createPortraits(CARD_LAYER - 0.5), built = createBuiltView(models, land.height), puffs = createPuffs();
  const trees = (cx: number, cz: number): readonly ScatterProp[] => { const all = source.trees(cx, cz); return all.some((p) => !built.free(p.x, p.z, p.r)) ? all.filter((p) => built.free(p.x, p.z, p.r)) : all; };
  const cells = createCells(models, land, trees, () => 1), woods = createWoods(land, trees, portraits);
  object.add(terrain.object, models.object, woods.object, puffs.mesh, air.object);
  // Portraits need the renderer; the sky is drawn in every picture.
  air.sky.onBeforeRender = (gl) => { portraits.paint(gl); };
  const yards = (): void => { const all: Yard[] = []; for (const s of structureFeed.all()) if (s.yards) all.push(...s.yards()); ways.setYards(all); };
  yards();
  built.onYards = yards;
  built.onDust = (x, y, z, size) => puffs.dust(x, y, z, size, 0.2);
  built.onClear = (cx, cz) => { cells.stir(cx, cz); woods.stir((cx + 0.5) * 64, (cz + 0.5) * 64); };

  const eye = new THREE.Vector3(), last = new THREE.Vector3(1e9, 0, 0);
  let smoke = -1;
  const choose = (): void => { last.copy(eye); built.look(eye); cells.look(eye); woods.look(eye); models.refresh(eye); puffs.assign(built.standing, eye.x, eye.z); smoke = built.version; };
  /** Nearest and most missed first. True while there is more to do. */
  const work = (until: number): boolean => ways.work(until) || cells.work(until) || models.work(until) || built.work(until) || terrain.work(until) || portraits.work(until) || woods.work(until);

  const self: ContinentEnvironment = {
    object, terrain, air, models, woods, portraits, sun: air.sun, mood: air.mood,
    update(dt, timeSec, focus, camera) {
      worldUniforms.uTime.value = timeSec;
      viewFocus.on = true; viewFocus.x = focus.x; viewFocus.z = focus.z;
      if (camera) eye.copy(camera.position); else eye.set(focus.x, focus.y + 3, focus.z);
      terrain.look(eye); ways.update(focus.x, focus.z);
      if (eye.distanceToSquared(last) > STIR_M * STIR_M || smoke !== built.version) choose();
      work(performance.now() + SLICE_MS);
      built.update(dt); puffs.update();
      air.update(dt, focus, eye, Math.max(0, land.height(focus.x, focus.z)));
    },
    *settle(focus, at) {
      eye.copy(at);
      ways.update(focus.x, focus.z); terrain.look(eye); choose();
      while (work(0)) yield Math.min(0.99, terrain.ready);
      models.refresh(eye);
    },
    dispose() {
      viewFocus.on = false;
      worldUniforms.uHaze.value.set(0, 0, 0, 0); worldUniforms.uHazeSun.value.set(0, 0, 0, 0); worldUniforms.uPall.value.set(0.86, 0.88, 0.92, 0.66);
      object.removeFromParent();
      built.dispose(); cells.dispose(); woods.dispose(); models.dispose(); portraits.dispose(); terrain.dispose(); ways.dispose(); puffs.dispose(); air.dispose();
    },
  };
  const spawn = new THREE.Vector3(zone.spawn.x, land.height(zone.spawn.x, zone.spawn.z), zone.spawn.z), first = self.settle(spawn, spawn.clone().setY(spawn.y + 4));
  for (let s = first.next(); !s.done; s = first.next()) yield 0.1 + 0.88 * s.value;
  return self;
}
export const createContinent = (zone: ZoneDef, source?: ContinentSource): ContinentEnvironment => finish(continentSteps(zone, source));

/** For the world loader: its own downloads first. */
export async function loadContinent(): Promise<(zone: ZoneDef) => Steps<EnvironmentView>> {
  await loadGrounds();
  return (zone) => continentSteps(zone);
}
