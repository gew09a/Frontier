import { PAL } from '../../materials/palette.ts';
import { block, cloth, join, loft, xf, type V3 } from '../../materials/geo/index.ts';
import { toGrip, type CharacterDefinition } from '../body.ts';
import { dualBladeAnims } from '../clips/dual.ts';
import { belt, castGlow, eyes, fist, horn, limb } from '../parts.ts';
import type { RigSpec } from '../rig.ts';
import { bone, ember, emberEdge, emberEdgeGlow, jagged, obsidian, rag, seam, spike } from './ai-kit.ts';

/** Feral raider: bent double over digitigrade legs, bone mask with swept horns, two saw-toothed blades. */

const RIG: RigSpec = {
  hipY: 0.98, hipW: 0.14, thigh: 0.37, shin: 0.35, ankle: 0.27, toe: 0.17, heel: -0.04,
  spineY: 1.08, chestY: 1.24, neckY: 1.45, neckZ: 0.1, shoulderX: 0.27, shoulderY: 1.41, upperArm: 0.31, foreArm: 0.32,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 1.0, 0.12], drive: { k: 'skirt', face: 'F', amount: 0.8 } },
    { name: 'skirtB', parent: 'hips', pos: [0, 1.0, -0.13], drive: { k: 'cloth', stiff: 45, lift: 0.1, back: 0.25, min: 0, max: 1.2 } },
    { name: 'jaw', parent: 'head', pos: [0, 1.5, 0.18], drive: { k: 'jaw' } },
  ],
};

