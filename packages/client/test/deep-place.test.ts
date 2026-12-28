import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hollow, LAND } from '../src/preview/deep/hollow.ts';
import { QuickBatch } from '../src/render/env/quickBatch.ts';
import { landHeight, landWalk } from '../src/render/env/dungeon/world/land.ts';
import { placeSteps } from '../src/render/env/dungeon/world/place.ts';
import { finish } from '../src/steps.ts';

// The tools of docs/dungeon-looks.md on a place of their own, so that they are held even while no dungeon uses them.
describe('a great place', () => {
  const view = finish(placeSteps(hollow({ cell: 2, mirror: 0, key: 64 })));
  it('is built without a graphics card, every corner of it somewhere', () => {
    const stone = view.object.getObjectByName('stone') as QuickBatch; expect(stone).toBeInstanceOf(QuickBatch);
    let lost = 0; for (const v of stone.geometry.getAttribute('position').array) if (!Number.isFinite(v)) lost++; expect(lost).toBe(0);
    expect(view.counts.rock).toBeGreaterThan(5000); expect(view.counts.built).toBeGreaterThan(20_000);
    // From afar it is much less, and it is cut into pieces that can be left out one by one.
    expect(view.counts.rockFar!).toBeLessThan(view.counts.rock! * 0.6); expect(view.counts.plain!).toBeLessThan(view.counts.built! * 0.45); expect(view.counts.pieces).toBeGreaterThan(40);
  });
  it('leaves air where somebody walks, and rock where the walls are', () => {
    let walked = 0; const shut: string[] = [];
    for (let x = -80; x < 80; x += 3) for (let z = -60; z < 60; z += 3) if (landWalk(LAND, x, z) > 1) { walked++; if (view.bare.at(x, landHeight(LAND, x, z) + 1.6, z) <= 0) shut.push(`${x}, ${z}`); }
    expect(walked).toBeGreaterThan(100); expect(shut).toEqual([]);
    expect(view.bare.at(83, 20, 0)).toBeLessThan(0);
  });
  it('goes away again', () => { const scene = new THREE.Scene(); scene.add(view.object); view.dispose(); expect(view.object.parent).toBeNull(); });
});
