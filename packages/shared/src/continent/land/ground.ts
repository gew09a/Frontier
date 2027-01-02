import { troughBank, troughDepth } from './beds.ts';
import { ROAD_FLAG, type LandData } from './data.ts';
import { HALF_M, TILES, TILE_M, hit, indexLines, nearestLine, type Near } from './near.ts';
import { smooth, swell } from './noise.ts';
import { TEXTURE } from './texture.ts';

/**
 * The ground. The map knows a height every five metres; here it is made round between them, given the
 * unevenness its biome has, and rivers and roads are cut into it to the hand's breadth. Then it is laid down as
 * triangles two metres wide, split along (0,0)-(1,1) as in heightfield.ts: whoever draws these walks on what one sees.
 */
export const GROUND_CELL = 2;
/** Corners along the side of a tile, both edges included. */
const N = TILE_M / GROUND_CELL + 1;
/** Tiles kept: 17 MB at most. Whoever walks needs four, a fight a dozen. */
const KEPT = 4096;
/** Metres beyond the water's edge a river still shapes the ground, and a road beyond its own. */
const BANK = 30, SHOULDER = 16;
/** Height of one ledge where rock stands in steps. */
const STOREY = 6.5;

export interface Ground {
  height(x: number, z: number): number;
  /** One corner of the fine ground, or any other point as if there were a corner. `fine` false leaves out what one cannot see from afar. */
  node(x: number, z: number, fine: boolean): number;
  rivers: Near; roads: Near;
  tilesBaked(): number;
}

