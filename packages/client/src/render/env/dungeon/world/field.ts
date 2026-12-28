import type { Steps } from '../../../../steps.ts';

/**
 * What is solid, as a number for every place: metres to the nearest stone, below zero inside it. Rock is made as such a thing first and as
 * triangles second (contour.ts), and everything else asks the same sheet of numbers: how open a corner is, what stands between a lamp and a
 * wall, how far one sees, where the lens may hang.
 */
export type V3 = readonly [number, number, number];
/** `n`, if given, gets the way that leads out of the stone. Nowhere may the number change faster than the way one goes. */
export type Solid = (x: number, y: number, z: number, n?: Float64Array) => number;
export interface Box3 { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }

export interface Field {
  readonly box: Box3; readonly cell: number; readonly nx: number; readonly ny: number; readonly nz: number;
  /** In UNITs of a metre: a whole valley of them has to fit into the memory of a small machine. */
  readonly d: Int16Array;
  /** Metres to stone, between the points. Outside of the sheet there is stone. */
  at(x: number, y: number, z: number): number;
  /** 1 if nothing at all stands between two places, 0 if something does, less than 1 where the light only just gets past: the smaller `sharp`, the softer. */
  clear(ax: number, ay: number, az: number, bx: number, by: number, bz: number, sharp?: number): number;
  /** Metres one gets from here this way, `most` at the most. */
  reach(x: number, y: number, z: number, dx: number, dy: number, dz: number, most: number): number;
}

/** So many steps to a metre; 63 m are as far as it counts. */
export const UNIT = 512;
export const inUnits = (v: number): number => Math.round((v > 63 ? 63 : v < -63 ? -63 : v) * UNIT);
/** Coarse points first; only blocks with stone near by are looked at more closely. */
const BLOCK = 6;

export function* fieldSteps(solid: Solid, box: Box3, cell: number): Steps<Field> {
  const nx = Math.ceil((box.x1 - box.x0) / cell / BLOCK) * BLOCK + 1, ny = Math.ceil((box.y1 - box.y0) / cell / BLOCK) * BLOCK + 1, nz = Math.ceil((box.z1 - box.z0) / cell / BLOCK) * BLOCK + 1, d = new Int16Array(nx * ny * nz);
  const bx = (nx - 1) / BLOCK, by = (ny - 1) / BLOCK, bz = (nz - 1) / BLOCK, cx = bx + 1, cy = by + 1, coarse = new Float32Array(cx * cy * (bz + 1)), wide = cell * BLOCK, near = wide * 0.9;
  for (let k = 0; k <= bz; k++) { for (let j = 0; j <= by; j++) for (let i = 0; i <= bx; i++) coarse[(k * cy + j) * cx + i] = solid(box.x0 + i * wide, box.y0 + j * wide, box.z0 + k * wide); if (k % 4 === 3) yield (k / bz) * 0.12; }
  let work = 0;
  for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
    const c = (k * cy + j) * cx + i, a = coarse[c]!, b = coarse[c + 1]!, e = coarse[c + cx]!, f = coarse[c + cx + 1]!, u = c + cx * cy, a1 = coarse[u]!, b1 = coarse[u + 1]!, e1 = coarse[u + cx]!, f1 = coarse[u + cx + 1]!;
    const least = Math.min(a, b, e, f, a1, b1, e1, f1), most = Math.max(a, b, e, f, a1, b1, e1, f1), far = least > near || most < -near;
    // The last row belongs to the last block only.
    const li = i === bx - 1 ? BLOCK : BLOCK - 1, lj = j === by - 1 ? BLOCK : BLOCK - 1, lk = k === bz - 1 ? BLOCK : BLOCK - 1;
    for (let q = 0; q <= lk; q++) for (let p = 0; p <= lj; p++) {
      const w = q / BLOCK, v = p / BLOCK, row = ((k * BLOCK + q) * ny + j * BLOCK + p) * nx + i * BLOCK, y = box.y0 + (j * BLOCK + p) * cell, z = box.z0 + (k * BLOCK + q) * cell;
      if (far) {
        const l = (a * (1 - v) + e * v) * (1 - w) + (a1 * (1 - v) + e1 * v) * w, r = (b * (1 - v) + f * v) * (1 - w) + (b1 * (1 - v) + f1 * v) * w;
        for (let o = 0; o <= li; o++) d[row + o] = inUnits(l + ((r - l) * o) / BLOCK);
      } else for (let o = 0; o <= li; o++) d[row + o] = inUnits(solid(box.x0 + (i * BLOCK + o) * cell, y, z));
    }
    work += far ? 1 : 12;
    if (work > 160) { work = 0; yield 0.12 + 0.88 * ((k * by + j) / (bz * by)); }
  }
  return fieldOf(box, cell, nx, ny, nz, d);
}

