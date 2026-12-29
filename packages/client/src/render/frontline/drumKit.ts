import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, xf, type Paint, type Poly } from '../materials/geo/index.ts';
import type { Detail } from '../env/kit/carpentry.ts';
import { part, type Prop } from '../env/kit/prop.ts';

/**
 * A round of cut stone out of somebody's great column: courses laid dry on each other, a band cut into the second one, and a slab on top that is
 * level to its edge. Feet stand on exactly that (tops.ts), so nothing here may stick out above it. The foot goes well into the ground, for hills.
 */
const TAU = Math.PI * 2, R = 1.35, TOP = 1.8;
const STONE: Paint = { c: (f) => (f.ny > 0.7 ? '#b9ae97' : f.g % 4 === 1 ? '#94886f' : f.g % 5 === 3 ? '#a89c84' : '#9f937b'), v: 0.06, top: 0.1, fade: [0, 0.6, 0.72], surf: 'stone' }, BAND: Paint = { c: '#6f6552', v: 0.05, top: 0, surf: 'stone' }, MOSS: Paint = { c: '#6d7a45', v: 0.12, top: 0.1, surf: 'none' };
export function drum(v: number, d: Detail): Prop {
  const r = mulberry32(v + 611), n = d ? 9 : 14, stones: Poly[] = [], at = [-0.7, 0.52 + r() * 0.1, 0.98 + r() * 0.1, TOP - 0.24] as const;
  const course = (from: number, to: number, w: number, dx: number, dz: number, turn: number): Poly => xf(loft([{ y: from, r: w * 0.985 }, { y: from + 0.05, r: w }, { y: to - 0.05, r: w }, { y: to, r: w * 0.985 }], { n }), { p: [dx, 0, dz], r: [0, turn, 0] });
  for (let i = 0; i < 3; i++) stones.push(course(at[i]! + (i ? 0.02 : 0), at[i + 1]!, R * (0.93 + r() * 0.04), (r() - 0.5) * 0.06, (r() - 0.5) * 0.06, r() * TAU));
  // The slab one stands on: a little wider than what it lies on, and dead level.
  stones.push(loft([{ y: at[3] + 0.02, r: R * 0.97 }, { y: at[3] + 0.08, r: R }, { y: TOP - 0.03, r: R }, { y: TOP, r: R * 0.975 }], { n, phase: r() }));
  const out: Prop = [part(join(...stones), STONE), part(loft([{ y: (at[1] + at[2]) / 2 - 0.07, r: R * 0.975 }, { y: (at[1] + at[2]) / 2 + 0.07, r: R * 0.975 }], { n, capTop: false, capBot: false }), BAND)];
  if (!d) {
    out.push(part(join(...Array.from({ length: 7 }, () => { const a = r() * TAU; return xf(rock(r, 0.14 + r() * 0.17, { detail: 0, cuts: 5 }), { p: [Math.sin(a) * (R + 0.12), 0.04, Math.cos(a) * (R + 0.12)] }); })), STONE));
    // What grows in the joints, on the side away from the sun.
    out.push(part(join(...Array.from({ length: 5 }, (_, i) => { const a = 2.4 + i * 0.34 + r() * 0.2; return xf(rock(r, 0.13, { detail: 0, cuts: 3, squash: [1.5, 0.5, 0.5] }), { p: [Math.sin(a) * R * 0.97, at[1 + (i % 3)]!, Math.cos(a) * R * 0.97], r: [0, a, 0] }); })), MOSS));
  }
  return out;
}
