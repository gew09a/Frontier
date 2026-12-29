import { atan2, cos, hypot, sin } from '../../exact.ts';
import type { Doing } from '../../data/pastimes.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { PLACE_SIZE } from '../size.ts';
import type { NodeDef } from '../types.ts';
import { BYRE, HALL, HIDE, HUT, HUT_LOW, LODGE, TENT, WIDE } from './kinds.ts';
import { placeOf, type Home, type PlaceKind } from './types.ts';

/**
 * What the quarters of a place of theirs are: each lobe of its level ground (`NodeDef.ground`) is one, with houses, work and squads of its own. layouts/quarters.ts
 * puts them on the ground. A group comes in at an edge and goes through them one after the other; the middle, where whoever commands has his seat, is the last.
 */
/** What a squad is about when nobody disturbs it, and so what its ground looks like. */
export type GroundKind = 'guard' | 'fire' | 'drill' | 'sleep' | 'work' | 'patrol' | 'hard';
export interface Theme { /** In a sentence, behind "the". */ readonly name: string; readonly homes: readonly Home[]; /** Its squads, whoever one meets first at the front; round and round if there are more. */ readonly squads: readonly GroundKind[]; /** Pens with beasts in them. */ readonly pens: number; /** What lies about between the houses. */ readonly odds: readonly string[] }
export const THEMES = {
  kin: { name: 'kin houses', homes: [LODGE, HUT, HUT_LOW, WIDE, HUT, HIDE, HUT_LOW, LODGE, HUT, WIDE], squads: ['guard', 'fire', 'patrol', 'fire', 'sleep'], pens: 1, odds: ['vhar_hide', 'chop_block', 'log_pile', 'pelt_rack'] },
  kraal: { name: 'cattle yard', homes: [BYRE, WIDE, HUT_LOW, BYRE, HIDE, HUT, BYRE, WIDE], squads: ['guard', 'work', 'fire', 'patrol', 'sleep'], pens: 4, odds: ['haystack', 'dung_heap', 'trough', 'hand_cart'] },
  drill: { name: 'drill ground', homes: [LODGE, TENT, HUT, TENT, HUT_LOW, TENT, TENT, HUT], squads: ['guard', 'drill', 'sleep', 'drill', 'fire', 'patrol'], pens: 0, odds: ['weapon_rack', 'log_pile', 'vhar_post', 'sack_heap'] },
  craft: { name: 'work yards', homes: [WIDE, HUT, LODGE, HUT_LOW, HIDE, WIDE, HUT_LOW], squads: ['guard', 'work', 'work', 'patrol', 'fire'], pens: 1, odds: ['vhar_hide', 'coal_sacks', 'log_pile', 'cut_stones'] },
  stores: { name: 'store houses', homes: [LODGE, BYRE, WIDE, HUT_LOW, LODGE, BYRE, HUT], squads: ['guard', 'sleep', 'work', 'fire', 'patrol'], pens: 1, odds: ['sack_heap', 'barrels', 'hand_cart', 'cart'] },
  great: { name: 'great halls', homes: [HALL, LODGE, WIDE, HALL, HUT, LODGE, HALL, WIDE, HUT_LOW], squads: ['guard', 'fire', 'drill', 'patrol', 'sleep'], pens: 0, odds: ['vhar_post', 'vhar_hide', 'log_pile', 'pelt_rack'] },
  middle: { name: 'middle', homes: [LODGE, HUT, WIDE, HUT_LOW, HUT, HIDE, LODGE], squads: ['guard', 'fire', 'drill', 'guard', 'sleep'], pens: 0, odds: ['vhar_post', 'vhar_hide', 'carved_post', 'pelt_rack'] },
} as const satisfies Readonly<Record<string, Theme>>;
export type ThemeId = keyof typeof THEMES;
/** By kind of place: what the lobes are, the one farthest from the middle first; how many houses in each of them, and in the middle; and how many have an officer: the last ones. */
export const QUARTERS: Readonly<Record<PlaceKind, { readonly themes: readonly ThemeId[]; readonly homes: number; readonly middle: number; readonly officers: number; readonly fields: number; /** What runs round the middle, at least so far from it, and what between two other quarters. */ readonly inner?: { readonly kind: StructureKind; readonly least: number }; readonly between?: StructureKind }>> = {
  post: { themes: ['drill', 'stores', 'kraal'], homes: 3, middle: 3, officers: 1, fields: 0 },
  works: { themes: ['craft', 'kin', 'craft', 'stores'], homes: 8, middle: 6, officers: 2, fields: 0, between: 'vhar_fence' },
  village: { themes: ['kraal', 'kin', 'craft', 'kin'], homes: 13, middle: 9, officers: 2, fields: 7, between: 'vhar_fence' },
  warcamp: { themes: ['drill', 'stores', 'drill', 'kraal'], homes: 17, middle: 8, officers: 3, fields: 0, inner: { kind: 'spike_wall', least: 30 }, between: 'vhar_fence' },
  town: { themes: ['kraal', 'kin', 'craft', 'stores', 'great'], homes: 30, middle: 18, officers: 3, fields: 6, inner: { kind: 'vhar_wall', least: 48 }, between: 'spike_wall' },
};
export interface Lobe { readonly x: number; readonly z: number; readonly r: number; readonly theme: ThemeId; readonly last: boolean }
const made = new WeakMap<NodeDef, readonly Lobe[]>();
/** The quarters of a place in the order in which one comes to them, the middle last. Empty where the map has drawn no ground. */
export function lobesOf(d: NodeDef): readonly Lobe[] {
  const had = made.get(d); if (had) return had; const { ground } = d, q = QUARTERS[placeOf(d)]; if (!ground?.length || d.ring === 0) { made.set(d, []); return []; }
  const sides = ground.slice(1).map((g) => ({ g, d: g[0] ** 2 + g[1] ** 2 })).sort((a, b) => b.d - a.d).map(({ g }) => g), out = [...sides.map(([x, z, r], i): Lobe => ({ x: d.x + x, z: d.z + z, r, theme: q.themes[i % q.themes.length]!, last: false })), { x: d.x + ground[0]![0], z: d.z + ground[0]![1], r: ground[0]![2], theme: 'middle' as const, last: true }];
  made.set(d, out); return out;
}
/** The outline of the ground, and of everything that has a fixed place on it, whoever commands above all: a point every so many metres, out to the farthest. No place is a circle, and a wall round one is not either. */
export function outline(d: NodeDef): { x: number; z: number; /** A corner that something with a fixed place needs. */ fixed?: true }[] {
  const lobes = lobesOf(d); if (!lobes.length) return []; const l = [...lobes, { ...d.banner, r: 14 }, { ...d.captain, r: 17 }, { ...d.yard, r: 17 }, ...d.plots.map((p) => ({ x: p.x, z: p.z, r: Math.max(p.w, p.d) / 2 + 6 }))], R = Math.max(...l.map((o) => hypot(o.x - d.x, o.z - d.z) + o.r)), n = Math.max(12, Math.min(36, Math.round((6.2832 * R) / 27)));
  // Something at the rim would lie outside of a line from one point to the next: there the nearest point moves to where it is.
  const corners: { a: number; fixed?: true }[] = Array.from({ length: n }, (_, i) => ({ a: (i / n) * 6.283185 })); for (const p of l.slice(lobes.length)) { const a = (atan2(p.x - d.x, p.z - d.z) + 6.283185) % 6.283185, k = Math.round((a / 6.283185) * n) % n; if (hypot(p.x - d.x, p.z - d.z) > 40 && !corners[k]!.fixed) corners[k] = { a: k === 0 && a > 3 ? a - 6.283185 : a, fixed: true }; }
  return corners.map(({ a, fixed }) => { const sx = sin(a), sz = cos(a); let t = 0; for (const o of l) { const px = o.x - d.x, pz = o.z - d.z, along = px * sx + pz * sz, off = px * px + pz * pz - along * along; if (off < o.r * o.r) t = Math.max(t, along + Math.sqrt(o.r * o.r - off)); } return { x: d.x + sx * t * 0.97, z: d.z + sz * t * 0.97, ...(fixed ? { fixed } : {}) }; });
}
/** Sizes of the squads that so many men make: as even as it goes. The rules count in the same way (server war/squads.ts). */
export function sizesOf(men: number, [least, most]: readonly [number, number]): number[] { if (men < 1) return []; const n = Math.max(1, Math.round(men / ((least + most) / 2))); return Array.from({ length: n }, (_, i) => Math.floor(men / n) + (i < men % n ? 1 : 0)); }
/** Metres a squad of such a place wants to itself. */
export const groundR = (kind: PlaceKind): number => 3.1 + 0.22 * PLACE_SIZE[kind].squad[1];

/** One of them, on his feet or not: where, and what at. */
export interface SquadMan { readonly x: number; readonly z: number; readonly yaw: number; readonly habit?: { readonly doing: Doing; readonly x: number; readonly z: number } }
export interface Squad {
  readonly key: string; readonly quarter: string; readonly kind: GroundKind; readonly x: number; readonly z: number; readonly yaw: number; readonly r: number;
  readonly men: readonly SquadMan[]; /** Its round, there and back. */ readonly way?: readonly { readonly x: number; readonly z: number }[];
  /** Before a door near by: whoever is missing comes out there again. */ readonly door: { readonly x: number; readonly z: number };
}
