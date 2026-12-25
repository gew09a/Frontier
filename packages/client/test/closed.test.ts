import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BRIARVALE, FLYING, collisionForZone, contHeight, CONTINENT, createMoveState, siteById, stepMovement, VALE_ROADS, type CollisionWorld } from '@frontier/shared';
import { createOrbitCamera } from '../src/render/camera.ts';
import { CAVES, SETTINGS, abbey, houses, walk, type Count, type Space, type Walker } from './closedWalk.ts';
import { createOrbitCamera as before } from './was/camera.ts';

/**
 * Two promises. Outside the camera is what it was, to the last digit. And in closed spaces: never in the rock, one sees oneself, no jumps.
 */
describe('the camera under the open sky', () => {
  /** Both cameras along the same way, with the same hand on the mouse; whatever one of them does the other has to do. */
  const both = (world: CollisionWorld, way: readonly (readonly [number, number])[], seconds: number): number => {
    const a = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900), b = a.clone(), now = createOrbitCamera(a, { ...SETTINGS, shake: true }), was = before(b, { ...SETTINGS, shake: true });
    now.setWorld(world); was.setWorld(world); now.setClosed(() => null); was.setIndoors(() => Infinity);
    const me = createMoveState(way[0]![0], way[0]![1], 0, world); let next = 1, pictures = 0;
    now.snap(1); was.snap(1);
    let seed = 7; const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0, t = 0; t < seconds; i++) {
      // Now and then a picture takes four times as long.
      const dt = i % 97 === 0 ? 1 / 15 : 1 / 60; t += dt; pictures++;
      const to = way[next % way.length]!, dx = to[0] - me.x, dz = to[1] - me.z, d = Math.hypot(dx, dz) || 1; if (d < 1.5) next++;
      const flies = Math.floor(t / 23) % 4 === 3;
      if (flies) { me.x += (dx / d) * 0.4; me.z += (dz / d) * 0.4; me.y = world.height(me.x, me.z) + 14 + Math.sin(t) * 9; } else { me.mode = 0; for (let k = 0; k < Math.round(dt * 60); k++) stepMovement(me, { seq: i, mx: dx / d, mz: dz / d, yaw: now.yaw, jump: i % 211 === 0 }, 6.6, world); }
      const mx = (rnd() - 0.5) * 40 + Math.sin(t * 0.7) * 12, my = (rnd() - 0.48) * 14;
      for (const o of [now, was]) {
        o.look(mx, my);
        if (i % 60 === 0) o.zoom(Math.round((Math.sin(i) + Math.sin(i * 0.37)) * 2));
        o.setGiant(i % 900 < 200 ? 7 : 0); o.setMourning(i % 1500 > 1420); o.setFlight(flies && me.mode !== FLYING, 30);
        if (i % 400 === 0) o.shake(0.8);
        if (i % 2011 === 0) o.snap(me.yaw);
        o.keyTurn(i % 50 < 5 ? 1 : 0, 0, dt);
        o.update(dt, me.x, me.y, me.z);
      }
      expect(a.matrixWorld.elements, `picture ${i} at ${me.x.toFixed(1)}, ${me.z.toFixed(1)}`).toEqual(b.matrixWorld.elements);
      expect([now.distance, now.blocked, a.fov, now.faded]).toEqual([was.distance, was.blocked, b.fov, 0]);
      if (i % 20 === 0) expect(now.blockers.map((q) => [q.x, q.z, q.w])).toEqual(was.blockers.map((q) => [q.x, q.z, q.w]));
    }
    return pictures;
  };
  it('hangs where it hung, in every picture of ten minutes through Briarvale', () => {
    const world = collisionForZone(BRIARVALE), way = VALE_ROADS.flatMap((r) => r.points.map((p) => [p.x, p.z] as const));
    expect(both(world, way, 600)).toBeGreaterThan(30_000);
  }, 120_000);
  it('and in Hollowdown', () => {
    const s = siteById('hollowdown_town')!; void contHeight;
    expect(both(collisionForZone(CONTINENT), [[s.x, s.z + 60], [s.x, s.z], [s.x + 80, s.z - 20], [s.x + 40, s.z - 140], [s.x - 120, s.z - 60]], 120)).toBeGreaterThan(6000);
  }, 120_000);
});
