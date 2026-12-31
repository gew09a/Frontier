import { mulberry32 } from '@frontier/shared';
import { CRAG_SIZES, STACK_SIZES, type CragAny } from '@frontier/shared/frontline';
import { pillar } from './biomes/rocks.ts';
import { join, mix, part, stone, type Paint, type Prop } from './biomes/shapes.ts';
import type { Level, WildEntry } from './biomes/types.ts';

/** Pieces of cliff and rocks in the sea (shared/frontline/cragsBuilt.ts) as we make them ourselves: plain, for whoever has no models of the art team (grown/table.ts). */
const paint = (h: number): Paint => ({ c: (f) => (f.ny > 0.6 ? '#77784f' : f.g % 5 === 1 ? '#8c877c' : f.g % 3 ? '#6f6c63' : '#7d796f'), v: 0.09, top: 0.16, fade: [0, h * 0.3, 0.7], surf: 'stone' });
/** Slabs side by side, broken off along the same seams, deeper and shallower by turns. */
const wall = (kind: Exclude<CragAny, 'sea_stack'>): WildEntry => ({ variants: 2, build: (v: number, l: Level): Prop => {
  const { hx, hz, h } = CRAG_SIZES[kind], r = mulberry32(8800 + v * 37 + Math.round(h)), n = 3, w = hx / n;
  return [part(join(...Array.from({ length: n * 2 }, (_, i) => { const up = i >= n, at = i % n, tall = h * (up ? 0.34 : 0.4); return stone(r, [((at + 0.5) * 2 - n) * w, up ? h - tall * 0.9 : tall * 0.7, (up ? -0.12 : 0.14) * hz + (r() - 0.5) * 0.3 * hz], [w * 1.35, tall, hz * (up ? 1 : 1.2)], { detail: l === 2 ? 0 : l ? 1 : 2, cuts: 9, yaw: (r() - 0.5) * 0.3 }); })), paint(h))];
} });
const stack: WildEntry = { variants: 2, build: (v, l) => { const { r: R, h } = STACK_SIZES[v]!, r = mulberry32(8900 + v * 31); return [part(pillar(r, { h, levels: l === 2 ? 4 : l ? 6 : 13, n: l === 2 ? 6 : l ? 8 : 14, ledge: 0.07, wide: 1.1, at: (t) => ({ x: t * t * 0.8, z: 0, r: mix(R, R * 0.55, t) }) }), paint(h))]; } };
export const CRAG_KIT: Readonly<Record<CragAny, WildEntry>> = { cliff_low: wall('cliff_low'), cliff_mid: wall('cliff_mid'), cliff_high: wall('cliff_high'), sea_stack: stack };
