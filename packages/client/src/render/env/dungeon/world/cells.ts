import * as THREE from 'three';
import type { V3 } from './field.ts';

/**
 * Great things cut into pieces of a street's width, each with a middle of its own. The batch asks from there how far away a thing is and whether it is in the
 * picture at all: a church of one piece would be near as long as one sees its spire, and drawn whole for the sake of one buttress.
 */
export interface Piece { geo: THREE.BufferGeometry; at: V3 }

/** Those corners and triangles of `g` that `list` names (three to a triangle), round their own middle. */
function taken(g: THREE.BufferGeometry, list: ArrayLike<number>, at: V3): THREE.BufferGeometry {
  const n = g.getAttribute('position').count, to = new Int32Array(n).fill(-1), from: number[] = [], idx = new Uint32Array(list.length);
  for (let i = 0; i < list.length; i++) { const v = list[i]!; if (to[v]! < 0) { to[v] = from.length; from.push(v); } idx[i] = to[v]!; }
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const s = a.itemSize, src = a.array, dst = new (src.constructor as new (n: number) => THREE.TypedArray)(from.length * s);
    for (let i = 0; i < from.length; i++) for (let k = 0; k < s; k++) dst[i * s + k] = src[from[i]! * s + k]!;
    if (name === 'position') for (let i = 0; i < from.length; i++) for (let k = 0; k < 3; k++) dst[i * 3 + k] = src[from[i]! * 3 + k]! - at[k]!;
    out.setAttribute(name, new THREE.BufferAttribute(dst, s, a.normalized));
  }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}
const middleOf = (g: THREE.BufferGeometry): V3 => { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; return [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2]; };
/** The whole of it round its middle. */
export function centred(geo: THREE.BufferGeometry, at: V3 = middleOf(geo)): Piece {
  // Moved where it lies: the numbers are its own. Only where its picture lies in the world may be the same list, and that has to stay as it is.
  const pos = geo.getAttribute('position') as THREE.BufferAttribute, p = pos.array; if (geo.getAttribute('aTex') === pos) geo.setAttribute('aTex', new THREE.BufferAttribute(p.slice(), 3));
  for (let i = 0; i < p.length; i += 3) { p[i] = p[i]! - at[0]; p[i + 1] = p[i + 1]! - at[1]; p[i + 2] = p[i + 2]! - at[2]; }
  geo.computeBoundingBox(); geo.computeBoundingSphere(); return { geo, at };
}

/** `full` and what stands for it from afar, cut along the same lines. What is only in one of the two goes with the nearest cell that has both. */
export function cells(full: THREE.BufferGeometry, plain: THREE.BufferGeometry | null, size = 26): { geo: THREE.BufferGeometry; plain?: THREE.BufferGeometry; at: V3 }[] {
  if (!full.boundingBox) full.computeBoundingBox();
  const b = full.boundingBox!, nx = Math.max(1, Math.round((b.max.x - b.min.x) / size)), nz = Math.max(1, Math.round((b.max.z - b.min.z) / size)), wx = (b.max.x - b.min.x) / nx || 1, wz = (b.max.z - b.min.z) / nz || 1;
  if (nx * nz === 1) { const at = middleOf(full), p = plain ? centred(plain, at).geo : undefined; return [{ geo: centred(full, at).geo, ...(p ? { plain: p } : {}), at }]; }
  const split = (g: THREE.BufferGeometry): Map<number, number[]> => {
    const out = new Map<number, number[]>(), p = g.getAttribute('position').array, idx = g.index!.array;
    for (let i = 0; i < idx.length; i += 3) { const a = idx[i]! * 3, c = idx[i + 1]! * 3, d = idx[i + 2]! * 3, u = Math.max(0, Math.min(nx - 1, Math.floor(((p[a]! + p[c]! + p[d]!) / 3 - b.min.x) / wx))), v = Math.max(0, Math.min(nz - 1, Math.floor(((p[a + 2]! + p[c + 2]! + p[d + 2]!) / 3 - b.min.z) / wz))), k = v * nx + u; let l = out.get(k); if (!l) out.set(k, (l = [])); l.push(idx[i]!, idx[i + 1]!, idx[i + 2]!); }
    return out;
  };
  const F = split(full), P = plain ? split(plain) : null;
  if (P) for (const [k, l] of P) if (!F.has(k)) { let best = -1, far = Infinity; for (const q of F.keys()) { const d = Math.hypot((q % nx) - (k % nx), Math.floor(q / nx) - Math.floor(k / nx)); if (d < far) { far = d; best = q; } } const had = P.get(best); if (had) for (const v of l) had.push(v); else P.set(best, l); P.delete(k); }
  const out = [...F].map(([k, l]) => {
    const p = full.getAttribute('position').array; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const v of l) { const x = p[v * 3]!, y = p[v * 3 + 1]!, z = p[v * 3 + 2]!; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const at: V3 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], q = P?.get(k); return { geo: taken(full, l, at), ...(q && plain ? { plain: taken(plain, q, at) } : {}), at };
  });
  full.dispose(); plain?.dispose(); return out;
}

