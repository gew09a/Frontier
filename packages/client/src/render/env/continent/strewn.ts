import { CELL_M, HOLDS, findCell, holdOn, plateOf, realmCell, regionAt, roll, wornIn, type BiomeId, type Land, type RoadLine, type ScatterProp, type Structure } from '@frontier/shared';
import type { DressKind, DressProp } from '../kit/biomes/index.ts';
import { noise2 } from '../noise.ts';
import { NIGH_M, hubsNear } from './wear.ts';

/**
 * What lies and grows in the open because of what is near: chips and bones round a fire, stumps where an army has cut its wood, tussocks and stones that eat
 * into a road, and the steps in which a wood ends. No colliders.
 */
type Ground = Pick<Land, 'biome' | 'road' | 'water' | 'height' | 'roads'>;
type TreesOf = (cx: number, cz: number) => readonly ScatterProp[];
const DRY: ReadonlySet<BiomeId> = new Set<BiomeId>(['downs', 'steppe', 'scrub', 'savanna', 'dunes', 'mesa', 'badlands', 'beach', 'heath']), PALE: ReadonlySet<BiomeId> = new Set<BiomeId>(['taiga', 'tundra', 'glacier', 'scree', 'snowpeak', 'saltflat', 'ashland', 'blight']), BLUE: ReadonlySet<BiomeId> = new Set<BiomeId>(['gloam', 'stormrock', 'rift']), FIRS: ReadonlySet<BiomeId> = new Set<BiomeId>(['conifer', 'taiga', 'alpine', 'heath', 'tundra', 'seacliff']), DEAD: ReadonlySet<BiomeId> = new Set<BiomeId>(['gloam', 'blight', 'ashland', 'lavafield', 'rift', 'badlands']), BARREN: ReadonlySet<BiomeId> = new Set<BiomeId>(['lavafield', 'glacier', 'saltflat', 'snowpeak']);
/** Which of the four kinds of long grass stands here, and which young tree. */
const straw = (b: BiomeId): number => (BLUE.has(b) ? 3 : PALE.has(b) ? 2 : DRY.has(b) ? 1 : 0), young = (b: BiomeId, dice: number): number => (DEAD.has(b) ? 3 : FIRS.has(b) ? 2 : dice < 0.22 ? 1 : 0);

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

// ── Where a wood ends ──
const BUSHES: Readonly<Partial<Record<BiomeId, readonly DressKind[]>>> = { jungle: ['bigleaf', 'laurel', 'fernclump', 'thicket'], mangrove: ['bigleaf', 'fernclump'], oasis: ['laurel', 'bigleaf'], gloam: ['thornbush'], blight: ['blightbush', 'thornbush'], conifer: ['thicket', 'berrybush', 'dwarfpine', 'fernclump'], alpine: ['dwarfpine', 'berrybush'], heath: ['gorse', 'heatherbush'], seacliff: ['gorse', 'dwarfpine'], taiga: ['snowbush', 'berrybush'], tundra: ['berrybush'], savanna: ['drybush'], steppe: ['drybush'], scrub: ['sage', 'drybush'], mesa: ['sage', 'drybush'], badlands: ['thornbush'], ashland: ['cinderbush'], stormrock: ['dwarfpine', 'thornbush'], rift: ['thornbush'] }, MILD_BUSH: readonly DressKind[] = ['thicket', 'hazel', 'thicket', 'fernclump', 'thicket'];
/** How high the taller ones of them are at their own size, and how far those keep off ways. */
export const TALL: Readonly<Partial<Record<DressKind, number>>> = { thicket: 1.95, hazel: 1.86, sapling: 1.9, laurel: 2, bigleaf: 1.5, dwarfpine: 1.5, snowbush: 1.55, gorse: 1.45, thornbush: 1.25, blightbush: 1.35, cinderbush: 1.1, drybush: 1.3 }, CLEAR_M = 4;
const EDGE = 14, FEET_MOST = 26, EDGE_MOST = 84;
/** Lives in thickets and not evenly: where one bush stands there are six, and then for a while there is none and one sees in under the crowns. */
const thicket = (x: number, z: number): number => { const v = noise2(x * 0.062 + 7.3, z * 0.062 - 2.1) * 0.72 + noise2(x * 0.17, z * 0.17 + 5.7) * 0.28; return Math.max(0, Math.min(1, (v - 0.31) / 0.12)); };
/**
 * From the trunks out into the open: ferns and fallen boughs under the last crowns, a dark thicket of bushes and young trees where the light comes in, long
 * grass before it, and single ones of everything ahead of the rest. And no trunk comes straight out of a lawn: whatever cannot be mown stands round its foot.
 */
