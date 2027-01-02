import { cos, hypot, pow, sin, sq } from '../exact.ts';
import { mulberry32 } from '../rng.ts';
import type { ScatterKind, ScatterProp } from '../frontier/layout.ts';
import { CELL_M, type BiomeId, type BiomeMix, type Land, type RegionId } from './api.ts';
import { FARMED } from './fields.ts';
import { growthDef, growthOf, type GrowthOdds, type SetId } from './growth.ts';

/**
 * Plants one cell. Everything hangs on a lattice that runs through the whole continent, so a cell can
 * be asked for alone, in any order, and its trees still keep their distance from those next door:
 * whoever has the better dice stays, and both cells come to the same verdict.
 */
export type GrowthLand = Pick<Land, 'height' | 'water' | 'biomes' | 'road'> & Partial<Pick<Land, 'field' | 'sampleGrid' | 'region'>>;
/** False where somebody else needs the ground: a town, a camp, a dungeon's door. */
export type ClearAt = (x: number, z: number, r: number) => boolean;

/** Metres between two points of the lattice; each is shaken by up to half of it. */
const STEP = 4;
/** Nothing keeps a greater distance than this, or a cell would have to look further than its neighbours. */
const REACH = 12, ROUNDS = 3;
/** Which way the wind blows trees that lean: towards the east, a little south. */
export const LEE = -0.18;

