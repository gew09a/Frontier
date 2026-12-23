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

const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Characters: hard facets under an ink line. `skinned: false` is for everything else: smooth, with surface textures. */
export function createMeshBuilder(skinned = true): MeshBuilder {
  return skinned ? createCharacterMeshBuilder() : createWorldMeshBuilder();
}

function createCharacterMeshBuilder(): MeshBuilder {
  const pos: number[] = [], nor: number[] = [], smo: number[] = [], col: number[] = [], fx: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], dice: number[] = [];
  let parts = 0;
  const c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };

  let placing: Xform | null = null;
  const builder: MeshBuilder = {
    raw: { pos, nor, smo, col, fx, dice, si, sw, idx },
    get triangles() { return idx.length / 3; },
    place(poly, paint, t) { placing = t; builder.add(poly, paint); placing = null; },
    add(poly, paint, at = [0, 0, 0], weights = [[0, 1]]) {
      const { p, f, g } = poly;
      const seed = ++parts * 17.13;

      // Area-weighted normals per facet, and welded normals for the outline hull and rim light.
      const groups = new Map<number, { n: [number, number, number]; c: [number, number, number]; k: number; tris: number[] }>();
      const weld = new Map<number, [number, number, number]>();
      // Half a millimetre apart is the same point. Three coordinates of 17 bits in one number: a body is not wider than sixty metres.
      const at17 = (v: number) => Math.round(v * 2000) + 65536;
      const key = (i: number) => (at17(p[i * 3]!) * 131072 + at17(p[i * 3 + 1]!)) * 131072 + at17(p[i * 3 + 2]!);
      for (let t = 0; t < f.length; t += 3) {
        const a = f[t]! * 3, b = f[t + 1]! * 3, d = f[t + 2]! * 3;
        const ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!;
        const vx = p[d]! - p[a]!, vy = p[d + 1]! - p[a + 1]!, vz = p[d + 2]! - p[a + 2]!;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const area = Math.hypot(nx, ny, nz);
        if (area < 1e-9) continue;
        const id = g[t / 3]!;
        let q = groups.get(id);
        if (!q) { q = { n: [0, 0, 0], c: [0, 0, 0], k: 0, tris: [] }; groups.set(id, q); }
        q.n[0] += nx; q.n[1] += ny; q.n[2] += nz; q.tris.push(t);
        for (const i of [a, b, d]) { q.c[0] += p[i]!; q.c[1] += p[i + 1]!; q.c[2] += p[i + 2]!; q.k++; }
        for (let e = 0; e < 3; e++) {
          const k = key(f[t + e]!);
          let w = weld.get(k);
          if (!w) { w = [0, 0, 0]; weld.set(k, w); }
          // Unit normals, not area-weighted: big faces would otherwise drag the hull off thin edges.
          w[0] += nx / area; w[1] += ny / area; w[2] += nz / area;
        }
      }

      for (const [id, q] of groups) {
        const l = Math.hypot(q.n[0], q.n[1], q.n[2]) || 1;
        const facet: Facet = { g: id, nx: q.n[0] / l, ny: q.n[1] / l, nz: q.n[2] / l, x: q.c[0] / q.k, y: q.c[1] / q.k, z: q.c[2] / q.k };
        c.copy(tone(typeof paint.c === 'string' ? paint.c : paint.c(facet)));
        const glow = typeof paint.glow === 'function' ? paint.glow(facet) : paint.glow ?? 0;
        // A faint glow is still painted stone; only real lights are flat.
        if (glow < 0.3) {
          const v = paint.v ?? 0.05, top = paint.top ?? 0.13;
          c.getHSL(hsl);
          const j = (hash(seed + id * 3.7) - 0.5) * 2;
          // Lightness moves multiplicatively so dark obsidian keeps detail and cream does not clip.
          const m = (1 + j * v * 1.6) * (1 + facet.ny * top);
          c.setHSL(hsl.h + (hash(seed + id * 9.1) - 0.5) * v * 0.12 + (facet.ny < 0 ? 0.012 : 0), Math.min(1, hsl.s * (1 + j * v)), Math.min(0.96, hsl.l * m));
        }
        const local = new Map<number, number>();
        const k0 = placing ? (placing.s as number | undefined) ?? 1 : 1;
        const fn = placing?.r ? rotate([facet.nx, facet.ny, facet.nz], placing.r) : [facet.nx, facet.ny, facet.nz];
        for (const t of q.tris) for (let e = 0; e < 3; e++) {
          const vi = f[t + e]!;
          let out = local.get(vi);
          const fresh = out === undefined;
          if (out === undefined) { out = pos.length / 3; local.set(vi, out); }
          idx.push(out);
          if (fresh) {
            const x = p[vi * 3]!, y = p[vi * 3 + 1]!, z = p[vi * 3 + 2]!;
            if (placing) {
              const q = placing.r ? rotate([x * k0, y * k0, z * k0], placing.r) : [x * k0, y * k0, z * k0], o = placing.p ?? at;
              pos.push(q[0]! + o[0], q[1]! + o[1], q[2]! + o[2]);
            } else pos.push(x + at[0], y + at[1], z + at[2]);
            if (paint.flatUp) nor.push(0, 1, 0); else nor.push(fn[0]!, fn[1]!, fn[2]!);
            const w = weld.get(key(vi))!, wl = Math.hypot(w[0], w[1], w[2]) || 1;
            smo.push(w[0] / wl, w[1] / wl, w[2] / wl);
            let m = 1;
            if (paint.fade) { const [y0, y1, k] = paint.fade; m = k + (1 - k) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); }
            col.push(c.r * m, c.g * m, c.b * m);
            fx.push(glow, paint.sway ? paint.sway(x, y, z) : paint.cast ?? 0, paint.line ?? 1);
            dice.push(hash(seed + id * 5.31));
            const ws = typeof weights === 'function' ? weights(x, y, z) : weights;
            for (let k = 0; k < 4; k++) { si.push(ws[k]?.[0] ?? 0); sw.push(ws[k]?.[1] ?? 0); }
          }
        }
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
