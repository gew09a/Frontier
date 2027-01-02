import { FARMED, LAND_HALF, newBiomeMix, type GroundSamples, type Land, type RiverLine, type WaterAt } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { noise2, smoothstep } from '../noise.ts';
import { CELL, FLAT, ORIGIN, QUADS, RIM, SIDE, VERTS, cellOf, columnOf, levelOf, rimVertices, rowOf, sizeOf } from './grid.ts';
import { falling } from './flows.ts';
import { BEDS, CROWN, DEEP, FIELDS, GLOW, OF, PALE, ROCK, SNOW, TORN, WET, WOOD, driftFar, driftNear, mixGround, mixGroundOf, till } from './grounds.ts';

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
  /** Snow, heat, how torn it is, and one to spare. */
  readonly more: Uint8Array;
  /** How near it lies to lava and to running water, 1 at the brink and 0 so many metres further out (BANKS_M); how much of a wall stands over it, close by; and how flat the river lies on this side, 0 where it undercuts its bank, 1 on the inside of a bend. */
  readonly bank: Uint8Array;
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
  h: new Float32Array(VERTS * 2), n: new Int16Array(VERTS * 4), tone: new Uint8Array(VERTS * 4), rock: new Uint8Array(VERTS * 4), a: new Uint8Array(VERTS * 4), b: new Uint8Array(VERTS * 4), crown: new Uint8Array(VERTS * 4), more: new Uint8Array(VERTS * 4), bank: new Uint8Array(VERTS * 4),
  level: new Float32Array(VERTS * 2), flow: new Int8Array(VERTS * 4), pools: new Uint16Array(QUADS * QUADS * 6), wet: 0, sunk: false, lo: 0, hi: 0,
});

/** Squares of heights all around as well: two for the light at the border, four to see a wall that begins behind it. */
const PAD = 4, WIDE = SIDE + PAD * 2;
/** Colours and water are asked for at every second vertex; near the eye that is every four metres. */
const SKIP = 2, HALF = QUADS / SKIP + 1;
/** How far water reaches under its banks, in samples, and as many more around the chunk. */
const SPREAD = 3, POND = HALF + SPREAD * 2;
const RIMS = Uint16Array.from(rimVertices());
/** Water this deep hides what lies under it. */
const DEEP_M = 14;

/** Where nobody has been: the sea goes on. */
const EDGE = LAND_HALF, outside = (v: number): boolean => v < -EDGE || v > EDGE;
/** And so far from its foot a wall throws its stones. */
export const FOOT_M = 8;
/** So far from the brink the ground still knows of lava, and of a river. */
export const BANKS_M = { lava: 44, river: 24 } as const;
/** A river is known this far within its edge as well: on a coarse grid its edge would be a saw otherwise. */
export const WITHIN_M = 6;
/** So far beyond the edge of its line a river may still be wet (`LAP` in shared/src/continent/land, and a step of the grid). */
const LAP_M = 2.5;
/** From this level on squares are too wide for a river: it gets a ribbon of its own (rivers.ts), and the ground a trench for it. */
export const RIBBON_LEVEL = 2;

export type BuildLand = Pick<Land, 'height' | 'water' | 'biomes'> & Partial<Pick<Land, 'sampleGrid' | 'biomeNames' | 'rivers' | 'field'>>;
export interface Builder {
  /** Work on chunk `id`. Stops for breath now and then. */
  build(id: number, out: ChunkArrays): Steps<ChunkArrays>;
}

