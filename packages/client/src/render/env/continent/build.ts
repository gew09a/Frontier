import { newBiomeMix, type Land, type WaterAt } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { fbm, noise2, smoothstep } from '../noise.ts';
import { CELL, FLAT, ORIGIN, QUADS, RIM, SIDE, VERTS, cellOf, columnOf, levelOf, rimVertices, rowOf, sizeOf } from './grid.ts';
import { BEDS, CROWN, DEEP, FIELDS, GLOW, OF, PALE, ROCK, SNOW, WOOD, mixGround } from './grounds.ts';

/**
 * Works out one chunk of land from what the land says: shape, light, paint and water, as plain
 * numbers for the graphics card. Every vertex also knows where it would lie on the next coarser
 * grid; the shader slides from one to the other with the distance, so nothing ever jumps.
 */
export interface ChunkArrays {
  /** Height here, and on the coarser grid. */
  readonly h: Float32Array;
  /** Normal x and z here, and on the coarser grid. */
  readonly n: Int16Array;
  /** Colour of the soil, square roots; and how wet it is. */
  readonly tone: Uint8Array;
  /** Colour of bare rock, and how clearly it lies in beds. */
  readonly rock: Uint8Array;
  /** Shares of the eight pictures. */
  readonly a: Uint8Array; readonly b: Uint8Array;
  /** Colour of the crowns above, and how closed they are. */
  readonly crown: Uint8Array;
  /** Snow, heat, and two to spare. */
  readonly more: Uint8Array;
  /** Water: level here and on the coarser grid. */
  readonly level: Float32Array;
  /** Which way it runs (x, z, in eighths of 8 m/s), what it is (WATERS), how white it runs. */
  readonly flow: Int8Array;
  /** Triangles of the water, `wet` numbers of them. */
  readonly pools: Uint16Array;
  wet: number;
  /** All of it under water, and what is under the water cannot be seen. */
  sunk: boolean;
  lo: number; hi: number;
}
export const WATERS = ['sea', 'lake', 'river', 'swamp', 'lava'] as const satisfies readonly WaterAt['kind'][];

export const newArrays = (): ChunkArrays => ({
  h: new Float32Array(VERTS * 2), n: new Int16Array(VERTS * 4), tone: new Uint8Array(VERTS * 4), rock: new Uint8Array(VERTS * 4), a: new Uint8Array(VERTS * 4), b: new Uint8Array(VERTS * 4), crown: new Uint8Array(VERTS * 4), more: new Uint8Array(VERTS * 4),
  level: new Float32Array(VERTS * 2), flow: new Int8Array(VERTS * 4), pools: new Uint16Array(QUADS * QUADS * 6), wet: 0, sunk: false, lo: 0, hi: 0,
});

/** Two more squares of heights all around, for the light at the border. */
const PAD = 2, WIDE = SIDE + PAD * 2;
/** Colours and water are asked for at every second vertex; near the eye that is every four metres. */
const SKIP = 2, HALF = QUADS / SKIP + 1;
/** How far water reaches under its banks, in samples, and as many more around the chunk. */
const SPREAD = 3, POND = HALF + SPREAD * 2;
const RIMS = Uint16Array.from(rimVertices());
/** Water this deep hides what lies under it. */
const DEEP_M = 14;

/** Where nobody has been: the sea goes on. */
const outside = (v: number): boolean => v < -5120 || v > 5120;

export interface Builder {
  /** Work on chunk `id`. Stops for breath about every half a millisecond. */
  build(id: number, out: ChunkArrays): Steps<ChunkArrays>;
}

