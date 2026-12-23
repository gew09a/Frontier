import { CELL_M, biomeByDice, hashString, mulberry32, patches, type GrowthLand, type ScatterProp } from '@frontier/shared';
import { BIOME_DRESS, DRESS_WET } from './table.ts';
import type { DressKind } from './types.ts';

export interface DressProp { kind: DressKind; x: number; z: number; yaw: number; s: number; seed: number }

/** Small things of one cell of 64 m. The same every time; nothing lies inside a tree or a rock. */
export function dressCell(land: GrowthLand, cx: number, cz: number, props: readonly ScatterProp[], share = 1): DressProp[] {
  const r = mulberry32(hashString(`dress ${cx} ${cz}`)), out: DressProp[] = [], done = new Set<string>(), M = 5;
  // Every country found in the cell deals out its own share, and keeps what falls on its own ground.
  for (let i = 0; i < M; i++) for (let k = 0; k < M; k++) done.add(biomeByDice(land, (cx + (i + 0.5) / M) * CELL_M, (cz + (k + 0.5) / M) * CELL_M, (i * 3 + k * 7) % 5 / 5));
  for (const biome of [...done].sort() as (keyof typeof BIOME_DRESS)[]) BIOME_DRESS[biome].forEach(([kind, per, lo, hi, patch], j) => {
    const n = Math.floor(per * share + r());
    for (let q = 0; q < n; q++) {
      const s = lo + (hi - lo) * r() ** 1.4, yaw = r() * Math.PI * 2, seed = Math.floor(r() * 1e9);
      // A few tries for a spot in one of its own patches.
      for (let t = 0; t < 5; t++) {
        const x = (cx + r()) * CELL_M, z = (cz + r()) * CELL_M, dice = r();
        if (patch > 0 && patches(x, z, 11 + j * 2.3, 40 + j) < 0.3 + patch * 0.34 && t < 4) continue;
        if (biomeByDice(land, x, z, dice) !== biome) break;
        const w = land.water(x, z), depth = w ? w.depth : 0, wet = DRESS_WET[kind];
        if (w?.kind === 'lava' || depth < (wet?.[0] ?? 0) || depth > (wet?.[1] ?? 0.05) || land.road(x, z) < 1) break;
        if (props.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + 0.35 * s) ** 2)) continue;
        out.push({ kind, x, z, yaw, s, seed });
        break;
      }
    }
  });
  return out;
}
