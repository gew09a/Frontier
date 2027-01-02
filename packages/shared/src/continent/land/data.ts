import type { BiomeId, LineHead, LineMouth, RegionId, Site } from '../api.ts';
import { plainBeds, type Beds } from './beds.ts';

/** What `scripts/worldgen/pack.py` writes: `land.json` says what lies where in `land.bin`. */
export interface LayerMeta {
  name: string;
  /** Where in the file, how long there, and how long once inflated. */
  at: number; bytes: number; raw: number;
  /** u16 and d8 are stored as what a guess from the neighbours missed; u8 as it is. */
  type: 'u16' | 'u8' | 'd8' | 'lines';
  /** Points along a side, corner to corner over the whole map. */
  n?: number;
  counts?: number[]; kinds?: string[]; names?: string[];
  /** Of the layer `beds`: the rivers it speaks of, by number, and how each of them begins and ends. Of `roads`: those that are cut into the hill. */
  of?: number[]; heads?: LineHead[]; mouths?: LineMouth[];
  /** Of `roads`, one for every number in `of`: from which point to before which it is cut in. Left out: all of them, from end to end. */
  parts?: [number, number][];
}
export interface LakeDef { name: string; kind: 'lake' | 'swamp' | 'lava'; level: number }
export interface LandMeta {
  format: number; hash: string;
  /** Height = low + step * stored. */
  low: number; step: number;
  /** A road keeps its whole width beside a stream. Left out: the bank of the stream eats into it, as the Aldermark has always had it. */
  firm?: boolean;
  biomes: BiomeId[]; regions: RegionId[];
  lakes: LakeDef[]; layers: LayerMeta[]; sites: Site[];
}
/** Lines as stored, one array per number. `half` carries a flag for the ground under a road: see `ROAD_FLAG`. */
export interface LineSet { x: Float32Array; z: Float32Array; level: Float32Array; half: Float32Array; flag: Uint8Array; /** First point of every line, and one past the last. */ start: Int32Array; kinds: string[]; names: string[] }
export const ROAD_FLAG = { land: 0, ford: 1, bridge: 2 } as const;
export interface LandData {
  meta: LandMeta;
  height: Uint16Array; heightN: number;
  biomeA: Uint8Array; biomeB: Uint8Array; biomeW: Uint8Array; region: Uint8Array; lake: Uint8Array; calm: Uint8Array; crag: Uint8Array;
  mapN: number;
  rivers: LineSet; roads: LineSet; beds: Beds;
  /** Stretches of road that are cut into the hill: the road, its first point, and one past the last. */
  dug: readonly (readonly [number, number, number])[];
}

/** How a layer is inflated is the reader's business: Node and browsers have different words for it. */
export type Layers = Readonly<Record<string, Uint8Array>>;

/** Row by row, so that a server can do it between its steps: `out` with all rows before `from` done gets those up to `to`. */
export function guessRows(raw: Uint8Array, n: number, out: Uint16Array, from: number, to: number): Uint16Array {
  const m = n * n;
  for (let i = from * n; i < to * n; i++) {
    const f = raw[i]! | (raw[m + i]! << 8), left = f & 1 ? -((f + 1) >> 1) : f >> 1, c = i % n;
    out[i] = left + (i < n ? (c ? out[i - 1]! : 0) : c ? out[i - 1]! + out[i - n]! - out[i - n - 1]! : out[i - n]!);
  }
  return out;
}
function guess8(raw: Uint8Array, n: number): Uint8Array {
  const out = new Uint8Array(n * n);
  for (let i = 0; i < out.length; i++) { const c = i % n; out[i] = raw[i]! + (i < n ? (c ? out[i - 1]! : 0) : c ? out[i - 1]! + out[i - n]! - out[i - n - 1]! : out[i - n]!); }
  return out;
}
function linesOf(raw: Uint8Array, meta: LayerMeta): LineSet {
  const counts = meta.counts!, m = counts.reduce((a, b) => a + b, 0), v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), start = new Int32Array(counts.length + 1);
  counts.forEach((c, i) => { start[i + 1] = start[i]! + c; });
  const at = (q: number, i: number): number => v.getInt16((q * m + i) * 2, true), pick = (f: (i: number) => number) => Float32Array.from({ length: m }, (_, i) => f(i)), flag = new Uint8Array(m);
  for (let i = 0; i < m; i++) flag[i] = Math.floor(at(3, i) / 10000);
  return { x: pick((i) => at(0, i) / 5), z: pick((i) => at(1, i) / 5), level: pick((i) => at(2, i) * 0.025), half: pick((i) => (at(3, i) % 10000) * 0.02), flag, start, kinds: meta.kinds!, names: meta.names! };
}