export function createBuilder(land: BuildLand): Builder {
  // One of each: chunks are built one after the other.
  const H = new Float32Array(WIDE * WIDE), F = new Float32Array(HALF * HALF * FIELDS), mix = newBiomeMix(), f = new Float32Array(FIELDS), drift = new Float32Array(HALF * HALF * 2);
  const L = new Float32Array(POND * POND), V = new Float32Array(POND * POND * 2), K = new Uint8Array(POND * POND), T = new Uint8Array(POND * POND);
  const heights: GroundSamples = { height: H }, ponds: GroundSamples = { height: new Float32Array(POND * POND), waterLevel: L, waterKind: K, flow: V }, ids = new Uint8Array(HALF * HALF * 3), shares = new Float32Array(HALF * HALF * 3), paints: GroundSamples = { height: new Float32Array(HALF * HALF), biomeIds: ids, biomeWeights: shares };
  const clamp = (v: number): number => Math.max(-EDGE, Math.min(EDGE, v)), pieces = riverPieces(land.rivers ?? []), ribbons = pieces.size > 0;

  /** Heights of the chunk and two squares around it. */
  function* shape(x0: number, z0: number, cell: number): Steps<void> {
    if (land.sampleGrid) { land.sampleGrid(x0 - PAD * cell, z0 - PAD * cell, cell, WIDE, heights); yield 0.3; }
    for (let j = 0; j < WIDE; j++) {
      const z = z0 + (j - PAD) * cell;
      for (let i = 0; i < WIDE; i++) { const x = x0 + (i - PAD) * cell, o = j * WIDE + i, off = outside(x) || outside(z); if (!land.sampleGrid) H[o] = land.height(clamp(x), clamp(z)); if (off) H[o] = Math.min(-30, H[o]!); }
      if (!land.sampleGrid && j % 3 === 2) yield (0.4 * j) / WIDE;
    }
  }
  /** Room for the ribbon: whatever a wide square would lay across the river is pressed down under it. */
  function trench(x0: number, z0: number, cell: number): void {
    const size = QUADS * cell, seen = new Set<Piece>();
    for (let j = Math.floor((z0 - cell * 4) / PIECE_M); j <= Math.floor((z0 + size + cell * 4) / PIECE_M); j++) for (let i = Math.floor((x0 - cell * 4) / PIECE_M); i <= Math.floor((x0 + size + cell * 4) / PIECE_M); i++) for (const p of pieces.get(i * 4096 + j) ?? []) {
      if (seen.has(p)) continue;
      seen.add(p);
      const wide = Math.max(p.ha, p.hb) + cell * 0.95, dx = p.bx - p.ax, dz = p.bz - p.az, len = dx * dx + dz * dz || 1;
      const i0 = Math.max(0, Math.ceil((Math.min(p.ax, p.bx) - wide - x0) / cell) + PAD), i1 = Math.min(WIDE - 1, Math.floor((Math.max(p.ax, p.bx) + wide - x0) / cell) + PAD), j0 = Math.max(0, Math.ceil((Math.min(p.az, p.bz) - wide - z0) / cell) + PAD), j1 = Math.min(WIDE - 1, Math.floor((Math.max(p.az, p.bz) + wide - z0) / cell) + PAD);
      for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) {
        const x = x0 + (ii - PAD) * cell - p.ax, z = z0 + (jj - PAD) * cell - p.az, t = Math.max(0, Math.min(1, (x * dx + z * dz) / len)), ex = x - dx * t, ez = z - dz * t, w = p.ha + (p.hb - p.ha) * t + cell * 0.95;
        if (ex * ex + ez * ez > w * w) continue;
        const o = jj * WIDE + ii, y = Math.min(p.la, p.lb) - 0.7 - cell * 0.03;
        if (H[o]! > y) H[o] = y;
      }
    }
  }
  /** Ground at the foot of a wall: what breaks off up there comes to lie here. Asked eight ways round, near and a little further. */
  function feet(out: ChunkArrays, cell: number): void {
    const { bank, n } = out, far = Math.max(1, Math.min(PAD, Math.round(FOOT_M / cell))), near = far >> 1;
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
      const o = (j + PAD) * WIDE + i + PAD, v = (j * SIDE + i) * 4, y = H[o]!, nx = n[v]! / 32767, nz = n[v + 1]! / 32767, up = 1 - nx * nx - nz * nz;
      let most = 0;
      if (up > 0.5) for (const k of near ? [near, far] : [far]) for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const rise = (H[o + (q * WIDE + p) * k]! - y) / (k * cell * (p && q ? 1.4142 : 1)) * (k === far && near ? 1.35 : 1); if (rise > most) most = rise; }
      bank[v + 2] = 255 * smoothstep(0.62, 1.25, most) * smoothstep(0.5, 0.72, up);
    }
  }
  /**
   * How much open sea lies round about, 0..1, at the corners of a coarse grid: waves come in from there, and into a lagoon behind a bank none do. The grid
   * lies on the same multiples everywhere, so that two chunks agree at their border.
   */
  const OPEN_M = 32, ROUND = 3;
  function* swell(x0: number, z0: number, size: number): Steps<(x: number, z: number) => number> {
    const c0 = Math.floor(x0 / OPEN_M), r0 = Math.floor(z0 / OPEN_M), n = Math.ceil(size / OPEN_M) + 2, wide = n + ROUND * 2, H2 = new Float32Array(wide * wide), open = new Float32Array(n * n), at = (v: number): number => (v - ROUND) * OPEN_M;
    if (land.sampleGrid) land.sampleGrid(c0 * OPEN_M + at(0), r0 * OPEN_M + at(0), OPEN_M, wide, { height: H2 }); else for (let j = 0; j < wide; j++) for (let i = 0; i < wide; i++) H2[j * wide + i] = land.height(clamp(c0 * OPEN_M + at(i)), clamp(r0 * OPEN_M + at(j)));
    yield 0.72;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let all = 0, sea = 0; for (let q = -ROUND; q <= ROUND; q++) for (let p = -ROUND; p <= ROUND; p++) { if (p * p + q * q > ROUND * ROUND + 1) continue; const x = (c0 + i + p) * OPEN_M, z = (r0 + j + q) * OPEN_M; all++; if (outside(x) || outside(z) || H2[(j + ROUND + q) * wide + i + ROUND + p]! < -3.2) sea++; }
      open[j * n + i] = smoothstep(0.10, 0.34, sea / all);
    }
    return (x, z) => { const u = Math.max(0, Math.min(n - 1.001, x / OPEN_M - c0)), v = Math.max(0, Math.min(n - 1.001, z / OPEN_M - r0)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * n + i; return (open[o]! * (1 - a) + open[o + 1]! * a) * (1 - b) + (open[o + n]! * (1 - a) + open[o + n + 1]! * a) * b; };
  }
  const NEAREST = new Float32Array(SIDE * SIDE);
  /** How near every vertex lies to the brink of what runs there. Where a river opens into the sea it has none any more, and its water says by then how much of it is the sea's (`flow`). */
  function brinks(out: ChunkArrays, x0: number, z0: number, cell: number): void {
    const size = QUADS * cell, seen = new Set<Piece>(), { bank, flow } = out, most = Math.max(BANKS_M.lava, BANKS_M.river) + 24; NEAREST.fill(Infinity);
    for (let j = Math.floor((z0 - most) / PIECE_M); j <= Math.floor((z0 + size + most) / PIECE_M); j++) for (let i = Math.floor((x0 - most) / PIECE_M); i <= Math.floor((x0 + size + most) / PIECE_M); i++) for (const p of pieces.get(i * 4096 + j) ?? []) {
      if (seen.has(p)) continue;
      seen.add(p);
      const far = p.lava ? BANKS_M.lava : BANKS_M.river, wide = Math.max(p.ha, p.hb) + far, dx = p.bx - p.ax, dz = p.bz - p.az, len = dx * dx + dz * dz || 1;
      const i0 = Math.max(0, Math.ceil((Math.min(p.ax, p.bx) - wide - x0) / cell)), i1 = Math.min(QUADS, Math.floor((Math.max(p.ax, p.bx) + wide - x0) / cell)), j0 = Math.max(0, Math.ceil((Math.min(p.az, p.bz) - wide - z0) / cell)), j1 = Math.min(QUADS, Math.floor((Math.max(p.az, p.bz) + wide - z0) / cell));
      for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) {
        const x = x0 + ii * cell - p.ax, z = z0 + jj * cell - p.az, t = Math.max(0, Math.min(1, (x * dx + z * dz) / len)), ex = x - dx * t, ez = z - dz * t, off = Math.sqrt(ex * ex + ez * ez) - p.ha - (p.hb - p.ha) * t, q = jj * SIDE + ii, v = q * 4;
        if (p.lava) { const near = 255 * (1 - off / far); if (near > bank[v]!) bank[v] = near > 255 ? 255 : near; continue; }
        // Of several pieces the nearest has the say, and it alone: where the last one ends, the one before it would still draw its own end round.
        if (off > far || off >= NEAREST[q]!) continue;
        const open = p.oa + (p.ob - p.oa) * t; NEAREST[q] = off;
        bank[v + 1] = Math.max(0, Math.min(255, 255 * (1 - (off + WITHIN_M) / (far + WITHIN_M)) * (1 - open))); bank[v + 3] = 255 * (x * dz - z * dx >= 0 ? p.left : p.right);
        if (flow[v + 2]! >= RIVER && flow[v + 2]! <= RIVER + SALT) flow[v + 2] = salted(open);
      }
    }
    // Beside a stream that comes down steeply the sheet takes its height from further up, over ground that is dry: scraps of white water hung on the hillside. No river reaches further than LAP_M beyond its edge.
    const { level, h } = out;
    for (let q = 0; q < NEAREST.length; q++) if (NEAREST[q]! > LAP_M && flow[q * 4 + 2]! >= RIVER && flow[q * 4 + 2]! <= RIVER + SALT) for (let k = q * 2; k < q * 2 + 2; k++) if (level[k]! > h[k]! - 0.4) level[k] = h[k]! - 0.4;
  }
  /** Level, flow and kind at every second vertex: 0 dry, else index in WATERS + 1. */
  function* soak(x0: number, z0: number, step: number): Steps<void> {
    const x1 = x0 - SPREAD * step, z1 = z0 - SPREAD * step;
    if (land.sampleGrid) { land.sampleGrid(x1, z1, step, POND, ponds); yield 0.7; }
    for (let j = 0; j < POND; j++) {
      const z = z1 + j * step;
      for (let i = 0; i < POND; i++) {
        const x = x1 + i * step, o = j * POND + i;
        if (outside(x) || outside(z)) { K[o] = 1; L[o] = 0; V[o * 2] = V[o * 2 + 1] = 0; continue; }
        if (land.sampleGrid) continue;
        const w = land.water(x, z);
        K[o] = w ? WATERS.indexOf(w.kind) + 1 : 0;
        if (w) { L[o] = w.level; V[o * 2] = w.flowX; V[o * 2 + 1] = w.flowZ; ponds.height[o] = w.level - w.depth; }
      }
      if (!land.sampleGrid && j % 3 === 2) yield 0.5 + (0.2 * j) / POND;
    }
  }

  return {
    *build(id, out) {
      const level = levelOf(id), cell = cellOf(level), size = sizeOf(level), x0 = ORIGIN + columnOf(id, level) * size, z0 = ORIGIN + rowOf(id, level) * size, far = ribbons && level >= RIBBON_LEVEL;
      const share = (row: number, from: number, to: number, of: number): number => from + ((to - from) * row) / of;

      // ── Shape ──
      yield* shape(x0, z0, cell);
      if (far) trench(x0, z0, cell);
      let lo = Infinity, hi = -Infinity;
      for (let o = 0; o < H.length; o++) { if (H[o]! < lo) lo = H[o]!; if (H[o]! > hi) hi = H[o]!; }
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
      yield* soak(x0, z0, SKIP * cell);
      let any = false, all = true;
      for (let o = 0; o < T.length; o++) {
        // From afar what runs has a ribbon, and lava always has (lava.ts); only standing water lies on the grid.
        const wet = K[o]! > 0 && !((far || (ribbons && K[o] === 5)) && (V[o * 2] !== 0 || V[o * 2 + 1] !== 0));
        // A stream of lava keeps what stands beside it out of its bed: there its own ribbon goes on.
        T[o] = wet ? 1 : ribbons && K[o] === 5 ? 99 : 0;
        if (wet) any = true;
        const x = x0 + ((o % POND) - SPREAD) * SKIP * cell, z = z0 + (Math.floor(o / POND) - SPREAD) * SKIP * cell;
        if (!wet || K[o] === 5 || (!outside(x) && !outside(z) && L[o]! - ponds.height[o]! < DEEP_M)) all = false;
      }
      // Where a stream leaves a lake of lava over its rim the lake ends at the rim, or a sheet of it would stand out into the air over the fall.
      if (any && ribbons) for (let j = 2; j < POND - 2; j++) for (let i = 2; i < POND - 2; i++) {
        const o = j * POND + i; if (T[o] !== 1 || K[o] !== 5) continue;
        for (let q = -2; q <= 2 && T[o] === 1; q++) for (let p = -2; p <= 2; p++) { const u = o + q * POND + p; if (T[u] === 99 && L[u]! < L[o]! - 1.5) { T[o] = 98; break; } }
      }
      // Where a river goes down a face of rock its own skin lies on it, and the grid keeps out.
      if (any && ribbons && !far) {
        const step = SKIP * cell, bx = x0 - SPREAD * step, bz = z0 - SPREAD * step, wide = (POND - 1) * step, seen = new Set<Piece>();
        for (let j = Math.floor(bz / PIECE_M); j <= Math.floor((bz + wide) / PIECE_M); j++) for (let i = Math.floor(bx / PIECE_M); i <= Math.floor((bx + wide) / PIECE_M); i++) for (const p of pieces.get(i * 4096 + j) ?? []) {
          if (!p.fall || seen.has(p)) continue;
          seen.add(p); const dx = p.bx - p.ax, dz = p.bz - p.az, len = dx * dx + dz * dz || 1, r = Math.max(p.ha, p.hb) + 2.5, m = Math.sqrt(len), back = 12;
          for (let q = Math.max(0, Math.ceil((Math.min(p.az, p.bz) - r - back - bz) / step)); q <= Math.min(POND - 1, Math.floor((Math.max(p.az, p.bz) + r + back - bz) / step)); q++) for (let k = Math.max(0, Math.ceil((Math.min(p.ax, p.bx) - r - back - bx) / step)); k <= Math.min(POND - 1, Math.floor((Math.max(p.ax, p.bx) + r + back - bx) / step)); k++) {
            const x = bx + k * step - p.ax, z = bz + q * step - p.az, t = (x * dx + z * dz) / len, above = t * m <= -0.5 && t * m > -back;
            // Where the wall already goes down beside the bed above, nothing stands at the height of the river there.
            if (above) { const o = q * POND + k; if (T[o] === 1 && K[o] === 3 && (t * m > -3 || L[o]! - ponds.height[o]! > 2.4)) T[o] = 99; continue; }
            if (t * m < -0.5 || t * m > m - 0.5 || Math.abs(x * dz - z * dx) / m > r) continue;
            const o = q * POND + k; if (T[o] === 1 && K[o] === 3) T[o] = 99;
          }
        }
      }
      out.sunk = all;
      if (any) for (let pass = 2; pass < 2 + SPREAD; pass++) for (let j = 0; j < POND; j++) for (let i = 0; i < POND; i++) {
        const o = j * POND + i;
        if (T[o]) continue;
        let sum = 0, y = 0, x = 0, z = 0, k = 0;
        for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
          const ii = i + p, jj = j + q, u = jj * POND + ii;
          if (ii < 0 || jj < 0 || ii >= POND || jj >= POND || !T[u] || T[u]! >= pass) continue;
          sum++; y += L[u]!; x += V[u * 2]!; z += V[u * 2 + 1]!; k = K[u]!;
        }
        // Where the ground drops away behind a bank it does not go on through the air, but lays itself down on it.
        // (Lava ends there instead: what goes on down is a stream's, and those have their own ribbon.)
        const deep = ponds.height[o]!, dry = K[o] === 0; y /= sum || 1;
        if (sum && !(dry && k === 5 && deep < y - 1.2)) { L[o] = dry && k === 5 ? Math.min(y, deep + 0.25) : dry && k === 3 && deep < y - 0.3 ? deep - 1.2 : y; V[o * 2] = x / sum; V[o * 2 + 1] = z / sum; K[o] = k; T[o] = pass; }
      }
      out.wet = any ? pool(out, cell) : 0;
      // What is white in a river is for the sea how open it lies.
      if (out.wet && level < 3) { const open = yield* swell(x0, z0, size); for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const o = (j * SIDE + i) * 4; if (out.flow[o + 3]! > 0 && out.flow[o + 2] === 0) out.flow[o + 3] = 1 + 126 * open(x0 + i * cell, z0 + j * cell); } } else if (out.wet) for (let o = 0; o < FLAT * 4; o += 4) if (out.flow[o + 3]! > 0 && out.flow[o + 2] === 0) out.flow[o + 3] = 127;
      if (out.wet) for (let v = 0; v < FLAT; v++) if (out.level[v * 2]! > hi && out.flow[v * 4 + 3]! >= 0) hi = Math.max(hi, out.level[v * 2]!);
      yield 0.8;

      // ── Paint: the mixture of countries at every second vertex, blended between them ──
      const names = land.biomeNames, bulk = !!land.sampleGrid && !!names;
      if (bulk) { land.sampleGrid!(x0, z0, SKIP * cell, HALF, paints); yield 0.88; }
      for (let j = 0; j < HALF; j++) {
        for (let i = 0; i < HALF; i++) {
          const x = clamp(x0 + i * SKIP * cell), z = clamp(z0 + j * SKIP * cell), o = j * HALF + i;
          if (bulk) mixGroundOf(names!, ids, shares, o, F, o * FIELDS); else { land.biomes(x, z, mix); mixGround(mix, F, o * FIELDS); }
          const plot = cell <= 32 ? land.field?.(x, z) : null;
          if (plot && (bulk ? FARMED.has(names![ids[o * 3]!]!) && shares[o * 3]! > 0.55 : FARMED.has(mix.a) && mix.wa > 0.55)) till(F, o * FIELDS, plot.crop, plot.dice);
          drift[o * 2] = driftNear(x, z); drift[o * 2 + 1] = driftFar(x, z);
        }
        if (j % 6 === 5) yield share(j, 0.88, 0.93, HALF);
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

      out.bank.fill(0); feet(out, cell); if (ribbons) brinks(out, x0, z0, cell);

      // ── The skirt: the border once more. The shader lets it hang. ──
      for (let k = 0; k < RIM; k++) {
        const from = RIMS[k]!, to = FLAT + k;
        h[to * 2] = h[from * 2]!; h[to * 2 + 1] = h[from * 2 + 1]!;
        for (const a of [n, out.tone, out.rock, out.a, out.b, out.crown, out.more, out.bank]) for (let c = 0; c < 4; c++) a[to * 4 + c] = a[from * 4 + c]!;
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
      for (let c = 0; c < 4; c++) { const o = (c & 2 ? j1 : j0) * POND + (c & 1 ? i1 : i0); if (!T[o] || T[o]! > 90) continue; sum++; y += L[o]!; x += V[o * 2]!; z += V[o * 2 + 1]!; if (T[o]! < best) { best = T[o]!; k = K[o]! - 1; } }
      // Above a fall and below it: this corner belongs to the one its ground belongs to, and never to something in between.
      if (sum > 1) { let up = -Infinity, down = Infinity, own = 0, off = Infinity; for (let c = 0; c < 4; c++) { const o = (c & 2 ? j1 : j0) * POND + (c & 1 ? i1 : i0); if (!T[o] || T[o]! > 90) continue; const l = L[o]!, d = Math.abs(l - h[v * 2]! - 0.4); up = Math.max(up, l); down = Math.min(down, l); if (d < off) { off = d; own = l; } } if (up - down > 1.5) y = own * sum; }
      if (!sum) { flow[v * 4 + 3] = -1; level[v * 2] = level[v * 2 + 1] = h[v * 2]! - 4; flow[v * 4] = flow[v * 4 + 1] = flow[v * 4 + 2] = 0; continue; }
      y /= sum;
      // How much it falls over the next few metres: that is where it runs white.
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const o = (j0 + q) * POND + i0 + p; if (T[o] && T[o]! < 90) { top = Math.max(top, L[o]!); low = Math.min(low, L[o]!); } }
      const white = K[j0 * POND + i0] === 1 ? 0 : smoothstep(0.05, 0.3, (top - low) / (cell * SKIP * 2));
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
    /** Between two levels no sheet hangs in the air: what goes down there has a skin of its own (falls.ts, lava.ts). */
    const torn = cell > 4 ? 1e9 : 1.35 * cell;
    for (let j = 0; j < QUADS; j++) for (let i = 0; i < QUADS; i++) {
      const a = j * SIDE + i, b = a + 1, d = a + SIDE, e = d + 1;
      if (!(wet(a) || wet(b) || wet(d) || wet(e)) || dry(a) || dry(b) || dry(d) || dry(e) || Math.max(level[a * 2]!, level[b * 2]!, level[d * 2]!, level[e * 2]!) - Math.min(level[a * 2]!, level[b * 2]!, level[d * 2]!, level[e * 2]!) > torn) continue;
      pools[n++] = a; pools[n++] = e; pools[n++] = b; pools[n++] = a; pools[n++] = d; pools[n++] = e;
    }
    return n;
  }
}

