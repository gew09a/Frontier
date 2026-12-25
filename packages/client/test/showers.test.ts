import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { REGION_IDS, WEATHERS, weatherAt, type Structure, type WeatherKind } from '@frontier/shared';
import { readSlash } from '../src/game/slash.ts';
import { surfaceUniforms } from '../src/render/materials/index.ts';
import { clouded, createMoodMix } from '../src/render/env/continent/moods.ts';
import { allowWeather, noWeather, over, roofUniforms, spareWeather, underGate, weatherOver, wishWeather } from '../src/render/env/showers.ts';

afterEach(() => { wishWeather('auto'); allowWeather(() => true); spareWeather(() => false); noWeather(); vi.useRealTimers(); });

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
    // Nothing is wet before the first drop.
    for (let t = 0; t < 40 && over.fall < 0.1; t += 0.1) { weatherOver(0.1, 'briarvale', false); if (over.fall < 0.1) expect(over.wet).toBe(0); }
    for (let t = 0; t < 30; t += 0.1) weatherOver(0.1, 'briarvale', false); expect([over.sky, over.fall, over.wet]).toEqual([1, 1, 1]); expect(over.kind).toBe('shower');
    wishWeather('clear'); for (let t = 0; t < 16; t += 0.1) weatherOver(0.1, 'briarvale', false); expect(over.fall).toBe(0); expect(over.wet).toBeGreaterThan(0.3);
  });
  it('is what the country has: dust leaves nothing wet, and the switch in the settings ends all of it', () => {
    noWeather(); wishWeather('rain'); for (let t = 0; t < 40; t += 0.1) weatherOver(0.1, 'sunscar', false); expect(over.kind).toBe('dust'); expect(over.fall).toBe(1); expect(over.wet).toBe(0);
    allowWeather(() => false); for (let t = 0; t < 60; t += 0.1) weatherOver(0.1, 'sunscar', false); expect(over.sky + over.fall).toBe(0);
  });
  it('stays outside when one goes in', () => { noWeather(); wishWeather('rain'); weatherOver(0.1, 'briarvale', false); for (let t = 0; t < 40; t += 0.1) weatherOver(0.1, 'briarvale', false); const out = surfaceUniforms.uRained.value.x; for (let t = 0; t < 2; t += 0.1) weatherOver(0.1, 'briarvale', true); expect(out).toBe(1); expect(surfaceUniforms.uRained.value.x).toBeLessThan(0.2); });
  it('leaves whoever is new to Briarvale in good light, there and by itself only', () => {
    let at = 0; while (weatherAt('briarvale', at).fall < 0.9 || weatherAt('jadewater', at).kind !== 'shower') at += 20_000; vi.useFakeTimers({ now: at, toFake: ['Date'] });
    const see = (place: 'briarvale' | 'jadewater'): number => { noWeather(); weatherOver(0.1, place, false); return over.fall; }, there = weatherAt('jadewater', at).fall;
    expect(see('briarvale')).toBeGreaterThan(0.8); spareWeather(() => true); expect(see('briarvale') + over.sky + over.wet).toBe(0); expect(see('jadewater')).toBeCloseTo(there > 0 && over.sky < 0.45 ? 0 : there, 1);
    wishWeather('rain'); expect(see('briarvale')).toBe(1);
  });
  it('can be called for in the chat', () => { expect(readSlash('/weather rain')).toEqual({ t: 'weather', to: 'rain' }); expect(readSlash('/weather clear')).toEqual({ t: 'weather', to: 'clear' }); expect(readSlash('/weather')).toEqual({ t: 'weather', to: 'auto' }); expect(readSlash('/weather frogs')).toMatchObject({ t: 'say', error: true }); });
});

describe('a roof overhead', () => {
  it('is one in the passage of a gatehouse, whichever way it stands, and none under a gate that is only a frame or beside it', () => {
    const house = { kind: 'stone_gate', x: 100, z: 50, yaw: Math.PI / 2, s: 1, seed: 1 } as unknown as Structure, frame = { ...house, kind: 'palisade_gate' } as unknown as Structure;
    expect(underGate([house], 100, 52.4, 3)).toBe(true); expect(roofUniforms.uRoof.value.x).toBe(100); expect(underGate([house], 102.4, 50, 3)).toBe(false); expect(underGate([house], 100, 54, 3)).toBe(false); expect(underGate([frame], 100, 50, 3)).toBe(false);
  });
  it('dries the ground over a second and not from one picture to the next', () => {
    noWeather(); wishWeather('rain'); weatherOver(0.1, 'briarvale', false); for (let t = 0; t < 40; t += 0.1) weatherOver(0.1, 'briarvale', false);
    let was = surfaceUniforms.uRained.value.x; for (let i = 0; i < 90; i++) { weatherOver(1 / 60, 'briarvale', true); const now = surfaceUniforms.uRained.value.x; expect(was - now).toBeLessThan(0.03); was = now; } expect(was).toBeCloseTo(0.12, 2);
  });
});
