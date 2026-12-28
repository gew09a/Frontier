import * as THREE from 'three';
import { collisionForZone, dungeonZone, onSheet, playedOf, sheetOfTier } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { DEF } from '../../shared/test/valley.ts';
import type { ClientSettings } from '../src/contracts.ts';
import { createOrbitCamera } from '../src/render/camera.ts';
import { lensWorld } from '../src/render/lensWorld.ts';

/** The camera where one floor lies over another: a walk eleven metres up over a street. */
const world = collisionForZone(dungeonZone(playedOf(DEF))), walk = sheetOfTier(DEF, 'walk'), me = { x: 0, y: 0, z: 0 }, lens = lensWorld(world, () => me)!;
const stand = (x: number, z: number, sheet = 0): void => { me.x = onSheet(x, sheet); me.z = z; me.y = world.height(me.x, z); };

describe('the world as the camera knows it', () => {
  it('has my bridge under it, and beside that whatever lies below', () => {
    stand(4, -6, walk); expect(me.y).toBe(11); expect(lens.height(4, -6)).toBe(11); expect(lens.height(10, -6)).toBe(11); expect(lens.height(4, -10)).toBeLessThan(5); expect(lens.over!(4, -6)).toBe(Infinity);
  });
  it('has the street under it when I stand there, and the bridge over my head', () => {
    stand(4, -6); expect(me.y).toBeLessThan(5); expect(lens.height(4, -6)).toBe(me.y); expect(lens.over!(4, -6)).toBe(11); expect(lens.over!(4, -12)).toBe(Infinity);
  });
  it('shows what stands on my floor in its true place, and not the walls of the street far below', () => {
    stand(4, -6, walk); const near = lens.query(4, -6, 3); expect(near.length).toBeGreaterThan(0); expect(near.every((c) => Math.abs(c.x) < 100)).toBe(true); expect(near.some((c) => c.tag === 'parapet')).toBe(true); expect(near.filter((c) => c.tag === 'rock' && (c.y ?? 0) + c.h < 11)).toEqual([]);
    expect(lens.query(onSheet(4, walk), -6, 3)).toEqual(world.query(onSheet(4, walk), -6, 3)); expect(lens.height(onSheet(4, walk), -6)).toBe(11);
  });
  it('the lens does not go through the bridge over me, and hangs over its side when I am on it', () => {
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500), orbit = createOrbitCamera(camera, { shake: false, mouseSensitivity: 1 } as unknown as ClientSettings), look = (yaw: number, pitch: number): void => { orbit.setWorld(lens); orbit.snap(yaw); orbit.pitch = pitch; for (let i = 0; i < 120; i++) orbit.update(1 / 60, me.x > 1000 ? me.x - onSheet(0, walk) : me.x, me.y, me.z); };
    // Along under it: held down. Across: past its side and up, as in the open.
    stand(4, -6); look(Math.PI / 2, 1.1); expect(camera.position.y).toBeLessThan(11); look(0, 1.1); expect(camera.position.y - me.y).toBeGreaterThan(6);
    // Across the walk, which is three metres wide: the lens is out over the street, no lower than its angle asks for.
    stand(4, -6, walk); look(0, 0.1); expect(orbit.distance).toBeGreaterThan(6); expect(camera.position.z).toBeLessThan(-11);
  });
});
