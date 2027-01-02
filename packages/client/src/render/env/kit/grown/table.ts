import { growthDef, type ScatterKind } from '@frontier/shared';
import type { CragAny } from '@frontier/shared/frontline';
import type { CoverId, DressKind } from '../biomes/types.ts';
import { grown } from './on.ts';

/**
 * Which models play which of our kinds. What has no row stays as it is, and so does whatever is too large or too small for every model of its row: a tree of theirs is
 * stretched by a fifth at most. Where something stands, what one bumps into and what can be cut is the server's, and none of it is asked here: it is the model that is
 * made to fit.
 */
/** Colours: leaves or stone, then berries, moss and bark. Left out: as delivered. */
export interface Dyes { main?: string; berries?: string; moss?: string; bark?: string }
export interface Look extends Dyes {
  model: string;
  /** What it is chosen by, metres of the model: of a tree how high it is, of a stump, rock or bush half its breadth. The packer measures the rest. Written here because who plants the pictures of far trees has not seen the model. */
  is: number;
}
export interface GrownRow {
  looks: readonly Look[];
  /** `tree`: as high as ours, and its trunk as broad as what one bumps into. `stump`: as broad as ours, and as high as `tall`. `even`: larger or smaller as a whole, by its breadth. */
  fit: 'tree' | 'stump' | 'even';
  /** So many times as large as it was delivered it may be. */
  size: readonly [least: number, most: number];
  /** So high ours looks at size 1, metres, where that is not what one bumps into: our stumps are lower than their collider, and nobody should see them grow. */
  tall?: number;
  /** So many metres of the model, from the ground up, go along with a slope, and the rest stays upright. 0: all of it leans, as a rock does. */
  foot: number;
  /** Leaves that hang lower than this, metres at size 1, are left out. Branches down to the ground make a wall of a wood in which one sees forty metres far today, and whoever fights there has to see. */
  bare?: number;
  /** Square metres of leaves ours has at size 1, near and from afar, every leaf counted once: so much of theirs is kept (bake.ts). */
  leaves?: readonly [near: number, far: number];
  /** Up to which distance its finest shape is shown and from which one its plainest, as shares of the distance at which ours change. */
  near?: number; mid?: number;
  /** How far the tips of its leaves go in the wind, metres. */
  wind?: number;
}
const look = (model: string, is: number, dyes: Dyes = {}): Look => ({ model, is, ...dyes });
/** No tree of ours is of one colour with its neighbours: every shape comes in these, too. */
const each = (shapes: readonly (readonly [string, number])[], ...dyes: Dyes[]): Look[] => dyes.flatMap((d) => shapes.map(([m, is]) => look(m, is, d)));
const tree = (looks: readonly Look[], leaves: readonly [number, number], more: Partial<GrownRow> = {}): GrownRow => ({ looks, leaves, fit: 'tree', size: [0.65, 1.2], foot: 2.2, wind: 0.34, ...more });

const crag = (m: string): GrownRow => ({ looks: [look(`${m}_a`, 1), look(`${m}_b`, 1)], fit: 'even', size: [0, 9], foot: 0 });

const OAKS = [['oak_grown_a', 16.7], ['oak_grown_b', 18.4], ['oak_grown_c', 14.8], ['oak_grown_d', 19.1]] as const, OLD = [['oak_old_a', 23.7]] as const;
const BEECHES = [['beech_grown_a', 23.5], ['beech_grown_b', 27], ['beech_grown_c', 20.1]] as const, SPRUCES = [['spruce_grown_a', 27], ['spruce_grown_b', 32], ['spruce_grown_c', 23.5]] as const, BIRCHES = [['birch_grown_a', 14.5], ['birch_grown_b', 17.1], ['birch_grown_c', 12]] as const;

