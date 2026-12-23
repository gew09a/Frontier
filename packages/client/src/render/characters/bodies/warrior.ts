import { PAL } from '../../materials/palette.ts';
import { blade, block, isBladeEdge, join, loft, xf } from '../../materials/geo/index.ts';
import { toGrip, type Body } from '../body.ts';
import type { RigSpec } from '../rig.ts';

/** The broad frame most people and things are built on, and the plain good sword they carry. Players are dressed by outfits/. */

export const HERO_RIG: RigSpec = {
  hipY: 0.86, hipW: 0.15, thigh: 0.36, shin: 0.34, ankle: 0.13, toe: 0.17, heel: 0.08,
  spineY: 1.0, chestY: 1.17, neckY: 1.53, shoulderX: 0.34, shoulderY: 1.43, upperArm: 0.29, foreArm: 0.28,
  extras: [
    { name: 'carry', parent: 'chest', pos: [0, 1.42, -0.26], drive: { k: 'glow' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 0.9, 0.17], drive: { k: 'skirt', face: 'F', amount: 0.85 } },
    { name: 'skirtB', parent: 'hips', pos: [0, 0.9, -0.17], drive: { k: 'skirt', face: 'B', amount: 0.85 } },
    { name: 'cape0', parent: 'chest', pos: [0, 1.44, -0.24], drive: { k: 'cloth', stiff: 55, lift: 0.062, back: 0.1, min: 0.04, max: 1.1 } },
    { name: 'cape1', parent: 'cape0', pos: [0, 1.06, -0.24], drive: { k: 'cloth', stiff: 38, lift: 0.03, back: 0.03, min: -0.2, max: 0.8 } },
  ],
};

const brass = { c: PAL.brass, v: 0.05, top: 0.2 };

export function heroSword(b: Body): void {
  const st = [
    { y: 0.1, l: 0.07, r: 0.07, t: 0.022 }, { y: 0.24, l: 0.082, r: 0.082, t: 0.024 }, { y: 0.62, l: 0.072, r: 0.072, t: 0.022 },
    { y: 0.95, l: 0.092, r: 0.092, t: 0.02 }, { y: 1.12, l: 0.06, r: 0.06, t: 0.014 }, { y: 1.25, l: 0.004, r: 0.004, t: 0.003 },
  ];
  b.part('handR', toGrip(blade(st)), { c: (f) => (isBladeEdge(f.g) ? PAL.cream : PAL.steelBlue), v: 0.03, top: 0.05 });
  // Swept guard, wrapped grip, disc pommel.
  b.part('handR', toGrip(join(
    xf(block(0.17, 0.06, 0.075, { bev: 0.015, tx: 0.85 }), { p: [0.085, 0.085, 0], r: [0, 0, 0.32] }),
    xf(block(0.17, 0.06, 0.075, { bev: 0.015, tx: 0.85 }), { p: [-0.085, 0.085, 0], r: [0, 0, -0.32] }),
    xf(block(0.085, 0.1, 0.09, { bev: 0.02 }), { p: [0, 0.085, 0] }),
    loft([{ y: -0.25, r: 0.03 }, { y: -0.215, r: 0.055 }, { y: -0.17, r: 0.05 }, { y: -0.155, r: 0.025 }], { n: 6 }),
  )), brass);
  b.part('handR', toGrip(loft([{ y: -0.17, r: 0.027 }, { y: 0.06, r: 0.03 }], { n: 6 })), { c: PAL.leatherDark });
}
