import { PAL } from '../../materials/palette.ts';
import { join, loft, tube, xf, type WeightFn } from '../../materials/geo/index.ts';
import type { Body } from '../body.ts';

/** Robes and the staff that goes with them, for everybody in this folder who wears one. Players are dressed by outfits/. */

/** Robe skirt weights: hips at the waist, then the panel bone facing that way. */
export function skirtWeights(b: Body, top: number, full: number): WeightFn {
  const h = b.bone('hips'), F = b.bone('skirtF'), K = b.bone('skirtB'), R = b.bone('skirtR'), L = b.bone('skirtL');
  return (x, y, z) => {
    const d = Math.hypot(x, z) || 1, t = Math.min(1, Math.max(0, (top - y) / full)), c = (z / d) ** 2;
    const fb = c * t, lr = (1 - c) * t;
    return [[h, 1 - t], [z > 0 ? F : K, fb], [x < 0 ? R : L, lr]];
  };
}

export function staff(b: Body): void {
  b.part('handR', xf(loft([{ y: -0.98, r: 0.018 }, { y: -0.93, r: 0.034 }, { y: -0.3, r: 0.03, x: 0.006 }, { y: 0.2, r: 0.032, x: -0.008 }, { y: 0.74, r: 0.028 }], { n: 6 }), { r: [Math.PI / 2, 0, 0] }), { c: PAL.wood, v: 0.08 });
  b.part('handR', xf(join(loft([{ y: 0.68, r: 0.034 }, { y: 0.72, r: 0.055 }, { y: 0.78, r: 0.045 }], { n: 6 }), loft([{ y: -0.99, r: 0.03 }, { y: -0.9, r: 0.042 }], { n: 6 }), loft([{ y: 0.12, r: 0.038 }, { y: 0.16, r: 0.038 }], { n: 6 })), { r: [Math.PI / 2, 0, 0] }), { c: PAL.brass, top: 0.2 });
  // Open crescent cradle: three uneven prongs so the head has a direction.
  const prong = (a: number, h: number, out: number) => xf(tube([[0, 0.75, 0.03], [0, 0.84, out], [0, 0.98, out * 1.08], [0, h, out * 0.35]], [0.026, 0.03, 0.024, 0.004], 5), { r: [0, a, 0] });
  b.part('handR', xf(join(prong(Math.PI, 1.24, 0.14), prong(0.7, 1.14, 0.12), prong(-0.7, 1.14, 0.12)), { r: [Math.PI / 2, 0, 0] }), { c: PAL.brass, top: 0.2 });
  b.part('gem', loft([{ y: -0.1, r: 0.003 }, { y: -0.01, r: 0.065 }, { y: 0.03, r: 0.062 }, { y: 0.13, r: 0.003 }], { n: 5 }), { c: '#6fe0d2', glow: 0.75, v: 0.12, line: 0.7 });
}
