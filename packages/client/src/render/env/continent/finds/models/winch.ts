import { block, cloth, join, loft, tube, xf, type Poly } from '../../../../materials/geo/index.ts';
import { timber, type Detail } from '../../../kit/carpentry.ts';
import { part, type Prop } from '../../../kit/prop.ts';
import { wheel } from '../../../kit/vale/street.ts';
import { TAU, plankOf, rope } from './dress.ts';

/**
 * A frame on the edge with an arm out over the drop, a drum, a line that goes a long way down or across, and a basket
 * just large enough for one person who is not looking. The drop is behind it (-z); one gets in from the front.
 */
export function winch(v: number, d: Detail): Prop {
  const legs: Poly[] = [-1, 1].flatMap((s) => [xf(block(0.16, 3.3, 0.16, { y0: -0.4 }), { p: [s * 1.02, 0, -0.1], r: [0.06, 0, s * 0.05] }), tube([[s * 1.0, 1.9, -0.05], [s * 1.12, -0.2, -1.15]], [0.06, 0.07], 5)]);
  const out: Prop = [part(join(...legs, plankOf(2.3, 0.18, 0.18, [0, 2.8, 0.06]), tube([[0, 2.72, 1.05], [0, 2.98, 0], [0, 3.36, -2.5]], [0.08, 0.1, 0.07], 6)), timber)];
  // The drum, with its crank, and the wheel at the end of the arm
  out.push(part(xf(loft([{ y: -0.8, r: 0.17 }, { y: -0.74, r: 0.26 }, { y: -0.7, r: 0.16 }, { y: 0.7, r: 0.16 }, { y: 0.74, r: 0.26 }, { y: 0.8, r: 0.17 }], { n: d ? 7 : 12 }), { r: [0, 0, Math.PI / 2], p: [0, 1.15, -0.12] }), { c: '#9b8358', v: 0.1, top: 0.12, surf: 'timber' }));
  out.push(part(xf(wheel(0.24, 0.08), { p: [0, 3.2, -2.42] }), { c: '#4a4038', v: 0.06, surf: 'timber' }));
  out.push(part(join(rope([[0.1, 1.3, -0.2], [0.03, 3.44, -2.3]], 0.022), rope([[0, 3.42, -2.6], [0, 2.2, -6.2], [0, 1.5, -10]], 0.022), ...[0, 1, 2].map((i) => { const a = (i / 3) * TAU + 0.5; return rope([[0, 2.68, 1.0], [Math.sin(a) * 0.5, 1.02, 1.0 + Math.cos(a) * 0.5]], 0.016); })), { c: '#c2a970', surf: 'cloth' }));
  out.push(part(xf(loft([{ y: 0, r: 0.36 }, { y: 0.08, r: 0.44 }, { y: 0.66, r: 0.55 }, { y: 0.74, r: 0.59 }], { n: d ? 9 : 16, thick: 0.05 }), { p: [0, 0.3, 1.0], r: [0.04, 0, v % 2 ? 0.07 : -0.05] }), { c: (f) => (f.g % 2 ? '#a88750' : '#8d6c3c'), v: 0.12, top: 0.14, surf: 'timber' }));
  if (d) return out;
  // What one steps on, a crank to turn, and somebody's cushion
  out.push(part(join(plankOf(0.06, 0.5, 0.06, [0.98, 1.36, -0.12]), plankOf(0.34, 0.06, 0.06, [1.14, 1.6, -0.12]), ...[0, 1, 2].map((i) => plankOf(1.7, 0.06, 0.26, [0, 0.05, 0.3 - i * 0.3], [0, (i - 1) * 0.05, 0]))), timber));
  out.push(part(xf(cloth({ len: 0.5, w0: 0.3, w1: 0.26 }), { p: [0.12, 1.06, 1.57], r: [-0.1, 0, 0.05] }), { c: v % 2 ? '#a8402f' : '#3f6d86', v: 0.06, surf: 'cloth' }));
  return out;
}
