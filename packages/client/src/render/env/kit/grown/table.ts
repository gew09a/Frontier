import { growthDef, type ScatterKind } from '@frontier/shared';
import type { DressKind } from '../biomes/types.ts';
import { grown } from './on.ts';

/**
 * Which model plays which of our kinds. What has no row stays as it is, and so does whatever is too large or too small for its model: a tree of theirs is stretched by
 * a fifth at most. Where something stands, what one bumps into and what can be cut is the server's, and none of it is asked here: it is the model that is made to fit.
 */
export interface GrownRow {
  model: string;
  /** Metres from the ground to its top, as it was delivered. Written here because who plants the cards has not seen the model. */
  high: number;
  /** So many times its own height it may be. */
  size: readonly [least: number, most: number];
  /** So broad is whatever one bumps into, half of it, in metres of the model: that becomes exactly as broad as ours. Without it everything is as broad as it is high. */
  girth?: number;
  /** `trunk`: only the trunk grows broader, up to the height where the boughs begin, metres. `all`: all of it, and what is cut off flat is made as high as `tall`. `even`: larger or smaller as a whole, by its breadth. */
  fit: { trunk: number } | 'all' | 'even';
  /** So high ours looks at size 1, metres, where that is not what one bumps into: our stumps are lower than their collider, and nobody should see them grow. */
  tall?: number;
  /** So many metres of the model, from the ground up, go along with a slope, and the rest stays upright. 0: all of it leans, as a rock does. */
  foot: number;
  /** Colours, one row for each look it comes in: leaves or stone, then what else its mask knows (moss, berries), then bark. Null: as delivered. */
  looks: readonly (readonly [main: string | null, second?: string | null, bark?: string | null])[];
  /** Up to which distance its finest shape is shown and from which one its plainest, as shares of the distance at which ours change. */
  near?: number; mid?: number;
  /** How far the tips of its leaves go in the wind, metres. */
  wind?: number;
}
/** A mossy oak, a dark one, and one on which the light lies. The colours it was delivered in are three times darker than the meadow. */
const OAK: GrownRow['looks'] = [['#829d4c', '#6c7a3a', '#816b57'], ['#728f48', '#64743a', '#7a6857'], ['#98a552', '#6c7a3a', '#857059']], STONE: GrownRow['looks'] = [['#908e89', '#8a8b62'], ['#85857f', '#7c8258'], ['#9a958a', '#8a8b62']];

export const GROWN: Readonly<Partial<Record<ScatterKind | DressKind, GrownRow>>> = {
  mossoak: { model: 'oak_grown_a', high: 16.7, size: [0.8, 1.2], girth: 0.62, fit: { trunk: 4.5 }, foot: 2.2, looks: OAK, wind: 0.34 },
  oak: { model: 'oak_grown_a', high: 16.7, size: [0.8, 1.2], girth: 0.62, fit: { trunk: 4.5 }, foot: 2.2, looks: OAK, wind: 0.34 },
  stump: { model: 'oak_grown_a_stump', high: 0.35, size: [0, 9], girth: 0.7, fit: 'all', tall: 1.3, foot: 0.3, looks: [[null, '#6c7a3a', '#816b57'], [null, '#64743a', '#7a6857']] },
  boulder: { model: 'boulder_a', high: 1.29, size: [0, 9], girth: 0.95, fit: 'even', foot: 0, looks: STONE },
  hazel: { model: 'hawthorn_a', high: 1.95, size: [0, 9], girth: 1.45, fit: 'even', foot: 1.6, looks: [['#739a4f', '#a3281f', '#716054'], ['#83a04c', '#a3281f', '#716054'], ['#688c4c', '#8c2a22', '#6a5a50']], wind: 0.16, near: 0.42, mid: 1 },
  thicket: { model: 'hawthorn_a', high: 1.95, size: [0, 9], girth: 1.6, fit: 'even', foot: 1.6, looks: [['#5c7c40', '#7a2434', '#665648'], ['#6c7a40', '#7a2434', '#665648']], wind: 0.16, near: 0.42, mid: 1 },
};
/** What covers the ground: one tuft of theirs in the place of one of ours, in the country's own colours (continent/cover.ts). */
export const GROWN_COVER = { tallgrass: { model: 'grass_tuft_a', high: 0.6, /** Larger than delivered, and so much lighter than the grey in its picture. */ size: 1.15, light: 3.8 } } as const;

/** Half as broad and as high as ours is at size 1: what a model has to be made to fit. Bushes have no trunk to bump into. */
const BUSHES: Readonly<Partial<Record<string, readonly [r: number, h: number]>>> = { hazel: [1.05, 1.35], thicket: [1.35, 1.3] };
export function oursOf(kind: string): { r: number; h: number } { const b = BUSHES[kind]; if (b) return { r: b[0], h: b[1] }; const d = growthDef(kind as ScatterKind); return { r: d.r, h: d.h }; }
/** So many times higher and broader than delivered it stands there at size 1. */
export function measure(kind: string, g: GrownRow): number { const o = oursOf(kind); return typeof g.fit === 'object' || !g.girth ? o.h / g.high : o.r / g.girth; }

export const rowOf = (kind: string): GrownRow | undefined => (GROWN as Readonly<Record<string, GrownRow | undefined>>)[kind];
/** Which of its looks something has that stands there, or -1: it is one of our own. */
export function grownLook(kind: string, s: number, seed: number): number {
  if (!grown.on) return -1;
  const g = rowOf(kind); if (!g) return -1;
  const k = measure(kind, g) * s; return k < g.size[0] || k > g.size[1] ? -1 : ((seed >>> 3) ^ (seed >>> 11)) % g.looks.length;
}
/** Models are asked for by a number: our own looks from nought upwards, theirs below it. */
export const theirs = (look: number): number => -1 - look;
/** What to ask for: one of theirs, or one of our own. */
export const formOf = (kind: string, s: number, seed: number, own = seed): number => { const l = grownLook(kind, s, seed); return l < 0 ? own : theirs(l); };