/**
 * Grown rock for whoever is far away: corners that lie within `size` of each other become one of them. Along the rim of the piece every corner stays where it is, so
 * that no gap opens towards a neighbour that is still shown in full.
 */
export function coarse(g: THREE.BufferGeometry, size: number): THREE.BufferGeometry {
  const pos = g.getAttribute('position').array, nor = g.getAttribute('normal').array, idx = g.index!.array, n = pos.length / 3, same = new Map<number, number>(), first = new Int32Array(n);
  let x0 = Infinity, y0 = Infinity, z0 = Infinity; for (let i = 0; i < pos.length; i += 3) { if (pos[i]! < x0) x0 = pos[i]!; if (pos[i + 1]! < y0) y0 = pos[i + 1]!; if (pos[i + 2]! < z0) z0 = pos[i + 2]!; }
  // Corners in one place with different normals are one corner here.
  for (let i = 0; i < n; i++) { const k = (Math.round((pos[i * 3]! - x0) * 200) * 65536 + Math.round((pos[i * 3 + 1]! - y0) * 200)) * 65536 + Math.round((pos[i * 3 + 2]! - z0) * 200), had = same.get(k); if (had === undefined) { same.set(k, i); first[i] = i; } else first[i] = had; }
  const sides = new Map<number, number>(); for (let i = 0; i < idx.length; i += 3) for (let e = 0; e < 3; e++) { const a = first[idx[i + e]!]!, b = first[idx[i + ((e + 1) % 3)]!]!, k = a < b ? a * n + b : b * n + a; sides.set(k, (sides.get(k) ?? 0) + 1); }
  const rim = new Uint8Array(n); for (const [k, c] of sides) if (c === 1) { rim[k % n] = 1; rim[Math.floor(k / n)] = 1; }
  const boss = new Map<number, number>(), to = new Int32Array(n); for (let i = 0; i < n; i++) { const f = first[i]!; if (rim[f]) { to[i] = f; continue; } const p = f * 3, k = (Math.floor((pos[p]! - x0) / size) * 1024 + Math.floor((pos[p + 1]! - y0) / size)) * 1024 + Math.floor((pos[p + 2]! - z0) / size), had = boss.get(k); if (had === undefined) { boss.set(k, f); to[i] = f; } else to[i] = had; }
  const list: number[] = [], flat: number[] = [], extra: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = to[idx[i]!]!, b = to[idx[i + 1]!]!, c = to[idx[i + 2]!]!; if (a === b || b === c || a === c) continue;
    const A = a * 3, B = b * 3, C = c * 3, ux = pos[B]! - pos[A]!, uy = pos[B + 1]! - pos[A + 1]!, uz = pos[B + 2]! - pos[A + 2]!, vx = pos[C]! - pos[A]!, vy = pos[C + 1]! - pos[A + 1]!, vz = pos[C + 2]! - pos[A + 2]!, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-5) continue;
    // Where the old normal still tells the truth the corner is shared; else it gets the plane's own.
    for (const v of [a, b, c]) { const w = v * 3, s = 127; if ((nor[v * 4]! * x + nor[v * 4 + 1]! * y + nor[v * 4 + 2]! * z) / (s * l) > 0.86) list.push(v); else { list.push(n + extra.length); extra.push(v); flat.push(x / l, y / l, z / l); } void w; }
  }
  const all = n + extra.length, wide = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const s = a.itemSize, dst = new (a.array.constructor as new (n: number) => THREE.TypedArray)(all * s); dst.set(a.array); for (let i = 0; i < extra.length; i++) for (let k = 0; k < s; k++) dst[(n + i) * s + k] = a.array[extra[i]! * s + k]!;
    if (name === 'normal' || name === 'aTexN') for (let i = 0; i < extra.length; i++) for (let k = 0; k < 3; k++) dst[(n + i) * s + k] = Math.round(flat[i * 3 + k]! * 127);
    wide.setAttribute(name, new THREE.BufferAttribute(dst, s, a.normalized));
  }
  wide.setIndex(list); return taken(wide, list, [0, 0, 0]);
}
