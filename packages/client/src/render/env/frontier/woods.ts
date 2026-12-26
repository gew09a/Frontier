import * as THREE from 'three';
import { AUTUMN, OAK, NEEDLES, SICKLY, distantPine, distantTree } from '../kit/trees.ts';
import { propGeometry } from '../kit/prop.ts';
import { loosened } from '../../materials/geo/loose.ts';

/**
 * Forests nobody will ever walk in. Every tree is one of a dozen little models of a few cards each,
 * copied into place as plain numbers: hundreds of them cost a few milliseconds and very little to draw.
 */
export type Distant = 'broad' | 'autumn' | 'sickly' | 'pine' | 'snag';
const LOOKS = 3;
const models = new Map<string, THREE.BufferGeometry>();
function model(kind: Distant, v: number): THREE.BufferGeometry {
  const key = `${kind}:${v}`;
  let g = models.get(key);
  if (!g) { g = loosened(propGeometry(kind === 'pine' ? distantPine(NEEDLES, 500 + v) : distantTree(kind === 'broad' ? OAK : kind === 'autumn' ? AUTUMN : SICKLY, 520 + v, kind === 'snag'))); models.set(key, g); }
  return g;
}

export interface Placed { kind: Distant; look: number; x: number; y: number; z: number; yaw: number; scale: number }

/** All of them in one geometry. */
export function forest(trees: readonly Placed[]): THREE.BufferGeometry {
  const parts = trees.map((t) => model(t.kind, t.look % LOOKS)), first = parts[0] ?? model('broad', 0), names = Object.keys(first.attributes);
  let verts = 0, tris = 0;
  for (const g of parts) { verts += g.getAttribute('position').count; tris += g.index!.count; }
  const out = new THREE.BufferGeometry(), index = new Uint32Array(tris);
  const into = names.map((n) => { const a = first.getAttribute(n) as THREE.BufferAttribute; return { n, size: a.itemSize, data: new Float32Array(verts * a.itemSize) }; });
  let v0 = 0, i0 = 0;
  trees.forEach((t, k) => {
    const g = parts[k]!, count = g.getAttribute('position').count, c = Math.cos(t.yaw), s = Math.sin(t.yaw);
    for (const { n, size, data } of into) {
      const src = g.getAttribute(n) as THREE.BufferAttribute, o = v0 * size;
      if (n !== 'position' && n !== 'normal') { data.set(src.array as Float32Array, o); continue; }
      const m = n === 'position' ? t.scale : 1, a = src.array;
      for (let i = 0; i < count * 3; i += 3) {
        const x = a[i]! * m, z = a[i + 2]! * m;
        data[o + i] = x * c + z * s; data[o + i + 1] = a[i + 1]! * m; data[o + i + 2] = z * c - x * s;
        if (n === 'position') { data[o + i]! += t.x; data[o + i + 1]! += t.y; data[o + i + 2]! += t.z; }
      }
    }
    const src = g.index!.array;
    for (let i = 0; i < src.length; i++) index[i0 + i] = src[i]! + v0;
    v0 += count; i0 += src.length;
  });
  for (const { n, size, data } of into) out.setAttribute(n, new THREE.BufferAttribute(data, size));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.computeBoundingSphere();
  return out;
}