export function createBuilder(land: Pick<Land, 'height' | 'water' | 'biomes'>): Builder {
  // One of each: chunks are built one after the other.
  const H = new Float32Array(WIDE * WIDE), F = new Float32Array(HALF * HALF * FIELDS), mix = newBiomeMix(), f = new Float32Array(FIELDS), drift = new Float32Array(HALF * HALF * 2);
  const L = new Float32Array(POND * POND), LX = new Float32Array(POND * POND), LZ = new Float32Array(POND * POND), K = new Int8Array(POND * POND), T = new Uint8Array(POND * POND);
  const height = (x: number, z: number): number => (outside(x) || outside(z) ? Math.min(-30, land.height(Math.max(-5120, Math.min(5120, x)), Math.max(-5120, Math.min(5120, z)))) : land.height(x, z));
  const water = (x: number, z: number): WaterAt | null => (outside(x) || outside(z) ? SEA : land.water(x, z));

  return {
    *build(id, out) {
      const level = levelOf(id), cell = cellOf(level), size = sizeOf(level), x0 = ORIGIN + columnOf(id, level) * size, z0 = ORIGIN + rowOf(id, level) * size;
      const share = (row: number, from: number, to: number, of: number): number => from + ((to - from) * row) / of;

      // ── Shape ──
      let lo = Infinity, hi = -Infinity;
      for (let j = 0; j < WIDE; j++) {
        for (let i = 0; i < WIDE; i++) { const y = height(x0 + (i - PAD) * cell, z0 + (j - PAD) * cell); H[j * WIDE + i] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
        if (j % 3 === 2) yield share(j, 0, 0.45, WIDE);
      }
      const { h, n } = out;
      const at = (i: number, j: number): number => H[(j + PAD) * WIDE + i + PAD]!;
      // Slope over twice the square, as seen from this grid (k = 1) and from the coarser one (k = 2).
      const nor = (o: number, i: number, j: number, k: number, w: number, d: number): void => {
        const nx = at(i - k, j) - at(i + k, j), nz = at(i, j - k) - at(i, j + k), l = Math.sqrt(nx * nx + nz * nz + 4 * k * k * cell * cell);
        n[o]! += ((nx / l) * 32767 * w) / d; n[o + 1]! += ((nz / l) * 32767 * w) / d;
      };
      for (let j = 0; j < SIDE; j++) {
        for (let i = 0; i < SIDE; i++) {
          const v = j * SIDE + i, o = v * 4, oi = i & 1, oj = j & 1, y = at(i, j);
          h[v * 2] = y;
          // The point on the coarser grid's own triangle, whose squares are split along the same diagonal.
          h[v * 2 + 1] = oi && oj ? (at(i - 1, j - 1) + at(i + 1, j + 1)) / 2 : oi ? (at(i - 1, j) + at(i + 1, j)) / 2 : oj ? (at(i, j - 1) + at(i, j + 1)) / 2 : y;
          n[o] = n[o + 1] = n[o + 2] = n[o + 3] = 0;
          nor(o, i, j, 1, 1, 1);
          if (!oi && !oj) nor(o + 2, i, j, 2, 1, 1);
          else { const a = oi, b = oj; nor(o + 2, Math.max(0, i - a), Math.max(0, j - b), 2, 1, 2); nor(o + 2, Math.min(QUADS, i + a), Math.min(QUADS, j + b), 2, 1, 2); }
        }
        if (j % 8 === 7) yield share(j, 0.45, 0.55, SIDE);
      }

      // ── Water: asked at every second vertex, then let run a little way into the banks ──
      let any = false, all = true;
      for (let j = 0; j < POND; j++) {
        for (let i = 0; i < POND; i++) {
          const o = j * POND + i, gi = (i - SPREAD) * SKIP, gj = (j - SPREAD) * SKIP, w = water(x0 + gi * cell, z0 + gj * cell);
          if (w) { L[o] = w.level; LX[o] = w.flowX; LZ[o] = w.flowZ; K[o] = WATERS.indexOf(w.kind); T[o] = 1; any = true; if (w.kind === 'lava' || w.depth < DEEP_M) all = false; } else { T[o] = 0; all = false; }
        }
        if (j % 3 === 2) yield share(j, 0.55, 0.75, POND);
      }
      out.sunk = all;
      if (any) for (let pass = 2; pass < 2 + SPREAD; pass++) for (let j = 0; j < POND; j++) for (let i = 0; i < POND; i++) {
        const o = j * POND + i;
        if (T[o]) continue;
        let sum = 0, y = 0, x = 0, z = 0, k = 0;
        for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
          const ii = i + p, jj = j + q, u = jj * POND + ii;
          if (ii < 0 || jj < 0 || ii >= POND || jj >= POND || !T[u] || T[u]! >= pass) continue;
          sum++; y += L[u]!; x += LX[u]!; z += LZ[u]!; k = K[u]!;
        }
        if (sum) { L[o] = y / sum; LX[o] = x / sum; LZ[o] = z / sum; K[o] = k; T[o] = pass; }
      }
      out.wet = any ? pool(out, cell) : 0;
      if (out.wet) for (let v = 0; v < FLAT; v++) if (out.level[v * 2]! > hi && out.flow[v * 4 + 3]! >= 0) hi = Math.max(hi, out.level[v * 2]!);
      yield 0.8;

      // ── Paint: the mixture of countries at every second vertex, blended between them ──
      for (let j = 0; j < HALF; j++) {
        for (let i = 0; i < HALF; i++) {
          const x = Math.max(-5120, Math.min(5120, x0 + i * SKIP * cell)), z = Math.max(-5120, Math.min(5120, z0 + j * SKIP * cell)), o = j * HALF + i;
          land.biomes(x, z, mix);
          mixGround(mix, F, o * FIELDS);
          drift[o * 2] = fbm(x * 0.021 + 3, z * 0.021); drift[o * 2 + 1] = fbm(x * 0.0041 - 7, z * 0.0041 + 11);
        }
        if (j % 4 === 3) yield share(j, 0.8, 0.92, HALF);
      }
      for (let j = 0; j < SIDE; j++) {
        for (let i = 0; i < SIDE; i++) {
          const v = j * SIDE + i, i0 = i >> 1, j0 = j >> 1, i1 = i0 + (i & 1), j1 = j0 + (j & 1), p = (j0 * HALF + i0) * FIELDS, q = (j0 * HALF + i1) * FIELDS, r = (j1 * HALF + i0) * FIELDS, s = (j1 * HALF + i1) * FIELDS;
          for (let k = 0; k < FIELDS; k++) f[k] = (F[p + k]! + F[q + k]! + F[r + k]! + F[s + k]!) * 0.25;
          const d0 = (drift[(p / FIELDS) * 2]! + drift[(s / FIELDS) * 2]!) / 2, d1 = (drift[(p / FIELDS) * 2 + 1]! + drift[(s / FIELDS) * 2 + 1]!) / 2;
          paint(out, v, f, x0 + i * cell, z0 + j * cell, d0, d1);
        }
        if (j % 8 === 7) yield share(j, 0.92, 0.99, SIDE);
      }

      // ── The skirt: the border once more. The shader lets it hang. ──
      for (let k = 0; k < RIM; k++) {
        const from = RIMS[k]!, to = FLAT + k;
        h[to * 2] = h[from * 2]!; h[to * 2 + 1] = h[from * 2 + 1]!;
        for (const a of [n, out.tone, out.rock, out.a, out.b, out.crown, out.more]) for (let c = 0; c < 4; c++) a[to * 4 + c] = a[from * 4 + c]!;
      }
      out.lo = lo; out.hi = hi;
      return out;
    },
  };

  /** Levels and flow for every vertex, and the squares that hold water. */
  function pool(out: ChunkArrays, cell: number): number {
    const { level, flow, h, pools } = out;
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
      const v = j * SIDE + i, i0 = (i >> 1) + SPREAD, j0 = (j >> 1) + SPREAD, i1 = i0 + (i & 1), j1 = j0 + (j & 1);
      let sum = 0, y = 0, x = 0, z = 0, k = 0, best = 9, top = -Infinity, low = Infinity;
      for (let c = 0; c < 4; c++) { const o = (c & 2 ? j1 : j0) * POND + (c & 1 ? i1 : i0); if (!T[o]) continue; sum++; y += L[o]!; x += LX[o]!; z += LZ[o]!; if (T[o]! < best) { best = T[o]!; k = K[o]!; } }
      if (!sum) { flow[v * 4 + 3] = -1; level[v * 2] = level[v * 2 + 1] = h[v * 2]! - 4; flow[v * 4] = flow[v * 4 + 1] = flow[v * 4 + 2] = 0; continue; }
      y /= sum;
      // How much it falls over the next few metres: that is where it runs white.
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const o = (j0 + q) * POND + i0 + p; if (T[o]) { top = Math.max(top, L[o]!); low = Math.min(low, L[o]!); } }
      const white = K[(j0) * POND + i0] === 0 ? 0 : smoothstep(0.05, 0.3, (top - low) / (cell * SKIP * 2));
      level[v * 2] = level[v * 2 + 1] = y;
      flow[v * 4] = Math.max(-127, Math.min(127, (x / sum / 8) * 127)); flow[v * 4 + 1] = Math.max(-127, Math.min(127, (z / sum / 8) * 127)); flow[v * 4 + 2] = k * 20;
      flow[v * 4 + 3] = best <= 2 ? 1 + white * 126 : 0;
    }
    // On the coarser grid, as for the ground.
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
      const oi = i & 1, oj = j & 1;
      if (!oi && !oj) continue;
      const a = (j - oj) * SIDE + i - oi, b = (j + oj) * SIDE + i + oi, v = j * SIDE + i;
      if (flow[a * 4 + 3]! >= 0 && flow[b * 4 + 3]! >= 0) level[v * 2 + 1] = (level[a * 2]! + level[b * 2]!) / 2;
    }
    let n = 0;
    const wet = (v: number): boolean => flow[v * 4 + 3]! > 0 && level[v * 2]! > h[v * 2]!, dry = (v: number): boolean => flow[v * 4 + 3]! < 0;
    for (let j = 0; j < QUADS; j++) for (let i = 0; i < QUADS; i++) {
      const a = j * SIDE + i, b = a + 1, d = a + SIDE, e = d + 1;
      if (!(wet(a) || wet(b) || wet(d) || wet(e)) || dry(a) || dry(b) || dry(d) || dry(e)) continue;
      pools[n++] = a; pools[n++] = e; pools[n++] = b; pools[n++] = a; pools[n++] = d; pools[n++] = e;
    }
    return n;
  }
}

