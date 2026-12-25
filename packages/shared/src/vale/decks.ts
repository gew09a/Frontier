import { atan2, cos, hypot, sin, sq } from '../exact.ts';
import type { StructureKind } from '../frontier/layout.ts';
import { BRIDGE_UP } from './brook.ts';
import { VALE_STRUCTURES } from './built.ts';
import { MAGE } from './rooms.ts';

/**
 * Boards one can stand on. The land is one sheet; these lie over it: docks one walks out on, and a stair round a tower.
 * Feet, eyes and arrows know them because valeHeight() does; the ground that is drawn does not. A step up is never
 * higher than a foot lifts, or one could not get on; the edges are edges.
 */
const RISE = 0.3774;
/** The watch stair: a stone core five metres square, and four flights round it that never pass over each other. */
export const STAIR = { core: 2.6, out: 4.6, top: 8, h1: 7.2 * RISE, h2: 12.4 * RISE, h3: 17.6 * RISE } as const;
function stair(u: number, v: number): number | null {
  const { core: C, out: O, top, h1, h2, h3 } = STAIR;
  if (Math.abs(u) > O || Math.abs(v) > O) return null;
  if (Math.abs(u) <= C && Math.abs(v) <= C) return top;
  if (v > C) return u >= C ? h1 : ((u + O) / (C + O)) * h1;
  if (u > C) return v < -C ? h2 : h1 + ((C - v) / (2 * C)) * (h2 - h1);
  if (v < -C) return u < -C ? h3 : h2 + ((C - u) / (2 * C)) * (h3 - h2);
  return Math.min(top, h3 + ((v + C) / 3.6) * (top - h3));
}
/** Straight out over the water, with a sill at the landward end. */
const planks = (half: number, from: number, to: number, top: number) => (u: number, v: number): number | null => (Math.abs(u) > half || v < from - 1 || v > to ? null : top - Math.max(0, from + 0.5 - v) * 0.8);
/** A bridge: half as wide, half as long, and how much higher in the middle. */
const arch = (half: number, long: number, rise: number) => (u: number, v: number): number | null => (Math.abs(u) > half || Math.abs(v) > long + 0.6 ? null : BRIDGE_UP - 0.05 + rise * Math.max(0, 1 - sq(v / long)) - Math.max(0, Math.abs(v) - long) * 0.7);
/** The lord's gallery in the hall of Thornkeep, four metres up, and the stair along the west wall. */
const gallery = (u: number, v: number): number | null => {
  if (u > -11.5 && u < -3.3 && v > 2.4 && v < 6.5) return 4;
  return u > -11.4 && u < -9.45 && v > -4.3 && v <= 2.4 ? Math.max(0, Math.min(4, ((v + 4.2) / 6.6) * 4)) : null;
};
/** The stair inside the Redsash's tower, in units of the model (the tower stands at 1.4): round the wall from beside the door, and a landing where the wall is gone. */
export const RED_STAIR = { from: 0.75, to: 4.2, end: 5.5, top: 5.4 } as const;
const RED = 1.4;
const redStair = (u: number, v: number): number | null => {
  const q = hypot(u, v) / RED, a = (atan2(u, v) + Math.PI * 2) % (Math.PI * 2), f = RED_STAIR; if (q < 1.88 || q > 3.5 || a < f.from || a > f.end) return null;
  return Math.min(1, (a - f.from) / (f.to - f.from)) * f.top * RED;
};
/** Round the Old Oak: steps let into the bark, and a landing at a hollow seven metres up, where people leave things. */
export const OAK_STAIR = { inner: 3.1, outer: 5.1, from: 0.35, to: 4.75, end: 6.05, top: 7.2 } as const;
const oakStair = (u: number, v: number): number | null => {
  const o = OAK_STAIR, q = hypot(u, v), a = (atan2(u, v) + Math.PI * 2) % (Math.PI * 2); if (q < o.inner - 0.3 || q > o.outer || a < o.from || a > o.end) return null;
  return Math.min(1, (a - o.from) / (o.to - o.from)) * o.top;
};
/** Round Quillon's tower: he built it when he noticed that the one inside went to a different room every time. */
export const MAGE_STAIR = { inner: 3.3, outer: 5, from: 0.55, to: 5.2, end: 6.05 } as const;
const mageStair = (u: number, v: number): number | null => {
  const o = MAGE_STAIR, q = hypot(u, v), a = (atan2(u, v) + Math.PI * 2) % (Math.PI * 2);
  if (hypot(u - MAGE.x, v - MAGE.z) < MAGE.r + 0.1 || (q <= o.inner && a > 5.25 && a < 6.0)) return MAGE.up;
  return q < o.inner || q > o.outer || a < o.from || a > o.end ? null : Math.min(1, (a - o.from) / (o.to - o.from)) * MAGE.up;
};
const DECKS: Readonly<Partial<Record<StructureKind, { reach: number; /** Only one of this size has it. */ size?: number; at(u: number, v: number): number | null }>>> = {
  mage_tower: { reach: 5.1, at: mageStair }, oak_stair: { reach: 5.2, at: oakStair }, broken_tower: { reach: 5, size: RED, at: redStair }, stair_tower: { reach: 6.6, at: stair }, keep: { reach: 14, at: gallery }, dock: { reach: 7.4, at: planks(1.12, -3.9, 7.05, 0.4) }, /* The same curve the bridges are built on (kit/vale/bridges.ts), and a sill at both ends. */ stone_bridge: { reach: 7.6, at: arch(2.7, 6.6, 0.55) }, plank_bridge: { reach: 6.6, at: arch(1.72, 5.6, 0.22) }, outlook: { reach: 7.8, at: planks(2.3, -4, 7, 0.4) }, boardwalk: { reach: 3.3, at: (u, v) => (Math.abs(u) > 1.1 || Math.abs(v) > 3.05 ? null : 0.4) },
};
export interface Deck { kind: StructureKind; x: number; z: number; reach: number; /** Height over its own base at a point of the map, null beside it. */ over(x: number, z: number): number | null; /** Metres to the edge of a dock; for other boards it is always far. */ away(x: number, z: number): number }
let decks: Deck[] | null = null;
export const valeDecks = (): readonly Deck[] => (decks ??= VALE_STRUCTURES.flatMap((s) => {
  const d = DECKS[s.kind]; if (!d || (d.size !== undefined && s.s !== d.size)) return [];
  const c = cos(s.yaw), n = sin(s.yaw);
  return [{ kind: s.kind, x: s.x, z: s.z, reach: d.reach, over: (x: number, z: number) => { const dx = x - s.x, dz = z - s.z; return d.at(dx * c - dz * n, dx * n + dz * c); }, away: (x: number, z: number) => { if (s.kind !== 'dock') return 99; const dx = x - s.x, dz = z - s.z; return hypot(Math.max(0, Math.abs(dx * c - dz * n) - 1.12), Math.max(0, -3.9 - dx * n - dz * c, dx * n + dz * c - 7.05)); } }];
}));
