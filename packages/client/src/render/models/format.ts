/**
 * What `npm run art` (scripts/art/pack.ts) writes and the client reads: models, clips and pictures that somebody has made by hand, packed small.
 * Pure numbers in here, no page and no files, so that both sides and the tests use the same lines.
 *
 * Everything lies under /assets with its own print in its name, so a browser keeps it for good and asks once.
 */
export const ART_VERSION = 3;

export type MaskChannel = 'R' | 'G' | 'B' | 'A';
/** One set of pictures. `size`: of the colours, a power of two. */
export interface Skin {
  size: number;
  /** Colours as painted, sRGB. */
  base: string;
  /**
   * Six grey pictures in one, half as wide each. Above: slope of the surface along u and v (OpenGL, 0.5 is flat) and the fourth place for a colour,
   * metal. Below: the other three, cloth or skin, second cloth or hair, leather or lips; for a `glow` skin the light it gives off instead.
   */
  maps: string | null;
  glow: boolean;
  /** The grey that stands for a picked colour, 0..1 as in the picture. */
  neutral: number;
  colours: Partial<Record<MaskChannel, { what: string; usual: string }>>;
}
export interface Level { /** In the bundle: first byte. */ at: number; verts: number; tris: number; skin: string }
export type PieceKind = 'body' | 'head' | 'hair' | 'eyes' | 'armor' | 'weapon' | 'enemy';
export interface Piece {
  kind: PieceKind;
  /** Whose bones it hangs on. */
  skeleton: string;
  file: string;
  /** From near to far; at least one. */
  levels: Level[];
  region?: string; slot?: string;
  /** Regions it covers entirely, and hair, ears or beard under a hat. */
  hides: string[];
  fits?: string[];
  /** Of heads and hair: which body it belongs to. */
  body?: string;
  /** Of what sits on a head and hides the hair: its lowest edge, metres. Hair below that still shows, or everybody would look shaved. */
  brim?: number;
  /** Of weapons: the role of the bone it is held at. */
  grip?: string;
}
export interface ArtBone { name: string; /** Place in the list; -1 the first. */ parent: number; /** Standing still, in the space of the body, metres. */ at: [number, number, number] }
/**
 * `family`: whose clips move it. People of another build have the same bones in other places: a skeleton of their own, of the family of people.
 * `roles`: what the game calls a bone → where it is in the list.
 */
export interface ArtSkeleton { family: string; bones: ArtBone[]; roles: Record<string, number> }
export interface ArtClip {
  file: string; at: number;
  /** Seconds from the first picture to the last, and how many are kept. */
  secs: number; keys: number; loop: boolean;
  /** Metres a second at which the feet stand still on the ground. */
  speed?: number;
  /** When the blow lands, seconds. */
  blow?: number;
  /** Bones that turn, in the order in which they are written; those that only stand differently: bone and turn. */
  turns: number[]; still: [bone: number, x: number, y: number, z: number, w: number][];
  /** Bones that are also moved. */
  moves: number[];
}
/** `clips`: by family, then by name; what is done with a weapon has its group in front: one_hand.swing_1. */
export interface ArtIndex { v: number; skeletons: Record<string, ArtSkeleton>; clips: Record<string, Record<string, ArtClip>>; skins: Record<string, Skin>; pieces: Record<string, Piece> }

/** Corners of a piece, one array for each thing a vertex has. All of it in the space of the body at rest. */
export interface Corners {
  position: Float32Array;
  /** Signed bytes: xyz and nothing. `tangent` has in w which way round the picture lies. `smooth`: the same at every corner of one place, for the line round the body. */
  normal: Int8Array; tangent: Int8Array; smooth: Int8Array;
  uv: Uint16Array; bone: Uint8Array; weight: Uint8Array; index: Uint16Array;
}
const STRIDE = [['position', 12], ['normal', 4], ['tangent', 4], ['smooth', 4], ['uv', 4], ['bone', 4], ['weight', 4]] as const;
/** Every array begins at a multiple of four. */
const four = (n: number): number => (n + 3) & ~3;
export const cornerBytes = (verts: number, tris: number): number => STRIDE.reduce((a, [, n]) => a + verts * n, 0) + four(tris * 6);

