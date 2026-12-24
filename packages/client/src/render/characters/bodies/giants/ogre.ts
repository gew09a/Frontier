import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, cloth, clothRow, dome, join, loft, rock, tube, warp, xf, type Facet, type Paint, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { drumAnims, ogreAnims } from '../../clips/monsters/giant.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { castGlow, eyes, horn, limb, OUTLINES } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { tufts } from '../beast-kit.ts';
import { bigFist, bigFoot, IRON, lump, OLDWOOD, ring, ROPE, wheel } from './kit.ts';

/** Ogres of the downs: three metres of appetite, dressed out of other people's farmyards. */

const RIG = (more: readonly ExtraBone[]): RigSpec => ({
  hipY: 1.14, hipW: 0.31, thigh: 0.47, shin: 0.42, ankle: 0.2, toe: 0.32, heel: 0.16,
  spineY: 1.36, chestY: 1.78, neckY: 2.3, neckZ: 0.36, shoulderX: 0.76, shoulderY: 2.2, upperArm: 0.68, foreArm: 0.66,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 1.24, 0.46], drive: { k: 'skirt', face: 'F', amount: 0.7 } }, { name: 'skirtB', parent: 'hips', pos: [0, 1.24, -0.38], drive: { k: 'skirt', face: 'B', amount: 0.7 } },
    { name: 'jaw', parent: 'head', pos: [0, 2.3, 0.42], drive: { k: 'jaw' } },
    // The belly arrives a moment after the rest of him.
    { name: 'gut', parent: 'spine', pos: [0, 1.72, 0.1], drive: { k: 'cloth', stiff: 95, lift: 0.02, back: 0, min: -0.12, max: 0.14, flutter: 0.3, wag: 0.02 } },
    ...more,
  ],
});

