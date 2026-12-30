import { cos, hypot, sin } from '../exact.ts';
import type { BiomeId, Site } from './api.ts';
import { patches, roll } from './growthCell.ts';

/**
 * Farmland round the places where people live: long fields in rows that follow the lie of the village,
 * bent by the ground, each with its own crop and a hedge round it. Only says what is where; trees
 * (growthCell.ts), paint, and the hedges one walks up to all come here to ask.
 */
export type Crop = 'grass' | 'hay' | 'corn' | 'plough';
/** `edge`: metres to the middle of the nearest hedge. The object is used again for the next question. */
export interface FieldSpot { edge: number; crop: Crop; dice: number }
export type FieldAt = (x: number, z: number) => FieldSpot | null;

/** Countries in which somebody would plough. */
export const FARMED: ReadonlySet<BiomeId> = new Set<BiomeId>(['meadow', 'downs']);
/** How far the fields of a place reach, metres, before the edge is torn. */
const REACH: Readonly<Partial<Record<Site['kind'], number>>> = { capital: 820, town: 540, village: 400, harbour: 330 };
/** Metres across a row of fields, and the least and greatest length of one. */
const ROW = 68, SHORT = 84, LONG = 150;
const TILE = 512;

export function createFields(sites: readonly Site[]): FieldAt {
  interface Farm { x: number; z: number; r: number; reach: number; s: number; c: number; n: number }
  const near = new Map<number, Farm[]>(), out: FieldSpot = { edge: 0, crop: 'grass', dice: 0 }, key = (i: number, j: number): number => (i + 64) * 256 + j + 64;
  sites.forEach((q, n) => {
    const reach = q.farm ?? REACH[q.kind];
    if (!reach) return;
    const far = reach * 1.55, f: Farm = { x: q.x, z: q.z, r: q.r, reach, s: sin(q.yaw), c: cos(q.yaw), n: n + 1 };
    for (let j = Math.floor((q.z - far) / TILE); j <= Math.floor((q.z + far) / TILE); j++) for (let i = Math.floor((q.x - far) / TILE); i <= Math.floor((q.x + far) / TILE); i++) { const l = near.get(key(i, j)); if (l) l.push(f); else near.set(key(i, j), [f]); }
  });
  return (x, z) => {
    const list = near.get(key(Math.floor(x / TILE), Math.floor(z / TILE)));
    if (!list) return null;
    let best: Farm | null = null, d = 1, u = 0, v = 0;
    for (const f of list) {
      const dx = x - f.x, dz = z - f.z, a = dx * f.c - dz * f.s, b = dx * f.s + dz * f.c;
      // Further along the road than away from it, and never round.
      const k = hypot(a / 0.82, b / 1.22) / f.reach;
      if (k < d * 1.25 && hypot(dx, dz) > f.r * (0.92 + 0.7 * patches(x, z, 46, 32)) + 5 && k < d) { d = k; best = f; u = a; v = b; }
    }
    if (!best || d > 0.62 + 0.5 * patches(x, z, 130, 31)) return null;
    // The rows bend with the land, as if somebody had walked behind a horse.
    const p = u + (patches(x, z, 170, 33) - 0.5) * 46, q = v + (patches(x, z, 190, 34) - 0.5) * 46, row = Math.floor(q / ROW), long = SHORT + (LONG - SHORT) * roll(row, best.n, 35), at = p + roll(row, best.n, 36) * long, col = Math.floor(at / long);
    const e = q - row * ROW, g = at - col * long;
    out.edge = Math.min(e, ROW - e, g, long - g);
    out.dice = roll(row * 7919 + col, best.n, 37);
    out.crop = out.dice < 0.46 ? 'grass' : out.dice < 0.64 ? 'hay' : out.dice < 0.86 ? 'corn' : 'plough';
    return out;
  };
}
