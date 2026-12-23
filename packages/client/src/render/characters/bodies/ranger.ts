import { PAL } from '../../materials/palette.ts';
import { block, loft, tube, xf, type V3, type WeightFn } from '../../materials/geo/index.ts';
import type { Body } from '../body.ts';

/** A bow as tall as the archer, for whoever has the bones `string` and `arrow` in the left hand. */
export function longbow(b: Body): void {
  const limbPath = (s: number): V3[] => [[0, -0.02, s * 0.08], [0, -0.035, s * 0.3], [0, 0.02, s * 0.58], [0, 0.15, s * 0.82], [0, 0.17, s * 0.93], [0, 0.11, s * 1.0]];
  for (const s of [-1, 1]) {
    b.part('handL', tube(limbPath(s), [0.036, 0.042, 0.036, 0.026, 0.02, 0.008], 5, 0.7), { c: (f) => (Math.abs(f.z) > 0.86 ? PAL.brass : Math.abs(f.z) < 0.24 ? PAL.leatherDark : PAL.wood), v: 0.08 });
    b.part('handL', xf(block(0.06, 0.055, 0.05, { bev: 0.012 }), { p: [0, 0.005, s * 0.52] }), { c: PAL.crimson });
  }
  b.part('handL', tube([[0, -0.01, -0.12], [0, -0.012, 0], [0, -0.01, 0.12]], [0.036, 0.044, 0.036], 6), { c: PAL.leather });
  // String halves: tip end rides the bow, middle end rides the string bone.
  const hand = b.bone('handL'), str = b.bone('string'), w: WeightFn = (_x, _y, z) => (Math.abs(z) < 0.1 ? [[str, 1]] : [[hand, 1]]);
  for (const s of [-1, 1]) b.part('handL', tube([[0, 0.2, 0], [0, 0.165, s * 0.93]], [0.006, 0.006], 3), { c: PAL.cream, v: 0, line: 0.35 }, w);
  // Nocked arrow, hidden until the draw channel rises. Nock at the origin, flying along +z.
  b.part('arrow', xf(loft([{ y: 0, r: 0.011 }, { y: 0.86, r: 0.011 }], { n: 4 }), { r: [Math.PI / 2, 0, 0] }), { c: PAL.wood, line: 0.6 });
  b.part('arrow', xf(loft([{ y: 0.84, r: 0.034 }, { y: 0.98, r: 0.002 }], { n: 4 }), { r: [Math.PI / 2, 0, 0] }), { c: PAL.steel, line: 0.7 });
  fletch(b, 'arrow', { r: [Math.PI / 2, 0, 0] }, 0.02);
}

function fletch(b: Body, bone: string, at: { p?: V3; r?: V3 }, y0: number): void {
  for (const a of [0, 2.1, 4.2]) b.part(bone, xf(xf(xf(block(0.008, 0.13, 0.045, { tz: 0.5, y0 }), { p: [0, 0, 0.026] }), { r: [0, a, 0] }), at), { c: a === 0 ? PAL.cream : PAL.crimson, line: 0.5, v: 0.1 });
}
