import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createLookout, lookoutHeight } from '../src/render/env/lookout.ts';

describe('the scene behind the login', () => {
  it('is level where the three stand, and lets one see the town over the edge of the knoll', () => {
    for (const [x, z] of [[0, 0], [0, 0.35], [-1.35, -0.75], [1.3, -0.6]] as const) expect(Math.abs(lookoutHeight(x, z))).toBeLessThan(0.25);
    // From the eye of the camera (game/entryScene.ts) over every point of the way to the square: nothing stands higher than the line of sight to the roofs.
    const eye = { x: 1.64, y: lookoutHeight(0, 0) + 1.75, z: 4.94 }, town = { x: -110, z: -148 }, roof = lookoutHeight(town.x, town.z) + 4;
    for (let t = 0.02; t < 0.95; t += 0.01) expect(lookoutHeight(eye.x + (town.x - eye.x) * t, eye.z + (town.z - eye.z) * t), `${t}`).toBeLessThan(eye.y + (roof - eye.y) * t);
  });
  it('stays within what a form may cost, with a fifth of it on the smallest setting, and leaves nothing behind', () => {
    const env = createLookout(), count = (): number => { let n = 0; env.object.traverseVisible((o) => { if (o instanceof THREE.Mesh) { const g = o.geometry as THREE.BufferGeometry; n += ((g.index ? g.index.count : g.getAttribute('position').count) / 3) * (o instanceof THREE.InstancedMesh ? o.count : 1); } }); return n; };
    const all = count(); expect(all).toBeLessThan(720_000); env.setDetail!(1); expect(count()).toBeLessThan(all * 0.8); env.setDetail!(0); expect(count()).toBeLessThan(130_000); env.setDetail!(2); expect(count()).toBe(all);
    const scene = new THREE.Scene(); scene.add(env.object); env.dispose(); expect(scene.children).toHaveLength(0);
  });
});
