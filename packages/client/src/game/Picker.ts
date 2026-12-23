import * as THREE from 'three';
import type { SceneryId } from '@frontier/shared';
import { pickBody, type PickBody } from '../render/targeting.ts';
import { isHound, type GameState } from './State.ts';

/** Part of a camp and nothing more: a click on a tent is meant for whoever stands in front of it. */
const SCENERY: ReadonlySet<string> = new Set<SceneryId>(['war_tent', 'ember_brazier']);

export interface Picker {
  /** Entity under a point in CSS pixels, never the player's own character. */
  at(x: number, y: number): number | null;
}

export function createPicker(state: GameState, camera: THREE.PerspectiveCamera): Picker {
  const bodies: PickBody[] = [];
  const list: PickBody[] = [];
  const dir = new THREE.Vector3();
  return {
    at(x, y) {
      list.length = 0;
      for (const e of state.entities.values()) {
        if (e.isSelf || SCENERY.has(e.def) || isHound(e.def)) continue;
        const b = (bodies[list.length] ??= { id: 0, x: 0, y: 0, z: 0, height: 0, radius: 0 });
        b.id = e.id; b.x = e.x; b.y = e.y; b.z = e.z;
        // A corpse is a low, wide thing.
        b.height = e.state === 'dead' ? 0.9 : e.view?.height ?? 1.8;
        b.radius = (e.view?.radius ?? e.radius) * (e.state === 'dead' ? 1.5 : 1);
        list.push(b);
      }
      dir.set((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      return pickBody(camera.position, dir, list);
    },
  };
}
