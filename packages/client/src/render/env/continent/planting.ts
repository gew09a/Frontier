import { BIOME_GROWTH, CELL_M, FARMED, FOLD_M, copseAt, foldOf, groveAt, growthAfar, growthDef, growthOf, newBiomeMix, openedAt, ownAfar, standsFirm, wallBy, type BiomeGrowth, type BiomeId, type Land, type RegionId, type ScatterKind, type ScatterProp } from '@frontier/shared';
import { formOf } from '../kit/grown/table.ts';

/**
 * Which cards stand where: squares of single trees near the player, squares of groves further out, as
 * plain numbers. No graphics library in here, a worker does it.
 */
/** Side of a square of the inner and the outer ring, metres. */
export const NEAR_M = 256, FAR_M = 1024;
/** So many squares either way have a picture of the shade under their trees; then they begin again. Nobody may look so far that he sees one twice. */
export const UNDER_N = 16;
/** Points along a square in the picture of what lies in the shade. */
export const SHADE_N = 192;
/** Metres between two groves, before they are shaken. */
export const GROVE_STEP = 21;
export const NEAR_ROOM = 1400, FAR_ROOM = Math.ceil(FAR_M / GROVE_STEP + 1) ** 2;

/** What a card shows: a kind and its look, or the grove of a country. */
export type Subject = { kind: ScatterKind; variant: number } | { grove: BiomeId; /** Of a country that has other trees on such ground than the rest. */ of?: RegionId };
export interface Planted {
  /** Foot of the tree and its scale, four numbers each. */
  at: Float32Array;
  /** Index in `subjects`, dice, brightness, and from how many metres on it is seen (in fours). */
  what: Uint8Array;
  /** Groves only: the height there as the ground is drawn further off, on squares of 32 and of 64 metres. `at` has the one of 16. */
  foot: Float32Array;
  /** Single trees only: how dark it is on the ground under them, SHADE_N points a side. Real shadows end where the player's surroundings do. */
  shade: Uint8Array;
  count: number; lo: number; hi: number;
  subjects: Subject[];
}
export const newPlanted = (far: boolean): Planted => ({ at: new Float32Array((far ? FAR_ROOM : NEAR_ROOM) * 4), what: new Uint8Array((far ? FAR_ROOM : NEAR_ROOM) * 4), foot: new Float32Array(far ? FAR_ROOM * 2 : 2), shade: new Uint8Array(far ? 1 : SHADE_N * SHADE_N), count: 0, lo: 0, hi: 0, subjects: [] });

/** The furthest at which any tree is still a model. */
export const MODELS_M = 168;
/** From how many metres on this is a card, in whole fours. 0: too low for one, it is simply gone by then. Every tree has its own distance, or one would walk through a wood with a ring round it in which all of them are changing. */
export const cardFrom = (p: Pick<ScatterProp, 'h' | 'seed'>): number => { const far = p.h > 17 ? 152 : p.h > 9 ? 124 : p.h > 5 ? 104 : p.h > 3 ? 92 : 0; return Math.round((far * (0.9 + 0.2 * (((p.seed >>> 4) & 63) / 63))) / 4) * 4; };
/** Looks per kind that are painted: at this distance nobody tells three of them apart. */
export const LOOKS = 2;