const hash = (x: number, z: number, salt: number): number => {
  let h = Math.imul(x | 0, 0x1f1f1f1f) ^ Math.imul(z | 0, 0x2c1b3c6d) ^ Math.imul(salt, 0x297a2d39);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
/** 0..1, always the same for the same three numbers. */
export const roll = (x: number, z: number, salt: number): number => hash(x, z, salt) / 4294967296;
const ease = (t: number): number => t * t * (3 - 2 * t);
const smooth = (a: number, b: number, v: number): number => ease(Math.max(0, Math.min(1, (v - a) / (b - a))));
/** Soft patches, 0..1, about `size` metres across. */
export function patches(x: number, z: number, size: number, salt: number): number {
  const X = x / size, Z = z / size, i = Math.floor(X), k = Math.floor(Z), u = ease(X - i), v = ease(Z - k), a = roll(i, k, salt), b = roll(i + 1, k, salt), c = roll(i, k + 1, salt), d = roll(i + 1, k + 1, salt);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const mix: BiomeMix = { a: 'meadow', b: 'meadow', c: 'meadow', wa: 1, wb: 0, wc: 0 };
/** One of the countries that share this point, by its share. So they grow into each other tree by tree. */
export function biomeByDice(land: Pick<Land, 'biomes'>, x: number, z: number, dice: number): BiomeId {
  land.biomes(x, z, mix);
  return dice < mix.wa ? mix.a : dice < mix.wa + mix.wb ? mix.b : mix.c;
}

export function pickKind(kinds: readonly GrowthOdds[], dice: number): GrowthOdds {
  let sum = 0;
  for (const k of kinds) sum += k[1];
  let q = dice * sum;
  for (const k of kinds) { if (q < k[1]) return k; q -= k[1]; }
  return kinds[kinds.length - 1]!;
}

const slopeAt = (land: GrowthLand, x: number, z: number): number => hypot(land.height(x + 1.6, z) - land.height(x - 1.6, z), land.height(x, z + 1.6) - land.height(x, z - 1.6)) / 3.2;
/** May this stand here at all? */
export function canStand(land: GrowthLand, kind: ScatterKind, x: number, z: number, s: number): boolean {
  const d = growthDef(kind), w = land.water(x, z), depth = w ? w.depth : 0;
  // What stands in water alone (stacks, coral) asks for a depth above zero, and dry land has none.
  if (w?.kind === 'lava' || depth < (d.wet?.[0] ?? 0) || depth > (d.wet ? d.wet[1] * s : 0.05)) return false;
  // Nothing takes hold on a ledge in the middle of a wall either.
  return land.road(x, z) > d.r * s + 1.2 && slopeAt(land, x, z) <= d.slope && hypot(land.height(x + 5, z) - land.height(x - 5, z), land.height(x, z + 5) - land.height(x, z - 5)) <= 12;
}

// ── Where trees gather ───────────────────────────────────────────────────────────

/** Open country, where trees keep to the folds of the land and fallen rocks to the foot of what they fell from: 0 not at all … 1 nearly always. Its backs are bare, for grass and sheep and sand. */
const FOLDED: Partial<Record<BiomeId, number>> = { valemead: 0.8, greatglade: 0.7, sheepdown: 1, chalkdown: 1, moorheath: 0.6, silvergrass: 0.9, meadow: 0.8, downs: 1, steppe: 0.9, heath: 0.6, alpine: 0.5, savanna: 0.5, tundra: 0.6, scrub: 0.4, dunes: 0.8, mesa: 1, badlands: 0.9, rift: 0.5 };
/** How many times the usual number of trees stands here: 0 in the open, about 2 in the thick of a copse. `fold`: 0 on a ridge, 1 in a hollow. */
export function groveAt(biome: BiomeId, x: number, z: number, fold: number, region?: RegionId | null): number {
  const g = growthOf(biome, region), k = FOLDED[biome] ?? 0, p = patches(x, z, g.groveM, 11) * 0.7 + 0.3 * patches(x, z, g.groveM * 0.31, 12);
  // Groves with open ground between, and as many trees over all as if they stood evenly.
  if (!k) return 1 - g.grove + g.grove * 2 * smooth(0.36, 0.64, p);
  return (1 - g.grove) * 0.3 + g.grove * 2.8 * smooth(0.46, 0.60, p * (1 - 0.5 * k) + fold * 0.5 * k);
}
/** Where it is the other way round: in the fen trees want firm ground under them. They stand on the islands and in rows on the banks, and one looks over the reed from one to the next. */
const ON_FIRM: Partial<Record<RegionId, BiomeId>> = { sallowfen: 'marsh' };
export const standsFirm = (biome: BiomeId, region: RegionId | null | undefined): boolean => !!region && ON_FIRM[region] === biome;
/** Like groveAt, for such ground: a flat has a few trees here and there, a rise of a man's height is a copse. */
export const copseAt = (x: number, z: number, fold: number): number => 0.1 + 2.3 * smooth(0.53, 0.67, (patches(x, z, 50, 11) * 0.7 + 0.3 * patches(x, z, 17, 12)) * 0.45 + (1 - fold) * 0.55);
/** Metres between the points whose heights tell a fold from a ridge, and how much deeper than those around it a full hollow lies. */
export const FOLD_M = 32, FOLD_DEEP = 5;
export const foldOf = (here: number, a: number, b: number, c: number, d: number): number => Math.max(0, Math.min(1, 0.5 + ((a + b + c + d) / 4 - here) / FOLD_DEEP));
/** Ground beside a wall is no fold, however much stands over it: there it stays open, or nobody would see the wall. The same five heights are asked. */
export const wallBy = (here: number, a: number, b: number, c: number, d: number): boolean => Math.abs(a - here) > 11 || Math.abs(b - here) > 11 || Math.abs(c - here) > 11 || Math.abs(d - here) > 11;
/** What is left of the trees beside a wall, in the countries whose walls are what one goes there to see. */
const BY_WALL: Partial<Record<BiomeId, number>> = { downs: 0.1, oldgrowth: 0.3 };
/** And in Dawnreach whatever the ground: her edges stand in fields and meadows, as they do in half the world, so there the country says it and not the ground. */
const BY_WALL_IN: Partial<Record<RegionId, number>> = { dawnreach: 0.15 };
const thinned = (biome: BiomeId, region: RegionId | null | undefined): number | undefined => (region ? BY_WALL_IN[region] : undefined) ?? BY_WALL[biome];
export const openedAt = (biome: BiomeId, wall: boolean, region?: RegionId | null): number => (wall ? thinned(biome, region) ?? 1 : 1);
/** Metres from its trunk within which a tree there may have no wall: none hangs over an edge, none stands half in it. */
const LIP = 9, LIP_HIGH = 5.5;
const onALip = (land: GrowthLand, x: number, z: number): boolean => {
  const h = land.height(x, z);
  for (const [a, b] of [[LIP, 0], [-LIP, 0], [0, LIP], [0, -LIP], [LIP * 0.7, LIP * 0.7], [-LIP * 0.7, LIP * 0.7], [LIP * 0.7, -LIP * 0.7], [-LIP * 0.7, -LIP * 0.7]] as const) if (Math.abs(land.height(x + a, z + b) - h) > LIP_HIGH) return true;
  return false;
};
interface Folds { fold(x: number, z: number): number; wall(x: number, z: number): boolean }
/** Folds and walls round one cell, worked out when the first tree asks. */
function foldsRound(land: GrowthLand, cx: number, cz: number): Folds {
  const margin = REACH * ROUNDS, i0 = Math.floor((cx * CELL_M - margin) / FOLD_M) - 1, j0 = Math.floor((cz * CELL_M - margin) / FOLD_M) - 1, n = Math.ceil((CELL_M + 2 * margin) / FOLD_M) + 4;
  let h: Float32Array | null = null;
  const lay = (): Float32Array => {
    if (h) return h;
    h = new Float32Array(n * n); if (land.sampleGrid) land.sampleGrid(i0 * FOLD_M, j0 * FOLD_M, FOLD_M, n, { height: h }); else for (let o = 0; o < h.length; o++) h[o] = land.height((i0 + (o % n)) * FOLD_M, (j0 + Math.floor(o / n)) * FOLD_M);
    return h;
  };
  const at = (g: Float32Array, i: number, j: number): number => { const o = (j - j0) * n + i - i0; return foldOf(g[o]!, g[o - 1]!, g[o + 1]!, g[o - n]!, g[o + n]!); };
  return {
    fold(x, z) {
      const g = lay(), X = x / FOLD_M, Z = z / FOLD_M, i = Math.floor(X), j = Math.floor(Z), u = X - i, v = Z - j;
      return (at(g, i, j) * (1 - u) + at(g, i + 1, j) * u) * (1 - v) + (at(g, i, j + 1) * (1 - u) + at(g, i + 1, j + 1) * u) * v;
    },
    wall(x, z) {
      const g = lay(), i = Math.floor(x / FOLD_M), j = Math.floor(z / FOLD_M);
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const o = (j + b - j0) * n + i + a - i0; if (wallBy(g[o]!, g[o - 1]!, g[o + 1]!, g[o - n]!, g[o + n]!)) return true; }
      return false;
    },
  };
}
/** What stands in a hedge, how near the line, and the odds of one per point of the lattice there and out in the field. */
const HEDGEROW: readonly GrowthOdds[] = [['hawthorn', 0.6, 0.7, 1.15], ['fieldelm', 0.27, 0.8, 1.15], ['appletree', 0.13, 0.9, 1.1]];
/** And at the foot of a wall and on top of it: a thorn here and there, and what has come down. */
const THORNS: readonly GrowthOdds[] = [['hawthorn', 0.62, 0.7, 1.05], ['boulder', 0.38, 0.5, 1.2]];
/** In the old wood no thorn finds light: there lie blocks and trunks, and one of the great trees stands between. */
const FALLEN: readonly GrowthOdds[] = [['boulder', 0.4, 0.8, 1.6], ['log', 0.24, 0.9, 1.4], ['stump', 0.16, 0.8, 1.2], ['mossoak', 0.2, 0.85, 1.1]];
export const HEDGE_M = 3;
const IN_HEDGE = 0.2, IN_FIELD = 0.0015;

interface Seed { ix: number; iz: number; x: number; z: number; kind: ScatterKind; s: number; gap: number; dice: number; /** 0 undecided, 1 stays, 2 goes. */ state: 0 | 1 | 2 }

/** Share of lattice points that try, so that about `per` are left once they have crowded each other out. */
const tries = (per: number): number => { const k = per / sq(CELL_M / STEP); return Math.min(0.98, k * (1.1 + 7 * k)); };

function seedAt(land: GrowthLand, ix: number, iz: number, clear: ClearAt | undefined, sets: readonly PlacedSet[], folds: Folds): Seed | null {
  const x = (ix + 0.5 + (roll(ix, iz, 1) - 0.5) * 0.98) * STEP, z = (iz + 0.5 + (roll(ix, iz, 2) - 0.5) * 0.98) * STEP, biome = biomeByDice(land, x, z, roll(ix, iz, 3)), region = land.region?.(x, z), g = growthOf(biome, region);
  // Where people farm, the ground is kept clear, and what is left stands in the hedges.
  const farm = FARMED.has(biome) ? land.field?.(x, z) ?? null : null;
  const walls = thinned(biome, region) !== undefined, wall = walls && !farm && folds.wall(x, z), firm = standsFirm(biome, region);
  if (roll(ix, iz, 4) > (farm ? (farm.edge < HEDGE_M ? IN_HEDGE : IN_FIELD) : tries(g.per * (firm ? copseAt(x, z, folds.fold(x, z)) : groveAt(biome, x, z, FOLDED[biome] ? folds.fold(x, z) : 0, region)) * openedAt(biome, wall, region)))) return null;
  const [kind, , lo = 0.85, hi = 1.2] = pickKind(farm ? HEDGEROW : wall ? (biome === 'oldgrowth' ? FALLEN : THORNS) : g.kinds, roll(ix, iz, 5)), s = lo + (hi - lo) * pow(roll(ix, iz, 6), 1.3), d = growthDef(kind);
  if (sets.some((q) => sq(q.x - x) + sq(q.z - z) < sq(q.r + d.r * s)) || !canStand(land, kind, x, z, s) || (clear && !clear(x, z, d.r * s)) || (walls && d.h * s > 3 && onALip(land, x, z))) return null;
  return { ix, iz, x, z, kind, s, gap: d.gap * (0.6 + 0.4 * s), dice: roll(ix, iz, 7), state: 0 };
}

const prop = (kind: ScatterKind, x: number, z: number, s: number, yaw: number, seed: number): ScatterProp => { const d = growthDef(kind); return { kind, x, z, r: d.r * s, h: d.h * s, s, yaw: d.wind ? LEE + (yaw - Math.PI) * 0.11 : yaw, seed }; };

export function growCell(land: GrowthLand, cx: number, cz: number, clear?: ClearAt): ScatterProp[] {
  const n = CELL_M / STEP, wide = Math.ceil((REACH * ROUNDS) / STEP), W = n + 2 * wide, x0 = cx * n - wide, z0 = cz * n - wide, grid = new Array<Seed | null>(W * W), all: Seed[] = [], sets = setsNear(land, (cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M, CELL_M / 2 + REACH * ROUNDS, clear), fold = foldsRound(land, cx, cz);
  for (let k = 0; k < W; k++) for (let i = 0; i < W; i++) { const q = seedAt(land, x0 + i, z0 + k, clear, sets, fold); grid[k * W + i] = q; if (q) all.push(q); }
  const near = Math.ceil(REACH / STEP) + 1, next: (0 | 1 | 2)[] = new Array<0 | 1 | 2>(all.length);
  for (let round = 0; round < ROUNDS; round++) {
    all.forEach((q, j) => {
      next[j] = q.state;
      if (q.state) return;
      let first = true;
      const gi = q.ix - x0, gk = q.iz - z0;
      for (let k = Math.max(0, gk - near); k <= Math.min(W - 1, gk + near); k++) for (let i = Math.max(0, gi - near); i <= Math.min(W - 1, gi + near); i++) {
        const o = grid[k * W + i];
        if (!o || o === q || o.state === 2 || sq(o.x - q.x) + sq(o.z - q.z) >= sq(Math.min(REACH, (o.gap + q.gap) / 2))) continue;
        if (o.state === 1) { next[j] = 2; return; }
        if (o.dice > q.dice) first = false;
      }
      if (first) next[j] = 1;
    });
    all.forEach((q, j) => { q.state = next[j]!; });
  }
  const out: ScatterProp[] = [], here = (x: number, z: number) => Math.floor(x / CELL_M) === cx && Math.floor(z / CELL_M) === cz;
  for (const q of all) if (q.state === 1 && here(q.x, q.z)) out.push(prop(q.kind, q.x, q.z, q.s, roll(q.ix, q.iz, 8) * Math.PI * 2, hash(q.ix, q.iz, 9)));
  for (const q of sets) for (const p of q.parts) if (here(p.x, p.z) && canStand(land, p.kind, p.x, p.z, p.s)) out.push(p);
  return out;
}

// ── Things that belong together ──────────────────────────────────────────────────

type Piece = readonly [kind: ScatterKind, dx: number, dz: number, yaw: number, s: number];
export const GROWTH_SETS: Readonly<Record<SetId, { /** Metres it takes up. */ r: number; lay(r: () => number): Piece[] }>> = {
  // It lies as it fell: the skull, a bent neck, a cage of ribs one can walk through, and the tail.
  dragon: { r: 27, lay(r) {
    const out: Piece[] = [], bend = (r() - 0.5) * 0.9, big = 0.9 + r() * 0.35, at = (t: number): readonly [number, number, number] => { const a = bend * t * t * Math.sign(t); return [sin(a) * 23 * Math.abs(t) * Math.sign(t), cos(a) * 23 * t, a]; };
    const [sx, sz, sa] = at(0.98); out.push(['dragonskull', sx, sz, sa + (r() - 0.5) * 0.7, big]);
    for (const t of [0.5, 0.63, 0.76]) { const [x, z, a] = at(t); out.push(['vertebra', x, z, a, 1.25 * big - Math.abs(t) * 0.3]); }
    for (let i = 0; i < 6; i++) { const t = 0.34 - i * 0.125, [x, z, a] = at(t), swell = 1 - sq((i - 2.2) / 4.6), w = 4.7 * big * (0.72 + 0.28 * swell); for (const side of [-1, 1]) if (r() > 0.13) out.push(['dragonrib', x + cos(a) * w * side, z - sin(a) * w * side, a - (side * Math.PI) / 2, big * (0.66 + 0.42 * swell)]); }
    for (let i = 0; i < 6; i++) { const [x, z, a] = at(-0.42 - i * 0.1); out.push(['vertebra', x, z, a, (1.15 - i * 0.13) * big]); }
    return out;
  } },
  stonering: { r: 11, lay(r) {
    const n = 7 + Math.floor(r() * 5), R = 5.6 + r() * 3, out: Piece[] = [];
    for (let i = 0; i < n; i++) if (r() > 0.14) { const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.12, q = R * (0.95 + r() * 0.1); out.push(['menhir', sin(a) * q, cos(a) * q * 0.86, a, 0.72 + r() * 0.42]); }
    if (r() < 0.5) out.push(['menhir', (r() - 0.5) * 1.6, (r() - 0.5) * 1.6, r() * 6.28, 1.25]);
    return out;
  } },
  avenue: { r: 26, lay(r) {
    const out: Piece[] = [], bow = (r() - 0.5) * 9, turn = r() * Math.PI, c = cos(turn), s = sin(turn);
    for (let i = 0; i < 8; i++) for (const side of [-1, 1]) if (r() > 0.18) { const t = i / 7 - 0.5, x = side * 2.6 + bow * t * t * 2, z = t * 46; out.push(['menhir', x * c + z * s, z * c - x * s, turn + (r() - 0.5) * 0.4, 0.6 + r() * 0.4]); }
    return out;
  } },
  mammoths: { r: 12, lay(r) {
    const out: Piece[] = [];
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), d = 2.5 + r() * 6, x = sin(a) * d, z = cos(a) * d, y = r() * 6.28; out.push(['tusk', x, z, y, 0.9 + r() * 0.4]); if (r() < 0.7) out.push(['tusk', x + cos(y) * 1.8, z - sin(y) * 1.8, y + 0.4, 0.9 + r() * 0.4]); if (r() < 0.6) out.push(['vertebra', x - sin(y) * 2.8, z - cos(y) * 2.8, y + 1, 0.55 + r() * 0.2]); }
    return out;
  } },
  // A splinter of the deep, and what it threw up around itself.
  rampart: { r: 15, lay(r) {
    const out: Piece[] = [['crystal', 0, 0, r() * 6.28, 1.9]], n = 6, a0 = r() * 6.28;
    for (let i = 0; i < n; i++) if (i !== 2) { const a = a0 + (i / n) * Math.PI * 2, d = 10 + r() * 3; out.push([i % 3 ? 'riftrock' : 'basalt', sin(a) * d, cos(a) * d, r() * 6.28, 0.8 + r() * 0.6]); }
    return out;
  } },
};