/** The layer `beds`, five numbers for every point of the lines it speaks of: banks in decimetres, depth and height of the banks in 2 cm, crust in thousandths (of a river: how far it is open, `Beds.open`). The other lines keep the plain trough. */
function shapeBeds(beds: Beds, raw: Uint8Array, meta: LayerMeta, l: LineSet): Beds {
  const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), m = meta.counts!.reduce((a, b) => a + b, 0); let i = 0;
  meta.of!.forEach((k, q) => {
    if (l.start[k + 1]! - l.start[k]! !== meta.counts![q]) throw new Error('the beds do not fit the rivers');
    beds.heads[k] = meta.heads![q]!; beds.mouths[k] = meta.mouths![q]!; beds.shaped[k] = 1;
    for (let p = l.start[k]!; p < l.start[k + 1]!; p++, i++) {
      const at = (c: number): number => v.getInt16((c * m + i) * 2, true);
      // Beyond the border of the country it was shaped in, a river keeps the plain trough it had: no depth is said there.
      if (at(2) === 0 && l.kinds[k] !== 'lava') { beds.plain[p] = 1; continue; }
      beds.left[p] = at(0) * 0.1; beds.right[p] = at(1) * 0.1; beds.deep[p] = at(2) * 0.02; beds.bank[p] = at(3) * 0.02; (l.kinds[k] === 'lava' ? beds.crust : beds.open)[p] = at(4) * 0.001;
    }
  });
  return beds;
}
/** In the map of standing water: the sea. Everything else is the number of a lake. */
export const SEA = 255;

/** `heights`: those of the layer `height`, where somebody has worked them out already (`guessRows`). */
export function decodeLand(meta: LandMeta, layers: Layers, heights?: Uint16Array): LandData {
  if (meta.format !== 1) throw new Error(`land.json: format ${meta.format}, not 1`);
  const layer = (name: string): readonly [LayerMeta, Uint8Array] => {
    const m = meta.layers.find((l) => l.name === name), raw = layers[name];
    if (!m || !raw || raw.length !== m.raw) throw new Error(`the land has no sound layer "${name}"`);
    return [m, raw];
  };
  const map = (name: string): Uint8Array => { const [m, raw] = layer(name); return m.type === 'd8' ? guess8(raw, m.n!) : raw; };
  const [hm, hraw] = layer('height'), [rm, rraw] = layer('rivers'), [wm, wraw] = layer('roads');
  const rivers = linesOf(rraw, rm), lake = map('lake'), mapN = layer('region')[0].n!, bm = meta.layers.find((l) => l.name === 'beds');
  const cell = (v: number): number => Math.min(mapN - 1, Math.max(0, Math.round(((v + 5120) / 10240) * (mapN - 1)))), lakeAt = (x: number, z: number): number => lake[cell(z) * mapN + cell(x)]!;
  const plain = plainBeds(rivers, meta, lakeAt, SEA);
  return {
    meta, height: heights ?? guessRows(hraw, hm.n!, new Uint16Array(hm.n! * hm.n!), 0, hm.n!), heightN: hm.n!, mapN,
    biomeA: map('biomeA'), biomeB: map('biomeB'), biomeW: map('biomeW'), region: map('region'), lake, calm: map('calm'), crag: map('crag'),
    rivers, roads: linesOf(wraw, wm), dug: (wm.of ?? []).map((k, q) => [k, wm.parts?.[q]?.[0] ?? 0, wm.parts?.[q]?.[1] ?? wm.counts![k]!] as const), beds: bm ? shapeBeds(plain, layer('beds')[1], bm, rivers) : plain,
  };
}

/** The same land, but a road that ends where nobody may see it end (`gone`) is cut off before that: only its last points, or its first. */
export function endRoads(data: LandData, gone: (x: number, z: number) => boolean): LandData {
  const r = data.roads, keep: [number, number][] = r.kinds.map((_, k) => { let a = r.start[k]!, b = r.start[k + 1]!; while (b - a > 2 && gone(r.x[b - 1]!, r.z[b - 1]!)) b--; while (b - a > 2 && gone(r.x[a]!, r.z[a]!)) a++; return [a, b]; });
  const cut = <T extends Float32Array | Uint8Array>(v: T): T => { const out = new (v.constructor as new (n: number) => T)(keep.reduce((n, [a, b]) => n + b - a, 0)); let at = 0; for (const [a, b] of keep) { out.set(v.subarray(a, b), at); at += b - a; } return out; }, start = new Int32Array(r.start.length); keep.forEach(([a, b], k) => { start[k + 1] = start[k]! + b - a; });
  const dug = data.dug.map(([k, a, b]) => { const off = keep[k]![0] - r.start[k]!, n = keep[k]![1] - keep[k]![0]; return [k, Math.min(n, Math.max(0, a - off)), Math.min(n, Math.max(0, b - off))] as const; });
  return { ...data, dug, roads: { ...r, x: cut(r.x), z: cut(r.z), level: cut(r.level), half: cut(r.half), flag: cut(r.flag), start } };
}
