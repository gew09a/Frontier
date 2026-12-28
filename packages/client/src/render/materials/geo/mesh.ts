import * as THREE from 'three';
import { tone } from '../palette.ts';
import type { Surface } from '../surfaces.ts';
import { rotate, type Poly, type V3, type Xform } from './poly.ts';
import { createWorldMeshBuilder } from './worldMesh.ts';

/**
 * Bakes painted Polys into one BufferGeometry. All shading "texture" lives here: per-facet hue
 * jitter, warm tops / cool undersides, and a height gradient standing in for ambient occlusion.
 */
export interface Paint {
  c: string | ((f: Facet) => string);
  /** Per-facet lightness jitter. */
  v?: number;
  /** How strongly up-facing facets are lightened and undersides darkened. */
  top?: number;
  /** [y0, y1, mult]: colour multiplier fades from `mult` at y0 to 1 at y1 (local y). */
  fade?: readonly [number, number, number];
  glow?: number | ((f: Facet) => number);
  /** 1 = takes the school colour and intensity while casting (characters only). */
  cast?: number;
  /** Wind response (world only), per vertex. */
  sway?: (x: number, y: number, z: number) => number;
  /** Outline width multiplier; 0 disables. */
  line?: number;
  /** Force every normal up; foliage then shades like the ground it stands on. */
  flatUp?: boolean;
  /** World only: what it is made of. Picked from the colour if left out. */
  surf?: Surface;
  /** World only, for foliage cards: colour of whatever is brightest in the picture (snow, petals, caps). `glow` then lights only that. */
  bloom?: string;
  /** World only: normals point away from here (true: from the middle of the shape), so a clump of leaves shades as one. */
  round?: V3 | true;
  /**
   * World only: how far this goes along with the ground it stands on where that rises, 1 wholly (if nothing is said) to 0 not at all.
   * For what is upright and has a foot; only batches ask (SLOPE in toon.ts). In the prop's own space, as `sway`.
   */
  foot?: number | ((x: number, y: number, z: number) => number);
  /** World only: the share of the haze that does not reach it, up to 0.9, for what a country is known by from afar. Goes wholly along with the ground then. */
  clear?: number;
  /** What of the kit's carved parts it is to be laid with, where its colour and surface do not say enough (kit/modelled). */
  laid?: string;
  /** Whose it is (kit/city/culture.ts), for what somebody was only told. */
  people?: unknown;
  /** World only: degrees up to which neighbouring facets are shaded as one surface. 0: every facet by itself. */
  crease?: number;
}
export interface Facet { g: number; x: number; y: number; z: number; nx: number; ny: number; nz: number }

/** Up to four [bone, weight] pairs for a vertex. */
export type Weights = readonly (readonly [number, number])[];
export type WeightFn = (x: number, y: number, z: number) => Weights;

export interface MeshBuilder {
  /** `at` offsets the part to its place in the rest pose; weights are evaluated in part-local space. */
  add(poly: Poly, paint: Paint, at?: V3, weights?: Weights | WeightFn): void;
  /** Add a part of a static prop. Paint and sway callbacks see the prop's own space, before `t` (uniform scale only). */
  place(poly: Poly, paint: Paint, t: Xform): void;
  readonly triangles: number;
  build(skinned: boolean): THREE.BufferGeometry;
  /** Characters only: the bare numbers, for whoever packs them himself. Three each of position, normal, smooth normal, colour and `fx`; four joints and weights; one roll of the dice. */
  readonly raw?: RawMesh;
}
export interface RawMesh { pos: readonly number[]; nor: readonly number[]; smo: readonly number[]; col: readonly number[]; fx: readonly number[]; dice: readonly number[]; si: readonly number[]; sw: readonly number[]; idx: readonly number[] }

/** What folds more sharply than this is an edge, unless paint or shape say otherwise. Degrees. */
const FOLD = 50;
const foldOf = (deg: number): number => (deg <= 0 ? 2 : Math.cos((deg * Math.PI) / 180) - 1e-6);
/** Two shades of one thing run into each other; two colours next to each other were meant to be two. */
const near = new Map<string, boolean>();
function kindred(a: string, b: string): boolean {
  const key = a < b ? a + b : b + a; let k = near.get(key);
  if (k === undefined) { const p = tone(a), q = tone(b), v = (x: number): number => Math.sqrt(x); near.set(key, (k = Math.hypot(v(p.r) - v(q.r), v(p.g) - v(q.g), v(p.b) - v(q.b)) < 0.13)); }
  return k;
}
interface Skin extends Facet { /** Its paint, as it came. */ hex: string; area: number; k: number; r: number; gr: number; b: number; glow: number; fold: number }

