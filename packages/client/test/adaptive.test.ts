import { describe, expect, it } from 'vitest';
import { createAdaptive, MIN_SCALE } from '../src/render/adaptive.ts';

/** A machine: a fixed cost per picture, one that grows with the pixels, and one for shadows. */
const play = (a: ReturnType<typeof createAdaptive>, cost: { fixed: number; pixels: number; shadows: number; finish?: number }, seconds: number): number => {
  let t = 0, ms = 16.7;
  while (t < seconds * 1000) {
    // No screen shows more than its refresh rate.
    ms = Math.max(16.7, cost.fixed + cost.pixels * a.scale ** 2 + (a.shadows ? cost.shadows : 0) + (a.finish ? (cost.finish ?? 0) * a.scale ** 2 : 0));
    a.frame(ms);
    t += ms;
  }
  return 1000 / ms;
};

describe('finding a resolution', () => {
  it('leaves a fast machine alone', () => {
    const a = createAdaptive();
    play(a, { fixed: 4, pixels: 6, shadows: 2 }, 60);
    expect([a.scale, a.shadows]).toEqual([1, true]);
  });

  it('goes down until a weak card keeps up, and keeps its shadows', () => {
    const a = createAdaptive();
    expect(play(a, { fixed: 5, pixels: 22, shadows: 2 }, 30)).toBeGreaterThan(50);
    expect(a.scale).toBeGreaterThan(MIN_SCALE);
    expect(a.shadows).toBe(true);
  });

  it('gives up the finish before the picture gets small', () => {
    const a = createAdaptive();
    expect(play(a, { fixed: 4, pixels: 13, shadows: 2, finish: 14 }, 30)).toBeGreaterThan(50);
    expect(a.shadows).toBe(true);
    expect(a.scale).toBeGreaterThan(0.6);
  });

  it('two pictures a second: smallest picture and no shadows within twenty seconds', () => {
    const a = createAdaptive();
    play(a, { fixed: 120, pixels: 300, shadows: 100 }, 20);
    expect([a.scale, a.shadows]).toEqual([MIN_SCALE, false]);
  });

  it('gives the full picture back where pixels are not the problem', () => {
    const a = createAdaptive();
    play(a, { fixed: 32, pixels: 0.5, shadows: 1 }, 40);
    expect([a.scale, a.shadows]).toEqual([1, true]);
  });

  it('a hitch or a hidden tab changes nothing, and it goes up again when it can', () => {
    const a = createAdaptive();
    for (const ms of [16, 900, 16, 16, 120_000, 16, 400, 300]) a.frame(ms);
    expect(a.scale).toBe(1);
    play(a, { fixed: 5, pixels: 30, shadows: 2 }, 20);
    expect(a.scale).toBeLessThan(1);
    play(a, { fixed: 3, pixels: 5, shadows: 2 }, 60);
    expect(a.scale).toBe(1);
  });

  it('without a graphics card begins where it would end up, and never builds the shaders anew', () => {
    const a = createAdaptive(true);
    for (let round = 0; round < 2; round++) {
      expect([a.scale, a.shadows, a.finish]).toEqual([MIN_SCALE, false, false]);
      for (let i = 0; i < 400; i++) { a.frame(180); expect(a.shadows).toBe(false); expect(a.finish).toBe(false); }
      a.reset();
    }
  });
});
