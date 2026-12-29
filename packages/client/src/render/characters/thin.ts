import * as THREE from 'three';

/**
 * The same body with far fewer triangles, for whoever is so far off that a finger is no pixel. Points that lie in one small cell and hang on the
 * same bone become one, and whatever has no surface left goes. Colours, folds and bones are those of the body, so the pose, the paint and the
 * outline are the same; what is lost is smaller than the cell.
 */
const made = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const byBody = new WeakMap<THREE.BufferAttribute, { index: THREE.BufferAttribute; from: Int32Array; pos: Float32Array }>();

export function thinned(geo: THREE.BufferGeometry, cellM: number): THREE.BufferGeometry {
  const old = made.get(geo); if (old) return old;
  const at = geo.getAttribute('position') as THREE.BufferAttribute;
  let plan = byBody.get(at); if (!plan) byBody.set(at, (plan = lay(geo, cellM)));
  const out = new THREE.BufferGeometry(), n = plan.from.length;
  // Each new point has the numbers of one of the old ones: the first that fell to it.
  for (const name in geo.attributes) {
    const a = geo.attributes[name] as THREE.BufferAttribute, size = a.itemSize;
    if (name === 'position') { out.setAttribute(name, new THREE.BufferAttribute(plan.pos, 3)); continue; }
    const to = new (a.array.constructor as new (n: number) => Float32Array)(n * size);
    for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) to[i * size + k] = a.array[plan.from[i]! * size + k]!;
    out.setAttribute(name, new THREE.BufferAttribute(to, size, a.normalized));
  }
  out.setIndex(plan.index); out.boundingSphere = geo.boundingSphere;
  made.set(geo, out);
  return out;
}

function lay(geo: THREE.BufferGeometry, cell: number): { index: THREE.BufferAttribute; from: Int32Array; pos: Float32Array } {
  const p = geo.getAttribute('position').array, n = geo.getAttribute('normal').array, c = geo.getAttribute('color').array, fx = geo.getAttribute('aFx'), bone = geo.getAttribute('skinIndex').array, idx = geo.index!.array, verts = p.length / 3;
  // Where: cell and bone. Two of a kind are one place, and that lies in the middle of all that fell into it.
  const places = new Map<string, number>(), placeOf = new Int32Array(verts), sum: number[] = [];
  for (let i = 0; i < verts; i++) {
    const key = `${Math.round(p[i * 3]! / cell)},${Math.round(p[i * 3 + 1]! / cell)},${Math.round(p[i * 3 + 2]! / cell)},${bone[i * 4]}`;
    let k = places.get(key); if (k === undefined) { places.set(key, (k = places.size)); sum.push(0, 0, 0, 0); }
    placeOf[i] = k; sum[k * 4]! += p[i * 3]!; sum[k * 4 + 1]! += p[i * 3 + 1]!; sum[k * 4 + 2]! += p[i * 3 + 2]!; sum[k * 4 + 3]!++;
  }
  // What: the same place looks different from its sides, and where two paints meet.
  const corners = new Map<string, number>(), from: number[] = [], pos: number[] = [], seen = new Set<string>(), tris: number[] = [];
  const corner = (i: number): number => {
    const key = `${placeOf[i]},${Math.round(n[i * 3]! * 1.5)},${Math.round(n[i * 3 + 1]! * 1.5)},${Math.round(n[i * 3 + 2]! * 1.5)},${Math.round(c[i * 3]! * 12)},${Math.round(c[i * 3 + 1]! * 12)},${Math.round(c[i * 3 + 2]! * 12)},${fx.getX(i) >= 0.3 ? 1 : 0}`;
    let k = corners.get(key);
    if (k === undefined) { corners.set(key, (k = from.length)); from.push(i); const s = placeOf[i]! * 4; pos.push(sum[s]! / sum[s + 3]!, sum[s + 1]! / sum[s + 3]!, sum[s + 2]! / sum[s + 3]!); }
    return k;
  };
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t]!, b = idx[t + 1]!, d = idx[t + 2]!, pa = placeOf[a]!, pb = placeOf[b]!, pd = placeOf[d]!;
    if (pa === pb || pb === pd || pa === pd) continue;
    // Once from each side is enough.
    const least = Math.min(pa, pb, pd), key = pa === least ? `${pa},${pb},${pd}` : pb === least ? `${pb},${pd},${pa}` : `${pd},${pa},${pb}`;
    if (seen.has(key)) continue; seen.add(key);
    tris.push(corner(a), corner(b), corner(d));
  }
  return { index: from.length > 65_535 ? new THREE.Uint32BufferAttribute(tris, 1) : new THREE.Uint16BufferAttribute(tris, 1), from: Int32Array.from(from), pos: Float32Array.from(pos) };
}
