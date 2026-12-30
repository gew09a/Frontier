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
/** A trunk fills so much of what one bumps into. Ours do between 0.62 and 0.92; the light ring around a tree that can be felled (crafts/models.ts) has to lie outside the bark, or nobody finds one. */
export const TRUNK = 0.86;

/** A colour that travels in the third number of `aTex`, for cut wood: from 2 on, five and six bits each. */
export const third = (c: readonly [number, number, number]): number => { const q = (v: number, n: number): number => Math.round(Math.sqrt(Math.min(1, v)) * n); return 2 + (q(c[0], 31) << 11) + (q(c[1], 63) << 5) + q(c[2], 31); };

export interface Bake { row: GrownRow; look: number; /** So many times larger than delivered, and in the ground's own light instead of in colours (cover.ts). */ size?: number; bare?: number }
export function bake(kind: string, m: LandModel, c: LandCorners, { row, look, size, bare }: Bake): THREE.BufferGeometry {
  const l = row.looks[look % row.looks.length]!, n = c.leaf.length, ours = size === undefined ? oursOf(kind) : null, k = size ?? measure(kind, row, l, row.fit === 'tree' ? m.high : l.is), grey = lin(m.neutral), leafy = m.sheets[1] >= 0;
  const dye = (hex: string | null | undefined): readonly [number, number, number] => { if (!hex) return [1, 1, 1]; const d = lin(hex); return [d[0] / grey[0], d[1] / grey[1], d[2] / grey[2]]; };
  // On the sheet of leaves green is berries; elsewhere it is the wood where it was cut, or stone once more.
  const [r, g, b, a] = m.colours, leaves = dye(l.main ?? r), berries = dye(l.berries ?? g), bark = dye(l.bark ?? (leafy ? a : l.main ?? a)), moss = dye(l.moss ?? b), wood = leafy || !g || g === a ? 0 : third(dye(g));
  // The trunk as broad as what one bumps into, by less and less up to the middle of the crown, and only the wood itself: a bough is moved outwards with it, not made longer. What was cut off flat is as high as ours.
  const trunk = ours && row.fit === 'tree' && m.girth ? (ours.r * TRUNK) / (m.girth * k) : 1, slim = m.high * 0.6, top = ours && row.fit === 'stump' ? (row.tall ?? ours.h) / k : 0, more = top ? Math.max(1, (top - FOOT_M) / (m.high - FOOT_M)) : 1;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fx = new Float32Array(n * 3), tex = new Float32Array(n * 3), layer = new Int8Array(n * 4), edge = new Int16Array(n * 4);
  for (let i = 0; i < n; i++) {
    const at = i * 3, o = i * 4, leaf = c.leaf[i] === 1, deep = c.grow[o + 2]! / 255; let x = c.position[at]!, y = c.position[at + 1]!, z = c.position[at + 2]!, v = c.uv[i * 2 + 1]!;
    if (!leaf && trunk !== 1) { const out = Math.hypot(x, z) || 1, f = 1 + (Math.min(out, m.girth!) / out) * (trunk - 1) * (1 - smooth(0, slim, y)); x *= f; z *= f; }
    // Its picture is not stretched along with it: the cut lies on another part of the page, and stays as it is.
    if (more !== 1 && y > FOOT_M) { const to = FOOT_M + (y - FOOT_M) * more; if (c.uv[i * 2]! < 0.751) v += (to - y) * BARK_M; y = to; }
    pos[at] = x * k; pos[at + 1] = y * k; pos[at + 2] = z * k;
    const len = Math.hypot(c.normal[o]!, c.normal[o + 1]!, c.normal[o + 2]!) || 1; for (let q = 0; q < 3; q++) nor[at + q] = c.normal[o + q]! / len;
    const d = leaf ? leaves : bark, two = leaf ? berries : moss; for (let q = 0; q < 3; q++) { col[at + q] = bare ? bare * deep : d[q]! * deep; layer[o + q] = Math.min(127, Math.round(Math.sqrt(Math.min(1, two[q]! * deep)) * 127)); }
    layer[o + 3] = LAND_LAYER + m.sheets[leaf ? 1 : 0];
    fx[at + 1] = (c.grow[o]! / 255) * (row.wind ?? 0); fx[at + 2] = !ours ? 1 : row.foot ? 1 - smooth(0, row.foot * k, pos[at + 1]!) : 0.75;
    tex[at] = c.uv[i * 2]!; tex[at + 1] = v; tex[at + 2] = leaf ? 1 : wood;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 4)); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); geo.setAttribute('aTex', new THREE.BufferAttribute(tex, 3)); geo.setAttribute('aTexN', new THREE.BufferAttribute(layer, 4));
  // A cluster goes as a whole, by its middle: so every shape of the tree ends at the same height.
  const low = ours && row.bare ? row.bare : 0, hangs = (t: number): boolean => c.leaf[c.index[t]!] === 1 && pos[c.index[t]! * 3 + 1]! + pos[c.index[t + 1]! * 3 + 1]! + pos[c.index[t + 2]! * 3 + 1]! < low * 3;
  let index = new Uint16Array(c.index); if (low) { let n_ = 0; for (let t = 0; t < index.length; t += 3) if (!hangs(t)) { index.copyWithin(n_, t, t + 3); n_ += 3; } index = index.slice(0, n_); }
  geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.computeBoundingSphere();
  return geo;
}
