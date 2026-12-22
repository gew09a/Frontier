import * as THREE from 'three';
import type { Bounds } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { jitter } from '../noise.ts';

/** Land past the playable bounds: a coarse sheet that starts on the border and gets coarser the further out. */
export interface RangeSpec {
  bounds: Bounds;
  /** How far it reaches beyond them, metres. */
  extent: number;
  height(x: number, z: number): number;
  /** Colour of a facet around its middle; `slope` 0 flat, towards 1 upright. Linear rgb into `out`. */
  paint(x: number, y: number, z: number, slope: number, out: THREE.Color): void;
  /** Spacing along the border, metres. The seam closes when the ground inside has corners there too. */
  cell?: number;
}

export const outsideOf = (b: Bounds, x: number, z: number): number => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));

/** One geometry per side of the world, so three of the four are normally culled. */
export function* rangeSteps({ bounds: B, extent, height, paint, cell = 10 }: RangeSpec): Steps<[side: string, geometry: THREE.BufferGeometry][]> {
  const line = (min: number, max: number): number[] => {
    const out: number[] = []; const n = Math.round((max - min) / cell);
    for (let i = 0; i <= n; i++) out.push(min + ((max - min) * i) / n);
    for (let step = 8, a = min, b = max; b < max + extent; step = Math.min(24, step * 1.2)) { a -= step; b += step; out.unshift(a); out.push(b); }
    return out;
  };
  const xs = line(B.minX, B.maxX), zs = line(B.minZ, B.maxZ);
  const pt = (i: number, j: number): [number, number, number] => {
    let x = xs[i]!, z = zs[j]!;
    const d = outsideOf(B, x, z);
    if (d > 4) { const k = Math.min(9, d * 0.3); x += jitter(x, z, 1) * k; z += jitter(xs[i]!, z, 2) * k; }
    return [x, height(x, z), z];
  };
  const inside = (a: number, b: number, lo: number, hi: number) => a >= lo - 0.01 && b <= hi + 0.01;
  // Every corner once, with the normal of the land around it: hills in the distance are the last thing that may look folded.
  const w = xs.length, h = zs.length, c = new THREE.Color(), P = new Float32Array(w * h * 3), N = new Float32Array(w * h * 3), C = new Float32Array(w * h * 3);
  for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) P.set(pt(i, j), (j * w + i) * 3); if (j % 8 === 7) yield (0.4 * j) / h; }
  const cells: [side: 'n' | 's' | 'w' | 'e', tris: number[]][] = [], midX = (B.minX + B.maxX) / 2;
  for (let j = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++) {
    const a = j * w + i, b = a + 1, d = a + w, e = d + 1, tris = jitter(xs[i]!, zs[j]!, 4) > 0 ? [a, d, e, a, e, b] : [a, d, b, b, d, e];
    for (let t = 0; t < 6; t += 3) {
      const u = tris[t]! * 3, v = tris[t + 1]! * 3, x = tris[t + 2]! * 3, ux = P[v]! - P[u]!, uy = P[v + 1]! - P[u + 1]!, uz = P[v + 2]! - P[u + 2]!, vx = P[x]! - P[u]!, vy = P[x + 1]! - P[u + 1]!, vz = P[x + 2]! - P[u + 2]!;
      for (const q of [u, v, x]) { N[q]! += uy * vz - uz * vy; N[q + 1]! += uz * vx - ux * vz; N[q + 2]! += ux * vy - uy * vx; }
    }
    if (inside(xs[i]!, xs[i + 1]!, B.minX, B.maxX) && inside(zs[j]!, zs[j + 1]!, B.minZ, B.maxZ)) continue;
    cells.push([zs[j + 1]! <= B.minZ + 0.01 ? 'n' : zs[j]! >= B.maxZ - 0.01 ? 's' : xs[i]! < midX ? 'w' : 'e', tris]);
  }
  yield 0.5;
  for (let i = 0; i < w * h; i++) {
    const o = i * 3, l = Math.hypot(N[o]!, N[o + 1]!, N[o + 2]!) || 1;
    N[o]! /= l; N[o + 1]! /= l; N[o + 2]! /= l;
    paint(P[o]!, P[o + 1]!, P[o + 2]!, 1 - N[o + 1]!, c);
    c.multiplyScalar(1 + jitter(P[o]!, P[o + 2]!, 3) * 0.06).toArray(C, o);
    if (i % (w * 12) === 0) yield 0.5 + (0.3 * i) / (w * h);
  }
  const out: [string, THREE.BufferGeometry][] = [];
  for (const side of ['n', 's', 'w', 'e'] as const) {
    const own = new Map<number, number>(), idx: number[] = [], pos: number[] = [], nor: number[] = [], col: number[] = [];
    for (const [s, tris] of cells) if (s === side) for (const v of tris) {
      let k = own.get(v);
      if (k === undefined) { k = own.size; own.set(v, k); const o = v * 3; pos.push(P[o]!, P[o + 1]!, P[o + 2]!); nor.push(N[o]!, N[o + 1]!, N[o + 2]!); col.push(C[o]!, C[o + 1]!, C[o + 2]!); }
      idx.push(k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    out.push([side, g]);
    yield 0.8 + 0.05 * out.length;
  }
  return out;
}
