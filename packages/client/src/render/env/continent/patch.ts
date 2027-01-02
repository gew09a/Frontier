import * as THREE from 'three';
import { CELL_M, newBiomeMix, patches, regionAt, type BiomeId, type Land, type RegionId, type ScatterProp } from '@frontier/shared';
import { PAINTED } from '../../materials/look.ts';
import { drifted, landTone, OTHER } from '../../materials/way.ts';
import { noSoil, setSoil } from '../../materials/contact.ts';
import type { Steps } from '../../../steps.ts';
import { smoothstep } from '../noise.ts';
import { ACCENTS, BIOME_COVER, type CoverId, type CoverPart } from '../kit/biomes/index.ts';
import { CELL, ORIGIN, QUADS, SIDE, nodeId, sizeOf } from './grid.ts';
import { BANKS_M } from './build.ts';
import type { Terrain } from './terrain.ts';

/**
 * The ground a stone's throw around the player as a few small pictures, for what grows on it: how
 * high it is, its colour, and for every kind of plant how thick it stands here and in which colours.
 * Made anew every couple of dozen metres, behind the scenes, then swapped in.
 */
/** Corners along the side of the fine pictures, two metres apart; of the coarse ones, four metres apart. */
export const FINE = 113, COARSE = 57;
export const PATCH_M = (FINE - 1) * CELL;
/** The pictures are made again when the player is this far off their middle. */
const SHIFT = 22;

export const COVERS: readonly CoverId[] = [...new Set((Object.values(BIOME_COVER) as (readonly CoverPart[])[]).flatMap((l) => l.map((p) => p.id)))];
/** The most any country has of each: densities are shares of this. */
export const COVER_MOST: ReadonlyMap<CoverId, number> = new Map(COVERS.map((id) => [id, Math.max(...(Object.values(BIOME_COVER) as (readonly CoverPart[])[]).flatMap((l) => l.filter((p) => p.id === id).map((p) => p.n)))]));
/** Layers per kind: dark colour and density; light colour and share of the ground's; petals and depth of water. */
const PER = 3, LAYERS = COVERS.length * PER;

/** Flowers have the colour of the country they stand in. */
const PETALS = new Map((Object.entries(ACCENTS) as [RegionId, readonly string[]][]).map(([r, l]) => [r, l.map((c) => drifted(new THREE.Color(c), 'rest'))])), FLOWERS = PAINTED ? COVERS.indexOf('flowers') : -1;

const own_ = new THREE.Color();
/** What lies and stands along water: stones it has washed, and rushes where it is fresh and the country mild. Dark, light. */
const SHORE = { stones: { slot: COVERS.indexOf('pebbles'), dark: new THREE.Color('#6c685e'), light: new THREE.Color('#aca598') }, rushes: { slot: COVERS.indexOf('reeds'), dark: new THREE.Color('#58652f'), light: new THREE.Color('#a7a159') } };
const MILD: ReadonlySet<RegionId> = new Set<RegionId>(['hollowdown', 'sallowfen', 'elderwood', 'skerrow', 'dawnreach', 'highmarch', 'jadewater', 'amberveldt']);

interface Part { slot: number; share: number; dark: THREE.Color; light: THREE.Color; bloom: THREE.Color[]; ground: number; patch: number; patchM: number; salt: number }
const PARTS = new Map<BiomeId, Part[]>();
for (const [b, list] of Object.entries(BIOME_COVER) as [BiomeId, readonly CoverPart[]][]) PARTS.set(b, list.map((p, j) => ({ slot: COVERS.indexOf(p.id), share: p.n / COVER_MOST.get(p.id)!, dark: drifted(new THREE.Color(p.tint[0]), 'leaf'), light: drifted(new THREE.Color(p.tint[1]), 'leaf'), bloom: (p.bloom ?? ['#e8e0d0']).map((c) => drifted(new THREE.Color(c), 'rest')), ground: p.ground ?? 0, patch: p.patch ?? 0, patchM: p.patchM ?? 8, salt: 60 + j * 5 })));

/**
 * How each kind takes to trees: what is left of it deep among them, and how much more of it stands where they begin. Between the last trunks light still
 * comes in and no scythe does: there is the high grass, then ferns, then what lies on the floor.
 */
