import * as THREE from 'three';
import type { ModelRig } from './bones.ts';
import type { Tile } from './book.ts';
import { below, STRING, type ArtIndex } from './format.ts';
import { cornersOf } from './store.ts';

/** Sixteen numbers for the whole body and sixteen for each skin on it: they travel with the bones (characters/rig.ts). */
export const PALETTE_ROWS = 1;
/** Role of the bone something is held at → joint of the rig. */
const HOLDS: Readonly<Record<string, string>> = { grip_r: 'gripR', grip_l: 'gripL', back_weapon: 'back' };
/** Or any joint by its own name: an iron round a forearm hangs at `foreR`. */
const jointOf = (rig: ModelRig, at: string): number | null => rig.rig.index[HOLDS[at] ?? at] ?? rig.rig.index.gripR ?? null;
/** A cloak hangs so far off the back, and a quiver on it as far, metres. */
const CLOAK_M = 0.1;
/** One piece on somebody. `below`: of hair under a hat, where it begins to show. `grip`: where a weapon is, if not where it is usually held. `row`: whose colours it takes, of the rows behind the bones. */
export interface Sewn { readonly id: string; readonly below: number; readonly grip?: string | undefined }
/** Colours of one skin: the same shirt may be on somebody twice, dyed two ways. */
export interface Row { readonly skin: string; readonly coat: number }

/**
 * Pieces to a body, as simple as `level` says. Whatever somebody has on, his own skin, his hair and what he holds become one mesh on one skeleton, so he
 * is one draw like everybody else; which page of the book a corner looks into, and whose colours it takes, is written at the corner.
 */
export function sew(name: string, index: ArtIndex, shown: readonly (Sewn & { coat: number })[], rows: readonly Row[], rig: ModelRig, level: number, at0: (skin: string) => Tile): THREE.BufferGeometry {
  const bone0 = rig.rig.names.length + PALETTE_ROWS, string = rig.rig.index.string ?? 0;
  const parts = shown.map(({ id, below: under, grip, coat }) => { const p = index.pieces[id]!, l = Math.min(level, p.levels.length - 1), skin = p.levels[l]!.skin; return { c: below(cornersOf(id, l), under), tile: at0(skin), row: bone0 + rows.findIndex((r) => r.skin === skin && r.coat === coat), hand: p.kind === 'weapon' ? jointOf(rig, grip ?? p.grip ?? 'grip_r') : null, size: p.kind === 'weapon' && HOLDS[grip ?? p.grip ?? 'grip_r'] ? rig.items : 1, back: grip === 'over' ? CLOAK_M : 0 }; });
  const n = parts.reduce((a, p) => a + p.c.uv.length / 2, 0), m = parts.reduce((a, p) => a + p.c.index.length, 0);
  const position = new Float32Array(n * 3), normal = new Int8Array(n * 4), tangent = new Int8Array(n * 4), smooth = new Int8Array(n * 4), at = new Uint16Array(n * 2), page = new Uint8Array(n * 4), bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4), ix = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  let v = 0, i = 0;
  for (const { c, tile, row, hand, size, back } of parts) {
    const k = c.uv.length / 2; position.set(c.position, v * 3); if (hand !== null) for (let q = 0; q < k * 3; q++) position[v * 3 + q] = position[v * 3 + q]! * size + rig.rig.rest[hand * 3 + (q % 3)]!; if (back) for (let q = 0; q < k; q++) position[(v + q) * 3 + 2]! -= back; normal.set(c.normal, v * 4); tangent.set(c.tangent, v * 4); smooth.set(c.smooth, v * 4); weight.set(c.weight, v * 4);
    for (let q = 0; q < k; q++) {
      at[(v + q) * 2] = Math.round((tile.x + (c.uv[q * 2]! / 65535) * tile.size) * 65535); at[(v + q) * 2 + 1] = Math.round((tile.y + (c.uv[q * 2 + 1]! / 65535) * tile.size) * 65535);
      page[(v + q) * 4] = tile.layer; page[(v + q) * 4 + 1] = row; page[(v + q) * 4 + 2] = bone0 - PALETTE_ROWS;
      for (let b = 0; b < 4; b++) { const own = c.bone[q * 4 + b]!; bone[(v + q) * 4 + b] = hand === null ? rig.to[own]! : own === STRING ? string : hand; }
    }
    for (let q = 0; q < c.index.length; q++) ix[i + q] = c.index[q]! + v;
    v += k; i += c.index.length;
  }
  const g = new THREE.BufferGeometry(), set = (what: string, a: THREE.TypedArray, size: number, unit: boolean): void => { g.setAttribute(what, new THREE.BufferAttribute(a, size, unit)); };
  set('position', position, 3, false); set('normal', normal, 4, true); set('aTurn', tangent, 4, true); set('aSmooth', smooth, 4, true); set('aAt', at, 2, true); set('aPage', page, 4, false); set('skinIndex', bone, 4, false); set('skinWeight', weight, 4, true);
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.name = `model:${name}:${level}`;
  return g;
}