export const skirmisher: CharacterDefinition = {
  rig: RIG,
  anim: dualBladeAnims(RIG, { sp: 0.55, ch: 0.3, hd: -0.72, crouch: 0.24 }),
  height: 1.62,
  rim: '#ff9a62',
  rimStrength: 0.75,
  muzzle: { bone: 'handR', at: [0, 0, 0.7] },
  build(b) {
    const skin = { c: PAL.ashSkin, v: 0.08, top: 0.18 }, skinDark = { c: PAL.ashSkinDark, v: 0.08 }, hide = { c: PAL.leatherDark, v: 0.08 };

    b.part('hips', loft([{ y: -0.14, rx: 0.09, rz: 0.09 }, { y: -0.03, rx: 0.165, rz: 0.13 }, { y: 0.11, rx: 0.135, rz: 0.11 }], { n: 8 }), hide);
    belt(b, 'hips', 0.06, 0.155, 0.128, 0.07, hide, bone);
    b.part('spine', loft([{ y: -0.02, rx: 0.12, rz: 0.1 }, { y: 0.09, rx: 0.125, rz: 0.105 }, { y: 0.18, rx: 0.175, rz: 0.14 }], { n: 8 }), skinDark);
    // Wedge ribcage, shoulders thrown forward.
    b.part('chest', loft([{ y: -0.05, rx: 0.17, rz: 0.14 }, { y: 0.08, rx: 0.24, rz: 0.185, z: 0.01 }, { y: 0.19, rx: 0.25, rz: 0.17, z: 0.015 }, { y: 0.26, rx: 0.13, rz: 0.12, z: 0.04 }], { n: 9 }), skin);
    for (const s of [-1, 1]) for (const y of [0.02, 0.1]) b.part('chest', xf(block(0.13, 0.028, 0.03), { p: [s * 0.1, y, 0.165 + y * 0.12], r: [0, s * 0.5, -s * 0.3] }), { c: PAL.crimsonDeep, line: 0, v: 0.05 });
    // Dorsal spines, tallest between the shoulders: the hunch is the silhouette.
    b.part('chest', join(spike([0, 0.22, -0.1], [0, 0.44, -0.3], 0.05), spike([0, 0.1, -0.15], [0, 0.26, -0.42], 0.055), spike([0, -0.03, -0.13], [0, 0.04, -0.36], 0.045)), bone);
    b.part('spine', spike([0, 0.06, -0.08], [0, 0.03, -0.26], 0.035), bone);

    b.part('skirtF', cloth({ w0: 0.2, w1: 0.17, len: 0.34, cols: 4, rows: 3, curl: 0.03, hem: (u) => 0.1 * Math.sin(u * 7) }), { ...rag, fade: [-0.4, 0, 0.6] });
    b.part('skirtB', xf(cloth({ w0: 0.22, w1: 0.26, len: 0.46, cols: 4, rows: 4, curl: 0.05, hem: (u) => 0.13 * Math.sin(u * 8 + 1) }), { r: [0, Math.PI, 0] }), { ...rag, fade: [-0.5, 0, 0.6] });

    // Bone mask: long wedge muzzle, heavy brow, ember glare. Horns sweep back then kick up.
    b.part('head', loft([{ y: -0.05, rx: 0.08, rz: 0.09, z: -0.01 }, { y: 0.06, rx: 0.12, rz: 0.135, z: 0.01 }, { y: 0.17, rx: 0.115, rz: 0.13, z: 0 }, { y: 0.23, rx: 0.06, rz: 0.08, z: -0.02 }], { n: 7 }), skinDark);
    b.part('head', xf(loft([{ y: -0.15, rx: 0.045, rz: 0.03, z: 0.02 }, { y: -0.03, rx: 0.075, rz: 0.05, z: 0.03 }, { y: 0.07, rx: 0.13, rz: 0.06, z: 0 }, { y: 0.15, rx: 0.125, rz: 0.055, z: -0.02 }, { y: 0.21, rx: 0.06, rz: 0.03, z: -0.05 }], { n: 7 }), { p: [0, 0.06, 0.155], r: [-0.28, 0, 0] }), bone);
    b.part('head', xf(block(0.27, 0.055, 0.09, { bev: 0.02, tx: 0.8 }), { p: [0, 0.165, 0.165], r: [0.15, 0, 0] }), { c: PAL.boneShade, v: 0.05 });
    for (const s of [-1, 1]) b.part('head', xf(block(0.075, 0.05, 0.03), { p: [s * 0.066, 0.12, 0.205], r: [-0.2, s * 0.35, s * 0.3] }), { c: '#1c1418', v: 0, line: 0 });
    eyes(b, [0, 0.12, 0.225], 0.066, 0.055, 0.024, { c: PAL.emberHot, glow: 1 }, 0.35);
    for (const s of [-1, 1]) b.part('head', xf(block(0.02, 0.13, 0.014), { p: [s * 0.03, 0.02, 0.225], r: [-0.3, 0, s * 0.12] }), { c: PAL.crimsonDeep, line: 0, v: 0 });
    b.part('jaw', join(xf(block(0.1, 0.045, 0.12, { bev: 0.012, tz: 0.8 }), { p: [0, -0.045, 0.03] }), ...[-1, 1].map((s) => spike([s * 0.045, -0.03, 0.075], [s * 0.06, 0.06, 0.1], 0.018))), { c: PAL.boneShade });

    b.sides((s, n) => {
      b.part('head', b.mir(s, horn([[0.08, 0.19, 0.06], [0.17, 0.26, -0.02], [0.23, 0.27, -0.16], [0.24, 0.38, -0.29]], 0.05, 5)), { c: (f) => (f.z < -0.14 ? PAL.coal : PAL.bone), v: 0.07 });
      b.part(`arm${n}`, limb(0.31, 0.078, 0.055, { bulge: 0.16 }), skin);
      b.part(`fore${n}`, limb(0.32, 0.062, 0.05, { bulge: 0.2, at: 0.25 }), skin);
      // Rag wraps and an ember brand down the outside of each forearm.
      b.part(`fore${n}`, loft([{ y: -0.29, r: 0.058 }, { y: -0.2, rx: 0.068, rz: 0.07 }, { y: -0.14, r: 0.066 }], { n: 7 }), rag);
      b.part(`fore${n}`, b.mir(s, seam([[0.05, -0.01, 0.03], [0.074, -0.06, 0.02], [0.062, -0.11, 0.035], [0.064, -0.14, 0.02]], 0.014)), ember);
      fist(b, s, n, 0.13, skinDark, { c: PAL.leatherDark });
      b.part(`leg${n}`, limb(0.37, 0.115, 0.07, { bulge: 0.12, zs: 1.2 }), skin);
      b.part(`shin${n}`, limb(0.35, 0.075, 0.045, { bulge: 0.18, at: 0.22 }), skinDark);
      // Digitigrade foot: the shank runs down and forward from a raised hock to splayed claws.
      b.part(`foot${n}`, xf(loft([{ y: -0.23, rx: 0.05, rz: 0.045 }, { y: -0.1, rx: 0.042, rz: 0.05 }, { y: 0.03, rx: 0.046, rz: 0.058, z: -0.02 }], { n: 6 }), { r: [-0.42, 0, 0] }), skinDark);
      b.part(`foot${n}`, loft([{ y: -0.27, rx: 0.075, rz: 0.115, z: 0.12, sq: 0.4 }, { y: -0.21, rx: 0.062, rz: 0.085, z: 0.1, sq: 0.3 }, { y: -0.17, rx: 0.035, rz: 0.04, z: 0.085 }], { n: 7 }), skinDark);
      for (const x of [-0.055, 0, 0.055]) b.part(`foot${n}`, horn([[x, -0.235, 0.19], [x * 1.4, -0.22, 0.25], [x * 1.55, -0.265, 0.31]], 0.028, 4), { c: PAL.coal });
      b.part(`shin${n}`, loft([{ y: -0.24, rx: 0.062, rz: 0.066 }, { y: -0.05, rx: 0.084, rz: 0.092, z: 0.01 }], { n: 7 }), hide);
      // Blades.
      const bl = xf(jagged(0.78, 0.17, 0.022, 4, 5 + s), { p: [0, 0.06, 0] });
      b.part(`hand${n}`, toGrip(bl), { c: emberEdge(PAL.obsidian), glow: emberEdgeGlow, v: 0.12, top: 0.1 });
      b.part(`hand${n}`, toGrip(join(xf(block(0.15, 0.045, 0.06, { bev: 0.012 }), { p: [0, 0.07, 0] }), loft([{ y: -0.15, r: 0.036 }, { y: -0.1, r: 0.024 }, { y: 0.05, r: 0.026 }], { n: 5 }))), { c: PAL.boneShade });
      castGlow(b, `glow${n}`, 0.08);
    });
    // One obsidian shoulder plate on the left only; the right shoulder stays bare.
    b.part('padL', xf(join(
      loft([{ y: -0.13, rx: 0.13, rz: 0.16, sq: 0.4 }, { y: 0.0, rx: 0.135, rz: 0.155, sq: 0.4 }, { y: 0.08, rx: 0.07, rz: 0.09 }], { n: 7 }),
      horn([[0.05, 0.03, 0.02], [0.16, 0.13, 0.0], [0.17, 0.31, -0.06]], 0.05, 5), horn([[0.09, -0.02, -0.07], [0.19, 0.03, -0.12], [0.22, 0.15, -0.18]], 0.035, 4),
    ), { p: [0.04, 0.02, 0], r: [0, 0, -0.3] }), obsidian);
    b.part('chest', xf(block(0.05, 0.46, 0.022, { bev: 0.006 }), { p: [0.02, 0.09, 0.19] as V3, r: [0.1, 0, -0.8] }), hide);
  },
};