interface Flesh { skin: string; dark: string; pale: string; blotch: string; nail: string; eye: string }
/** Everything that is ogre: gut, arms, a face like a dropped pie. */
function flesh(b: Body, o: Flesh, fat = 1): void {
  const skin: Paint = { c: (f: Facet) => (f.ny > 0.55 ? o.dark : f.g % 13 === 0 ? o.blotch : o.skin), v: 0.09, top: 0.16 }, pale: Paint = { c: (f) => (f.g % 11 === 0 ? o.blotch : o.pale), v: 0.08, top: 0.14 }, dark: Paint = { c: o.dark, v: 0.09 }, nail: Paint = { c: o.nail, v: 0.08, top: 0.2 };
  b.part('hips', loft([{ y: -0.32, rx: 0.3, rz: 0.28 }, { y: -0.06, rx: 0.5, rz: 0.45, sq: 0.2 }, { y: 0.2, rx: 0.54, rz: 0.49, z: 0.02 }], { n: 11 }), dark);
  b.part('gut', loft([{ y: -0.56, rx: 0.36, rz: 0.34, z: 0.14 }, { y: -0.42, rx: 0.56 * fat, rz: 0.53 * fat, z: 0.16 }, { y: -0.18, rx: 0.65 * fat, rz: 0.63 * fat, z: 0.16 }, { y: 0.06, rx: 0.63 * fat, rz: 0.57 * fat, z: 0.09 }, { y: 0.26, rx: 0.58, rz: 0.46, z: 0.02 }], { n: 13 }), { ...pale, c: (f) => (f.nz < 0.05 ? o.skin : f.g % 11 === 0 ? o.blotch : o.pale) });
  b.part('gut', lump(3, 0.05, [1, 1.2, 0.5], [0, -0.26, 0.77 * fat]), { c: o.blotch, v: 0.05, line: 0 });
  b.part('chest', loft([{ y: -0.12, rx: 0.6, rz: 0.46, z: 0.04 }, { y: 0.12, rx: 0.67, rz: 0.49, z: 0.05, sq: 0.15 }, { y: 0.34, rx: 0.68, rz: 0.46, z: 0.05, sq: 0.2 }, { y: 0.52, rx: 0.52, rz: 0.38, z: 0.08 }, { y: 0.62, rx: 0.28, rz: 0.26, z: 0.16 }], { n: 13 }), skin);
  for (const s of [-1, 1]) b.part('chest', lump(5, 1, [0.29, 0.17, 0.13], [s * 0.25, 0.08, 0.48], [0.15, s * 0.25, s * 0.12]), pale);
  // Rolls at the back of the neck.
  b.part('chest', join(lump(6, 1, [0.4, 0.14, 0.22], [0, 0.56, -0.14], [0.4, 0, 0]), lump(7, 1, [0.3, 0.12, 0.16], [0, 0.66, 0.02], [0.3, 0, 0])), skin);

  b.part('head', loft([{ y: -0.12, rx: 0.2, rz: 0.2, z: -0.02 }, { y: 0.02, rx: 0.235, rz: 0.25, z: 0.03 }, { y: 0.16, rx: 0.215, rz: 0.235, z: 0.02 }, { y: 0.32, rx: 0.17, rz: 0.19, z: -0.02 }, { y: 0.4, rx: 0.08, rz: 0.1, z: -0.04 }], { n: 10 }), skin);
  b.part('head', xf(block(0.42, 0.1, 0.16, { bev: 0.035, tx: 0.84, n: 8 }), { p: [0, 0.175, 0.2], r: [0.25, 0, 0] }), skin);
  eyes(b, [0, 0.1, 0.268], 0.1, 0.062, 0.036, { c: o.eye, glow: 0.5 }, 0.28);
  // Nose: broken left, broken right, left as it was.
  b.part('head', join(lump(8, 1, [0.075, 0.085, 0.085], [0.02, 0.04, 0.29]), lump(9, 1, [0.045, 0.04, 0.045], [-0.05, 0.0, 0.3]), lump(9, 1, [0.045, 0.04, 0.045], [0.085, 0.005, 0.295])), { ...skin, c: o.blotch });
  b.part('jaw', loft([{ y: -0.2, rx: 0.15, rz: 0.13, z: 0.05 }, { y: -0.11, rx: 0.25, rz: 0.23, z: 0.04 }, { y: -0.0, rx: 0.235, rz: 0.22, z: 0.02, sq: 0.2 }], { n: 9 }), pale);
  b.part('jaw', lump(4, 1, [0.2, 0.09, 0.15], [0, -0.2, -0.02]), pale);
  b.part('jaw', horn([[0.13, -0.02, 0.2], [0.16, 0.08, 0.24], [0.15, 0.19, 0.22]], 0.048, 6), nail);
  b.part('jaw', loft([{ y: -0.02, r: 0.045, x: -0.13, z: 0.2 }, { y: 0.06, r: 0.04, x: -0.145, z: 0.225, tx: 0.4 }], { n: 6 }), nail);
  b.part('jaw', join(...[-0.06, 0.0, 0.065].map((x, i) => xf(block(0.045, 0.05 + (i % 2) * 0.02, 0.03, { bev: 0.01, tx: 0.8 }), { p: [x, 0.01, 0.225] }))), nail);
  for (const s of [-1, 1]) b.part('head', join(horn([[s * 0.2, 0.12, -0.02], [s * 0.32, 0.16, -0.05], [s * 0.4, 0.13, -0.1]], 0.07, 5), lump(2, 1, [0.03, 0.05, 0.05], [s * 0.24, 0.06, 0.0])), skin);

  b.sides((s, n) => {
    b.part(`pad${n}`, lump(11 + s, 1, [0.3, 0.27, 0.31], [s * 0.02, 0.0, 0]), skin);
    b.part(`arm${n}`, limb(0.68, 0.255, 0.165, { bulge: 0.1, n: 9 }), skin);
    b.part(`fore${n}`, limb(0.66, 0.18, 0.15, { bulge: 0.42, at: 0.36, n: 9 }), skin);
    bigFist(b, s, n, 0.36, { ...skin, c: o.skin }, nail);
    b.part(`leg${n}`, limb(0.47, 0.3, 0.2, { bulge: 0.02, n: 9 }), skin);
    b.part(`shin${n}`, limb(0.42, 0.215, 0.165, { bulge: 0.12, n: 9 }), skin);
    b.part(`shin${n}`, lump(5, 1, [0.13, 0.12, 0.08], [0, 0.0, 0.17]), skin);
    bigFoot(b, n, 0.2, 0.2, 0.44, { ...skin, c: o.skin }, nail);
  });
}

