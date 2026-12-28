import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hollow, LAND } from '../src/preview/deep/hollow.ts';
import { QuickBatch } from '../src/render/env/quickBatch.ts';
import { landHeight, landWalk } from '../src/render/env/dungeon/world/land.ts';
import { placeSteps } from '../src/render/env/dungeon/world/place.ts';
import { hireCrew, packed, unpacked } from '../src/render/env/dungeon/world/crew.ts';
import type { Laid } from '../src/render/env/dungeon/world/place.ts';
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

describe('helpers who build it', () => {
  const box = (at: [number, number, number], lod?: number): Laid => { const g = new THREE.BoxGeometry(1, 2, 3), q = g.clone().scale(2, 1, 1); return { name: `box ${at[0]}`, geo: g, at, ...(lod ? { plain: q, lod } : {}) }; };
  it('send every shape as it was', () => {
    const was = [box([1, 2, 3]), box([4, 5, 6], 60)], want = was.map((q) => [Array.from(q.geo.getAttribute('position').array), Array.from(q.geo.index!.array), q.plain ? Array.from(q.plain.getAttribute('position').array) : null, q.at, q.lod]);
    const got = unpacked(structuredClone(packed(was)));
    expect(got.map((q) => [Array.from(q.geo.getAttribute('position').array), Array.from(q.geo.index!.array), q.plain ? Array.from(q.plain.getAttribute('position').array) : null, q.at, q.lod])).toEqual(want);
  });
  it('are done without, should one of them fall ill', () => {
    let sick: { onmessage: ((e: MessageEvent) => void) | null } | null = null; const quiet = console.warn; console.warn = () => {};
    const crew = hireCrew('drowned_abbey', () => { throw new Error('nobody should ask'); }, () => (sick ??= { onmessage: null, postMessage() {}, terminate() {} } as never) as unknown as Worker)!, steps = crew.fields();
    expect(steps.next().value).toBeNaN(); sick!.onmessage!({ data: { k: 'error', why: 'ill' } } as MessageEvent); const s = steps.next(); console.warn = quiet;
    expect(s).toEqual({ done: true, value: null }); expect(crew.laid('built', {}).next()).toEqual({ done: true, value: null });
  });
  it('are not waited for by somebody who does not let them answer', () => { expect(() => finish((function* () { yield NaN; return 1; })())).toThrow(/helper/); });
});