export function edgeCell(land: Ground, cx: number, cz: number, trees: TreesOf): DressProp[] {
  const out: DressProp[] = [], x0 = cx * CELL_M, z0 = cz * CELL_M, step = CELL_M / EDGE, wood: ScatterProp[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const t of trees(cx + i, cz + k)) if (t.h > 4 && t.r < t.h * 0.3 && t.x > x0 - 18 && t.x < x0 + CELL_M + 18 && t.z > z0 - 18 && t.z < z0 + CELL_M + 18) wood.push(t);
  if (!wood.length) return out;
  const near = realmCell(cx, cz).structures.map(plateOf), finds = findCell(cx, cz).clearings;
  /** Nobody wants to look at his own back through leaves: what is taller than a man's chest keeps this far from every way and every track. */
  const worn = wornIn(cx, cz), LOW = 1.15, tall = (kind: DressKind, s: number): number => (TALL[kind] ?? 0) * s, clear = (x: number, z: number, r: number): boolean => land.road(x, z) > CLEAR_M + r && !worn.some((w) => (w.x - x) ** 2 + (w.z - z) ** 2 < (w.r + CLEAR_M + r) ** 2);
  const shut = (x: number, z: number): boolean => land.road(x, z) < 1.6 || land.water(x, z) !== null || holdOn(x, z, 6) !== null || finds.some((f) => (f.x - x) ** 2 + (f.z - z) ** 2 < (f.r + 1) ** 2) || near.some((p) => (p.cx - x) ** 2 + (p.cz - z) ** 2 < (p.r + 1.2) ** 2);
  /** How far in among them a place lies, and how far it is to the next trunk. */
  const among = (x: number, z: number): readonly [w: number, next: number] => { let w = 0, next = 99; for (const t of wood) { const dx = t.x - x, dz = t.z - z, d2 = dx * dx + dz * dz; if (d2 > 324) continue; const d = Math.sqrt(d2), r = Math.min(18, 9 + t.h * 0.34); if (d - t.r < next) next = d - t.r; if (d < r) w += (1 - (d / r) ** 2) ** 2 * 0.8; } return [w, next]; };
  const lay = (kind: DressKind, x: number, z: number, yaw: number, s: number, seed: number): void => { const h = tall(kind, s); if (h > LOW && !clear(x, z, h * 0.8)) { if (kind === 'sapling') return; out.push({ kind, x, z, yaw, s: s * (LOW / h) * 0.9, seed }); return; } out.push({ kind, x, z, yaw, s, seed }); }, grass = (b: BiomeId, ripe: boolean, any: number): number => (ripe && straw(b) === 0 ? 1 : straw(b)) + (any % 2) * 4;
  // ── Round every trunk ──
  for (const t of wood) {
    if (t.h < 6 || Math.floor(t.x / CELL_M) !== cx || Math.floor(t.z / CELL_M) !== cz) continue; const b = land.biome(t.x, t.z); if (BARREN.has(b) || b === 'beach' || b === 'dunes') continue;
    const dice = (c: number): number => roll(t.seed & 0xffff, (t.seed >>> 16) & 0xffff, 620 + c), deep = among(t.x, t.z)[0]; if (deep > 2.4 && dice(0) > 0.3) continue;
    const bushes = BUSHES[b] ?? MILD_BUSH, n = (t.h > 14 ? 3 : 1) + Math.floor(dice(1) * 2.4), way = dice(2) * 6.283;
    for (let k = 0; k < n && out.length < FEET_MOST; k++) { const a = way + k * 1.25 + dice(3 + k) * 0.7, d = t.r + 0.4 + dice(10 + k) * 1.3, x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d, what = dice(20 + k), any = Math.floor(dice(30 + k) * 1e6); if (Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz || shut(x, z)) continue; if (what < 0.42) lay('tussock', x, z, a, 0.8 + 0.6 * dice(40 + k), grass(b, false, any)); else if (what < 0.72 && !DRY.has(b) && !PALE.has(b)) lay('fernclump', x, z, a, 0.8 + 0.55 * dice(40 + k), any); else lay(bushes[any % bushes.length]!, x, z, a, 0.6 + 0.5 * dice(40 + k), any); }
  }
  if (wood.length < 4) return out;
  // Not row by row: where there is more than may be, it is thinner everywhere and not missing on one side.
  for (let k = 0; k < EDGE * EDGE; k++) {
    if (out.length >= EDGE_MOST) return out;
    const at = (k * 97) % (EDGE * EDGE), i = at % EDGE, j = Math.floor(at / EDGE);
    const gx = cx * EDGE + i, gz = cz * EDGE + j, dice = (c: number): number => roll(gx, gz, 580 + c), x = x0 + (i + dice(0)) * step, z = z0 + (j + dice(1)) * step, thick = thicket(x, z); if (dice(2) > 0.12 + 0.86 * thick) continue;
    const [w, next] = among(x, z); if (w < 0.02 || next < 0.9) continue;
    const rim = w < 1.15; if (!rim && dice(9) > (w > 2 ? 0.16 : 0.42)) continue;
    if (shut(x, z)) continue;
    const b = land.biome(x, z); if (BARREN.has(b) || b === 'beach' || b === 'dunes') continue;
    const d = dice(3), yaw = dice(4) * 6.283, any = Math.floor(dice(6) * 1e6), bushes = BUSHES[b] ?? MILD_BUSH, bush = bushes[any % bushes.length]!, sprout = (s: number): void => { lay('sapling', x, z, yaw, s, young(b, dice(7)) + (any % 2) * 4); };
    // It rises from the meadow inwards: a hem of long grass, a mantle of bushes that closes the view under the crowns, young trees looking out over it.
    if (w < 0.11) { if (d < 0.72) lay('tussock', x, z, yaw, 1.0 + 0.65 * dice(5), grass(b, dice(8) < 0.6, any)); else lay(bush, x, z, yaw, 0.75 + 0.45 * dice(5), any); }
    else if (rim) { const high = Math.min(1, (w - 0.11) / 0.4); if (d < 0.74) lay(bush, x, z, yaw, 1.0 + 0.45 * high + 0.45 * dice(5) * thick, any); else if (d < 0.92) sprout(0.85 + 0.35 * dice(5)); else if (d < 0.96) lay('tussock', x, z, yaw, 1 + 0.5 * dice(5), grass(b, true, any)); else lay('deadbough', x, z, yaw, 0.7 + 0.4 * dice(5), any); }
    else if (d < 0.34) lay('deadbough', x, z, yaw, 0.7 + 0.45 * dice(5), any); else if (d < 0.8) lay(b === 'jungle' || b === 'oldgrowth' || b === 'broadleaf' || b === 'conifer' ? 'fernclump' : 'twigs', x, z, yaw, 0.8 + 0.5 * dice(5), any); else sprout(0.6 + 0.4 * dice(5));
  }
  return out;
}
