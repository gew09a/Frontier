import * as THREE from 'three';
import type { SceneryId } from '@frontier/shared';
import { pickBody, rayToBody, type PickBody } from '../render/targeting.ts';
import { isHound, type GameState } from './State.ts';

/** Part of a camp and nothing more: a click on a tent is meant for whoever stands in front of it. */
const SCENERY: ReadonlySet<string> = new Set<SceneryId>(['war_tent', 'ember_brazier']);

export interface Picker {
  /** Entity under a point in CSS pixels, never the player's own character. */
  at(x: number, y: number): number | null;
  /** Is my own character there? Asked only when nobody else is, and without the help others get: it is always in the way. */
  onSelf(x: number, y: number): boolean;
}

export function createPicker(state: GameState, camera: THREE.PerspectiveCamera): Picker {
  const bodies: PickBody[] = [];
  const list: PickBody[] = [];
  const dir = new THREE.Vector3(), mine: PickBody = { id: 0, x: 0, y: 0, z: 0, height: 0, radius: 0 }, hit = { t: 0 };
  const aim = (x: number, y: number) => dir.set((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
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
      return pickBody(camera.position, aim(x, y), list);
    },
    onSelf(x, y) {
      const e = state.me;
      // In first person there is nothing to click on.
      if (!e?.view?.object.visible) return false;
      mine.id = e.id; mine.x = e.x; mine.y = e.y; mine.z = e.z;
      mine.height = e.state === 'dead' ? 0.9 : e.view.height; mine.radius = e.view.radius;
      return rayToBody(camera.position, aim(x, y), mine, hit) <= mine.radius;
    },
  };
}
