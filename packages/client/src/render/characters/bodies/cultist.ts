import { PAL } from '../../materials/palette.ts';
import { block, cloth, join, loft, rock, tube, warp, xf, type V3 } from '../../materials/geo/index.ts';
import { mulberry32 } from '@frontier/shared';
import type { CharacterDefinition } from '../body.ts';
import { ritualAnims } from '../clips/ritual.ts';
import { belt, castGlow, eyes, fist, horn, limb } from '../parts.ts';
import type { RigSpec } from '../rig.ts';
import { bone, crown, ember, emberHot, obsidian, seam } from './ai-kit.ts';
import { skirtWeights } from './mage.ts';

/** A tall narrow flame-shape: tapering robe that never touches the ground, crescent horns, chained censer. */

const RIG: RigSpec = {
  hipY: 1.02, hipW: 0.1, thigh: 0.42, shin: 0.4, ankle: 0.1, toe: 0.14, heel: 0.06,
  spineY: 1.16, chestY: 1.34, neckY: 1.66, shoulderX: 0.2, shoulderY: 1.59, upperArm: 0.31, foreArm: 0.3,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 1.06, 0.08], drive: { k: 'cloth', stiff: 40, lift: 0.07, back: 0.0, min: -0.25, max: 0.9 } },
    { name: 'skirtB', parent: 'hips', pos: [0, 1.06, -0.08], drive: { k: 'cloth', stiff: 34, lift: 0.1, back: 0.06, min: -0.2, max: 1.2 } },
    { name: 'skirtR', parent: 'hips', pos: [-0.08, 1.06, 0], drive: { k: 'cloth', stiff: 36, lift: 0.085, back: 0.02, min: -0.2, max: 1.0 } },
    { name: 'skirtL', parent: 'hips', pos: [0.08, 1.06, 0], drive: { k: 'cloth', stiff: 38, lift: 0.085, back: 0.02, min: -0.2, max: 1.0 } },
    { name: 'tail', parent: 'skirtB', pos: [0, 0.5, -0.22], drive: { k: 'cloth', stiff: 22, lift: 0.08, back: 0.05, min: -0.3, max: 1.0, flutter: 2 } },
    { name: 'censer', parent: 'handR', pos: [-0.2, 0.96, 0.0], drive: { k: 'hang', stiff: 34, swing: 1 } },
    { name: 'halo', parent: 'head', pos: [0, 1.98, -0.16], drive: { k: 'float', bob: 0.02, rate: 1.4 } },
    { name: 'glowC', parent: 'chest', pos: [0, 2.32, 0.2], drive: { k: 'glow' } },
  ],
};

