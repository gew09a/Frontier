import { block, join, loft, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../characters/body.ts';
import { bigHead, hideWeights, trunk } from '../../characters/bodies/beast-kit.ts';
import { H as BIG, WOLF_FIT, WOLF_RIG, wolfBody } from '../../characters/bodies/wolves.ts';
import { wolfAnims } from '../../characters/clips/fourlegs.ts';
import { horn } from '../../characters/parts.ts';
import type { Hues } from './hues.ts';
import { boneOf, flat } from './pieces.ts';
import type { Much } from './vhar.ts';

/** Their dogs, on the bones of the Southwood's wolves. The one that goes to war has a collar one does not take hold of, and paint on him like everybody else. */
const RIB: readonly (readonly [string, number])[] = [['hips', -0.36], ['spine', 0.1], ['spine', 0.26], ['chest', 0.5]], NECK: readonly (readonly [string, number])[] = [['spine', 0.34], ['chest', 0.46], ['chest', 0.56]];
const base = { rig: WOLF_RIG, anim: wolfAnims(WOLF_FIT), height: 1.3, rim: '#ffe2bd', rimStrength: 0.7, muzzle: { bone: 'head', at: [0, -0.02, 0.32] as V3 }, glows: [] as string[] };
export const hound = (H: Hues, k: Much): CharacterDefinition => ({ ...base, build(body) {
  wolfBody(body, { back: H.furDark, flank: H.fur, belly: H.light, legs: H.dark, muzzle: H.shade, dark: H.second, eye: H.eye, ruff: 1.05, skin: H.skin }); const b = bigHead(body, BIG), neck = hideWeights(b, NECK), rib = hideWeights(b, RIB);
  b.part('root', trunk([{ z: 0.42, y: 0.99, w: 0.2, h: 0.25, lean: -0.35 }, { z: 0.52, y: 1.04, w: 0.195, h: 0.24, lean: -0.38 }], 10), { c: H.dark, v: 0.08 }, neck);
  b.part('root', join(...Array.from({ length: 7 }, (_, i) => { const a = -1.7 + (i / 6) * 3.4, s = Math.sin(a), c = Math.cos(a); return horn([[s * 0.19, 1.02 + c * 0.23, 0.47], [s * 0.27, 1.03 + c * 0.33, 0.45], [s * 0.31, 1.03 + c * 0.42, 0.38]], 0.036, 4); })), boneOf(H), neck);
  // Three fingers of paint over the ribs, and whoever has been out before has a hand's breadth more.
  const paint: Paint = flat(H.paint); b.part('root', join(...[-1, 1].flatMap((s) => [0, 1, ...(k > 0 ? [2] : [])].map((i) => xf(block(0.014, 0.26, 0.055), { p: [s * (0.196 - i * 0.016), 0.9, 0.19 - i * 0.1], r: [0.35, 0, s * 0.16] })))), paint, rib);
} });
/** Knows everybody. He was somebody's lunch once and was let off. */
export const dog = (H: Hues): CharacterDefinition => ({ ...base, build(body) {
  wolfBody(body, { back: H.hide, flank: H.light, belly: H.bone, legs: H.light, muzzle: H.bone, dark: H.dark, eye: '#4a3222', ruff: 0.78, skin: H.skin }); const b = bigHead(body, BIG), neck = hideWeights(b, NECK);
  b.part('root', trunk([{ z: 0.44, y: 1.0, w: 0.185, h: 0.235, lean: -0.35 }, { z: 0.5, y: 1.035, w: 0.182, h: 0.228, lean: -0.38 }], 10), { c: H.rag, v: 0.06 }, neck); b.part('root', xf(loft([{ y: -0.05, r: 0.012 }, { y: 0.03, r: 0.035 }], { n: 6 }), { p: [0, 0.77, 0.56] }), boneOf(H), neck);
} });
