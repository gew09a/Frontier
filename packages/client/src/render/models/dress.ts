import * as THREE from 'three';
import { modelRig, type ModelRig } from './bones.ts';
import { below, shownOf, type ArtIndex, type MaskChannel } from './format.ts';
import { art, bundle, cornersOf, pages, skinReady } from './store.ts';

/**
 * Pieces to bodies. Whatever somebody has on, his own skin, his hair and what he holds become one mesh on one skeleton, so he is one draw like
 * everybody else; which page of the book a corner looks into, and whose colours it takes, is written at the corner.
 */
export interface Dressed {
  readonly key: string; readonly rig: ModelRig;
  /** Whose joints they are, and which set of moves moves them. */
  readonly skeleton: string; readonly moves: string;
  /** From near to far. */
  readonly levels: readonly THREE.BufferGeometry[];
  readonly skins: readonly string[];
  readonly triangles: number; readonly tall: number;
}
/** Colours somebody picked: skin, hair, cloth … (the words of the delivery) → #rrggbb. */
export type Picked = Readonly<Record<string, string>>;
/** Sixteen numbers for the whole body and sixteen for each skin on it: they travel with the bones (characters/rig.ts). */
export const PALETTE_ROWS = 1;

/** Role of the bone something is held at → joint of the rig. */
const HOLDS: Readonly<Record<string, string>> = { grip_r: 'gripR', grip_l: 'gripL', back_weapon: 'back' };
const rigs = new Map<string, ModelRig>(), made = new Map<string, Dressed>(), coming = new Map<string, Promise<Dressed | null>>();
const rigFor = (index: ArtIndex, name: string): ModelRig => { let r = rigs.get(name); if (!r) rigs.set(name, (r = modelRig(index.skeletons[name]!))); return r; };

/** What is ready, or null; then `dress` fetches it. */
export const dressed = (worn: readonly string[]): Dressed | null => made.get(worn.join('+')) ?? null;

/** Fetches what is needed and puts it together. Null: there are no models, or one of these is not among them. */
export function dress(worn: readonly string[]): Promise<Dressed | null> {
  const key = worn.join('+'), index = art(); if (!index || worn.length === 0 || !worn.every((id) => index.pieces[id])) return Promise.resolve(null);
  let p = coming.get(key);
  if (!p) coming.set(key, (p = (async () => {
    const shown = shownOf(index, worn), pieces = shown.map(({ id }) => index.pieces[id]!), skins = [...new Set(pieces.flatMap((q) => q.levels.map((l) => l.skin)))], skeleton = pieces.find((q) => q.kind !== 'weapon')?.skeleton ?? pieces[0]!.skeleton, moves = pieces.find((q) => q.moves)?.moves ?? 'human';
    if (pieces.some((q) => q.kind !== 'weapon' && q.skeleton !== skeleton)) throw new Error('its pieces were made for different bodies');
    await Promise.all([...pieces.map((q) => bundle(q.file)), ...skins.map(skinReady), ...[...new Set(Object.values(index.moves[moves]?.clips ?? {}).map((c) => c.file))].map(bundle)]); await pages().ready();
    const d = sew(key, index, shown, skins, skeleton, moves); made.set(key, d);
    return d;
  })().catch((e: unknown) => { console.warn('[art]', key, e); coming.delete(key); return null; })));
  return p;
}

