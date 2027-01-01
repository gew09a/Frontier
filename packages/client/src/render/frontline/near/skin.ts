import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';

/**
 * Shapes too large and too crooked for the kit come as blocks of bytes: for every metre how far it is to their skin, 128 at it, lower inside (scripts/worldgen/sculpt/clay.py). Here the skin is laid over such a block, as fine or as coarse as the
 * distance asks for: the same block is the giant one stands under and the one on the horizon.
 */
export interface Block { readonly n: readonly [number, number, number]; readonly low: readonly [number, number, number]; readonly step: number; readonly v: Uint8Array }

export async function fetchBlock(url: string): Promise<Block> {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const all = await r.arrayBuffer(), k = new DataView(all).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, k))) as Omit<Block, 'v'>;
  const v = new Uint8Array(await new Response(new Blob([new Uint8Array(all, 4 + k)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), nx = head.n[0];
  for (let i = 0; i < v.length; i += nx) { let a = 128; for (let x = 0; x < nx; x++) v[i + x] = a = (a + v[i + x]!) & 255; }
  return { ...head, v };
}
/** The same at half the fineness: each byte the mean of eight. */
export function halved(b: Block): Block {
  const [nx, ny, nz] = b.n, mx = (nx >> 1) + 1, my = (ny >> 1) + 1, mz = (nz >> 1) + 1, v = new Uint8Array(mx * my * mz).fill(255), at = (x: number, y: number, z: number): number => (x < nx && y < ny && z < nz ? b.v[(z * ny + y) * nx + x]! : 255);
  for (let z = 0, k = 0; z < mz; z++) for (let y = 0; y < my; y++) for (let x = 0; x < mx; x++, k++) { let s = 0; for (let q = 0; q < 8; q++) s += at(2 * x + (q & 1), 2 * y + ((q >> 1) & 1), 2 * z + (q >> 2)); v[k] = s >> 3; }
  return { n: [mx, my, mz], low: [b.low[0] + b.step / 2, b.low[1] + b.step / 2, b.low[2] + b.step / 2], step: b.step * 2, v };
}
/** How solid it is there, 0..255, in metres of the block; outside of it is air. */
export function asked(b: Block): (x: number, y: number, z: number) => number {
  const [nx, ny, nz] = b.n, [lx, ly, lz] = b.low, v = b.v, s = b.step;
  return (x, y, z) => {
    const a = (x - lx) / s, c = (y - ly) / s, e = (z - lz) / s, i = Math.floor(a), j = Math.floor(c), k = Math.floor(e); if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return 255;
    const f = a - i, g = c - j, h = e - k, p = (k * ny + j) * nx + i, q = p + nx, r = p + nx * ny, t = r + nx, m = (o: number): number => v[o]! + (v[o + 1]! - v[o]!) * f, lo = m(p) + (m(q) - m(p)) * g, hi = m(r) + (m(t) - m(r)) * g; return lo + (hi - lo) * h;
  };
}
const SEVEN = [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const;
/** The skin: one corner for every cell the surface goes through, in the middle of where it cuts the cell's edges. `air`: a coarse block of the same, for how much of the sky a spot has. Colour holds that alone; what it is painted with is the material's affair. */
export function* skinSteps(b: Block, air: Block): Steps<THREE.BufferGeometry> {
  const [nx, ny, nz] = b.n, [lx, ly, lz] = b.low, v = b.v, s = b.step, W = nx, H = nx * ny, pos: number[] = [], index: number[] = []; let under = new Int32Array(H).fill(-1), here = new Int32Array(H).fill(-1);
  for (let z = 0; z < nz - 1; z++) {
    here.fill(-1);
    for (let y = 0; y < ny - 1; y++) for (let x = 0, p = z * H + y * W; x < nx - 1; x++, p++) {
      const a = v[p]!, c = v[p + 1]!, d = v[p + W]!, e = v[p + W + 1]!, f = v[p + H]!, g = v[p + H + 1]!, h = v[p + H + W]!, i = v[p + H + W + 1]!, bits = (a < 128 ? 1 : 0) | (c < 128 ? 2 : 0) | (d < 128 ? 4 : 0) | (e < 128 ? 8 : 0) | (f < 128 ? 16 : 0) | (g < 128 ? 32 : 0) | (h < 128 ? 64 : 0) | (i < 128 ? 128 : 0);
      if (bits === 0 || bits === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0; const edge = (m: number, o: number, ox: number, oy: number, oz: number, ax: 0 | 1 | 2): void => { if (m < 128 === o < 128) return; const t = (128 - m) / (o - m); sx += ox + (ax === 0 ? t : 0); sy += oy + (ax === 1 ? t : 0); sz += oz + (ax === 2 ? t : 0); n++; };
      edge(a, c, 0, 0, 0, 0); edge(d, e, 0, 1, 0, 0); edge(f, g, 0, 0, 1, 0); edge(h, i, 0, 1, 1, 0); edge(a, d, 0, 0, 0, 1); edge(c, e, 1, 0, 0, 1); edge(f, h, 0, 0, 1, 1); edge(g, i, 1, 0, 1, 1); edge(a, f, 0, 0, 0, 2); edge(c, g, 1, 0, 0, 2); edge(d, h, 0, 1, 0, 2); edge(e, i, 1, 1, 0, 2);
      const me = pos.length / 3, q = y * W + x; here[q] = me; pos.push(lx + (x + sx / n) * s, ly + (y + sy / n) * s, lz + (z + sz / n) * s);
      const quad = (o: number, r: number, t: number, flip: boolean): void => { if (o < 0 || r < 0 || t < 0) return; if (flip) index.push(me, r, o, me, t, r); else index.push(me, o, r, me, r, t); };
      if (a < 128 !== c < 128 && y > 0 && z > 0) quad(here[q - W]!, under[q - W]!, under[q]!, a >= 128);
      if (a < 128 !== d < 128 && x > 0 && z > 0) quad(under[q]!, under[q - 1]!, here[q - 1]!, a >= 128);
      if (a < 128 !== f < 128 && x > 0 && y > 0) quad(here[q - 1]!, here[q - W - 1]!, here[q - W]!, a >= 128);
    }
    [under, here] = [here, under]; if (z % 6 === 5) yield 0.6 * (z / nz);
  }
  const count = pos.length / 3, normal = new Float32Array(count * 3), paint = new Uint8Array(count * 3), into = asked(b), open = asked(air);
  for (let k = 0; k < count; k++) {
    const x = pos[3 * k]!, y = pos[3 * k + 1]!, z = pos[3 * k + 2]!; let g0 = 0, g1 = 0, g2 = 0;
    for (let a = 0; a < 3; a++) { const [dx, dy, dz] = SEVEN[a]!, d = into(x + dx * s, y + dy * s, z + dz * s) - into(x - dx * s, y - dy * s, z - dz * s); if (a === 0) g0 = d; else if (a === 1) g1 = d; else g2 = d; }
    const l = Math.hypot(g0, g1, g2) || 1; g0 /= l; g1 /= l; g2 /= l; normal[3 * k] = g0; normal[3 * k + 1] = g1; normal[3 * k + 2] = g2;
    // How much of the sky is left: what stands before it at three, seven and fifteen metres, and a little above.
    let light = 0; for (const [m, w] of [[3, 0.34], [7, 0.36], [15, 0.30]] as const) light += w * Math.min(1, Math.max(0, (open(x + g0 * m, y + g1 * m + m * 0.35, z + g2 * m) - 70) / 150)); paint[3 * k] = paint[3 * k + 1] = paint[3 * k + 2] = Math.round(255 * (0.16 + 0.84 * light));
    if (k % 4000 === 3999) yield 0.6 + 0.4 * (k / count);
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); out.setAttribute('color', new THREE.BufferAttribute(paint, 3, true)); out.setIndex(count > 65535 ? new THREE.Uint32BufferAttribute(index, 1) : new THREE.Uint16BufferAttribute(index, 1));
  out.computeBoundingSphere(); out.computeBoundingBox(); return out;
}
