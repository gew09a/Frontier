import { withinArea, type NearPlace } from '../../continent/joined.ts';
import { CONTINENT_BOUNDS, type RegionId } from '../../continent/api.ts';
import type { Bounds } from '../../world.ts';
import type { CountryDef } from '../types.ts';
import { LAID_NEAR } from './laid.ts';
import { NEAR_ON } from './switch.ts';
import { NEAR_ZONES, type NearId } from './zones.ts';

/**
 * The zones round the coast, and the one behind them, that one can walk into (docs/worldgen.md, "Land by place"). A line here, a folder with its files in shared/assets/frontline, and its gate stands open. They are no
 * lands of the war yet: no place of the plan lies there, the front ends at the coast's border, and all of it is Vhar ground far behind their lines.
 */
export interface NearLand extends NearPlace { readonly name: string; /** The way out of the coast that leads there (exits.ts); none for a zone behind the others, which has a `door` in its place: where one comes in, and which way is in. */ readonly exit: string; readonly door?: readonly [x: number, z: number, yaw: number]; /** Its other ways out, each with a gate that is shut: x, z, which way is in. */ readonly ends: readonly (readonly [x: number, z: number, yaw: number])[]; /** Gates between it and another neighbor: open. */ readonly through: NearLand['ends']; readonly countries: readonly CountryDef[] }
/** Name, countries and what is said of them stand in zones.ts; here is what a country's own beasts are worth. */
const zone = (id: NearId, exit: string, power: readonly [number, number], more: Readonly<Record<string, readonly [number, number]>> = {}): NearLand => ({ id, name: NEAR_ZONES[id].name, exit, ...LAID_NEAR[id], countries: NEAR_ZONES[id].countries.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb, power: more[c.id] ?? power })) });
const ALL: readonly NearLand[] = [
  zone('eastwood', 'eastgate', [150, 170], { f_eastrim: [155, 175] }),
  zone('moors', 'moor_pass', [150, 170]), zone('westcape', 'coast_road', [150, 170]), zone('southcape', 'cape_road', [150, 170]),
  // Behind two of them, and a step stronger; not beyond 175, or nobody's gear would do (frontPower.test.ts). It comes last: where it meets its neighbors it lies on top.
  { ...zone('forest', '', [162, 175]), door: [LAID_NEAR.eastwood.through[1][0], LAID_NEAR.eastwood.through[1][1], LAID_NEAR.eastwood.through[1][2] + Math.PI] },
];
export const NEAR_LANDS: readonly NearLand[] = NEAR_ON ? ALL : [];
/** In whose ground a spot lies, whether its file is there or not; null: the coast's, or nobody's. */
export const nearAt = (x: number, z: number): NearLand | null => { for (let k = NEAR_LANDS.length - 1; k >= 0; k--) if (withinArea(NEAR_LANDS[k]!.area, x, z) > 0) return NEAR_LANDS[k]!; return null; };
/** Metres to its border from outside; 0 within it. */
export const metersTo = (n: NearLand, x: number, z: number): number => Math.max(0, -withinArea(n.area, x, z));
const COUNTRIES: ReadonlySet<string> = new Set(NEAR_LANDS.flatMap((n) => n.countries.map((c) => c.id)));
export const isNearCountry = (id: RegionId | null): boolean => id !== null && COUNTRIES.has(id);

/** The square within which people can be at all, the coast and its neighbors: for whoever keeps something for every few metres of it. */
export const WALKED: Bounds = (() => { const c = 4352, xs = NEAR_LANDS.flatMap((n) => n.area.map((p) => p[0])), zs = NEAR_LANDS.flatMap((n) => n.area.map((p) => p[1])), lo = (v: number): number => Math.floor(v / 64) * 64, hi = (v: number): number => Math.ceil(v / 64) * 64; return NEAR_ON ? { minX: lo(Math.min(-c, ...xs)), maxX: hi(Math.max(c, ...xs)), minZ: lo(Math.min(-c, ...zs)), maxZ: hi(Math.max(c, ...zs)) } : CONTINENT_BOUNDS; })();

/** So near to a border a neighbor's land is fetched, and so far from it and for so long nobody may be before it is given up again: metres, ms. The page begins earlier: it has a wire between. */
export const NEAR_M = { server: 900, page: 1500, leave: 1800 } as const, NEAR_REST_MS = 5 * 60_000;
