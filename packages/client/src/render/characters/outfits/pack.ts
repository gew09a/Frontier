import * as THREE from 'three';

/**
 * Geometry of one garment, ready to be copied into a character. Normals, colours and weights are
 * squeezed to a third of what the mesh builder makes: a street full of people, each dressed
 * differently, is a few dozen megabytes otherwise.
 */
export interface Pack {
  verts: number;
  pos: Float32Array; nor: Int8Array; smo: Int8Array; col: Uint16Array; fx: Uint8Array; si: Uint8Array; sw: Uint8Array;
  /** Triangles anybody has to see, then those that are only worth drawing up close. */
  idx: Uint16Array; fine: Uint16Array;
  /** Joints it hangs from. */
  bones: readonly number[];
}

const unit = (a: ArrayLike<number>, n: number): Int8Array => { const o = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.round(a[i * 3 + k]! * 127); return o; };

function weigh(w: ArrayLike<number>, n: number): Uint8Array {
  const o = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const at = i * 4, sum = w[at]! + w[at + 1]! + w[at + 2]! + w[at + 3]! || 1;
    // Must add up to one exactly: joints are metres from the origin, and one part in 255 would be a hole at the seam.
    let left = 255, big = at;
    for (let k = 0; k < 4; k++) { o[at + k] = Math.round((w[at + k]! / sum) * 255); left -= o[at + k]!; if (w[at + k]! > w[big]!) big = at + k; }
    o[big] = o[big]! + left;
  }
  return o;
}

/** `near` and `fine` as they come out of the mesh builder. */
export function pack(main: THREE.BufferGeometry, fine: THREE.BufferGeometry | null): Pack {
  const arr = (g: THREE.BufferGeometry, name: string) => g.getAttribute(name).array as unknown as ArrayLike<number>;
  const parts = fine ? [main, fine] : [main], verts = parts.reduce((s, g) => s + g.getAttribute('position').count, 0);
  const both = (name: string, size: number): Float32Array => { const o = new Float32Array(verts * size); let at = 0; for (const g of parts) { o.set(arr(g, name), at); at += arr(g, name).length; } return o; };
  const color = both('color', 3), aFx = both('aFx', 4), si = Uint8Array.from(both('skinIndex', 4)), sw = weigh(both('skinWeight', 4), verts), off = main.getAttribute('position').count, used = new Set<number>();
  for (let i = 0; i < si.length; i++) if (sw[i]) used.add(si[i]!); else si[i] = 0;
  return {
    verts, pos: both('position', 3), nor: unit(both('normal', 3), verts), smo: unit(both('aSmooth', 3), verts),
    col: Uint16Array.from(color, (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535)), fx: Uint8Array.from(aFx, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255)), si, sw,
    idx: Uint16Array.from(main.index!.array), fine: fine ? Uint16Array.from(fine.index!.array, (i) => i + off) : new Uint16Array(0), bones: [...used],
  };
}

export interface Merged { near: THREE.BufferGeometry; far: THREE.BufferGeometry; triangles: number; farTriangles: number; bones: ReadonlySet<number>; bytes: number }

/** One mesh out of many garments. Both versions share every buffer; the far one just stops reading earlier. */
export function merge(packs: readonly Pack[]): Merged {
  let verts = 0, nIdx = 0, nFine = 0;
  for (const p of packs) { verts += p.verts; nIdx += p.idx.length; nFine += p.fine.length; }
  const pos = new Float32Array(verts * 3), nor = new Int8Array(verts * 4), smo = new Int8Array(verts * 4), col = new Uint16Array(verts * 3), fx = new Uint8Array(verts * 4), si = new Uint8Array(verts * 4), sw = new Uint8Array(verts * 4);
  const idx = verts > 65535 ? new Uint32Array(nIdx + nFine) : new Uint16Array(nIdx + nFine), bones = new Set<number>();
  let v = 0, a = 0, b = nIdx;
  for (const p of packs) {
    pos.set(p.pos, v * 3); nor.set(p.nor, v * 4); smo.set(p.smo, v * 4); col.set(p.col, v * 3); fx.set(p.fx, v * 4); si.set(p.si, v * 4); sw.set(p.sw, v * 4);
    for (let i = 0; i < p.idx.length; i++) idx[a++] = p.idx[i]! + v;
    for (let i = 0; i < p.fine.length; i++) idx[b++] = p.fine[i]! + v;
    for (const i of p.bones) bones.add(i);
    v += p.verts;
  }
  const near = new THREE.BufferGeometry(), far = new THREE.BufferGeometry(), index = new THREE.BufferAttribute(idx, 1);
  const attributes: [string, THREE.BufferAttribute][] = [
    ['position', new THREE.BufferAttribute(pos, 3)], ['normal', new THREE.BufferAttribute(nor, 4, true)], ['aSmooth', new THREE.BufferAttribute(smo, 4, true)], ['color', new THREE.BufferAttribute(col, 3, true)],
    ['aFx', new THREE.BufferAttribute(fx, 4, true)], ['skinIndex', new THREE.BufferAttribute(si, 4)], ['skinWeight', new THREE.BufferAttribute(sw, 4, true)],
  ];
  for (const g of [near, far]) { for (const [n, t] of attributes) g.setAttribute(n, t); g.setIndex(index); }
  far.setDrawRange(0, nIdx);
  return { near, far, triangles: (nIdx + nFine) / 3, farTriangles: nIdx / 3, bones, bytes: verts * 42 + idx.byteLength };
}
