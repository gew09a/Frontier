import { BIOME_GROWTH, CELL_M, growthDef, newBiomeMix, patches, type BiomeId, type Land, type ScatterKind, type ScatterProp } from '@frontier/shared';

/**
 * Which cards stand where: squares of single trees near the player, squares of groves further out, as
 * plain numbers. No graphics library in here, a worker does it.
 */
/** Side of a square of the inner and the outer ring, metres. */
export const NEAR_M = 256, FAR_M = 1024;
/** Metres between two groves, before they are shaken. */
export const GROVE_STEP = 21;
export const NEAR_ROOM = 1400, FAR_ROOM = Math.ceil(FAR_M / GROVE_STEP + 1) ** 2;

/** What a card shows: a kind and its look, or the grove of a country. */
export type Subject = { kind: ScatterKind; variant: number } | { grove: BiomeId };
export interface Planted {
  /** Foot of the tree and its scale, four numbers each. */
  at: Float32Array;
  /** Index in `subjects`, dice, brightness, and from how many metres on it is seen (in fours). */
  what: Uint8Array;
  count: number; lo: number; hi: number;
  subjects: Subject[];
}
export const newPlanted = (far: boolean): Planted => ({ at: new Float32Array((far ? FAR_ROOM : NEAR_ROOM) * 4), what: new Uint8Array((far ? FAR_ROOM : NEAR_ROOM) * 4), count: 0, lo: 0, hi: 0, subjects: [] });

/** From how many metres on this is a card, in whole fours. 0: too low for one, it is simply gone by then. */
export const cardFrom = (p: ScatterProp): number => (p.h > 17 ? 152 : p.h > 9 ? 124 : p.h > 5 ? 104 : p.h > 3 ? 92 : 0);
/** Looks per kind that are painted: at this distance nobody tells three of them apart. */
export const LOOKS = 2;

/** Trees that make up the look of a country from afar, with their odds and usual size. */
export const treesOf = (b: BiomeId): readonly (readonly [ScatterKind, number, number])[] => BIOME_GROWTH[b].kinds.filter(([k]) => growthDef(k).h > 5.5).map(([k, w, lo = 0.85, hi = 1.2]) => [k, w * Math.min(1, growthDef(k).h / 14), (lo + hi) / 2]);
/** Share of what grows somewhere that is a tree, and no stump or stone. */
const shares = new Map<BiomeId, number>();
function woodShare(b: BiomeId): number {
  let s = shares.get(b);
  if (s === undefined) { let tall = 0, all = 0; for (const [k, w] of BIOME_GROWTH[b].kinds) { all += w; if (growthDef(k).h > 5.5) tall += w; } shares.set(b, (s = tall / all)); }
  return s;
}
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, z: number): number => { let h = Math.imul(x | 0, 0x1f1f1f1f) ^ Math.imul(z | 0, 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };

function put(out: Planted, x: number, y: number, z: number, size: number, tall: number, subject: number, dice: number, shade: number, from: number): void {
  const n = out.count++ * 4;
  out.at[n] = x; out.at[n + 1] = y; out.at[n + 2] = z; out.at[n + 3] = size;
  out.what[n] = subject; out.what[n + 1] = dice; out.what[n + 2] = shade; out.what[n + 3] = from / 4;
  out.lo = Math.min(out.lo, y); out.hi = Math.max(out.hi, y + tall);
}
const begin = (out: Planted): void => { out.count = 0; out.lo = Infinity; out.hi = -Infinity; out.subjects.length = 0; };

export type PlantLand = Pick<Land, 'height' | 'water' | 'biomes' | 'road'>;
export type TreesOf = (cx: number, cz: number) => readonly ScatterProp[];

/** Every tree of a square of 256 m. */
export function* plantNear(land: PlantLand, trees: TreesOf, i: number, j: number, out: Planted): Generator<number, Planted, void> {
  begin(out);
  const per = NEAR_M / CELL_M, known = new Map<string, number>();
  for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) {
    for (const p of trees(i * per + a, j * per + b)) {
      const from = cardFrom(p);
      if (!from || out.count >= NEAR_ROOM) continue;
      const variant = p.seed % LOOKS, key = `${p.kind}:${variant}`;
      let s = known.get(key);
      if (s === undefined) { s = out.subjects.push({ kind: p.kind, variant }) - 1; known.set(key, s); }
      put(out, p.x, land.height(p.x, p.z) - 0.1, p.z, p.s, p.h, s, p.seed & 255, 176 + ((p.seed >> 8) % 48), from);
    }
    yield 0;
  }
  return out;
}

/** Groves of a square of a kilometre, dealt out by how wooded the country is. */
export function* plantFar(land: PlantLand, i: number, j: number, out: Planted): Generator<number, Planted, void> {
  begin(out);
  const mix = newBiomeMix(), known = new Map<BiomeId, number>(), i0 = Math.floor((i * FAR_M) / GROVE_STEP), j0 = Math.floor((j * FAR_M) / GROVE_STEP), per = Math.ceil(FAR_M / GROVE_STEP);
  for (let b = 0; b <= per; b++) {
    for (let a = 0; a <= per; a++) {
      const ix = i0 + a, iz = j0 + b, h = hash(ix, iz), x = (ix + 0.5 + ((h & 255) / 255 - 0.5) * 0.9) * GROVE_STEP, z = (iz + 0.5 + (((h >> 8) & 255) / 255 - 0.5) * 0.9) * GROVE_STEP;
      if (x < i * FAR_M || z < j * FAR_M || x >= (i + 1) * FAR_M || z >= (j + 1) * FAR_M || out.count >= FAR_ROOM) continue;
      land.biomes(x, z, mix);
      const dice = ((h >> 16) & 255) / 255, biome = dice < mix.wa ? mix.a : dice < mix.wa + mix.wb ? mix.b : mix.c, g = BIOME_GROWTH[biome];
      // The same groves and clearings as up close. A full wood has about 45 trees on a cell, and a grove here stands for five or six.
      const open = 1 - g.grove + g.grove * 2 * smooth(0.36, 0.64, patches(x, z, g.groveM, 11)), full = Math.min(1, (g.per * open * woodShare(biome)) / 34);
      if (((h >> 24) & 255) / 255 > full || !treesOf(biome).length || land.road(x, z) < 9) continue;
      const w = land.water(x, z);
      if (w && w.depth > 0.9) continue;
      let s = known.get(biome);
      if (s === undefined) { s = out.subjects.push({ grove: biome }) - 1; known.set(biome, s); }
      put(out, x, land.height(x, z) - 1.2, z, 0.92 + 0.3 * dice, 40, s, (h >> 5) & 255, 172 + ((h >> 3) % 56), 0);
    }
    yield 0;
  }
  return out;
}
