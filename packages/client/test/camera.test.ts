import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BRIARVALE, SANDBOX, createCollisionWorld, valeColliders, valeHeight, type Collider } from '@frontier/shared';
import type { ClientSettings } from '../src/contracts.ts';
import { createOrbitCamera } from '../src/render/camera.ts';
import { closedHall } from '../src/render/env/closed.ts';
import { pickBody, type PickBody } from '../src/render/targeting.ts';
import { world } from './helpers.ts';

const settings: ClientSettings = { master: 1, sfx: 1, shake: true, reduceFlashing: false, shadows: true, effects: true, weather: false, mouseSensitivity: 1, graphics: 'auto' };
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

  it('never moves for a wall behind the player, and says that one is in the way', () => {
    const wall: Collider = { k: 'box', x: 0, z: 3, hx: 6, hz: 0.8, yaw: 0, h: 5, tag: 'stone_wall' };
    const { cam, orbit } = rig();
    orbit.setWorld(createCollisionWorld(SANDBOX.bounds, [wall], () => 0));
    orbit.yaw = Math.PI;
    const walk = (x: number, frames: number) => { for (let k = 0; k < frames; k++) { orbit.update(1 / 60, x, 0, 0); expect(orbit.distance).toBeCloseTo(9, 1); } };
    walk(0, 40);
    expect(cam.position.z).toBeGreaterThan(5);
    expect(orbit.blocked).toBeGreaterThan(0.95);
    // Opening and closing take a few frames each: neither may pop.
    let last = orbit.blocked, step = 0;
    for (let x = 0; x < 12; x += 0.1) { orbit.update(1 / 60, x, 0, 0); step = Math.max(step, Math.abs(orbit.blocked - last)); last = orbit.blocked; }
    walk(12, 40);
    expect(orbit.blocked).toBeLessThan(0.05);
    expect(step).toBeLessThan(0.25);
  });

  it('opens a stretch of town wall, not a keyhole, and only the house in the way', () => {
    const wall = (x: number): Collider => ({ k: 'box', x, z: 3, hx: 2.5, hz: 0.8, yaw: 0, h: 5, tag: 'stone_wall' });
    const house: Collider = { k: 'box', x: 6, z: 6, hx: 2, hz: 1.5, yaw: 0, h: 5, tag: 'cottage' };
    const { orbit } = rig();
    orbit.setWorld(createCollisionWorld(SANDBOX.bounds, [wall(-10), wall(-5), wall(0), wall(5), wall(10), house], () => 0));
    orbit.yaw = Math.PI;
    const settle = (x: number, z: number) => { for (let k = 0; k < 90; k++) orbit.update(1 / 60, x, 0, z); return orbit.blockers.filter((b) => b.w > 0.9).map((b) => b.x).sort((a, b) => a - b); };
    expect(settle(0, 0)).toEqual([-5, 0, 5]);
    expect(settle(6, 4.2)).toEqual([6]);
    expect(settle(-14, 8)).toEqual([]);
  });

  it('opens the tree whose trunk is right in the way, and none that only stands beside it', () => {
    const tree = (x: number, z: number): Collider => ({ k: 'circle', x, z, r: 0.5, h: 14, tag: 'oak' }), { orbit } = rig();
    orbit.setWorld(createCollisionWorld(SANDBOX.bounds, [tree(0.3, 4), tree(1.6, 5), tree(-2.4, 3), tree(0, -4)], () => 0)); orbit.yaw = Math.PI;
    for (let k = 0; k < 90; k++) orbit.update(1 / 60, 0, 0, 0);
    expect(orbit.blockers.filter((b) => b.w > 0.9).map((b) => [b.x, b.z])).toEqual([[0.3, 4]]);
  });

  it('puts away a cart right before the lens although it hides nobody, but no well, no barrel of the same yard further on, and nothing indoors', () => {
    const hall = closedHall(() => true, () => 6), at = (tag: string, x: number, z: number, h = 1.5): Collider => ({ k: 'circle', x, z, r: 0.8, h, tag }), { orbit } = rig();
    orbit.setWorld(createCollisionWorld(SANDBOX.bounds, [at('cart', 1.7, 5.4), at('well', -1.6, 5.4), at('crates', 1.6, 1.2), at('bench', 0.4, 6.4, 0.6)], () => 0)); orbit.yaw = Math.PI;
    const gone = (): (readonly number[])[] => { for (let k = 0; k < 120; k++) orbit.update(1 / 60, 0, 0, 0); return orbit.blockers.filter((b) => b.w > 0.9).map((b) => [b.x, b.z]); };
    expect(gone()).toEqual([[1.7, 5.4]]); orbit.setClosed(() => null); expect(gone()).toEqual([[1.7, 5.4]]); orbit.setClosed(() => hall); expect(gone()).toEqual([]);
  });

  it('clears the view at the two spots in Briarvale where a newcomer had a cart and a burnt beam before his eyes', () => {
    const { orbit } = rig(); orbit.setWorld(createCollisionWorld(BRIARVALE.bounds, valeColliders(), valeHeight)); orbit.setClosed(() => null);
    for (const [x, z, yaw, there] of [[-102, 168, 90, [-107, 169.5]], [-227, 162, 225, [-216, 164]]] as const) {
      orbit.snap((yaw * Math.PI) / 180); for (let k = 0; k < 90; k++) orbit.update(1 / 60, x, valeHeight(x, z), z);
      expect(orbit.blockers.filter((b) => b.w > 0.9).map((b) => [b.x, b.z])).toEqual([there]);
    }
  });

  it('opens a house with a room in it as one, however many walls and tables it has, and the next one as well', () => {
    const house = (z: number): Collider[] => Array.from({ length: 14 }, (_, i): Collider => ({ k: 'box', x: -3 + (i % 7), z: z + (i > 6 ? 0.8 : -0.8), hx: 0.5, hz: 0.2, yaw: 0, h: 5, tag: 'cottage_wall', whole: [0, z] }));
    const { orbit } = rig();
    orbit.setWorld(createCollisionWorld(SANDBOX.bounds, [...house(2.4), ...house(5.2)], () => 0));
    orbit.yaw = Math.PI;
    for (let k = 0; k < 90; k++) orbit.update(1 / 60, 0, 0, 0);
    expect(orbit.blockers.filter((b) => b.w > 0.9).map((b) => [b.x, b.z]).sort((a, b) => a[1]! - b[1]!)).toEqual([[0, 2.4], [0, 5.2]]);
  });

  it('keeps a boss as big as a house in the picture, even zoomed in, and eases there', () => {
    const { cam, orbit } = rig();
    orbit.setWorld(null);
    orbit.yaw = Math.PI;
    orbit.zoom(-6);
    const head = () => new THREE.Vector3(0, 6.2, -5).project(cam);
    for (let k = 0; k < 60; k++) orbit.update(1 / 60, 0, 0, 0);
    expect(head().y).toBeGreaterThan(1);
    orbit.setGiant(6.2);
    let last = cam.position.clone(), step = 0;
    for (let k = 0; k < 180; k++) { orbit.update(1 / 60, 0, 0, 0); step = Math.max(step, cam.position.distanceTo(last)); last = cam.position.clone(); }
    expect(head().y).toBeLessThan(0.95);
    expect(step).toBeLessThan(0.15);
    // The player stays in view below it.
    expect(new THREE.Vector3(0, 0.2, 0).project(cam).y).toBeGreaterThan(-1);
    orbit.setGiant(2);
    for (let k = 0; k < 240; k++) orbit.update(1 / 60, 0, 0, 0);
    expect(orbit.distance).toBeLessThan(5);
  });

  it('looks over what is lower than the line of sight without opening anything', () => {
    const hut: Collider = { k: 'box', x: 0, z: 5, hx: 2, hz: 0.5, yaw: 0, h: 2, tag: 'ruin_wall' };
    const { orbit } = rig();
    orbit.setWorld(createCollisionWorld(SANDBOX.bounds, [hut], () => 0));
    orbit.yaw = Math.PI;
    for (let k = 0; k < 40; k++) orbit.update(1 / 60, 0, 0, 0);
    expect(orbit.blocked).toBe(0);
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

describe('the lens under water beside a slope', () => {
  /** A bank that climbs behind the diver, 45 degrees steep, in water whose surface lies at 0. */
  const slope = (x: number, z: number): number => Math.min(3, -9 - z), wet = (x: number, z: number) => (slope(x, z) < 0 ? { kind: 'lake' as const, level: 0, depth: -slope(x, z), flowX: 0, flowZ: 0 } : null);
  const bank = { ...createCollisionWorld(SANDBOX.bounds, [], slope), under: { height: slope, water: wet } } as unknown as Parameters<ReturnType<typeof createOrbitCamera>['setWorld']>[0];
  const dive = (pitch: number, y: number, z: number) => {
    const lens = new THREE.PerspectiveCamera(60, 16 / 9), c = createOrbitCamera(lens, settings);
    c.setWorld(bank); c.setDiving(0); c.snap(0); c.pitch = pitch; for (let i = 0; i < 120; i++) c.update(1 / 60, 0, y, z);
    return { lens, c, away: (): number => lens.position.distanceTo(new THREE.Vector3(0, y + 1.1, z)), over: (): number => lens.position.y - slope(lens.position.x, lens.position.z) };
  };
  it('slides up along the ground instead of creeping to the heels of whoever looks up', () => {
    for (const pitch of [-1.1, -0.8, -0.4, 0.1]) for (const up of [0.1, 1.5]) {
      const { c, away, over, lens } = dive(pitch, -9 + up, 0), at = `looking ${pitch}, ${up} m up`;
      expect(away(), at).toBeGreaterThan(4); expect(over(), at).toBeGreaterThan(0.2); expect(lens.position.y, at).toBeLessThan(-0.2);
      // The keys go by where one looks, not by where the lens has got to.
      expect(c.pitch).toBeCloseTo(pitch, 5);
    }
  });
  it('comes back by itself, without a jump, once there is room below', () => {
    const { lens, c } = dive(-0.8, -8.5, 0), was = lens.position.clone(); let most = 0;
    for (let i = 1; i <= 240; i++) { const z = Math.min(12, i * 0.07), y = -8.5; c.update(1 / 60, 0, y, z); most = Math.max(most, lens.position.distanceTo(was)); was.copy(lens.position); }
    expect(most).toBeLessThan(0.35); expect(lens.position.y).toBeLessThan(-8.5 + 1.1 - 2);
  });
});
