import { CELL_M, GROUND_KINDS, HOLDS, plateOf, realmCell, regionAt, roll, strawOf, type Land, type RoadLine, type ScatterProp, type Structure } from '@frontier/shared';
import type { DressProp } from '../kit/biomes/index.ts';
import { NIGH_M, hubsNear } from './wear.ts';

/**
 * What lies and grows in the open because of what is near: chips and bones round a fire, stumps where an army has cut its wood, tussocks and stones that eat
 * into a road, and the steps in which a wood ends. No colliders.
 */
type Ground = Pick<Land, 'biome' | 'road' | 'water' | 'height' | 'roads'>;
type TreesOf = (cx: number, cz: number) => readonly ScatterProp[];
const { DRY, DEAD, BARREN } = GROUND_KINDS, straw = strawOf;

// ── Along ways ──
interface Rim { x: number; z: number; ux: number; uz: number; half: number; paved: boolean; n: number }
const rims = new WeakMap<readonly RoadLine[], Map<number, Rim[]>>(), keyOf = (cx: number, cz: number): number => (cx + 128) * 256 + cz + 128, STEP = 2.2;
function rimsBy(roads: readonly RoadLine[]): Map<number, Rim[]> {
  let k = rims.get(roads); if (k) return k; k = new Map(); let n = 0;
  for (const r of roads) for (let i = 0; i + 1 < r.points.length; i++) {
    const a = r.points[i]!, b = r.points[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
    for (let d = 0; d < l; d += STEP) { const x = a.x + ux * d, z = a.z + uz * d, key = keyOf(Math.floor(x / CELL_M), Math.floor(z / CELL_M)), one: Rim = { x, z, ux, uz, half: r.path ? (a.half ?? r.half) + ((b.half ?? r.half) - (a.half ?? r.half)) * (d / l) : r.half, paved: r.paved, n: n++ }, at = k.get(key); if (at) at.push(one); else k.set(key, [one]); }
  }
  rims.set(roads, k); return k;
}
/** Its rim is no line: long grass leans in where it is earth and stands beside it where it is paved, stones have been thrown out, and near a village more of both, for nobody drives on the outermost foot. */
export function vergeCell(land: Ground, cx: number, cz: number): DressProp[] {
  const out: DressProp[] = [], mine = rimsBy(land.roads).get(keyOf(cx, cz)); if (!mine) return out;
  const hubs = hubsNear((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M, CELL_M / 2 + NIGH_M);
  for (const q of mine) for (const s of [-1, 1]) {
    const dice = (c: number): number => roll(q.n, s + 3, 500 + c), here = dice(0); if (here > (hubs.some((h) => (h.x - q.x) ** 2 + (h.z - q.z) ** 2 < (h.r + NIGH_M) ** 2) ? 0.5 : 0.12)) continue;
    // In companies, with bare stretches between them.
    if (Math.sin(q.n * 0.31 + s * 2) + Math.sin(q.n * 0.113) * 0.8 < -0.35) continue;
    const off = s * (q.half + (q.paved ? 0.55 + dice(1) * 1.1 : (dice(1) - 0.42) * 1.5)), x = q.x - q.uz * off + q.ux * (dice(2) - 0.5) * 2, z = q.z + q.ux * off + q.uz * (dice(2) - 0.5) * 2; if (Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz || land.road(x, z) < (q.paved ? 0.3 : -0.55) || land.water(x, z)) continue;
    const b = land.biome(x, z), stone = dice(3) < 0.3; if (!stone && BARREN.has(b)) continue;
    out.push(stone ? { kind: b === 'mesa' || b === 'badlands' || regionAt(x, z) === 'wyrmspine' ? 'redstones' : DEAD.has(b) ? 'blackstones' : 'stones', x, z, yaw: dice(4) * 6.283, s: 0.32 + 0.38 * dice(5) ** 2, seed: Math.floor(dice(6) * 1e6) } : { kind: 'tussock', x, z, yaw: dice(4) * 6.283, s: 0.5 + 0.5 * dice(5), seed: straw(b) + (dice(6) < 0.5 ? 4 : 0) });
  }
  return out;
}

// ── Round fires, and round holds ──
const CAMP = /tent|hide_hut|bench|crates|barrels|loot_pile|log_pile|cage|rack|cart|yurt/;
export function campCell(land: Ground, cx: number, cz: number, trees: TreesOf): DressProp[] {
  const out: DressProp[] = [], x0 = cx * CELL_M, z0 = cz * CELL_M, near: Structure[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) near.push(...realmCell(cx + i, cz + k).structures);
  const plates = near.map(plateOf), inside = (x: number, z: number): boolean => Math.floor(x / CELL_M) === cx && Math.floor(z / CELL_M) === cz, bare = (x: number, z: number, r: number): boolean => land.road(x, z) < r || land.water(x, z) !== null || plates.some((p) => { const dx = x - p.cx, dz = z - p.cz; return dx * dx + dz * dz < (p.r + r) ** 2 && Math.abs(dx * p.c - dz * p.n) < p.hx + r * 0.5 && Math.abs(dx * p.n + dz * p.c) < p.hz + r * 0.5; });
  for (const f of near) {
    if (f.kind !== 'campfire' && f.kind !== 'watch_kettle') continue; const mine = near.filter((o) => CAMP.test(o.kind) && (o.x - f.x) ** 2 + (o.z - f.z) ** 2 < 196).length; if (!mine) continue;
    const dice = (c: number): number => roll(Math.round(f.x * 9), Math.round(f.z * 9), 540 + c), n = Math.min(3, 1 + mine), b = land.biome(f.x, f.z);
    for (let k = 0; k < n; k++) { const a = (k + dice(k) * 0.9) * 2.4, d = 1.5 + dice(10 + k) * 5.2, x = f.x + Math.sin(a) * d, z = f.z + Math.cos(a) * d; if (inside(x, z) && !bare(x, z, 0.3)) out.push({ kind: 'campwaste', x, z, yaw: dice(20 + k) * 6.283, s: 0.85 + 0.45 * dice(30 + k), seed: Math.floor(dice(40 + k) * 1e6) }); }
    // Round it the ground is torn up and thrown aside: tufts with their earth on them, a stump or two where wood was to be had.
    for (let k = 0; k < 9; k++) { const a = dice(60 + k) * 6.283, d = 7 + dice(72 + k) * 5.5, x = f.x + Math.sin(a) * d, z = f.z + Math.cos(a) * d, wood = k > 6 && !DRY.has(b) && !BARREN.has(b); if (!inside(x, z) || bare(x, z, 0.4) || BARREN.has(b)) continue; out.push(wood ? { kind: 'stumps', x, z, yaw: a, s: 0.6 + 0.35 * dice(90 + k), seed: Math.floor(dice(100 + k) * 1e6) } : { kind: 'tussock', x, z, yaw: a, s: 0.55 + 0.5 * dice(90 + k), seed: straw(b) + (k % 2) * 4 }); }
  }
  const wood = trees(cx, cz);
  for (const h of HOLDS) {
    const far = h.r + 62; if (h.x < x0 - far || h.x > x0 + CELL_M + far || h.z < z0 - far || h.z > z0 + CELL_M + far) continue;
    // They have cut whatever stood within reach of an axe, and gone further every week.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
      const gx = cx * 9 + i, gz = cz * 9 + j, x = x0 + (i + roll(gx, gz, 560)) * (CELL_M / 9), z = z0 + (j + roll(gx, gz, 561)) * (CELL_M / 9), d = Math.sqrt((x - h.x) ** 2 + (z - h.z) ** 2); if (d < h.r * 0.72 || d > far || roll(gx, gz, 562) > 0.2) continue; const b = land.biome(x, z), woods = BARREN.has(b) || b === 'dunes' || b === 'beach' ? 0 : DRY.has(b) ? 0.09 : 0.2; if (roll(gx, gz, 562) > woods * (1 - Math.max(0, (d - h.r - 26) / 36))) continue;
      if (land.road(x, z) < 1.4 || land.water(x, z) || wood.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + 1.3) ** 2) || (d < h.r && Math.abs((x - h.x) * Math.cos(h.yaw) - (z - h.z) * Math.sin(h.yaw)) < 6)) continue;
      const gate = (x - h.x) * Math.sin(h.yaw) + (z - h.z) * Math.cos(h.yaw) > 0 && Math.abs((x - h.x) * Math.cos(h.yaw) - (z - h.z) * Math.sin(h.yaw)) < 5.5; if (gate) continue;
      const what = roll(gx, gz, 563); out.push({ kind: what < 0.66 ? 'stumps' : what < 0.86 ? 'deadbough' : 'campwaste', x, z, yaw: roll(gx, gz, 564) * 6.283, s: what < 0.66 ? 0.8 + 0.4 * roll(gx, gz, 565) : 0.7 + 0.45 * roll(gx, gz, 565), seed: Math.floor(roll(gx, gz, 566) * 1e6) });
    }
  }
  return out;
}

// ── Where a wood ends ── (shared/realm/undergrowth: the bushes there hide, and the server knows them)
export { BUSH_CLEAR_M as CLEAR_M, BUSH_HIGH as TALL, edgeCell } from '@frontier/shared';
