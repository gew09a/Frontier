import { mulberry32 } from '@frontier/shared';
import { blade, block, cloth, clothRow, isBladeEdge, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import { chain, toGrip, type CharacterDefinition } from '../body.ts';
import { withPosture } from '../clips/folk.ts';
import { greatswordAnims } from '../clips/greatsword.ts';
import { castGlow, limb } from '../parts.ts';
import type { RigSpec } from '../rig.ts';
import { BONE, boneHand, COLD_DEEP, coldLight, jawBone, longBone, ribCage, skull, thorns, vertebrae } from './bone-kit.ts';

/**
 * The Hollow King. They took the crown when they buried him, so the briars made him another: it grew
 * in through the brow and out through the back. Half his plate is gone, and there is nothing in the
 * other half but a cold fire where a heart would sit. Everything hangs; only the sword is upright.
 */
const RIG: RigSpec = {
  hipY: 1.0, hipW: 0.15, thigh: 0.43, shin: 0.41, ankle: 0.14, toe: 0.18, heel: 0.08,
  spineY: 1.13, chestY: 1.34, neckY: 1.74, neckZ: 0.04, shoulderX: 0.38, shoulderY: 1.64, upperArm: 0.37, foreArm: 0.36,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.75, 0.09], drive: { k: 'jaw' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 1.06, 0.17], drive: { k: 'skirt', face: 'F', amount: 0.8 } }, { name: 'skirtB', parent: 'hips', pos: [0, 1.06, -0.16], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
    { name: 'cape0', parent: 'chest', pos: [0, 1.66, -0.24], drive: { k: 'cloth', stiff: 34, lift: 0.075, back: 0.14, min: 0.06, max: 1.0 } }, { name: 'cape1', parent: 'cape0', pos: [0, 1.22, -0.24], drive: { k: 'cloth', stiff: 24, lift: 0.045, back: 0.06, min: -0.15, max: 0.7 } }, { name: 'cape2', parent: 'cape1', pos: [0, 0.74, -0.24], drive: { k: 'cloth', stiff: 17, lift: 0.045, back: 0.05, min: -0.25, max: 0.8, flutter: 1.9 } },
    { name: 'hair0', parent: 'head', pos: [0, 1.96, -0.12], drive: { k: 'cloth', stiff: 20, lift: 0.08, back: 0.1, min: -0.2, max: 1, flutter: 2 } },
    { name: 'heart', parent: 'chest', pos: [0.05, 1.48, 0.02], drive: { k: 'fire', dies: true } },
  ],
};
const sword = greatswordAnims(RIG);

