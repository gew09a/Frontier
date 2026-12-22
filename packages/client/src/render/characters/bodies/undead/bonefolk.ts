import { mulberry32 } from '@frontier/shared';
import { cloth, clothRow, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3, type WeightFn } from '../../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { bowAnims } from '../../clips/bow.ts';
import { withPosture } from '../../clips/folk.ts';
import { staffAnims } from '../../clips/staff.ts';
import { castGlow, horn } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { BONE, boneFoot, boneHand, COLD_DEEP, coldLight, jawBone, longBone, ribCage, RUST, skull, vertebrae } from '../bone-kit.ts';
import { skirtWeights } from '../mage.ts';
import { rag, ragPaint } from './kit.ts';

/** The levy: archers who still know the range of every tree, and the one who tells them when. */

const MEASURE = { hipY: 0.92, hipW: 0.105, thigh: 0.4, shin: 0.38, ankle: 0.12, toe: 0.15, heel: 0.07, spineY: 1.02, chestY: 1.2, neckY: 1.54, neckZ: 0.02, shoulderX: 0.25, shoulderY: 1.47, upperArm: 0.32, foreArm: 0.31 } as const, HAND = 1.47 - 0.63;
const common: ExtraBone[] = [
  { name: 'jaw', parent: 'head', pos: [0, 1.55, 0.05], drive: { k: 'jaw' } },
  { name: 'skirtF', parent: 'hips', pos: [0, 0.98, 0.1], drive: { k: 'skirt', face: 'F', amount: 0.8 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.98, -0.1], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
];
/** Everything between the collar and the toes that a skeleton has. */
function frame(b: Body, legs = true): void {
  b.part('hips', join(...[-1, 1].map((s) => xf(loft([{ y: -0.09, rx: 0.04, rz: 0.05 }, { y: 0.0, rx: 0.08, rz: 0.06 }, { y: 0.09, rx: 0.1, rz: 0.05, z: -0.02 }, { y: 0.13, rx: 0.06, rz: 0.03, z: -0.03 }], { n: 7 }), { p: [s * 0.085, 0, 0], r: [0, 0, s * -0.3] })), vertebrae(-0.04, 0.12, 0.04)), BONE);
  b.part('spine', vertebrae(-0.02, 0.2, 0.036), BONE); b.part('chest', vertebrae(-0.02, 0.38, 0.034), BONE);
  ribCage(b, 0.195, 0.15, -0.06, 0.28, 5);
  b.sides((s, n) => {
    b.part(`arm${n}`, longBone(0.32, 0.027), BONE); b.part(`fore${n}`, join(xf(longBone(0.31, 0.019), { p: [0.02, 0, 0] }), xf(longBone(0.31, 0.016), { p: [-0.022, 0, 0.005] })), BONE);
    if (!legs) return;
    b.part(`leg${n}`, longBone(0.4, 0.034), BONE); b.part(`shin${n}`, join(longBone(0.38, 0.027), xf(longBone(0.36, 0.014), { p: [s * 0.035, 0, -0.012] })), BONE); b.part(`foot${n}`, boneFoot(0.12, 0.24), BONE);
  });
}
const heart = (b: Body): void => b.part('chest', xf(rock(mulberry32(2), 0.052, { detail: 0, cuts: 0, rough: 0.1 }), { p: [0.02, 0.08, 0.02] }), { c: COLD_DEEP, glow: 0.8, v: 0, line: 0 });

const BOW: RigSpec = { ...MEASURE, extras: [...common,
  { name: 'cape0', parent: 'chest', pos: [0.04, 1.49, -0.17], drive: { k: 'cloth', stiff: 40, lift: 0.08, back: 0.08, min: 0.02, max: 1.0 } }, { name: 'cape1', parent: 'cape0', pos: [0.04, 1.14, -0.17], drive: { k: 'cloth', stiff: 28, lift: 0.04, back: 0.04, min: -0.2, max: 0.8, flutter: 1.8 } },
  // The string drive also places the bone right after it.
  { name: 'string', parent: 'handL', pos: [0.25, HAND + 0.2, 0], drive: { k: 'string', axis: 'y', pull: 1 } }, { name: 'arrow', parent: 'handL', pos: [0.25, HAND + 0.2, 0], drive: { k: 'none' } },
] };
const aim = bowAnims(BOW);
export const boneArcher: CharacterDefinition = {
  rig: BOW, height: 1.98, radius: 0.5, headScale: 1.12, rim: '#c4eee4', rimStrength: 0.85, muzzle: { bone: 'handL', at: [0, -0.1, 0] }, glows: [], castTint: COLD_DEEP,
  anim: { ...withPosture(BOW, aim, { spRx: 0.14, chRx: 0.08, hdRx: -0.08, hdRz: -0.14, hipY: -0.04 }, { spRx: 0.1, hdRx: -0.06 }, { stride: 0.94, lift: 0.8, bob: 0.08, sway: 2.2 }), casts: { ...aim.casts }, idle: { breath: 0.25, rate: 1.2, sway: 1.8 }, flinch: 1.5 },
  build(b) {
    frame(b); heart(b); skull(b, 1); jawBone(b, 1);
    // Hood of a forester, more hole than hood; the skull shows through at the crown.
    b.part('head', loft([{ y: -0.02, rx: 0.165, rz: 0.17, z: -0.02, open: 0.75 }, { y: 0.12, rx: 0.175, rz: 0.195, z: -0.01, open: 0.85 }, { y: 0.25, rx: 0.165, rz: 0.2, z: -0.015, open: 0.8 }, { y: 0.335, rx: 0.1, rz: 0.13, z: -0.05, open: 0.7 }], { n: 10, arc: [0.8, 5.48], thick: 0.024 }), { c: (f) => (f.g % 8 === 3 ? '#39443a' : '#4c5a48'), v: 0.13, top: 0.2 });
    b.part('chest', warp(loft([{ y: 0.1, rx: 0.29, rz: 0.2 }, { y: 0.24, rx: 0.25, rz: 0.19 }, { y: 0.36, rx: 0.13, rz: 0.13 }], { n: 13 }), (x, y, z) => [x, y - (y < 0.13 ? 0.055 * Math.sin(Math.atan2(x, z) * 5 + 1) : 0), z]), { c: '#4c5a48', v: 0.13, top: 0.2 });
    b.part('cape0', xf(cloth({ w0: 0.36, w1: 0.44, len: 0.78, cols: 5, rows: 6, thick: 0.018, curl: 0.09, pleat: 0.018, hem: (u) => 0.2 * Math.sin(u * 9 + 1) }), { r: [0, Math.PI, 0] }), ragPaint('#4c5a48', '#39443a', 5, 4), chain([b.bone('cape0'), b.bone('cape1')], [0.35, 0.4]));
    const leather: Paint = { c: '#59402f', v: 0.12, top: 0.18 };
    b.part('hips', loft([{ y: 0.06, rx: 0.155, rz: 0.12 }, { y: 0.12, rx: 0.155, rz: 0.12 }], { n: 9 }), leather);
    b.part('skirtF', rag(0.2, 0.38, 0, { cols: 4, tear: 0.1 }), ragPaint('#5a4a3a', '#43372e', 4, 3)); b.part('skirtB', xf(rag(0.22, 0.36, 2, { cols: 4 }), { r: [0, Math.PI, 0] }), ragPaint('#5a4a3a', '#43372e', 4, 3));
    // Quiver through the ribs: it was the simplest place.
    const at = { p: [-0.06, 0.16, -0.15] as V3, r: [0.12, 0, 0.42] as V3 };
    b.part('chest', xf(loft([{ y: -0.34, r: 0.055 }, { y: 0.16, r: 0.075 }, { y: 0.2, r: 0.082 }], { n: 7 }), at), leather);
    b.part('chest', xf(join(...[[0.02, 0.02], [-0.03, 0.0], [0.0, -0.035], [0.035, -0.015]].map(([x, z], i) => tube([[x!, 0.1, z!], [x! * 1.5, 0.34 + i * 0.02, z! * 1.5]], [0.008, 0.008], 4))), at), { c: '#7a5a3c', line: 0.6 });
    b.part('chest', xf(join(...[[0.02, 0.02], [-0.03, 0.0], [0.0, -0.035], [0.035, -0.015]].map(([x, z], i) => tube([[x! * 1.35, 0.25 + i * 0.02, z! * 1.35], [x! * 1.45, 0.31 + i * 0.02, z! * 1.45], [x! * 1.5, 0.37 + i * 0.02, z! * 1.5]], [0.006, 0.026, 0.02], 4, 0.25))), at), { c: '#8c4038', v: 0.12, line: 0.6 });
    b.sides((s, n) => { boneHand(b, s, n, 0.115); if (s > 0) b.part(`fore${n}`, loft([{ y: -0.27, rx: 0.05, rz: 0.055 }, { y: -0.08, rx: 0.062, rz: 0.066 }], { n: 7 }), leather); });
    // Yew that has been in a bog with him, tipped with horn, served with sinew.
    const limbPath = (s: number): V3[] => [[0, -0.02, s * 0.08], [0, -0.04, s * 0.3], [0, 0.01, s * 0.58], [0, 0.13, s * 0.82], [0, 0.2, s * 0.94], [0, 0.17, s * 1.04]];
    for (const s of [-1, 1]) { b.part('handL', tube(limbPath(s), [0.034, 0.038, 0.032, 0.024, 0.018, 0.004], 5, 0.7), { c: (f) => (Math.abs(f.z) > 0.86 ? '#c0af8f' : f.g % 6 === 0 ? '#2f2a2a' : '#4a3a34'), v: 0.1 }); b.part('handL', horn([[0, -0.03, s * 0.36], [0, -0.09, s * 0.42], [0, -0.12, s * 0.52]], 0.02, 4), { c: '#a3927a', v: 0.1 }); }
    b.part('handL', tube([[0, -0.01, -0.12], [0, -0.012, 0], [0, -0.01, 0.12]], [0.034, 0.042, 0.034], 6), leather);
    const hand = b.bone('handL'), str = b.bone('string'), w: WeightFn = (_x, _y, z) => (Math.abs(z) < 0.1 ? [[str, 1]] : [[hand, 1]]);
    for (const s of [-1, 1]) b.part('handL', tube([[0, 0.2, 0], [0, 0.19, s * 0.94]], [0.006, 0.006], 3), { c: '#c9ba93', v: 0, line: 0.35 }, w);
    b.part('arrow', xf(loft([{ y: 0, r: 0.011 }, { y: 0.86, r: 0.011 }], { n: 4 }), { r: [Math.PI / 2, 0, 0] }), { c: '#7a5a3c', line: 0.6 }); b.part('arrow', xf(join(loft([{ y: 0.82, r: 0.03 }, { y: 1.0, r: 0.002 }], { n: 4 }), horn([[0.02, 0.84, 0], [0.05, 0.8, 0], [0.055, 0.74, 0]], 0.012, 4), horn([[-0.02, 0.84, 0], [-0.05, 0.8, 0], [-0.055, 0.74, 0]], 0.012, 4)), { r: [Math.PI / 2, 0, 0] }), BONE);
    b.part('arrow', join(...[0, 2.1, 4.2].map((a) => tube([[Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0.02], [Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.04], [Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0.15]], [0.004, 0.012, 0.004], 4))), { c: '#8c4038', line: 0.5 });
  },
};

const MAGUS: RigSpec = { ...MEASURE, extras: [
  common[0]!, ...(['F', 'B', 'R', 'L'] as const).map((f): ExtraBone => ({ name: `skirt${f}`, parent: 'hips', pos: [f === 'R' ? -0.1 : f === 'L' ? 0.1 : 0, 1.04, f === 'F' ? 0.11 : f === 'B' ? -0.11 : 0], drive: { k: 'skirt', face: f, amount: 0.6 } })),
  { name: 'tail', parent: 'skirtB', pos: [0, 0.5, -0.24], drive: { k: 'cloth', stiff: 26, lift: 0.07, back: 0.05, min: -0.3, max: 0.9, flutter: 1.6 } },
  { name: 'gem', parent: 'handR', pos: [-0.25, HAND, 1.12], drive: { k: 'float', bob: 0.012, rate: 2 } }, { name: 'glowS', parent: 'handR', pos: [-0.25, HAND, 1.12], drive: { k: 'glow' } },
  ...[0, 1, 2].map((i): ExtraBone => ({ name: `page${i}`, parent: 'chest', pos: [Math.sin(i * 2.1) * 0.42, 1.36 + i * 0.12, Math.cos(i * 2.1) * 0.3 - 0.05], drive: { k: 'float', bob: 0.05, rate: 1.2 + i * 0.2, orbit: 0.09 } })),
] };
const rite = staffAnims(MAGUS);
/** Buried with his books. He has read them all again since. */
export const boneMage: CharacterDefinition = {
  rig: MAGUS, height: 2.12, radius: 0.5, headScale: 1.14, rim: '#c4eee4', rimStrength: 0.95, muzzle: { bone: 'gem', at: [0, 0, 0] }, glows: ['glowS', 'glowL'], castTint: COLD_DEEP,
  anim: { ...withPosture(MAGUS, rite, { spRx: 0.12, chRx: 0.1, hdRx: 0.02, hdRz: -0.1, hipY: -0.03 }, { spRx: 0.12, hdRx: -0.1 }, { stride: 0.92, lift: 0.7, bob: 0.06, sway: 1.8 }), idle: { breath: 0.35, rate: 1.1, sway: 1.6 }, flinch: 1.4 },
  build(b) {
    frame(b, false); heart(b); skull(b, 1); jawBone(b, 1);
    const robe: Paint = { v: 0.12, top: 0.22, c: (f) => (f.y < -0.7 ? '#8c7a4c' : f.g % 11 === 4 ? '#36304c' : '#443c5c') }, w = skirtWeights(b, 0.02, 0.3), tail = b.bone('tail'), gold: Paint = { c: '#a08a4c', v: 0.14, top: 0.28 };
    b.part('hips', warp(loft([{ y: -0.86, rx: 0.31, rz: 0.32, z: -0.05 }, { y: -0.74, rx: 0.285, rz: 0.29, z: -0.04 }, { y: -0.4, rx: 0.225, rz: 0.22, z: -0.01 }, { y: 0.0, rx: 0.165, rz: 0.14 }, { y: 0.13, rx: 0.155, rz: 0.13 }], { n: 15, capBot: false }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.06 * Math.sin(a * 7) * Math.min(1, -y * 1.2); return [x * k, y - (y < -0.8 ? 0.1 * Math.max(0, Math.sin(a * 6 + 1)) + (z < -0.1 ? 0.08 : 0) : 0), z * k]; }), robe, (x, y, z) => (y > -0.5 || z > 0 ? w(x, y, z) : [[tail, 0.6], [b.bone('skirtB'), 0.4]]));
    b.part('skirtF', xf(cloth({ w0: 0.13, w1: 0.17, len: 0.78, cols: 2, rows: 6, thick: 0.016, curl: 0.02, flare: 0.17, hem: (u) => (u === 0 ? 0.08 : 0) }), { p: [0, 0.03, 0.04] }), { v: 0.1, c: (f) => (clothRow(f.g, 2) % 2 ? '#8f8a78' : '#a59d86') });
    b.part('hips', loft([{ y: 0.05, rx: 0.17, rz: 0.145 }, { y: 0.12, rx: 0.168, rz: 0.143 }], { n: 10 }), gold);
    // Open at the breast; a high collar; a mantle stiff with thread that was gold.
    b.part('chest', loft([{ y: -0.08, rx: 0.2, rz: 0.165, open: 0.62 }, { y: 0.12, rx: 0.24, rz: 0.185, open: 0.55 }, { y: 0.26, rx: 0.2, rz: 0.16, open: 0.45 }], { n: 11, arc: [0.5, 5.78], thick: 0.022 }), robe);
    b.part('chest', warp(loft([{ y: 0.06, rx: 0.36, rz: 0.24, open: 0.5 }, { y: 0.2, rx: 0.3, rz: 0.215, open: 0.5 }, { y: 0.32, rx: 0.17, rz: 0.15, open: 0.5 }], { n: 13, arc: [0.5, 5.78], thick: 0.026 }), (x, y, z) => [x, y - (y < 0.1 ? 0.04 * Math.abs(Math.sin(Math.atan2(x, z) * 4)) : 0), z]), { v: 0.12, top: 0.24, c: (f) => (f.y < 0.11 ? '#a08a4c' : '#36304c') });
    b.part('chest', loft([{ y: 0.3, rx: 0.14, rz: 0.13, open: 0.8 }, { y: 0.46, rx: 0.2, rz: 0.19, tz: -0.5, open: 0.95 }, { y: 0.6, rx: 0.26, rz: 0.24, tz: -0.7, z: -0.04, open: 1.3 }], { n: 11, arc: [0.8, 5.48], thick: 0.022 }), { v: 0.1, top: 0.2, c: (f) => (f.y > 0.5 ? '#a08a4c' : '#36304c') });
    // Skullcap and what is left of a beard, tied with a ribbon.
    b.part('head', loft([{ y: 0.24, rx: 0.152, rz: 0.168, z: -0.012 }, { y: 0.3, rx: 0.14, rz: 0.152, z: -0.018 }, { y: 0.4, rx: 0.075, rz: 0.08, z: -0.03 }, { y: 0.47, rx: 0.02, rz: 0.022, z: -0.04 }], { n: 10 }), { v: 0.1, top: 0.24, c: (f) => (f.y < 0.27 ? '#a08a4c' : '#443c5c') });
    b.part('jaw', join(...[-0.03, 0, 0.03].map((x, i) => tube([[x, -0.02, 0.1], [x * 0.7, -0.16, 0.13], [x * 0.2, -0.34 + i * 0.03, 0.1]], [0.018, 0.02, 0.002], 4))), { c: '#a8a49a', v: 0.12, line: 0.7 });
    for (const i of [0, 1, 2]) b.part(`page${i}`, xf(cloth({ w0: 0.13, w1: 0.14, len: 0.17, cols: 2, rows: 3, thick: 0.006, curl: 0.03, belly: 0.015, hem: (u) => 0.02 * Math.sin(u * 9 + i) }), { r: [0.3 * i - 0.2, i * 1.3, 0.3] }), { c: (f) => (f.g % 5 === 1 ? '#7c7358' : '#cdbf98'), v: 0.08, line: 0.6, glow: 0.2 });
    b.sides((s, n) => {
      b.part(`arm${n}`, loft([{ y: -0.31, rx: 0.095, rz: 0.115 }, { y: -0.1, rx: 0.085, rz: 0.092 }, { y: 0.05, rx: 0.08, rz: 0.08 }], { n: 9 }), robe);
      b.part(`fore${n}`, warp(loft([{ y: -0.24, rx: 0.115, rz: 0.19, z: -0.07, tz: 0.5 }, { y: -0.08, rx: 0.09, rz: 0.12, z: -0.02 }, { y: 0.04, rx: 0.08, rz: 0.08 }], { n: 10 }), (x, y, z) => [x, y - (z < -0.1 && y < -0.1 ? 0.16 + 0.04 * Math.sin(x * 40) : 0), z]), { v: 0.1, top: 0.2, c: (f) => (f.ny < -0.7 ? '#241f33' : f.y < -0.22 ? '#a08a4c' : '#443c5c') });
      boneHand(b, s, n, 0.12, s > 0 ? 1.4 : 1); castGlow(b, `glow${n}`, 0.08, [0, -0.1, 0.05]);
      b.part(`leg${n}`, longBone(0.4, 0.034), BONE); b.part(`shin${n}`, longBone(0.38, 0.027), BONE); b.part(`foot${n}`, boneFoot(0.12, 0.24), BONE);
    });
    // Staff: spine of a pupil, with the pupil's skull for a lamp.
    const knuckle = (y: number): Poly => loft([{ y: y - 0.03, r: 0.026 }, { y, r: 0.04 }, { y: y + 0.03, r: 0.026 }], { n: 6 });
    b.part('handR', toGrip(join(tube([[0, -0.8, 0], [0, 0.95, 0]], [0.02, 0.024], 6), ...Array.from({ length: 16 }, (_, i) => knuckle(-0.72 + i * 0.105)))), BONE);
    b.part('gem', xf(join(loft([{ y: -0.07, rx: 0.045, rz: 0.05, z: 0.02 }, { y: 0.0, rx: 0.075, rz: 0.085 }, { y: 0.07, rx: 0.08, rz: 0.09, z: -0.01 }, { y: 0.12, rx: 0.04, rz: 0.05, z: -0.015 }], { n: 8 })), { r: [Math.PI / 2, 0, Math.PI] }), BONE);
    b.part('gem', join(...[-1, 1].map((s) => xf(rock(mulberry32(3), 0.022, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.032, -0.08, 0.02] })), ...[0, 1, 2].map((i) => horn([[Math.sin(i * 2.1) * 0.03, 0.02, 0.1], [Math.sin(i * 2.1) * 0.05, 0.03 * Math.cos(i * 2.1), 0.19], [Math.sin(i * 2.1 + 0.5) * 0.02, 0.0, 0.29]], 0.03, 4))), coldLight);
    b.part('handR', toGrip(join(...[-1, 1].map((s) => horn([[s * 0.02, 0.92, 0], [s * 0.13, 1.0, 0], [s * 0.15, 1.18, 0], [s * 0.08, 1.28, 0]], 0.026, 5)))), RUST);
    castGlow(b, 'glowS', 0.14);
  },
};