export function fieldOf(box: Box3, cell: number, nx: number, ny: number, nz: number, d: Int16Array): Field {
  const one = 1 / cell, layer = nx * ny;
  const at = (x: number, y: number, z: number): number => {
    const u = (x - box.x0) * one, v = (y - box.y0) * one, w = (z - box.z0) * one;
    if (u < 0 || v < 0 || w < 0 || u >= nx - 1 || v >= ny - 1 || w >= nz - 1) return -1;
    const i = u | 0, j = v | 0, k = w | 0, p = u - i, q = v - j, r = w - k, c = (k * ny + j) * nx + i, e = c + nx, f = c + layer, g = f + nx;
    const a = d[c]! + (d[c + 1]! - d[c]!) * p, b = d[e]! + (d[e + 1]! - d[e]!) * p, h = d[f]! + (d[f + 1]! - d[f]!) * p, o = d[g]! + (d[g + 1]! - d[g]!) * p, s = a + (b - a) * q;
    return (s + (h + (o - h) * q - s) * r) / UNIT;
  };
  return {
    box, cell, nx, ny, nz, d, at,
    clear(ax, ay, az, bx, by, bz, sharp = 6) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (l < 0.01) return 1;
      const ux = dx / l, uy = dy / l, uz = dz / l;
      let k = 1;
      // Never quite up to the lamp: it may hang on a wall.
      for (let t = cell * 0.7, n = 0; t < l - cell * 0.8 && n < 40; n++) { const h = at(ax + ux * t, ay + uy * t, az + uz * t); if (h < 0.04 * cell) return 0; const s = (sharp * h) / t; if (s < k) k = s; t += h < cell * 0.4 ? cell * 0.4 : h; }
      return k;
    },
    reach(x, y, z, dx, dy, dz, most) {
      let t = 0;
      for (let n = 0; t < most && n < 60; n++) { const h = at(x + dx * t, y + dy * t, z + dz * t); if (h < 0.05 * cell) return t; t += h < cell * 0.4 ? cell * 0.4 : h; }
      return most;
    },
  };
}

// ── Putting solids together. `n` is only asked for where a corner of the skin is laid, so nobody writes it for nothing. ──
const N2 = new Float64Array(3);
/** Both. */
export const both = (a: Solid, b: Solid): Solid => (x, y, z, n) => { const p = a(x, y, z, n), q = b(x, y, z); if (q >= p) return p; if (n) b(x, y, z, n); return q; };
/** `a` with the air of `b` cut out of it: `b` is what is taken away. */
export const cutOut = (a: Solid, b: Solid): Solid => (x, y, z, n) => { const p = a(x, y, z, n), q = -b(x, y, z); if (q <= p) return p; if (n) { b(x, y, z, N2); n[0] = -N2[0]!; n[1] = -N2[1]!; n[2] = -N2[2]!; } return q; };
/** The way out of a solid that does not know it itself. */
export function outward(s: Solid, x: number, y: number, z: number, e: number, n: Float64Array): void {
  const a = s(x + e, y - e, z - e), b = s(x - e, y - e, z + e), c = s(x - e, y + e, z - e), d = s(x + e, y + e, z + e), nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  n[0] = nx / l; n[1] = ny / l; n[2] = nz / l;
}
