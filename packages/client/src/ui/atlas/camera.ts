import { NEAR_ON } from '@frontier/shared';

/** Where one looks at the map from. Metres of the land in the middle, and px per metre. The zone and the continent lie in the same metres, so one is a closer look at the other. */
export interface Eye { readonly x: number; readonly z: number; readonly k: number }
/** The hole one looks through, px, and how much of its right side the list covers: the middle of the map is the middle of what is left. */
export interface Hole { readonly w: number; readonly h: number; readonly pad: number }
export type Level = 'zone' | 'continent';
interface Box { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }

/** The sheet of the zone, metres (scripts/worldgen/atlas/zone.py), and what of it may come to the middle. */
export const ZONE_SHEET: Box = { x0: -8000, z0: -4400, x1: 8000, z1: 4400 };
const ZONE_ROAM: Box = { x0: -5000, z0: -4400, x1: NEAR_ON ? 8000 : 5000, z1: 4400 };
/** Of the continent (continent.py): one and a half times 32768 m wide. */
const M = 32768, CX = 0.3135, CY = 0.533;
export const CONTINENT_SHEET: Box = { x0: -CX * M, z0: -CY * M, x1: (1.5 - CX) * M, z1: (1 - CY) * M };
/** So much closer than all of it one may come. */
export const MOST = 6.5;

export const toX = (e: Eye, o: Hole, x: number): number => (x - e.x) * e.k + (o.w - o.pad) / 2;
export const toY = (e: Eye, o: Hole, z: number): number => (z - e.z) * e.k + o.h / 2;
export const fromX = (e: Eye, o: Hole, px: number): number => e.x + (px - (o.w - o.pad) / 2) / e.k;
export const fromY = (e: Eye, o: Hole, py: number): number => e.z + (py - o.h / 2) / e.k;

/** The whole zone from top to bottom, with a little haze round it: 8200 of its 8800 m. */
export const wholeZone = (o: Hole): Eye => ({ x: 0, z: 20, k: o.h / 8200 });
/** The continent, filling the hole: what is cut off is open water in the south. */
export function wholeContinent(o: Hole): Eye {
  const s = CONTINENT_SHEET, w = o.w - o.pad, k = Math.max(o.h / (s.z1 - s.z0), w / (s.x1 - s.x0)), half = o.h / 2 / k;
  return { x: (s.x0 + s.x1) / 2, z: Math.min(s.z1 - half, s.z0 + half), k };
}
const within = (v: number, half: number, lo: number, hi: number, else_: number): number => (half * 2 >= hi - lo ? else_ : Math.max(lo + half, Math.min(hi - half, v)));
/** Never past the edge of the sheet, never closer than it is painted. */
export function keepIn(e: Eye, o: Hole): Eye {
  const all = wholeZone(o), k = Math.max(all.k, Math.min(all.k * MOST, e.k)), b = ZONE_ROAM;
  return { k, x: within(e.x, (o.w - o.pad) / 2 / k, b.x0, b.x1, all.x), z: within(e.z, o.h / 2 / k, b.z0 + 320, b.z1 - 280, all.z) };
}
/** Closer by so much, and what lies under (px, py) stays there. */
export function closer(e: Eye, o: Hole, by: number, px: number, py: number): Eye {
  const all = wholeZone(o).k, k = Math.max(all, Math.min(all * MOST, e.k * by)), x = fromX(e, o, px), z = fromY(e, o, py);
  return keepIn({ k, x: x - (px - (o.w - o.pad) / 2) / k, z: z - (py - o.h / 2) / k }, o);
}
/** On the way from one look to another: whatever stays in its place under both does so in between. */
export function between(a: Eye, b: Eye, t: number): Eye {
  if (t >= 1) return b;
  const far = Math.log(b.k / a.k), k = a.k * Math.exp(far * t), u = Math.abs(far) < 1e-3 ? t : (1 / k - 1 / a.k) / (1 / b.k - 1 / a.k);
  return { k, x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
}
export const near = (a: Eye, b: Eye): boolean => Math.abs(a.x - b.x) * b.k < 0.25 && Math.abs(a.z - b.z) * b.k < 0.25 && Math.abs(a.k / b.k - 1) < 1e-3;

/**
 * Three steps of the zone map. 0: whose is what, where the front runs, the ways out, my quest. 1: besides, whoever has a quest, grounds with roving
 * enemies, dungeons, whoever is on the road. 2: besides, pickets, caves and single people. More at once and nobody reads any of it.
 */
export type Step = 0 | 1 | 2;
export const stepOf = (k: number, o: Hole): Step => { const near_ = k / wholeZone(o).k; return near_ < 1.55 ? 0 : near_ < 3.1 ? 1 : 2; };
/** How much of the zone's own sheet is there while one goes out to the continent: it fades as it gets small. */
export const zoneShare = (k: number, o: Hole): number => { const all = wholeZone(o).k, far = wholeContinent({ ...o, pad: 0 }).k, t = Math.max(0, Math.min(1, (Math.log(k / far) / Math.log(all / far) - 0.25) / 0.55)); return t * t * (3 - 2 * t); };