const WOOL: Paint = { c: (f) => (f.g % 4 === 0 ? '#8d8068' : f.ny > 0.3 ? '#d3c5a6' : '#b3a485'), v: 0.12, top: 0.14 };
/** Apron of raw fleeces, legs and all, over sacking. */
function kilt(b: Body, sack: string): void {
  b.part('hips', loft([{ y: 0.02, rx: 0.57, rz: 0.52, z: 0.03 }, { y: 0.14, rx: 0.59, rz: 0.54, z: 0.04 }, { y: 0.21, rx: 0.57, rz: 0.52, z: 0.05 }], { n: 12 }), ROPE);
  const sheet = (w: number, len: number, seed: number) => cloth({ w0: w, w1: w * 0.92, len, cols: 6, rows: 4, thick: 0.05, curl: 0.12, belly: 0.04, hem: (u) => 0.1 * Math.sin(u * 8 + seed) });
  b.part('skirtF', sheet(0.8, 0.52, 0), { c: (f) => (clothRow(f.g, 6) >= 3 ? '#6b5a48' : sack), v: 0.12, fade: [-0.6, 0, 0.7] }); b.part('skirtB', xf(sheet(0.92, 0.6, 2), { r: [0, Math.PI, 0] }), { c: sack, v: 0.12, fade: [-0.6, 0, 0.7] });
  const tuft: [V3, V3, number][] = [];
  for (let i = 0; i < 9; i++) { const x = ((i % 5) - 2) * 0.13 + (i > 4 ? 0.06 : 0), y = i > 4 ? -0.24 : -0.02; tuft.push([[x, y, 0.05], [x * 1.12, y - 0.2, 0.12], 0.085]); }
  b.part('skirtF', tufts(tuft, 5), WOOL);
}