export const hollowKing: CharacterDefinition = {
  rig: RIG, height: 2.5, rim: '#b4f0e0', rimStrength: 1.15,
  // A king does not hurry and does not stand up straight for anybody any more.
  anim: { ...withPosture(RIG, sword, { spRx: 0.12, chRx: 0.1, hdRx: 0.02, hdRz: 0.08 }, { spRx: 0.18, chRx: 0.1, hdRx: -0.14 }, { stride: 1.05, bob: 0.07, sway: 1.7 }), idle: { breath: 0.8, rate: 0.9, sway: 0.7 }, flinch: 0.3 },
  muzzle: { bone: 'handR', at: [0, 0, 1.5] }, castMuzzle: { bone: 'glowL', at: [0, -0.2, 0.08] }, glows: ['glowL'], castTint: COLD_DEEP,
  build(b) {
    const plate: Paint = { c: (f) => (f.g % 7 === 2 ? '#6c5d58' : f.g % 7 === 5 ? '#5b6766' : '#5f5d62'), v: 0.13, top: 0.32 }, edge: Paint = { c: '#a08f62', v: 0.12, top: 0.28 }, dark: Paint = { c: '#33323a', v: 0.1 };
    const briar: Paint = { c: (f) => (f.g % 4 === 0 ? '#6b2b32' : '#4b2f33'), v: 0.14, top: 0.24 };

    b.part('hips', join(...[-1, 1].map((s) => xf(loft([{ y: -0.12, rx: 0.05, rz: 0.06 }, { y: 0.0, rx: 0.11, rz: 0.08 }, { y: 0.12, rx: 0.13, rz: 0.06, z: -0.02 }, { y: 0.17, rx: 0.08, rz: 0.04, z: -0.03 }], { n: 7 }), { p: [s * 0.11, 0, 0], r: [0, 0, s * -0.3] })), vertebrae(-0.04, 0.16, 0.05)), BONE);
    b.part('spine', vertebrae(-0.02, 0.24, 0.048), BONE); b.part('chest', vertebrae(-0.03, 0.42, 0.046, 0), BONE);
    ribCage(b, 0.25, 0.19, -0.07, 0.34, 6, 0.024);
    // The fire that will not go out.
    b.part('heart', join(rock(mulberry32(8), 0.1, { detail: 1, cuts: 0, rough: 0.14 }), xf(loft([{ y: -0.02, r: 0.07 }, { y: 0.08, r: 0.06 }, { y: 0.22, r: 0.002 }], { n: 6 }), {})), { c: (f) => (f.y > 0.1 ? COLD_DEEP : '#d8fff2'), glow: 1, v: 0, line: 0 });
    // Cuirass: right half and back stand, the left was torn off with the arm it covered.
    b.part('chest', loft([{ y: -0.08, rx: 0.27, rz: 0.21 }, { y: 0.06, rx: 0.36, rz: 0.26, z: 0.01, sq: 0.3 }, { y: 0.22, rx: 0.4, rz: 0.27, z: 0.01, sq: 0.35 }, { y: 0.34, rx: 0.33, rz: 0.22, sq: 0.25 }, { y: 0.4, rx: 0.2, rz: 0.17 }], { n: 11, arc: [2.0, Math.PI * 2 - 0.12], thick: 0.034 }), plate);
    b.part('chest', join(tube([[-0.03, -0.08, 0.215], [-0.045, 0.06, 0.285], [-0.05, 0.22, 0.3], [-0.04, 0.35, 0.24]], [0.018, 0.026, 0.026, 0.016], 5), ...[[0.02, 0.14, 0.3, 0.12, 0.17], [0.0, 0.27, 0.27, 0.1, 0.33], [0.0, 0.02, 0.27, 0.09, -0.02]].map(([x, y, z, x1, y1]) => tube([[x! - 0.05, y!, z!], [x! + 0.02, y! + 0.02, z! + 0.03], [x1!, y1!, z! + 0.05]], [0.045, 0.03, 0.002], 4))), plate);
    b.part('chest', loft([{ y: 0.32, rx: 0.26, rz: 0.21, open: 0.7 }, { y: 0.46, rx: 0.29, rz: 0.25, tz: -0.4, open: 0.8 }, { y: 0.56, rx: 0.33, rz: 0.3, tz: -0.6, open: 1.0 }], { n: 11, arc: [0.7, 5.5], thick: 0.03 }), { ...plate, c: (f) => (f.y > 0.52 ? '#a08f62' : (plate.c as (q: typeof f) => string)(f)) });
    b.part('hips', loft([{ y: 0.08, rx: 0.235, rz: 0.19 }, { y: 0.16, rx: 0.23, rz: 0.185 }], { n: 10 }), dark); b.part('hips', join(...[-2, -1, 0, 1, 2].map((i) => xf(rock(mulberry32(i + 9), 0.042, { detail: 0, cuts: 2, squash: [1, 1, 0.6] }), { p: [i * 0.085, 0.12, 0.2 - Math.abs(i) * 0.02] }))), edge);

    // Royal cloth: what was purple once. It reaches the ground and has been dragged over most of it.
    const royal: Paint = { v: 0.12, fade: [-1.6, 0, 0.68], c: (f) => { const r = clothRow(f.g, 9); return r === 0 ? '#8f8576' : r >= 8 ? '#2f3438' : r >= 6 ? '#3c3440' : '#54414f'; } };
    b.part('cape0', xf(cloth({ w0: 0.7, w1: 1.3, len: 1.5, cols: 9, rows: 9, thick: 0.03, curl: 0.2, flare: 0.1, pleat: 0.03, hem: (u) => 0.2 * Math.sin(u * 10) - 0.16 * Math.abs(Math.sin(u * 4.3 + 0.6)) }), { r: [0, Math.PI, 0] }), royal, chain([b.bone('cape0'), b.bone('cape1'), b.bone('cape2')], [0.44, 0.48, 0.5]));
    // Collar of somebody's ermine, moulted.
    b.part('chest', join(...Array.from({ length: 11 }, (_, i) => { const a = 1.5 + (i / 10) * 3.3, x = Math.sin(a), z = Math.cos(a); return tube([[x * 0.3, 0.37, z * 0.22], [x * 0.42, 0.34, z * 0.32], [x * 0.47, 0.18 - (i % 2) * 0.06, z * 0.37]], [0.075, 0.07, 0.004], 5); })), { c: (f) => (f.g % 6 === 0 ? '#5a5358' : '#a59a88'), v: 0.12, top: 0.16 });
    b.part('skirtF', cloth({ w0: 0.26, w1: 0.24, len: 0.72, cols: 4, rows: 5, thick: 0.024, curl: 0.03, belly: 0.02, hem: (u) => 0.14 * Math.sin(u * 7 + 0.5) }), { v: 0.12, fade: [-0.8, 0, 0.6], c: (f) => (clothRow(f.g, 4) >= 4 ? '#2f3438' : '#54414f') });
    b.part('skirtB', xf(cloth({ w0: 0.34, w1: 0.34, len: 0.6, cols: 4, rows: 4, thick: 0.024, curl: 0.04, hem: (u) => 0.12 * Math.sin(u * 8) }), { r: [0, Math.PI, 0] }), { c: '#3c3440', v: 0.12, fade: [-0.7, 0, 0.6] });

    // Skull, and what grew where the crown was.
    skull(b, 1.24); jawBone(b, 1.24, [0, 0.0, 0.0]);
    const ring = (y: number, r: number, wob: number, seed: number): V3[] => Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [Math.sin(a) * (r + 0.02 * Math.sin(a * 3 + seed)), y + wob * Math.sin(a * 2 + seed), Math.cos(a) * (r * 1.1 + 0.02 * Math.cos(a * 4)) - 0.01]; });
    b.part('head', join(thorns(ring(0.3, 0.19, 0.035, 1), 0.024, 5, 3.6), thorns(ring(0.34, 0.175, 0.04, 3.2), 0.02, 9, 3.8)), briar);
    // Six canes stand up out of the ring like the points it replaced.
    b.part('head', join(...[[0, 0.42, 0.24], [0.95, 0.34, 0.2], [-0.95, 0.3, 0.2], [1.95, 0.38, 0.22], [-1.95, 0.42, 0.24], [3.14, 0.3, 0.2]].map(([a, h, l], i) => { const s = Math.sin(a!), c = Math.cos(a!); return thorns([[s * 0.17, 0.28, c * 0.19], [s * 0.22, 0.28 + h! * 0.45, c * 0.23], [s * 0.2 + 0.02, 0.28 + h! * 0.8, c * 0.24], [s * l!, 0.3 + h! * 1.15, c * l!]], 0.021, 20 + i, 3.2); })), briar);
    // Where they went in.
    b.part('head', join(...[[-0.09, 0.27, 0.165], [0.1, 0.26, 0.16], [0.02, 0.3, 0.18]].map((p) => tube([[p[0]!, p[1]! + 0.03, p[2]!], [p[0]! * 1.05, p[1]! - 0.03, p[2]! + 0.02], [p[0]! * 1.1, p[1]! - 0.1, p[2]! + 0.012]], [0.008, 0.011, 0.002], 4))), { c: '#5a262c', v: 0.05, line: 0 });
    b.part('hair0', join(...[-0.11, -0.05, 0.02, 0.09].map((x, i) => tube([[x, 0.02, 0.04 - Math.abs(x) * 0.5], [x * 1.3, -0.2, -0.05], [x * 1.4 + 0.02, -0.46 - (i % 2) * 0.12, -0.04]], [0.03, 0.028, 0.002], 4))), { c: '#a8a49a', v: 0.12, line: 0.7 });

    b.sides((s, n) => {
      if (s < 0) {
        // The great pauldron: three lames and a rim of thorns wrought in iron, which used to be decoration.
        const at = { p: [0.1, 0.05, -0.01] as V3, r: [0, 0, -0.28] as V3, s: 1.18 }, lame = (rings: { y: number; rx: number; rz: number; x?: number }[]) => b.mir(s, xf(loft(rings.map((q) => ({ ...q, sq: 0.5, tx: 0.16 })), { n: 9 }), at));
        b.part('padR', join(lame([{ y: -0.08, rx: 0.22, rz: 0.26 }, { y: 0.02, rx: 0.21, rz: 0.24 }, { y: 0.11, rx: 0.14, rz: 0.17, x: -0.02 }, { y: 0.15, rx: 0.05, rz: 0.08, x: -0.03 }]), lame([{ y: -0.22, rx: 0.18, rz: 0.22 }, { y: -0.09, rx: 0.205, rz: 0.24 }]), lame([{ y: -0.34, rx: 0.145, rz: 0.18 }, { y: -0.2, rx: 0.165, rz: 0.2 }])), plate);
        b.part('padR', lame([{ y: -0.12, rx: 0.228, rz: 0.268 }, { y: -0.075, rx: 0.234, rz: 0.274 }]), edge);
        b.part('padR', b.mir(s, join(...[-0.18, -0.04, 0.1, 0.22].map((z, i) => tube([[0.22, 0.12, z * 0.9], [0.32, 0.22 + i * 0.01, z], [0.35, 0.4 - Math.abs(z) * 0.4, z * 1.15]], [0.045, 0.03, 0.001], 5)))), plate);
        b.part('armR', limb(0.37, 0.1, 0.082), dark); b.part('foreR', limb(0.36, 0.085, 0.078), dark);
        b.part('foreR', loft([{ y: -0.31, rx: 0.09, rz: 0.095 }, { y: -0.12, rx: 0.108, rz: 0.113 }, { y: 0.02, rx: 0.14, rz: 0.145 }], { n: 8 }), plate); b.part('foreR', loft([{ y: -0.02, rx: 0.145, rz: 0.15 }, { y: 0.03, rx: 0.15, rz: 0.156 }], { n: 8 }), edge);
      } else {
        // The other shoulder is bone, and the briars hold it on.
        b.part('padL', xf(rock(mulberry32(4), 0.075, { detail: 1, cuts: 0, rough: 0.05 }), {}), BONE); b.part('armL', longBone(0.37, 0.034), BONE);
        b.part('foreL', join(xf(longBone(0.36, 0.025), { p: [0.028, 0, 0] }), xf(longBone(0.36, 0.021), { p: [-0.03, 0, 0] })), BONE);
        b.part('armL', thorns([[0.02, 0.1, 0.05], [0.06, -0.02, 0.0], [0.0, -0.1, -0.055], [-0.055, -0.18, 0.0], [0.0, -0.26, 0.05], [0.05, -0.34, 0.0]], 0.015, 31, 3.4), briar);
        b.part('chest', thorns([[0.05, 0.36, 0.2], [0.2, 0.38, 0.17], [0.34, 0.34, 0.06], [0.4, 0.28, -0.08], [0.26, 0.22, -0.2]], 0.02, 33, 3.2), briar);
      }
      boneHand(b, s, n, 0.175, s > 0 ? 1.35 : 1);
      b.part(`leg${n}`, longBone(0.43, 0.045), BONE); b.part(`shin${n}`, join(longBone(0.41, 0.036), xf(longBone(0.39, 0.018), { p: [s * 0.045, 0, -0.015] })), BONE);
      b.part(`leg${n}`, b.mir(s, join(xf(block(0.21, 0.34, 0.05, { bev: 0.02, tx: 0.82 }), { p: [0.08, -0.1, 0.07], r: [-0.12, 0.7, 0.1] }), xf(block(0.16, 0.2, 0.045, { bev: 0.02, tx: 0.8 }), { p: [0.1, -0.3, 0.06], r: [-0.12, 0.7, 0.1] }))), plate);
      b.part(`shin${n}`, loft([{ y: -0.36, rx: 0.1, rz: 0.105, z: 0.01 }, { y: -0.14, rx: 0.122, rz: 0.128, z: 0.015 }, { y: 0.0, rx: 0.1, rz: 0.115, z: 0.02 }], { n: 8 }), plate); b.part(`shin${n}`, xf(loft([{ y: -0.1, rx: 0.05, rz: 0.03 }, { y: 0.02, rx: 0.09, rz: 0.05 }, { y: 0.16, rx: 0.012, rz: 0.012, z: 0.02 }], { n: 5 }), { p: [0, 0.02, 0.115] }), edge);
      b.part(`foot${n}`, loft([{ y: -0.14, rx: 0.1, rz: 0.18, z: 0.07, sq: 0.45 }, { y: -0.05, rx: 0.095, rz: 0.15, z: 0.05, sq: 0.4, tz: -0.15 }, { y: 0.04, rx: 0.088, rz: 0.095, sq: 0.2 }], { n: 8 }), plate); b.part(`foot${n}`, tube([[0, -0.1, 0.22], [0, -0.09, 0.31], [0, -0.05, 0.38]], [0.05, 0.03, 0.002], 5), plate);
      castGlow(b, `glow${n}`, 0.18, [0, -0.2, 0.08]);
    });

    // Greatsword, taller than most who came to take it: notched, fullered, the briar gone up it as if it were a trellis.
    b.part('handR', toGrip(blade([{ y: 0.18, l: 0.085, r: 0.085, t: 0.034 }, { y: 0.34, l: 0.11, r: 0.11, t: 0.034 }, { y: 0.62, l: 0.1, r: 0.1, t: 0.032 }, { y: 0.68, l: 0.075, r: 0.1, t: 0.03 }, { y: 0.76, l: 0.1, r: 0.1, t: 0.03 }, { y: 1.12, l: 0.1, r: 0.098, t: 0.028 }, { y: 1.18, l: 0.1, r: 0.07, t: 0.026 }, { y: 1.26, l: 0.104, r: 0.1, t: 0.026 }, { y: 1.62, l: 0.11, r: 0.108, t: 0.022 }, { y: 1.74, l: 0.05, r: 0.11, t: 0.016 }, { y: 1.88, l: -0.05, r: 0.07, t: 0.003 }])), { c: (f) => (isBladeEdge(f.g) ? '#b5bcb8' : '#5b6064'), v: 0.1, top: 0.12 });
    for (const z of [0.036, -0.036]) b.part('handR', toGrip(xf(block(0.03, 0.95, 0.008, { y0: 0.4, tx: 0.6 }), { p: [0, 0, z] })), { c: COLD_DEEP, glow: 0.75, v: 0, line: 0 });
    b.part('handR', toGrip(join(...[-1, 1].map((s) => tube([[0, 0.13, 0], [s * 0.16, 0.13, 0], [s * 0.3, 0.19, 0], [s * 0.36, 0.3, 0]], [0.05, 0.045, 0.034, 0.004], 5)), loft([{ y: -0.46, r: 0.02 }, { y: -0.4, r: 0.066 }, { y: -0.34, r: 0.056 }, { y: -0.33, r: 0.03 }], { n: 7 }))), edge);
    b.part('handR', toGrip(loft([{ y: -0.34, r: 0.032 }, { y: 0.11, r: 0.036 }], { n: 6 })), dark);
    b.part('handR', toGrip(xf(rock(mulberry32(2), 0.05, { detail: 0, cuts: 0 }), { p: [0, 0.14, 0], s: [1, 1, 1.2] })), coldLight);
    b.part('handR', toGrip(thorns([[0.06, 0.08, 0.05], [-0.06, 0.24, 0.06], [-0.12, 0.38, 0.0], [0.0, 0.5, -0.06], [0.11, 0.64, 0.0], [0.0, 0.78, 0.055], [-0.1, 0.92, 0.0], [-0.02, 1.02, -0.05]], 0.016, 44, 3.2)), briar);
  },
};
