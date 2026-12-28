import * as THREE from 'three';
import type { DungeonDef, DungeonGround, PropDef } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { propGeometry } from '../kit/prop.ts';
import { loosened } from '../../materials/geo/loose.ts';
import type { LightAt } from './light.ts';
import { QuickBatch } from '../quickBatch.ts';
import { thingMaterial } from './material.ts';
import type { Piece, Where } from './pieces/common.ts';
import { PIECES } from './pieces/index.ts';
import { roofOver, type Roof } from './roofs.ts';
import { styleOf } from './styles.ts';

/**
 * Furniture: one draw call for the whole dungeon. Big things and lamps are painted with the light of the
 * very place they stand in, small ones get one shade each and share their shape.
 */
interface Item { id: number; x: number; z: number; hide: number; room: string; near: boolean; shown: boolean; /** Hangs on a wall and looks that way: from behind the wall one does not see it. */ wall: { nx: number; nz: number } | null }
const ON_WALLS: ReadonlySet<string> = new Set(['window', 'rose_window', 'torch', 'lamp', 'niche', 'banner', 'net', 'sign', 'ivy', 'hearth', 'bookcase', 'bone_wall', 'stall', 'statue']);
export interface Things { readonly mesh: THREE.BatchedMesh; /** Show what is near and in one of these rooms. */ refresh(x: number, z: number, rooms: ReadonlySet<string>): void; /** Where the camera is. */ eye(at: THREE.Vector3): void; dispose(): void }

const FAR = 85, up = new THREE.Vector3(0, 1, 0);
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Color(), L = new Float32Array(3);

/** What a piece is told about its place. */
export function placeOf(def: DungeonDef, g: DungeonGround, roofs: readonly Roof[], q: PropDef): { where: Where; y: number; room: string } {
  // On a tier of its own its place is still the true one (docs/dungeon-ground.md).
  const tier = q.tier ? g.tiers.find((t) => t.id === q.tier) : undefined, floor = tier ? tier.height(q.x, q.z) : g.height(q.x, q.z), roof = roofOver(roofs, q.x, q.z), room = (tier ? tier.at(q.x, q.z)?.room : g.roomAt(q.x, q.z))?.id ?? roof?.room.id ?? def.rooms[0]!.id, s = q.s ?? 1;
  const top = roof ? (roof.kind === 'gable' || roof.kind === 'flat' ? roof.room.top - 0.3 : roof.spring) : 6;
  return { where: { style: styleOf(def.rooms.find((r) => r.id === room)!.style), tall: Math.round(((top - floor) / s) * 10) / 10, s }, y: floor + (q.lift ?? 0), room };
}

/** Light on every corner of a shape that stands somewhere. Flames keep their own. */
export function paintLight(geo: THREE.BufferGeometry, at: LightAt, m: THREE.Matrix4, room: string): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(geo.attributes)) if (name !== 'color') out.setAttribute(name, a as THREE.BufferAttribute);
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), col = geo.getAttribute('color'), fx = geo.getAttribute('aFx'), n = pos.count, c = new Float32Array(n * 3), rot = Q.setFromRotationMatrix(m);
  for (let i = 0; i < n; i++) {
    if (fx.getX(i) >= 0.3) { c[i * 3] = col.getX(i); c[i * 3 + 1] = col.getY(i); c[i * 3 + 2] = col.getZ(i); continue; }
    P.fromBufferAttribute(pos, i).applyMatrix4(m); N.fromBufferAttribute(nor, i).applyQuaternion(rot);
    at(P.x, P.y, P.z, N.x, N.y, N.z, room, L);
    c[i * 3] = col.getX(i) * L[0]!; c[i * 3 + 1] = col.getY(i) * L[1]!; c[i * 3 + 2] = col.getZ(i) * L[2]!;
  }
  out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  out.setIndex(geo.index);
  out.boundingSphere = geo.boundingSphere;
  return out;
}

/** Is there rock behind it? */
const againstWall = (g: DungeonGround, q: PropDef): boolean => { const yaw = q.yaw ?? 0; return !g.inside(q.x - Math.sin(yaw) * 1.1, q.z - Math.cos(yaw) * 1.1); };
const WAYS = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const;

