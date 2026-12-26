import { mulberry32 } from '@frontier/shared';
import { PAL } from './palette.ts';
import { block, join, loft, rock, tube, xf, type Poly } from '../../materials/geo/index.ts';
import { door, stone, timber, type Detail } from './carpentry.ts';
import { part, type Prop } from './prop.ts';
import { BUILDS } from '../../materials/way.ts';
import { standing } from './ways/craft.ts';

/** Fallen settlements: the same stone and timber as the living ones, broken and going green. */
const old = (h: number) => ({ ...stone(h, '#776e5f', '#575149'), c: (f: { ny: number; g: number }) => (f.ny > 0.7 ? '#606549' : f.g % 3 ? '#776e5f' : '#575149') });

export function ruinWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 31), out: Poly[] = [], n = d ? 3 : 6;
  for (let i = 0; i < n; i++) { const w = 4.7 / n, H = 0.7 + 1.5 * Math.abs(Math.sin(i * 1.3 + v * 1.7)) + r() * 0.3; out.push(xf(block(w * 1.02, H, 1.05 - r() * 0.12, { y0: -0.3, ...(d ? {} : { bev: 0.06 }) }), { p: [-2.35 + (i + 0.5) * w, 0, (r() - 0.5) * 0.08], r: [0, (r() - 0.5) * 0.06, (r() - 0.5) * 0.05] })); }
  if (BUILDS) {
    // One wall, broken off in steps of a course: the stones run through it from end to end.
    const m = d ? 5 : 11, w = 4.7 / m; out.length = 0;
    out.push(standing(Array.from({ length: m }, (_, i) => { const x = -2.35 + i * w, H = Math.max(0.35, Math.round((0.5 + 1.6 * Math.abs(Math.sin(i * 0.62 + v * 1.7)) + (r() - 0.5) * 0.45) / 0.24) * 0.24); return [[x, -0.35, H], [x + w, -0.35, H]] as const; }).flat(), 0.92, 0.9));
  }
  if (!d) for (let i = 0; i < 6; i++) out.push(xf(rock(r, 0.18 + r() * 0.2, { detail: 0, cuts: 3 }), { p: [(r() - 0.5) * 4.4, 0.06, (r() > 0.5 ? 1 : -1) * (0.62 + r() * 0.3)] }));
  return [part(join(...out), old(2))];
}

export function ruinHouse(v: number, d: Detail): Prop {
  const r = mulberry32(v + 77), H = [2.4, 2.1, 1.2, 1.7], out: Prop = [], walls: Poly[] = [];
  walls.push(block(5.6, 0.45, 4.6, { y0: -0.25 }));
  const seg = (x: number, z: number, w: number, dd: number, h: number) => walls.push(xf(block(w, h, dd, { y0: 0.1, ...(d ? {} : { bev: 0.05 }) }), { p: [x, 0, z], r: [(r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.05] }));
  seg(-2.5, 0.5, 0.45, 3.2, H[v % 4]!); seg(-2.5, -1.7, 0.45, 1.1, H[v % 4]! * 1.35); seg(2.5, -1.0, 0.45, 2.4, 1.5); seg(-1.4, -2.0, 2.2, 0.45, 2.5); seg(0.9, -2.0, 2, 0.45, 1.1); seg(-1.6, 2.0, 1.4, 0.45, 1.6); seg(1.9, 2.0, 1.2, 0.45, 0.8);
  out.push(part(join(...walls), { ...old(2.5), c: (f) => (f.ny > 0.7 ? '#606549' : f.y > 1.5 ? '#403837' : f.g % 3 ? '#7c705c' : '#59534a') }));
  // Charred rafters still leaning on the tall corner.
  out.push(part(join(tube([[-2.3, 2.9, -1.8], [0.4, 1.4, 0.6], [1.7, 0.1, 1.7]], [0.13, 0.12, 0.1], 5), tube([[-2.3, 2.3, 0.4], [0.2, 0.2, 1.4]], [0.12, 0.1], 5), tube([[2.4, 1.5, -1.6], [0.6, 2.2, -1.9]], [0.11, 0.06], 5)), { ...timber, c: '#2a2424' }));
  if (!d) { out.push(...door(1.1, 0.4, [0.1, 0.05, 2.0]).slice(3)); for (let i = 0; i < 5; i++) out.push(part(xf(rock(r, 0.2 + r() * 0.2, { detail: 0, cuts: 3 }), { p: [(r() - 0.5) * 4, 0.25, (r() - 0.5) * 3] }), old(1))); }
  return out;
}

export function rubble(v: number, d: Detail): Prop {
  const r = mulberry32(v + 11), out: Poly[] = [xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 6 }), { s: [1.05, 0.5, 1.0], p: [0, 0.2, 0] })];
  for (let i = 0; i < (d ? 2 : 7); i++) { const a = i * 0.9 + r(), q = 0.4 + r() * 0.65; out.push(xf(block(0.35 + r() * 0.3, 0.3, 0.3 + r() * 0.2, { bev: 0.04 }), { p: [Math.sin(a) * q, 0.22 + r() * 0.35, Math.cos(a) * q], r: [r(), r() * 3, r()] })); }
  const prop: Prop = [part(join(...out), old(1))];
  if (!d) prop.push(part(tube([[-0.8, 0.1, 0.4], [0.2, 0.75, 0], [0.9, 1.0, -0.3]], [0.1, 0.09, 0.05], 5), { c: PAL.woodDark, v: 0.1 }), part(xf(loft([{ y: 0, r: 0.05 }, { y: 0.4, r: 0.002 }], { n: 4 }), { p: [0.5, 0.3, 0.6] }), { c: PAL.leaf }));
  return prop;
}
