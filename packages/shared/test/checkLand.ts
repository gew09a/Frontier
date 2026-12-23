import { expect } from 'vitest';
import { CONTINENT_BOUNDS, REGION_IDS, newBiomeMix, type Land } from '../src/index.ts';

/** What every land has to keep, the made-up one and the real one. */
export function checkLand(land: Land, step = 97): void {
  const mix = newBiomeMix(), seen = new Set<string>();
  for (let x = CONTINENT_BOUNDS.minX + 40; x < CONTINENT_BOUNDS.maxX; x += step) for (let z = CONTINENT_BOUNDS.minZ + 40; z < CONTINENT_BOUNDS.maxZ; z += step) {
    const h = land.height(x, z), w = land.water(x, z), r = land.region(x, z);
    if (!Number.isFinite(h)) throw new Error(`no ground at ${x}, ${z}`);
    if (w && Math.abs(w.level - h - w.depth) > 0.01) throw new Error(`water and ground disagree at ${x}, ${z}`);
    land.biomes(x, z, mix);
    if (!(Math.abs(mix.wa + mix.wb + mix.wc - 1) < 1e-3) || !(mix.wa >= mix.wb && mix.wb >= mix.wc && mix.wc >= 0)) throw new Error(`shares of the biomes at ${x}, ${z}`);
    if (r) seen.add(r);
  }
  expect([...seen].sort()).toEqual([...REGION_IDS].sort());
  for (const s of land.sites) { expect(land.region(s.x, s.z), s.id).toBe(s.region); expect(land.water(s.x, s.z), s.id).toBeNull(); }
}
