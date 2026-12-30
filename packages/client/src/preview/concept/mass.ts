import * as THREE from 'three';
import { createWorldMaterial, SURFACES, type Surface } from '../../render/materials/index.ts';
import { fbm, mix, smooth, soft, type P3 } from './kit.ts';

/**
 * Rock, islands, caves and whatever else is no slab with noise on it: a solid is said as a number at every place (over 0 inside, about metres to its skin), and gets
 * its skin by surface nets. So it may hang over, be hollow, and have ledges.
 */
export type Solid = (x: number, y: number, z: number) => number;
export interface Mass { geometry: THREE.BufferGeometry; /** The highest skin at a place, or null where there is none; from `under` downwards if said. */ top(x: number, z: number, under?: number): number | null; /** How deep inside, from the grid. */ at: Solid; step: number }
/** `sure`: how much further than it says the skin may be off, for solids whose number is no honest distance. */
export function mass(min: P3, max: P3, step: number, solid: Solid, sure = 1.6): Mass {
  const nx = Math.ceil((max[0] - min[0]) / step) + 1, ny = Math.ceil((max[1] - min[1]) / step) + 1, nz = Math.ceil((max[2] - min[2]) / step) + 1, D = new Float32Array(nx * ny * nz), sy = nx, sz = nx * ny, B = 5, far = sure * step * B * 0.87;
  for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
    const ex = Math.min(nx, bx + B), ey = Math.min(ny, by + B), ez = Math.min(nz, bz + B), h = (B - 1) / 2, c = solid(min[0] + (bx + h) * step, min[1] + (by + h) * step, min[2] + (bz + h) * step), all = Math.abs(c) > far;
    for (let k = bz; k < ez; k++) for (let j = by; j < ey; j++) for (let i = bx, q = bx + j * sy + k * sz; i < ex; i++, q++) D[q] = all ? c : solid(min[0] + i * step, min[1] + j * step, min[2] + k * step);
  }
  const V = new Int32Array(nx * ny * nz).fill(-1), at: number[] = [], idx: number[] = [], C = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * sy + k * sz; let m = 0; for (let c = 0; c < 8; c++) if (D[q + C[c]!]! > 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { const A = (m >> a) & 1, Bb = (m >> b) & 1; if (A === Bb) continue; const da = D[q + C[a]!]!, db = D[q + C[b]!]!, t = da / (da - db); x += mix(a & 1, b & 1, t); y += mix((a >> 1) & 1, (b >> 1) & 1, t); z += mix(a >> 2, b >> 2, t); n++; }
    V[q] = at.length / 3; at.push(min[0] + (i + x / n) * step, min[1] + (j + y / n) * step, min[2] + (k + z / n) * step);
  }
  const face = (a: number, b: number, c: number, d: number, turn: boolean): void => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (turn) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + j * sy + k * sz, a = D[q]! > 0;
    if (a !== D[q + 1]! > 0) face(V[q - sy - sz]!, V[q - sz]!, V[q - sy]!, V[q]!, !a);
    if (a !== D[q + sy]! > 0) face(V[q - 1 - sz]!, V[q - 1]!, V[q - sz]!, V[q]!, !a);
    if (a !== D[q + sz]! > 0) face(V[q - 1 - sy]!, V[q - sy]!, V[q - 1]!, V[q]!, !a);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals();
  const val = (x: number, y: number, z: number): number => {
    const u = (x - min[0]) / step, v = (y - min[1]) / step, w = (z - min[2]) / step, i = Math.floor(u), j = Math.floor(v), k = Math.floor(w); if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return -step * 4;
    const q = i + j * sy + k * sz, a = u - i, b = v - j, c = w - k; return mix(mix(mix(D[q]!, D[q + 1]!, a), mix(D[q + sy]!, D[q + sy + 1]!, a), b), mix(mix(D[q + sz]!, D[q + sz + 1]!, a), mix(D[q + sz + sy]!, D[q + sz + sy + 1]!, a), b), c);
  };
  return { geometry: g, at: val, step, top(x, z, under = max[1]) { let y = Math.min(under, max[1] - step * 1.01), was = val(x, y, z); if (was > 0) return null; for (; y > min[1]; y -= step * 0.7) { const v = val(x, y, z); if (v > 0) return y + step * 0.7 * (v / (v - was)); was = v; } return null; } };
}
/** The larger of two, without a crease where they meet; and the smaller. */
export const join = (a: number, b: number, k: number): number => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k * 0.25; };
export const cut = (a: number, b: number, k: number): number => -join(-a, -b, k);