const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Characters: flat colours under an ink line. `skinned: false` is for everything else, with surface textures. Both are smooth where a shape is meant to be. */
export function createMeshBuilder(skinned = true): MeshBuilder {
  return skinned ? createCharacterMeshBuilder() : createWorldMeshBuilder();
}

function createCharacterMeshBuilder(): MeshBuilder {
  const pos: number[] = [], nor: number[] = [], smo: number[] = [], col: number[] = [], fx: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], dice: number[] = [];
  let parts = 0;
  const c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };

  const painted: string[] = [];
  let placing: Xform | null = null;
  const builder: MeshBuilder = {
    raw: { pos, nor, smo, col, fx, dice, si, sw, idx },
    get triangles() { return idx.length / 3; },
    place(poly, paint, t) { placing = t; builder.add(poly, paint); placing = null; },
    add(poly, paint, at = [0, 0, 0], weights = [[0, 1]]) {
      const { p, f, g } = poly, ids = poly.h ?? g, tris = f.length / 3, verts = p.length / 3, seed = ++parts * 17.13;
      const fold = foldOf(paint.crease ?? poly.crease ?? FOLD), each = paint.crease === undefined && poly.crease === undefined ? poly.k : undefined;

      // Facets: normal, middle, colour. And welded normals for the outline hull and the rim light.
      const facets: Skin[] = [], byId = new Map<number, Skin>(), of: (Skin | null)[] = new Array<Skin | null>(tris), weld = new Map<number, [number, number, number]>(), welded: ([number, number, number] | undefined)[] = new Array<[number, number, number] | undefined>(verts);
      // Half a millimetre apart is the same point. Three coordinates of 17 bits in one number: a body is not wider than sixty metres.
      const at17 = (v: number) => Math.round(v * 2000) + 65536;
      const start = new Int32Array(verts + 1);
      for (let t = 0; t < tris; t++) {
        const ia = f[t * 3]!, ib = f[t * 3 + 1]!, id = f[t * 3 + 2]!, a = ia * 3, b = ib * 3, d = id * 3;
        const ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!;
        const vx = p[d]! - p[a]!, vy = p[d + 1]! - p[a + 1]!, vz = p[d + 2]! - p[a + 2]!;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, area = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (area < 1e-9) { of[t] = null; continue; }
        const q = ids[t]!;
        let l = byId.get(q);
        if (!l) { l = { g: g[t]!, hex: '', nx: 0, ny: 0, nz: 0, x: 0, y: 0, z: 0, area: 0, k: 0, r: 0, gr: 0, b: 0, glow: 0, fold: each ? foldOf(each[t]!) : fold }; byId.set(q, l); facets.push(l); }
        of[t] = l;
        l.nx += nx; l.ny += ny; l.nz += nz; l.k++;
        l.x += (p[a]! + p[b]! + p[d]!) / 3; l.y += (p[a + 1]! + p[b + 1]! + p[d + 1]!) / 3; l.z += (p[a + 2]! + p[b + 2]! + p[d + 2]!) / 3;
        for (const i of [ia, ib, id]) {
          start[i + 1]!++;
          let w = welded[i];
          if (!w) { const key = (at17(p[i * 3]!) * 131072 + at17(p[i * 3 + 1]!)) * 131072 + at17(p[i * 3 + 2]!); w = weld.get(key); if (!w) { w = [0, 0, 0]; weld.set(key, w); } welded[i] = w; }
          // Unit normals, not area-weighted: big faces would otherwise drag the hull off thin edges.
          w[0] += nx / area; w[1] += ny / area; w[2] += nz / area;
        }
      }
      const v = paint.v ?? 0.05, top = paint.top ?? 0.13, whole = (hash(seed) - 0.5) * 2;
      for (const l of facets) {
        const len = Math.hypot(l.nx, l.ny, l.nz) || 1;
        l.nx /= len; l.ny /= len; l.nz /= len; l.x /= l.k; l.y /= l.k; l.z /= l.k; l.area = len;
        l.hex = typeof paint.c === 'string' ? paint.c : paint.c(l);
        c.copy(tone(l.hex));
        l.glow = typeof paint.glow === 'function' ? paint.glow(l) : paint.glow ?? 0;
        // A faint glow is still painted stone; only real lights are flat.
        if (l.glow < 0.3) {
          c.getHSL(hsl);
          // From part to part more than within one: cloth and skin have no chequers.
          const j = whole * 0.6 + (hash(seed + l.g * 3.7) - 0.5) * 0.9;
          // Lightness moves multiplicatively so dark obsidian keeps detail and cream does not clip.
          c.setHSL(hsl.h + (hash(seed + l.g * 9.1) - 0.5) * v * 0.12 + (l.ny < 0 ? 0.012 : 0), Math.min(1, hsl.s * (1 + j * v)), Math.min(0.96, hsl.l * (1 + j * v * 1.6) * (1 + l.ny * top)));
        }
        l.r = c.r; l.gr = c.g; l.b = c.b;
      }

      // Which facets meet at each point, then corner by corner: what lies within the fold is lit and coloured as one skin.
      for (let i = 0; i < verts; i++) start[i + 1]! += start[i]!;
      const meets: Skin[] = new Array<Skin>(start[verts]!), fill = start.slice(0, verts), made: (number[] | undefined)[] = new Array<number[] | undefined>(verts), k0 = placing ? (placing.s as number | undefined) ?? 1 : 1;
      for (let q = 0; q < f.length; q++) { const l = of[(q / 3) | 0]; if (l) meets[fill[f[q]!]!++] = l; }
      for (let q = 0; q < f.length; q++) {
        const l = of[(q / 3) | 0];
        if (!l) continue;
        const vi = f[q]!;
        let nx = 0, ny = 0, nz = 0, r = 0, gr = 0, b = 0, sum = 0;
        for (let i = start[vi]!; i < start[vi + 1]!; i++) {
          const m = meets[i]!;
          if (m !== l && (m.nx * l.nx + m.ny * l.ny + m.nz * l.nz < l.fold || (m.glow >= 0.3) !== (l.glow >= 0.3))) continue;
          nx += m.nx * m.area; ny += m.ny * m.area; nz += m.nz * m.area;
          // Light runs on over a seam, paint does not.
          if (m.hex === l.hex || kindred(m.hex, l.hex)) { r += m.r * m.area; gr += m.gr * m.area; b += m.b * m.area; sum += m.area; }
        }
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len; ny /= len; nz /= len; r /= sum; gr /= sum; b /= sum;
        const n = paint.flatUp ? [0, 1, 0] : placing?.r ? rotate([nx, ny, nz], placing.r) : [nx, ny, nz], others = (made[vi] ??= []);
        let out = -1;
        for (const o of others) if (nor[o * 3]! * n[0]! + nor[o * 3 + 1]! * n[1]! + nor[o * 3 + 2]! * n[2]! > 0.9995 && fx[o * 3] === l.glow && painted[o] === l.hex) { out = o; break; }
        if (out < 0) {
          out = pos.length / 3; others.push(out); painted[out] = l.hex;
          const x = p[vi * 3]!, y = p[vi * 3 + 1]!, z = p[vi * 3 + 2]!;
          if (placing) {
            const w = placing.r ? rotate([x * k0, y * k0, z * k0], placing.r) : [x * k0, y * k0, z * k0], o = placing.p ?? at;
            pos.push(w[0]! + o[0], w[1]! + o[1], w[2]! + o[2]);
          } else pos.push(x + at[0], y + at[1], z + at[2]);
          nor.push(n[0]!, n[1]!, n[2]!);
          const w = welded[vi]!, wl = Math.hypot(w[0], w[1], w[2]) || 1;
          smo.push(w[0] / wl, w[1] / wl, w[2] / wl);
          let m = 1;
          if (paint.fade) { const [y0, y1, k] = paint.fade; m = k + (1 - k) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); }
          col.push(r * m, gr * m, b * m);
          fx.push(l.glow, paint.sway ? paint.sway(x, y, z) : paint.cast ?? 0, paint.line ?? 1);
          dice.push(hash(seed + vi * 5.31));
          const ws = typeof weights === 'function' ? weights(x, y, z) : weights;
          for (let k = 0; k < 4; k++) { si.push(ws[k]?.[0] ?? 0); sw.push(ws[k]?.[1] ?? 0); }
        }
        idx.push(out);
      }
    },
    build(asSkin) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      // Characters carry a fourth number: one roll of the dice per facet, so a look can pick out single plates.
      geo.setAttribute('aFx', asSkin ? new THREE.Float32BufferAttribute(dice.flatMap((r, i) => [fx[i * 3]!, fx[i * 3 + 1]!, fx[i * 3 + 2]!, r]), 4) : new THREE.Float32BufferAttribute(fx, 3));
      if (asSkin) {
        geo.setAttribute('aSmooth', new THREE.Float32BufferAttribute(smo, 3));
        geo.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4));
        geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      }
      geo.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      return geo;
    },
  };
  return builder;
}
