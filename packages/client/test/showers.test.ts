import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { REGION_IDS, WEATHERS, type WeatherKind } from '@frontier/shared';
import { readSlash } from '../src/game/slash.ts';
import { surfaceUniforms } from '../src/render/materials/index.ts';
import { clouded, createMoodMix } from '../src/render/env/continent/moods.ts';
import { allowWeather, noWeather, over, weatherOver, wishWeather } from '../src/render/env/showers.ts';

afterEach(() => { wishWeather('auto'); allowWeather(() => true); noWeather(); });

describe('weather over the player', () => {
  it('never hides an enemy at 35 m: in the heaviest of it the air takes a tenth more at most, and three fifths of the light stay', () => {
    for (const id of REGION_IDS) {
      const kind: WeatherKind | undefined = WEATHERS[id]; if (!kind) continue;
      const mix = createMoodMix(() => id, () => 'meadow', () => null), light = (): number => { const m = mix.now, y = (c: THREE.Color): number => c.r * 0.3 + c.g * 0.56 + c.b * 0.14; return y(m.sun) * m.sunI * 0.75 + y(m.sky) * m.hemiI; };
      mix.update(1, 0, 0, 0); const fair = light(), far = 35 * mix.now.sight; clouded(mix.now, kind, 1, 1);
      expect(35 * mix.now.sight - far, id).toBeLessThan(0.1); expect(light() / fair, id).toBeGreaterThan(0.6);
    }
  });
  it('comes over a few seconds when somebody asks for it, and goes again', () => {
    weatherOver(0.016, 'briarvale', false); wishWeather('clear'); for (let t = 0; t < 60; t += 0.1) weatherOver(0.1, 'briarvale', false); expect(over.sky + over.fall + over.wet).toBe(0);
    wishWeather('rain'); weatherOver(0.1, 'briarvale', false); expect(over.sky).toBeLessThan(0.05); expect(over.fall).toBe(0);
    for (let t = 0; t < 30; t += 0.1) weatherOver(0.1, 'briarvale', false); expect([over.sky, over.fall, over.wet]).toEqual([1, 1, 1]); expect(over.kind).toBe('shower');
    wishWeather('clear'); for (let t = 0; t < 16; t += 0.1) weatherOver(0.1, 'briarvale', false); expect(over.fall).toBe(0); expect(over.wet).toBeGreaterThan(0.3);
  });
  it('is what the country has: dust leaves nothing wet, and the switch in the settings ends all of it', () => {
    noWeather(); wishWeather('rain'); for (let t = 0; t < 40; t += 0.1) weatherOver(0.1, 'sunscar', false); expect(over.kind).toBe('dust'); expect(over.fall).toBe(1); expect(over.wet).toBe(0);
    allowWeather(() => false); for (let t = 0; t < 60; t += 0.1) weatherOver(0.1, 'sunscar', false); expect(over.sky + over.fall).toBe(0);
  });
  it('stays outside when one goes in', () => { noWeather(); wishWeather('rain'); weatherOver(0.1, 'briarvale', false); for (let t = 0; t < 40; t += 0.1) weatherOver(0.1, 'briarvale', false); const out = surfaceUniforms.uRained.value.x; weatherOver(0.1, 'briarvale', true); expect(out).toBe(1); expect(surfaceUniforms.uRained.value.x).toBeLessThan(0.2); });
  it('can be called for in the chat', () => { expect(readSlash('/weather rain')).toEqual({ t: 'weather', to: 'rain' }); expect(readSlash('/weather clear')).toEqual({ t: 'weather', to: 'clear' }); expect(readSlash('/weather')).toEqual({ t: 'weather', to: 'auto' }); expect(readSlash('/weather frogs')).toMatchObject({ t: 'say', error: true }); });
});
