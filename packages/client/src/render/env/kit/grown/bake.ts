import * as THREE from 'three';
import { LAND_LAYER } from '../../../materials/landPage.ts';
import type { LandCorners, LandModel } from './format.ts';
import { measure, oursOf, type GrownRow } from './table.ts';

/**
 * A model as one of our batches wants it, with everything in its corners: which sheet it lies on (bark and leaves are one draw), its colours, how it moves in the
 * wind, and how much of it goes along with a slope. At size 1 it is as large as ours is, so whoever plants things need not know that it is another one.
 */
const C = new THREE.Color(), lin = (hex: string): readonly [number, number, number] => { C.set(hex); return [C.r, C.g, C.b]; };
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Of the stump: from here on it is only trunk, and so many pictures of bark go on a metre of it. */
const FOOT_M = 0.12, BARK_M = 0.2;

export interface Bake { row: GrownRow; look: number; /** So many times larger than delivered, across and up; and in the ground's own light instead of in colours (cover.ts). */ size?: number; bare?: number }
export function bake(kind: string, m: LandModel, c: LandCorners, { row, look, size, bare }: Bake): THREE.BufferGeometry {
  const n = c.leaf.length, k = size ?? measure(kind, row), ours = size === undefined ? oursOf(kind) : null, dyes = row.looks[look % row.looks.length]!, grey = lin(m.neutral);
  const dye = (hex: string | null | undefined): readonly [number, number, number] => { if (!hex) return [1, 1, 1]; const d = lin(hex); return [d[0] / grey[0], d[1] / grey[1], d[2] / grey[2]]; };
  const main = dye(dyes[0] ?? m.colours[0]), second = dye(dyes[1] ?? m.colours[1]), bark = m.sheets[1] < 0 && !dyes[2] ? main : dye(dyes[2] ?? m.colours[2]);
  // The trunk as broad as what one bumps into; what was cut off flat as high.
  const trunk = ours && row.girth && typeof row.fit === 'object' ? ours.r / (row.girth * k) : 1, boughs = typeof row.fit === 'object' ? row.fit.trunk : 1, top = ours && row.fit === 'all' ? (row.tall ?? ours.h) / k : 0, more = top ? (top - FOOT_M) / (row.high - FOOT_M) : 1;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fx = new Float32Array(n * 3), tex = new Float32Array(n * 3), layer = new Int8Array(n * 4), edge = new Int16Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = i * 3, b = i * 4, leaf = c.leaf[i] === 1, deep = c.grow[b + 2]! / 255; let x = c.position[a]!, y = c.position[a + 1]!, z = c.position[a + 2]!, v = c.uv[i * 2 + 1]!;
    if (!leaf && trunk !== 1) { const f = 1 + (trunk - 1) * (1 - smooth(boughs * 0.45, boughs, y)); x *= f; z *= f; }
    // Its picture is not stretched along with it: the cut lies on another part of the page, and stays as it is.
    if (more !== 1 && y > FOOT_M) { const to = FOOT_M + (y - FOOT_M) * more; if (c.uv[i * 2]! < 0.751) v += (to - y) * BARK_M; y = to; }
    pos[a] = x * k; pos[a + 1] = y * k; pos[a + 2] = z * k;
    const l = Math.hypot(c.normal[b]!, c.normal[b + 1]!, c.normal[b + 2]!) || 1; for (let q = 0; q < 3; q++) nor[a + q] = c.normal[b + q]! / l;
    const d = leaf ? main : bark; for (let q = 0; q < 3; q++) { col[a + q] = bare ? bare * deep : d[q]! * deep; layer[b + q] = Math.min(127, Math.round(Math.sqrt(Math.min(1, second[q]! * deep)) * 127)); }
    layer[b + 3] = LAND_LAYER + m.sheets[leaf ? 1 : 0];
    fx[a + 1] = (c.grow[b]! / 255) * (row.wind ?? 0); fx[a + 2] = !ours ? 1 : row.foot ? 1 - smooth(0, row.foot * k, pos[a + 1]!) : 0.75;
    tex[a] = c.uv[i * 2]!; tex[a + 1] = v; tex[a + 2] = leaf ? 1 : 0;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('aEdge', new THREE.BufferAttribute(edge, 4)); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); g.setAttribute('aTex', new THREE.BufferAttribute(tex, 3)); g.setAttribute('aTexN', new THREE.BufferAttribute(layer, 4));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(c.index), 1)); g.computeBoundingSphere();
  return g;
}
