import { hypot } from '../exact.ts';
import { type BiomeId, type BiomeMix, type Land, type RegionId, type RoadLine, type Site, type WaterAt } from './api.ts';
import { isUnder, trueX } from '../caves/under.ts';
import { forgetUnderland } from '../caves/list.ts';
import { forgetCells } from './ground.ts';
import { STUB_LAND } from './stub.ts';
import type { ScatterProp } from '../frontier/layout.ts';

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
export { createLand, GROUND_CELL, WATER_KINDS, type LandMeta, type LayerMeta, type Layers } from './land/index.ts';

let land: Land = STUB_LAND;
/** Puts the real land in place of the made-up one. Once per process, before anybody asks. */
export function installLand(l: Land): void { land = l; rimmed = null; forgetCells(); forgetUnderland(); }
/** The land itself, for bulk questions (`sampleGrid`, rivers, lakes). */
export const theLand = (): Land => land;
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
/** The few sites with a rim: a login asks for some thousand places. */
let rimmed: readonly Site[] | null = null;
/** The dungeon under the open sky within whose rim a place lies. Nobody builds, camps or grows anything there but the dungeon itself. */
export function rimAt(x: number, z: number): Site | null {
  for (const s of rimmed ??= land.sites.filter((q) => q.rim)) for (const rim of s.rim!) {
    let within = false; for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) { const [ax, az] = rim[i]!, [bx, bz] = rim[j]!; if (az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az)) within = !within; }
    if (within) return s;
  }
  return null;
}
export const cellScatter = (cx: number, cz: number): readonly ScatterProp[] => land.scatter(cx, cz);
export const newBiomeMix = (): BiomeMix => ({ a: 'meadow', b: 'meadow', c: 'meadow', wa: 1, wb: 0, wc: 0 });

/** How steep it is, as rise over run. */
export function contSlope(x: number, z: number, e = 1.6): number {
  return hypot(land.height(x + e, z) - land.height(x - e, z), land.height(x, z + e) - land.height(x, z - e)) / (2 * e);
}
