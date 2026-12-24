import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { blade, block, cloth, clothRow, dome, isBladeEdge, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { chain, toGrip, type CharacterDefinition } from '../body.ts';
import { withPosture } from '../clips/folk.ts';
import { maulAnims } from '../clips/maul.ts';
import { ritualAnims } from '../clips/ritual.ts';
import { cleaveCast } from '../clips/sabre.ts';
import { swordShieldAnims } from '../clips/swordshield.ts';
import { castGlow, horn, limb, OUTLINES } from '../parts.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { BONE, boneFoot, boneHand, COLD_DEEP, coldLight, jawBone, longBone, ribCage, ROT, RUST, skull, vertebrae } from './bone-kit.ts';
import { skirtWeights } from './mage.ts';

/** The barrows' own: buried with what they had, and sent out with it again. */

const SHROUD: Paint = { c: ROT, v: 0.12, fade: [-0.7, 0, 0.7] };
const THIN: RigSpec = {
  hipY: 0.9, hipW: 0.105, thigh: 0.39, shin: 0.37, ankle: 0.12, toe: 0.15, heel: 0.07,
  spineY: 1.0, chestY: 1.18, neckY: 1.52, neckZ: 0.02, shoulderX: 0.24, shoulderY: 1.45, upperArm: 0.31, foreArm: 0.3,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.53, 0.05], drive: { k: 'jaw' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 0.96, 0.1], drive: { k: 'skirt', face: 'F', amount: 0.8 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.96, -0.1], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
    { name: 'rag0', parent: 'chest', pos: [0.02, 1.44, -0.15], drive: { k: 'cloth', stiff: 36, lift: 0.09, back: 0.08, min: 0.02, max: 1.1 } }, { name: 'rag1', parent: 'rag0', pos: [0.02, 1.1, -0.15], drive: { k: 'cloth', stiff: 24, lift: 0.05, back: 0.04, min: -0.2, max: 0.9, flutter: 1.8 } },
  ],
};
const bones = swordShieldAnims(THIN);
/** What the barrows leave of everybody, whatever he did for a living. */
function bareBones(b: Parameters<CharacterDefinition['build']>[0]): void {
  b.part('hips', join(...[-1, 1].map((s) => xf(loft([{ y: -0.09, rx: 0.04, rz: 0.05 }, { y: 0.0, rx: 0.08, rz: 0.06 }, { y: 0.09, rx: 0.1, rz: 0.05, z: -0.02 }, { y: 0.13, rx: 0.06, rz: 0.03, z: -0.03 }], { n: 7 }), { p: [s * 0.085, 0, 0], r: [0, 0, s * -0.3] })), vertebrae(-0.04, 0.12, 0.04)), BONE);
  b.part('spine', vertebrae(-0.02, 0.2, 0.036, 0), BONE);
  b.part('chest', vertebrae(-0.02, 0.3, 0.036, -0.0), BONE);
  ribCage(b, 0.19, 0.15, -0.06, 0.28, 5);
  b.part('chest', vertebrae(0.28, 0.38, 0.03, 0), BONE);
  // Something in there still keeps time.
  b.part('chest', xf(rock(mulberry32(2), 0.05, { detail: 0, cuts: 0, rough: 0.1 }), { p: [0.02, 0.08, 0.02] }), { c: COLD_DEEP, glow: 0.8, v: 0, line: 0 });
  skull(b, 1); jawBone(b, 1, [0, 0.0, 0.0]);
  b.part('hips', loft([{ y: 0.06, rx: 0.15, rz: 0.115 }, { y: 0.12, rx: 0.15, rz: 0.115 }], { n: 9 }), { c: PAL.leatherDark, v: 0.12 });
  b.sides((s, n) => {
    b.part(`arm${n}`, longBone(0.31, 0.027), BONE);
    b.part(`fore${n}`, join(xf(longBone(0.3, 0.019), { p: [0.02, 0, 0] }), xf(longBone(0.3, 0.016), { p: [-0.022, 0, 0.005] })), BONE);
    boneHand(b, s, n, 0.115);
    b.part(`leg${n}`, longBone(0.39, 0.034), BONE); b.part(`shin${n}`, join(longBone(0.37, 0.027), xf(longBone(0.35, 0.014), { p: [s * 0.035, 0, -0.012] })), BONE);
    b.part(`foot${n}`, boneFoot(0.12, 0.24), BONE);
  });
}
export const skeleton: CharacterDefinition = {
  rig: THIN, height: 1.94, rim: '#c4eee4', rimStrength: 0.85, headScale: 1.12, muzzle: { bone: 'handR', at: [0, 0, 0.8] }, glows: [],
  anim: {
    // Loose in every joint and leaning after its own head.
    ...withPosture(THIN, bones, { hipY: -0.05, spRx: 0.2, chRx: 0.1, chRz: 0.06, hdRx: -0.16, hdRz: 0.16, rx: -0.4, ry: -0.24, rz: 0.2, rh: -0.1, rp: 0.75, lx: 0.4, ly: -0.16, lz: 0.2, lh: 0.8 }, { hipY: -0.12, hdRz: 0.1, rp: -0.7, ry: -0.02, rz: 0.28, lx: 0.26, ly: 0.0, lz: 0.4, lh: 0.3 }, { stride: 0.94, lift: 0.8, bob: 0.08, lean: 0.34, sway: 2.6, twist: 0.46 }),
    casts: { swing: cleaveCast(THIN, 1200), slam: cleaveCast(THIN, 1200) }, idle: { breath: 0.25, rate: 1.3, sway: 2 }, flinch: 1.5,
  },
  build(b) {
    bareBones(b);
    b.sides((s, n) => { if (s < 0) b.part(`shin${n}`, loft([{ y: -0.3, rx: 0.062, rz: 0.066, z: 0.012 }, { y: -0.06, rx: 0.076, rz: 0.08, z: 0.012 }], { n: 7 }), RUST); });
    // Helmet, split where it mattered.
    b.part('head', warp(loft([{ y: 0.205, rx: 0.165, rz: 0.18 }, { y: 0.235, rx: 0.17, rz: 0.185 }, { y: 0.31, rx: 0.145, rz: 0.16 }, { y: 0.38, rx: 0.07, rz: 0.08, z: -0.02 }], { n: 9 }), (x, y, z) => [x, y + (x > 0.08 && z > 0 && y < 0.3 ? 0.07 : 0), z]), RUST);
    b.part('head', loft([{ y: 0.2, rx: 0.172, rz: 0.188, open: 0.55 }, { y: 0.225, rx: 0.176, rz: 0.192, open: 0.55 }], { n: 9, arc: [0.5, 5.8], thick: 0.014 }), { c: '#7c5a45', v: 0.1, top: 0.2 });
    // Mail that has rusted into one piece, over one shoulder only; a shroud under it.
    b.part('chest', warp(loft([{ y: 0.06, rx: 0.215, rz: 0.17, open: 0.25 }, { y: 0.17, rx: 0.225, rz: 0.17, open: 0.3 }, { y: 0.29, rx: 0.16, rz: 0.13, open: 0.35 }], { n: 9, arc: [0.3, 3.4], thick: 0.02 }), (x, y, z) => [x, y - (y < 0.1 ? 0.05 * Math.sin(z * 40 + x * 30) : 0), z]), RUST);
    b.part('padL', xf(loft([{ y: -0.14, rx: 0.12, rz: 0.14, sq: 0.3 }, { y: -0.02, rx: 0.125, rz: 0.145, sq: 0.3 }, { y: 0.07, rx: 0.07, rz: 0.09 }], { n: 7 }), { p: [0.03, 0.02, 0], r: [0, 0, -0.4] }), RUST);
    b.part('rag0', xf(cloth({ w0: 0.3, w1: 0.4, len: 0.72, cols: 5, rows: 6, thick: 0.018, curl: 0.09, pleat: 0.02, hem: (u) => 0.2 * Math.sin(u * 9 + 1) }), { r: [0, Math.PI, 0] }), SHROUD, chain([b.bone('rag0'), b.bone('rag1')], [0.34, 0.36]));
    b.part('skirtF', cloth({ w0: 0.2, w1: 0.17, len: 0.42, cols: 4, rows: 4, thick: 0.016, curl: 0.03, hem: (u) => 0.13 * Math.sin(u * 8) }), SHROUD); b.part('skirtB', xf(cloth({ w0: 0.22, w1: 0.2, len: 0.36, cols: 4, rows: 4, thick: 0.016, curl: 0.03, hem: (u) => 0.12 * Math.sin(u * 7 + 2) }), { r: [0, Math.PI, 0] }), SHROUD);
    // Sword from a better century, and the half of a shield that came back up.
    b.part('handR', toGrip(blade([{ y: 0.08, l: 0.05, r: 0.05, t: 0.016 }, { y: 0.3, l: 0.054, r: 0.05, t: 0.016 }, { y: 0.36, l: 0.034, r: 0.05, t: 0.014 }, { y: 0.44, l: 0.052, r: 0.044, t: 0.014 }, { y: 0.66, l: 0.048, r: 0.03, t: 0.012 }, { y: 0.72, l: 0.046, r: 0.046, t: 0.012 }, { y: 0.9, l: 0.012, r: 0.03, t: 0.004 }])), { c: (f) => (isBladeEdge(f.g) ? '#a89a8a' : '#6e5c50'), v: 0.14, top: 0.1 });
    b.part('handR', toGrip(join(xf(block(0.24, 0.04, 0.05, { bev: 0.01 }), { p: [0, 0.075, 0] }), loft([{ y: -0.16, r: 0.036 }, { y: -0.11, r: 0.04 }, { y: -0.1, r: 0.02 }, { y: 0.06, r: 0.022 }], { n: 6 }))), RUST);
    const half: [number, number][] = [[-0.3, -0.05], [-0.22, -0.24], [-0.02, -0.33], [0.06, -0.2], [0.02, -0.08], [0.12, 0.03], [0.06, 0.16], [0.1, 0.3], [-0.12, 0.3], [-0.26, 0.18]];
    b.part('handL', xf(dome(half, [{ s: 0.98, z: -0.02 }, { s: 1, z: 0.015 }, { s: 0.86, z: 0.035 }], 0.015), { p: [0.04, 0, 0.085] }), { v: 0.14, c: (f) => (f.g < 20 ? '#7c5a45' : f.g % 3 ? '#5c5148' : '#4a5a58') });
    b.part('handL', xf(dome(OUTLINES.round(0.075, 8), [{ s: 1, z: 0 }, { s: 0.8, z: 0.04 }, { s: 0.3, z: 0.06 }], 0.01), { p: [-0.04, 0.0, 0.12] }), RUST);
  },
};

