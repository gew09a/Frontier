import { describe, expect, it } from 'vitest';
import { spellAt, SPELL_EVERY_MS, WEATHERS, weatherAt, type WeatherPlace } from '../src/weather.ts';

const PLACES = Object.keys(WEATHERS) as WeatherPlace[], MIN = 60_000, T0 = 1_790_000_000_000;

describe('weather that comes and goes', () => {
  it('has a spell of eight to twelve minutes in every hour and a half, and the rest of the time the sky is open', () => {
    for (const p of PLACES) {
      let shut = 0, n = 0; for (let t = T0; t < T0 + 24 * SPELL_EVERY_MS; t += 5_000) { n++; if (weatherAt(p, t).sky > 0) shut++; }
      const minutes = (shut / n) * 90; expect(minutes, p).toBeGreaterThan(8); expect(minutes, p).toBeLessThan(12.5);
    }
  });
  it('is the same for everybody who asks at the same moment, and falls in different countries at different times', () => {
    for (const p of PLACES) expect(weatherAt(p, T0 + 12_345)).toEqual(weatherAt(p, T0 + 12_345));
    const from = PLACES.map((p) => Math.round(spellAt(p, T0 + SPELL_EVERY_MS)!.from / MIN)); expect(new Set(from).size).toBeGreaterThan(PLACES.length - 3);
  });
  it('comes slowly: nothing jumps from one second to the next, the sky closes before anything falls, and things dry last', () => {
    for (const p of PLACES) {
      let was = weatherAt(p, T0), firstSky = 0, firstFall = 0, lastFall = 0, lastWet = 0; const s = spellAt(p, T0 + SPELL_EVERY_MS)!;
      for (let t = s.from - MIN; t < s.to + 8 * MIN; t += 1000) {
        const w = weatherAt(p, t); if (t > s.from - MIN) for (const k of ['sky', 'fall', 'wet'] as const) expect(Math.abs(w[k] - was[k]), `${p} ${k}`).toBeLessThan(0.04);
        if (w.sky > 0.01 && !firstSky) firstSky = t; if (w.fall > 0.01 && !firstFall) firstFall = t; if (w.fall > 0.01) lastFall = t; if (w.wet > 0.01) lastWet = t; was = w;
      }
      expect(firstFall - firstSky, p).toBeGreaterThan(30_000); if (WEATHERS[p] !== 'dust') expect(lastWet - lastFall, p).toBeGreaterThan(2 * MIN);
    }
  });
  it('leaves the countries alone whose sky is part of what is wrong with them', () => { for (const p of ['gloamwood', 'cinderlands', 'stormcrown', 'riven'] as const) expect(weatherAt(p, T0)).toEqual({ kind: null, sky: 0, fall: 0, wet: 0 }); });
});
