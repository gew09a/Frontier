import { hashString, mulberry32 } from '../rng.ts';
import type { ScatterKind, ScatterProp } from '../frontier/layout.ts';
import { CELL_M, type BiomeId, type BiomeMix, type Land, type RegionId, type Site, type WaterAt } from './api.ts';

/**
 * A land made of a few waves, good enough to walk on: hills, a sea in the west, one river, a spine of
 * mountains. It answers until the real one is installed, and in tests that need no more than this.
 */
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const riverX = (z: number): number => -1500 + 420 * Math.sin(z * 0.0011) + 160 * Math.sin(z * 0.0037 + 1);

function height(x: number, z: number): number {
  const spine = Math.exp(-(((x - 1300 - 300 * Math.sin(z * 0.0009)) / 620) ** 2));
  let h = 26 + 14 * Math.sin(x * 0.006 + 0.4) * Math.cos(z * 0.0053) + 6 * Math.sin(x * 0.021 + z * 0.017) + spine * (330 + 120 * Math.sin(z * 0.004) + 60 * Math.sin(x * 0.02) * Math.sin(z * 0.018));
  // The sea in the west and all around.
  const shore = Math.min(x + 4500 + 260 * Math.sin(z * 0.002), 5000 - Math.abs(x), 5000 - Math.abs(z));
  h = h * smooth(0, 420, shore) - 30 * (1 - smooth(-300, 60, shore));
  const d = Math.abs(x - riverX(z));
  if (z > -2600 && d < 130) { const bed = 4 - z * 0.0014; h = Math.min(h, bed - 3 + (Math.max(0, h - bed) + 3) * smooth(12, 130, d)); }
  return h;
}

function water(x: number, z: number): WaterAt | null {
  const h = height(x, z);
  if (z > -2600 && Math.abs(x - riverX(z)) < 40) { const level = 3.2 - z * 0.0014; if (h < level && level > 0) return { kind: 'river', level, depth: level - h, flowX: 0, flowZ: 1.2 }; }
  return h < 0 ? { kind: 'sea', level: 0, depth: -h, flowX: 0, flowZ: 0 } : null;
}

function region(x: number, z: number): RegionId | null {
  if (height(x, z) < -8) return null;
  if (Math.abs(x - 1300) < 520) return z < -2600 ? 'wyrmspine' : z < 600 ? 'stormcrown' : 'highmarch';
  if (x > 1300) return z < -1800 ? 'cinderlands' : z < 0 && x > 3600 ? 'riven' : z < 900 ? 'amberveldt' : 'sunscar';
  if (z < -3700) return 'palewaste';
  if (z < -2500) return x < -2200 ? 'gloamwood' : 'frostmere';
  if (z < -900) return x < -2900 ? 'skerrow' : 'elderwood';
  if (z < 700) return x < -2300 ? 'elderwood' : 'dawnreach';
  if (z < 2700) return 'hollowdown';
  return x < -900 ? 'sallowfen' : 'jadewater';
}
const HOME: Readonly<Record<RegionId, BiomeId>> = {
  hollowdown: 'downs', sallowfen: 'marsh', elderwood: 'oldgrowth', skerrow: 'seacliff', dawnreach: 'meadow', highmarch: 'alpine', amberveldt: 'steppe', jadewater: 'jungle',
  sunscar: 'dunes', frostmere: 'taiga', gloamwood: 'gloam', palewaste: 'glacier', cinderlands: 'ashland', stormcrown: 'stormrock', wyrmspine: 'badlands', riven: 'rift',
};
function biome(x: number, z: number): BiomeId {
  const h = height(x, z);
  if (h < 2.5) return 'beach';
  if (h > 300) return 'snowpeak';
  const r = region(x, z);
  return r ? HOME[r] : 'meadow';
}

const KIND: Readonly<Partial<Record<BiomeId, ScatterKind>>> = { oldgrowth: 'beech', downs: 'oak', taiga: 'fir', alpine: 'fir', marsh: 'willow', gloam: 'snag', meadow: 'birch' };
function scatter(cx: number, cz: number): readonly ScatterProp[] {
  const rng = mulberry32(hashString(`cell ${cx} ${cz}`)), out: ScatterProp[] = [];
  for (let i = 0; i < 12; i++) {
    const x = (cx + rng()) * CELL_M, z = (cz + rng()) * CELL_M, s = 0.9 + rng() * 0.3, kind = KIND[biome(x, z)] ?? 'boulder';
    if (height(x, z) < 1.5 || water(x, z)) continue;
    out.push({ kind, x, z, r: (kind === 'boulder' ? 1.2 : 0.8) * s, h: (kind === 'boulder' ? 2.2 : 22) * s, s, yaw: rng() * 6.28, seed: Math.floor(rng() * 1e9) });
  }
  return out;
}

const site = (id: string, kind: Site['kind'], r: RegionId, x: number, z: number, size: number): Site => ({ id, kind, region: r, x, z, yaw: 0, r: size });
export const STUB_LAND: Land = {
  height, water, biome, region, scatter,
  biomes(x, z, out: BiomeMix) { out.a = out.b = out.c = biome(x, z); out.wa = 1; out.wb = out.wc = 0; return out; },
  road: () => 40, roads: [], rivers: [], lakes: [],
  sites: [
    site('briarvale_gate', 'gate', 'hollowdown', -2600, 1500, 20), site('hollowdown_town', 'town', 'hollowdown', -2200, 1300, 60), site('drowned_abbey', 'dungeon', 'hollowdown', -1750, 2100, 30),
    site('dawnhold', 'capital', 'dawnreach', -900, -100, 180), site('hollowdown_founding', 'founding', 'hollowdown', -2450, 2200, 70),
  ],
};
