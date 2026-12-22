import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { titanAnims } from '../../clips/beast.ts';
import { horn, limb } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { GLOAM, moon, solid, streamer, thinning } from './kit.ts';

/**
 * Lantern-eater. It walks the roads of the Gloam on its knuckles and puts out whatever people carry
 * to see by. The lights do not go out inside: they hang in the cage of its ribs and swing.
 */
const RIG: RigSpec = {
  hipY: 1.12, hipW: 0.2, thigh: 0.46, shin: 0.46, ankle: 0.14, toe: 0.2, heel: 0.1,
  spineY: 1.24, chestY: 1.54, neckY: 2.06, neckZ: 0.12, shoulderX: 0.5, shoulderY: 1.88, upperArm: 0.7, foreArm: 0.74,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 2.03, 0.26], drive: { k: 'jaw' } },
    ...([[-0.15, 1.8, 0.16], [0.16, 1.88, 0.12], [0.02, 1.7, 0.02]] as const).map((pos, i): ExtraBone => ({ name: `lamp${i}`, parent: 'chest', pos, drive: { k: 'hang', stiff: 16 + i * 6, swing: 0.35 } })),
    ...[0, 1, 2, 3, 4].map((i): ExtraBone => ({ name: `cloak${i}`, parent: i < 3 ? 'chest' : 'spine', pos: [(i < 3 ? i - 1 : i - 3.5) * 0.3, i < 3 ? 1.98 : 1.5, -0.28], drive: { k: 'cloth', stiff: 18 + i * 2, lift: 0.08, back: 0.2, min: 0, max: 1.2, side: (i < 3 ? i - 1 : i - 3.5) * 0.12, flutter: 1.8 } })),
  ],
};
const base = titanAnims(RIG, { sp: 0.34, ch: 0.2, hd: -0.34, quad: { x: 0.66, y: 0.17, z: 0.82 } });
export const lanternEater: CharacterDefinition = {
  rig: RIG, height: 2.25, radius: 0.95, reach: 2.2, rim: '#ffe2a8', rimStrength: 1.0, muzzle: { bone: 'head', at: [0, 0, 0.5] }, castMuzzle: { bone: 'head', at: [0, 0, 0.55] }, glows: [], castTint: GLOAM.violet,
  anim: { ...base, gait: { ...base.gait, stride: 1.05, sway: 2.2 }, idle: { breath: 1.2, rate: 1.0, sway: 1.4 }, flinch: 0.4 },
  build(b) {
    const skin: Paint = { v: 0.1, top: 0.32, c: (f) => (f.g % 6 === 1 ? '#4a4374' : f.g % 6 === 3 ? GLOAM.dark : '#3a355a') }, bone: Paint = { v: 0.08, top: 0.26, c: (f) => (f.g % 5 === 0 ? '#7f78a8' : '#a39cc8') }, flame: Paint = { c: (f) => (f.y > -0.2 ? '#ffd98a' : '#ffb648'), glow: 1, v: 0, top: 0, line: 0 }, iron: Paint = { c: '#57505f', v: 0.12, top: 0.25 };
    b.part('hips', loft([{ y: -0.2, rx: 0.16, rz: 0.15 }, { y: 0.0, rx: 0.24, rz: 0.2 }, { y: 0.14, rx: 0.2, rz: 0.17 }], { n: 9 }), skin);
    b.part('spine', loft([{ y: -0.04, rx: 0.17, rz: 0.13, z: -0.05 }, { y: 0.14, rx: 0.14, rz: 0.1, z: -0.09 }, { y: 0.3, rx: 0.18, rz: 0.1, z: -0.14 }], { n: 9 }), skin);
    // Back and shoulders are solid; the front is a cage.
    b.part('chest', loft([{ y: -0.1, rx: 0.26, rz: 0.1, z: -0.19 }, { y: 0.14, rx: 0.4, rz: 0.13, z: -0.2 }, { y: 0.34, rx: 0.46, rz: 0.2, z: -0.1 }, { y: 0.46, rx: 0.3, rz: 0.2, z: 0.0 }, { y: 0.52, rx: 0.14, rz: 0.13, z: 0.06 }], { n: 11 }), skin);
    b.part('chest', join(...[0, 1, 2, 3, 4].flatMap((i) => [-1, 1].map((s) => { const y = -0.18 + i * 0.105, k = 0.78 + 0.22 * Math.sin(i * 0.75 + 0.35); return tube([[s * 0.08, y + 0.1, -0.24], [s * 0.34 * k, y + 0.08, -0.16], [s * 0.42 * k, y, 0.06], [s * 0.28 * k, y - 0.06, 0.3], [s * 0.05, y - 0.07, 0.37]], [0.03, 0.036, 0.034, 0.03, 0.012], 5); }))), bone);
    b.part('chest', tube([[0, -0.28, 0.33], [0, 0.0, 0.4], [0, 0.26, 0.33], [0, 0.4, 0.2]], [0.02, 0.036, 0.04, 0.05], 6), bone);
    const big = (...p: Poly[]): Poly => xf(join(...p), { s: 1.4 });
    // A shop lamp, a shrine lamp, a child's paper lantern.
    b.part('lamp0', big(tube([[0, 0.06, 0], [0, -0.08, 0]], [0.008, 0.008], 4), loft([{ y: -0.14, r: 0.075 }, { y: -0.09, r: 0.024 }], { n: 6 }), loft([{ y: -0.32, r: 0.07 }, { y: -0.29, r: 0.074 }], { n: 6 }), ...[0, 1, 2, 3].map((i) => { const a = i * 1.57; return tube([[Math.sin(a) * 0.064, -0.29, Math.cos(a) * 0.064], [Math.sin(a) * 0.064, -0.14, Math.cos(a) * 0.064]], [0.008, 0.008], 4); })), iron); b.part('lamp0', big(loft([{ y: -0.29, r: 0.04 }, { y: -0.23, r: 0.054 }, { y: -0.15, r: 0.02 }], { n: 6 })), flame);
    b.part('lamp1', big(tube([[0, 0.08, 0], [0, -0.14, 0]], [0.007, 0.007], 4), loft([{ y: -0.27, r: 0.03 }, { y: -0.2, r: 0.075 }, { y: -0.16, r: 0.07 }], { n: 8 })), { c: '#9a8550', v: 0.1, top: 0.28 }); b.part('lamp1', big(horn([[0, -0.17, 0], [0.01, -0.1, 0.01], [0, -0.01, 0]], 0.045, 5)), flame);
    b.part('lamp2', big(loft([{ y: -0.3, r: 0.04 }, { y: -0.25, r: 0.085 }, { y: -0.15, r: 0.095 }, { y: -0.05, r: 0.08 }, { y: 0.0, r: 0.035 }], { n: 9 })), { c: (f) => (f.g % 9 % 3 === 0 ? '#ff9a5a' : '#ffc67a'), glow: 0.8, v: 0, top: 0, line: 0.6 });
    for (const i of [0, 1, 2, 3, 4]) b.part(`cloak${i}`, join(streamer(0.17, 0.95 + (i % 3) * 0.14, i + 5, 0.24), xf(streamer(0.12, 0.7 + (i % 2) * 0.2, i + 15, 0.26), { p: [0.12, 0.02, 0.02] })), thinning(0.0, -1.1));
    // All mouth: a lower jaw like a scoop, no eyes, a lure where they might be.
    b.part('chest', tube([[0, 0.4, 0.02], [0, 0.5, 0.08], [0, 0.57, 0.13]], [0.17, 0.14, 0.13], 8), skin);
    b.part('head', warp(loft([{ y: -0.06, rx: 0.15, rz: 0.2, z: 0.1 }, { y: 0.02, rx: 0.2, rz: 0.27, z: 0.14 }, { y: 0.12, rx: 0.19, rz: 0.26, z: 0.1 }, { y: 0.22, rx: 0.13, rz: 0.18, z: 0.03 }, { y: 0.27, rx: 0.05, rz: 0.07, z: -0.02 }], { n: 10 }), (x, y, z) => [x, y - (z > 0.25 && y < 0.06 ? 0.03 : 0), z]), skin);
    b.part('head', xf(loft([{ y: -0.02, rx: 0.13, rz: 0.17 }, { y: 0.0, rx: 0.14, rz: 0.18 }], { n: 9 }), { p: [0, -0.055, 0.2] }), { c: '#6b3a78', v: 0.05, glow: 0.35, line: 0 });
    const fang: Paint = { c: '#d9d2ee', v: 0.05, line: 0.6 };
    b.part('head', join(...Array.from({ length: 11 }, (_, i) => { const a = -1.75 + i * 0.35, x = Math.sin(a) * 0.17, z = 0.15 + Math.cos(a) * 0.23, l = 0.11 + (i % 2) * 0.07; return horn([[x, -0.04, z], [x * 1.04, -0.04 - l * 0.6, z * 1.02], [x * 0.94, -0.04 - l, z * 0.98]], 0.022, 4); })), fang);
    b.part('jaw', loft([{ y: -0.2, rx: 0.1, rz: 0.14, z: 0.06 }, { y: -0.13, rx: 0.17, rz: 0.24, z: 0.08 }, { y: -0.04, rx: 0.2, rz: 0.28, z: 0.09 }], { n: 10 }), skin); b.part('jaw', loft([{ y: -0.045, rx: 0.16, rz: 0.23, z: 0.09 }, { y: -0.03, rx: 0.16, rz: 0.23, z: 0.09 }], { n: 9 }), { c: '#6b3a78', v: 0.05, glow: 0.35, line: 0 });
    b.part('jaw', join(...Array.from({ length: 10 }, (_, i) => { const a = -1.65 + i * 0.366, x = Math.sin(a) * 0.18, z = 0.09 + Math.cos(a) * 0.25, l = 0.1 + ((i + 1) % 2) * 0.08; return horn([[x, -0.05, z], [x * 1.08, -0.05 + l * 0.6, z * 1.03], [x * 1.02, -0.05 + l, z]], 0.021, 4); })), fang);
    b.part('head', tube([[0, 0.24, 0.02], [0, 0.42, 0.06], [0.02, 0.5, 0.24], [0.02, 0.42, 0.42]], [0.026, 0.02, 0.015, 0.012], 5), skin); b.part('head', xf(rock(mulberry32(5), 0.05, { detail: 0, cuts: 0, rough: 0.1 }), { p: [0.02, 0.37, 0.43] }), moon);
    b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.14, 0.16, -0.02], [s * 0.22, 0.24, -0.16], [s * 0.24, 0.24, -0.36]] as V3[], 0.05, 5))), skin);
    b.sides((s, n) => {
      b.part(`pad${n}`, b.mir(s, loft([{ y: -0.2, rx: 0.12, rz: 0.14 }, { y: 0.0, rx: 0.16, rz: 0.18 }, { y: 0.13, rx: 0.09, rz: 0.11 }], { n: 8 })), skin);
      b.part(`arm${n}`, limb(0.7, 0.13, 0.08, { bulge: 0.1 }), skin); b.part(`fore${n}`, limb(0.74, 0.095, 0.07, { bulge: 0.3, at: 0.7 }), thinning(0.3, -1.2));
      b.part(`fore${n}`, horn([[0, 0.02, -0.05], [0, 0.1, -0.16], [0, 0.24, -0.22]], 0.055, 5), bone); b.part(`arm${n}`, xf(streamer(0.09, 0.6, 31 + s, 0.3), { p: [0, -0.1, -0.08] }), thinning(0, -0.66));
      // Walks on the backs of its fingers, so the hooks stay sharp.
      b.part(`hand${n}`, loft([{ y: -0.13, rx: 0.1, rz: 0.13, sq: 0.3 }, { y: 0.02, rx: 0.09, rz: 0.1, sq: 0.2 }], { n: 8 }), solid);
      b.part(`hand${n}`, join(...[-0.36, -0.12, 0.12, 0.36].map((x) => tube([[x * 0.2, -0.08, 0.06], [x * 0.3, -0.14, 0.16], [x * 0.34, -0.1, 0.3], [x * 0.3, 0.0, 0.42]], [0.04, 0.038, 0.026, 0.002], 5))), { v: 0.08, top: 0.2, c: (f) => (f.z > 0.28 ? '#d9d2ee' : '#4a4374') });
      b.part(`leg${n}`, limb(0.46, 0.13, 0.075, { bulge: 0.08 }), skin); b.part(`shin${n}`, limb(0.46, 0.08, 0.05, { bulge: 0.14 }), skin);
      b.part(`foot${n}`, join(...[-0.5, 0, 0.5].map((a) => tube([[0, -0.03, 0], [Math.sin(a) * 0.1, -0.09, 0.02 + Math.cos(a) * 0.12], [Math.sin(a) * 0.2, -0.135, 0.02 + Math.cos(a) * 0.28]], [0.055, 0.042, 0.004], 5)), tube([[0, -0.03, 0], [0, -0.1, -0.08], [0, -0.135, -0.16]], [0.045, 0.03, 0.003], 5)), solid);
    });
  },
};
