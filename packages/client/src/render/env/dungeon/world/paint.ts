import { tone } from '../../../materials/index.ts';
import { surfaceId, type Surface } from '../../../materials/surfaces.ts';
import { drifted } from '../../../materials/way.ts';
import { clamp, dice, mix, step, swell, swells } from './dice.ts';
import type { Grime } from './mason.ts';

/**
 * The colours of what has grown and of what the wet has done to all of it. Rock is not one grey: a warm bed lies on a cold one, whole walls are paler
 * where something broke off, what looks up is green or dusty, and everything goes black towards the water.
 */
export interface RockPaint {
  /** Two shades of the stone, a band that is another stone, and where it is wet for good. */
  pale: string; dark: string; band: string; deep: string;
  /** What lies on ledges. */ top: string; tops: number;
  /** Up to so many metres over the water it is black and slimy. */ tide: number;
}
export const ROCK_PAINTS = {
  hollow: { pale: '#928c7b', dark: '#66655e', band: '#97805f', deep: '#23302d', top: '#59603a', tops: 0.55, tide: 2.6 },
  lime: { pale: '#aca693', dark: '#7e7b6e', band: '#b39c74', deep: '#33413a', top: '#64723f', tops: 0.7, tide: 4.5 },
} as const satisfies Record<string, RockPaint>;
type Rgb = readonly [number, number, number];
const known = new Map<string, Rgb>();
export const linear = (hex: string, on: Surface = 'stone'): Rgb => { let c = known.get(hex + on); if (!c) { const t = drifted(tone(hex).clone(), on); known.set(hex + on, (c = [t.r, t.g, t.b])); } return c; };
const to = (c: Float32Array, q: Rgb, t: number): void => { c[0] = mix(c[0]!, q[0], t); c[1] = mix(c[1]!, q[1], t); c[2] = mix(c[2]!, q[2], t); };

/** Paint of rock at a corner, into `c`; the fourth is how wet it is. */
export function rockPaint(p: RockPaint, water: number, seed: number): Grime {
  const pale = linear(p.pale), dark = linear(p.dark), band = linear(p.band), deep = linear(p.deep), top = linear(p.top, 'moss');
  return (x, y, z, nx, ny, nz, c) => {
    const wall = 1 - Math.abs(ny), t = clamp(0.5 + (swells(x / 15, y / 9, z / 15, seed) - 0.5) * 2.1), k = 0.92 + 0.16 * dice(Math.round(nx * 3) + Math.round(x / 7), Math.round(y / 6), Math.round(nz * 3) + Math.round(z / 7), seed);
    c[0] = mix(pale[0], dark[0], t) * k; c[1] = mix(pale[1], dark[1], t) * k; c[2] = mix(pale[2], dark[2], t) * k; c[3] = 0;
    // Another stone in some of the beds.
    const lie = y + 0.07 * x - 0.05 * z + 1.6 * swell(x / 17, 0.5, z / 17, seed + 21), b = swell(lie / 3.4, 3, 1, seed + 5);
    to(c, band, 0.7 * step(0.62, 0.74, b) * wall);
    // Where water has run down it for as long as it stands.
    const run = step(0.58, 0.8, swells(x / 2.3, y / 26, z / 2.3, seed + 13)) * step(0.35, 0.8, wall); to(c, deep, 0.55 * run); c[3] = 0.7 * run;
    to(c, top, p.tops * step(0.45, 0.85, ny) * step(0.35, 0.65, swells(x / 5, y / 5, z / 5, seed + 9)));
    const over = y - water, line = p.tide * (0.6 + 0.8 * swell(x / 6, 0.5, z / 6, seed + 3));
    if (over < line) { const s = step(1, 0.25, Math.max(0, over) / line); to(c, deep, 0.82 * s); c[3] = Math.max(c[3]!, s * 0.8); }
  };
}
/** What years in the wet have done to masonry: black at the foot, streaks under every course, green on what looks up. `floor`: where it stands. */
export function wetStone(floor: (x: number, z: number) => number, water: number, seed: number, much = 1): Grime {
  const deep = linear('#2a332c'), soot = linear('#241f1b'), moss = linear('#525c38', 'moss');
  return (x, y, z, nx, ny, nz, c) => {
    const over = Math.min(y - floor(x, z), y - water), foot = 1.2 + 1.8 * swell(x / 3, 0.5, z / 3, seed), t = step(1, 0.1, clamp(over / foot)), along = Math.abs(nx) > Math.abs(nz) ? z : x;
    to(c, deep, 0.62 * t * much); c[3] = 0.55 * t * much;
    const run = step(0.56, 0.8, swells(along / 1.1, y / 13, 5, seed + 4)) * (1 - Math.abs(ny)); to(c, soot, 0.42 * run * much); c[3] = Math.max(c[3]!, run * 0.5 * much);
    const w = swells(x / 9, y / 7, z / 9, seed + 7), k = 0.86 + 0.3 * w; c[0]! *= k; c[1]! *= k; c[2]! *= k;
    if (ny > 0.5) to(c, moss, 0.5 * step(0.4, 0.7, swells(x / 2.5, y, z / 2.5, seed + 8)) * much);
  };
}

/** Ground: two things it is made of and how much of the second there is at a corner, 0..1. The shader lets them run into each other. */
export interface GroundPaint { a: Surface; b: Surface; at(x: number, y: number, z: number, ny: number, c: Float32Array): number }
export function groundPaint(water: number, seed: number, o: { stone: string; earth: string; moss: string; wet: string }): GroundPaint {
  const s = linear(o.stone), e = linear(o.earth, 'earth'), m = linear(o.moss, 'moss'), w = linear(o.wet);
  return { a: 'stone', b: 'earth', at(x, y, z, ny, c) {
    const n = swells(x / 6, 0.5, z / 6, seed), t = step(0.42, 0.62, n) * step(0.7, 0.9, ny), k = 0.85 + 0.3 * swells(x / 2.3, 1, z / 2.3, seed + 1);
    c[0] = mix(s[0], e[0], t) * k; c[1] = mix(s[1], e[1], t) * k; c[2] = mix(s[2], e[2], t) * k; c[3] = 0.25 * step(0.5, 0.8, swells(x / 8, 2, z / 8, seed + 2));
    to(c, m, 0.5 * step(0.5, 0.75, swells(x / 4, 3, z / 4, seed + 5)));
    const over = y - water; if (over < 1.6) { const q = step(1.6, 0.1, over); to(c, w, 0.75 * q); c[3] = Math.max(c[3]!, q); }
    return t;
  } };
}
export const layerOf = (s: Surface): number => surfaceId(s) - 1;
