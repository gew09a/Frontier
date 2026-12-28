import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import type { Detail } from '../env/kit/carpentry.ts';
import { IRON, ROPE, trunkPaint } from '../env/kit/host/parts.ts';
import { part, type Prop } from '../env/kit/prop.ts';
import { edgeAt } from './portalShape.ts';

/**
 * What is solid about the portal. It is no gate and nobody built it: it is a tear, and people hold it open with whatever they had, ships' masts,
 * pit props, anchor chains. In its foot stands what came through with it, two stumps of a city gate from the other side, with the lamps still lit.
 */
const STONE: Paint = { c: (f) => (f.g % 5 === 1 ? '#5f5a56' : f.g % 7 === 3 ? '#46423f' : '#54504c'), v: 0.09, top: 0.16, surf: 'brick' }, SLAB: Paint = { ...STONE, c: '#5b5650', surf: 'cobble' }, LAMP: Paint = { c: '#ffc070', glow: 1, v: 0, top: 0, surf: 'none' };
const mast = (a: V3, b: V3, r: number, d: Detail): Poly => { const m = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.5 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t]; return tube([m(-0.04), m(0.3), m(0.65), m(1)], [r, r * 0.95, r * 0.85, r * 0.7], d ? 5 : 9); };
/** Links that lie along the chain wherever it goes, one flat and one on edge. */
function chain(a: V3, b: V3, sag: number, n: number, w: number): Poly {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  return join(...Array.from({ length: n }, (_, i) => { const p = at((i - 0.12) / n), q = at((i + 1.12) / n), m = at((i + 0.5) / n), k = 0.45, e = (u: V3): V3 => [m[0] + (u[0] - m[0]) * k, m[1] + (u[1] - m[1]) * k, m[2] + (u[2] - m[2]) * k]; return tube([p, e(p), e(q), q], [w * 0.55, w, w, w * 0.55], i % 2 ? 4 : 5, i % 2 ? 0.55 : 1); }));
}
export function portalFrame(_v: number, d: Detail): Prop {
  const r = mulberry32(17), out: Prop = [], wood: Poly[] = [], iron: Poly[] = [], rope: Poly[] = [];
  // Props from the ground to the lip, some before it and some behind, none at the angle of the next one.
  for (const [s, y, x, z] of [[-1, 13.5, -14.5, 7.5], [1, 17.5, 15.5, 8.5], [-1, 21.5, -16, -8.5], [1, 11, 13, -7.5], [1, 24.5, 18.5, -3.5], [-1, 8, -11.5, -4]] as const) { const at: V3 = [edgeAt(s, y) + s * 0.4, y, z > 0 ? 0.5 : -0.5]; wood.push(mast([x, 0, z], at, 0.42, d)); if (!d) { rope.push(...[0, 0.35, 0.7].map((k) => xf(loft([{ y: -0.09, r: 0.4 }, { y: 0.09, r: 0.4 }], { n: 9 }), { p: [at[0] + (x - at[0]) * 0.05 * (k + 1), y - 0.7 - k, at[2] + (z - at[2]) * 0.05 * (k + 1)], r: [0.4 * Math.sign(z), 0, s * 0.6] }))); wood.push(xf(block(1.7, 0.34, 1.1, { y0: -0.1 }), { p: [x, 0, z], r: [0, 0.6 * s, 0] })); } }
  // Jammed across, one lip against the other. The lowest is higher than any wagon.
  for (const [y, tilt, z] of [[9.6, 0.5, 0.35], [15.2, -0.8, -0.3], [20.4, 0.6, 0.25]] as const) { const a = edgeAt(-1, y) - 0.7, b = edgeAt(1, y + tilt) + 0.7; wood.push(tube([[a, y, z], [(a + b) / 2, y + tilt / 2 - 0.12, z], [b, y + tilt, z]], [0.36, 0.33, 0.35], d ? 5 : 9)); if (!d) iron.push(...[a + 1, b - 1].map((x, i) => xf(loft([{ y: -0.16, r: 0.4 }, { y: 0.16, r: 0.4 }], { n: 9 }), { p: [x, y + (i ? tilt : 0), z], r: [0, 0, Math.PI / 2] }))); }
  // Chains of ships that did not get away, to stones that did not come from here.
  for (const [s, y, x, z] of [[-1, 26, -21, 3.5], [1, 28, 22, 4.5], [-1, 17, -17.5, 13], [1, 21, 19, -12]] as const) { iron.push(chain([edgeAt(s, y), y, 0], [x, 0.9, z], 1.6, d ? 7 : 26, 0.13)); out.push(part(xf(rock(r, 1.25, { detail: d ? 0 : 1, cuts: 6, depth: 0.7 }), { p: [x, 0.5, z] }), { c: '#4e4a47', v: 0.1, surf: 'stone' })); }
  out.push(part(join(...wood), { ...trunkPaint(), c: (f) => (f.g % 5 === 2 ? '#6e5a44' : f.g % 7 === 3 ? '#45392d' : '#59493a') }), part(join(...iron), IRON)); if (rope.length) out.push(part(join(...rope), ROPE));
  // The gate of a city that is not there any more: one pier to the spring of its arch, one broken off at the height of a man and a half.
  const pier = (x: number, h: number, w: number, a: number): Poly => xf(block(w, h, 2.9, { y0: -0.6, tx: 0.95, tz: 0.95 }), { p: [x, 0, 0], r: [0.02, 0, a] }); out.push(part(join(pier(-5.9, 9.2, 2.8, 0.05), pier(6.1, 4.9, 2.9, -0.07), xf(block(3.3, 0.5, 3.4), { p: [-5.7, 6.1, 0], r: [0, 0, 0.05] }), xf(block(2.1, 1.1, 2.5), { p: [-4.35, 9.0, 0], r: [0, 0, -0.42] }), xf(block(1.5, 0.95, 2.3), { p: [-3.2, 9.85, 0], r: [0, 0, -0.72] })), STONE));
  if (!d) out.push(part(join(...[[8.6, 0.5, 2.6, 1.3], [9.7, 0.4, 0.4, 0.9], [7.6, 0.3, 3.9, 0.8], [-8.9, 0.4, 2.2, 1.0], [-8.2, 0.3, -2.8, 0.7], [9.0, 0.4, -2.6, 1.1]].map(([x, y, z, s]) => xf(block(s!, s! * 0.7, s! * 0.8, { bev: 0.06 }), { p: [x!, y!, z!], r: [r() * 0.5, r() * 6, r() * 0.5] }))), STONE));
  // Its street, as far as it came: flat enough to walk on without noticing.
  out.push(part(join(...Array.from({ length: d ? 2 : 7 }, (_, i) => xf(block(7.4 - (i > 4 ? (i - 4) * 1.3 : 0), 0.1, d ? 6 : 1.62), { p: [(r() - 0.5) * 0.5, 0.0, (d ? 0 : -3.4) + i * (d ? 6 : 1.7)], r: [0, (r() - 0.5) * 0.05, 0] }))), SLAB));
  for (const [x, y] of [[-5.3, 4.2], [5.5, 3.4]] as const) { out.push(part(join(tube([[x, y + 0.75, 1.3], [x, y + 0.85, 2.1]], [0.05], 5), xf(block(0.4, 0.07, 0.4), { p: [x, y + 0.56, 2.1] }), xf(block(0.4, 0.07, 0.4), { p: [x, y, 2.1] })), IRON), part(xf(block(0.27, 0.46, 0.27), { p: [x, y + 0.28, 2.1] }), LAMP)); }
  return out;
}