/** Head of the household: one gatepost, one cartwheel, one cooking pot. The household is not using them any more. */
const OGRE_RIG = RIG([
  { name: 'rock', parent: 'handL', pos: [0.76, 0.86, 0], drive: { k: 'prop' } }, { name: 'ladle', parent: 'hips', pos: [-0.5, 1.24, 0.24], drive: { k: 'hang', stiff: 24, swing: 0.2 } }, { name: 'rope', parent: 'handR', pos: [-0.76, 0.86, 1.5], drive: { k: 'hang', stiff: 20, swing: 0.5 } },
]);
export const ogre: CharacterDefinition = {
  rig: OGRE_RIG, anim: laid(ogreAnims(OGRE_RIG, { sp: 0.2, ch: 0.16, hd: -0.3 }), 0.3), height: 2.82, radius: 1.0, rim: '#ffdcb4', rimStrength: 0.7,
  muzzle: { bone: 'handL', at: [0, -0.3, 0.1] }, glows: [],
  build(b) {
    flesh(b, { skin: '#a8805c', dark: '#7d5a44', pale: '#c39c74', blotch: '#a96a52', nail: '#cdb78c', eye: '#f7d98a' });
    kilt(b, '#7e6a4e');
    // Cooking pot, worn low. The handle goes under the chin; the last stew goes down the back.
    b.part('head', loft([{ y: 0.18, rx: 0.285, rz: 0.29, z: -0.02 }, { y: 0.225, rx: 0.3, rz: 0.305, z: -0.02 }, { y: 0.25, rx: 0.27, rz: 0.275, z: -0.02 }, { y: 0.42, rx: 0.285, rz: 0.29, z: -0.03 }, { y: 0.55, rx: 0.2, rz: 0.2, z: -0.03 }, { y: 0.585, rx: 0.08, rz: 0.08, z: -0.03 }], { n: 12 }), IRON);
    b.part('head', join(...[0, 1, 2].map((i) => horn([[Math.sin(i * 2.1) * 0.17, 0.54, Math.cos(i * 2.1) * 0.17 - 0.03], [Math.sin(i * 2.1) * 0.21, 0.62, Math.cos(i * 2.1) * 0.21 - 0.03], [Math.sin(i * 2.1) * 0.2, 0.68, Math.cos(i * 2.1) * 0.2 - 0.03]], 0.05, 5))), IRON);
    b.part('head', tube([[0.29, 0.25, -0.02], [0.33, 0.02, 0.08], [0.24, -0.2, 0.16], [0, -0.3, 0.2], [-0.24, -0.2, 0.16], [-0.33, 0.02, 0.08], [-0.29, 0.25, -0.02]], [0.016, 0.018, 0.018, 0.018, 0.018, 0.018, 0.016], 5), IRON);
    b.part('head', join(tube([[0.12, 0.56, 0.08], [0.18, 0.44, 0.23], [0.19, 0.3, 0.27]], [0.03, 0.042, 0.016], 5), tube([[-0.05, 0.57, 0.12], [-0.08, 0.47, 0.24], [-0.09, 0.38, 0.27]], [0.024, 0.03, 0.012], 5)), { c: '#8a5a36', v: 0.1, line: 0.5 });
    // Cartwheel on the shoulder, two spokes and a farmer short.
    const w = wheel(0.46, [2, 5]), on = { p: [0.16, 0.12, 0.02] as V3, r: [0, Math.PI / 2, 0.42] as V3 };
    b.part('padL', xf(w.wood, on), OLDWOOD); b.part('padL', xf(w.iron, on), IRON);
    b.part('chest', tube([[0.62, 0.52, 0.2], [0.2, 0.3, 0.52], [-0.3, -0.02, 0.5], [-0.58, -0.1, 0.2], [-0.5, 0.05, -0.3], [0, 0.35, -0.44], [0.5, 0.52, -0.24]], [0.034, 0.036, 0.036, 0.036, 0.036, 0.036, 0.034], 5), ROPE);
    // Gatepost: hinge, half a rail, and the rope that kept the gate shut.
    const post = toGrip(warp(block(0.17, 2.5, 0.17, { bev: 0.025, y0: -0.62, tx: 1.3, tz: 1.3 }), (x, y, z) => [x + Math.sin(y * 2.2) * 0.03, y, z + Math.cos(y * 1.7) * 0.02]));
    b.part('handR', post, OLDWOOD);
    b.part('handR', toGrip(join(xf(loft([{ y: 0, rx: 0.13, rz: 0.13, sq: 1 }, { y: 0.12, rx: 0.15, rz: 0.15, sq: 1 }, { y: 0.26, rx: 0.02, rz: 0.02 }], { n: 4, phase: Math.PI / 4 }), { p: [0.02, 1.86, 0] }))), OLDWOOD);
    b.part('handR', toGrip(join(xf(block(0.27, 0.12, 0.27, { bev: 0.02 }), { p: [0.02, 1.62, 0] }), xf(block(0.25, 0.1, 0.25, { bev: 0.02 }), { p: [0.03, 1.0, 0] }), xf(block(0.5, 0.09, 0.05, { bev: 0.015 }), { p: [0.32, 1.62, 0.06] }), xf(loft([{ y: -0.08, r: 0.05 }, { y: 0.08, r: 0.05 }], { n: 6 }), { p: [0.58, 1.62, 0.06] }))), IRON);
    b.part('handR', toGrip(join(xf(block(0.6, 0.13, 0.05, { bev: 0.015, tx: 0.9 }), { p: [-0.33, 1.32, 0.08], r: [0, 0, 0.12] }), horn([[-0.6, 1.36, 0.08], [-0.72, 1.33, 0.08], [-0.82, 1.38, 0.08]], 0.055, 4))), { c: '#6b5444', v: 0.12, top: 0.2 });
    b.part('handR', toGrip(join(...[[0.13, 1.44], [-0.1, 1.76], [0.12, 1.22]].map(([x, y]) => horn([[x!, y!, 0], [x! * 1.8, y! + 0.03, 0.02], [x! * 2.5, y! + 0.02, 0.03]], 0.026, 4)))), IRON);
    b.part('rope', join(tube([[0, 0.05, 0], [0.03, -0.2, 0.02], [0, -0.42, 0]], [0.026, 0.026, 0.024], 5), lump(3, 0.055, [1, 1.1, 1], [0, -0.44, 0])), ROPE);
    // At the belt: a ladle, and tomorrow's lunch.
    b.part('ladle', join(tube([[0, 0.05, 0.04], [0, -0.44, 0.06]], [0.018, 0.016], 5), xf(loft([{ y: -0.06, r: 0.05 }, { y: 0, r: 0.1 }, { y: 0.03, r: 0.105 }], { n: 8 }), { p: [0, -0.5, 0.1] })), IRON);
    b.part('hips', join(lump(7, 1, [0.12, 0.2, 0.12], [0.54, -0.08, 0.22]), tube([[0.54, 0.1, 0.22], [0.53, 0.2, 0.2]], [0.035, 0.03], 5)), { c: '#9b5a48', v: 0.1, top: 0.2 }); b.part('hips', join(lump(7, 0.055, [1, 1, 1], [0.555, -0.28, 0.23]), lump(8, 0.045, [1, 1, 1], [0.52, -0.31, 0.23])), { c: PAL.cream, v: 0.06 });
    b.part('rock', xf(rock(mulberry32(31), 0.42, { detail: 1, cuts: 8 }), { p: [0, -0.4, 0.12] }), { c: '#8d8576', v: 0.14, top: 0.26 });
  },
};

