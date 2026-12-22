import * as THREE from 'three';
import type { RiverLine } from '@frontier/shared';
import { createWaterMaterial } from './water.ts';

/**
 * Rivers as one sees them from a few hundred metres on: a ribbon along the line the land gives, drawn
 * by the same shader as the water up close. The chunks out there leave a trench for it (build.ts).
 */
/** Vertices across, as shares of the half width, and how deep it is there as a share of the middle. */
const ACROSS = [-1.06, -0.55, 0, 0.55, 1.06] as const;
/** A piece of river that is culled as one, metres. */
const PIECE = 900;

export interface Rivers { readonly object: THREE.Group; dispose(): void }

export function createRivers(lines: readonly RiverLine[]): Rivers {
  const object = new THREE.Group(), mat = createWaterMaterial(true), geos: THREE.BufferGeometry[] = [], n = ACROSS.length;
  object.name = 'rivers';
  for (const r of lines) for (let from = 0; from + 1 < r.points.length;) {
    let to = from + 1, len = 0;
    while (to < r.points.length - 1 && len < PIECE) { len += Math.hypot(r.points[to]!.x - r.points[to - 1]!.x, r.points[to]!.z - r.points[to - 1]!.z); to++; }
    const rows = to - from + 1, pos = new Float32Array(rows * n * 3), level = new Float32Array(rows * n * 2), height = new Float32Array(rows * n * 2), flow = new Int8Array(rows * n * 4), idx: number[] = [], box = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < rows; i++) {
      const p = r.points[from + i]!, a = r.points[Math.max(0, from + i - 1)]!, b = r.points[Math.min(r.points.length - 1, from + i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
      const fall = Math.max(0, (a.level - b.level) / l), speed = r.kind === 'lava' ? 0.35 : 0.5 + 4.5 * Math.sqrt(Math.min(0.6, fall)), deep = 0.4 + Math.min(3.6, 0.13 * p.half), white = Math.min(1, Math.max(0, (fall - 0.05) / 0.25));
      ACROSS.forEach((k, q) => {
        const o = i * n + q, x = p.x - dz * k * p.half, z = p.z + dx * k * p.half;
        // y is the size of a square for the shader's morph: next to nothing, so it always takes the second of each pair.
        pos.set([x, 0.01, z], o * 3); level[o * 2] = level[o * 2 + 1] = p.level; height[o * 2] = height[o * 2 + 1] = p.level - deep * Math.max(0.04, 1 - k * k);
        flow.set([(dx * speed * 127) / 8, (dz * speed * 127) / 8, r.kind === 'lava' ? 80 : 40, 1 + white * 126], o * 4);
        box.expandByPoint(v.set(x, p.level, z));
        if (i > 0 && q > 0) idx.push(o - n - 1, o - 1, o, o - n - 1, o, o - n);
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aLevel', new THREE.BufferAttribute(level, 2)); g.setAttribute('aH', new THREE.BufferAttribute(height, 2)); g.setAttribute('aFlow', new THREE.BufferAttribute(flow, 4));
    g.setIndex(idx); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    geos.push(g);
    const m = new THREE.Mesh(g, mat);
    m.name = 'water'; m.renderOrder = -1; m.matrixAutoUpdate = false; object.add(m);
    from = to;
  }
  return { object, dispose() { object.removeFromParent(); for (const g of geos) g.dispose(); mat.dispose(); } };
}
