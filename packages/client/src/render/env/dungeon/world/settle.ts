import * as THREE from 'three';
import { propGeometry } from '../../kit/prop.ts';
import type { LightAt } from '../light.ts';
import type { Piece, Where } from '../pieces/common.ts';
import { PIECES } from '../pieces/index.ts';
import { styleOf } from '../styles.ts';
import { pack, skinOf, type Grime, LOOSE } from './mason.ts';
import type { Shape3 } from './place.ts';

/** Furniture, lamps, great pieces: a model of its own, brought to its place, with the light of that place on it, ready for the batch of the stone. */
export interface Stand { kind: string; x: number; y: number; z: number; yaw?: number; s?: number; v?: number }
const N = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

export function settled(geo: THREE.BufferGeometry, m: THREE.Matrix4, light: LightAt, grime?: Grime): THREE.BufferGeometry {
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), col = geo.getAttribute('color'), fx0 = geo.getAttribute('aFx'), tex0 = geo.getAttribute('aTex'), texN0 = geo.getAttribute('aTexN'), edge0 = geo.getAttribute('aEdge'), n = pos.count;
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3), paint = new Uint8Array(n * 4), lit = new Uint8Array(n * 4), fx = new Float32Array(n * 3), tex = new Float32Array(n * 3), texN = new Int8Array(n * 4), edge = new Int16Array(n * 4), way = new THREE.Matrix3().getNormalMatrix(m), c = new Float32Array(4), l = new Float32Array(3), s = m.getMaxScaleOnAxis();
  for (let i = 0; i < n; i++) {
    P.fromBufferAttribute(pos, i).applyMatrix4(m); N.fromBufferAttribute(nor, i).applyMatrix3(way).normalize(); P.toArray(p, i * 3); N.toArray(q, i * 3);
    const glow = fx0.getX(i); c[0] = col.getX(i); c[1] = col.getY(i); c[2] = col.getZ(i); c[3] = 0;
    if (glow < 0.3) { grime?.(P.x, P.y, P.z, N.x, N.y, N.z, c); light(P.x, P.y, P.z, N.x, N.y, N.z, '', l); } else l[0] = l[1] = l[2] = 1;
    pack(paint, lit, i, c, l, LOOSE);
    fx[i * 3] = glow; fx[i * 3 + 1] = fx0.getY(i); fx[i * 3 + 2] = fx0.getZ(i);
    for (let k = 0; k < 3; k++) tex[i * 3 + k] = tex0.getComponent(i, k) * s;
    for (let k = 0; k < 4; k++) { texN[i * 4 + k] = texN0.getComponent(i, k); if (edge0) edge[i * 4 + k] = edge0.getComponent(i, k) * (k > 1 ? s : 1); }
  }
  return skinOf(p, q, paint, lit, fx, texN, edge, geo.index!.array, tex);
}
const shapes = new Map<string, THREE.BufferGeometry>();
/** One of the pieces in `pieces/`, where it stands; with its plain dress, if it has one. */
export function dressedUp(q: Stand, light: LightAt, style = 'church', tall = 6): Shape3 {
  const p = PIECES[q.kind]!, geo = stood(q, light, style, tall); return { name: `piece ${q.kind}`, geo, ...(p.plain ? { plain: stood(q, light, style, tall, true), lod: p.lod ?? 60 } : {}), ...(p.hide ? { hide: p.hide } : {}) };
}
export function stood(q: Stand, light: LightAt, style = 'church', tall = 6, plain = false): THREE.BufferGeometry {
  const piece: Piece | undefined = PIECES[q.kind]; if (!piece) throw new Error(`there is no piece called ${q.kind}`);
  const s = q.s ?? 1, v = (q.v ?? 0) % (piece.variants ?? 1), where: Where = { style: styleOf(style), tall, s }, key = `${q.kind}:${v}:${style}:${tall}:${plain}`;
  let g = shapes.get(key); if (!g) shapes.set(key, (g = propGeometry((plain && piece.plain ? piece.plain : piece.build)(v, where))));
  return settled(g, new THREE.Matrix4().compose(new THREE.Vector3(q.x, q.y, q.z), new THREE.Quaternion().setFromAxisAngle(up, q.yaw ?? 0), new THREE.Vector3(s, s, s)), light);
}
/** Nobody asks for them again once a place stands. */
export function forgetShapes(): void { for (const g of shapes.values()) g.dispose(); shapes.clear(); }
