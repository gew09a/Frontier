import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { gableRoof, iron, moved, timber, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/**
 * The Stormglass Light: a tower of whitewashed stone, the wash gone where the weather comes from, and on top a lens as big as
 * a cottage with something going round in it. By the door the empties, sorted.
 * Stands on the walls of shared/src/dungeons/fronts.ts; the door is at the origin and looks along +z.
 */
const TAU = Math.PI * 2, BACK = -4.7, HIGH = 23;
const wash: Paint = { c: '#aeada2', v: 0.05, top: 0.12, surf: 'brick', fade: [-0.5, 5, 0.6] };
const bare: Paint = { c: '#6f726e', v: 0.06, top: 0.16, surf: 'stone', fade: [-0.5, 2.6, 0.6] };
const DARK: Paint = { c: '#0a0c0e', v: 0, top: 0, surf: 'none' };
const around = (r: number, y: number, n = 24): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r]);
const bottle = (x: number, y: number, z: number, k: number): Poly => xf(loft([{ y: 0, r: 0.1 }, { y: 0.2, r: 0.1 }, { y: 0.27, r: 0.045 }, { y: 0.36, r: 0.04 }], { n: 7 }), { s: k, p: [x, y, z] });

export function lightFront(_v = 0, d: Detail = 0): Prop {
  const q = mulberry32(31), out: Prop = [], up = (p: Poly): Poly => xf(p, { p: [0, 0, BACK] });
  // The tower: it leans a finger's breadth away from the sea, as anybody would.
  out.push(part(up(loft([{ y: -1, r: 4.5 }, { y: 1.2, r: 4.35 }, { y: 6, r: 3.75, x: 0.03 }, { y: 12, r: 3.2, x: 0.09 }, { y: 18, r: 2.85, x: 0.18 }, { y: HIGH - 1.6, r: 2.7, x: 0.25 }], { n: d ? 10 : 18 })), wash));
  out.push(part(up(join(loft([{ y: -1.1, r: 4.95 }, { y: 0.55, r: 4.8 }, { y: 0.75, r: 4.5 }], { n: d ? 10 : 18 }), xf(loft([{ y: 0, r: 2.8 }, { y: 0.5, r: 3.5 }, { y: 0.8, r: 3.6 }, { y: 0.95, r: 3.55 }], { n: d ? 10 : 18 }), { p: [0.25, HIGH - 1.7, 0] }))), bare));
  // The door and what is over it, and a window for every floor, each with its own weather behind the glass.
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.5, 3.1, 0.9, { y0: -0.2, bev: 0.05 }), { p: [s * 1.25, 0, -0.35] })), xf(block(3.4, 0.55, 1.0, { bev: 0.06 }), { p: [0, 3.15, -0.35] }), xf(block(2.6, 0.24, 1.4, { bev: 0.04 }), { p: [0, 0.02, 0.35] })), bare), part(xf(block(2.05, 3, 0.1, { y0: 0 }), { p: [0, 0, -0.5] }), DARK));
  out.push(part(join(...[0, 1, 2].map((i) => xf(block(0.62, 2.75, 0.09, { y0: 0, bev: 0.012 }), { p: [-0.95 - 0.1 * i, 0.1, 0.1 + i * 0.6], r: [0, 1.42, 0] }))), { c: '#3f5a5c', v: 0.08, top: 0.1, surf: 'timber' }));
  const glass = ['#8fb4b8', '#c9c39a', '#6d7f98', '#a8c0a8', '#d0a87c'] as const, sills: Poly[] = [];
  glass.forEach((c, i) => { const y = 5.4 + i * 3.1, a = (i % 2 ? -1 : 1) * (0.28 + 0.16 * i), r = 3.86 - i * 0.24, p: V3 = [Math.sin(a) * r + 0.012 * y, y, BACK + Math.cos(a) * r]; out.push(part(xf(block(0.74, 1.25, 0.12, { y0: 0 }), { p, r: [-0.06, a, 0] }), { c, glow: 0.55, v: 0, top: 0, surf: 'none' })); sills.push(xf(block(1.1, 0.16, 0.36, { bev: 0.03 }), { p: [p[0], y - 0.08, p[2]], r: [0, a, 0] }), xf(block(0.06, 1.25, 0.16, { y0: 0 }), { p: [p[0], y, p[2]], r: [-0.06, a, 0] })); });
  out.push(part(join(...sills), bare));
  // The gallery, its rail pushed out on one side as if by a hand, and the lens.
  const top = (p: Poly): Poly => xf(p, { p: [0.27, HIGH - 0.8, BACK] });
  out.push(part(top(join(tube(around(3.5, 1.0, d ? 10 : 24).map(([x, y, z]): V3 => { const k = Math.max(0, Math.cos(Math.atan2(x, z) - 1.1)) ** 6; return [x * (1 + 0.16 * k), y - 0.4 * k, z * (1 + 0.16 * k)]; }), Array.from({ length: (d ? 10 : 24) + 1 }, () => 0.045), 4), ...(d ? [] : Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU; return xf(loft([{ y: 0, r: 0.035 }, { y: 1, r: 0.03 }], { n: 4 }), { p: [Math.sin(a) * 3.48, 0, Math.cos(a) * 3.48] }); })), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + 0.2; return xf(block(0.13, 3.3, 0.13, { y0: 0 }), { p: [Math.sin(a) * 2.05, 0, Math.cos(a) * 2.05], r: [0, a, 0] }); }), loft([{ y: 3.2, r: 2.35 }, { y: 3.4, r: 2.4 }, { y: 4.7, r: 0.5 }, { y: 5.0, r: 0.14 }, { y: 6.4, r: 0.03 }], { n: 8 }))), iron));
  out.push(part(top(loft([{ y: 0.35, r: 0.7 }, { y: 0.8, r: 1.35 }, { y: 1.6, r: 1.62 }, { y: 2.4, r: 1.35 }, { y: 2.9, r: 0.7 }], { n: d ? 8 : 12, cut: true })), { c: (f) => (f.g % 3 ? '#8fa9c6' : '#b9cde0'), glow: 0.6, v: 0, top: 0, surf: 'none' }));
  // Lightning has been in there for eight years, and has not lain down.
  out.push(part(top(join(tube([[-0.9, 1.0, 1.1], [-0.2, 1.5, 1.55], [0.3, 1.2, 1.56], [0.9, 2.1, 1.25]], [0.03, 0.05, 0.04, 0.02], 4), tube([[1.3, 1.1, 0.7], [1.6, 1.7, 0.1], [1.35, 2.2, -0.6]], [0.03, 0.05, 0.02], 4))), { c: '#f2f8ff', glow: 1, v: 0, top: 0, surf: 'none' }));
  // Where he has lived: one room against the foot of the tower, and nobody has shut the shutter.
  out.push(...moved([part(join(xf(block(4.4, 2.7, 4.2, { y0: -0.6, bev: 0.05 }), {})), wash), part(xf(block(0.8, 0.9, 0.1, { y0: 0 }), { p: [0.2, 1.0, 2.1] }), DARK), part(xf(block(0.5, 1, 0.07, { y0: 0 }), { p: [0.98, 0.95, 2.24], r: [0, 0.7, 0.05] }), { c: '#3f5a5c', v: 0.08, surf: 'timber' }), ...moved(gableRoof({ len: 4.4, span: 4.2, eave: 2.0, rise: 1.7, over: 0.35, ends: 0.3, kind: 'slate', color: '#4d5254' }, d), {})], { p: [-6.4, 0, -3.6], r: [0, 0.18, 0] }));
  if (d) return out;
  // Racks beside the door. The full ones are inside.
  const rack = (x: number, z: number, yaw: number): Prop => moved([part(join(...[0, 1, 2].map((i) => xf(block(2.1, 0.07, 0.5), { p: [0, 0.35 + i * 0.6, 0] })), ...[-1.05, 0, 1.05].map((v) => xf(block(0.08, 1.8, 0.5, { y0: 0 }), { p: [v, 0, 0] }))), timber), part(join(...Array.from({ length: 19 }, () => { const i = Math.floor(q() * 3); return bottle(-0.9 + q() * 1.8, 0.39 + i * 0.6, (q() - 0.5) * 0.3, 0.9 + q() * 0.3); })), { c: (f) => (f.g % 4 ? '#7f9c9c' : '#a9b89a'), glow: 0.12, v: 0.1, top: 0.2, surf: 'none' })], { p: [x, 0, z], r: [0, yaw, 0] });
  out.push(...rack(2.9, 0.75, -0.42), ...rack(4.7, -0.35, -0.75));
  // Sand, where it has been struck: it goes hard and stays standing.
  out.push(part(join(...Array.from({ length: 7 }, (_, i) => { const a = 0.6 + i * 0.75, r = 5.4 + q() * 2.4, h = 0.7 + q() * 1.5; return xf(loft([{ y: -0.2, r: h * 0.16 }, { y: h * 0.5, r: h * 0.1, x: 0.1 }, { y: h, r: 0.02, x: 0.24 }], { n: 5, cut: true }), { p: [Math.sin(a) * r, 0, BACK + Math.cos(a) * r + 1], r: [0, q() * 6, (q() - 0.5) * 0.4] }); })), { c: '#87907f', glow: 0.08, v: 0.08, top: 0.3, surf: 'none' }));
  out.push(part(join(...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + 0.35, k = 0.4 + q() * 0.6; return xf(rock(q, k, { cuts: 5, squash: [1.2, 0.6, 1] }), { p: [Math.sin(a) * (5 + q()), k * 0.1, BACK + Math.cos(a) * (5 + q())], r: [0, q() * 6, 0] }); }).filter((_, i) => i > 0 && i < 8)), bare));
  return out;
}
