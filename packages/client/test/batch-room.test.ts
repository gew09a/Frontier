import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Foundry } from '../src/render/env/continent/foundry.ts';
import { createModels } from '../src/render/env/continent/models.ts';
import { lookFrom } from '../src/render/env/sight.ts';

/** Everything it casts is a box, and it is there at once. */
const boxes: Foundry = { cast: (_k, _v, _d, done) => done(new THREE.BoxGeometry(1, 1, 1)), work: () => false, under: 0, carving: true, dispose() { /* nothing to give back */ } };
afterEach(() => { lookFrom({ x: 0, y: 0, z: 0 }, 0); });

describe('a batch of things', () => {
  it('takes in one more while its near shapes are being made, however full it is', () => {
    const models = createModels(boxes), far = 5000; let n = 0;
    const one = (): void => { models.add('tent', 0, far + (n % 7) * 6, 0, Math.floor(n / 7) * 6, 0, 1, 1, 1, 60, 900); n++; };
    const all = (): void => { for (let i = 0; i < 1000 && models.work(Infinity, true); i++) { /* all of it */ } };
    // From afar: only the shapes for far off, in a batch with room for sixteen more.
    lookFrom({ x: 0, y: 0, z: 0 }, 0); for (let i = 0; i < 10; i++) one(); all();
    const first = models.object.children[0]!; for (let i = 0; i < 16; i++) one();
    // Somebody comes near, and while the new batch is being put together the old one is full.
    lookFrom({ x: far, y: 0, z: 0 }, 0); models.work(-Infinity, true);
    expect(models.object.children[0] === first).toBe(true);
    let steps = 0; while (models.object.children[0] === first && steps++ < 200) { one(); models.work(-Infinity, true); }
    expect(models.object.children[0] === first).toBe(false);
    all(); expect([...models.items].every((t) => t.mesh === models.object.children[0])).toBe(true); models.dispose();
  });
});
