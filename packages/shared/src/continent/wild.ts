import { cos, sin, sq } from '../exact.ts';
import type { EnemyId } from '../data/enemies.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { AT_HOME } from '../which.ts';
import type { EnemySpawn } from '../zones.ts';
import { CELL_M, CONTINENT_BOUNDS, type BiomeId, type RegionId } from './api.ts';
import { biomeAt, contRoadDistance, contSites, contSlope, regionAt, waterAt } from './index.ts';
import { REGIONS } from './regions.ts';

/**
 * What roams the Aldermark where nobody has written anything better yet: a plain population by region
 * and level, so that no country is empty. Content replaces it, region by region (see
 * server/src/sim/regions.ts); then nothing from here appears there any more.
 */
interface Pack { who: readonly EnemyId[]; /** Only in these biomes. */ in?: readonly BiomeId[]; roam?: number }

export const WILD_PACKS: Readonly<Record<RegionId, readonly Pack[]>> = {
  hollowdown: [{ who: ['wolf', 'wolf'] }, { who: ['boar'] }, { who: ['cutthroat', 'poacher'] }, { who: ['skeleton'] }],
  sallowfen: [{ who: ['bogling', 'bogling'] }, { who: ['bogling', 'bogling_caller'] }, { who: ['spinner'] }],
  elderwood: [{ who: ['spinner', 'spinner'] }, { who: ['bear'] }, { who: ['wolf', 'wolf', 'wolf'] }],
  skerrow: [{ who: ['cutthroat', 'cutthroat'] }, { who: ['poacher', 'cutthroat'] }, { who: ['bogling'] }],
  dawnreach: [{ who: ['cultist', 'skirmisher'] }, { who: ['cutthroat', 'poacher'] }, { who: ['boar', 'boar'] }],
  highmarch: [{ who: ['bear'] }, { who: ['brute'] }, { who: ['wolf', 'wolf'] }],
  amberveldt: [{ who: ['wolf', 'wolf', 'wolf'] }, { who: ['cutthroat', 'poacher'] }, { who: ['boar', 'boar'] }],
  jadewater: [{ who: ['spinner', 'spinner'] }, { who: ['bogling', 'bogling_caller'] }, { who: ['bear'] }],
  sunscar: [{ who: ['skeleton', 'skeleton'] }, { who: ['wight', 'skeleton'] }, { who: ['spinner'] }],
  frostmere: [{ who: ['wolf', 'wolf', 'wolf'] }, { who: ['bear'] }, { who: ['brute'] }],
  gloamwood: [{ who: ['wight'] }, { who: ['spinner', 'spinner'] }, { who: ['cultist', 'cultist'] }],
  palewaste: [{ who: ['skeleton', 'skeleton', 'wight'] }, { who: ['wight'] }, { who: ['barrow_guard'] }],
  cinderlands: [{ who: ['skirmisher', 'cultist'] }, { who: ['brute'] }, { who: ['cultist', 'cultist'] }],
  stormcrown: [{ who: ['brute'] }, { who: ['skirmisher', 'skirmisher'] }, { who: ['wight'] }],
  wyrmspine: [{ who: ['brute', 'skirmisher'] }, { who: ['skeleton', 'skeleton'] }, { who: ['barrow_guard'] }],
  riven: [{ who: ['brute', 'cultist'] }, { who: ['wight', 'wight'] }, { who: ['skirmisher', 'skirmisher', 'cultist'] }],
};

/** Metres between two values of the levels' lie. */
const LEVEL_GRID = 640;
const corner = (i: number, j: number): number => (hashString(`lvl ${i} ${j}`) % 1000) / 999;
/** How strong things are at this place: somewhere in the region's range, and much the same a little further on. */
export function wildLevel(x: number, z: number, region: RegionId): number {
  const u = x / LEVEL_GRID, v = z / LEVEL_GRID, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const t = (corner(i, j) * (1 - a) + corner(i + 1, j) * a) * (1 - b) + (corner(i, j + 1) * (1 - a) + corner(i + 1, j + 1) * a) * b, [lo, hi] = REGIONS[region].levels;
  // Blending pulls towards the middle; stretched, so that both ends of the range are met.
  const l = lo + (hi - lo) * Math.max(0, Math.min(1, (t - 0.5) * 1.7 + 0.5));
  // Over there it is power, and that has ten steps for one of these.
  return AT_HOME ? Math.round(l) : Math.round(l * 10) / 10;
}

/** Nobody makes camp on a slope steeper than this. */
const LEVEL_GROUND = 0.6;
/** From the edge of a road, and from the edge of a place people live in. */
const OFF_ROAD = 9, OFF_SITE = 28;
/** Packs per cell, on average. */
const DENSITY = 0.95;

/** Is this a spot where something wild may stand? For whoever places enemies on the continent, not only for this file. */
export function wildGround(x: number, z: number): boolean {
  if (regionAt(x, z) === null || waterAt(x, z) !== null || contSlope(x, z) > LEVEL_GROUND || contRoadDistance(x, z) < OFF_ROAD) return false;
  return !contSites().some((s) => sq(s.x - x) + sq(s.z - z) < sq(s.r + OFF_SITE));
}

/** The default population of one cell. The same every time. */
export function wildSpawns(cx: number, cz: number): EnemySpawn[] {
  const mx = (cx + 0.5) * CELL_M, mz = (cz + 0.5) * CELL_M, out: EnemySpawn[] = [], b = CONTINENT_BOUNDS;
  if (mx < b.minX || mx > b.maxX || mz < b.minZ || mz > b.maxZ) return out;
  const rng = mulberry32(hashString(`wild ${cx} ${cz}`)), first = Math.floor(rng() * 4), packs = rng() < DENSITY / 2 ? 2 : rng() < DENSITY ? 1 : 0;
  for (let i = 0; i < packs; i++) {
    // Quarters across from each other, so that one fight does not become two.
    const q = (first + i * 2) % 4, x = mx + (q & 1 ? 16 : -16) * (0.7 + rng() * 0.6), z = mz + ((q === 1 || q === 2) ? 16 : -16) * (0.7 + rng() * 0.6), pick = rng(), turn = rng() * Math.PI * 2;
    const region = regionAt(x, z);
    if (region === null || !wildGround(x, z)) continue;
    const biome = biomeAt(x, z), choice = WILD_PACKS[region].filter((p) => !p.in || p.in.includes(biome)), pack = choice[Math.floor(pick * choice.length)];
    if (!pack) continue;
    const level = wildLevel(x, z, region);
    pack.who.forEach((enemy, k) => {
      const a = turn + (k / pack.who.length) * Math.PI * 2, d = pack.who.length > 1 ? 2.4 : 0;
      out.push({ enemy, x: x + sin(a) * d, z: z + cos(a) * d, roam: pack.roam ?? (pack.who.length > 1 ? 3 : 5), level: level + (k === 0 && pack.who.length === 1 ? 1 : 0), respawnMs: 240_000 });
    });
  }
  return out;
}
