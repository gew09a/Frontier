import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import { BLOOM_LAYER, CARD_LAYER, CARDS, surfaceId, type Card, type Surface } from '../../materials/surfaces.ts';

/** Corners and faces as they come, for shapes too large and too bent for the kit's builder. One of these is one draw call. */
export interface Skin {
  readonly corners: number; readonly faces: number;
  /** Returns the number of the corner. `lamp`: how much light of the lamps falls on it at night; `glow` as everywhere (aFx.x). */
  corner(x: number, y: number, z: number, c: readonly number[], u: number, v: number, bu: number, bv: number, plates: number, surf: number, lamp?: number, glow?: number, sway?: number): number;
  /** This corner belongs to a picture of leaves (surfaces.ts): which one, and the colour of whatever is brightest in it. It is lit like the ground it stands on. */
  picture(i: number, card: number, bloom: readonly number[] | null): void;
  face(a: number, b: number, c: number): void;
  square(a: number, b: number, c: number, d: number): void;
  /** These two corners lie in one place, where a skin closes round something: light must not see it. */
  seam(a: number, b: number): void;
  /** All of it as numbers for the card, a piece at a time. */
  build(): Steps<THREE.BufferGeometry>;
}
export const cardOf = (c: Card): number => CARDS.indexOf(c);
export const layerOf = (s: Surface): number => surfaceId(s);

export function createSkin(): Skin {
  const pos: number[] = [], col: number[] = [], fx: number[] = [], tex: number[] = [], bark: number[] = [], layer: number[] = [], idx: number[] = [], seams: number[] = [], pictured = new Map<number, readonly number[] | null>();
  return {
    get corners() { return layer.length; }, get faces() { return idx.length / 3; },
    corner(x, y, z, c, u, v, bu, bv, plates, surf, lamp = 0, glow = 0, sway = 0) { pos.push(x, y, z); col.push(c[0]!, c[1]!, c[2]!); fx.push(glow, sway, 0); tex.push(u, v, 0); bark.push(bu, bv, plates, lamp); layer.push(surf); return layer.length - 1; },
    picture(i, card, bloom) { tex[i * 3 + 2] = card; layer[i] = bloom ? BLOOM_LAYER : CARD_LAYER; pictured.set(i, bloom); },
    face(a, b, c) { idx.push(a, b, c); }, square(a, b, c, d) { idx.push(a, b, c, a, c, d); },
    seam(a, b) { seams.push(a, b); },
    * build() {
      const n = layer.length, p = new Float32Array(pos), nor = new Float32Array(n * 3), texN = new Int8Array(n * 4); yield 0.1;
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3, ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!, vx = p[c]! - p[a]!, vy = p[c + 1]! - p[a + 1]!, vz = p[c + 2]! - p[a + 2]!, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        nor[a] = nor[a]! + x; nor[a + 1] = nor[a + 1]! + y; nor[a + 2] = nor[a + 2]! + z; nor[b] = nor[b]! + x; nor[b + 1] = nor[b + 1]! + y; nor[b + 2] = nor[b + 2]! + z; nor[c] = nor[c]! + x; nor[c + 1] = nor[c + 1]! + y; nor[c + 2] = nor[c + 2]! + z;
        if (i % 90000 === 0) yield 0.3;
      }
      for (let i = 0; i < seams.length; i += 2) for (let q = 0; q < 3; q++) { const a = seams[i]! * 3 + q, b = seams[i + 1]! * 3 + q, s = nor[a]! + nor[b]!; nor[a] = s; nor[b] = s; }
      yield 0.6;
      for (let i = 0; i < n; i++) { const a = i * 3, l = Math.sqrt(nor[a]! ** 2 + nor[a + 1]! ** 2 + nor[a + 2]! ** 2) || 1; nor[a] = nor[a]! / l; nor[a + 1] = nor[a + 1]! / l; nor[a + 2] = nor[a + 2]! / l; texN[i * 4 + 2] = 127; texN[i * 4 + 3] = layer[i]!; }
      for (const [i, b] of pictured) { nor[i * 3] = 0; nor[i * 3 + 1] = 1; nor[i * 3 + 2] = 0; if (b) for (let q = 0; q < 3; q++) texN[i * 4 + q] = Math.max(1, Math.round(Math.sqrt(b[q]!) * 127)); }
      yield 0.8;
      const g = new THREE.BufferGeometry(), put = (name: string, a: THREE.TypedArray, k: number): void => { g.setAttribute(name, new THREE.BufferAttribute(a, k)); };
      put('position', p, 3); put('normal', nor, 3); put('color', new Float32Array(col), 3); put('aFx', new Float32Array(fx), 3); put('aTex', new Float32Array(tex), 3); g.setAttribute('aTexN', new THREE.BufferAttribute(texN, 4)); put('aBark', new Float32Array(bark), 4);
      g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere();
      return g;
    },
  };
}

// ── Colours, as numbers in the light's own measure ──
export type Tone = readonly [number, number, number];
/** How much light of the lamps falls on a place. */
export type Light = (x: number, y: number, z: number) => number;
export const tone = (hex: string): Tone => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const lerp3 = (a: Tone, b: Tone, t: number, k = 1): [number, number, number] => [(a[0] + (b[0] - a[0]) * t) * k, (a[1] + (b[1] - a[1]) * t) * k, (a[2] + (b[2] - a[2]) * t) * k];
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number): number => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** A number from 0 to 1 that belongs to `n`. */
export const dice = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** Soft hills between 0 and 1 over a plane: for moss, never for bark. */
export function patches(x: number, y: number): number { const i = Math.floor(x), k = Math.floor(y), f = x - i, g = y - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a: number, b: number): number => dice(a * 1.7 + b * 57.3); return mix(mix(h(i, k), h(i + 1, k), u), mix(h(i, k + 1), h(i + 1, k + 1), u), v); }
