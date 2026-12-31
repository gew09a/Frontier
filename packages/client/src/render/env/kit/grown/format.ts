/** What the packer (scripts/art/world.ts) writes and the game reads of the models that stand in the land. Pure numbers: both sides and every helper use it. */
export interface LandLevel { at: number; verts: number; tris: number }
export interface LandModel {
  file: string; /** From near to far. */ levels: LandLevel[];
  /** Places in the list of sheets: bark or stone, leaves; -1: it has none. */
  sheets: [solid: number, leaves: number];
  /** Colours it was delivered in: what its mask calls red (leaves), green (berries, or cut wood where there are no leaves), blue (moss) and the rest (bark, stone). */
  colours: [r: string | null, g: string | null, b: string | null, a: string | null];
  /** Metres: how high it is, and half as broad as whatever one bumps into; null: nobody says. */
  high: number; girth: number | null;
  /** The grey that stands for them in the pictures. */
  neutral: string;
}
/** Pictures several models share: a sheet of leaves, a bark, a stone. `cut`: it has holes. */
export interface LandSheet { id: string; size: number; base: string; maps: string | null; cut: boolean }
export interface LandIndex { models: Record<string, LandModel>; sheets: LandSheet[] }

/** `grow`: how much it moves in the wind, a die for every cluster of leaves, how light it is there, where snow would lie. `leaf`: 1 on the sheet of leaves; 0 not; of a set of things (scripts/art/areas.ts) twice the number of its colour, 1 to 4, and 0 for iron and stone. */
export interface LandCorners { position: Float32Array; normal: Int8Array; grow: Uint8Array; uv: Float32Array; leaf: Uint8Array; index: Uint16Array }
const four = (n: number): number => (n + 3) & ~3;
const boxed = (v: Float32Array, n: number): { box: Float32Array; short: Uint16Array } => {
  const lo = new Array<number>(n).fill(Infinity), hi = new Array<number>(n).fill(-Infinity); for (let i = 0; i < v.length; i++) { const k = i % n; lo[k] = Math.min(lo[k]!, v[i]!); hi[k] = Math.max(hi[k]!, v[i]!); }
  const box = new Float32Array([...lo, ...hi.map((h, k) => Math.max(1e-6, h - lo[k]!))]), short = new Uint16Array(four(v.length * 2) / 2); for (let i = 0; i < v.length; i++) short[i] = Math.round(((v[i]! - box[i % n]!) / box[n + (i % n)]!) * 65535);
  return { box, short };
};
/** Bark tiles: a place on a sheet may be far outside of it, so it travels within a box of its own like the places in the world. */
export function writeLand(c: LandCorners): Uint8Array {
  const at = boxed(c.position, 3), on = boxed(c.uv, 2), leaf = new Uint8Array(four(c.leaf.length)), index = new Uint16Array(four(c.index.length * 2) / 2); leaf.set(c.leaf); index.set(c.index);
  const parts = [at.box, on.box, at.short, on.short, c.normal, c.grow, leaf, index].map((a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength)), out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
export function readLand(b: ArrayBuffer, l: LandLevel): LandCorners {
  let o = l.at; const n = l.verts, box = new Float32Array(b, o, 6), page = new Float32Array(b, (o += 24), 4); o += 16;
  const open = (count: number, by: number, from: Float32Array): Float32Array => { const s = new Uint16Array(b, o, count), v = new Float32Array(count); o += four(count * 2); for (let i = 0; i < count; i++) v[i] = from[i % by]! + (s[i]! / 65535) * from[by + (i % by)]!; return v; };
  const position = open(n * 3, 3, box), uv = open(n * 2, 2, page), normal = new Int8Array(b, o, n * 4), grow = new Uint8Array(b, (o += n * 4), n * 4), leaf = new Uint8Array(b, (o += n * 4), n); o += four(n);
  return { position, normal, grow, uv, leaf, index: new Uint16Array(b, o, l.tris * 3) };
}