export function createGround(data: LandData): Ground {
  const { height: H, heightN: hn, mapN: mn, meta, biomeA, biomeB, biomeW, calm, crag, rivers: riv, roads, beds } = data, hc = (2 * HALF_M) / (hn - 1), mc = (2 * HALF_M) / (mn - 1), { low, step } = meta, firm = meta.firm === true;
  const nearRiver = indexLines(riv, (h) => h + BANK), nearRoad = indexLines(roads, (h) => h + 40);
  const tex = meta.biomes.map((b) => TEXTURE[b]), rough = Float32Array.from(tex, (t) => t.rough), rock = Float32Array.from(tex, (t) => t.rock), tuft = Float32Array.from(tex, (t) => t.tuft), ripple = Float32Array.from(tex, (t) => t.ripple);

  // What lies under each point of a line of water: 0 a plain trough, 1 lava whose bed the map holds already, 2 a bed with banks of its own.
  const bedKind = new Uint8Array(riv.x.length); beds.shaped.forEach((s, k) => { if (s) bedKind.fill(riv.kinds[k] === 'lava' ? 1 : 2, riv.start[k]!, riv.start[k + 1]!); });
  beds.plain.forEach((p, i) => { if (p) { bedKind[i] = 0; if (i > 0) bedKind[i - 1] = 0; } });
  // Roads that are cut into the hill instead of lying on a broad ramp.
  const { left: bedL, right: bedR, deep: bedDeep, bank: bedBank, open: bedOpen } = beds, dug = new Uint8Array(roads.x.length); for (const [k, a, b] of data.dug) dug.fill(roads.kinds[k] === 'path' ? 2 : 1, roads.start[k]! + a, roads.start[k]! + b);

  // Bound here once: these run thousands of times for every tile, and an import costs a call to look up in some loaders.
  const sway = swell, soft = smooth, nearest = nearestLine, deepOf = troughDepth, banksOf = troughBank;

  /** Smooth between the corners of the map, and through them (Catmull and Rom). Written out: a function in here would be made anew for every point. */
  function base(x: number, z: number): number {
    let gx = (x + HALF_M) / hc, gz = (z + HALF_M) / hc; const last = hn - 1; gx = gx < 0 ? 0 : gx > last ? last : gx; gz = gz < 0 ? 0 : gz > last ? last : gz;
    let c = Math.floor(gx), r = Math.floor(gz); if (c > hn - 2) c = hn - 2; if (r > hn - 2) r = hn - 2;
    const u = gx - c, v = gz - r, c0 = c > 0 ? c - 1 : 0, c2 = c + 1, c3 = c < hn - 2 ? c + 2 : last, u2 = u * u, u3 = u2 * u, a0 = 2 * u2 - u - u3, a1 = 2 - 5 * u2 + 3 * u3, a2 = u + 4 * u2 - 3 * u3, a3 = u3 - u2;
    const v2 = v * v, v3 = v2 * v, o0 = (r > 0 ? r - 1 : 0) * hn, o1 = r * hn, o2 = o1 + hn, o3 = (r < hn - 2 ? r + 2 : last) * hn;
    const sum = (2 * v2 - v - v3) * (a0 * H[o0 + c0]! + a1 * H[o0 + c]! + a2 * H[o0 + c2]! + a3 * H[o0 + c3]!)
      + (2 - 5 * v2 + 3 * v3) * (a0 * H[o1 + c0]! + a1 * H[o1 + c]! + a2 * H[o1 + c2]! + a3 * H[o1 + c3]!)
      + (v + 4 * v2 - 3 * v3) * (a0 * H[o2 + c0]! + a1 * H[o2 + c]! + a2 * H[o2 + c2]! + a3 * H[o2 + c3]!)
      + (v3 - v2) * (a0 * H[o3 + c0]! + a1 * H[o3 + c]! + a2 * H[o3 + c2]! + a3 * H[o3 + c3]!);
    return low + step * 0.25 * sum;
  }

  // What the biomes around a point say about its ground: rough, rock, tuft, ripple, calm, crag. The four corners of a square of
  // the map are looked up once and serve every point in it: neighbours are asked one after the other.
  const say = new Float64Array(6), corner = new Float64Array(24);
  let square = -1;
  function ask(x: number, z: number): void {
    const most = mn - 1.001; let gx = (x + HALF_M) / mc, gz = (z + HALF_M) / mc; gx = gx < 0 ? 0 : gx > most ? most : gx; gz = gz < 0 ? 0 : gz > most ? most : gz;
    const c = Math.floor(gx), r = Math.floor(gz), u = gx - c, v = gz - r, at = r * mn + c;
    if (at !== square) {
      square = at;
      for (let k = 0; k < 4; k++) {
        const i = at + (k >> 1) * mn + (k & 1), wa = biomeW[i]! / 255, wb = 1 - wa, a = biomeA[i]!, b = biomeB[i]!, o = k * 6;
        corner[o] = wa * rough[a]! + wb * rough[b]!; corner[o + 1] = wa * rock[a]! + wb * rock[b]!; corner[o + 2] = wa * tuft[a]! + wb * tuft[b]!; corner[o + 3] = wa * ripple[a]! + wb * ripple[b]!; corner[o + 4] = calm[i]! / 255; corner[o + 5] = crag[i]! / 255;
      }
    }
    const w0 = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = (1 - u) * v, w3 = u * v;
    for (let q = 0; q < 6; q++) say[q] = w0 * corner[q]! + w1 * corner[6 + q]! + w2 * corner[12 + q]! + w3 * corner[18 + q]!;
  }

  /** The map's ground with everything on it that is too small for the map. */
  function detail(x: number, z: number): number {
    ask(x, z);
    const wild = 1 - say[4]!; if (wild <= 0.01) return base(x, z);
    // Rock is asked a little way off, a different way everywhere: or its walls would show the squares of the map as a comb.
    const off = 3.4 * say[1]! * wild;
    let h = off > 0.15 ? base(x + off * (sway(x * 0.09, z * 0.09, 21) + 0.5 * sway(x * 0.23, z * 0.23, 22)), z + off * (sway(x * 0.09, z * 0.09, 23) + 0.5 * sway(x * 0.23, z * 0.23, 24))) : base(x, z);
    const under = soft(-3, 0.6, h) * 0.75 + 0.25;
    let d = say[0]! * (sway(x * 0.071, z * 0.071, 11) + 0.45 * sway(x * 0.17, z * 0.17, 12)) * under;
    if (say[2]! > 0.01) { const q = sway(x * 0.31, z * 0.31, 13); d += say[2]! * (q > 0 ? q * 1.5 : q * 0.5) * under; }
    if (say[3]! > 0.01) { const q = 1 - Math.abs(sway(x * 0.115 + 0.6 * sway(x * 0.03, z * 0.03, 15), z * 0.036, 14)); d += say[3]! * (q * q * 2 - 1); }
    h += d * wild;
    // Rock breaks off in ledges: a tread to stand on, a riser nobody climbs, and gaps where it has come down.
    const steps = say[5]! * wild;
    if (steps > 0.02) {
      // No two ledges run level or parallel for long: the beds are tilted and bent, and thicker here than there.
      const gap = soft(-0.2, 0.3, sway(x * 0.021, z * 0.021, 16) + 0.45 * sway(x * 0.057, z * 0.057, 17)), storey = STOREY * (1 + 0.28 * sway(x * 0.011, z * 0.011, 20)), k = (h + 0.10 * x - 0.07 * z + 4.2 * sway(x * 0.026, z * 0.026, 18) + 1.3 * sway(x * 0.11, z * 0.11, 19)) / storey, f = k - Math.floor(k);
      h += (0.24 * f + 0.76 * soft(0.56, 0.8, f) - f) * storey * steps * gap;
    }
    return h;
  }

  /** A bed with a deep side and a flat one: the water swings within `half`, gravel lies as far as the bank, and there the land begins. */
  function bed(i: number, t: number, d: number, half: number, level: number, x: number, z: number, h: number): number {
    const ax = riv.x[i]!, az = riv.z[i]!, side = (x - ax) * (riv.z[i + 1]! - az) - (z - az) * (riv.x[i + 1]! - ax) >= 0 ? bedL : bedR, edge = side[i]! + (side[i + 1]! - side[i]!) * t;
    if (d > edge + 14) return h;
    // Towards the sea a river opens: there the map has its bed, and what is cut here fades out.
    const open = bedOpen[i]! + (bedOpen[i + 1]! - bedOpen[i]!) * t; if (open > 0) return open >= 1 ? h : h + (trough(i, t, d, half, level, x, z, h, edge) - h) * (1 - open);
    return trough(i, t, d, half, level, x, z, h, edge);
  }
  function trough(i: number, t: number, d: number, half: number, level: number, x: number, z: number, h: number, edge: number): number {
    const shore = half * (0.82 + 0.18 * sway(x * 0.075, z * 0.075, 61)), rough = 0.10 * sway(x * 0.33, z * 0.33, 62);
    if (d < shore) { const u = d / shore; return level - 0.05 - (bedDeep[i]! + (bedDeep[i + 1]! - bedDeep[i]!) * t) * (1 - u * u) + rough * (1 - u); }
    const bank = bedBank[i]! + (bedBank[i + 1]! - bedBank[i]!) * t, u = (d - shore) / (edge - shore + 1e-6), low = level + (u < 1 ? bank * u : bank) + rough * soft(0, 0.5, u);
    // Never lower than the water beside it; out in the sea there is nothing to hold it.
    const least = level + 0.25 - (level < 0.8 ? 1.6 * (1 - soft(-1.2, 0, h)) : 0), land = h > least ? h : h + (least - h) * (1 - soft(edge + 6, edge + 14, d));
    return low + (land - low) * soft(edge - 0.5, edge + 4, d);
  }

  function cutRiver(tile: number, x: number, z: number, h: number): number {
    const q = nearest(riv, nearRiver, tile, x, z); if (q.piece < 0) return h;
    const kind = bedKind[q.piece]!; if (kind) return kind === 1 ? h : bed(q.piece, q.t, q.d, q.half, q.level, x, z, h);
    const out = q.d - q.half; if (out > BANK) return h;
    const w = q.half, depth = deepOf(w);
    if (out <= 0) { const t = q.d / (w + 1e-6), bed = q.level - depth * (1 - t * t) - 0.04; return bed < h || h > q.level - depth ? Math.min(bed, h) : h; }
    // Banks: up from the water to the land, and nowhere lower than the water.
    // Out in the sea there are no banks: the river's line only runs on a little way there.
    const least = q.level + 0.45 - (q.level < 0.8 ? 1.6 * (1 - soft(-1.2, 0, h)) : 0), land = h > least ? h : least, wide = banksOf(w), up = soft(0, wide, out);
    const bank = q.level + (land - q.level) * up;
    return out < wide ? bank : h >= land ? h : h + (land - h) * (1 - soft(wide, BANK, out));
  }

  function cutRoad(tile: number, x: number, z: number, h: number): number {
    const q = nearest(roads, nearRoad, tile, x, z); if (q.piece < 0) return h;
    const out = q.d - q.half; if (out > SHOULDER) return h;
    const a = roads.flag[q.piece]!, b = roads.flag[q.piece + 1]!, lv = q.level, bridge = a === ROAD_FLAG.bridge && b === ROAD_FLAG.bridge;
    if (bridge) return out < 0.9 ? lv : h;
    if (a !== b && (a === ROAD_FLAG.bridge || b === ROAD_FLAG.bridge)) return out < 0.9 ? lv : lv + (h - lv) * soft(0.9, 5, out);
    if (a === ROAD_FLAG.ford || b === ROAD_FLAG.ford) return lv + (h - lv) * soft(0.4, 4, out);
    // What feet have worn: into the slope above as steep as earth will stand, its spoil below, and nothing else of the hill is touched.
    if (dug[q.piece]! === 2) {
      const off = out < 0 ? 0 : out, low = lv - 1.05 * off, up = lv + 1.6 * off, to = h < low ? low : h > up ? up : h, r = nearest(riv, nearRiver, tile, x, z);
      return h + (to - h) * (1 - soft(11, SHOULDER, out)) * (r.piece >= 0 && !(firm && out <= 0) ? soft(0.5, 4, r.d - r.half) : 1);
    }
    // All of `q` is asked before the river is: both answers lie in the same place.
    const across = q.d / q.half;
    // Dug: as far into the hill as the hill is high there, and a ditch where its water comes down.
    const high = h - lv, cut = dug[q.piece]! === 1;
    let w = 1 - (cut ? soft(0.4, Math.min(SHOULDER, 2.4 + 2.6 * Math.abs(high)), out) : soft(0.6, SHOULDER, out));
    // A bank of earth beside a river ends where the river begins.
    const r = nearest(riv, nearRiver, tile, x, z); if (r.piece >= 0 && !(firm && out <= 0)) w *= soft(0.5, 5, r.d - r.half);
    const crown = cut ? (out < 0 ? 0.12 * (1 - across * across) : high > 0.4 && out < 1.8 ? -0.22 : 0) : out < 0 ? 0.06 : 0;
    return h + (lv + crown - h) * w;
  }

  function node(x: number, z: number, fine: boolean): number {
    const tx = Math.floor((x + HALF_M) / TILE_M), tz = Math.floor((z + HALF_M) / TILE_M), tile = (tz < 0 ? 0 : tz >= TILES ? TILES - 1 : tz) * TILES + (tx < 0 ? 0 : tx >= TILES ? TILES - 1 : tx);
    let h = fine ? detail(x, z) : base(x, z);
    if (nearRiver.from[tile + 1]! > nearRiver.from[tile]!) h = cutRiver(tile, x, z, h);
    return nearRoad.from[tile + 1]! > nearRoad.from[tile]! ? cutRoad(tile, x, z, h) : h;
  }

  const tiles = new Array<Float32Array | null>(TILES * TILES).fill(null), ring = new Int32Array(KEPT).fill(-1);
  let next = 0, baked = 0, lastTile = -1, last: Float32Array = new Float32Array(0);
  function bake(tile: number): Float32Array {
    // The oldest goes, and its memory is used again.
    const old = ring[next]!, g = (old >= 0 && tiles[old]) || new Float32Array(N * N); if (old >= 0) { tiles[old] = null; if (old === lastTile) lastTile = -1; }
    ring[next] = tile; next = (next + 1) % KEPT; baked++;
    const x0 = (tile % TILES) * TILE_M - HALF_M, z0 = Math.floor(tile / TILES) * TILE_M - HALF_M;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g[r * N + c] = node(x0 + c * GROUND_CELL, z0 + r * GROUND_CELL, true);
    return tiles[tile] = g;
  }
  return {
    node, rivers: nearRiver, roads: nearRoad, tilesBaked: () => baked,
    height(x, z) {
      let px = x + HALF_M, pz = z + HALF_M; const most = 2 * HALF_M - 0.001; px = px < 0 ? 0 : px > most ? most : px; pz = pz < 0 ? 0 : pz > most ? most : pz;
      const tx = Math.floor(px / TILE_M), tz = Math.floor(pz / TILE_M), tile = tz * TILES + tx;
      const g = tile === lastTile ? last : (last = tiles[tile] ?? bake(tile)); lastTile = tile;
      const gx = (px - tx * TILE_M) / GROUND_CELL, gz = (pz - tz * TILE_M) / GROUND_CELL, c = Math.floor(gx), r = Math.floor(gz), u = gx - c, v = gz - r, i = r * N + c, a = g[i]!, d = g[i + N + 1]!;
      if (u >= v) { const b = g[i + 1]!; return a + (b - a) * u + (d - b) * v; }
      const e = g[i + N]!; return a + (d - e) * u + (e - a) * v;
    },
  };
}
