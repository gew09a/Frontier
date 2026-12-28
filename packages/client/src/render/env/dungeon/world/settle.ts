import * as THREE from 'three';
import { finish, type Steps } from '../../../../steps.ts';
import { joiner, KIT_LAYER } from '../../../materials/kitPage.ts';
import type { LightAt } from '../light.ts';
import { shapeOf, type Piece, type Where } from '../pieces/common.ts';
import { PIECES } from '../pieces/index.ts';
import { styleOf } from '../styles.ts';
import { surfaceId } from '../../../materials/surfaces.ts';
import { CRAG, hasCrag } from './crag.ts';
import { mix, step, swells } from './dice.ts';
import { linear } from './paint.ts';
import { pack, skinOf, type Grime, LOOSE } from './mason.ts';
import type { Shape3 } from './place.ts';

/** Furniture, lamps, great pieces: a model of its own, brought to its place, with the light of that place on it, ready for the batch of the stone. */
export interface Stand { kind: string; x: number; y: number; z: number; yaw?: number; s?: number; v?: number }
const N = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

/** How light the page of the carved parts is, about: paint on them is what makes their page into the wanted colour, and is no colour itself. */
export const MEAN = 0.2;
/** Paint travels in bytes and ends at one. What a pale stone needs beyond that goes to its light, which ends at four. */
export function evened(c: Float32Array, l: Float32Array): void { const k = Math.max(c[0]!, c[1]!, c[2]!); if (k > 1) { for (let i = 0; i < 3; i++) { c[i]! /= k; l[i]! *= k; } } }
/** What has more corners than this does not ask for light at each of them. */
const LATTICE_FROM = 1500, STEP = 1.3;
/**
 * Light round a thing of many small parts, asked only every so many metres and from six sides: a carved house has thirty thousand corners, and light runs evenly
 * over most of them. What lies between is mixed. A node inside a wall knows nothing; it is pushed out by asking a hand's breadth along each side.
 */
