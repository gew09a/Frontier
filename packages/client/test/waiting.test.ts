import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CELL_M } from '@frontier/shared';
import { createBuiltView } from '../src/render/env/continent/built.ts';
import { structureFeed } from '../src/render/env/continent/feed.ts';
import { createCells } from '../src/render/env/continent/cells.ts';
import type { Labour, Task } from '../src/render/env/continent/labour.ts';
import { createModels } from '../src/render/env/continent/models.ts';
import { MODELS_M } from '../src/render/env/continent/planting.ts';
import { hasTurned, lookAlong, lookFrom, sight, waitsFor } from '../src/render/env/sight.ts';

const face = (x: number, z: number): void => { const c = new THREE.PerspectiveCamera(); c.lookAt(x, 0, z); c.updateMatrixWorld(true); lookAlong(c.matrixWorld.elements); };
afterEach(() => { structureFeed.remove('test-order'); face(0, -1); });

describe('what somebody waits for first', () => {
  it('is what lies near, whichever way he looks, and beyond that what he looks at', () => {
    face(1, 0); expect(sight.fx).toBeCloseTo(1); expect(sight.fz).toBeCloseTo(0);
    expect(waitsFor(-300, 0)).toBeLessThan(waitsFor(400, 0)); expect(waitsFor(3000, 200)).toBeLessThan(waitsFor(-1000, 0)); expect(waitsFor(-1000, 0)).toBeLessThan(waitsFor(-2000, 0));
  });
  it('is put in order anew when he has turned, and not for every nod', () => {
    face(1, 0); const was = { fx: 1, fz: 0 }; face(1, 0.2); expect(hasTurned(was)).toBe(false); face(0, 1); expect(hasTurned(was)).toBe(true); expect(hasTurned(was)).toBe(false);
    const c = new THREE.PerspectiveCamera(); c.up.set(0, 0, -1); c.lookAt(0, -1, 0); c.updateMatrixWorld(true); const { fx, fz } = sight; lookAlong(c.matrixWorld.elements); expect([sight.fx, sight.fz]).toEqual([fx, fz]);
  });
  it('is what the houses are put up by, also if he turns while they are', () => {
    const asked: [number, number][] = [], models = createModels(), view = createBuiltView(models, () => 0); structureFeed.add({ id: 'test-order', structures: (cx, cz) => { asked.push([(cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M]); return []; } });
    face(1, 0); view.look(new THREE.Vector3()); let n = 0; while (asked.length < 1100 && n++ < 1e5) view.work(0);
    const far = asked.filter(([x, z]) => Math.hypot(x, z) > 960); expect(far.length).toBeGreaterThan(100); expect(far.every(([x]) => x > 0)).toBe(true);
    face(-1, 0); asked.length = 0; for (let i = 0; i < 60; i++) view.work(0); expect(asked.length).toBeGreaterThan(20); expect(asked.every(([x]) => x < 0)).toBe(true);
    while (view.work(Infinity)) { /* all of it */ } view.dispose(); models.dispose();
  });
  it('comes early enough for whoever flies in a hurry, and costs a rider nothing', () => {
    const furthest = (speed: number): { ahead: number; behind: number } => {
      const asked: number[] = [], labour = { ask: (t: Task, done: (a: unknown) => void) => { if (t.k === 'cell') asked.push(t.cx * CELL_M); done({ ground: null, dress: [] }); } } as unknown as Labour, models = createModels(), cells = createCells(models, { height: () => 0 }, labour, () => [], () => ({ dress: 0, trees: [1, 1], strewn: 1 }), () => true, () => Infinity);
      lookFrom({ x: 1e5, y: 20, z: 0 }, 0); for (let i = 0; i <= 120; i++) lookFrom({ x: ((i - 120) * speed) / 60, y: 20, z: 0 }, 1 / 60);
      cells.look(new THREE.Vector3(0, 20, 0)); while (cells.order()) { /* all of it */ } cells.dispose(); models.dispose(); return { ahead: Math.max(...asked), behind: -Math.min(...asked) - CELL_M };
    };
    const rider = furthest(10.6), flyer = furthest(120); expect(rider.ahead).toBeLessThan(MODELS_M + 30); expect(Math.abs(rider.ahead - rider.behind)).toBeLessThan(CELL_M + 1);
    expect(flyer.ahead).toBeGreaterThan(rider.ahead + 100); expect(flyer.behind).toBe(rider.behind);
    lookFrom({ x: 5000, y: 0, z: 0 }, 1 / 60); expect(sight.vx).toBe(0);
  });
});
