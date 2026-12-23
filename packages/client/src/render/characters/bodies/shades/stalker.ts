import { join, loft, tube, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { wolfAnims, type BeastFit } from '../../clips/fourlegs.ts';
import { horn } from '../../parts.ts';
import { planSpec, type BeastPlan } from '../../plans.ts';
import type { ExtraBone } from '../../rig.ts';
import { beastLeg, hideWeights, trunk } from '../beast-kit.ts';
import { GLOAM, moon, solid, streamer, thinning } from './kit.ts';

/**
 * Gloam stalker. The shape a cat would have if it had been described to somebody who was afraid of
 * them: too long in the leg, no face, and a mouth that opens the wrong way. The eyes are on its sides,
 * for whoever thinks he is behind it.
 */
const HEAD = [1.18, 0.92] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [1.02, -0.5], spine: [1.05, -0.1], neck: [1.08, 0.5], head: HEAD,
  hind: { x: 0.14, z: -0.54, a: 0.36, b: 0.36, c: 0.28, ball: 0.05, lean: 0.42 }, fore: { x: 0.15, z: 0.4, a: 0.36, b: 0.4, c: 0.17, ball: 0.05, lean: 0.22 },
};
const MANE: readonly (readonly [number, number, number, number])[] = [[0, 1.3, 0.5, 0.0], [-0.1, 1.26, 0.42, -0.3], [0.1, 1.26, 0.42, 0.3], [0, 1.3, 0.24, 0.0], [-0.09, 1.25, 0.1, -0.22], [0.09, 1.25, 0.1, 0.22]];
const RIG = planSpec(PLAN, [
  { name: 'jaw', parent: 'head', pos: [0, 1.12, 1.0], drive: { k: 'jaw' } },
  // Smoke instead of a mane: it stands up when it waits and streams when it comes.
  ...MANE.map(([x, y, z, side], i): ExtraBone => ({ name: `mane${i}`, parent: i < 3 ? 'chest' : 'spine', pos: [x, y, z], drive: { k: 'cloth', stiff: 20 + i * 2, lift: -0.05, back: 2.55, min: 1.6, max: 2.9, side, flutter: 3 } })),
  ...[0, 1, 2].map((i): ExtraBone => ({ name: `tail${i}`, parent: 'hips', pos: [(i - 1) * 0.05, 1.12, -0.74], drive: { k: 'cloth', stiff: 26 - i * 4, lift: 0.05, back: 1.05 + (i % 2) * 0.35, min: 0.4, max: 1.8, side: (i - 1) * 0.3, flutter: 1.6, wag: 0.2 } })),
]);
const FIT: BeastFit = { k: 1.12, crouch: 0.15, thick: 0.16, tall: 0.86 };
const cat = wolfAnims(FIT);
export const gloamStalker: CharacterDefinition = {
  rig: RIG, height: 1.5, radius: 0.75, reach: 1.7, rim: GLOAM.wisp, rimStrength: 1.45, muzzle: { bone: 'head', at: [0, -0.04, 0.34] }, glows: [], castTint: GLOAM.violet,
  anim: { ...cat, gait: { ...cat.gait, stride: 1.12, lift: 0.9, bob: 0.045 }, beast: { trot: 0.8, gallop: 1.5, flex: 1.25, roll: 1.7 }, idle: { breath: 0.8, rate: 1.4, sway: 0.6 }, flinch: 0.9 },
  build(b) {
    const skin: Paint = { v: 0.1, top: 0.34, c: (f) => (f.ny > 0.45 ? '#4a4374' : f.ny < -0.5 ? GLOAM.deep : f.g % 5 === 2 ? GLOAM.dark : '#353052') }, w = hideWeights(b, [['hips', -0.45], ['spine', 0.06], ['spine', 0.3], ['chest', 0.6], ['chest', 0.74], ['head', 0.94]]);
    b.part('root', trunk([
      { z: -0.78, y: 1.09, w: 0.05, h: 0.06 }, { z: -0.68, y: 1.05, w: 0.135, h: 0.15 }, { z: -0.48, y: 1.03, w: 0.165, h: 0.18 }, { z: -0.24, y: 1.09, w: 0.105, h: 0.11 }, { z: 0.0, y: 1.06, w: 0.13, h: 0.155 }, { z: 0.26, y: 1.02, w: 0.185, h: 0.25 },
      { z: 0.46, y: 1.06, w: 0.17, h: 0.215, lean: -0.2 }, { z: 0.62, y: 1.13, w: 0.115, h: 0.14, lean: -0.2 }, { z: 0.8, y: 1.18, w: 0.09, h: 0.105 }, { z: 0.94, y: 1.19, w: 0.1, h: 0.095 },
    ], 9), skin, w);
    // Blades of the shoulders and hips, standing higher than the back.
    b.part('spine', join(...[-1, 1].map((s) => horn([[s * 0.12, 0.0, 0.4], [s * 0.15, 0.22, 0.34], [s * 0.12, 0.37, 0.2]], 0.075, 5))), skin); b.part('hips', join(...[-1, 1].map((s) => horn([[s * 0.1, 0.06, 0.06], [s * 0.12, 0.2, 0.0], [s * 0.1, 0.28, -0.12]], 0.06, 5))), skin);
    // Head: a wedge without a face, split from the brow down. What is inside is the only bright thing about it.
    b.part('head', trunk([{ z: -0.02, y: 0.0, w: 0.09, h: 0.09 }, { z: 0.1, y: 0.015, w: 0.115, h: 0.085 }, { z: 0.24, y: 0.0, w: 0.085, h: 0.065 }, { z: 0.36, y: -0.025, w: 0.045, h: 0.036 }, { z: 0.42, y: -0.04, w: 0.012, h: 0.014 }], 8), skin);
    b.part('head', trunk([{ z: 0.09, y: -0.055, w: 0.06, h: 0.03 }, { z: 0.24, y: -0.055, w: 0.05, h: 0.026 }, { z: 0.36, y: -0.055, w: 0.02, h: 0.012 }], 7), { c: GLOAM.violet, glow: 0.9, v: 0, top: 0, line: 0 });
    b.part('head', join(...[-1, 1].flatMap((s) => [0.13, 0.19, 0.25, 0.31, 0.36].map((z, i) => horn([[s * (0.078 - 0.13 * (z - 0.1)), -0.035, z], [s * (0.08 - 0.13 * (z - 0.1)), -0.08, z + 0.01], [s * (0.074 - 0.13 * (z - 0.1)), -0.115 - (i % 2) * 0.02, z]], 0.014, 4)))), moon);
    b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.075, 0.06, 0.02], [s * 0.13, 0.14, -0.1], [s * 0.13, 0.19, -0.3]], 0.042, 5))), skin);
    for (const [bone, d] of [['jaw', 0]] as const) {
      b.part(bone, trunk([{ z: -0.02, y: -0.035, w: 0.082, h: 0.034 }, { z: 0.12, y: -0.045, w: 0.066, h: 0.026 }, { z: 0.27, y: -0.04, w: 0.035, h: 0.018 }, { z: 0.34, y: -0.035, w: 0.01, h: 0.01 }], 7), skin);
      b.part(bone, join(...[-1, 1].flatMap((s) => [0.06, 0.13, 0.2, 0.27].map((z, i) => horn([[s * (0.068 - 0.15 * (z - 0.02)), -0.03, z + d], [s * (0.07 - 0.15 * (z - 0.02)), 0.02, z + d], [s * (0.064 - 0.15 * (z - 0.02)), 0.05 + (i % 2) * 0.02, z + d]], 0.013, 4)))), moon);
    }
    // Eyes along the ribs and the haunch, narrow, all looking the same way.
    b.part('root', join(...[-1, 1].flatMap((s) => [[0.36, 1.13, 0.168], [0.2, 1.1, 0.172], [0.05, 1.12, 0.135], [-0.42, 1.12, 0.148], [-0.56, 1.08, 0.142]].map(([z, y, x], i) => xf(loft([{ y: -0.045, rx: 0.004, rz: 0.004 }, { y: -0.01, rx: 0.02, rz: 0.012 }, { y: 0.012, rx: 0.018, rz: 0.012 }, { y: 0.045, rx: 0.004, rz: 0.004 }], { n: 6 }), { r: [0, 0, Math.PI / 2 - 0.3], s: [1, 1, 1.0 - i * 0.05] })).map((p, i) => { const [z, y, x] = [[0.36, 1.13, 0.168], [0.2, 1.1, 0.172], [0.05, 1.12, 0.135], [-0.42, 1.12, 0.148], [-0.56, 1.08, 0.142]][i]!; return xf(p, { r: [0, s * Math.PI / 2, 0], p: [s * (x! + 0.004), y!, z!] as V3 }); }))), moon, w);
    MANE.forEach((_, i) => { b.part(`mane${i}`, join(...[0, 1, 2, 3].map((j) => xf(streamer(0.056 - j * 0.007, 0.56 - j * 0.07 + (i % 3) * 0.1, i * 4 + j + 3, 0.45), { p: [((j % 2) - 0.5) * 0.07, 0, (j - 1.5) * 0.055], r: [(j - 1.5) * 0.16, 0, ((j % 2) - 0.5) * 0.34] }))), thinning(0.04, -0.6)); });
    for (const i of [0, 1, 2]) b.part(`tail${i}`, tube([[0, 0.05, 0], [0.01, -0.22, 0], [0, -0.46, 0.03], [0.0, -0.74 - i * 0.08, 0.1]], [0.05, 0.05, 0.04, 0.002], 6), thinning(-0.05, -0.85));
    b.sides((_s, n) => {

      const low = thinning(0.1, -0.62), paw: Paint = { ...solid };
      beastLeg(b, n, false, PLAN.hind, { top: [0.09, 0.17], knee: [0.052, 0.075], hock: [0.028, 0.042], low: [0.026, 0.032], upper: skin, lower: low, paw, claw: { c: GLOAM.wisp, glow: 0.5, v: 0, line: 0.5 }, foot: [0.12, 0.07, 0.19], rise: 0.1 });
      beastLeg(b, n, true, PLAN.fore, { top: [0.085, 0.14], knee: [0.052, 0.064], hock: [0.034, 0.04], low: [0.032, 0.036], upper: skin, lower: low, paw, claw: { c: GLOAM.wisp, glow: 0.5, v: 0, line: 0.5 }, foot: [0.13, 0.07, 0.2], rise: 0.12 });
      b.part(`fore${n}`, xf(streamer(0.05, 0.3, 21, 0.3), { p: [0, -0.02, -0.05], r: [0.5, 0, 0] }), thinning(0.02, -0.34)); b.part(`foot${n}`, xf(streamer(0.045, 0.26, 23, 0.3), { p: [0, 0.03, -0.04], r: [0.6, 0, 0] }), thinning(0.02, -0.3));
    });
  },
};
