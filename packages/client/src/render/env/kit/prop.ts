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
  const mb = createMeshBuilder(false);
  for (const q of prop) mb.add(q.poly, q.paint);
  return mb.build(false);
}

/** The same in slices, for models needed mid-game: call until it returns the geometry. */
export function propGeometrySliced(prop: Prop, slice = 420): () => THREE.BufferGeometry | null {
  const mb = createMeshBuilder(false);
  let at = 0, tri = 0;
  return () => {
    for (let left = slice; left > 0; ) {
      const q = prop[at];
      if (!q) return mb.build(false);
      // Cut only between facets, or a facet would get two colours.
      // Cut only between shapes: half a barrel would not know how its other half is lit.
      const { f, g, h, k } = q.poly, total = f.length / 3;
      let end = Math.min(total, tri + left);
      if (end < total) { let most = -1; for (let i = tri * 3; i < end * 3; i++) if (f[i]! > most) most = f[i]!; while (end < total && Math.min(f[end * 3]!, f[end * 3 + 1]!, f[end * 3 + 2]!) <= most) { most = Math.max(most, f[end * 3]!, f[end * 3 + 1]!, f[end * 3 + 2]!); end++; } }
      mb.add(tri === 0 && end === total ? q.poly : { ...q.poly, f: f.slice(tri * 3, end * 3), g: g.slice(tri, end), h: h?.slice(tri, end), k: k?.slice(tri, end) }, q.paint);
      left -= end - tri;
      tri = end;
      if (tri >= total) { at++; tri = 0; }
    }
    return null;
  };
}
