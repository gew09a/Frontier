import * as THREE from 'three';
import { pack, packedTexture, type Packed } from './packed.ts';

/** As much of a glTF file as a kit needs: meshes by the name of their node, one page of paint, one of bumps. Whole numbers or fractions, as Blender or make.py write them. */
export interface GlbNode { name: string; pos: Float32Array; nor: Float32Array; uv: Float32Array; idx: ArrayLike<number>; extras: Record<string, unknown> }
/** A page on its way to the card: packed for it, or as a picture where the card cannot read that. Either can be handed from one thread to another. */
export type RawPage = Packed | ImageBitmap;
export interface Glb { nodes: GlbNode[]; /** Read only by whoever asks: it takes a third of a second. */ pages: () => Promise<[paint: RawPage, bump: RawPage]>; extras: Record<string, unknown> }
export function textureOf(raw: RawPage, colour: boolean): THREE.Texture { const p = 'mips' in raw ? packedTexture(raw) : new THREE.Texture(raw); p.flipY = false; p.wrapS = p.wrapT = THREE.RepeatWrapping; p.minFilter = THREE.LinearMipmapLinearFilter; p.anisotropy = 8; p.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; p.needsUpdate = true; return p; }
export const goodsOf = (raw: RawPage): Transferable[] => ('mips' in raw ? raw.mips.map((m) => m.data.buffer) : [raw]);
interface Accessor { bufferView: number; byteOffset?: number; componentType: number; normalized?: boolean; count: number; type: string }
interface Json { scenes: { extras?: Record<string, unknown> }[]; nodes: { name?: string; mesh?: number; scale?: number[]; rotation?: number[]; translation?: number[]; extras?: Record<string, unknown> }[]; meshes: { primitives: { attributes: Record<string, number>; indices: number; material?: number }[] }[]; accessors: Accessor[]; bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[]; images: { bufferView: number; mimeType: string }[]; textures: { source?: number; extensions?: { EXT_texture_webp?: { source: number } } }[]; materials: { pbrMetallicRoughness: { baseColorTexture: { index: number } }; normalTexture: { index: number } }[] }
const KINDS: Readonly<Record<number, readonly [bytes: number, read: (d: DataView, at: number) => number, most: number]>> = { 5120: [1, (d, i) => d.getInt8(i), 127], 5121: [1, (d, i) => d.getUint8(i), 255], 5122: [2, (d, i) => d.getInt16(i, true), 32767], 5123: [2, (d, i) => d.getUint16(i, true), 65535], 5125: [4, (d, i) => d.getUint32(i, true), 1], 5126: [4, (d, i) => d.getFloat32(i, true), 1] };

export async function readGlb(url: string): Promise<Glb> {
  const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`); const buf = await res.arrayBuffer(), head = new DataView(buf); if (head.getUint32(0, true) !== 0x46546c67) throw new Error(`${url} is no glTF`);
  const long = head.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, long))) as Json, bin = 20 + long + 8;
  const read = (n: number, w: number): Float32Array => { const a = j.accessors[n]!, v = j.bufferViews[a.bufferView]!, [b, get, most] = KINDS[a.componentType]!, d = new DataView(buf, bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0)), step = v.byteStride ?? b * w, out = new Float32Array(a.count * w); for (let i = 0; i < a.count; i++) for (let c = 0; c < w; c++) { const x = get(d, i * step + c * b); out[i * w + c] = a.normalized ? Math.max(-1, x / most) : x; } return out; };
  const page = async (n: number, colour: boolean): Promise<RawPage> => { const t = j.textures[n]!, im = j.images[t.extensions?.EXT_texture_webp?.source ?? t.source!]!, v = j.bufferViews[im.bufferView]!, bmp = await createImageBitmap(new Blob([new Uint8Array(buf, bin + (v.byteOffset ?? 0), v.byteLength)], { type: im.mimeType }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), small = pack(bmp, colour); if (small) bmp.close(); return small ?? bmp; };
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), nodes = j.nodes.filter((n) => n.mesh !== undefined).map((n): GlbNode => {
    const q = j.meshes[n.mesh!]!.primitives[0]!, pos = read(q.attributes.POSITION!, 3), nor = read(q.attributes.NORMAL!, 3), turn = new THREE.Quaternion(...((n.rotation ?? [0, 0, 0, 1]) as [number, number, number, number]));
    M.compose(new THREE.Vector3(...((n.translation ?? [0, 0, 0]) as [number, number, number])), turn, new THREE.Vector3(...((n.scale ?? [1, 1, 1]) as [number, number, number]))); for (let i = 0; i < pos.length; i += 3) { P.fromArray(pos, i).applyMatrix4(M).toArray(pos, i); P.fromArray(nor, i).applyQuaternion(turn).toArray(nor, i); }
    return { name: n.name ?? '', pos, nor, uv: read(q.attributes.TEXCOORD_0!, 2), idx: read(q.indices, 1), extras: n.extras ?? {} };
  });
  const m = j.materials[0]!; return { nodes, pages: () => Promise.all([page(m.pbrMetallicRoughness.baseColorTexture.index, true), page(m.normalTexture.index, false)]), extras: j.scenes[0]!.extras ?? {} };
}
