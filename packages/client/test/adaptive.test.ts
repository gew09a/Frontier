import { describe, expect, it } from 'vitest';
import { BLADES, createAdaptive, MIN_SCALE } from '../src/render/adaptive.ts';
import { bladeShare, bladeUniforms, broader, growBlades, setBlades, wantBlades } from '../src/render/env/blades.ts';

/** A machine: a fixed cost per picture, one that grows with the pixels, one for shadows, and one for all of the grass. */
const play = (a: ReturnType<typeof createAdaptive>, cost: { fixed: number; pixels: number; shadows: number; finish?: number; grass?: number }, seconds: number): number => {
  let t = 0, ms = 16.7;
  while (t < seconds * 1000) {
    // No screen shows more than its refresh rate.
    ms = Math.max(16.7, cost.fixed + cost.pixels * a.scale ** 2 + (a.shadows ? cost.shadows : 0) + (a.finish ? (cost.finish ?? 0) * a.scale ** 2 : 0) + (cost.grass ?? 0) * a.blades);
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

  /** What the owner's log said on Christmas Day: 60 pictures a second, 5.5 ms of the card, a second and more of standing still on every arrival. */
  const arrive = (a: ReturnType<typeof createAdaptive>, card: number | null): void => { for (const ms of [900, 1700, 620, 480, 300, 700, 260, 410, 90, 380, 270, 330, 1200, 300, 280, 90, 60, 310]) { if (card !== null) a.gpu(card); a.frame(ms); } };
  const smooth = (a: ReturnType<typeof createAdaptive>, seconds: number, card: number | null, ms = 16.7): void => { for (let t = 0, n = 0; t < seconds * 1000; t += ms) { if (card !== null && n++ % 12 === 0) a.gpu(card); a.frame(ms); } };

  it('does not hold the loading of a country against a machine, and gives everything to a card with room', () => {
    const a = createAdaptive(); a.excuse(14_000); arrive(a, 5.5);
    expect([a.scale, a.finish, a.shadows, a.blades, a.rich]).toEqual([1, true, true, 1, false]);
    smooth(a, 30, 5.5); expect(a.rich).toBe(true);
    // Riding into the next country without anybody saying so: the card has said before that it is bored.
    arrive(a, 5.5); expect([a.scale, a.finish, a.shadows, a.blades, a.rich]).toEqual([1, true, true, 1, true]);
  });
  it('draws the land in its shortest ranges only where the card itself is slow', () => {
    // The processor holds it up: the shadows go in the end, and nothing else.
    const a = createAdaptive(); let shadows = true; for (let i = 0; i < 4000 && shadows; i++) { a.gpu(5); a.frame(1000 / 9); shadows = a.shadows; }
    expect(a.shadows).toBe(false); expect(a.slow).toBe(false);
    // The card is slow, or says nothing and everything is slow.
    const b = createAdaptive(); for (let i = 0; i < 1500 && b.shadows; i++) b.frame(1000 / 5); expect(b.shadows).toBe(false); expect(b.slow).toBe(true);
    expect(createAdaptive(true).slow).toBe(true); expect(createAdaptive().slow).toBe(false);
  });
  it('takes the greatest detail back from a card that begins to labour, and does not go to and fro', () => {
    const a = createAdaptive(false, { rich: true }); expect(a.rich).toBe(true);
    smooth(a, 20, 10); expect(a.rich).toBe(true);
    smooth(a, 20, 14); expect(a.rich).toBe(false); smooth(a, 60, 10); expect(a.rich).toBe(false);
  });
  it('what was lost while something else held the machine up comes back, and less often each time', () => {
    const a = createAdaptive(); for (let i = 0; i < 90; i++) a.frame(240);
    expect(a.shadows).toBe(false);
    smooth(a, 260, null); expect([a.scale, a.finish, a.shadows, a.blades]).toEqual([1, true, true, 1]);
    let turns = 0, was = a.shadows;
    for (let i = 0; i < 1800; i++) { const slow = a.shadows; for (let t = 0; t < 1000; ) { const ms = slow ? 52 : 16.7; a.frame(ms); t += ms; } if (a.shadows !== was) { turns++; was = a.shadows; } }
    expect(turns).toBeLessThan(8);
  });

  it('takes nothing for good from a machine that is held to thirty pictures a second', () => {
    // A limit in the driver, a laptop on battery: whatever is left out, a picture takes a thirtieth of a second.
    for (const ms of [33.3, 25, 41]) {
      const a = createAdaptive(); for (let t = 0; t < 90_000; t += ms) a.frame(ms);
      expect([a.scale, a.finish, a.shadows, a.blades], `${ms} ms`).toEqual([1, true, true, 1]);
    }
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

  it('mows before it takes anything off the picture', () => {
    const a = createAdaptive();
    expect(play(a, { fixed: 4, pixels: 7, shadows: 2, finish: 2, grass: 9 }, 30)).toBeGreaterThan(50);
    expect([a.scale, a.finish, a.shadows]).toEqual([1, true, true]); expect(a.blades).toBeLessThan(1);
  });
  it('goes on to a smaller picture when the grass alone is not enough', () => {
    const a = createAdaptive();
    expect(play(a, { fixed: 4, pixels: 22, shadows: 2, grass: 8 }, 40)).toBeGreaterThan(50);
    expect(a.blades).toBe(BLADES.at(-1)); expect(a.scale).toBeLessThan(1);
  });
  it('lets it grow again where it was not to blame', () => {
    const a = createAdaptive();
    play(a, { fixed: 5, pixels: 24, shadows: 2, grass: 0.2 }, 40);
    expect(a.blades).toBe(1);
  });
  it('gives it back step by step when there is room, and tries less and less often where there is none', () => {
    const a = createAdaptive();
    play(a, { fixed: 4, pixels: 7, shadows: 2, grass: 14 }, 20); expect(a.blades).toBeLessThan(1);
    play(a, { fixed: 4, pixels: 5, shadows: 2, grass: 3 }, 60); expect(a.blades).toBe(1);
    // Just fast enough without the last step, too slow with it: it must not go up and down for ever.
    let turns = 0, was = a.blades; const cost = { fixed: 4, pixels: 7, shadows: 2, grass: 10 };
    for (let i = 0; i < 300; i++) { play(a, cost, 1); if (a.blades !== was) { turns++; was = a.blades; } }
    expect(turns).toBeLessThan(12);
  });
  it('makes up for missing blades by breadth, and changes nothing but numbers', () => {
    expect(broader(1)).toBe(1); for (let i = 1; i < BLADES.length; i++) expect(broader(BLADES[i]!)).toBeGreaterThan(broader(BLADES[i - 1]!)); expect(broader(BLADES.at(-1)!)).toBeLessThan(1.5);
    setBlades(0.35); expect(bladeShare()).toBe(0.35); expect(bladeUniforms.uBlades.value.y).toBeLessThan(1);
    setBlades(1); expect(bladeUniforms.uBlades.value.toArray()).toEqual([1, 1]);
    // In front of somebody's eyes it takes its time.
    wantBlades(0.52); expect(bladeShare()).toBe(1); growBlades(0.5); expect(bladeShare()).toBeLessThan(1); expect(bladeShare()).toBeGreaterThan(0.85); for (let i = 0; i < 20; i++) growBlades(0.5); expect(bladeShare()).toBe(0.52); setBlades(1);
  });
});