export const cultist: CharacterDefinition = {
  rig: RIG,
  anim: ritualAnims(RIG),
  height: 2.36,
  rim: '#ff7a5a',
  rimStrength: 0.9,
  muzzle: { bone: 'handL', at: [0, 0, 0.12] },
  castMuzzle: { bone: 'glowC', at: [0, 0, 0] },
  glows: ['glowC', 'glowL', 'glowR'],
  build(b) {
    const robe = { c: PAL.crimsonBlack, v: 0.12, top: 0.3 }, inner = { c: PAL.coal, v: 0.1 };
    // Robe narrows to the knees and frays into flame-shaped tongues that burn at the tips.
    const N = 14;
    const rings = [
      { y: 0.18, rx: 0.13, rz: 0.115 }, { y: 0.04, rx: 0.155, rz: 0.14 }, { y: -0.22, rx: 0.2, rz: 0.19, z: -0.01 }, { y: -0.5, rx: 0.235, rz: 0.24, z: -0.03 }, { y: -0.66, rx: 0.255, rz: 0.27, z: -0.045 }, { y: -0.76, rx: 0.27, rz: 0.29, z: -0.05 },
    ].reverse();
    const fray = (x: number, y: number, z: number): V3 => {
      const a = Math.atan2(x, z), k = 1 + 0.06 * Math.sin(a * 7);
      const drop = y < -0.7 ? (Math.sin(a * 7) * 0.5 + 0.5) * 0.2 + (z < -0.05 ? 0.12 : 0) : 0;
      return [x * k, y - drop, z * k];
    };
    const w = skirtWeights(b, 0.02, 0.3), tail = b.bone('tail');
    b.part('hips', warp(loft(rings, { n: N, capBot: false }), fray), { ...robe, c: (f) => (f.y < -0.74 ? PAL.ember : f.y < -0.56 ? PAL.crimsonDeep : Math.abs(Math.atan2(f.x, f.z)) < 0.3 ? PAL.coal : PAL.crimsonBlack), glow: (f) => (f.y < -0.74 ? 0.6 : 0), fade: [-0.75, 0, 0.75] }, (x, y, z) => {
      if (y > -0.45 || z > 0) return w(x, y, z);
      return [[tail, 0.7], [b.bone('skirtB'), 0.3]];
    });
    b.part('hips', warp(loft([{ y: -0.6, rx: 0.2, rz: 0.2, z: -0.04 }, { y: -0.3, rx: 0.17, rz: 0.16 }], { n: 8 }), (x, y, z) => [x, y, z]), inner, w);

    b.part('spine', loft([{ y: -0.02, rx: 0.13, rz: 0.115 }, { y: 0.2, rx: 0.16, rz: 0.135 }], { n: 9 }), robe);
    b.part('chest', loft([{ y: -0.02, rx: 0.16, rz: 0.135 }, { y: 0.16, rx: 0.2, rz: 0.15 }, { y: 0.27, rx: 0.16, rz: 0.13 }, { y: 0.34, rx: 0.08, rz: 0.08 }], { n: 9 }), robe);
    belt(b, 'hips', 0.12, 0.15, 0.135, 0.06, { c: PAL.coal }, bone);
    // Stole: long bone-pale strip with burning marks. The one bright vertical, so the eye reads "tall".
    b.part('skirtF', xf(cloth({ w0: 0.12, w1: 0.17, len: 0.62, cols: 2, rows: 5, curl: 0.02, flare: 0.13, hem: (u) => (u === 0 ? 0.09 : 0) }), { p: [0, 0.02, 0.075] }), { c: PAL.boneShade, v: 0.08, fade: [-0.7, 0, 0.7] });
    for (const [y, z] of [[-0.14, 0.118], [-0.28, 0.148], [-0.42, 0.178]] as const) b.part('skirtF', join(xf(block(0.075, 0.018, 0.02), { p: [0, y, z], r: [0, 0, 0.4] }), xf(block(0.018, 0.075, 0.02), { p: [0, y, z], r: [0, 0, 0.1] })), ember);

    // Yoke: two hard-edged tiers that jut past the shoulders and drop to a point front and back.
    const vee = (x: number, y: number, z: number): V3 => [x, y - (y < 0.16 ? 0.17 * Math.max(0, 1 - Math.abs(x) * 4.6) : 0), z];
    b.part('chest', warp(loft([{ y: 0.09, rx: 0.335, rz: 0.185, sq: 0.35 }, { y: 0.13, rx: 0.33, rz: 0.18, sq: 0.35 }, { y: 0.235, rx: 0.22, rz: 0.15, sq: 0.2 }, { y: 0.3, rx: 0.12, rz: 0.12 }], { n: 12 }), vee), { ...obsidian, c: (f) => (f.g < 12 ? PAL.boneShade : PAL.obsidian) });
    b.part('chest', xf(rock(mulberry32(4), 0.042, { detail: 0, cuts: 0 }), { p: [0, 0.155, 0.17] }), emberHot);
    for (const s of [-1, 1]) b.part('chest', horn([[s * 0.27, 0.16, 0], [s * 0.38, 0.19, -0.01], [s * 0.44, 0.3, -0.03]], 0.05, 4), obsidian);
    b.part('chest', loft([{ y: 0.25, rx: 0.12, rz: 0.12 }, { y: 0.42, rx: 0.17, rz: 0.17, tz: -0.5 }], { n: 9, arc: [0.8, Math.PI * 2 - 0.8], thick: 0.02 }), obsidian);

    // Cowl: tall, peaked, nearly empty. Face is a pit with two embers and an under-lit chin.
    b.part('head', loft([{ y: -0.02, rx: 0.1, rz: 0.1 }, { y: 0.12, rx: 0.115, rz: 0.12 }, { y: 0.26, rx: 0.1, rz: 0.11 }], { n: 7 }), { c: '#1a1016', v: 0, line: 0 });
    b.part('head', xf(block(0.1, 0.03, 0.05, { tx: 0.6 }), { p: [0, 0.03, 0.1], r: [0.4, 0, 0] }), { c: PAL.ember, glow: 0.35, line: 0, v: 0 });
    eyes(b, [0, 0.155, 0.128], 0.046, 0.05, 0.022, { c: PAL.emberHot, glow: 1 }, 0.38);
    const cowl = [
      { y: -0.04, rx: 0.155, rz: 0.15, z: -0.01, open: 0.4 }, { y: 0.09, rx: 0.17, rz: 0.185, z: 0.005, open: 0.56 }, { y: 0.21, rx: 0.16, rz: 0.2, z: 0.01, open: 0.5 },
      { y: 0.31, rx: 0.13, rz: 0.2, z: 0, open: 0.16 }, { y: 0.42, rx: 0.075, rz: 0.12, z: -0.05, open: 0.03 }, { y: 0.55, rx: 0.008, rz: 0.012, z: -0.13, open: 0.03 },
    ];
    b.part('head', loft(cowl, { n: 11, arc: [0.55, 5.73], thick: 0.026 }), { c: (f) => (f.nx * f.x + f.nz * f.z < 0 && f.y < 0.3 ? PAL.coal : PAL.crimsonBlack), v: 0.1, top: 0.3 });
    // Crescent horns: up and inward, almost closing overhead.
    b.sides((s) => b.part('head', b.mir(s, horn([[0.12, 0.2, 0.02], [0.27, 0.27, 0.0], [0.33, 0.45, -0.02], [0.26, 0.64, -0.04], [0.13, 0.75, -0.05]], 0.052, 5)), { c: (f) => (f.y > 0.62 ? PAL.ember : f.y > 0.45 ? PAL.coal : PAL.bone), glow: (f) => (f.y > 0.62 ? 0.7 : 0), v: 0.06 }));

    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.31, 0.078, 0.066), robe);
      b.part(`fore${n}`, limb(0.3, 0.035, 0.032), { c: PAL.ashSkin });
      b.part(`fore${n}`, warp(loft([{ y: -0.31, rx: 0.1, rz: 0.17, z: -0.07, tz: 0.55 }, { y: -0.14, rx: 0.085, rz: 0.11, z: -0.025 }, { y: 0.02, rx: 0.066, rz: 0.066 }], { n: 8 }), (x, y, z) => [x, y - (z < -0.1 && y < -0.2 ? 0.09 : 0), z]), { ...robe, c: (f) => (f.ny < -0.7 ? '#7a2320' : f.y < -0.25 ? PAL.crimsonDeep : PAL.crimsonBlack) });
      fist(b, s, n, 0.105, { c: PAL.ashSkin, v: 0.05 });
      castGlow(b, `glow${n}`, 0.075, [0, -0.08, 0.04]);
    });
    castGlow(b, 'glowC', 0.2);

    // Censer: three chains to a caged coal.
    b.part('censer', join(tube([[0, 0, 0], [0, -0.3, 0]], [0.01, 0.01], 3), ...[0, 2.1, 4.2].map((a) => tube([[0, -0.28, 0], [Math.sin(a) * 0.085, -0.4, Math.cos(a) * 0.085]], [0.009, 0.009], 3))), { c: PAL.brassDark, line: 0.6 });
    b.part('censer', xf(rock(mulberry32(9), 0.075, { detail: 1, cuts: 0 }), { p: [0, -0.47, 0] }), { c: PAL.emberHot, glow: 1, v: 0.1, line: 0 });
    b.part('censer', join(loft([{ y: -0.6, r: 0.012 }, { y: -0.55, r: 0.075 }, { y: -0.5, r: 0.1 }, { y: -0.485, r: 0.105 }], { n: 7 }), loft([{ y: -0.42, r: 0.1 }, { y: -0.38, r: 0.075 }, { y: -0.34, r: 0.02 }], { n: 7 }), ...[0, 1.05, 2.1, 3.14, 4.2, 5.25].map((a) => xf(block(0.018, 0.11, 0.018), { p: [Math.sin(a) * 0.09, -0.45, Math.cos(a) * 0.09] }))), { c: PAL.brassDark, v: 0.08, top: 0.2 });

    // Broken halo of splinters hanging behind the horns.
    b.part('halo', xf(crown(7, 0.17, 0.17, (i) => 0.1 + (i % 2) * 0.05, 0.022, 0.03, 4.4, -2.2), { r: [-Math.PI / 2, 0, 0], p: [0, 0.12, -0.02] }), { c: PAL.ember, glow: 0.8, v: 0.1, line: 0.5 });
    b.part('chest', seam([[-0.12, 0.05, 0.13], [-0.09, 0.1, 0.155], [-0.11, 0.16, 0.15], [-0.06, 0.22, 0.14]], 0.012), ember);
  },
};