export function* thingSteps(def: DungeonDef, g: DungeonGround, roofs: readonly Roof[], at: LightAt): Steps<Things> {
  const shapes = new Map<string, THREE.BufferGeometry>(), list: { q: PropDef; piece: Piece; geo: THREE.BufferGeometry; /** Its plain dress. */ far: THREE.BufferGeometry | null; key: string; m: THREE.Matrix4; room: string; h: number }[] = [];
  let verts = 0, index = 0;
  for (const [i, q] of def.props.entries()) {
    const piece = PIECES[q.kind];
    if (!piece) continue;
    const { where, y, room } = placeOf(def, g, roofs, q), v = (q.v ?? i) % (piece.variants ?? 1), key = `${q.kind}:${v}:${piece.bake ? where.tall : 0}:${def.rooms.find((r) => r.id === room)!.style}`;
    let geo = shapes.get(key);
    if (!geo) { geo = loosened(propGeometry(piece.build(v, where))); geo.computeBoundingSphere(); geo.computeBoundingBox(); shapes.set(key, geo); if (piece.plain) { const f = loosened(propGeometry(piece.plain(v, where))); f.computeBoundingSphere(); f.computeBoundingBox(); shapes.set(`${key}:plain`, f); } yield (i / def.props.length) * 0.5; }
    const far = shapes.get(`${key}:plain`) ?? null;
    const s = q.s ?? 1, m = new THREE.Matrix4().compose(P.set(q.x, y, q.z), Q.setFromAxisAngle(up, q.yaw ?? 0), S.set(s, s, s));
    if (piece.bake || !list.some((o) => o.key === key)) { verts += geo.getAttribute('position').count + (far?.getAttribute('position').count ?? 0); index += geo.index!.count + (far?.index!.count ?? 0); }
    list.push({ q, piece, geo, far, key, m, room, h: geo.boundingBox!.max.y * s });
  }
  const mesh = new QuickBatch(list.length, verts, index, thingMaterial()), items: Item[] = [], shared = new Map<string, number>();
  mesh.name = 'things'; mesh.receiveShadow = true;
  let work = 0;
  for (const [i, o] of list.entries()) {
    let gid: number, plain = -1;
    if (o.piece.bake) { gid = mesh.addGeometry(paintLight(o.geo, at, o.m, o.room)); if (o.far) plain = mesh.addGeometry(paintLight(o.far, at, o.m, o.room)); work += o.geo.getAttribute('position').count; } else {
      gid = shared.get(o.key) ?? mesh.addGeometry(o.geo); shared.set(o.key, gid); work += 60;
      if (o.far) { const k = `${o.key}:plain`; plain = shared.get(k) ?? mesh.addGeometry(o.far); shared.set(k, plain); }
    }
    const id = mesh.addInstance(gid);
    mesh.setMatrixAt(id, o.m);
    if (plain >= 0) mesh.setRange(id, gid, plain, o.piece.lod ?? 60, o.piece.hide ?? FAR);
    P.setFromMatrixPosition(o.m);
    if (o.piece.bake) C.setRGB(1, 1, 1); else {
      C.setRGB(0, 0, 0);
      for (const [nx, ny, nz] of WAYS) { at(P.x, P.y + Math.max(0.15, o.h * 0.5), P.z, nx, ny, nz, o.room, L); C.r += L[0]! / 5; C.g += L[1]! / 5; C.b += L[2]! / 5; }
      C.multiplyScalar(1.15);
    }
    mesh.setColorAt(id, C);
    items.push({ id, x: P.x, z: P.z, hide: o.piece.hide ?? FAR, room: o.room, near: true, shown: true, wall: ON_WALLS.has(o.q.kind) && againstWall(g, o.q) ? { nx: Math.sin(o.q.yaw ?? 0), nz: Math.cos(o.q.yaw ?? 0) } : null });
    if (work > 1500) { work = 0; yield 0.5 + (i / list.length) * 0.5; }
  }
  for (const geo of shapes.values()) geo.dispose();
  const eye = new THREE.Vector3();
  let hasEye = false;
  const look = (): void => { for (const it of items) if (it.wall) show(it, it.near && (!hasEye || (eye.x - it.x) * it.wall.nx + (eye.z - it.z) * it.wall.nz > -0.6)); };
  const show = (it: Item, on: boolean): void => { if (on !== it.shown) { it.shown = on; mesh.setVisibleAt(it.id, on); } };
  return {
    mesh,
    refresh(x, z, rooms) { for (const it of items) { it.near = rooms.has(it.room) && Math.hypot(it.x - x, it.z - z) < it.hide; show(it, it.near && it.shown); if (it.near && !it.wall) show(it, true); } look(); },
    eye(at) { eye.copy(at); hasEye = true; look(); },
    dispose() { mesh.dispose(); },
  };
}
