import { describe, expect, it } from 'vitest';
import { BLADES, createAdaptive, MIN_SCALE, readSettled } from '../src/render/adaptive.ts';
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

  /** A card whose pictures wait for the next turn of a screen of sixty. `more`: how many times the points a dense screen has. */
  const waits = (a: ReturnType<typeof createAdaptive>, cost: { fixed: number; pixels: number }, seconds: number, says: boolean, more = 1): number => {
    let t = 0, shown = 0; a.dense(more);
    for (let n = 0; t < seconds * 1000; n++) {
      const card = cost.fixed + cost.pixels * a.scale ** 2 * (a.sharp ? more : 1) * (a.finish ? 1.15 : 1);
      shown = Math.max(1, Math.ceil(card / 16.67 - 0.02)) * 16.67;
      if (says && n % 12 === 0) a.gpu(card);
      a.frame(shown); t += shown;
    }
    return 1000 / shown;
  };

  it.each([[true, 'says how long it takes'], [false, 'does not']])('is not fooled by a screen that shows a picture only at its next turn; the card %s', (says) => {
    const a = createAdaptive();
    // 33 ms at the full size, 33 ms at three quarters, 17 at the end.
    expect(waits(a, { fixed: 9, pixels: 21 }, 60, says)).toBeGreaterThan(50);
    expect(a.scale).toBeLessThan(0.7);
  });

  it('does not take the full size back because the last step down from a small one changed nothing one could see', () => {
    // 33 ms at 0.61, where it was the last time, and 33 ms at the smallest: at the full size it would be 58.
    const a = createAdaptive(false, { settled: { scale: 0.85 ** 3, blades: 0.35, shadows: false, finish: false, slow: true } }); let most = 0;
    for (let i = 0; i < 60; i++) { waits(a, { fixed: 7, pixels: 51 }, 1, i > 30); most = Math.max(most, a.scale); }
    expect([a.scale, most]).toEqual([MIN_SCALE, 0.85 ** 3]);
  });

  it('does not go up and down for ever where the next larger picture is too much', () => {
    const a = createAdaptive(); waits(a, { fixed: 4, pixels: 20 }, 120, false);
    let changes = 0, last = a.scale;
    for (let i = 0; i < 6; i++) { waits(a, { fixed: 4, pixels: 20 }, 10, false); if (a.scale !== last) changes++; last = a.scale; }
    expect(changes).toBeLessThan(3);
  });

  /** A town that is too much for sixty whatever the size, and the country before it, which is not if the picture is small. */
  const TOWN = { fixed: 12, pixels: 20 }, LAND = { fixed: 6.6, pixels: 11 };
  it('does not take a heavy town for the end of all hope: the card says that the smaller picture was worth it', () => {
    const a = createAdaptive(); waits(a, TOWN, 90, true); expect(a.scale).toBe(MIN_SCALE);
    expect(waits(a, LAND, 60, true)).toBeGreaterThan(50); waits(a, TOWN, 90, true); expect(waits(a, LAND, 60, true)).toBeGreaterThan(50);
  });
  it('asks again after some minutes where the card says nothing', () => {
    const a = createAdaptive(); waits(a, { fixed: 15, pixels: 10 }, 60, false); expect(a.scale).toBe(1);
    // Now it would help: 21 ms in full, 12 at the smallest.
    waits(a, { fixed: 8, pixels: 13 }, 60, false); expect(a.scale).toBe(1);
    expect(waits(a, { fixed: 8, pixels: 13 }, 400, false)).toBeGreaterThan(50);
  });
  it('notices when it was wrong to go back to the full size', () => {
    // 33 ms, and 33 at the smallest in a place that is dearer: nothing gained, one would think. But the full picture takes 50 there.
    const a = createAdaptive(); waits(a, { fixed: 4, pixels: 24 }, 60, false); expect(a.scale).toBeLessThan(1);
    expect(waits(a, { fixed: 14, pixels: 32 }, 60, false)).toBeGreaterThan(25); expect(a.scale).toBe(MIN_SCALE);
  });

  it('gives a dense screen all of its points if the card has room for them, and takes them back first', () => {
    const strong = createAdaptive(); waits(strong, { fixed: 2, pixels: 3 }, 30, true, 2.56);
    expect(strong.sharp).toBe(true);
    const weak = createAdaptive(); waits(weak, { fixed: 3, pixels: 8 }, 60, true, 2.56);
    expect([weak.sharp, weak.scale]).toEqual([false, 1]);
    waits(strong, { fixed: 3, pixels: 8 }, 10, true, 2.56);
    expect([strong.sharp, strong.scale, strong.finish]).toEqual([false, 1, true]);
  });

  describe('a card of a weak kind, here for the first time', () => {
    it('begins with little, and one that is not weak has everything within a minute', () => {
      const a = createAdaptive(false, { light: true });
      expect([a.shadows, a.finish, a.slow]).toEqual([false, false, true]); expect(a.scale).toBeLessThan(0.7);
      waits(a, { fixed: 2, pixels: 4 }, 60, true);
      expect([a.scale, a.blades, a.shadows, a.finish, a.slow]).toEqual([1, 1, true, true, false]);
    });
    /** A strong one: so many seconds, and when the first thing changed. */
    const first = (a: ReturnType<typeof createAdaptive>, seconds: number, each: (t: number) => void = () => {}): number => {
      let n = 0;
      for (let t = 0; t < seconds * 1000; t += 16.7) { each(t); if (n++ % 12 === 0) a.gpu(3); if (a.frame(16.7)) return t / 1000; }
      return Infinity;
    };
    it('takes the first step up after ten calm seconds at the earliest', () => {
      const at = first(createAdaptive(false, { light: true }), 60);
      expect(at).toBeGreaterThan(10); expect(at).toBeLessThan(20);
    });
    it('gets nothing more in the middle of a fight, and ten seconds of calm after it', () => {
      const a = createAdaptive(false, { light: true });
      a.fight(true); expect(first(a, 60)).toBe(Infinity);
      a.fight(false); expect(first(a, 60)).toBeGreaterThan(10);
      // Also when it had begun to go up already, and the fight is a short one.
      const at = first(a, 60, (t) => a.fight(t > 500 && t < 900)); expect(at).toBeGreaterThan(10);
    });
    it('still gives up what is too much in a fight', () => {
      const a = createAdaptive(false, { light: true }); a.fight(true);
      waits(a, { fixed: 9, pixels: 60 }, 20, true);
      expect(a.scale).toBe(MIN_SCALE);
    });
    it('stays with little where more is too much, and does not try again and again', () => {
      const a = createAdaptive(false, { light: true });
      waits(a, { fixed: 9, pixels: 30 }, 60, true);
      let changes = 0; for (let i = 0; i < 12; i++) { const was = a.scale; waits(a, { fixed: 9, pixels: 30 }, 10, true); if (a.scale !== was) changes++; }
      expect(changes).toBeLessThan(3); expect(a.shadows).toBe(false);
    });
    it('gets all that is asked of the card where something else holds it to thirty, and nothing more that is asked of the processor', () => {
      const a = createAdaptive(false, { light: true }); let n = 0;
      for (let t = 0; t < 120_000; t += 33.3) { if (n++ % 12 === 0) a.gpu(6 * a.scale ** 2); a.frame(33.3); }
      // Nobody can tell a battery from two slow cores, and there are more of those.
      expect([a.scale, a.blades, a.finish]).toEqual([1, 1, true]); expect([a.shadows, a.slow]).toEqual([false, true]);
      for (let t = 0; t < 60_000; t += 16.7) { if (n++ % 12 === 0) a.gpu(6 * a.scale ** 2); a.frame(16.7); }
      expect([a.shadows, a.slow]).toEqual([true, false]);
    });
    it('goes by what is known of it from the last time, not by its kind', () => {
      const settled = { scale: 1, blades: 1, shadows: true, finish: true, slow: false }, a = createAdaptive(false, { light: true, settled });
      expect([a.scale, a.shadows]).toEqual([1, true]);
    });
  });

  it('leaves the size alone when the player has said it, and gives up the rest', () => {
    const a = createAdaptive(); a.hold(true);
    play(a, { fixed: 5, pixels: 40, shadows: 2, finish: 14 }, 60);
    expect([a.scale, a.finish]).toEqual([1, false]);
    a.hold(false); play(a, { fixed: 5, pixels: 40, shadows: 2 }, 60);
    expect(a.scale).toBeLessThan(1);
  });

  it('gives the full picture back where pixels are not the problem', () => {
    const a = createAdaptive();
    play(a, { fixed: 32, pixels: 0.5, shadows: 1 }, 40);
    expect([a.scale, a.shadows]).toEqual([1, true]);
  });

  describe('a weak machine that comes back', () => {
    /** As a school Chromebook may be: neither the shadows nor the full picture can be had. */
    const WEAK = { fixed: 22, pixels: 60, shadows: 25, finish: 25, grass: 8 };
    const all = (a: ReturnType<typeof createAdaptive>): unknown[] => [a.scale, a.blades, a.shadows, a.finish, a.slow];
    it('begins where it ended up, and has nothing to change', () => {
      const a = createAdaptive(); expect(a.settled).toBeNull(); play(a, WEAK, 120);
      expect(a.settled).not.toBeNull(); expect(a.shadows).toBe(false);
      const b = createAdaptive(false, { settled: readSettled(JSON.parse(JSON.stringify(a.settled))) }); expect(all(b)).toEqual(all(a));
      let changes = 0; for (let i = 0; i < 1500; i++) if (b.frame(1000 / 25)) changes++;
      expect(changes).toBe(0);
    });
    it('is not what a strong one is taken for: it begins with everything, as it did the last time', () => {
      const best = { scale: 1, blades: 1, shadows: true, finish: true, slow: false };
      expect(createAdaptive(false, { rich: true, settled: best }).rich).toBe(true);
      expect(createAdaptive(false, { rich: true, settled: { ...best, shadows: false } }).rich).toBe(false);
      expect(createAdaptive(false, { rich: false, settled: best }).rich).toBe(false);
    });
    it('gets everything back if it was only a bad day', () => {
      const a = createAdaptive(false, { settled: { scale: MIN_SCALE, blades: BLADES.at(-1)!, shadows: false, finish: false, slow: true } });
      play(a, { fixed: 4, pixels: 6, shadows: 2 }, 260); expect(all(a)).toEqual([1, 1, true, true, false]);
    });
    it('says nothing while it is still being found out, and nothing for a program that paints', () => {
      const a = createAdaptive(); play(a, WEAK, 8); expect(a.settled).toBeNull();
      const b = createAdaptive(true); play(b, WEAK, 120); expect(b.settled).toBeNull();
    });
    it('does not believe everything that stands in the memory of a browser', () => {
      for (const v of [null, undefined, 3, 'x', {}, { scale: 0.1, blades: 1 }, { scale: 4, blades: 1 }, { scale: NaN, blades: 1 }, { scale: 0.7, blades: 0.4 }]) expect(readSettled(v)).toBeNull();
      expect(readSettled({ scale: 0.7, blades: 1 })).toEqual({ scale: 0.7, blades: 1, shadows: true, finish: true, slow: false });
    });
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