const FEATHERS: readonly ExtraBone[] = [-1, 0, 1].map((i): ExtraBone => ({ name: `plume${i + 1}`, parent: 'chest', pos: [i * 0.4, 2.36 - Math.abs(i) * 0.1, -0.24], drive: { k: 'cloth', stiff: 40, lift: 0.05, back: 0.35, min: 0.05, max: 1.1, side: i * 0.2, flutter: 1.4 } }));
const SHAMAN_RIG = RIG([
  ...FEATHERS, { name: 'glowD', parent: 'handL', pos: [0.76, 0.98, 0.2], drive: { k: 'glow' } },
  ...[0, 1, 2].map((i): ExtraBone => ({ name: `bone${i}`, parent: 'handL', pos: [0.52 + i * 0.24, 0.5, 0.1], drive: { k: 'hang', stiff: 26 + i * 4, swing: 0.4 } })),
]);
/** The one who tells the others when. An ox looked at him wrong; he has been looking out of it ever since. */
export const ogreShaman: CharacterDefinition = {
  rig: SHAMAN_RIG, anim: laid(drumAnims(SHAMAN_RIG, { sp: 0.3, ch: 0.2, hd: -0.44 }), -0.1), height: 2.9, radius: 1.0, rim: '#ffd9a0', rimStrength: 0.8,
  muzzle: { bone: 'handL', at: [0, 0.1, 0.3] }, glows: ['glowD'], castTint: '#ff9b4a',
  build(b) {
    flesh(b, { skin: '#8f8a72', dark: '#5f5c4e', pale: '#b0a88a', blotch: '#7d6f5c', nail: '#bfae86', eye: '#ffb648' }, 0.92);
    kilt(b, '#5e4a3e');
    // Ox skull pulled down to the nose, horns longer than the ox had any use for.
    const bone: Paint = { c: (f) => (f.ny > 0.4 ? '#ece0c2' : '#cbb88f'), v: 0.08, top: 0.16 };
    b.part('head', loft([{ y: 0.06, rx: 0.12, rz: 0.1, z: 0.36, sq: 0.3 }, { y: 0.16, rx: 0.15, rz: 0.16, z: 0.28, sq: 0.3 }, { y: 0.3, rx: 0.24, rz: 0.24, z: 0.1, sq: 0.25 }, { y: 0.42, rx: 0.27, rz: 0.24, z: 0.0, sq: 0.25 }, { y: 0.5, rx: 0.18, rz: 0.17, z: -0.04 }], { n: 10 }), bone);
    for (const s of [-1, 1]) { b.part('head', xf(rock(mulberry32(5), 0.062, { detail: 0, cuts: 0, squash: [1, 0.8, 0.7] }), { p: [s * 0.16, 0.3, 0.27] }), { c: '#241a1c', line: 0, v: 0 }); b.part('head', xf(rock(mulberry32(5), 0.026, { detail: 0, cuts: 0 }), { p: [s * 0.16, 0.295, 0.31] }), { c: '#ffb648', glow: 0.95, line: 0, v: 0 }); }
    b.part('head', join(...[-1, 1].map((s) => xf(block(0.035, 0.06, 0.02), { p: [s * 0.045, 0.1, 0.46], r: [0, 0, s * 0.2] }))), { c: '#241a1c', line: 0, v: 0 });
    b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.22, 0.44, -0.02], [s * 0.5, 0.52, 0.0], [s * 0.74, 0.72, 0.06], [s * 0.72, 0.98, 0.12]], 0.095, 7))), { c: (f) => (f.y > 0.74 ? '#4a3a34' : f.g % 14 < 7 ? '#a48a64' : '#8c7250'), v: 0.1, top: 0.22 });
    b.part('head', join(...[-1, 1].flatMap((s) => [ring(0.05, 0.05, 0.014, 7, 4, [s * 0.53, 0.44, 0.0]), tube([[s * 0.53, 0.42, 0.0], [s * 0.53, 0.3, 0.01]], [0.014, 0.03], 4)])), { c: PAL.crimson, v: 0.1 });
    // Grey plaits, clay-daubed.
    b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.2, 0.1, -0.06], [s * 0.28, -0.12, 0.02], [s * 0.27, -0.36, 0.12], [s * 0.24, -0.5, 0.16]], [0.05, 0.06, 0.05, 0.016], 6))), { c: (f) => (f.g % 12 < 6 ? '#8f8672' : '#6d6455'), v: 0.1 });
    // Crow wings for a collar: the only things here that ever flew.
    const quill: Paint = { c: (f) => (f.y < -0.5 ? '#5a3440' : f.g % 3 ? '#2b2831' : '#3b3644'), v: 0.12, top: 0.26 };
    for (let i = 0; i < 3; i++) b.part(`plume${i}`, join(...[-2, -1, 0, 1, 2].map((j) => xf(tube([[0, 0.06, 0], [j * 0.02, -0.3, -0.04], [j * 0.05, -0.78 + Math.abs(j) * 0.1, 0.02]], [0.04, 0.1, 0.012], 5, 0.24), { r: [0, 0, j * 0.22 + (i - 1) * 0.3], p: [j * 0.075, 0, Math.abs(j) * 0.03] }))), quill);
    b.part('chest', tufts(Array.from({ length: 9 }, (_, i) => { const a = -1.9 + (i / 8) * 3.8; return [[Math.sin(a) * 0.42, 0.5, Math.cos(a) * -0.3 - 0.02], [Math.sin(a) * 0.76, 0.52 + Math.abs(Math.cos(a)) * 0.1, Math.cos(a) * -0.56], 0.075] as const; }), 4), quill);
    b.part('chest', join(...[0, 1, 2, 3, 4].map((i) => { const a = -0.8 + i * 0.4; return horn([[Math.sin(a) * 0.5, 0.36 - Math.cos(a) * 0.12, 0.3 + Math.cos(a) * 0.24], [Math.sin(a) * 0.52, 0.22 - Math.cos(a) * 0.12, 0.33 + Math.cos(a) * 0.26], [Math.sin(a) * 0.5, 0.1 - Math.cos(a) * 0.12, 0.32 + Math.cos(a) * 0.25]], 0.035, 5); })), bone);
    // Handprints in red clay.
    b.part('gut', join(...[[-0.24, -0.1, 0.72], [0.26, -0.22, 0.72]].map(([x, y, z], j) => join(lump(3, 1, [0.075, 0.07, 0.02], [x!, y!, z!]), ...[0, 1, 2, 3].map((i) => tube([[x! + (i - 1.5) * 0.04, y! + 0.05, z! - 0.0], [x! + (i - 1.5) * 0.055, y! + 0.15 - Math.abs(i - 1.5) * 0.02 - j * 0.01, z! - 0.03]], [0.018, 0.016], 4))))), { c: '#a0402f', v: 0.06, line: 0 });
    // The drum: hoop, hide, and somebody's portrait in soot. It rides on the back of the left hand.
    const hoop = xf(ring(0.62, 0.62, 0.055, 13, 4), { r: [Math.PI / 2, 0, 0], p: [0, 0.12, 0.2] });
    b.part('handL', hoop, OLDWOOD);
    b.part('handL', xf(dome(OUTLINES.round(0.6, 13), [{ s: 1, z: 0.02 }, { s: 0.97, z: 0.05 }], 0.05), { p: [0, 0.12, 0.2] }), { c: (f) => (f.g < 13 ? '#a5835c' : '#d9c096'), v: 0.05, top: 0.1 });
    b.part('handL', join(xf(ring(0.26, 0.26, 0.018, 10, 3), { r: [Math.PI / 2, 0, 0], p: [0, 0.12, 0.262] }), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * 0.785; return tube([[Math.sin(a) * 0.31, 0.12 + Math.cos(a) * 0.31, 0.262], [Math.sin(a) * 0.46, 0.12 + Math.cos(a) * 0.46, 0.262]], [0.02, 0.012], 3); })), { c: '#4a2f2b', v: 0.05, line: 0 });
    castGlow(b, 'glowD', 0.16);
    for (let i = 0; i < 3; i++) b.part(`bone${i}`, join(tube([[0, 0.02, 0], [0, -0.1, 0]], [0.012, 0.012], 4), i === 1 ? join(lump(2, 0.07, [0.9, 1, 1], [0, -0.18, 0]), lump(2, 0.045, [1, 0.8, 1], [0, -0.25, 0.03])) : tube([[0, -0.1, 0], [0.01, -0.2, 0], [0, -0.32, 0]], [0.035, 0.018, 0.034], 5)), bone);
    // Beater: a shinbone with the end wrapped.
    b.part('handR', toGrip(tube([[0, -0.3, 0], [0.01, 0.2, 0], [0, 0.72, 0]], [0.055, 0.036, 0.044], 6)), bone);
    b.part('handR', toGrip(xf(rock(mulberry32(6), 0.15, { detail: 1, cuts: 0, squash: [1, 1.2, 1] }), { p: [0, 0.82, 0] })), { c: '#8c3a2f', v: 0.1, top: 0.2 }); b.part('handR', toGrip(join(...[0.74, 0.9].map((y) => loft([{ y: y - 0.025, r: 0.15 }, { y: y + 0.025, r: 0.15 }], { n: 8 })))), ROPE);
  },
};
void chain;