function lattice(geo: THREE.BufferGeometry, m: THREE.Matrix4, light: LightAt): LightAt {
  if (!geo.boundingBox) geo.computeBoundingBox(); const b = geo.boundingBox!.clone().applyMatrix4(m), size = b.getSize(new THREE.Vector3()), n = [size.x, size.y, size.z].map((s) => Math.max(1, Math.min(48, Math.ceil(s / STEP)))) as [number, number, number], k = [n[0] / (size.x || 1), n[1] / (size.y || 1), n[2] / (size.z || 1)] as const;
  const X = n[0] + 1, Y = n[1] + 1, at = new Float32Array(X * Y * (n[2] + 1) * 18).fill(-1), l = new Float32Array(3), WAY = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
  const node = (i: number, j: number, q: number, w: number): number => { const e = ((q * Y + j) * X + i) * 18 + w * 3; if (at[e]! < 0) { const d = WAY[w]!; light(b.min.x + i / k[0] + d[0] * 0.12, b.min.y + j / k[1] + d[1] * 0.12, b.min.z + q / k[2] + d[2] * 0.12, d[0], d[1], d[2], '', l); at[e] = l[0]!; at[e + 1] = l[1]!; at[e + 2] = l[2]!; } return e; };
  return (x, y, z, nx, ny, nz, _room, out) => {
    const u = Math.max(0, Math.min(n[0] - 1e-4, (x - b.min.x) * k[0])), v = Math.max(0, Math.min(n[1] - 1e-4, (y - b.min.y) * k[1])), w = Math.max(0, Math.min(n[2] - 1e-4, (z - b.min.z) * k[2])), i = Math.floor(u), j = Math.floor(v), q = Math.floor(w), a = u - i, c = v - j, d = w - q; out[0] = out[1] = out[2] = 0;
    for (const [s, way] of [[nx * nx, nx > 0 ? 0 : 1], [ny * ny, ny > 0 ? 2 : 3], [nz * nz, nz > 0 ? 4 : 5]] as const) { if (s < 0.004) continue; for (let e = 0; e < 8; e++) { const t = (e & 1 ? a : 1 - a) * (e & 2 ? c : 1 - c) * (e & 4 ? d : 1 - d) * s; if (t < 1e-4) continue; const g = node(i + (e & 1), j + ((e >> 1) & 1), q + (e >> 2), way); out[0]! += at[g]! * t; out[1]! += at[g + 1]! * t; out[2]! += at[g + 2]! * t; } }
  };
}
export interface Settling { grime?: Grime; /** What it is to the shader (mason.ts): a thing that stands free, if nothing is said. */ flag?: number; /** Light in the thickness of a wall says nothing: ask at every corner. */ exact?: boolean }
export const settled = (geo: THREE.BufferGeometry, m: THREE.Matrix4, light: LightAt, o: Settling = {}): THREE.BufferGeometry => finish(settling(geo, m, light, o));
/** The same in slices. */
export function* settling(geo: THREE.BufferGeometry, m: THREE.Matrix4, light: LightAt, { grime, flag = LOOSE, exact = false }: Settling = {}): Steps<THREE.BufferGeometry> {
  if (!exact && joiner.piece && geo.getAttribute('position').count > LATTICE_FROM) light = lattice(geo, m, light);
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), col = geo.getAttribute('color'), fx0 = geo.getAttribute('aFx'), tex0 = geo.getAttribute('aTex'), texN0 = geo.getAttribute('aTexN'), edge0 = geo.getAttribute('aEdge'), n = pos.count;
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3), paint = new Uint8Array(n * 4), lit = new Uint8Array(n * 4), fx = new Float32Array(n * 3), tex = new Float32Array(n * 3), texN = new Int8Array(n * 4), edge = new Int16Array(n * 4), way = new THREE.Matrix3().getNormalMatrix(m), c = new Float32Array(4), l = new Float32Array(3), s = m.getMaxScaleOnAxis();
  // Living rock wears the pictures of the rock (crag.ts), whoever stands it there.
  const rock = hasCrag() ? surfaceId('redrock') : -1, mud = surfaceId('mud');
  for (let i = 0; i < n; i++) {
    if (i % 900 === 899) yield i / n;
    P.fromBufferAttribute(pos, i).applyMatrix4(m); N.fromBufferAttribute(nor, i).applyMatrix3(way).normalize(); P.toArray(p, i * 3); N.toArray(q, i * 3);
    const own0 = texN0.getComponent(i, 3), glow = fx0.getX(i); c[0] = col.getX(i); c[1] = col.getY(i); c[2] = col.getZ(i); c[3] = 0;
    if (glow < 0.3) {
      const kit = own0 === KIT_LAYER, k = kit ? MEAN : 1; if (grime) { c[0]! *= k; c[1]! *= k; c[2]! *= k; grime(P.x, P.y, P.z, N.x, N.y, N.z, c); c[0]! /= k; c[1]! /= k; c[2]! /= k; }
      light(P.x, P.y, P.z, N.x, N.y, N.z, '', l); if (kit) evened(c, l);
    } else { const k = own0 === KIT_LAYER ? Math.max(1, c[0]!, c[1]!, c[2]!) : 1; for (let q = 0; q < 3; q++) c[q]! /= k; l[0] = l[1] = l[2] = 1; }
    const grown = rock > 0 && own0 === rock, hewn = rock > 0 && own0 === mud; pack(paint, lit, i, c, l, grown ? CRAG : flag);
    fx[i * 3] = glow; fx[i * 3 + 1] = fx0.getY(i); fx[i * 3 + 2] = fx0.getZ(i);
    for (let k = 0; k < 3; k++) tex[i * 3 + k] = tex0.getComponent(i, k) * s;
    for (let k = 0; k < 4; k++) { texN[i * 4 + k] = grown && k === 3 ? 0 : (grown || hewn) && k < 3 ? Math.round(q[i * 3 + k]! * 127) : texN0.getComponent(i, k); if (edge0) edge[i * 4 + k] = edge0.getComponent(i, k) * (k > 1 ? s : 1); }
  }
  return skinOf(p, q, paint, lit, fx, texN, edge, geo.index!.array, tex);
}
const placed = (q: Stand): THREE.Matrix4 => { const s = q.s ?? 1; return new THREE.Matrix4().compose(new THREE.Vector3(q.x, q.y, q.z), new THREE.Quaternion().setFromAxisAngle(up, q.yaw ?? 0), new THREE.Vector3(s, s, s)); };
/** Dark and green as far up as the river stood, and dark runs under everything that sheds water. */
function tideOf(q: Stand): Grime | undefined {
  const cut = PIECES[q.kind]?.cut, high = joiner.piece && cut ? cut.tide : undefined; if (!high) return undefined; const mud = linear('#252b22'), slime = linear('#3f4a2c'), seed = Math.round(q.x * 3 + q.z * 7);
  return (x, y, z, nx, ny, nz, c) => {
    const up = (y - q.y) / (high * (0.65 + 0.7 * swells(x / 2.6, 0.5, z / 2.6, seed))), t = step(1.1, 0.15, up), run = step(0.56, 0.82, swells((Math.abs(nx) > Math.abs(nz) ? z : x) / 0.7, y / 9, 3, seed + 4)) * (1 - Math.abs(ny)), g = 0.5 * step(0.45, 0.75, swells(x / 1.6, y / 1.6, z / 1.6, seed + 2)) + (ny > 0.35 ? 0.35 : 0);
    for (let i = 0; i < 3; i++) { c[i] = c[i]! * (1 - 0.34 * run); c[i] = mix(c[i]!, mix(mud[i]!, slime[i]!, g), 0.66 * t); if (ny > 0.35) c[i] = mix(c[i]!, slime[i]!, 0.34 * step(0.42, 0.7, swells(x / 1.9, y / 3, z / 1.9, seed + 6))); } c[3] = Math.max(0.6 * t, 0.5 * run);
  };
}
const shapes = new Map<string, THREE.BufferGeometry>();
/** One of the pieces in `pieces/`, where it stands; with its plain dress, if it has one. */
export function dressedUp(q: Stand, light: LightAt, style = 'church', tall = 6): Shape3 {
  const p = PIECES[q.kind]!; if (joiner.piece && p.cut && p.cut.heavy && p.plain) { const s = q.s ?? 1, v = (q.v ?? 0) % (p.variants ?? 1), m = placed(q); return { name: `piece ${q.kind}`, geo: stood(q, light, style, tall, true), lod: p.cut.lod ?? p.lod ?? 60, ...(p.hide ? { hide: p.hide } : {}), near: { order: { kind: q.kind, v, style, tall, s }, settle: (g) => settling(g, m, light, { grime: tideOf(q), exact: p.cut !== false && p.cut!.reach !== undefined }) } }; }
  const geo = stood(q, light, style, tall); return { name: `piece ${q.kind}`, geo, ...(p.plain ? { plain: stood(q, light, style, tall, true), lod: p.lod ?? 60 } : {}), ...(p.hide ? { hide: p.hide } : {}) };
}
export function stood(q: Stand, light: LightAt, style = 'church', tall = 6, plain = false): THREE.BufferGeometry {
  const piece: Piece | undefined = PIECES[q.kind]; if (!piece) throw new Error(`there is no piece called ${q.kind}`);
  const s = q.s ?? 1, v = (q.v ?? 0) % (piece.variants ?? 1), where: Where = { style: styleOf(style), tall, s }, key = `${q.kind}:${v}:${style}:${tall}:${plain}`;
  let g = shapes.get(key); if (!g) shapes.set(key, (g = shapeOf(piece, v, where, plain)));
  return settled(g, placed(q), light, { grime: tideOf(q) });
}
/** Nobody asks for them again once a place stands. */
export function forgetShapes(): void { for (const g of shapes.values()) g.dispose(); shapes.clear(); }
