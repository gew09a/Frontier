/** As much of glTF 2.0 as a delivery uses: plain arrays, one file, nothing packed. What it does not know it says by name instead of guessing. */
export interface GlbNode { name?: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[]; mesh?: number; skin?: number }
interface Accessor { bufferView?: number; byteOffset?: number; componentType: number; normalized?: boolean; count: number; type: string; sparse?: unknown }
export interface GlbDoc {
  nodes: GlbNode[]; meshes?: { name?: string; extras?: { targetNames?: string[] }; primitives: { attributes: Record<string, number>; indices?: number; material?: number; mode?: number; targets?: Record<string, number>[] }[] }[]; skins?: { joints: number[]; inverseBindMatrices?: number }[];
  materials?: { name?: string; alphaMode?: string; pbrMetallicRoughness?: { baseColorTexture?: { index: number } }; normalTexture?: { index: number }; emissiveTexture?: { index: number } }[];
  textures?: { source: number }[]; images?: { uri?: string; bufferView?: number; mimeType?: string }[];
  animations?: { name?: string; channels: { sampler: number; target: { node: number; path: string } }[]; samplers: { input: number; output: number; interpolation?: string }[] }[];
  accessors: Accessor[]; bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[]; extensionsRequired?: string[];
}
const WIDE: Readonly<Record<string, number>> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const KIND = { 5120: [1, 'getInt8', 127], 5121: [1, 'getUint8', 255], 5122: [2, 'getInt16', 32767], 5123: [2, 'getUint16', 65535], 5125: [4, 'getUint32', 1], 5126: [4, 'getFloat32', 1] } as const;

export interface Glb { doc: GlbDoc; read(accessor: number): Float64Array; wide(accessor: number): number; bytes(view: number): Uint8Array; parent: Int32Array }
/** `path`: only to say whose fault it is. */
export function readGlb(file: Uint8Array, path: string): Glb {
  const head = new DataView(file.buffer, file.byteOffset, file.byteLength), text = (from: number, to: number): string => new TextDecoder().decode(file.subarray(from, to));
  if (file.length < 200 && text(0, 40).startsWith('version https://git-lfs')) throw new Error(`${path}: only the pointer of a large file; run git lfs pull`);
  if (file.length < 20 || head.getUint32(0, true) !== 0x46546c67) throw new Error(`${path}: not a .glb`);
  const n = head.getUint32(12, true), doc = JSON.parse(text(20, 20 + n)) as GlbDoc, bin = file.subarray(28 + n);
  if (doc.extensionsRequired?.length) throw new Error(`${path}: needs ${doc.extensionsRequired.join(', ')}; deliveries come without`);
  const parent = new Int32Array(doc.nodes.length).fill(-1); doc.nodes.forEach((x, i) => { for (const c of x.children ?? []) parent[c] = i; });
  return {
    doc, parent,
    wide: (i) => WIDE[doc.accessors[i]!.type]!,
    bytes(view) { const v = doc.bufferViews[view]!; return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength); },
    read(i) {
      const a = doc.accessors[i]!, wide = WIDE[a.type]!, kind = KIND[a.componentType as keyof typeof KIND], out = new Float64Array(a.count * wide);
      if (a.sparse || a.bufferView === undefined || !kind) throw new Error(`${path}: numbers of a kind that is not read here`);
      const [size, get, whole] = kind, v = doc.bufferViews[a.bufferView]!, from = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? size * wide, view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength), by = a.normalized ? 1 / whole : 1;
      for (let k = 0; k < a.count; k++) for (let c = 0; c < wide; c++) out[k * wide + c] = (view[get] as (o: number, little?: boolean) => number).call(view, from + k * step + c * size, true) * by;
      return out;
    },
  };
}
