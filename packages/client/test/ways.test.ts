import { structureFeed } from '../src/render/env/continent/feed.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { landUniforms } from '../src/render/env/continent/ground.ts';
import { createWays, type Yard } from '../src/render/env/continent/ways.ts';

let now = 0;
afterEach(() => { vi.restoreAllMocks(); });
/** So long on this ground, frame by frame, as the land does it. How often a new picture was sent meanwhile. */
function stay(ways: ReturnType<typeof createWays>, ms: number, x = 0, z = 0): number {
  const was = (landUniforms.uNear.value as { version: number }).version;
  for (const end = now + ms; now < end; now += 16) { ways.update(x, z); ways.work(now + 0.001); }
  return (landUniforms.uNear.value as { version: number }).version - was;
}
const beaten = (x: number, z: number): number => { const at = landUniforms.uNearAt.value, t = landUniforms.uNear.value as unknown as { image: { data: Uint8Array; width: number } }, c = Math.floor((x - at.x) / 1.25), r = Math.floor((z - at.y) / 1.25); return t.image.data[(r * t.image.width + c) * 4 + 1]!; };

describe('the ground people have beaten', () => {
  it('is drawn anew for a yard that shows, once however many come at a time, and not at all for those elsewhere', () => {
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const ways = createWays([]), here: Yard[] = [{ x: 20, z: 10, r: 12, grade: 1 }], all = [...here];
    ways.setYards(all); expect(stay(ways, 3000)).toBe(1); expect(beaten(20, 10)).toBe(255); expect(beaten(-60, 40)).toBe(0);
    // Houses finished in the next country, sixty of them, each with everybody's yards handed over once more.
    for (let i = 0; i < 60; i++) { all.push({ x: 2000 + i * 9, z: 900, r: 8, grade: 0.34 }); ways.setYards([...all]); expect(stay(ways, 50)).toBe(0); }
    // Ten here, one after the other: one new picture when they are through.
    for (let i = 0; i < 10; i++) { all.push({ x: -60 + i, z: 40, r: 6, grade: 0.34 }); ways.setYards([...all]); expect(stay(ways, 100)).toBe(0); }
    expect(stay(ways, 2500)).toBe(1); expect(beaten(-55, 40)).toBeGreaterThan(200);
    // They may keep coming: nobody waits for more than a few seconds.
    let made = 0; for (let i = 0; i < 100; i++) { all.push({ x: 100, z: -100 + i, r: 5, grade: 0.34 }); ways.setYards([...all]); made += stay(ways, 100); } expect(made).toBeGreaterThan(0); expect(made).toBeLessThan(5);
    ways.dispose();
  });
  it('is there at once behind a loading screen', () => {
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const ways = createWays([]); ways.setYards([{ x: 0, z: 0, r: 10, grade: 1 }]); ways.update(0, 0); while (ways.work(0, true)); expect(beaten(0, 0)).toBe(255);
    ways.setYards([{ x: 0, z: 0, r: 10, grade: 1 }, { x: 50, z: 0, r: 10, grade: 1 }]); while (ways.work(0, true)); expect(beaten(50, 0)).toBe(255); ways.dispose();
  });
});

describe('what is trodden all over the land', () => {
  it('is handed over however much of it there is', () => {
    const one = { x: 0, z: 0, r: 1, grade: 0.3 }, many = Array.from({ length: 400_000 }, () => one), before = structureFeed.yards().length;
    structureFeed.add({ id: 'test-many', structures: () => [], yards: () => many }); expect(structureFeed.yards()).toHaveLength(before + many.length); structureFeed.remove('test-many');
  });
});