const SHADED: Readonly<Partial<Record<CoverId, readonly [deep: number, rim: number]>>> = { lawn: [0.26, 0], grass: [0.22, 1.2], turfgrass: [0.25, 0.5], tallgrass: [0.2, 3.4], plumes: [0.1, 0.7], flowers: [0.3, 0.6], bells: [1.25, 0.5], heather: [0.4, 0.8], clover: [0.9, 0.6], fern: [1.7, 2.6], litter: [2.4, 1.2], moss: [1.7, 0.2], spires: [0.4, 0.7] };
const TAKES = COVERS.map((id) => SHADED[id] ?? ([1, 0] as const));
/** Copses in countries whose own ground is meadow: what lies and stands under trees there is borrowed from the nearest wood of its kind. */
const LENDS: Readonly<Partial<Record<BiomeId, BiomeId>>> = { valemead: 'copperwood', greatglade: 'greatwood', meadow: 'broadleaf', downs: 'broadleaf', heath: 'conifer', alpine: 'conifer', seacliff: 'conifer', tundra: 'conifer', marsh: 'broadleaf', oasis: 'jungle' };
const UNDER_TREES: readonly CoverId[] = ['fern', 'litter'];

export const patchUniforms = {
  uPatchH: { value: null as THREE.Texture | null }, uPatchC: { value: null as THREE.Texture | null }, uPatchK: { value: null as THREE.Texture | null },
  /** Corner of the pictures, x and z; side in metres, and one over it. */
  uPatchAt: { value: new THREE.Vector4(1e6, 1e6, PATCH_M, 1 / PATCH_M) },
};

export interface Patch {
  update(x: number, z: number): void;
  work(until: number): boolean;
  /** 0..1 how much of a kind there is anywhere around: what is not there is not even submitted. */
  readonly there: Float32Array;
  readonly version: number;
  /** Look at the same ground again. */
  stale(): void;
  dispose(): void;
}