interface Piece { lava: boolean; /** Here the river goes down a face of rock and has a skin of its own (falls.ts). */ fall: boolean; ax: number; az: number; bx: number; bz: number; la: number; lb: number; ha: number; hb: number; /** How far it has opened into the sea at both ends (RiverPoint.open). */ oa: number; ob: number; /** How flat it lies to the left and to the right, looking downstream: `bank`, the last of the four. */ left: number; right: number }
const PIECE_M = 256;
/** What `flow` says of a river; with so much more on top it is one that is all sea already, and only its water still runs. */
export const RIVER = 40, SALT = 9;
/** All sea a little before it is quite open: there the sea's own water begins, in squares of ten metres, and nobody is to see them. */
export const salted = (open: number): number => RIVER + Math.round(SALT * Math.min(1, open * 1.2) ** 2);
/** From how broad its bed is beside the water (`bed` in scripts/worldgen/drawn.py makes it broad on the inside of a bend and narrow on the outside): 0 to 1, a straight one 0.5. */
const flatOf = (beside: number, half: number): number => Math.max(0, Math.min(1, (beside - 1.2) / (1.1 * (1.4 + 0.8 * half))));
/** Stretches of river by the square they run through. */
function riverPieces(rivers: readonly RiverLine[]): Map<number, Piece[]> {
  const out = new Map<number, Piece[]>();
  for (const r of rivers) for (let i = 0; i + 1 < r.points.length; i++) {
    const a = r.points[i]!, b = r.points[i + 1]!, p: Piece = { lava: r.kind === 'lava', fall: r.kind === 'river' && falling(a, b), ax: a.x, az: a.z, bx: b.x, bz: b.z, la: a.level, lb: b.level, ha: a.half, hb: b.half, oa: a.open ?? 0, ob: b.open ?? 0, left: flatOf(a.bedL - a.half, a.half), right: flatOf(a.bedR - a.half, a.half) }, w = Math.max(a.half, b.half) + 4;
    for (let j = Math.floor((Math.min(a.z, b.z) - w) / PIECE_M); j <= Math.floor((Math.max(a.z, b.z) + w) / PIECE_M); j++) for (let k = Math.floor((Math.min(a.x, b.x) - w) / PIECE_M); k <= Math.floor((Math.max(a.x, b.x) + w) / PIECE_M); k++) { const key = k * 4096 + j, l = out.get(key); if (l) l.push(p); else out.set(key, [p]); }
  }
  return out;
}
const byte = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 255 : v * 255 + 0.5);
const root = (v: number): number => byte(Math.sqrt(v));
/** Snow is not white: it is what the sky leaves on it. */
const WHITE = [0.80, 0.85, 0.90] as const;