function sew(key: string, index: ArtIndex, shown: ReturnType<typeof shownOf>, skins: readonly string[], skeleton: string, moves: string): Dressed {
  const rig = rigFor(index, skeleton), book = pages(), bone0 = rig.rig.names.length + PALETTE_ROWS;
  const many = Math.max(...shown.map(({ id }) => index.pieces[id]!.levels.length)), levels = Array.from({ length: many }, (_, level) => {
    const parts = shown.map(({ id, below: under }) => { const p = index.pieces[id]!, l = Math.min(level, p.levels.length - 1), skin = p.levels[l]!.skin; return { c: below(cornersOf(id, l), under), tile: book.at(skin), row: bone0 + skins.indexOf(skin), hand: index.pieces[id]!.kind === 'weapon' ? rig.rig.index[HOLDS[p.grip ?? 'grip_r'] ?? 'gripR'] ?? null : null }; });
    const n = parts.reduce((a, p) => a + p.c.uv.length / 2, 0), m = parts.reduce((a, p) => a + p.c.index.length, 0);
    const position = new Float32Array(n * 3), normal = new Int8Array(n * 4), tangent = new Int8Array(n * 4), smooth = new Int8Array(n * 4), at = new Uint16Array(n * 2), page = new Uint8Array(n * 4), bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4), ix = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
    let v = 0, i = 0;
    for (const { c, tile, row, hand } of parts) {
      const k = c.uv.length / 2; position.set(c.position, v * 3); if (hand !== null) for (let q = 0; q < k * 3; q++) position[v * 3 + q]! += rig.rig.rest[hand * 3 + (q % 3)]!; normal.set(c.normal, v * 4); tangent.set(c.tangent, v * 4); smooth.set(c.smooth, v * 4); weight.set(c.weight, v * 4);
      for (let q = 0; q < k; q++) {
        at[(v + q) * 2] = Math.round((tile.x + (c.uv[q * 2]! / 65535) * tile.size) * 65535); at[(v + q) * 2 + 1] = Math.round((tile.y + (c.uv[q * 2 + 1]! / 65535) * tile.size) * 65535);
        page[(v + q) * 4] = tile.layer; page[(v + q) * 4 + 1] = row; page[(v + q) * 4 + 2] = bone0 - PALETTE_ROWS;
        for (let b = 0; b < 4; b++) bone[(v + q) * 4 + b] = hand ?? rig.to[c.bone[q * 4 + b]!]!;
      }
      for (let q = 0; q < c.index.length; q++) ix[i + q] = c.index[q]! + v;
      v += k; i += c.index.length;
    }
    const g = new THREE.BufferGeometry(), set = (name: string, a: THREE.TypedArray, size: number, unit: boolean): void => { g.setAttribute(name, new THREE.BufferAttribute(a, size, unit)); };
    set('position', position, 3, false); set('normal', normal, 4, true); set('aTurn', tangent, 4, true); set('aSmooth', smooth, 4, true); set('aAt', at, 2, true); set('aPage', page, 4, false); set('skinIndex', bone, 4, false); set('skinWeight', weight, 4, true);
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.name = `model:${key}:${level}`;
    return g;
  });
  return { key, rig, skeleton, moves, levels, skins, triangles: levels[0]!.index!.count / 3, tall: levels[0]!.boundingBox!.max.y };
}

/** `keeps`: whatever is lighter than that (0..1, linear light) keeps its own colour under a tint: horns, teeth, claws. `shade`: how light the rest is, 1 as painted. */
export interface Coat { readonly keeps?: number; readonly shade?: number }
const CHANNELS: readonly MaskChannel[] = ['R', 'G', 'B', 'A'], colour = new THREE.Color();
/**
 * Columns of a skin's sixteen numbers: what its first, second, third and fourth colour is multiplied with; behind the first, 1 if it glows instead, behind the second, 1 if the first is laid over grey.
 * The first sixteen are for all of it: a tint and how much of it, and a hue for whatever glows on it, 1 behind it if there is one.
 */
export function paletteOf(d: Dressed, picked: Picked = {}, tint?: readonly [hex: string, k: number], light?: string, coat: Coat = {}): Float32Array {
  const index = art()!, out = new Float32Array((PALETTE_ROWS + d.skins.length) * 16);
  // A tint of more than all of it bleaches, one below nothing darkens: the same as `shade`, said shorter.
  if (tint) { const k = tint[1]; colour.set(tint[0]); out.set([colour.r, colour.g, colour.b, k < 0 ? 1 : Math.min(1, k)]); out.set([coat.keeps ?? 0, coat.shade ?? (k > 1 ? k : k < 0 ? -k : 1)], 8); }
  if (light) { colour.set(light); const most = Math.max(colour.r, colour.g, colour.b, 0.01); out.set([colour.r / most, colour.g / most, colour.b / most, 1], 4); }
  d.skins.forEach((id, i) => {
    const s = index.skins[id]!, o = (PALETTE_ROWS + i) * 16, plain = colour.setRGB(s.neutral, s.neutral, s.neutral, THREE.SRGBColorSpace).r;
    CHANNELS.forEach((c, k) => { const w = s.colours[c]; if (!w) { out.set([1, 1, 1], o + k * 4); return; } colour.set(picked[w.what] ?? w.usual); out.set([colour.r / plain, colour.g / plain, colour.b / plain], o + k * 4); });
    out[o + 3] = s.glow ? 1 : 0;
    // Cloth may have come in a colour of its own; whoever picks another one wants that one, and not the two on top of each other.
    if (s.colours.R?.what === 'cloth' && picked.cloth) out[o + 7] = 1;
  });
  return out;
}