/** Trees that make up the look of a country from afar, with their odds and usual size. */
export const treesOf = (b: BiomeId, of?: RegionId): readonly (readonly [ScatterKind, number, number])[] => growthAfar(b, of).kinds.filter(([k]) => growthDef(k).h > 5.5).map(([k, w, lo = 0.85, hi = 1.2]) => [k, w * Math.min(1, growthDef(k).h / 14), (lo + hi) / 2]);
/** Share of what grows somewhere that is a tree, and no stump or stone. `own`: kinds a country has for itself, bent and small, go by the size they have there. */
const shares = new Map<BiomeGrowth, number>();
function woodShare(g: BiomeGrowth, own: boolean): number {
  let s = shares.get(g);
  if (s === undefined) { let tall = 0, all = 0; for (const [k, w, lo = 1, hi = 1] of g.kinds) { all += w; if (growthDef(k).h * (own ? (lo + hi) / 2 : 1) > 5.5) tall += w; } shares.set(g, (s = tall / all)); }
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

export type PlantLand = Pick<Land, 'height' | 'water' | 'biomes' | 'road'> & Partial<Pick<Land, 'sampleGrid' | 'field' | 'region'>>;
export type TreesOf = (cx: number, cz: number) => readonly ScatterProp[];

/** Every tree of a square of 256 m. */
export function* plantNear(land: PlantLand, trees: TreesOf, i: number, j: number, out: Planted): Generator<number, Planted, void> {
  begin(out);
  const per = NEAR_M / CELL_M, known = new Map<string, number>();
  for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) {
    for (const p of trees(i * per + a, j * per + b)) {
      const from = cardFrom(p);
      if (!from || out.count >= NEAR_ROOM) continue;
      const variant = formOf(p.kind, p.s, p.seed, p.seed % LOOKS), key = `${p.kind}:${variant}`;
      let s = known.get(key);
      if (s === undefined) { s = out.subjects.push({ kind: p.kind, variant }) - 1; known.set(key, s); }
      put(out, p.x, heightFor(land, p.x, p.z) - 0.12, p.z, p.s, p.h, s, p.seed & 255, 176 + ((p.seed >> 8) % 48), from);
    }
    yield 0;
  }
  // Under every tree, and under those next door whose crowns reach over.
  const { shade } = out, m = NEAR_M / SHADE_N, x0 = i * NEAR_M, z0 = j * NEAR_M;
  shade.fill(0);
  for (let b = -1; b <= per; b++) {
    for (let a = -1; a <= per; a++) for (const p of trees(i * per + a, j * per + b)) {
      if (p.h < 3) continue;
      const r = Math.min(10, 1.4 + p.h * 0.24), u = (p.x - x0) / m - 0.5, v = (p.z - z0) / m - 0.5, w = r / m, dark = p.h > 9 ? 235 : 190;
      for (let q = Math.max(0, Math.ceil(v - w)); q <= Math.min(SHADE_N - 1, Math.floor(v + w)); q++) for (let t = Math.max(0, Math.ceil(u - w)); t <= Math.min(SHADE_N - 1, Math.floor(u + w)); t++) {
        const d = ((t - u) ** 2 + (q - v) ** 2) / (w * w), o = q * SHADE_N + t;
        // Two crowns over one spot: darker than under either, never black.
        if (d < 1) shade[o] = 255 - ((255 - shade[o]!) * (255 - dark * (1 - d) ** 1.5)) / 255;
      }
    }
    yield 0;
  }
  yield* hedges(land, x0, z0, m, shade);
  return out;
}
/** Hedges as dark lines, for whoever looks down on the fields. Close by they are bushes (hedges.ts). */
const COARSE = 16;
const farmed = newBiomeMix();
export const isFarmed = (land: PlantLand, x: number, z: number): boolean => { land.biomes(x, z, farmed); return FARMED.has(farmed.a) && farmed.wa > 0.55; };
function* hedges(land: PlantLand, x0: number, z0: number, m: number, shade: Uint8Array): Generator<number, void, void> {
  const { field } = land, step = NEAR_M / COARSE, per = SHADE_N / COARSE;
  if (!field) return;
  for (let j = 0; j < COARSE; j++) {
    for (let i = 0; i < COARSE; i++) {
      if (!field(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step) || !isFarmed(land, x0 + (i + 0.5) * step, z0 + (j + 0.5) * step)) continue;
      for (let q = j * per; q < (j + 1) * per; q++) for (let t = i * per; t < (i + 1) * per; t++) {
        const f = field(x0 + (t + 0.5) * m, z0 + (q + 0.5) * m), o = q * SHADE_N + t;
        if (f && f.edge < HEDGE_WIDE) shade[o] = Math.max(shade[o]!, 235 * Math.min(1, 1.5 * (1 - f.edge / HEDGE_WIDE)));
      }
    }
    yield 0;
  }
}
const HEDGE_WIDE = 2.1;

/** Points of the grid under a square of groves, and metres between them: the finest one it is ever seen on. */
const LAID = 16, LAID_N = FAR_M / LAID + 1;
/** The height of the triangle that is drawn at (u, v), metres from the corner of the square, on every k-th point of the grid. */
function groundAt(laid: Float32Array, u: number, v: number, k: number): number {
  const cell = LAID * k, c = Math.min(Math.floor(u / cell), (LAID_N - 1) / k - 1), r = Math.min(Math.floor(v / cell), (LAID_N - 1) / k - 1), fx = u / cell - c, fz = v / cell - r, o = (r * LAID_N + c) * k;
  const a = laid[o]!, b = laid[o + k]!, d = laid[o + LAID_N * k]!, e = laid[o + (LAID_N + 1) * k]!;
  return fx >= fz ? a + (b - a) * fx + (e - b) * fz : a + (e - d) * fx + (d - a) * fz;
}
const foot = { height: new Float32Array(1) };
/**
 * The height of the land at one point, for everything that is looked at from afar. The walked ground (`height`)
 * is kept in tiles, and asking for one lays all of it down: a millisecond for a tree nobody stands beside.
 */