interface PlacedSet { x: number; z: number; r: number; parts: ScatterProp[] }
const SET_M = 192;
/** All sets that reach into this circle. */
function setsNear(land: GrowthLand, x: number, z: number, r: number, clear?: ClearAt): PlacedSet[] {
  const out: PlacedSet[] = [], far = r * Math.SQRT2 + 30;
  for (let k = Math.floor((z - far) / SET_M); k <= Math.floor((z + far) / SET_M); k++) for (let i = Math.floor((x - far) / SET_M); i <= Math.floor((x + far) / SET_M); i++) {
    // Well inside its square, so that two of them never meet.
    const sx = (i + 0.25 + 0.5 * roll(i, k, 21)) * SET_M, sz = (k + 0.25 + 0.5 * roll(i, k, 22)) * SET_M, odds = growthOf(biomeByDice(land, sx, sz, 0), land.region?.(sx, sz)).sets;
    if (!odds) continue;
    let q = roll(i, k, 23), id: SetId | null = null;
    for (const [s, w] of odds) { if (q < w) { id = s; break; } q -= w; }
    if (!id || land.water(sx, sz) || land.road(sx, sz) < GROWTH_SETS[id].r * 0.6 || slopeAt(land, sx, sz) > 0.35 || (clear && !clear(sx, sz, GROWTH_SETS[id].r))) continue;
    const rnd = mulberry32(hash(i, k, 24)), turn = roll(i, k, 25) * Math.PI * 2, c = cos(turn), s = sin(turn);
    out.push({ x: sx, z: sz, r: GROWTH_SETS[id].r, parts: GROWTH_SETS[id].lay(rnd).map(([kind, dx, dz, yaw, size]) => prop(kind, sx + dx * c + dz * s, sz + dz * c - dx * s, size, yaw + turn, Math.floor(rnd() * 1e9))) });
  }
  return out;
}
