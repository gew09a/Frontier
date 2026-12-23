import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import { toGrip, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { staffAnims } from '../../clips/staff.ts';
import { laid } from '../../clips/monsters/lie.ts';
import { castGlow, horn, limb } from '../../parts.ts';
import type { RigSpec } from '../../rig.ts';
import { tufts } from '../beast-kit.ts';
import { bigHand, lump, ring } from '../giants/kit.ts';
import { fringe, strip } from './kit.ts';

/** Fen hag: an old woman as far down as the knees, and below that a heron. She made a trade. She will not say for what. */

const RIG: RigSpec = {
  hipY: 1.06, hipW: 0.13, thigh: 0.36, shin: 0.36, ankle: 0.44, toe: 0.26, heel: 0.02,
  spineY: 1.2, chestY: 1.42, neckY: 1.78, neckZ: 0.14, shoulderX: 0.26, shoulderY: 1.7, upperArm: 0.42, foreArm: 0.44,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.8, 0.18], drive: { k: 'jaw' } },
    strip('mat', 'hips', [0, 1.12, -0.12], { stiff: 30, back: 0.14, lift: 0.07 }), strip('hairR', 'head', [-0.13, 1.95, 0.02], { stiff: 24, back: 0, lift: 0.1, side: -0.06, flutter: 1 }), strip('hairL', 'head', [0.13, 1.95, 0.02], { stiff: 22, back: 0, lift: 0.1, side: 0.06, flutter: 1 }),
    { name: 'trap', parent: 'handR', pos: [-0.26, 0.76, 1.22], drive: { k: 'hang', stiff: 24, swing: 0.4 } }, { name: 'wisp', parent: 'trap', pos: [-0.26, 0.34, 1.22], drive: { k: 'float', bob: 0.03, rate: 2.6, orbit: 0.03 } }, { name: 'glowT', parent: 'trap', pos: [-0.26, 0.34, 1.22], drive: { k: 'glow' } },
  ],
};
export const fenHag: CharacterDefinition = {
  rig: RIG, height: 2.0, radius: 0.6, rim: '#cfe8d0', rimStrength: 0.9, muzzle: { bone: 'trap', at: [0, -0.4, 0] }, glows: ['glowT', 'glowL'], castTint: '#a8f08a',
  anim: laid(withPosture(RIG, staffAnims(RIG), { hipY: -0.1, spRx: 0.52, chRx: 0.4, hdRx: -0.72, hdRz: 0.12, rx: -0.4, ry: -0.05, rz: 0.36, rp: -1.62, lx: 0.32, ly: -0.3, lz: 0.42, lp: 0.7, fRz: 0.02, fLz: 0.1 }, { hipY: -0.16, spRx: 0.56, chRx: 0.36, hdRx: -0.74, rz: 0.4, rp: -1.4, rh: 0.1, lx: 0.3, ly: -0.02, lz: 0.5, lp: -0.3, le: 0.6, fRz: -0.14, fLz: 0.2 }, { stride: 0.92, lift: 1.9, bob: 0.09, lean: 0.1, sway: 1.4 }), 0.36, { hdRx: -0.3 }),
  build(b) {
    const skin: Paint = { c: (f) => (f.g % 9 === 0 ? '#6f7f5c' : '#93a07c'), v: 0.1, top: 0.14 }, reed: Paint = { c: (f) => (f.g % 4 === 0 ? '#5f6a38' : f.g % 4 === 1 ? '#a08d55' : '#857a48'), v: 0.14, top: 0.14 }, wet: Paint = { c: (f) => (f.g % 3 ? '#3f4a35' : '#56633f'), v: 0.12 }, leg: Paint = { c: (f) => (f.g % 5 === 0 ? '#6a5c46' : '#a08a5c'), v: 0.1, top: 0.14 }, bone: Paint = { c: PAL.bone, v: 0.08 };
    // A bundle of mats with a rope round it. The hump is where she keeps things.
    b.part('hips', loft([{ y: -0.24, rx: 0.2, rz: 0.2 }, { y: 0.0, rx: 0.24, rz: 0.22 }, { y: 0.16, rx: 0.21, rz: 0.19 }], { n: 10 }), wet);
    b.part('spine', loft([{ y: -0.05, rx: 0.2, rz: 0.17 }, { y: 0.24, rx: 0.24, rz: 0.2, z: -0.02 }], { n: 10 }), wet); b.part('chest', loft([{ y: -0.04, rx: 0.24, rz: 0.21, z: -0.02 }, { y: 0.16, rx: 0.29, rz: 0.27, z: -0.06 }, { y: 0.32, rx: 0.2, rz: 0.2, z: -0.02 }, { y: 0.4, rx: 0.09, rz: 0.1, z: 0.06 }], { n: 10 }), wet);
    b.part('chest', lump(3, 1, [0.27, 0.23, 0.22], [0, 0.18, -0.24]), wet);
    b.part('hips', fringe(12, 0.08, [0.21, 0.18], 0.52, 0.055, { from: -2.1, to: 2.1, flare: 0.12, seed: 4 }), reed); b.part('mat', fringe(9, 0.02, [0.24, 0.08], 0.62, 0.06, { from: 1.7, to: 4.6, flare: 0.1, seed: 7 }), reed);
    b.part('spine', fringe(15, 0.22, [0.25, 0.22], 0.36, 0.055, { flare: 0.1, seed: 2 }), reed);
    b.part('chest', fringe(15, 0.32, [0.2, 0.2], 0.4, 0.06, { flare: 0.2, seed: 9, z: -0.03 }), reed);
    b.part('chest', join(...[[-0.12, 0.4, -0.3], [0.08, 0.44, -0.3], [0.16, 0.34, -0.38], [-0.02, 0.38, -0.4]].map(([x, y, z], i) => tube([[x!, y! - 0.1, z!], [x! * 1.3, y! + 0.14, z! - 0.05], [x! * 1.8, y! + 0.3 + (i % 2) * 0.1, z! - 0.14]], [0.016, 0.013, 0.004], 4))), reed); b.part('chest', join(...[[0.144, 0.66, -0.4], [-0.2, 0.6, -0.4]].map((p) => xf(loft([{ y: -0.07, r: 0.01 }, { y: -0.05, r: 0.028 }, { y: 0.05, r: 0.028 }, { y: 0.08, r: 0.006 }], { n: 6 }), { p: p as unknown as V3, r: [-0.3, 0, 0] }))), { c: '#5d3f2e', v: 0.1 });
    b.part('hips', loft([{ y: 0.06, rx: 0.235, rz: 0.215 }, { y: 0.11, rx: 0.235, rz: 0.215 }], { n: 10 }), { c: '#8b7650', v: 0.12 }); b.part('hips', join(tube([[-0.2, 0.06, 0.12], [-0.22, -0.06, 0.14]], [0.01, 0.01], 4), lump(4, 0.055, [0.9, 1, 1], [-0.22, -0.12, 0.15]), lump(5, 0.04, [0.9, 1, 1], [-0.24, -0.2, 0.13])), bone);

    // Face: all of it leaning toward the tip of the nose.
    b.part('head', loft([{ y: -0.06, rx: 0.08, rz: 0.09, z: 0.03 }, { y: 0.04, rx: 0.125, rz: 0.14, z: 0.03 }, { y: 0.15, rx: 0.15, rz: 0.16, z: 0.01 }, { y: 0.27, rx: 0.14, rz: 0.15, z: -0.02 }, { y: 0.35, rx: 0.07, rz: 0.08, z: -0.04 }], { n: 9 }), skin);
    b.part('head', horn([[0, 0.17, 0.14], [0.005, 0.15, 0.3], [0.0, 0.06, 0.44], [0.01, -0.05, 0.48]], 0.062, 6), { ...skin, c: (f) => (f.z > 0.36 ? '#a67a62' : '#93a07c') }); b.part('head', lump(3, 0.026, [1, 1, 1], [0.05, 0.13, 0.3]), { c: '#7d6a4c', line: 0.6 });
    b.part('jaw', join(loft([{ y: -0.11, rx: 0.03, rz: 0.03, z: 0.14 }, { y: -0.05, rx: 0.08, rz: 0.07, z: 0.07 }, { y: 0.01, rx: 0.1, rz: 0.09, z: 0.03 }], { n: 7 }), horn([[0, -0.07, 0.12], [0, -0.1, 0.2], [0, -0.05, 0.27]], 0.04, 5)), skin);
    b.part('head', xf(block(0.13, 0.016, 0.03), { p: [0, 0.018, 0.155], r: [0.1, 0, 0.08] }), { c: '#2a2a22', line: 0, v: 0 }); b.part('head', horn([[0.03, 0.02, 0.165], [0.032, -0.01, 0.175], [0.03, -0.04, 0.17]], 0.014, 4), { c: PAL.cream, line: 0.5 });
    // One eye like the moon in a ditch. The other was part of the price.
    b.part('head', xf(rock(mulberry32(7), 0.052, { detail: 1, cuts: 0, rough: 0 }), { p: [-0.075, 0.18, 0.135] }), { c: '#eaf5c0', glow: 0.85, v: 0, line: 0.5 }); b.part('head', xf(rock(mulberry32(7), 0.016, { detail: 0, cuts: 0 }), { p: [-0.078, 0.178, 0.186] }), { c: '#1c2018', line: 0, v: 0 });
    b.part('head', join(tube([[0.03, 0.175, 0.165], [0.075, 0.165, 0.155], [0.12, 0.18, 0.12]], [0.006, 0.01, 0.005], 4), ...[0.045, 0.075, 0.105].map((x) => tube([[x, 0.15, 0.165 - x * 0.12], [x, 0.195, 0.165 - x * 0.12]], [0.005, 0.005], 3))), { c: '#2a2a22', line: 0, v: 0 });
    b.part('head', join(xf(block(0.1, 0.028, 0.05, { bev: 0.008 }), { p: [-0.078, 0.245, 0.14], r: [0.2, -0.3, 0.24] }), xf(block(0.1, 0.03, 0.05, { bev: 0.008 }), { p: [0.078, 0.225, 0.14], r: [0.2, 0.3, 0.1] })), { c: '#6f7f5c', v: 0.08 });
    b.sides((s, n) => b.part('head', horn([[s * 0.13, 0.15, -0.0], [s * 0.21, 0.19, -0.04], [s * 0.3, 0.27, -0.1]], 0.045, 4), skin) ?? void n);
    b.part('head', tufts([[[0.06, 0.33, -0.02], [0.12, 0.2, -0.2], 0.07], [[-0.06, 0.33, -0.02], [-0.12, 0.2, -0.2], 0.07], [[0, 0.35, -0.04], [0.0, 0.14, -0.24], 0.08], [[0.03, 0.34, 0.04], [0.1, 0.28, 0.16], 0.04]]), wet);
    for (const n of ['hairR', 'hairL'] as const) { const s = n === 'hairR' ? -1 : 1; b.part(n, join(...[0, 1, 2].map((i) => tube([[s * 0.0, 0.08, -i * 0.07 + 0.03], [s * (0.05 + i * 0.02), -0.12, -i * 0.08 + 0.03], [s * (0.03 + i * 0.02), -0.42 - i * 0.06, -i * 0.08 + 0.04]], [0.035, 0.044, 0.006], 4, 0.5))), wet); }
    b.part('head', join(...[-0.5, 0.1, 0.7].map((a) => xf(rock(mulberry32(5), 0.034, { detail: 0, cuts: 0, squash: [1, 0.5, 1] }), { p: [Math.sin(a) * 0.12, 0.33, Math.cos(a) * 0.1 - 0.02] }))), { c: '#d9cba4', v: 0.1, top: 0.2 });

    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.42, 0.075, 0.045, { n: 6 }), skin); b.part(`fore${n}`, limb(0.44, 0.05, 0.036, { n: 6 }), skin);
      b.part(`arm${n}`, fringe(8, 0.03, [0.05, 0.05], 0.36, 0.045, { flare: 0.07, seed: s + 5 }), reed);
      if (s > 0) bigHand(b, s, n, 0.17, skin, { c: '#3a3428' }, 1.4); else { b.part('handR', lump(3, 0.07, [1, 1, 1.1], [0, 0, 0]), skin); b.part('handR', join(...[-0.045, 0, 0.045].map((z) => tube([[0.05, 0.02, z], [0.0, -0.06, z], [-0.055, -0.02, z]], [0.02, 0.022, 0.014], 5))), skin); }
      // Heron from here down: knob, shank, and three long toes with one behind.
      b.part(`leg${n}`, limb(0.36, 0.09, 0.04, { n: 6 }), wet); b.part(`shin${n}`, loft([{ y: -0.37, r: 0.034 }, { y: -0.2, r: 0.024 }, { y: 0, r: 0.034 }, { y: 0.04, r: 0.02 }], { n: 6 }), leg);
      b.part(`foot${n}`, join(lump(2, 0.042, [1, 1, 1], [0, 0, -0.005]), tube([[0, 0, 0], [0, -0.2, 0.06], [0, -0.41, 0.14]], [0.03, 0.022, 0.026], 6)), leg);
      b.part(`foot${n}`, join(...[-0.13, 0, 0.13].map((x) => tube([[0, -0.41, 0.14], [x * 0.7, -0.415, 0.25], [x * 1.2, -0.43, 0.36 + (x === 0 ? 0.04 : 0)]], [0.024, 0.02, 0.012], 5)), tube([[0, -0.41, 0.14], [0, -0.42, 0.02]], [0.022, 0.01], 5)), leg);
      castGlow(b, `glow${n}`, 0.09, [0, -0.12, 0.06]);
    });
    // Crook of bog oak, and hanging from it an eel trap with something in it that is not an eel.
    b.part('handR', toGrip(tube([[0.01, -0.86, 0], [-0.03, -0.3, 0.01], [0.03, 0.3, -0.01], [-0.02, 0.86, 0], [0.02, 1.16, 0], [0.14, 1.34, 0], [0.3, 1.32, 0], [0.34, 1.22, 0]], [0.024, 0.032, 0.03, 0.034, 0.034, 0.03, 0.024, 0.01], 6)), { c: '#4c3f38', v: 0.12, top: 0.2 });
    const wick: Paint = { c: (f) => (f.g % 2 ? '#a58a56' : '#7d6540'), v: 0.12 };
    b.part('trap', join(tube([[0, 0.02, 0], [0, -0.14, 0]], [0.012, 0.012], 4), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * 6.283, s = Math.sin(a), c = Math.cos(a); return tube([[s * 0.03, -0.14, c * 0.03], [s * 0.12, -0.28, c * 0.12], [s * 0.13, -0.48, c * 0.13], [s * 0.06, -0.66, c * 0.06]], [0.011, 0.013, 0.013, 0.01], 4); }), ...[[-0.26, 0.115], [-0.4, 0.14], [-0.54, 0.115]].map(([y, r]) => ring(r!, r!, 0.012, 9, 4, [0, y!, 0]))), wick);
    b.part('wisp', join(xf(rock(mulberry32(6), 0.062, { detail: 1, cuts: 0, rough: 0.08 }), {}), loft([{ y: 0.02, r: 0.045 }, { y: 0.15, r: 0.002, x: 0.02 }], { n: 5 })), { c: '#b6ff8a', glow: 1, line: 0, v: 0 });
    castGlow(b, 'glowT', 0.16);
  },
};
