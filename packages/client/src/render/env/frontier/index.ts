import * as THREE from 'three';
import { frontierHeight, mulberry32, NODES, NODE_IDS, worldScatter, type NodeId, type WireNode, type WireSiege, type ZoneDef } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { createSiegeSky } from './siege.ts';
import { viewFocus, worldUniforms } from '../../materials/index.ts';
import { KIT } from '../kit/structures.ts';
import { createLightRig } from '../lights.ts';
import { createSky } from '../sky.ts';
import { createWorldBatch } from './batch.ts';
import { createFoliage } from './foliage.ts';
import { createGround } from './ground.ts';
import { createGroundMesh } from './groundMesh.ts';
import { createMood } from './mood.ts';
import { prewarmLayouts } from '../../../layouts.ts';
import { definitionFor } from '../../characters/registry.ts';
import { warmBody } from '../../characters/view.ts';
import { createNodeViews } from './nodes.ts';
import { createPuffs } from './puffs.ts';
import { createSkyline } from './skyline.ts';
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

/** The contiguous nine-node world. Built once behind the loading screen; nodes then change in place. */
export function createFrontier(zone: ZoneDef): FrontierEnvironment {
  prewarmLayouts();
  // A siege camp appears while people are playing nearby.
  for (const def of ['siege_engine', 'war_standard', 'war_tent', 'ember_brazier']) warmBody(definitionFor(def, 'object'));
  const object = new THREE.Group();
  object.name = `env:${zone.id}`;
  const ground = createGround(), terrain = createGroundMesh(ground), foliage = createFoliage(ground), skyline = createSkyline();
  const batch = createWorldBatch(2600), puffs = createPuffs(), lights = createLightRig(), rnd = mulberry32(808);
  const drift = createDrift(rnd);
  const sky = createSky({ zenith: '#5389b0', mid: '#a8c4c2', horizon: '#dcc094', smoke: '#6b5563', furnace: '#e07a48' });
  sky.scale.setScalar(3.5);
  object.add(terrain.object, foliage.object, skyline.object, batch.mesh, puffs.mesh, drift.mesh, sky, lights.group);

  for (const p of worldScatter()) {
    const e = KIT[p.kind];
    batch.add(p.kind, p.seed % e.variants, p.x, frontierHeight(p.x, p.z) - 0.05, p.z, p.yaw, p.s, p.s, p.s, p.kind === 'pine' || p.kind === 'boulder' ? 80 : 58, 250);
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
    update(dt, timeSec, focus) {
      worldUniforms.uTime.value = timeSec;
      worldUniforms.uWind.value.z = 0.75 + 0.45 * Math.sin(timeSec * 0.31) + 0.2 * Math.sin(timeSec * 0.83);
      worldUniforms.uFogLift.value = 1;
      const { x, z } = focus;
      viewFocus.on = true; viewFocus.x = x; viewFocus.z = z;
      if (dirty || dist(x - lastX, z - lastZ) > REFRESH_M) {
        lastX = x; lastZ = z;
        batch.refresh(x, z);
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