export function heightFor(land: Pick<Land, 'height'> & Partial<Pick<Land, 'sampleGrid'>>, x: number, z: number): number {
  if (!land.sampleGrid) return land.height(x, z);
  land.sampleGrid(x, z, 4.001, 1, foot);
  return foot.height[0]!;
}
const spot = { height: new Float32Array(1), waterLevel: new Float32Array(1), waterKind: new Uint8Array(1) };
/** Metres of water there. Asked of the grid, one point at a time: the walked ground would lay down a whole tile for every one of them. */
function deepAt(land: PlantLand, x: number, z: number): number {
  if (!land.sampleGrid) return land.water(x, z)?.depth ?? 0;
  land.sampleGrid(x, z, LAID, 1, spot);
  return spot.waterKind[0] ? spot.waterLevel[0]! - spot.height[0]! : 0;
}
/** Groves of a square of a kilometre, dealt out by how wooded the country is. */
export function* plantFar(land: PlantLand, i: number, j: number, out: Planted): Generator<number, Planted, void> {
  begin(out);
  const mix = newBiomeMix(), known = new Map<string, number>(), i0 = Math.floor((i * FAR_M) / GROVE_STEP), j0 = Math.floor((j * FAR_M) / GROVE_STEP), per = Math.ceil(FAR_M / GROVE_STEP), x0 = i * FAR_M, z0 = j * FAR_M;
  const laid = new Float32Array(LAID_N * LAID_N);
  if (land.sampleGrid) land.sampleGrid(x0, z0, LAID, LAID_N, { height: laid }); else for (let o = 0; o < laid.length; o++) laid[o] = land.height(x0 + (o % LAID_N) * LAID, z0 + Math.floor(o / LAID_N) * LAID);
  yield 0;
  for (let b = 0; b <= per; b++) {
    for (let a = 0; a <= per; a++) {
      const ix = i0 + a, iz = j0 + b, h = hash(ix, iz), x = (ix + 0.5 + ((h & 255) / 255 - 0.5) * 0.9) * GROVE_STEP, z = (iz + 0.5 + (((h >> 8) & 255) / 255 - 0.5) * 0.9) * GROVE_STEP;
      if (x < i * FAR_M || z < j * FAR_M || x >= (i + 1) * FAR_M || z >= (j + 1) * FAR_M || out.count >= FAR_ROOM) continue;
      land.biomes(x, z, mix);
      const dice = ((h >> 16) & 255) / 255, biome = dice < mix.wa ? mix.a : dice < mix.wa + mix.wb ? mix.b : mix.c, region = land.region?.(x, z), g = growthOf(biome, region);
      // The same groves and clearings as up close. A full wood has about 45 trees on a cell, and a grove here stands for five or six.
      const u = x - x0, v = z - z0, at = (a: number, b: number): number => groundAt(laid, Math.max(0, Math.min(FAR_M, u + a)), Math.max(0, Math.min(FAR_M, v + b)), 1);
      const lie = [at(0, 0), at(-FOLD_M, 0), at(FOLD_M, 0), at(0, -FOLD_M), at(0, FOLD_M)] as const, open = (standsFirm(biome, region) ? copseAt(x, z, foldOf(...lie)) : groveAt(biome, x, z, foldOf(...lie), region)) * openedAt(biome, wallBy(...lie), region), farm = FARMED.has(biome) ? land.field?.(x, z) ?? null : null;
      // In farmland a grove is a piece of hedge with its trees, and there are few of them.
      const full = farm ? (farm.edge < 9 ? 0.22 : 0) : Math.min(1, (g.per * open * woodShare(g, g !== BIOME_GROWTH[biome])) / 34);
      if (((h >> 24) & 255) / 255 > full) continue; const of = ownAfar(biome, region); if (!treesOf(biome, of).length || land.road(x, z) < 9) continue;
      if (deepAt(land, x, z) > 0.9) continue;
      const key = of ? `${biome} ${of}` : biome; let s = known.get(key);
      if (s === undefined) { s = out.subjects.push(of ? { grove: biome, of } : { grove: biome }) - 1; known.set(key, s); }
      const y = groundAt(laid, u, v, 1), n = out.count * 2;
      // A grove is as wide as a house is long: on a slope its lower half would hang in the air.
      const slope = Math.hypot(groundAt(laid, Math.min(FAR_M, u + 8), v, 1) - groundAt(laid, Math.max(0, u - 8), v, 1), groundAt(laid, u, Math.min(FAR_M, v + 8), 1) - groundAt(laid, u, Math.max(0, v - 8), 1)) / 16, sink = 1.2 + Math.min(6, slope * 8);
      out.foot[n] = groundAt(laid, u, v, 2) - sink; out.foot[n + 1] = groundAt(laid, u, v, 4) - sink;
      put(out, x, y - sink, z, 0.92 + 0.3 * dice, 40, s, (h >> 5) & 255, 172 + ((h >> 3) % 56), 0);
    }
    yield 0;
  }
  return out;
}
