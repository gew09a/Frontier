import { CELL_M, roll, type Land } from '@frontier/shared';
import type { DressProp } from '../kit/biomes/index.ts';
import { isFarmed } from './planting.ts';

/** Metres between two bushes, and how far off the line one may stand. */
const STEP = 1.9, OFF = 0.85;
const KINDS = ['hazel', 'hazel', 'thornbush', 'berrybush'] as const;

/** The hedges round the fields of one cell, bush by bush, with a gap now and then where a gate once was. No colliders: one pushes through, as everybody does. */
export function hedgeCell(land: Pick<Land, 'biomes' | 'road' | 'water' | 'height' | 'field'>, cx: number, cz: number): DressProp[] {
  const out: DressProp[] = [], { field } = land, n = Math.floor(CELL_M / STEP);
  if (!field) return out;
  const x0 = Math.ceil((cx * CELL_M) / STEP), z0 = Math.ceil((cz * CELL_M) / STEP);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const ix = x0 + i, iz = z0 + j, x = (ix + (roll(ix, iz, 61) - 0.5) * 0.5) * STEP, z = (iz + (roll(ix, iz, 62) - 0.5) * 0.5) * STEP;
    if (Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz) continue;
    const f = field(x, z);
    if (!f || f.edge > OFF || roll(Math.floor(x / 9), Math.floor(z / 9), 63) < 0.1 || !isFarmed(land, x, z) || land.road(x, z) < 2.4 || land.water(x, z)) continue;
    out.push({ kind: KINDS[Math.floor(roll(ix, iz, 64) * KINDS.length)]!, x, z, yaw: roll(ix, iz, 65) * 6.283, s: 0.8 + 0.5 * roll(ix, iz, 66), seed: Math.floor(roll(ix, iz, 67) * 1e9) });
  }
  return out;
}
