import * as THREE from 'three';
import type { RawMesh } from '../../materials/geo/index.ts';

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

const unit = (n: number): number => Math.round(n * 127), full = (v: number, most: number): number => Math.round(Math.min(1, Math.max(0, v)) * most);

/** `near` and `fine` as they come out of the mesh builder. */
export function pack(main: RawMesh, fine: RawMesh | null): Pack {
  const off = main.pos.length / 3, verts = off + (fine ? fine.pos.length / 3 : 0), used = new Set<number>();
  const pos = new Float32Array(verts * 3), nor = new Int8Array(verts * 4), smo = new Int8Array(verts * 4), col = new Uint16Array(verts * 3), fx = new Uint8Array(verts * 4), si = new Uint8Array(verts * 4), sw = new Uint8Array(verts * 4);
  const put = (m: RawMesh, from: number): void => {
    const n = m.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const v = from + i, i3 = i * 3, v3 = v * 3, i4 = i * 4, v4 = v * 4;
      for (let k = 0; k < 3; k++) { pos[v3 + k] = m.pos[i3 + k]!; nor[v4 + k] = unit(m.nor[i3 + k]!); smo[v4 + k] = unit(m.smo[i3 + k]!); col[v3 + k] = full(m.col[i3 + k]!, 65535); fx[v4 + k] = full(m.fx[i3 + k]!, 255); }
      fx[v4 + 3] = full(m.dice[i]!, 255);
      const sum = m.sw[i4]! + m.sw[i4 + 1]! + m.sw[i4 + 2]! + m.sw[i4 + 3]! || 1;
      // Must add up to one exactly: joints are metres from the origin, and one part in 255 would be a hole at the seam.
      let left = 255, big = 0;
      for (let k = 0; k < 4; k++) { const w = Math.round((m.sw[i4 + k]! / sum) * 255); sw[v4 + k] = w; left -= w; if (m.sw[i4 + k]! > m.sw[i4 + big]!) big = k; }
      sw[v4 + big] = sw[v4 + big]! + left;
      for (let k = 0; k < 4; k++) if (sw[v4 + k]) { si[v4 + k] = m.si[i4 + k]!; used.add(m.si[i4 + k]!); }
    }
  };
  put(main, 0);
  if (fine) put(fine, off);
  return { verts, pos, nor, smo, col, fx, si, sw, idx: Uint16Array.from(main.idx), fine: fine ? Uint16Array.from(fine.idx, (i) => i + off) : new Uint16Array(0), bones: [...used] };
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