/** Neighbours in one array differ little, and in one row of bytes less still: that is what a packer lives on. Places go as 16 bits within the box of the piece. */
export function writeCorners(c: Corners): Uint8Array {
  const verts = c.uv.length / 2, tris = c.index.length / 3, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < verts * 3; i++) { const v = c.position[i]!, k = i % 3; if (v < lo[k]!) lo[k] = v; if (v > hi[k]!) hi[k] = v; }
  const box = new Float32Array([...lo, ...hi.map((h, k) => Math.max(h - lo[k]!, 1e-6))]), place = new Uint16Array(four(verts * 6) / 2);
  for (let i = 0; i < verts * 3; i++) place[i] = Math.round(((c.position[i]! - box[i % 3]!) / box[3 + (i % 3)]!) * 65535);
  const index = new Uint16Array(four(tris * 6) / 2); index.set(c.index);
  const parts = [box, place, c.normal, c.tangent, c.smooth, c.uv, c.bone, c.weight, index].map((a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
export function readCorners(from: ArrayBuffer, at: number, verts: number, tris: number): Corners {
  const box = new Float32Array(from, at, 6); at += 24;
  const place = new Uint16Array(from, at, verts * 3); at += four(verts * 6);
  const position = new Float32Array(verts * 3); for (let i = 0; i < position.length; i++) position[i] = box[i % 3]! + (place[i]! / 65535) * box[3 + (i % 3)]!;
  const take = <T>(make: (b: ArrayBuffer, o: number, n: number) => T, n: number, bytes: number): T => { const a = make(from, at, n); at += bytes; return a; };
  const i8 = (b: ArrayBuffer, o: number, n: number): Int8Array => new Int8Array(b, o, n), u8 = (b: ArrayBuffer, o: number, n: number): Uint8Array => new Uint8Array(b, o, n), u16 = (b: ArrayBuffer, o: number, n: number): Uint16Array => new Uint16Array(b, o, n), n = verts * 4;
  return { position, normal: take(i8, n, n), tangent: take(i8, n, n), smooth: take(i8, n, n), uv: take(u16, verts * 2, n), bone: take(u8, n, n), weight: take(u8, n, n), index: take(u16, tris * 3, 0) };
}

/** Metres in a whole step of a bone's place. */
export const MOVE_STEP = 1 / 8192;
/** The numbers of a clip as they lie in the bundle: for every picture first the turns (four numbers each), then the places (three each). */
export interface Track { readonly turns: Int16Array; readonly moves: Int16Array }
export const clipBytes = (c: Pick<ArtClip, 'keys' | 'turns' | 'moves'>): number => four(c.keys * c.turns.length * 8) + four(c.keys * c.moves.length * 6);
export function writeTrack(turns: Float32Array, moves: Float32Array): Uint8Array {
  const a = new Int16Array(four(turns.length * 2) / 2), b = new Int16Array(four(moves.length * 2) / 2), out = new Uint8Array(a.byteLength + b.byteLength);
  for (let i = 0; i < turns.length; i++) a[i] = Math.round(Math.max(-1, Math.min(1, turns[i]!)) * 32767);
  for (let i = 0; i < moves.length; i++) b[i] = Math.round(moves[i]! / MOVE_STEP);
  out.set(new Uint8Array(a.buffer)); out.set(new Uint8Array(b.buffer), a.byteLength);
  return out;
}
export function readTrack(from: ArrayBuffer, at: number, c: Pick<ArtClip, 'keys' | 'turns' | 'moves'>): Track {
  const n = c.keys * c.turns.length * 4;
  return { turns: new Int16Array(from, at, n), moves: new Int16Array(from, at + four(n * 2), c.keys * c.moves.length * 3) };
}

/** What is seen of somebody: without what is covered entirely, and of hair under a hat only what is `below` its edge. `worn`: ids of pieces, the body among them. */
export function shownOf(index: ArtIndex, worn: readonly string[]): { id: string; below: number }[] {
  const on = worn.flatMap((id) => index.pieces[id] ?? []), hidden = new Set(on.flatMap((p) => p.hides)), out: { id: string; below: number }[] = [];
  for (const id of worn) {
    const p = index.pieces[id]; if (!p || (p.kind === 'body' && p.region !== undefined && hidden.has(p.region))) continue;
    // Beards and hair are both hair to whoever makes them, but a hat hides only one of them.
    const beard = /beard/.test(id), over = p.kind === 'hair' && hidden.has(beard ? 'beard' : 'hair') ? on.filter((q) => q.hides.includes(beard ? 'beard' : 'hair')).map((q) => q.brim ?? -Infinity) : [];
    out.push({ id, below: Math.min(Infinity, ...over) });
  }
  return out.filter((x) => x.below > -Infinity);
}
/** The triangles of it that lie below, and of its corners only those they need. */
export function below(c: Corners, y: number): Corners {
  if (y === Infinity) return c;
  const index: number[] = []; for (let i = 0; i < c.index.length; i += 3) { const t = [c.index[i]!, c.index[i + 1]!, c.index[i + 2]!]; if (t.every((v) => c.position[v * 3 + 1]! < y)) index.push(...t); }
  const at = new Map<number, number>(), keep: number[] = []; for (const v of index) if (!at.has(v)) { at.set(v, keep.length); keep.push(v); }
  const pick = <T extends Float32Array | Int8Array | Uint8Array | Uint16Array>(a: T, by: number): T => { const o = new (a.constructor as new (n: number) => T)(keep.length * by); keep.forEach((v, k) => { for (let q = 0; q < by; q++) o[k * by + q] = a[v * by + q]!; }); return o; };
  return { position: pick(c.position, 3), normal: pick(c.normal, 4), tangent: pick(c.tangent, 4), smooth: pick(c.smooth, 4), uv: pick(c.uv, 2), bone: pick(c.bone, 4), weight: pick(c.weight, 4), index: Uint16Array.from(index, (v) => at.get(v)!) };
}
