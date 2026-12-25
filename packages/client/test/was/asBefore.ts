import type * as THREE from 'three';
import type { CollisionWorld } from '@frontier/shared';
import type { ClientSettings, Closed } from '../../src/contracts.ts';
import type { OrbitCamera } from '../../src/render/camera.ts';
import { createOrbitCamera as before } from './camera.ts';

const g = { lo: 0, hi: 0 };
/** The camera of before, which asked for ceilings, in the place of the one of now: to walk both the same way and to look through both. */
export const createOrbitBefore = (camera: THREE.PerspectiveCamera, settings: ClientSettings): OrbitCamera => {
  const o = before(camera, settings), update = o.update.bind(o), setWorld = o.setWorld.bind(o);
  let px = 0, pz = 0, world: CollisionWorld | null = null;
  return Object.assign(o, {
    faded: 0, closed: false,
    update(dt: number, x: number, y: number, z: number) { px = x; pz = z; update(dt, x, y, z); },
    setWorld(w: CollisionWorld | null) { world = w; setWorld(w); },
    setClosed(ask: ((x: number, z: number) => Closed | null) | null) { o.setIndoors(ask && ((x, z) => { const c = ask(px, pz); if (!c || !world) return Infinity; if (c.ceiling) return c.ceiling(x, z); c.air!(world, x, z, 0, g); return g.lo > g.hi ? -Infinity : g.hi; })); },
  });
};