/** He was never issued a sword. An apron, a cap, and a ladle that has outlasted three cooks. */
export const barrowCook: CharacterDefinition = {
  ...skeleton, muzzle: { bone: 'handR', at: [0, 0, 0.6] },
  build(b) {
    bareBones(b);
    const linen: Paint = { c: (f) => (f.g % 7 === 3 ? '#a08f6d' : '#cfc3a4'), v: 0.1, fade: [-0.5, 0, 0.35] };
    b.part('head', loft([{ y: 0.2, rx: 0.17, rz: 0.186 }, { y: 0.3, rx: 0.2, rz: 0.212 }, { y: 0.4, rx: 0.215, rz: 0.22, z: -0.03 }, { y: 0.47, rx: 0.12, rz: 0.13, z: -0.06 }], { n: 6 }), linen);
    b.part('chest', xf(cloth({ w0: 0.22, w1: 0.36, len: 0.36, cols: 3, rows: 2, thick: 0.018, curl: 0.06 }), { p: [0, 0.27, 0.2] }), linen);
    b.part('chest', join(...[-1, 1].map((s) => tube([[s * 0.1, 0.26, 0.19], [s * 0.1, 0.38, -0.04]], [0.014, 0.014], 3))), { c: '#a08f6d', v: 0.08 });
    b.part('skirtF', cloth({ w0: 0.36, w1: 0.44, len: 0.56, cols: 3, rows: 3, thick: 0.018, curl: 0.07, pleat: 0.012, hem: (u) => 0.03 * Math.sin(u * 7) }), linen);
    b.part('handR', toGrip(join(tube([[0, -0.14, 0], [0, 0.62, 0.02]], [0.017, 0.014], 4), xf(loft([{ y: -0.075, r: 0.035 }, { y: -0.045, r: 0.085 }, { y: 0.035, r: 0.11 }], { n: 7 }), { p: [0, 0.68, 0.09] }))), { c: '#8d8f92', v: 0.1, top: 0.2 });
  },
};

