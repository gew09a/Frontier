import type * as THREE from 'three';
import { createMeshBuilder, type MeshBuilder, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';

/**
 * The prop kit. Every kit function returns a Prop: painted parts around its own origin, base at
 * y=0, front facing +z. Scatter many into one draw call with `stamp`, or bake one with
 * `propGeometry` for an InstancedMesh. All of it renders with toonWorldMaterial().
 */
export type Prop = { poly: Poly; paint: Paint }[];
export interface Placement { p: V3; yaw?: number; scale?: number; /** Lean, radians. */ tilt?: readonly [number, number] }

export const part = (poly: Poly, paint: Paint): Prop[number] => ({ poly, paint });

export function stamp(mb: MeshBuilder, prop: Prop, at: Placement): void {
  const r: V3 = [at.tilt?.[0] ?? 0, at.yaw ?? 0, at.tilt?.[1] ?? 0];
  for (const q of prop) mb.place(q.poly, q.paint, { p: at.p, r, s: at.scale ?? 1 });
}

export function propGeometry(prop: Prop): THREE.BufferGeometry {
  const mb = createMeshBuilder();
  for (const q of prop) mb.add(q.poly, q.paint);
  return mb.build(false);
}