const SEA: WaterAt = { kind: 'sea', level: 0, depth: 40, flowX: 0, flowZ: 0 };
const byte = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 255 : v * 255 + 0.5);
const root = (v: number): number => byte(Math.sqrt(v));
/** Snow is not white: it is what the sky leaves on it. */
const WHITE = [0.80, 0.85, 0.90] as const;

/** Everything the shader wants to know about one vertex. `d0` drifts over tens of metres, `d1` over hundreds. */
function paint(out: ChunkArrays, v: number, f: Float32Array, x: number, z: number, d0: number, d1: number): void {
  const o = v * 4, y = out.h[v * 2]!, nx = out.n[o]! / 32767, nz = out.n[o + 1]! / 32767, up = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz));
  const t = smoothstep(0.30, 0.70, d0 * 0.62 + d1 * 0.38), sun = 0.93 + 0.14 * d1;
  // Snow stays where it is high and not too steep, longer on the side that looks north, and in hollows nobody can see.
  const line = f[SNOW]! + (d0 - 0.5) * 70 + (d1 - 0.5) * 60 - nz * -46, snow = smoothstep(-26, 34, y - line) * smoothstep(0.62, 0.78, up);
  const wetAt = out.wet && out.flow[o + 3]! >= 0 ? smoothstep(1.1, 0.05, y - out.level[v * 2]!) : 0;
  for (let k = 0; k < 3; k++) {
    const soil = (f[DEEP + k]! + (f[PALE + k]! - f[DEEP + k]!) * t) * sun;
    out.tone[o + k] = root(soil + (WHITE[k]! - soil) * snow); out.rock[o + k] = root(f[ROCK + k]! * (0.86 + 0.28 * d1)); out.crown[o + k] = root(f[CROWN + k]! * (0.72 + 0.56 * d0));
  }
  out.tone[o + 3] = byte(wetAt); out.rock[o + 3] = byte(f[BEDS]!);
  // Woods have edges and clearings of their own; from afar one sees them as patches.
  out.crown[o + 3] = byte(f[WOOD]! * smoothstep(0.05, 0.3, f[WOOD]! + (noise2(x * 0.013, z * 0.013) - 0.5) * 0.5) * (1 - snow * 0.5) * (1 - wetAt) * smoothstep(0.5, 0.66, up));
  for (let k = 0; k < 4; k++) { out.a[o + k] = byte(f[OF + k]! * (1 - snow) + (k === 3 ? snow : 0)); out.b[o + k] = byte(f[OF + 4 + k]! * (1 - snow)); }
  out.more[o] = byte(snow); out.more[o + 1] = byte(f[GLOW]!); out.more[o + 2] = 0; out.more[o + 3] = 0;
}
/** Metres of the grid feet stand on. */
export const GROUND_CELL = CELL;
