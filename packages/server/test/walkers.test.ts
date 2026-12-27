import { expect, it } from 'vitest';
import { flatZone } from './helpers.ts';
import { createNpc } from '../src/sim/entities.ts';
import { createWorld } from '../src/sim/world.ts';
import { newWalker, setOut, stride } from '../src/world/day/walkers.ts';
import type { Streets } from '../src/world/day/streets.ts';

it('somebody who walks through a town asks how high the ground is twice a second and not at every step, and stands on it when he is there', () => {
  const zone = createWorld([flatZone()], 1, 0).startZone, e = createNpc(zone.nextId(), 'villager', 'Una', null, 0, 0, 0, zone.collision), w = newWalker(e, 1.5), there = { x: 30, z: 0, yaw: 0, doing: 'talk' as const, early: 1, day: 1, late: 1 };
  // A hill, and straight over it.
  let asked = 0; zone.collision = { ...zone.collision, height: (x) => { asked++; return x * 0.3; } };
  const straight: Pick<Streets, 'next' | 'exit'> = { next: (_x, _z, x, z) => ({ x, z }), exit: () => null };
  setOut(w, zone.now, there);
  let steps = 0, off = 0; while (stride(zone, w, straight as Streets) === 'on') { zone.tick++; zone.now += 50; steps++; off = Math.max(off, Math.abs(e.move.y - e.move.x * 0.3)); }
  expect(steps).toBeGreaterThan(380); expect(asked).toBeLessThan(steps / 9);
  expect(off).toBeLessThan(0.3); expect(e.move.y).toBeCloseTo(e.move.x * 0.3, 5);
});
