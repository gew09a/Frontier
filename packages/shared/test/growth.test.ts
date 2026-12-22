import { describe, expect, it } from 'vitest';
import {
  BIOME_GROWTH, CELL_M, GROWTH, SETS, STUB_LAND, cellScatter, growCell, growthDef, mulberry32, type BiomeId, type GrowthLand, type ScatterProp, type SetId,
} from '../src/index.ts';

/** Level dry ground of one country. */
export const plain = (b: BiomeId, depth = -1): GrowthLand => ({
  height: () => -depth, water: () => (depth > 0 ? { kind: 'swamp', level: 0, depth, flowX: 0, flowZ: 0 } : null), road: () => 40,
  biomes: (_x, _z, out) => { out.a = out.b = out.c = b; out.wa = 1; out.wb = out.wc = 0; return out; },
});
const BIOMES = Object.keys(BIOME_GROWTH) as BiomeId[];

describe('what grows on the continent', () => {
  it('names only kinds that have a size, with sensible odds', () => {
    for (const b of BIOMES) for (const [k, odds, lo = 1, hi = 1] of BIOME_GROWTH[b].kinds) { expect(growthDef(k), `${b} ${k}`).toBeDefined(); expect(odds).toBeGreaterThan(0); expect(lo).toBeLessThanOrEqual(hi); }
    // Few kinds to a country: each is a set of models somebody has to load.
    for (const b of BIOMES) expect(BIOME_GROWTH[b].kinds.length, b).toBeLessThanOrEqual(8);
    const used = new Set(BIOMES.flatMap((b) => [...BIOME_GROWTH[b].kinds.map((k) => k[0]), ...(BIOME_GROWTH[b].sets ?? []).flatMap(([s]) => SETS[s].lay(mulberry32(3)).map((p) => p[0]))]));
    for (const k of Object.keys(GROWTH)) expect(used.has(k as never), `${k} grows nowhere`).toBe(true);
  });

  it('plants about as many as the table says, and the same ones every time', () => {
    for (const b of BIOMES) {
      const land = plain(b);
      let n = 0;
      for (let i = 0; i < 36; i++) n += growCell(land, (i % 6) * 3 - 9, Math.floor(i / 6) * 3 + 4).length;
      const g = BIOME_GROWTH[b], dry = g.kinds.filter(([k]) => (growthDef(k).wet?.[0] ?? 0) <= 0).reduce((a, k) => a + k[1], 0) / g.kinds.reduce((a, k) => a + k[1], 0);
      if (process.env.SHOW) console.log(b, g.per, (n / 36).toFixed(1));
      expect(n / 36, b).toBeGreaterThan(g.per * dry * 0.55); expect(n / 36, b).toBeLessThan(g.per * 1.6 + 1.5);
    }
    expect(growCell(plain('jungle'), 5, -7)).toEqual(growCell(plain('jungle'), 5, -7));
  });

  it('keeps its distance across the borders of cells', () => {
    const land = plain('jungle'), all: ScatterProp[] = [];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const cell = growCell(land, i, k); for (const p of cell) { expect(Math.floor(p.x / CELL_M)).toBe(i); expect(Math.floor(p.z / CELL_M)).toBe(k); } all.push(...cell); }
    for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) {
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      // Two bodies still pass between any two of them.
      expect(d - a.r - b.r, `${a.kind} and ${b.kind}`).toBeGreaterThan(0.6);
    }
  });

  it('stays off roads, off building ground, out of the water and off cliffs', () => {
    const land: GrowthLand = { ...plain('broadleaf'), road: (x) => Math.abs(x - 32) - 2 };
    for (const p of growCell(land, 0, 0)) expect(Math.abs(p.x - 32) - 2).toBeGreaterThan(p.r + 1);
    expect(growCell(plain('broadleaf'), 0, 0, () => false)).toEqual([]);
    expect(growCell(plain('broadleaf', 2), 0, 0)).toEqual([]);
    expect(growCell({ ...plain('broadleaf'), height: (x) => x * 3 }, 0, 0)).toEqual([]);
    const sea = Array.from({ length: 30 }, (_, i) => growCell(plain('seacliff', 5), i, 0)).flat();
    expect(sea.length).toBeGreaterThan(0); for (const p of sea) expect(p.kind).toBe('seastack');
    expect(growCell({ ...plain('lavafield'), water: () => ({ kind: 'lava', level: 1, depth: 1, flowX: 0, flowZ: 0 }) }, 1, 1)).toEqual([]);
  });

  it('lays out things that belong together', () => {
    for (const id of Object.keys(SETS) as SetId[]) for (let i = 0; i < 20; i++) {
      const parts = SETS[id].lay(mulberry32(i));
      expect(parts.length, id).toBeGreaterThan(2);
      for (const [k, x, z, , s] of parts) expect(Math.hypot(x, z) + growthDef(k).r * s, `${id} ${k}`).toBeLessThan(SETS[id].r + 4);
    }
    // One can walk down the middle of a dead dragon.
    for (let i = 0; i < 20; i++) for (const [k, x, , , s] of SETS.dragon.lay(mulberry32(i))) if (k === 'dragonrib') expect(Math.abs(x) - GROWTH.dragonrib.r * s).toBeGreaterThan(1.4);
    const bones = Array.from({ length: 81 }, (_, i) => growCell(plain('badlands'), i % 9, Math.floor(i / 9))).flat().filter((p) => p.kind === 'dragonskull');
    expect(bones.length).toBeGreaterThan(0);
  });

  it('bends every tree of a coast the same way', () => {
    const lean = Array.from({ length: 12 }, (_, i) => growCell(plain('seacliff'), i, 3)).flat().filter((p) => p.kind === 'seapine').map((p) => p.yaw);
    expect(lean.length).toBeGreaterThan(5); expect(Math.max(...lean) - Math.min(...lean)).toBeLessThan(0.8);
  });

  it('is quick enough to plant while somebody walks', () => {
    growCell(STUB_LAND, 1, 1);
    const t = performance.now(), N = 60;
    for (let i = 0; i < N; i++) growCell(STUB_LAND, -20 + i, -9);
    const ms = (performance.now() - t) / N;
    if (process.env.SHOW) console.log('ms per cell', ms.toFixed(2));
    expect(ms).toBeLessThan(25);
    expect(cellScatter(0, 0)).toBeDefined();
  });
});
