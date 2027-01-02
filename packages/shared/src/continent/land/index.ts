import type { BiomeId, BiomeMix, GroundSamples, Land, RegionId, RiverLine, RoadLine, Site, WaterAt } from '../api.ts';
import { createFields } from '../fields.ts';
import { growCell } from '../growthCell.ts';
import { decodeLand, SEA, type LandData, type LandMeta, type Layers, type LineSet } from './data.ts';
import { createGround, GROUND_CELL } from './ground.ts';
import { HALF_M, nearestLine, tileOf, TILES } from './near.ts';
import { swell } from './noise.ts';

export type { LandMeta, LayerMeta, Layers } from './data.ts';
export { GROUND_CELL } from './ground.ts';

/** What `waterKind` in the bulk answer means. */
export const WATER_KINDS = [null, 'sea', 'lake', 'river', 'swamp', 'lava'] as const;
/** Rivers run a little beyond the line where they were cut, so that no gap shows at the bank. */
const LAP = 1.5;

const pointsOf = <T>(l: LineSet, make: (i: number) => T, k: number): T[] => { const out: T[] = []; for (let i = l.start[k]!; i < l.start[k + 1]!; i++) out.push(make(i)); return out; };

/** The Aldermark out of its files. No reading here: `layers` come inflated, from wherever the caller has them. */
export const createLand = (meta: LandMeta, layers: Layers): Land => landFrom(decodeLand(meta, layers));
export { decodeLand, endRoads, guessRows } from './data.ts';
/** The same from what has been unpacked already, by a helper of the page for instance. */
export function landFrom(data: LandData): Land {
  const { meta } = data, ground = createGround(data), { rivers: riv, roads: rd, beds, mapN: mn } = data, mc = (2 * HALF_M) / (mn - 1), { biomes: names, regions, lakes } = meta;
  const roads: RoadLine[] = rd.kinds.map((kind, k) => ({ half: rd.half[rd.start[k]!]!, paved: kind === 'paved', ...(kind === 'path' ? { path: true as const } : {}), points: pointsOf(rd, (i) => ({ x: rd.x[i]!, z: rd.z[i]!, y: rd.level[i]!, half: rd.half[i]! }), k) }));
  const rivers: RiverLine[] = riv.kinds.map((kind, k) => ({ name: riv.names[k]!, kind: kind === 'lava' ? 'lava' : 'river', head: beds.heads[k]!, mouth: beds.mouths[k]!, points: pointsOf(riv, (i) => ({ x: riv.x[i]!, z: riv.z[i]!, level: riv.level[i]!, half: riv.half[i]!, bedL: beds.left[i]!, bedR: beds.right[i]!, deep: beds.deep[i]!, bank: beds.bank[i]!, crust: beds.crust[i]!, ...(beds.open[i]! > 0 ? { open: beds.open[i]! } : {}) }), k) }));
  const cellAt = (x: number, z: number): number => { const c = Math.round((x + HALF_M) / mc), r = Math.round((z + HALF_M) / mc); return (r < 0 ? 0 : r >= mn ? mn - 1 : r) * mn + (c < 0 ? 0 : c >= mn ? mn - 1 : c); };
  const tileAt = (x: number, z: number): number => tileOf(z) * TILES + tileOf(x);

  // Water of a point, without making anything: kind (index in WATER_KINDS), level, flow.
  const wet = { kind: 0, level: 0, x: 0, z: 0 };
  function wetAt(x: number, z: number, h: number): number {
    const tile = tileAt(x, z);
    wet.kind = 0;
    if (ground.rivers.from[tile + 1]! > ground.rivers.from[tile]!) {
      const q = nearestLine(riv, ground.rivers, tile, x, z);
      if (q.piece >= 0 && q.d <= q.half + LAP && q.level > h) {
        const i = q.piece, dx = riv.x[i + 1]! - riv.x[i]!, dz = riv.z[i + 1]! - riv.z[i]!, len = Math.sqrt(dx * dx + dz * dz) + 1e-6, fall = (riv.level[i]! - riv.level[i + 1]!) / len;
        // Which river: pieces are numbered through, so look up the line it lies in.
        let lo = 0, hi = riv.start.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (riv.start[m]! <= i) lo = m; else hi = m; }
        const lava = riv.kinds[lo] === 'lava', t = q.d / (q.half + LAP), v = (lava ? 0.35 : 0.5 + 4.5 * Math.sqrt(fall > 0 ? (fall > 0.6 ? 0.6 : fall) : 0)) * (1 - 0.8 * t * t);
        wet.kind = lava ? 5 : 3; wet.level = q.level; wet.x = (dx / len) * v; wet.z = (dz / len) * v;
      }
    }
    const lake = data.lake[cellAt(x, z)]!;
    if (lake) {
      const level = lake === SEA ? 0 : lakes[lake - 1]!.level;
      // Where a river runs out into standing water, the higher surface is the one that shows.
      if (h < level && level >= (wet.kind ? wet.level - 0.02 : -Infinity)) { const k = lake === SEA ? 'sea' : lakes[lake - 1]!.kind; wet.kind = WATER_KINDS.indexOf(k); wet.level = level; wet.x = wet.z = 0; }
    }
    return wet.kind;
  }

  // Shares of the biomes, gathered here.
  const share = new Float64Array(names.length), found = new Int32Array(8), top = { a: 0, b: 0, c: 0, wa: 1, wb: 0, wc: 0 };
  function mixAt(x: number, z: number): typeof top {
    // Asked a little way off, a different way everywhere: edges fray instead of following the squares of the map.
    const wx = x + 7 * swell(x * 0.043, z * 0.043, 31) + 3 * swell(x * 0.13, z * 0.13, 32), wz = z + 7 * swell(x * 0.043, z * 0.043, 33) + 3 * swell(x * 0.13, z * 0.13, 34);
    let gx = (wx + HALF_M) / mc, gz = (wz + HALF_M) / mc; gx = gx < 0 ? 0 : gx > mn - 1.001 ? mn - 1.001 : gx; gz = gz < 0 ? 0 : gz > mn - 1.001 ? mn - 1.001 : gz;
    const c = Math.floor(gx), r = Math.floor(gz), u = gx - c, v = gz - r; let k = 0;
    for (let q = 0; q < 4; q++) {
      // Whole numbers for the two shares: a remainder left by rounding would stay behind in the table and spoil every later answer.
      const i = (r + (q >> 1)) * mn + c + (q & 1), w = (q & 1 ? u : 1 - u) * (q >> 1 ? v : 1 - v) + 1e-9, ia = data.biomeW[i]!, a = data.biomeA[i]!, b = data.biomeB[i]!;
      if (ia > 0) { if (share[a] === 0) found[k++] = a; share[a]! += w * ia; }
      if (ia < 255) { if (share[b] === 0) found[k++] = b; share[b]! += w * (255 - ia); }
    }
    let a = found[0]!, b = -1, d = -1;
    for (let q = 1; q < k; q++) { const id = found[q]!, s = share[id]!; if (s > share[a]!) { d = b; b = a; a = id; } else if (b < 0 || s > share[b]!) { d = b; b = id; } else if (d < 0 || s > share[d]!) d = id; }
    const sa = share[a]!, sb = b < 0 ? 0 : share[b]!, sd = d < 0 ? 0 : share[d]!, sum = sa + sb + sd;
    top.a = a; top.b = b < 0 ? a : b; top.c = d < 0 ? a : d; top.wa = sa / sum; top.wb = sb / sum; top.wc = sd / sum;
    for (let q = 0; q < k; q++) share[found[q]!] = 0;
    return top;
  }

  const region = (x: number, z: number): RegionId | null => { const r = data.region[cellAt(x + 6 * swell(x * 0.05, z * 0.05, 41), z + 6 * swell(x * 0.05, z * 0.05, 42))]!; return r ? regions[r - 1]! : null; };
  const road = (x: number, z: number): number => { const q = nearestLine(rd, ground.roads, tileAt(x, z), x, z), d = q.piece < 0 ? 40 : q.d - q.half; return d < 40 ? d : 40; };

  /** Nothing grows where people build or something stands. Sorted by tiles, or every tree would ask every site. */
  const claims = new Map<number, Site[]>();
  for (const s of meta.sites) { const far = s.r * 1.3 + 12; for (let tz = tileOf(s.z - far); tz <= tileOf(s.z + far); tz++) for (let tx = tileOf(s.x - far); tx <= tileOf(s.x + far); tx++) { const k = tz * TILES + tx, l = claims.get(k); if (l) l.push(s); else claims.set(k, [s]); } }
  const clear = (x: number, z: number, r: number): boolean => {
    for (const s of claims.get(tileAt(x, z)) ?? []) {
      const dx = s.x - x, dz = s.z - z, d = Math.sqrt(dx * dx + dz * dz);
      // The edge of a clearing runs in and out.
      if (d < r + s.r * (s.kind === 'landmark' || s.kind === 'founding' ? 0.8 : 1) * (1.05 + 0.2 * swell(x * 0.06, z * 0.06, 51)) + 2) return false;
    }
    return true;
  };
  // Bridges and waystones often stand on a border: they belong to whatever country the land itself names there.
  const sites = meta.sites.map((s) => (s.kind === 'bridge' || s.kind === 'waystone' ? { ...s, region: region(s.x, s.z) ?? s.region } : s));
  const heightOf = ground.height;
  const land: Land = {
    height: heightOf,
    water(x, z): WaterAt | null {
      const h = heightOf(x, z), k = wetAt(x, z, h);
      return k ? { kind: WATER_KINDS[k]!, level: wet.level, depth: wet.level - h, flowX: wet.x, flowZ: wet.z } : null;
    },
    biome: (x, z): BiomeId => names[mixAt(x, z).a]!,
    biomes(x, z, out: BiomeMix): BiomeMix { const m = mixAt(x, z); out.a = names[m.a]!; out.b = names[m.b]!; out.c = names[m.c]!; out.wa = m.wa; out.wb = m.wb; out.wc = m.wc; return out; },
    region, road, roads, rivers, lakes, sites,
    field: createFields(sites),
    scatter: (cx, cz) => growCell(land, cx, cz, clear),
    sampleGrid(x0, z0, step, n, out: GroundSamples): void {
      // Close by the very corners feet walk on; from afar without what one would not see, and without baking a tile for one point.
      const near = step <= 4 && step % GROUND_CELL === 0 && x0 % GROUND_CELL === 0 && z0 % GROUND_CELL === 0;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const i = r * n + c, x = x0 + c * step, z = z0 + r * step, h = near ? heightOf(x, z) : ground.node(x < -HALF_M ? -HALF_M : x > HALF_M ? HALF_M : x, z < -HALF_M ? -HALF_M : z > HALF_M ? HALF_M : z, step < 8);
        out.height[i] = h;
        if (out.waterKind || out.waterLevel) { const k = wetAt(x, z, h); if (out.waterKind) out.waterKind[i] = k; if (out.waterLevel) out.waterLevel[i] = k ? wet.level : NaN; if (out.flow) { out.flow[2 * i] = k ? wet.x : 0; out.flow[2 * i + 1] = k ? wet.z : 0; } }
        if (out.biomeIds && out.biomeWeights) { const m = mixAt(x, z); out.biomeIds[3 * i] = m.a; out.biomeIds[3 * i + 1] = m.b; out.biomeIds[3 * i + 2] = m.c; out.biomeWeights[3 * i] = m.wa; out.biomeWeights[3 * i + 1] = m.wb; out.biomeWeights[3 * i + 2] = m.wc; }
        if (out.road) out.road[i] = road(x, z);
      }
    },
    biomeNames: names,
  };
  return land;
}
export type { LandData };