let skinned: THREE.Material | null = null;
export type Wear = (p: THREE.Vector3, n: THREE.Vector3, out: THREE.Color, i: number) => Surface;
/** Paint and material for any geometry that has an index: `wear` paints each point and says what it is made of. `tex`: how many times larger than life the picture of that is laid on. */
export function skin(g: THREE.BufferGeometry, wear: Wear, o: { tex?: number; shadow?: boolean; /** How much a place shines by itself, 0..1. */ glow?: (p: THREE.Vector3, n: THREE.Vector3, i: number) => number } = {}): THREE.Mesh {
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), I = g.index!, k = 1 / (o.tex ?? 1), N = p.count, P = new THREE.Vector3(), M = new THREE.Vector3(), c = new THREE.Color(), made = new Uint8Array(N), paints = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { made[i] = SURFACES.indexOf(wear(P.fromBufferAttribute(p, i), M.fromBufferAttribute(n, i), c, i) as (typeof SURFACES)[number]) + 1; paints[i * 3] = c.r; paints[i * 3 + 1] = c.g; paints[i * 3 + 2] = c.b; }
  // Which picture it shows cannot change within a triangle: along such an edge there are two of each point.
  const own = new Map<number, number>(), from: number[] = [], lay: number[] = [], idx = new Uint32Array(I.count);
  for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), d = I.getX(t + 2), l = made[b] === made[d] ? made[b]! : made[a]!; for (let j = 0; j < 3; j++) { const v = [a, b, d][j]!, key = v * 32 + l; let w = own.get(key); if (w === undefined) { own.set(key, (w = from.length)); from.push(v); lay.push(l); } idx[t + j] = w; } }
  const m = from.length, at = new Float32Array(m * 3), nn = new Float32Array(m * 3), cc = new Float32Array(m * 3), tx = new Float32Array(m * 3), tn = new Int16Array(m * 4), fx = new Float32Array(m * 3);
  for (let i = 0; i < m; i++) { const v = from[i]!; P.fromBufferAttribute(p, v); M.fromBufferAttribute(n, v); at.set([P.x, P.y, P.z], i * 3); nn.set([M.x, M.y, M.z], i * 3); cc.set([paints[v * 3]!, paints[v * 3 + 1]!, paints[v * 3 + 2]!], i * 3); tx.set([P.x * k, P.y * k, P.z * k], i * 3); tn.set([M.x * 127, M.y * 127, M.z * 127, lay[i]!], i * 4); if (o.glow) fx[i * 3] = o.glow(P, M, v); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(at, 3)); q.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); q.setAttribute('color', new THREE.BufferAttribute(cc, 3)); q.setAttribute('aTex', new THREE.BufferAttribute(tx, 3)); q.setAttribute('aTexN', new THREE.BufferAttribute(tn, 4)); q.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); q.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(m * 4), 4)); q.setIndex(new THREE.BufferAttribute(idx, 1)); q.computeBoundingSphere();
  const mesh = new THREE.Mesh(q, (skinned ??= createWorldMaterial({ key: 'concept-skin', fogBase: 0.15 }))); mesh.castShadow = o.shadow !== false; mesh.receiveShadow = true; return mesh;
}
/** How much of the sky a place on a solid sees, 0..1: hollows, the inner corners of ledges and what lies under a roof are darker. */
export function open(m: Mass, p: THREE.Vector3, n: THREE.Vector3, far = 10): number { let s = 0; for (const [k, w] of [[0.22, 0.4], [0.55, 0.35], [1, 0.25]] as const) { const d = far * k, v = -m.at(p.x + n.x * d, p.y + n.y * d + d * 0.25, p.z + n.z * d); s += w * Math.min(1, Math.max(0, v / d)); } return Math.min(1, 0.25 + s); }

