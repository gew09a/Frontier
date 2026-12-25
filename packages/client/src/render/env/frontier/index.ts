import * as THREE from 'three';
import { frontierHeight, heightGrid, mulberry32, NODES, NODE_IDS, worldScatter, type NodeId, type WireNode, type WireSiege, type ZoneDef } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { createSiegeSky } from './siege.ts';
import { viewFocus, worldUniforms } from '../../materials/index.ts';
import { FRONTIER_KINDS, KIT } from '../kit/structures.ts';
import { createLightRig } from '../lights.ts';
import { lookFrom } from '../sight.ts';
import { createSky } from '../sky.ts';
import { footOf, leaning, lieOf } from '../lie.ts';
import { createWorldBatch, kitSteps, WRECK_ROOM } from './batch.ts';
import { createFoliage } from './foliage.ts';
import { createGround, FRONTIER_LAND } from './ground.ts';
import { groundMeshSteps } from './groundMesh.ts';
import { createMood } from './mood.ts';
import { layoutSteps } from '../../../layouts.ts';
import { finish, type Steps } from '../../../steps.ts';
import { definitionFor, KNOWN_CHARACTERS } from '../../characters/registry.ts';
import { warmBody } from '../../characters/view.ts';
import { createNodeViews } from './nodes.ts';
import { createPuffs } from './puffs.ts';
import { skylineSteps } from './skyline.ts';
import { createDrift } from './drift.ts';
import { dist } from '../noise.ts';

/** Player movement that triggers a fresh near/far pass. */
const REFRESH_M = 7;

export interface FrontierEnvironment extends EnvironmentView {
  setNodes(nodes: ReadonlyMap<NodeId, WireNode>): void;
  /** Sky and camp smoke follow the campaign's stage; the buildings follow WireNode.damage. */
  setSieges(sieges: readonly WireSiege[]): void;
  /** Triangles per kit model: [id:variant, near, far]. For budget checks. */
  kitStats(): [string, number, number][];
}

/** Share of the work a part begins and ends at, measured on a cold start. */
function* from<T>(a: number, b: number, steps: Steps<T>): Steps<T> {
  for (;;) { const s = steps.next(); if (s.done) return s.value; yield a + (b - a) * s.value; }
}

export const createFrontier = (zone: ZoneDef): FrontierEnvironment => finish(frontierSteps(zone));

/** The contiguous nine-node world. Built once, in pieces, before anybody walks in it; nodes then change in place. */
export function* frontierSteps(zone: ZoneDef): Steps<FrontierEnvironment> {
  heightGrid();
  yield 0.12;
  worldScatter();
  yield 0.15;
  yield* from(0.15, 0.32, layoutSteps());
  // Everybody one can meet out there. Building a body on first sight would cost a few frames of a fight.
  for (const [i, def] of KNOWN_CHARACTERS.entries()) { warmBody(definitionFor(def, 'enemy')); yield 0.32 + (0.18 * i) / KNOWN_CHARACTERS.length; }
  yield* from(0.5, 0.68, kitSteps(FRONTIER_KINDS));
  const object = new THREE.Group();
  object.name = `env:${zone.id}`;
  const ground = createGround();
  yield 0.72;
  const terrain = yield* from(0.72, 0.8, groundMeshSteps(ground, FRONTIER_LAND));
  const foliage = createFoliage(ground);
  yield 0.82;
  const skyline = yield* from(0.82, 0.93, skylineSteps());
  const batch = createWorldBatch(2600, FRONTIER_KINDS, WRECK_ROOM);
  yield 0.98;
  const puffs = createPuffs(), lights = createLightRig(), rnd = mulberry32(808);
  const drift = createDrift(rnd);
  const sky = createSky({ zenith: '#5389b0', mid: '#a8c4c2', horizon: '#dcc094', smoke: '#6b5563', furnace: '#e07a48' });
  sky.scale.setScalar(3.5);
  object.add(terrain.object, foliage.object, skyline.object, batch.mesh, puffs.mesh, drift.mesh, sky, lights.group);

  for (const p of worldScatter()) {
    const e = KIT[p.kind];
    const lie = lieOf(frontierHeight, p.x, p.z, footOf(p.kind, p.s));
    batch.add(p.kind, p.seed % e.variants, p.x, lie.y - 0.05, p.z, p.yaw, p.s, p.s, p.s, p.kind === 'pine' || p.kind === 'boulder' ? 80 : 58, 250, lie, leaning(lie, p.h > 5));
  }

  const mood: EnvironmentView['mood'] = { sky: new THREE.Color('#a8c4c2'), fog: new THREE.Color('#dcc094'), fogNear: 70, fogFar: 345, exposure: 1 };
  const weather = createMood(sky, lights, mood);
  let lastX = Infinity, lastZ = Infinity, sincePlumes = 0, dirty = true;
  const nodes = createNodeViews(batch, ground, puffs, () => { dirty = true; });
  const latest = new Map<NodeId, WireNode>(), siege = createSiegeSky();

  return {
    object, mood,
    sun: lights.sun,
    kitStats: () => batch.stats(),
    setNodes(next) { for (const [id, n] of next) latest.set(id, n); nodes.setNodes(next); dirty = true; },
    setSieges(list) { if (siege.set(list)) dirty = true; },
    update(dt, timeSec, focus, camera) {
      lookFrom(camera?.position ?? focus, dt);
      worldUniforms.uTime.value = timeSec;
      worldUniforms.uWind.value.z = 0.75 + 0.45 * Math.sin(timeSec * 0.31) + 0.2 * Math.sin(timeSec * 0.83);
      worldUniforms.uFogLift.value = 1;
      const { x, z } = focus;
      viewFocus.on = true; viewFocus.x = x; viewFocus.z = z;
      if (dirty || dist(x - lastX, z - lastZ) > REFRESH_M) {
        lastX = x; lastZ = z;
        batch.refresh();
        terrain.refresh(x, z);
        // Smoke is looked up again only when the set or the distance really changed.
        if (dirty || ++sincePlumes > 2) { sincePlumes = 0; puffs.assign(batch.items, x, z, siege.plumes); }
        dirty = false;
      }
      nodes.update(dt);
      ground.update(dt);
      puffs.update();
      foliage.update(x, z, coverDensity(latest, x, z));
      const war = siege.at(latest, x, z);
      drift.update(x, z, war);
      sky.position.set(x, 0, z);
      lights.follow(focus);
      weather.update(dt, x, z, war);
    },
    dispose() {
      viewFocus.on = false;
      worldUniforms.uFogLift.value = 0;
      worldUniforms.uFogNorth.value.w = 0;
      object.removeFromParent();
      terrain.dispose(); foliage.dispose(); skyline.dispose(); batch.dispose(); puffs.dispose(); drift.dispose(); ground.dispose(); lights.dispose();
      sky.geometry.dispose(); (sky.material as THREE.Material).dispose();
    },
  };
}

/** Deep inside a town almost every tuft would be hidden by the paving mask: do not submit them. */
function coverDensity(nodes: ReadonlyMap<NodeId, WireNode>, x: number, z: number): number {
  for (const id of NODE_IDS) {
    const n = nodes.get(id), d = dist(NODES[id].x - x, NODES[id].z - z);
    if (d > 26) continue;
    if (!n || (n.owner !== 'ai' && n.tier === 0)) return 1;
    return 0.45 + 0.55 * Math.max(0, (d - 8) / 18);
  }
  return 1;
}