const GHOST: RigSpec = {
  hipY: 1.04, hipW: 0.1, thigh: 0.42, shin: 0.4, ankle: 0.1, toe: 0.14, heel: 0.06,
  spineY: 1.18, chestY: 1.36, neckY: 1.68, neckZ: 0.05, shoulderX: 0.23, shoulderY: 1.6, upperArm: 0.34, foreArm: 0.35,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 1.08, 0.08], drive: { k: 'cloth', stiff: 26, lift: 0.08, back: 0.0, min: -0.25, max: 1.0, flutter: 1.6 } }, { name: 'skirtB', parent: 'hips', pos: [0, 1.08, -0.08], drive: { k: 'cloth', stiff: 20, lift: 0.12, back: 0.1, min: -0.2, max: 1.3, flutter: 1.8 } },
    { name: 'skirtR', parent: 'hips', pos: [-0.08, 1.08, 0], drive: { k: 'cloth', stiff: 23, lift: 0.1, back: 0.03, min: -0.2, max: 1.1, flutter: 1.8 } }, { name: 'skirtL', parent: 'hips', pos: [0.08, 1.08, 0], drive: { k: 'cloth', stiff: 25, lift: 0.1, back: 0.03, min: -0.2, max: 1.1, flutter: 1.6 } },
    { name: 'tail', parent: 'skirtB', pos: [0, 0.5, -0.2], drive: { k: 'cloth', stiff: 15, lift: 0.09, back: 0.08, min: -0.3, max: 1.1, flutter: 2.6 } },
    ...([[-0.2, 1.56, -0.14, -0.14], [0.2, 1.58, -0.14, 0.14], [0, 1.6, -0.18, 0]] as const).map(([x, y, z, side], i): ExtraBone => ({ name: `rag${i}`, parent: 'chest', pos: [x, y, z], drive: { k: 'cloth', stiff: 14 + i * 3, lift: 0.13, back: 0.34, min: 0.0, max: 1.4, side, flutter: 3 } })),
    { name: 'glowC', parent: 'chest', pos: [0, 2.3, 0.22], drive: { k: 'glow' } }, { name: 'heart', parent: 'chest', pos: [0, 1.46, 0.02], drive: { k: 'float', bob: 0.03, rate: 1.7 } },
  ],
};
export const wight: CharacterDefinition = {
  rig: GHOST, anim: { ...ritualAnims(GHOST), idle: { breath: 0.9, rate: 1.1, sway: 1.5 } }, height: 2.12, rim: '#a8efdf', rimStrength: 1.2,
  muzzle: { bone: 'handL', at: [0, 0, 0.14] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: COLD_DEEP,
  build(b) {
    // A winding sheet with nobody much in it. It stops at the knees; below that there is only cold.
    const sheet: Paint = { v: 0.12, top: 0.2, c: (f) => (f.y < -0.62 ? '#7f9a96' : f.y < -0.4 ? '#77797a' : '#6a6668') }, w = skirtWeights(b, 0.02, 0.3), tail = b.bone('tail');
    const rings = [{ y: 0.16, rx: 0.12, rz: 0.1 }, { y: 0.02, rx: 0.15, rz: 0.125 }, { y: -0.24, rx: 0.2, rz: 0.18, z: -0.02 }, { y: -0.5, rx: 0.235, rz: 0.22, z: -0.05 }, { y: -0.72, rx: 0.24, rz: 0.23, z: -0.08 }].reverse();
    b.part('hips', warp(loft(rings, { n: 14, capBot: false }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.07 * Math.sin(a * 7); return [x * k, y - (y < -0.68 ? (Math.sin(a * 5) * 0.5 + 0.5) * 0.34 : 0), z * k]; }), { ...sheet, glow: (f) => (f.y < -0.72 ? 0.32 : 0) }, (x, y, z) => (y > -0.42 || z > 0 ? w(x, y, z) : [[tail, 0.7], [b.bone('skirtB'), 0.3]]));
    b.part('hips', warp(loft([{ y: -0.6, rx: 0.17, rz: 0.17, z: -0.04 }, { y: -0.25, rx: 0.14, rz: 0.13 }], { n: 8 }), (x, y, z) => [x, y, z]), { c: '#25272c', v: 0.05 }, w);
    b.part('spine', vertebrae(-0.02, 0.2, 0.034), BONE);
    // Open at the breast: ribs, and the light behind them.
    ribCage(b, 0.175, 0.13, -0.04, 0.25, 4, 0.017);
    b.part('chest', loft([{ y: -0.06, rx: 0.2, rz: 0.16, open: 0.62 }, { y: 0.1, rx: 0.225, rz: 0.17, open: 0.55 }, { y: 0.24, rx: 0.2, rz: 0.15, open: 0.42 }, { y: 0.32, rx: 0.11, rz: 0.11, open: 0.4 }], { n: 11, arc: [0.5, 5.78], thick: 0.022 }), { c: '#6a6668', v: 0.12, top: 0.2 });
    b.part('spine', loft([{ y: -0.05, rx: 0.13, rz: 0.115, open: 0.5 }, { y: 0.2, rx: 0.185, rz: 0.15, open: 0.62 }], { n: 11, arc: [0.5, 5.78], thick: 0.02 }), { c: '#6a6668', v: 0.12 });
    b.part('heart', rock(mulberry32(6), 0.075, { detail: 1, cuts: 0, rough: 0.12 }), coldLight);
    for (let i = 0; i < 3; i++) b.part(`rag${i}`, xf(cloth({ w0: 0.17, w1: 0.1, len: 0.8 + i * 0.12, cols: 2, rows: 6, thick: 0.014, pleat: 0.012, hem: (u) => 0.16 * u }), { r: [0, Math.PI, 0] }), { v: 0.12, c: (f) => (clothRow(f.g, 2) >= 4 ? '#7f9a96' : '#6a6668'), glow: (f) => (clothRow(f.g, 2) >= 5 ? 0.32 : 0) });
    // Cowl, deep as a well.
    b.part('head', loft([{ y: -0.05, rx: 0.16, rz: 0.155, z: -0.01, open: 0.44 }, { y: 0.1, rx: 0.185, rz: 0.205, z: 0.02, open: 0.62 }, { y: 0.22, rx: 0.175, rz: 0.225, z: 0.02, open: 0.56 }, { y: 0.32, rx: 0.13, rz: 0.22, z: 0, open: 0.2 }, { y: 0.38, rx: 0.06, rz: 0.13, z: -0.1, open: 0.03 }, { y: 0.34, rx: 0.01, rz: 0.02, z: -0.3, open: 0.03 }], { n: 11, arc: [0.55, 5.73], thick: 0.026 }), { c: (f) => (f.nx * f.x + f.nz * f.z < 0 && f.y < 0.3 ? '#25272c' : '#6a6668'), v: 0.12, top: 0.2 });
    b.part('head', loft([{ y: 0.0, rx: 0.09, rz: 0.1 }, { y: 0.14, rx: 0.115, rz: 0.12 }, { y: 0.28, rx: 0.09, rz: 0.1 }], { n: 7 }), { c: '#1b181d', v: 0, line: 0 });
    b.part('head', join(...[-1, 1].map((s) => xf(rock(mulberry32(3), 0.026, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.05, 0.15, 0.125] }))), coldLight);
    b.part('head', join(loft([{ y: 0.02, rx: 0.045, rz: 0.03, z: 0.09 }, { y: 0.09, rx: 0.06, rz: 0.035, z: 0.1 }], { n: 6 }), ...[-1.5, -0.5, 0.5, 1.5].map((i) => xf(block(0.014, 0.05, 0.01), { p: [i * 0.02, 0.01, 0.12] }))), { c: '#7d8a80', v: 0.08 });
    // Grave goods: a collar of coins, one for each eye it was given.
    b.part('chest', join(...Array.from({ length: 7 }, (_, i) => { const a = -1.2 + i * 0.4; return xf(loft([{ y: -0.006, r: 0.03 }, { y: 0.006, r: 0.03 }], { n: 7 }), { p: [Math.sin(a) * 0.2, 0.2 - Math.cos(a) * 0.09, Math.cos(a) * 0.165], r: [Math.PI / 2 - 0.3, 0, 0] }); })), { c: '#8f8255', v: 0.14, top: 0.26, line: 0.6 });
    b.sides((s, n) => {
      b.part(`arm${n}`, longBone(0.34, 0.024), BONE); b.part(`fore${n}`, join(xf(longBone(0.35, 0.017), { p: [0.018, 0, 0] }), xf(longBone(0.35, 0.014), { p: [-0.02, 0, 0] })), BONE);
      b.part(`arm${n}`, loft([{ y: -0.32, rx: 0.095, rz: 0.12 }, { y: -0.1, rx: 0.085, rz: 0.09 }, { y: 0.04, rx: 0.075, rz: 0.075 }], { n: 8 }), { c: '#6a6668', v: 0.12 });
      b.part(`fore${n}`, warp(loft([{ y: -0.24, rx: 0.085, rz: 0.15, z: -0.07, tz: 0.6 }, { y: -0.08, rx: 0.08, rz: 0.1, z: -0.02 }, { y: 0.03, rx: 0.07, rz: 0.07 }], { n: 8 }), (x, y, z) => [x, y - (z < -0.1 && y < -0.1 ? 0.16 + 0.05 * Math.sin(x * 60) : 0), z]), { c: (f) => (f.ny < -0.7 ? '#25272c' : f.y < -0.24 ? '#7f9a96' : '#6a6668'), v: 0.12 });
      boneHand(b, s, n, 0.13, 1.7);
      castGlow(b, `glow${n}`, 0.08, [0, -0.06, 0.06]);
    });
    castGlow(b, 'glowC', 0.18);
  },
};

