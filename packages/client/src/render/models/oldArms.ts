import * as THREE from 'three';
import { carryPack } from '../characters/bodies/carry.ts';
import { garment } from '../characters/outfits/catalogue.ts';
import { rigOf } from '../characters/outfits/dress.ts';
import { FRAMES } from '../characters/outfits/frames.ts';
import type { Pack } from '../characters/outfits/pack.ts';
import { paletteOf } from '../characters/outfits/palettes.ts';
import { sew } from '../characters/outfits/tailor.ts';
import type { Tailor } from '../characters/outfits/types.ts';
import type { Corners } from './format.ts';
import type { Flat } from './paint.ts';
import { art, lend } from './store.ts';

/**
 * Axes, clubs, daggers, picks, the crate on somebody's back: nobody has made models of them yet, and one has to see what somebody has in his hand. So ours are
 * lent to modelled people: their corners as they are, and their colours as a picture of a few hundred squares. As soon as a delivery has the thing (people.ts), this is not asked any more.
 */
const known = new Map<string, string | null>(), ACROSS = 16;
/** Id of a piece like any other, or null: there is no such thing. `look`: `mainhand/axe_plain/iron`, or `pack`. */
export function oldArm(look: string): string | null {
  const id = `=${look}`; if (known.has(id)) return known.get(id)!;
  if (!art()) return null;
  let done: string | null = null; try { if (make(id, look)) done = id; } catch (e) { console.warn('[art] cannot lend', look, e); }
  known.set(id, done);
  return done;
}
function make(id: string, look: string): boolean {
  const crate = look === 'pack', left = look.startsWith('offhand'), rig = rigOf('warrior'), frame = FRAMES.warrior, g = crate ? null : garment(left ? 'offhand' : 'mainhand', look, 'warrior');
  const build = (b: Tailor): void => { if (g) g.piece.build(b); else carryPack(b); }, p = sew({ rig, home: frame, frame, pal: g?.pal ?? paletteOf('undyed'), with: { skirt: false, bulk: false, cloak: false, hooded: false }, held: g !== null }, build);
  const from = rig.index[crate ? 'carry' : left ? 'gripL' : 'gripR']!, on = new Set([from, ...rig.names.flatMap((n, i) => (rig.parent[i] === from && !n.startsWith('glow') ? [i] : []))]);
  // A crate hangs a hand lower on a painted back than on ours, whose heads are larger.
  const zero = [0, 1, 2].map((k) => rig.rest[from * 3 + k]! + (crate && k === 1 ? 0.16 : 0));
  // What hangs elsewhere, a quiver on the back, is no arm.
  const corners = cut(p, [...p.idx, ...p.fine], on, zero); if (corners.index.length === 0) return false;
  const picture = colours(p, corners.at), levels = [corners, cut(p, [...p.idx], on, zero)].map((c) => ({ ...c.c, uv: Uint16Array.from(c.at.flatMap((v) => { const n = picture.of(v); return [(((n % ACROSS) + 0.5) / ACROSS) * 65535, ((Math.floor(n / ACROSS) + 0.5) / ACROSS) * 65535]; })) }));
  lend(id, { kind: 'weapon', skeleton: 'human', file: '', levels: levels.map((c) => ({ at: 0, verts: c.uv.length / 2, tris: c.index.length / 3, skin: id })), hides: [], grip: crate ? 'back_weapon' : left ? 'grip_l' : 'grip_r', ...(g?.weapon ? { weapon: g.weapon } : {}) }, levels, picture.flat);
  return true;
}
/** Those of its triangles that hang on these joints, seen from the first of them. `at`: which corner of the old one each of them was. */
function cut(p: Pack, index: readonly number[], on: ReadonlySet<number>, zero: ArrayLike<number>): { c: Corners; at: number[]; index: readonly number[] } {
  const main = (v: number): number => { let k = 0; for (let q = 1; q < 4; q++) if (p.sw[v * 4 + q]! > p.sw[v * 4 + k]!) k = q; return p.si[v * 4 + k]!; }, now = new Map<number, number>(), at: number[] = [], out: number[] = [];
  for (let i = 0; i < index.length; i += 3) { const t = [index[i]!, index[i + 1]!, index[i + 2]!]; if (!t.every((v) => on.has(main(v)))) continue; for (const v of t) { let k = now.get(v); if (k === undefined) { now.set(v, (k = at.length)); at.push(v); } out.push(k); } }
  const n = at.length, position = new Float32Array(n * 3), four = (a: Int8Array): Int8Array => Int8Array.from(at.flatMap((v) => [a[v * 4]!, a[v * 4 + 1]!, a[v * 4 + 2]!, 0]));
  at.forEach((v, i) => { for (let k = 0; k < 3; k++) position[i * 3 + k] = p.pos[v * 3 + k]! - zero[k]!; });
  return { at, index: out, c: { position, normal: four(p.nor), tangent: new Int8Array(n * 4), smooth: four(p.smo), uv: new Uint16Array(n * 2), bone: new Uint8Array(n * 4), weight: Uint8Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 255)), index: Uint16Array.from(out) } };
}
const c = new THREE.Color();
/** Beside painted steel and wood ours is gaudy: less colour, less light. */
const DULL = 0.3, DARK = 0.72;
/** Every colour on it once, in a square of its own, and beside it what of that is light. */
function colours(p: Pack, at: readonly number[]): { flat: Flat; of(corner: number): number } {
  const key = (v: number, bits: number): string => { c.setRGB(p.col[v * 3]! / 65535, p.col[v * 3 + 1]! / 65535, p.col[v * 3 + 2]! / 65535); if (p.fx[v * 4]! <= 100) { const l = (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) * DARK; c.setRGB(c.r * DARK * (1 - DULL) + l * DULL, c.g * DARK * (1 - DULL) + l * DULL, c.b * DARK * (1 - DULL) + l * DULL); } c.convertLinearToSRGB(); const f = (x: number): number => Math.round(Math.max(0, Math.min(1, x)) * ((1 << bits) - 1)); return `${f(c.r)},${f(c.g)},${f(c.b)},${p.fx[v * 4]! > 100 ? 1 : 0}`; };
  let bits = 7, all = new Map<string, number>(); for (; bits > 2; bits--) { all = new Map(); for (const v of at) { const k = key(v, bits); if (!all.has(k)) all.set(k, all.size); } if (all.size <= ACROSS * ACROSS) break; }
  const d = new Uint8Array(ACROSS * ACROSS * 4).fill(255), lit = new Uint8Array(ACROSS * ACROSS * 4), full = (1 << bits) - 1; let shines = false;
  for (const [k, n] of all) { const [r, g, b, l] = k.split(',').map(Number) as [number, number, number, number]; [r, g, b].forEach((x, q) => { d[n * 4 + q] = Math.round((x / full) * 255); if (l) lit[n * 4 + q] = d[n * 4 + q]!; }); if (l) shines = true; }
  return { flat: { w: ACROSS, h: ACROSS, d, ...(shines ? { lit } : {}) }, of: (v) => all.get(key(v, bits)) ?? 0 };
}