export function createPatch(land: Pick<Land, 'height' | 'water' | 'biomes'>, terrain: Pick<Terrain, 'arrays'>, /** What stands in a cell; without it no wood has an edge. */ trees: ((cx: number, cz: number) => readonly ScatterProp[]) | null = null): Patch {
  const H = new Float32Array(FINE * FINE), C = new Uint8Array(FINE * FINE * 4), K = new Uint8Array(COARSE * COARSE * 4 * LAYERS), there = new Float32Array(COVERS.length), seen = new Float32Array(COVERS.length), mix = newBiomeMix();
  /** Depth of open water at the corners of the coarse pictures, -9 on land; and where it is fresh. */
  const wet = new Float32Array(COARSE * COARSE), fresh = new Uint8Array(COARSE * COARSE), wood = new Float32Array(COARSE * COARSE);
  const tex = <T extends THREE.Texture>(t: T, f: THREE.MagnificationTextureFilter): T => { t.minFilter = t.magFilter = f; t.needsUpdate = true; return t; };
  const hData = new Float32Array(FINE * FINE), cData = new Uint8Array(C.length), kData = new Uint8Array(K.length);
  const h = tex(new THREE.DataTexture(hData, FINE, FINE, THREE.RedFormat, THREE.FloatType), THREE.NearestFilter), c = tex(new THREE.DataTexture(cData, FINE, FINE, THREE.RGBAFormat), THREE.LinearFilter), k = tex(new THREE.DataArrayTexture(kData, COARSE, COARSE, LAYERS), THREE.LinearFilter);
  patchUniforms.uPatchH.value = h; patchUniforms.uPatchC.value = c; patchUniforms.uPatchK.value = k;
  const at = patchUniforms.uPatchAt.value;
  at.set(1e6, 1e6, PATCH_M, 1 / PATCH_M);
  let job: Steps<{ x0: number; z0: number }> | null = null, px = 1e7, pz = 1e7, version = 0, old = false;

  /** One row each, as functions of their own: inside a generator every single number would be made anew for the garbage. */
  const lie = (r: number, x0: number, z0: number): void => {
    const big = sizeOf(0);
    for (let q = 0; q < FINE; q++) {
      const x = x0 + q * CELL, z = z0 + r * CELL, ci = Math.floor((x - ORIGIN) / big), cj = Math.floor((z - ORIGIN) / big), a = terrain.arrays(nodeId(0, ci, cj)), o = r * FINE + q;
      if (a) {
        const v = ((z - ORIGIN) / CELL - cj * QUADS) * SIDE + (x - ORIGIN) / CELL - ci * QUADS, nx = a.n[v * 4]! / 32767, nz = a.n[v * 4 + 1]! / 32767, up = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz));
        H[o] = a.h[v * 2]!;
        for (let i = 0; i < 3; i++) C[o * 4 + i] = a.tone[v * 4 + i]!;
        if (OTHER) { landTone(own_.setRGB((C[o * 4]! / 255) ** 2, (C[o * 4 + 1]! / 255) ** 2, (C[o * 4 + 2]! / 255) ** 2)); C[o * 4] = 255 * Math.sqrt(own_.r); C[o * 4 + 1] = 255 * Math.sqrt(own_.g); C[o * 4 + 2] = 255 * Math.sqrt(own_.b); }
        // Nothing holds on to rock, little shows through snow, and beside lava whatever comes up is burnt before it is a finger long.
        C[o * 4 + 3] = 255 * smoothstep(0.70, 0.82, up) * (1 - 0.92 * (a.more[v * 4]! / 255)) * smoothstep(5, 19, (1 - a.bank[v * 4]! / 255) * BANKS_M.lava);
      } else { H[o] = land.height(x, z); C[o * 4] = C[o * 4 + 1] = C[o * 4 + 2] = 90; C[o * 4 + 3] = 255; }
    }
  };
  const page = COARSE * COARSE * 4;
  /** How far in among trees every corner lies: 0 in the open, 1 where a trunk stands every few paces. */
  const shade = (cx: number, cz: number, x0: number, z0: number): void => {
    for (const p of trees!(cx, cz)) {
      if (p.h < 4 || p.r > p.h * 0.3) continue;
      const r = Math.min(16, 8 + p.h * 0.30), u = (p.x - x0) / 4, v = (p.z - z0) / 4, w = r / 4;
      for (let j = Math.max(0, Math.ceil(v - w)); j <= Math.min(COARSE - 1, Math.floor(v + w)); j++) for (let i = Math.max(0, Math.ceil(u - w)); i <= Math.min(COARSE - 1, Math.floor(u + w)); i++) { const d = ((i - u) ** 2 + (j - v) ** 2) / (w * w); if (d < 1) { const o = j * COARSE + i; wood[o] = wood[o]! + (1 - d) * (1 - d) * 0.8; } }
    }
  };
  const grow = (r: number, x0: number, z0: number): void => {
    for (let q = 0; q < COARSE; q++) {
      const x = x0 + q * 4, z = z0 + r * 4, o = (r * COARSE + q) * 4, w = land.water(x, z), deep = w ? (w.kind === 'lava' ? 4 : w.depth) : -1;
      land.biomes(x, z, mix);
      const w_ = wood[r * COARSE + q]!, in_ = smoothstep(0.34, 1.15, w_), rim = smoothstep(0.004, 0.06, w_) * (1 - smoothstep(0.22, 0.66, w_));
      const home = PAINTED ? regionAt(x, z) : null, own = home ? PETALS.get(home) : undefined;
      for (let m = 0; m < 3; m++) {
        const weight = m === 0 ? mix.wa : m === 1 ? mix.wb : mix.wc, biome = m === 0 ? mix.a : m === 1 ? mix.b : mix.c;
        if (weight < 0.02) continue;
        for (const p of PARTS.get(biome)!) {
          const clump = patches(x, z, p.patchM, p.salt), [deep_, more] = TAKES[p.slot]!, bare = p.patch * 0.62 * (1 - 0.7 * rim), thick = p.share * weight * smoothstep(bare - 0.14, bare + 0.14, clump + (1 - p.patch) * 0.3) * (1 + (deep_ - 1) * in_ + more * rim);
          const l = p.slot * PER * page + o, l2 = l + page, l3 = l2 + page, had = K[l + 3]! / 255, sum = had + thick, part = sum > 0 ? thick / sum : 1;
          // Two countries that share a plant give it a colour between theirs.
          blend(K, l, p.dark, part); K[l + 3] = Math.min(255, sum * 255);
          blend(K, l2, p.light, part); K[l2 + 3] = K[l2 + 3]! + (p.ground * 255 - K[l2 + 3]!) * part;
          // Petals of one colour stand together.
          const blooms = own && p.slot === FLOWERS ? own : p.bloom;
          if (part >= 0.5) blend(K, l3, blooms[Math.floor(patches(x, z, 9, p.salt + 3) * 1.6 * blooms.length) % blooms.length]!, 1);
          seen[p.slot] = Math.max(seen[p.slot]!, thick);
        }
        const from = w_ > 0.05 ? LENDS[biome] : undefined;
        if (from) for (const p of PARTS.get(from)!) if (UNDER_TREES.includes(COVERS[p.slot]!)) {
          const fern = COVERS[p.slot] === 'fern', much = p.share * weight * (fern ? 0.5 * in_ + 1.8 * rim : 1.3 * in_ + 0.5 * rim) * smoothstep(0.25, 0.55, patches(x, z, p.patchM, p.salt) + (fern ? 0 : 0.3)), l = p.slot * PER * page + o, had = K[l + 3]! / 255; if (much <= 0.01) continue;
          const part = much / (had + much); blend(K, l, p.dark, part); K[l + 3] = Math.min(255, (had + much) * 255); blend(K, l + page, p.light, part); K[l + page + 3] = K[l + page + 3]! + (0.25 * 255 - K[l + page + 3]!) * part; seen[p.slot] = Math.max(seen[p.slot]!, much);
        }
      }
      if (PAINTED && w && (w.kind === 'sea' || w.kind === 'lake' || w.kind === 'river')) { wet[r * COARSE + q] = deep; fresh[r * COARSE + q] = w.kind === 'sea' ? 0 : 1; }
      // Depth of water, two metres either way; for all kinds, whether they grow here or not.
      const d = Math.max(0, Math.min(255, 128 + deep * 64));
      for (let i = 0; i < COVERS.length; i++) K[(i * PER + 2) * page + o + 3] = d;
    }
  };
  const bank = (x0: number, z0: number): void => {
    // Where land and water meet, whatever else grows in the country.
    if (PAINTED) for (let r = 1; r < COARSE - 1; r++) for (let q = 1; q < COARSE - 1; q++) {
      const i = r * COARSE + q; let dry = wet[i]! < 0, near = dry ? -1 : i;
      for (const j of [i - 1, i + 1, i - COARSE, i + COARSE]) if (wet[j]! < 0) dry = true; else near = j;
      if (!dry || near < 0) continue;
      const x = x0 + q * 4, z = z0 + r * 4, home = regionAt(x, z), put = (s: { slot: number; dark: THREE.Color; light: THREE.Color }, much: number): void => {
        const l = s.slot * PER * page + i * 4, had = K[l + 3]! / 255; if (much <= had) return;
        const part = 1 - had / much; blend(K, l, s.dark, part); blend(K, l + page, s.light, part); K[l + 3] = much * 255; K[l + page + 3] = K[l + page + 3]! + (80 - K[l + page + 3]!) * part; seen[s.slot] = Math.max(seen[s.slot]!, much);
      };
      put(SHORE.stones, 0.5 + 0.5 * patches(x, z, 11, 71));
      if (fresh[near] && home && MILD.has(home)) put(SHORE.rushes, 0.7 * smoothstep(0.50, 0.70, patches(x, z, 17, 72)));
    }
  };

  function* draw(cx: number, cz: number): Steps<{ x0: number; z0: number }> {
    const x0 = Math.round((cx - PATCH_M / 2) / 4) * 4, z0 = Math.round((cz - PATCH_M / 2) / 4) * 4;
    // Heights and colours lie ready in the finest chunks, if those are there.
    for (let r = 0; r < FINE; r++) { lie(r, x0, z0); if (r % 8 === 7) yield 0.2; }
    K.fill(0); seen.fill(0); wet.fill(-9);
    yield 0.25;
    if (PAINTED && trees) { wood.fill(0); for (let j = Math.floor((z0 - 16) / CELL_M); j <= Math.floor((z0 + PATCH_M + 16) / CELL_M); j++) { for (let i = Math.floor((x0 - 16) / CELL_M); i <= Math.floor((x0 + PATCH_M + 16) / CELL_M); i++) shade(i, j, x0, z0); yield 0.28; } }
    for (let r = 0; r < COARSE; r++) { grow(r, x0, z0); yield 0.3 + (0.7 * r) / COARSE; }
    bank(x0, z0);
    return { x0, z0 };
  }

  const self: Patch = {
    there, get version() { return version; },
    update(x, z) {
      px = x; pz = z;
      if (!job && (old || Math.abs(at.x + PATCH_M / 2 - x) > SHIFT || Math.abs(at.y + PATCH_M / 2 - z) > SHIFT)) { old = false; job = draw(x, z); }
    },
    work(until) {
      while (job) {
        const s = job.next();
        if (s.done) {
          hData.set(H); cData.set(C); kData.set(K); h.needsUpdate = c.needsUpdate = k.needsUpdate = true;
          there.set(seen); at.set(s.value.x0, s.value.z0, PATCH_M, 1 / PATCH_M); version++; job = null;
          if (PAINTED) setSoil(h, c, new THREE.Vector4(at.x, at.y, at.w, at.w), CELL, true);
          self.update(px, pz);
        }
        if (performance.now() > until) return true;
      }
      return false;
    },
    stale() { old = true; },
    dispose() { noSoil(); h.dispose(); c.dispose(); k.dispose(); patchUniforms.uPatchH.value = patchUniforms.uPatchC.value = patchUniforms.uPatchK.value = null; },
  };
  return self;
}
const root = (v: number): number => Math.sqrt(Math.max(0, v)) * 255;
function blend(a: Uint8Array, o: number, c: THREE.Color, k: number): void { a[o] = a[o]! + (root(c.r) - a[o]!) * k; a[o + 1] = a[o + 1]! + (root(c.g) - a[o + 1]!) * k; a[o + 2] = a[o + 2]! + (root(c.b) - a[o + 2]!) * k; }