export const GROWN: Readonly<Partial<Record<ScatterKind | DressKind | CragAny, GrownRow>>> = {
  mossoak: tree([...each(OAKS, {}, { main: '#98a552' }), ...each(OLD, {}, { main: '#728f48' })], [2090, 1900]),
  oak: tree([...each(OLD, {}, { main: '#98a552' }, { main: '#728f48' }), ...each(OAKS, {})], [1840, 1370]),
  // One in six has begun to turn, as ours do.
  beech: tree([...each(BEECHES, {}, { main: '#7a9a4a' }), look('beech_grown_a', 23.5, { main: '#b08a3e' })], [2370, 2090]),
  // The same trees in Eastwood Vale (biomes/mild.ts). Whatever is red there is a red oak, and one looks for it by that: the others are gold and copper.
  redoak: tree([...each(OAKS, { main: '#863822' }, { main: '#964426' }), ...each(OLD, { main: '#7c301e' })], [1940, 1860]), goldbeech: tree(each(BEECHES, { main: '#a87c30' }, { main: '#a86a2e' }, { main: '#96702c' }), [2650, 1830]), goldbirch: tree(each(BIRCHES, { main: '#b29436' }, { main: '#b27c30' }), [720, 590]),
  windthorn: tree([look('hawthorn_tree_a', 5.9, { main: '#626a4a' }), look('hawthorn_tree_b', 6.9, { main: '#6d7350' })], [240, 220], { foot: 1.3, wind: 0.2 }),
  silverbirch: tree(each(BIRCHES, { main: '#b4c4ae' }, { main: '#9fb49a' }), [716, 618]), violetthorn: tree([look('hawthorn_tree_a', 5.9, { main: '#8a68bc' }), look('hawthorn_tree_b', 6.9, { main: '#a383cc' })], [330, 277], { foot: 1.3, wind: 0.2 }),
  spruce: tree(each(SPRUCES, {}, { main: '#668c60' }), [560, 230], { wind: 0.2, bare: 9 }),
  larch: tree([look('larch_grown_a', 25), look('larch_grown_a', 25, { main: '#b0ac58' })], [300, 120], { wind: 0.24, bare: 8 }), fir: tree([look('fir_grown_a', 26), look('fir_grown_a', 26, { main: '#5c8462' })], [1330, 700], { wind: 0.2, bare: 9 }),
  birch: tree(each(BIRCHES, {}, { main: '#b0a850' }), [400, 270]), willow: tree([look('willow_grown_a', 13.4), look('willow_grown_b', 12.2)], [800, 590], { wind: 0.5 }),
  fieldelm: tree([look('elm_grown_a', 22.2), look('elm_grown_a', 22.2, { main: '#869c50' })], [2350, 1540], { size: [0.6, 1.2] }), poplar: tree([look('poplar_grown_a', 19.3), look('poplar_grown_a', 19.3, { main: '#98a94e' })], [1130, 760]),
  seapine: tree([look('sea_pine_a', 13.6), look('sea_pine_a', 13.6, { main: '#647f4e' })], [560, 360], { size: [0.6, 1.2], wind: 0.24 }), snag: tree([look('dead_tree_a', 14.3), look('dead_tree_b', 12.5)], [130, 60], { wind: 0.05 }),
  hawthorn: tree([look('hawthorn_tree_a', 5.9), look('hawthorn_tree_b', 6.9)], [330, 250], { foot: 1.3, wind: 0.2 }), appletree: tree([look('apple_blossom_a', 5.7), look('apple_blossom_b', 5.4)], [350, 250], { foot: 1.4, wind: 0.2 }),
  stump: { looks: [look('oak_grown_a_stump', 0.78), look('oak_grown_b_stump', 0.8), look('oak_grown_c_stump', 0.77), look('oak_grown_d_stump', 0.76)], fit: 'stump', size: [0, 9], tall: 1.3, foot: 0.3 },
  boulder: { looks: [look('boulder_a', 0.99), look('boulder_b', 0.97), look('boulder_c', 0.82), look('boulder_large_a', 1.69), look('boulder_large_b', 1.99), look('boulder_a', 0.99, { main: '#85857f' }), look('boulder_large_a', 1.69, { main: '#9a958a' })], fit: 'even', size: [0.65, 1.2], foot: 0 },
  hazel: { looks: [look('hawthorn_a', 1.45), look('hawthorn_b', 1.5), look('hawthorn_a', 1.45, { main: '#83a04c' }), look('hawthorn_b', 1.5, { main: '#688c4c' })], fit: 'even', size: [0, 9], foot: 1.6, wind: 0.16, near: 0.42, mid: 1 },
  thicket: { looks: [look('bramble_a', 1.5), look('bramble_b', 1.7), look('hawthorn_a', 1.6, { main: '#5c7c40' })], fit: 'even', size: [0, 9], foot: 0.9, wind: 0.1, near: 0.42, mid: 1 },
  // One for each look of shared/frontline/cragsBuilt.ts, in its order and as large as delivered: the walls one bumps into are theirs.
  cliff_low: crag('cliff_4'), cliff_mid: crag('cliff_8'), cliff_high: crag('cliff_16'), sea_stack: crag('sea_stack'),
  heatherbush: { looks: [look('heather_a', 0.7), look('heather_b', 0.9)], fit: 'even', size: [0, 9], foot: 0.4, wind: 0.05 },
};
/**
 * What covers the ground: a tuft of theirs in the place of one of ours, in the country's own colours (continent/cover.ts). `size`: so many times larger than
 * delivered; `light`: so much lighter than the grey in its picture. (Their tall grass is a stand of ripe ears, painted yellow for good: a whole meadow of it is a corn field.)
 */
