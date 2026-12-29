import * as THREE from 'three';

/**
 * The same body with far fewer triangles, for whoever is so far off that a finger is no pixel. Points that lie in one small cell and hang on the
 * same bone become one, and whatever has no surface left goes. Colours, folds and bones are those of the body, so the pose, the paint and the
 * outline are the same; what is lost is smaller than the cell.
 */
type Plan = { index: THREE.BufferAttribute; from: Int32Array; pos: Float32Array; /** Which old point went into which new one; -1: into none. */ into: Int32Array };
/** Of these a new point has the mean of all that went into it, of everything else what the first of them has. */
const MEAN: ReadonlySet<string> = new Set(['normal', 'aSmooth', 'color']);
/** By body and cell. One body in many colours has its points in common, and so what becomes of them. */
const made = new WeakMap<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>(), plans = new WeakMap<THREE.BufferAttribute, Map<number, Plan>>();
const within = <K extends object, V>(m: WeakMap<K, Map<number, V>>, k: K, cell: number, make: () => V): V => { let own = m.get(k); if (!own) m.set(k, (own = new Map())); let v = own.get(cell); if (!v) own.set(cell, (v = make())); return v; };

export function thinned(geo: THREE.BufferGeometry, cellM: number): THREE.BufferGeometry {
  return within(made, geo, cellM, () => cut(geo, within(plans, geo.getAttribute('position') as THREE.BufferAttribute, cellM, () => lay(geo, cellM))));
}
function cut(geo: THREE.BufferGeometry, plan: Plan): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(), n = plan.from.length;
  for (const name in geo.attributes) {
    const a = geo.attributes[name] as THREE.BufferAttribute, size = a.itemSize;
    if (name === 'position') { out.setAttribute(name, new THREE.BufferAttribute(plan.pos, 3)); continue; }
    const to = new (a.array.constructor as new (n: number) => Float32Array)(n * size);
    if (MEAN.has(name)) {
      const many = new Float32Array(n);
      for (let i = 0; i < plan.into.length; i++) { const o = plan.into[i]!; if (o < 0) continue; many[o]!++; for (let k = 0; k < size; k++) to[o * size + k]! += a.array[i * size + k]!; }
      for (let i = 0; i < n; i++) { let by = many[i]!; if (name !== 'color') by = Math.hypot(to[i * size]!, to[i * size + 1]!, to[i * size + 2]!) || 1; for (let k = 0; k < size; k++) to[i * size + k]! /= by; }
    } else for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) to[i * size + k] = a.array[plan.from[i]! * size + k]!;
    out.setAttribute(name, new THREE.BufferAttribute(to, size, a.normalized));
  }
  out.setIndex(plan.index); out.boundingSphere = geo.boundingSphere;
  return out;
}

function lay(geo: THREE.BufferGeometry, cell: number): Plan {
  const p = geo.getAttribute('position').array, n = geo.getAttribute('normal').array, c = geo.getAttribute('color').array, fx = geo.getAttribute('aFx'), bone = geo.getAttribute('skinIndex').array, idx = geo.index!.array, verts = p.length / 3;
  // Where: cell and bone. Two of a kind are one place, and that lies in the middle of all that fell into it.
  // Keys are numbers made of small whole ones, side by side: this is done while somebody plays.
  const places = new Map<number, number>(), placeOf = new Int32Array(verts), sum: number[] = [];
  for (let i = 0; i < verts; i++) {
    const key = ((((Math.round(p[i * 3]! / cell) + 2048) * 4096 + Math.round(p[i * 3 + 1]! / cell) + 2048) * 4096) + Math.round(p[i * 3 + 2]! / cell) + 2048) * 256 + bone[i * 4]!;
    let k = places.get(key); if (k === undefined) { places.set(key, (k = places.size)); sum.push(0, 0, 0, 0); }
    placeOf[i] = k; sum[k * 4]! += p[i * 3]!; sum[k * 4 + 1]! += p[i * 3 + 1]!; sum[k * 4 + 2]! += p[i * 3 + 2]!; sum[k * 4 + 3]!++;
  }
  // What: the same place looks different from its sides, and where two paints meet.
  const corners = new Map<number, number>(), from: number[] = [], pos: number[] = [], seen = new Set<number>(), many = places.size, tris: number[] = [], into = new Int32Array(verts).fill(-1);
  const corner = (i: number): number => {
    const way = (Math.round(n[i * 3]! * 1.5) + 2) * 25 + (Math.round(n[i * 3 + 1]! * 1.5) + 2) * 5 + Math.round(n[i * 3 + 2]! * 1.5) + 2, hue = (Math.min(15, Math.round(c[i * 3]! * 12)) * 16 + Math.min(15, Math.round(c[i * 3 + 1]! * 12))) * 16 + Math.min(15, Math.round(c[i * 3 + 2]! * 12));
    const key = ((placeOf[i]! * 125 + way) * 4096 + hue) * 2 + (fx.getX(i) >= 0.3 ? 1 : 0);
    let k = corners.get(key);
    if (k === undefined) { corners.set(key, (k = from.length)); from.push(i); const s = placeOf[i]! * 4; pos.push(sum[s]! / sum[s + 3]!, sum[s + 1]! / sum[s + 3]!, sum[s + 2]! / sum[s + 3]!); }
    return (into[i] = k);
  };
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t]!, b = idx[t + 1]!, d = idx[t + 2]!, pa = placeOf[a]!, pb = placeOf[b]!, pd = placeOf[d]!;
    if (pa === pb || pb === pd || pa === pd) continue;
    // Once from each side is enough.
    const least = Math.min(pa, pb, pd), key = pa === least ? (pa * many + pb) * many + pd : pb === least ? (pb * many + pd) * many + pa : (pd * many + pa) * many + pb;
    if (seen.has(key)) continue; seen.add(key);
    tris.push(corner(a), corner(b), corner(d));
  }
  return { index: from.length > 65_535 ? new THREE.Uint32BufferAttribute(tris, 1) : new THREE.Uint16BufferAttribute(tris, 1), from: Int32Array.from(from), pos: Float32Array.from(pos), into };
}