/** Everything the shader wants to know about one vertex. `d0` drifts over tens of metres, `d1` over hundreds. */
function paint(out: ChunkArrays, v: number, f: Float32Array, x: number, z: number, d0: number, d1: number): void {
  const o = v * 4, y = out.h[v * 2]!, nx = out.n[o]! / 32767, nz = out.n[o + 1]! / 32767, up = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz));
  const t = smoothstep(0.30, 0.70, d0 * 0.62 + d1 * 0.38), sun = 0.93 + 0.14 * d1;
  // Snow stays where it is high and not too steep, longer on the side that looks north, and in hollows nobody can see.
  // The further north, the lower it stays: at the edge of the ice it lies down to the shore.
  const line = f[SNOW]! - 175 * smoothstep(-2500, -4100, z) * (1 - f[GLOW]!) + (d0 - 0.5) * 70 + (d1 - 0.5) * 60 - nz * -46, snow = smoothstep(-26, 34, y - line) * smoothstep(0.62, 0.78, up);
  const shore = out.wet && out.flow[o + 3]! >= 0 ? smoothstep(1.1, 0.05, y - out.level[v * 2]!) : 0, wetAt = f[WET]! > 0 ? Math.max(shore, f[WET]! * smoothstep(1.25, 0.35, y + 0.9 * (d0 - 0.5))) : shore;
  for (let k = 0; k < 3; k++) {
    const soil = (f[DEEP + k]! + (f[PALE + k]! - f[DEEP + k]!) * t) * sun;
    out.tone[o + k] = root(soil + (WHITE[k]! - soil) * snow); out.rock[o + k] = root(f[ROCK + k]! * (0.86 + 0.28 * d1)); out.crown[o + k] = root(f[CROWN + k]! * (0.72 + 0.56 * d0));
  }
  out.tone[o + 3] = byte(wetAt); out.rock[o + 3] = byte(f[BEDS]!);
  // Woods have edges and clearings of their own; from afar one sees them as patches.
  out.crown[o + 3] = byte(f[WOOD]! * smoothstep(0.05, 0.3, f[WOOD]! + (noise2(x * 0.013, z * 0.013) - 0.5) * 0.5) * (1 - snow * 0.5) * (1 - wetAt) * smoothstep(0.5, 0.66, up));
  for (let k = 0; k < 4; k++) { out.a[o + k] = byte(f[OF + k]! * (1 - snow) + (k === 3 ? snow : 0)); out.b[o + k] = byte(f[OF + 4 + k]! * (1 - snow)); }
  out.more[o] = byte(snow); out.more[o + 1] = byte(f[GLOW]!); out.more[o + 2] = byte(f[TORN]!); out.more[o + 3] = 0;
}
/** Metres of the grid feet stand on. */
export const GROUND_CELL = CELL;
