export { alike, NEAR_LIKE, type NearBiome, type OldBiome } from './nearBiomes.ts';
import { hypot } from '../exact.ts';
import { CELL_M, type BiomeId, type BiomeMix, type Land, type RegionId, type RoadLine, type Site, type WaterAt } from './api.ts';
import { isUnder, trueX } from '../caves/under.ts';
import { forgetUnderland } from '../caves/list.ts';
import { countryIs } from '../dungeons/country.ts';
import { cellGround, forgetCells } from './ground.ts';
import { STUB_LAND } from './stub.ts';
import type { ScatterProp } from '../frontier/layout.ts';
import type { Collider } from '../world.ts';

export * from './api.ts';
export * from './regions.ts';
export * from './ground.ts';
export * from './collision.ts';
export * from './wild.ts';
export * from './walls.ts';
export * from './ways.ts';
export * from './growth.ts';
export * from './growthCell.ts';
export * from './fields.ts';
export * from './places.ts';
export { STUB_LAND } from './stub.ts';
export * from './joined.ts';
export { createLand, decodeLand, endRoads, guessRows, landFrom, GROUND_CELL, WATER_KINDS, type LandData, type LandMeta, type LayerMeta, type Layers } from './land/index.ts';

let land: Land = STUB_LAND;
/** Puts the real land in place of the made-up one. Once per process, before anybody asks. */
export function installLand(l: Land): void { land = l; forgetCells(); forgetUnderland(); }
/** The land itself, for bulk questions (`sampleGrid`, rivers, lakes). */
export const theLand = (): Land => land;
/** For as long as `f` runs another land answers, and nothing that is kept is forgotten: for what has to come out the same whether a neighbor's ground is here or not (frontline/near/here.ts, `onCoast`). */
export function askedOf<T>(l: Land, f: () => T): T { const was = land; land = l; try { return f(); } finally { land = was; } }
export const landInstalled = (): boolean => land !== STUB_LAND;

export const contHeight = (x: number, z: number): number => land.height(x, z);
/** Whoever is in a cave is in the region over it, and on no road and in no river of it (caves/under.ts). */
export const waterAt = (x: number, z: number): WaterAt | null => (isUnder(x) ? null : land.water(x, z));
export const biomeAt = (x: number, z: number): BiomeId => land.biome(x, z);
export const biomeMix = (x: number, z: number, out: BiomeMix): BiomeMix => land.biomes(x, z, out);
export const regionAt = (x: number, z: number): RegionId | null => land.region(trueX(x), z);
export const contRoadDistance = (x: number, z: number): number => (isUnder(x) ? 999 : land.road(x, z));
export const contRoads = (): readonly RoadLine[] => land.roads;
export const contSites = (): readonly Site[] => land.sites;
export const siteById = (id: string): Site | undefined => land.sites.find((s) => s.id === id);
interface Rim { site: Site; line: readonly (readonly [number, number])[]; x0: number; z0: number; x1: number; z1: number }
let rims: { of: Land; list: Rim[] } | null = null;
const rimsNow = (): Rim[] => (rims?.of === land ? rims : (rims = { of: land, list: land.sites.flatMap((site) => (site.rim ?? []).map((line) => { const x = line.map((p) => p[0]), z = line.map((p) => p[1]); return { site, line, x0: Math.min(...x), z0: Math.min(...z), x1: Math.max(...x), z1: Math.max(...z) }; })) })).list;
/** The dungeon under the open sky within whose rim a place lies. Nobody builds, camps or grows anything there but the dungeon itself. */
export function rimAt(x: number, z: number): Site | null {
  for (const { site, line, x0, z0, x1, z1 } of rimsNow()) {
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    let within = false; for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [ax, az] = line[i]!, [bx, bz] = line[j]!; if (az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az)) within = !within; }
    if (within) return site;
  }
  return null;
}
export const cellScatter = (cx: number, cz: number): readonly ScatterProp[] => (rimsNow().length ? land.scatter(cx, cz).filter((t) => !rimAt(t.x, t.z)) : land.scatter(cx, cz));
export const newBiomeMix = (): BiomeMix => ({ a: 'meadow', b: 'meadow', c: 'meadow', wa: 1, wb: 0, wc: 0 });

/** How steep it is, as rise over run. */
export function contSlope(x: number, z: number, e = 1.6): number {
  return hypot(land.height(x + e, z) - land.height(x - e, z), land.height(x, z + e) - land.height(x, z - e)) / (2 * e);
}

// A dungeon may be a piece of the country, and asks for it by this (dungeons/country.ts).
countryIs({
  installed: () => landInstalled(), height: (x, z) => contHeight(x, z),
  stands(x0, z0, x1, z1) {
    const scatter: ScatterProp[] = [], colliders: Collider[] = [], cell = (v: number): number => Math.floor(v / CELL_M);
    for (let cz = cell(z0); cz <= cell(z1); cz++) for (let cx = cell(x0); cx <= cell(x1); cx++) { const g = cellGround(cx, cz); scatter.push(...g.scatter); colliders.push(...g.colliders); }
    return { scatter, colliders };
  },
});
