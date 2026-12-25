import { atan2, hypot, sq } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import { cellScatter, contHeight, contRoads, contSites, regionAt } from '../continent/index.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { HOLDS } from '../war/defs.ts';
import { CELL_M } from '../continent/api.ts';
import type { Spot } from './ground.ts';

/**
 * Something to steer by. From every stretch of road one should see a thing that stands above everything else, over the hills and
 * past the trees. This knows what is tall, and what one sees from where; filling.ts puts up more of it where one sees nothing.
 */
export interface Tall extends Spot { /** Of its tip over the sea, and of it over the ground. */ top: number; h: number; kind: string }
const HEIGHTS: Partial<Record<StructureKind, number>> = { windmill: 9, broken_tower: 13, watchtower: 8, round_tower: 12, mage_tower: 14, abbey_front: 13, abbey_tower: 14, chapel: 11, keep: 16, castle_tower: 14, grand_spire: 30, wind_tower: 10, tomb_gate: 9, obelisk: 8, temple_gate: 9, frozen_tower: 12, host_kiln: 9, host_kiln_cold: 9, mead_hall: 8 };
export const tallIn = (region: RegionId, structures: readonly Structure[]): Tall[] => [
  ...structures.flatMap((s): Tall[] => { const h = s.kind === 'cliff' && s.s > 1.2 ? 8 * s.s : (HEIGHTS[s.kind] ?? 0) * s.s; return h >= 7.5 ? [{ x: s.x, z: s.z, top: contHeight(s.x, s.z) + h, h, kind: s.kind }] : []; }),
  ...HOLDS.filter((h) => h.region === region).map((d): Tall => { const h = d.r > 60 ? 22 : 14; return { x: d.x, z: d.z, top: contHeight(d.x, d.z) + h, h, kind: 'the Host' }; }),
];
/** Metres one looks out for something, and how high it has to stand over the horizon: a degree and a half. */
const FAR = 420, OVER = 0.026;
const woods = new Map<number, Spot[]>();
let woodsOf: unknown = null;
/** Whether a trunk stands within three metres. Asked a million times over, so the trees are kept in small boxes. */
function tree(x: number, z: number): boolean {
  if (woodsOf !== contSites()) { woodsOf = contSites(); woods.clear(); }
  const cx = Math.floor(x / CELL_M), cz = Math.floor(z / CELL_M), key = (cx + 512) * 4096 + cz + 512;
  let l = woods.get(key);
  if (!l) woods.set(key, l = cellScatter(cx, cz).filter((t) => t.r > 0.25));
  for (const t of l) if (sq(t.x - x) + sq(t.z - z) < 11.6) return true;
  return false;
}
export function sees(x: number, z: number, t: Tall): boolean {
  const d = hypot(t.x - x, t.z - z);
  if (d > FAR || d < 12) return d < 12;
  const y = contHeight(x, z) + 1.9;
  if (atan2(t.top - Math.max(y, contHeight(t.x, t.z)), d) < OVER) return false;
  // To two thirds of its height: a tip over a hill is nothing one steers by. Three crowns in a row are a wood.
  const aim = t.top - t.h * 0.34, n = Math.ceil(d / 7); let wood = 0;
  for (let i = 1; i < n; i++) { const k = i / n, px = x + (t.x - x) * k, pz = z + (t.z - z) * k, ray = y + (aim - y) * k, g = contHeight(px, pz); if (g > ray || (ray < g + 9 && tree(px, pz) && ++wood > 2)) return false; }
  return true;
}
/** Every forty metres of road in a country. */
export function lookouts(region: RegionId, step = 40): Spot[] {
  const out: Spot[] = [];
  for (const r of contRoads()) { let left = 0; for (let i = 1; i < r.points.length; i++) { const a = r.points[i - 1]!, b = r.points[i]!, l = hypot(b.x - a.x, b.z - a.z); for (; left < l; left += step) { const x = a.x + ((b.x - a.x) * left) / l, z = a.z + ((b.z - a.z) * left) / l; if (regionAt(x, z) === region) out.push({ x, z }); } left -= l; } }
  return out;
}
