import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SANDBOX } from '@frontier/shared';
import type { ClientSettings } from '../src/contracts.ts';
import { createOrbitCamera } from '../src/render/camera.ts';
import { pickBody, type PickBody } from '../src/render/targeting.ts';
import { world } from './helpers.ts';

const settings: ClientSettings = { master: 1, sfx: 1, shake: true, reduceFlashing: false, shadows: true, mouseSensitivity: 1 };
const rig = () => {
  const cam = new THREE.PerspectiveCamera(58, 16 / 9);
  const orbit = createOrbitCamera(cam, settings);
  orbit.setWorld(world);
  return { cam, orbit };
};

describe('orbit camera', () => {
  it('follows the character rigidly: same offset at any speed', () => {
    const { cam, orbit } = rig();
    orbit.yaw = Math.PI;
    for (let i = 0; i < 60; i++) orbit.update(1 / 60, 0, 0, 0);
    const offset = cam.position.clone();
    orbit.update(1 / 60, 0.5, 0, -0.5);
    expect(cam.position.x - offset.x).toBeCloseTo(0.5, 3);
    expect(cam.position.z - offset.z).toBeCloseTo(-0.5, 3);
  });

  it('sits behind the yaw and looks along it', () => {
    const { cam, orbit } = rig();
    orbit.yaw = Math.PI;
    orbit.update(1 / 60, 0, 0, 0);
    expect(cam.position.z).toBeGreaterThan(3);
    expect(cam.getWorldDirection(new THREE.Vector3()).z).toBeLessThan(-0.7);
    orbit.look(100, 0);
    // Mouse to the right looks right: from north toward east (+x).
    orbit.update(1 / 60, 0, 0, 0);
    expect(cam.getWorldDirection(new THREE.Vector3()).x).toBeGreaterThan(0.1);
  });

  it('never ends up under the ground, whichever way it looks', () => {
    const { cam, orbit } = rig();
    orbit.pitch = -0.2;
    for (let i = 0; i < 120; i++) {
      orbit.yaw = (i / 120) * Math.PI * 2;
      for (let k = 0; k < 12; k++) orbit.update(1 / 60, 2, world.height(2, 6), 6);
      expect(cam.position.y).toBeGreaterThan(world.height(cam.position.x, cam.position.z) + 0.2);
    }
  });

  it('keeps its distance and looks over a rock at the player\'s back', () => {
    const { cam, orbit } = rig();
    const rock = SANDBOX.colliders[0]!;
    if (rock.k !== 'circle') throw new Error('expected a boulder');
    const x = rock.x, z = rock.z - rock.r - 0.5;
    orbit.yaw = Math.PI;
    const open = () => cam.position.y - world.height(x, z);
    for (let k = 0; k < 90; k++) {
      orbit.update(1 / 60, x, world.height(x, z), z);
      expect(orbit.distance).toBeGreaterThan(2.5);
    }
    expect(Math.asin((open() - 1.65) / orbit.distance)).toBeGreaterThan(orbit.pitch + 0.3);
    // Step away and the view settles back to the angle the player chose.
    for (let k = 0; k < 200; k++) orbit.update(1 / 60, 0, world.height(0, 8), 8);
    expect(orbit.distance).toBeCloseTo(9, 1);
  });

  it('shakes the picture only, and only for a moment', () => {
    const { cam, orbit } = rig();
    for (let i = 0; i < 60; i++) orbit.update(1 / 60, 0, 0, 0);
    const still = cam.position.clone();
    const yaw = orbit.yaw;
    orbit.shake(1);
    orbit.update(1 / 60, 0, 0, 0);
    expect(cam.position.distanceTo(still)).toBeGreaterThan(0.005);
    expect(orbit.yaw).toBe(yaw);
    for (let i = 0; i < 60; i++) orbit.update(1 / 60, 0, 0, 0);
    expect(cam.position.distanceTo(still)).toBeLessThan(1e-3);
  });
});

describe('picking', () => {
  const b = (id: number, x: number, z: number): PickBody => ({ id, x, y: 0, z, height: 1.8, radius: 0.5 });
  const eye = new THREE.Vector3(0, 1, 0);
  const aim = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).sub(eye).normalize();

  it('forgives a near miss but not a wide one', () => {
    expect(pickBody(eye, aim(0.75, 1, 10), [b(1, 0, 10)])).toBe(1);
    expect(pickBody(eye, aim(2, 1, 10), [b(1, 0, 10)])).toBeNull();
  });
  it('takes the one in front, unless the cursor is clearly on the other', () => {
    expect(pickBody(eye, aim(0, 1, 5), [b(1, 0, 12), b(2, 0, 5)])).toBe(2);
    expect(pickBody(eye, aim(0.9, 1, 6), [b(1, 0.9, 6), b(2, 0, 5)])).toBe(1);
  });
  it('ignores what is behind the camera', () => {
    expect(pickBody(eye, aim(0, 1, 5), [b(1, 0, -5)])).toBeNull();
  });
});
