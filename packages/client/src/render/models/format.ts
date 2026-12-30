/**
 * What `npm run art` (scripts/art/pack.ts) writes and the client reads: models, clips and pictures that somebody has made by hand, packed small.
 * Pure numbers in here, no page and no files, so that both sides and the tests use the same lines.
 *
 * Everything lies under /assets with its own print in its name, so a browser keeps it for good and asks once.
 */
import type { LandIndex } from '../env/kit/grown/format.ts';
export const ART_VERSION = 4;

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
  /** Of a body, and `ears` of a head. */
  region?: string; slot?: string;
  /** Regions it covers entirely, and hair, ears or beard under a hat. */
  hides: string[];
  fits?: string[];
  /** Of heads and hair: which body it belongs to. */
  body?: string;
  /** Of what sits on a head and hides the hair: its lowest edge, metres. Hair below that still shows, or everybody would look shaved. */
  brim?: number;
  /** Of a hat: hair lies flat under it, where there is hair that can (`forms`), and nothing of it is cut off. */
  flat?: boolean;
  /** Long hair falls over it: a cloak. */
  over?: boolean;
  /** What has to come off for it. */
  without?: string[];
  /** Of hair: the same under a hat, over a cloak, and both. Of what sits on a head: the same where there is no hair under it. */
  forms?: { hat?: string; cape?: string; both?: string; bald?: string };
  /** Of weapons: the role of the bone it is held at. Its corners lie as that hand sees them, not in the space of a body. */
  grip?: string;
  /** Of weapons: sword, greatsword, polearm, staff, bow, shield. Says how it is held and what is done with it. */
  weapon?: string;
  /** Of a bow: how far the middle of its string comes back, metres, as the hand sees it. Its corners hang on STRING as far as they go along. */
  pull?: [number, number, number];
  /** Of creatures, and of whoever is one piece from head to foot: whose moves are its own, and what it holds, role of the bone → weapon. */
  moves?: string; holds?: Record<string, string>;
}
/** Among the bones of a weapon's corners: not one of the body's, but its string. */
export const STRING = 254;
export interface ArtBone { name: string; /** Place in the list; -1 the first. */ parent: number; /** Standing still, in the space of the body, metres. */ at: [number, number, number] }
/**
 * `family`: whose clips move it. People of another build have the same bones in other places: a skeleton of their own, of the family of people.
 * `roles`: what the game calls a bone → where it is in the list.
 */
export interface ArtSkeleton { family: string; bones: ArtBone[]; roles: Record<string, number>; /** How large whatever it holds is, beside what a man holds. 1 if it is not there. */ items?: number }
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
  /** Bones that are also moved, and bones that grow and shrink: slime, flames. */
  moves: number[]; swells: number[];
}
/** What somebody can do. `tall`: how high the hips of whoever it was made for are over the ground; longer legs carry them further. */
export interface ArtMoves { tall: number; clips: Record<string, ArtClip> }
/** `moves`: `human` for all people, else by the name a creature gives (Piece.moves). What is done with a weapon has its group in front: one_hand.swing_1. */
export interface ArtIndex { v: number; skeletons: Record<string, ArtSkeleton>; moves: Record<string, ArtMoves>; skins: Record<string, Skin>; pieces: Record<string, Piece>; /** Trees, bushes and rocks (env/kit/grown), if there are any. */ land?: LandIndex }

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
/** The numbers of a clip as they lie in the bundle: for every picture first the turns (four numbers each), then the places and the sizes (three each; a size as the power of two it is). */
export const SWELL = 14;
const SMALL = 2 ** -13;
export interface Track { readonly turns: Int16Array; readonly moves: Int16Array; readonly swells: Int16Array }
export function writeTrack(turns: Float32Array, moves: Float32Array, swells: Float32Array = new Float32Array(0)): Uint8Array {
  const part = (l: Float32Array, number: (v: number) => number): Int16Array => { const a = new Int16Array(four(l.length * 2) / 2); for (let i = 0; i < l.length; i++) a[i] = Math.max(-32767, Math.min(32767, Math.round(number(l[i]!)))); return a; };
  const all = [part(turns, (v) => v * 32767), part(moves, (v) => v / MOVE_STEP), part(swells, (v) => (Math.log2(Math.max(v, SMALL)) / SWELL) * 32767)], out = new Uint8Array(all.reduce((a, x) => a + x.byteLength, 0)); let at = 0;
  for (const a of all) { out.set(new Uint8Array(a.buffer), at); at += a.byteLength; }
  return out;
}
export function readTrack(from: ArrayBuffer, at: number, c: Pick<ArtClip, 'keys' | 'turns' | 'moves' | 'swells'>): Track {
  const n = c.keys * c.turns.length * 4, m = c.keys * c.moves.length * 3, second = at + four(n * 2);
  return { turns: new Int16Array(from, at, n), moves: new Int16Array(from, second, m), swells: new Int16Array(from, second + four(m * 2), c.keys * c.swells.length * 3) };
}

/** What is seen of somebody: without what is covered entirely, and of hair under a hat only what is `below` its edge. `worn`: ids of pieces, the body among them. `always`: which of them are drawn even so. */
export function shownOf(index: ArtIndex, worn: readonly string[], always: readonly number[] = []): { /** Which of them. */ at: number; id: string; below: number }[] {
  const on = worn.flatMap((id) => index.pieces[id] ?? []), hidden = new Set(on.flatMap((p) => p.hides)), out: { at: number; id: string; below: number }[] = [];
  for (const [at, id] of worn.entries()) {
    const p = index.pieces[id]; if (!p || (!always.includes(at) && (p.kind === 'body' || p.kind === 'head') && p.region !== undefined && hidden.has(p.region))) continue;
    // Beards and hair are both hair to whoever makes them, but a hat hides only one of them.
    const beard = /beard/.test(id), what = beard ? 'beard' : 'hair', flat = p.forms?.hat !== undefined && on.some((q) => q.flat), cape = on.some((q) => q.over) ? (flat ? p.forms?.both : p.forms?.cape) : undefined;
    const over = p.kind === 'hair' && hidden.has(what) ? on.filter((q) => q.hides.includes(what) && !(q.flat && flat)).map((q) => q.brim ?? -Infinity) : [];
    out.push({ at, id: cape ?? (flat ? p.forms!.hat! : p.forms?.bald && !on.some((q) => q.kind === 'hair' && q !== p && q.forms) ? p.forms.bald : id), below: Math.min(Infinity, ...over) });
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
