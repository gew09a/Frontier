import type { RegionId } from './continent/api.ts';
import { hashString } from './rng.ts';

/**
 * Weather that comes and goes. It is worked out from the clock on the wall, like the hour of the day: every player and the server
 * see the same shower at the same minute, and nobody has to send or save anything. In every hour and a half each country has one
 * spell of about ten minutes, at a time of its own; the sky closes first, then it falls, then it clears, and things dry last.
 */
export type WeatherKind = 'shower' | 'drizzle' | 'dust' | 'snowfall';
export type WeatherPlace = RegionId | 'briarvale';
/** Countries that are not in here have the sky they always have: where something is wrong the weather is part of it. */
export const WEATHERS: Readonly<Partial<Record<WeatherPlace, WeatherKind>>> = {
  briarvale: 'shower', hollowdown: 'shower', elderwood: 'shower', dawnreach: 'shower', highmarch: 'shower', skerrow: 'shower', amberveldt: 'shower', jadewater: 'shower', sallowfen: 'drizzle', sunscar: 'dust', frostmere: 'snowfall',
};
export interface Weather { readonly kind: WeatherKind | null; /** 0..1: how far the sky has closed, how hard it falls, how wet everything is. */ readonly sky: number; readonly fall: number; readonly wet: number }
export const CLEAR: Weather = { kind: null, sky: 0, fall: 0, wet: 0 };

/** One spell in each such stretch of time. */
export const SPELL_EVERY_MS = 90 * 60_000;
const MINUTE = 60_000, SHORTEST = 8 * MINUTE, LONGEST = 12 * MINUTE;
/** Before anything falls the sky needs this long; after it has stopped, this long to open, and things this long to dry. */
const CLOSING = 100_000, OPENING = 130_000, DRYING = 300_000;
const dice = (place: string, n: number, salt: number): number => (hashString(`${place}/${n}/${salt}`) >>> 0) / 4294967296;
const rise = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The spell of a place in the stretch of time that holds `now`: from when the sky begins to close until it is open again. */
export function spellAt(place: WeatherPlace, now: number): { from: number; to: number } | null {
  if (!WEATHERS[place]) return null;
  // Every place counts its stretches from another moment, so that no hour is a wet one everywhere.
  const shift = dice(place, 0, 1) * SPELL_EVERY_MS, n = Math.floor((now - shift) / SPELL_EVERY_MS), long = SHORTEST + dice(place, n, 2) * (LONGEST - SHORTEST);
  const from = shift + n * SPELL_EVERY_MS + dice(place, n, 3) * (SPELL_EVERY_MS - long - DRYING);
  return { from, to: from + long };
}

export function weatherAt(place: WeatherPlace, now: number): Weather {
  const kind = WEATHERS[place], s = spellAt(place, now); if (!kind || !s) return CLEAR;
  const t = now - s.from, ends = s.to - s.from - OPENING; if (t <= 0 || t >= ends + DRYING + OPENING) return CLEAR;
  const sky = rise(0, CLOSING, t) * (1 - rise(ends, ends + OPENING, t)), falling = rise(CLOSING * 0.6, CLOSING + 40_000, t) * (1 - rise(ends - 30_000, ends + 20_000, t));
  // It never falls evenly: heavier and lighter by turns.
  const fall = falling * (0.8 + 0.2 * Math.sin(t / 23_000) * Math.sin(t / 61_000 + 1));
  return { kind, sky, fall, wet: kind === 'dust' ? 0 : rise(CLOSING * 0.7, CLOSING + 90_000, t) * (1 - rise(ends, ends + DRYING, t)) };
}
