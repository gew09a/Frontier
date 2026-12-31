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

export interface Bake { row: GrownRow; look: number; /** 1: seen from afar (`GrownRow.leaves`). */ d?: 0 | 1 | 2; /** So many times larger than delivered, and in the ground's own light instead of in colours (cover.ts). */ size?: number; bare?: number }
export function bake(kind: string, m: LandModel, c: LandCorners, { row, look, d = 0, size, bare }: Bake): THREE.BufferGeometry {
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
  const crown = ours && row.fit === 'tree' ? prune(c, pos, row, d) : null, geo = new THREE.BufferGeometry();
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 4)); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); geo.setAttribute('aTex', new THREE.BufferAttribute(tex, 3)); geo.setAttribute('aTexN', new THREE.BufferAttribute(layer, 4));
  geo.setIndex(new THREE.BufferAttribute(crown ?? new Uint16Array(c.index), 1)); if (crown) compact(geo); geo.computeBoundingSphere();
  return geo;
}
/** The card works out every leaf that lies behind another one. So a crown has as much of them as ours of its kind, and a broad one a little more, because theirs have more air between them. */
export const FULLER = 1.25;
/**
 * Which leaves a tree of theirs keeps, wood first and then from outside to inside. Theirs came with three to four times as many square metres as ours, thirty layers one behind
 * the other, of which nobody sees more than the outer ones, and a wood of them took twice as long to draw. What hangs too low goes, then what lies deepest in the crown. A
 * conifer has only branches from the trunk outwards: of those some go, wherever they are.
 */
function prune(c: LandCorners, pos: Float32Array, row: GrownRow, d: 0 | 1 | 2): Uint16Array {
  const at = c.index, up = Int32Array.from({ length: c.leaf.length }, (_, i) => i), find = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; }, wood: number[] = [];
  for (let t = 0; t < at.length; t += 3) { if (c.leaf[at[t]!] !== 1) { wood.push(at[t]!, at[t + 1]!, at[t + 2]!); continue; } const a = find(at[t]!); up[find(at[t + 1]!)] = a; up[find(at[t + 2]!)] = a; }
  interface Spray { tris: number[]; area: number; n: number; x: number; y: number; z: number; light: number; die: number; out: number }
  const all = new Map<number, Spray>(), P = (i: number, q: number): number => pos[i * 3 + q]!;
  for (let t = 0; t < at.length; t += 3) {
    const a = at[t]!, b = at[t + 1]!, e = at[t + 2]!; if (c.leaf[a] !== 1) continue; const k = find(a); let s = all.get(k); if (!s) all.set(k, (s = { tris: [], area: 0, n: 0, x: 0, y: 0, z: 0, light: 0, die: ((k * 2654435761) >>> 0) / 2 ** 32, out: 0 }));
    const ux = P(b, 0) - P(a, 0), uy = P(b, 1) - P(a, 1), uz = P(b, 2) - P(a, 2), vx = P(e, 0) - P(a, 0), vy = P(e, 1) - P(a, 1), vz = P(e, 2) - P(a, 2);
    s.tris.push(a, b, e); s.area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; for (const i of [a, b, e]) { s.n++; s.x += P(i, 0); s.y += P(i, 1); s.z += P(i, 2); s.light += c.grow[i * 4 + 2]! / 255; }
  }
  // A spray goes as a whole, by its middle: so every shape of the tree ends at the same height.
  const sprays = [...all.values()].filter((s) => { s.x /= s.n; s.y /= s.n; s.z /= s.n; s.light /= s.n; return s.y >= (row.bare ?? 0); }); if (!sprays.length) return new Uint16Array(wood);
  const mid = (q: 'x' | 'y' | 'z'): readonly [number, number] => { let lo = Infinity, hi = -Infinity; for (const s of sprays) { lo = Math.min(lo, s[q]); hi = Math.max(hi, s[q]); } return [(lo + hi) / 2, Math.max(0.1, (hi - lo) / 2)]; }, [mx, rx] = mid('x'), [my, ry] = mid('y'), [mz, rz] = mid('z');
  for (const s of sprays) s.out = row.bare ? s.die : Math.hypot((s.x - mx) / rx, (s.y - my) / ry, (s.z - mz) / rz) + s.light + s.die * 0.3;
  sprays.sort((a, b) => b.out - a.out); let left = (row.leaves?.[d === 1 ? 1 : 0] ?? Infinity) * (row.bare ? 1 : FULLER); const kept: number[] = wood;
  for (const s of sprays) { if (left <= 0) break; left -= s.area; kept.push(...s.tris); }
  return new Uint16Array(kept);
}
/** Without the corners nobody uses any more. */
function compact(g: THREE.BufferGeometry): void {
  const index = g.index!.array as Uint16Array, to = new Int32Array(g.getAttribute('position').count).fill(-1); let n = 0; for (let i = 0; i < index.length; i++) { const v = index[i]!; if (to[v]! < 0) to[v] = n++; index[i] = to[v]!; }
  for (const [name, b] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const was = b.array, size = b.itemSize, now = new (was.constructor as Float32ArrayConstructor)(n * size); for (let v = 0; v < to.length; v++) if (to[v]! >= 0) for (let q = 0; q < size; q++) now[to[v]! * size + q] = was[v * size + q]!; g.setAttribute(name, new THREE.BufferAttribute(now, size, b.normalized)); }
}
