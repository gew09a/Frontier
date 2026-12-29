import { expect, it } from 'vitest';
import { createFirstLook } from '../src/game/firstLook.ts';

const run = (touchAt = Infinity): { orbit: { yaw: number; pitch: number }; steps: number; furthest: number } => {
  const orbit = { yaw: 1.4, pitch: 0.24 }, look = createFirstLook(orbit); look.begin(1.4 + Math.PI - 0.2); let steps = 0, last = orbit.yaw, furthest = 0;
  while (look.on && steps < 1000) { look.update((steps * 1000) / 60, steps >= touchAt); steps++; furthest = Math.max(furthest, Math.abs(orbit.yaw - last)); last = orbit.yaw; }
  return { orbit, steps, furthest };
};
it('shows what he came out of and comes round behind him, without a jump', () => { const r = run(); expect(r.orbit).toEqual({ yaw: 1.4, pitch: 0.24 }); expect(r.steps / 60).toBeGreaterThan(4); expect(r.steps / 60).toBeLessThan(6); expect(r.furthest).toBeLessThan(0.05); });
it('lets go as soon as he touches anything', () => { const r = run(30); expect(r.orbit).toEqual({ yaw: 1.4, pitch: 0.24 }); expect(r.steps).toBe(31); });