const GUARD: RigSpec = {
  hipY: 0.88, hipW: 0.21, thigh: 0.38, shin: 0.35, ankle: 0.15, toe: 0.2, heel: 0.1,
  spineY: 1.04, chestY: 1.24, neckY: 1.62, neckZ: 0.08, shoulderX: 0.46, shoulderY: 1.54, upperArm: 0.38, foreArm: 0.37,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 0.94, 0.22], drive: { k: 'skirt', face: 'F', amount: 0.8 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.94, -0.22], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
    { name: 'cape0', parent: 'chest', pos: [0, 1.56, -0.3], drive: { k: 'cloth', stiff: 40, lift: 0.07, back: 0.1, min: 0.05, max: 1 } }, { name: 'cape1', parent: 'cape0', pos: [0, 1.1, -0.3], drive: { k: 'cloth', stiff: 26, lift: 0.04, back: 0.05, min: -0.2, max: 0.8, flutter: 1.5 } },
  ],
};
export const barrowGuard: CharacterDefinition = {
  rig: GUARD, anim: maulAnims(GUARD, { sp: 0.18, ch: 0.12, hd: -0.24 }), height: 2.12, rim: '#b6ead9', rimStrength: 0.95, muzzle: { bone: 'handR', at: [0, 0, 1.1] }, glows: [],
  build(b) {
    const plate: Paint = { c: (f) => (f.g % 6 === 1 ? '#7d6a5e' : f.g % 6 === 4 ? '#6b746d' : '#7b756d'), v: 0.13, top: 0.28 }, dark: Paint = { c: '#3b393e', v: 0.1 }, bronze: Paint = { c: (f) => (f.g % 3 ? '#8f7a4c' : '#5f7a68'), v: 0.12, top: 0.26 };
    b.part('hips', loft([{ y: -0.2, rx: 0.18, rz: 0.17 }, { y: -0.03, rx: 0.29, rz: 0.24, sq: 0.2 }, { y: 0.16, rx: 0.27, rz: 0.22 }], { n: 10 }), dark);
    for (const [y, r] of [[-0.02, 0.0], [0.07, 0.012], [0.16, 0.035]] as const) b.part('spine', loft([{ y: y - 0.045, rx: 0.285 + r, rz: 0.235 + r }, { y: y + 0.045, rx: 0.265 + r, rz: 0.215 + r }], { n: 10 }), plate);
    // Breastplate stove in from the left: that is what he died of, and through the hole you can see that he did.
    const hole = (f: { x: number; y: number; z: number }) => f.x > 0.08 && f.x < 0.34 && f.y > 0.0 && f.y < 0.24 && f.z > 0.15;
    b.part('chest', loft([{ y: -0.08, rx: 0.32, rz: 0.24, sq: 0.25 }, { y: 0.06, rx: 0.41, rz: 0.3, z: 0.02, sq: 0.35 }, { y: 0.22, rx: 0.44, rz: 0.31, z: 0.02, sq: 0.35 }, { y: 0.36, rx: 0.36, rz: 0.25, sq: 0.25 }, { y: 0.42, rx: 0.2, rz: 0.18 }], { n: 14 }), { ...plate, c: (f) => (hole(f) ? '#1f2025' : (plate.c as (q: typeof f) => string)(f)) });
    b.part('chest', join(...[0, 1, 2].map((i) => tube([[0.34, 0.04 + i * 0.075, 0.25], [0.24, 0.03 + i * 0.075, 0.335], [0.1, 0.01 + i * 0.075, 0.355]], [0.018, 0.022, 0.016], 5))), BONE);
    b.part('chest', xf(rock(mulberry32(7), 0.07, { detail: 0, cuts: 0, squash: [1.3, 1, 0.4] }), { p: [0.2, 0.13, 0.31] }), { c: COLD_DEEP, glow: 0.8, line: 0, v: 0 });
    b.part('chest', join(...[[0.08, 0.26, 0.33, 0.6], [0.35, 0.27, 0.24, -0.5], [0.06, 0.0, 0.32, -0.8], [0.36, 0.02, 0.22, 0.9]].map(([x, y, z, r]) => xf(horn([[0, 0, 0], [0.01, 0.05, 0.05], [0.0, 0.09, 0.09]], 0.045, 4), { p: [x!, y!, z!], r: [0, 0, r!] }))), plate);
    // Emblem of a house nobody remembers: a thorn branch, worked in bronze.
    b.part('chest', join(tube([[-0.24, 0.06, 0.29], [-0.18, 0.16, 0.335], [-0.16, 0.28, 0.32]], [0.014, 0.018, 0.012], 4), ...[[-0.21, 0.11, -0.28, 0.13], [-0.18, 0.17, -0.1, 0.2], [-0.17, 0.23, -0.25, 0.27]].map(([x, y, x1, y1]) => horn([[x!, y!, 0.33], [(x! + x1!) / 2, (y! + y1!) / 2 + 0.01, 0.34], [x1!, y1!, 0.33]], 0.016, 4))), bronze);
    b.part('chest', loft([{ y: 0.33, rx: 0.25, rz: 0.21, open: 0.5 }, { y: 0.45, rx: 0.27, rz: 0.25, tz: -0.3, open: 0.6 }, { y: 0.53, rx: 0.3, rz: 0.28, tz: -0.45, open: 0.75 }], { n: 10, arc: [0.6, 5.68], thick: 0.032 }), plate);
    b.part('hips', loft([{ y: 0.07, rx: 0.3, rz: 0.255 }, { y: 0.17, rx: 0.295, rz: 0.25 }], { n: 10 }), { c: PAL.leatherDark, v: 0.1 }); b.part('hips', xf(rock(mulberry32(3), 0.075, { detail: 0, cuts: 3, squash: [1, 1, 0.5] }), { p: [0, 0.12, 0.26] }), bronze);
    const rag = (w: number, len: number, seed: number): Poly => cloth({ w0: w, w1: w * 0.92, len, cols: 5, rows: 5, thick: 0.024, curl: 0.05, belly: 0.02, hem: (u) => 0.15 * Math.sin(u * 8 + seed) }), cloth_: Paint = { v: 0.12, fade: [-0.7, 0, 0.7], c: (f) => (clothRow(f.g, 5) >= 4 ? '#3f4c4c' : '#4f6362') };
    b.part('skirtF', rag(0.34, 0.56, 0), cloth_); b.part('skirtB', xf(rag(0.4, 0.52, 2), { r: [0, Math.PI, 0] }), cloth_);
    b.part('cape0', xf(cloth({ w0: 0.62, w1: 0.8, len: 0.98, cols: 7, rows: 7, thick: 0.026, curl: 0.14, pleat: 0.022, hem: (u) => 0.22 * Math.sin(u * 9 + 0.5) }), { r: [0, Math.PI, 0] }), { v: 0.12, fade: [-1.1, 0, 0.7], c: (f) => (clothRow(f.g, 7) >= 5 ? '#3f4c4c' : '#4f6362') }, chain([b.bone('cape0'), b.bone('cape1')], [0.46, 0.5]));
    // Turf from the mound, still on his shoulders.
    b.part('chest', join(...[[-0.3, 0.42, -0.08, 0.15], [0.05, 0.46, -0.2, 0.17], [0.32, 0.4, -0.12, 0.12]].map(([x, y, z, k], i) => xf(rock(mulberry32(i + 60), k!, { detail: 1, cuts: 0, rough: 0.16, squash: [1.2, 0.45, 0.9] }), { p: [x!, y!, z!] }))), { c: (f) => (f.ny > 0.4 ? '#77804f' : '#54473e'), v: 0.16, top: 0.2 });
    // Helm: a closed barrel with a slot; one horn whole, one a stump.
    b.part('head', loft([{ y: -0.08, rx: 0.15, rz: 0.165, z: 0.02, sq: 0.25 }, { y: 0.06, rx: 0.185, rz: 0.205, z: 0.02, sq: 0.3 }, { y: 0.24, rx: 0.185, rz: 0.2, sq: 0.25 }, { y: 0.35, rx: 0.13, rz: 0.145 }, { y: 0.41, rx: 0.04, rz: 0.05 }], { n: 10 }), plate);
    b.part('head', join(loft([{ y: 0.185, rx: 0.197, rz: 0.216, sq: 0.3 }, { y: 0.24, rx: 0.194, rz: 0.212, sq: 0.3 }], { n: 10 }), xf(block(0.05, 0.4, 0.035, { bev: 0.01 }), { p: [0, 0.1, 0.216] })), bronze);
    b.part('head', xf(block(0.27, 0.045, 0.03), { p: [0, 0.135, 0.212] }), { c: '#1b181d', v: 0, line: 0 });
    b.part('head', join(...[-1, 1].map((s) => xf(block(0.062, 0.028, 0.02), { p: [s * 0.07, 0.135, 0.226], r: [0, s * 0.2, 0] }))), coldLight);
    b.part('head', join(...[-0.07, 0.07].flatMap((x) => [0, 1, 2].map((i) => xf(block(0.012, 0.03, 0.012), { p: [x * (1 + i * 0.1), 0.05 - i * 0.045, 0.212 - i * 0.006] })))), { c: '#1b181d', line: 0 });
    b.part('head', horn([[-0.17, 0.24, 0], [-0.3, 0.3, 0.0], [-0.36, 0.46, 0.03], [-0.31, 0.6, 0.08]], 0.055, 6), { c: '#a39277', v: 0.12, top: 0.2 }); b.part('head', xf(loft([{ y: 0, r: 0.055 }, { y: 0.09, r: 0.046, tx: 0.5 }], { n: 6 }), { p: [0.17, 0.25, 0], r: [0, 0, -1.2] }), { c: '#a39277', v: 0.12 });
    b.sides((s, n) => {
      const at = { p: [0.07, 0.03, -0.01] as V3, r: [0, 0, -0.3] as V3 };
      b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.2, rx: 0.2, rz: 0.24, sq: 0.45 }, { y: -0.02, rx: 0.225, rz: 0.265, sq: 0.45 }, { y: 0.1, rx: 0.15, rz: 0.18, sq: 0.35 }, { y: 0.15, rx: 0.05, rz: 0.07 }], { n: 9 }), at)), plate);
      b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.23, rx: 0.21, rz: 0.25, sq: 0.45 }, { y: -0.18, rx: 0.214, rz: 0.255, sq: 0.45 }], { n: 9 }), at)), bronze);
      b.part(`arm${n}`, limb(0.38, 0.115, 0.09), dark);
      // Left forearm bare to the bone, right one still in its vambrace.
      if (s > 0) b.part(`fore${n}`, join(xf(longBone(0.37, 0.034), { p: [0.035, 0, 0] }), xf(longBone(0.37, 0.028), { p: [-0.04, 0, 0] })), BONE);
      else { b.part(`fore${n}`, limb(0.37, 0.09, 0.085), dark); b.part(`fore${n}`, loft([{ y: -0.32, rx: 0.1, rz: 0.105 }, { y: -0.12, rx: 0.12, rz: 0.125 }, { y: 0.02, rx: 0.145, rz: 0.15 }], { n: 8 }), plate); }
      if (s > 0) boneHand(b, s, n, 0.2); else { b.part(`hand${n}`, xf(block(0.19, 0.19, 0.18, { bev: 0.035, n: 8 }), {}), plate); b.part(`hand${n}`, xf(block(0.2, 0.07, 0.19, { bev: 0.018 }), { p: [0, -0.075, 0.01] }), dark); }
      b.part(`leg${n}`, limb(0.38, 0.165, 0.12, { bulge: 0.05, n: 8 }), dark); b.part(`leg${n}`, b.mir(s, xf(block(0.24, 0.3, 0.06, { bev: 0.025, tx: 0.8 }), { p: [0.1, -0.1, 0.09], r: [-0.12, 0.7, 0.1] })), plate);
      b.part(`shin${n}`, loft([{ y: -0.33, rx: 0.12, rz: 0.125, z: 0.01 }, { y: -0.12, rx: 0.148, rz: 0.152, z: 0.015 }, { y: 0.02, rx: 0.125, rz: 0.135, z: 0.02 }], { n: 8 }), plate);
      b.part(`foot${n}`, loft([{ y: -0.15, rx: 0.13, rz: 0.2, z: 0.06, sq: 0.5 }, { y: -0.05, rx: 0.125, rz: 0.17, z: 0.05, sq: 0.45, tz: -0.12 }, { y: 0.05, rx: 0.115, rz: 0.12, sq: 0.3 }], { n: 8 }), plate);
    });
    // The maul is a headstone. Not his; he never got one, so he took it.
    b.part('handR', toGrip(loft([{ y: -0.6, r: 0.032 }, { y: -0.55, r: 0.05 }, { y: 0.1, r: 0.04 }, { y: 0.9, r: 0.046 }], { n: 6 })), { c: '#5a4738', v: 0.12 });
    b.part('handR', xf(warp(block(0.24, 0.72, 0.5, { bev: 0.035, n: 8 }), (x, y, z) => [x, y * (z > 0.1 ? 0.92 : 1), z]), { p: [0, -0.02, 0.95] }), { c: (f) => (f.ny > 0.6 ? '#8f8c7f' : '#7f7b74'), v: 0.14, top: 0.2 });
    b.part('handR', join(...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => xf(block(0.012, 0.03, 0.26 - i * 0.05), { p: [s * 0.125, 0.16 - i * 0.09, 0.95] })))), { c: '#4d4a48', line: 0 });
    b.part('handR', join(...[[0.08, 0.3, 1.1], [-0.08, 0.32, 0.85], [0.1, -0.3, 0.8]].map((p, i) => xf(rock(mulberry32(i), 0.08, { detail: 0, cuts: 0, squash: [1.1, 0.5, 1.2] }), { p: p as unknown as V3 }))), { c: '#6d7748', v: 0.16 });
    b.part('handR', join(...[0.76, 1.14].map((z) => xf(block(0.275, 0.76, 0.045, { bev: 0.012 }), { p: [0, -0.02, z] }))), RUST);
  },
};