export interface Earth { grass: string; grass2: string; dry: string; rock: string; rock2: string; rock3: string; snow?: number; /** How flat it has to be for grass, 0..1. */ flat?: number; /** Above this no grass. */ bare?: number; moss?: string; /** What the walls are made of. */ wall?: Surface }
const cs = new Map<string, THREE.Color>(), C = (h: string): THREE.Color => { let c = cs.get(h); if (!c) cs.set(h, (c = new THREE.Color(h))); return c; };
const tmp = new THREE.Color(), WHITE = '#eef1f4';
/** Meadow where it is flat, rock in bands where it is steep, moss under the edges, snow up there. */
export function earth(m: Mass | null, e: Earth, o: { size?: number; bands?: number; far?: number; seed?: number; path?: (x: number, z: number, y: number) => number } = {}): Wear {
  const s = o.size ?? 1, seed = (o.seed ?? 0) * 13.7, b = o.bands ?? 14;
  return (p, n, out) => {
    const a = fbm(p.x / (38 * s) + seed, p.y / (38 * s), p.z / (38 * s), 3), f = soft(p.x / (7 * s), p.y / (7 * s) + seed, p.z / (7 * s)), sky = m ? open(m, p, n, o.far ?? 10 * s) : 1, flat = e.flat ?? 0.72, up = n.y + 0.10 * f + 0.10 * a;
    if (e.snow !== undefined && p.y > e.snow + 26 * a * s && up > 0.42) { out.copy(C(WHITE)).multiplyScalar(0.72 + 0.28 * sky); return 'snow'; }
    if (up > flat && p.y < (e.bare ?? 1e9) + 20 * a) {
      out.copy(C(e.grass)).lerp(C(e.grass2), smooth(-0.3, 0.35, a)).lerp(C(e.dry), 0.75 * smooth(0.18, 0.55, f * 0.6 + a)); out.multiplyScalar((0.55 + 0.45 * sky) * (1 + 0.08 * f));
      const w = o.path ? o.path(p.x, p.z, p.y) : 0; if (w > 0.02) { out.lerp(tmp.copy(C('#a08560')).multiplyScalar(0.9 + 0.12 * f), smooth(0.1, 0.6, w + 0.2 * f)); if (w > 0.5) return 'earth'; }
      return 'turf';
    }
    // Rock lies in beds, and what runs down over it leaves its dark streaks.
    const bed = soft(p.x / (90 * s) + seed, p.y / b + 0.6 * soft(p.x / (60 * s), 3, p.z / (60 * s)), p.z / (90 * s)), wet = soft(p.x / (5 * s) + seed, p.y / (60 * s), p.z / (5 * s));
    out.copy(C(e.rock)).lerp(C(e.rock2), smooth(-0.35, 0.35, bed)).lerp(C(e.rock3), 0.7 * smooth(0.1, 0.6, a + 0.4 * f)).multiplyScalar((0.34 + 0.66 * sky) * (1 - 0.22 * smooth(0.15, 0.6, wet)) * (1 + 0.10 * f) * (1 - 0.22 * smooth(-0.1, -0.8, n.y)));
    if (e.moss) out.lerp(tmp.copy(C(e.moss)).multiplyScalar(0.5 + 0.5 * sky), 0.8 * smooth(0.12, 0.42, up * 0.6 + a * 0.7 + 0.25 * f - 0.05));
    return n.y > 0.42 ? 'stone' : e.wall ?? 'stone';
  };
}
/** No ground where there is water: there the sky and all that stands is seen once more. */
export function bottomless(m: THREE.Mesh, under = -0.5): THREE.Mesh { const g = m.geometry, p = g.getAttribute('position'), I = g.index!, keep: number[] = []; for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (Math.max(p.getY(a), p.getY(b), p.getY(c)) > under) keep.push(a, b, c); } g.setIndex(keep); return m; }