export const GROWN_COVER: Readonly<Partial<Record<CoverId, { model: string; size: number; light: number; wind: number }>>> = {
  tallgrass: { model: 'grass_tuft_a', size: 1.25, light: 3.2, wind: 0.2 }, fern: { model: 'fern_a', size: 1.05, light: 2.8, wind: 0.08 }, reeds: { model: 'reeds_a', size: 0.92, light: 2.4, wind: 0.12 },
};

/** Half as broad and as high as ours is at size 1: what a model has to be made to fit. Bushes have nothing to bump into. */
const BUSHES: Readonly<Partial<Record<string, readonly [r: number, h: number]>>> = { hazel: [1.05, 1.35], thicket: [1.35, 1.3], heatherbush: [0.7, 0.55], cliff_low: [1, 1], cliff_mid: [1, 1], cliff_high: [1, 1], sea_stack: [1, 1] };
export function oursOf(kind: string): { r: number; h: number } { const b = BUSHES[kind]; if (b) return { r: b[0], h: b[1] }; const d = growthDef(kind as ScatterKind); return { r: d.r, h: d.h }; }
/** So many times as large as delivered a look stands there at size 1. `is`: what the packer has measured, if one knows it. */
export function measure(kind: string, g: GrownRow, l: Look, is = l.is): number { const o = oursOf(kind); return (g.fit === 'tree' ? o.h : o.r) / is; }

export const rowOf = (kind: string): GrownRow | undefined => (GROWN as Readonly<Record<string, GrownRow | undefined>>)[kind];
/** Which of the looks of a kind something has that stands there, or -1: it is one of our own. Of those that need not be stretched too much for it, whichever its seed says. */
export function grownLook(kind: string, s: number, seed: number): number {
  if (!grown.on) return -1;
  const g = rowOf(kind); if (!g) return -1;
  const fits = (l: Look): boolean => { const k = measure(kind, g, l) * s; return k >= g.size[0] && k <= g.size[1]; };
  let n = 0; for (const l of g.looks) if (fits(l)) n++; if (n === 0) return -1;
  let at = ((seed >>> 3) ^ (seed >>> 11)) % n; for (let i = 0; i < g.looks.length; i++) if (fits(g.looks[i]!) && at-- === 0) return i;
  return -1;
}
/** Models are asked for by a number: our own looks from nought upwards, theirs below it. */
export const theirs = (l: number): number => -1 - l;
/** What to ask for: one of theirs, or one of our own. */
export const formOf = (kind: string, s: number, seed: number, own = seed): number => { const l = grownLook(kind, s, seed); return l < 0 ? own : theirs(l); };
