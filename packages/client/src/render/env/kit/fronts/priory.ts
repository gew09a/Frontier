import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, moved, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/**
 * The Old Undercroft: what stands of the priory above it is one wall with a great window in it, and nothing in the window. At its
 * foot a small, well-kept porch with a lamp on each side and a mat. The lamps are very clean, and the wall is not.
 * Stands on the walls of shared/src/dungeons/fronts.ts; the doorway is at the origin and looks along +z.
 */
const stone: Paint = { c: (f) => (f.g % 5 === 0 ? '#75705f' : f.g % 3 ? '#8a8472' : '#7f7a69'), v: 0.07, top: 0.16, surf: 'brick', fade: [-0.4, 5, 0.6] };
const dressed: Paint = { c: '#9b9482', v: 0.05, top: 0.16, surf: 'stone', fade: [-0.4, 3, 0.7] };
const door: Paint = { c: '#4b2c22', v: 0.06, top: 0.2, surf: 'timber' };
const DARK: Paint = { c: '#0a0808', v: 0, top: 0, surf: 'none' };

export function prioryFront(_v = 0, d: Detail = 0): Prop {
  const q = mulberry32(411), out: Prop = [];
  // The west wall of the church, broken off in steps, with the window where the sky is.
  const cols: Poly[] = [];
  for (let i = 0; i < (d ? 13 : 26); i++) {
    const w = d ? 1.0 : 0.5, x = -6.5 + (i + 0.5) * w, gone = Math.max(0, Math.abs(x + 1.4) - 3.4) * 1.55, top = 14.6 - gone - q() * 0.8, in_ = Math.abs(x) < 2.5, arch = 5.2 + 5.6 * Math.sqrt(Math.max(0, 1 - (x / 2.5) ** 2));
    if (!in_) { cols.push(xf(block(w + 0.01, top + 0.8, 1.3, { y0: -0.8 }), { p: [x, 0, -1.4] })); continue; }
    if (Math.abs(x) > 1.35) cols.push(xf(block(w + 0.01, 5.5, 1.3, { y0: -0.8 }), { p: [x, 0, -1.4] })); else cols.push(xf(block(w + 0.01, 1.4, 1.3, { y0: 0 }), { p: [x, 3.3, -1.4] }));
    if (top > arch + 0.5) cols.push(xf(block(w + 0.01, top - arch, 1.3, { y0: 0 }), { p: [x, arch, -1.4] }));
  }
  out.push(part(join(...cols), stone));
  // The tracery that is left, and the arch round it.
  const bow = (r: number, h: number, t: number, z: number): Poly => tube(Array.from({ length: d ? 7 : 13 }, (_, i): V3 => { const a = Math.PI * (i / (d ? 6 : 12)); return [Math.cos(a) * r, 5.0 + Math.sin(a) * h, z]; }), Array.from({ length: d ? 7 : 13 }, () => t), 6);
  out.push(part(join(bow(2.5, 5.7, 0.26, -0.72), xf(block(5.2, 0.3, 1.6, { bev: 0.04 }), { p: [0, 4.9, -1.3] }), ...(d ? [] : [tube([[-0.8, 5, -1.3], [-0.8, 8.3, -1.3], [-0.2, 9.6, -1.3]], [0.13, 0.13, 0.09], 6), tube([[0.85, 5, -1.3], [0.85, 7.2, -1.3], [0.9, 7.9, -1.3]], [0.13, 0.13, 0.05], 6), tube([[-2.4, 7.7, -1.3], [-1.6, 8.9, -1.3], [-0.8, 8.3, -1.3]], [0.1, 0.1, 0.1], 5)])), dressed));
  // Buttresses, and what has fallen off them.
  out.push(part(join(...[-6.3, 6.3].map((x) => xf(block(1.3, x < 0 ? 9.5 : 6.2, 2.2, { y0: -0.8, bev: 0.06, tx: 0.86, tz: 0.6 }), { p: [x, 0, -0.9] })), ...Array.from({ length: d ? 3 : 9 }, (_, i) => { const s = i % 2 ? 1 : -1, k = 0.35 + q() * 0.5; return xf(rock(q, k, { cuts: 6, squash: [1.3, 0.7, 1] }), { p: [s * (5 + q() * 3.4), k * 0.2, -2.6 + q() * 4.4], r: [0, q() * 6, 0] }); })), dressed));
  // The porch: new, small, swept.
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.42, 3.0, 0.9, { y0: -0.1, bev: 0.04 }), { p: [s * 1.42, 0, -0.15] })), xf(block(3.5, 0.34, 1.15, { bev: 0.05 }), { p: [0, 3.05, -0.1] }), xf(loft([{ y: 0, rx: 1.95, rz: 0.62 }, { y: 0.9, rx: 0.1, rz: 0.5 }], { n: 4, phase: Math.PI / 4 }), { s: [1.32, 1, 1.3], p: [0, 3.2, -0.1] }), ...[0, 1].map((i) => xf(block(3.3 + i * 0.7, 0.16, 0.7), { p: [0, 0.04 - i * 0.1, 0.55 + i * 0.5] }))), dressed));
  out.push(part(xf(block(2.5, 3.0, 0.1, { y0: 0 }), { p: [0, 0, -0.95] }), DARK), part(join(xf(block(1.14, 2.85, 0.09, { y0: 0.04, bev: 0.02 }), { p: [-1.05, 0, 0.32], r: [0, 1.28, 0] }), xf(block(1.14, 2.85, 0.09, { y0: 0.04, bev: 0.02 }), { p: [1.05, 0, 0.32], r: [0, -1.28, 0] })), door));
  for (const s of [-1, 1]) out.push(part(join(xf(block(0.05, 0.05, 0.34), { p: [s * 1.44, 2.55, 0.42] }), xf(loft([{ y: 0.24, r: 0.15 }, { y: 0.36, r: 0.04 }], { n: 6 }), { p: [s * 1.44, 2.1, 0.6] }), xf(loft([{ y: -0.05, r: 0.1 }, { y: 0, r: 0.12 }], { n: 6 }), { p: [s * 1.44, 2.1, 0.6] })), iron), part(xf(loft([{ y: 0, r: 0.1 }, { y: 0.12, r: 0.13 }, { y: 0.24, r: 0.1 }], { n: 6 }), { p: [s * 1.44, 2.1, 0.6] }), { c: '#ffce7a', glow: 0.95, v: 0, top: 0, surf: 'none' }));
  if (d) return moved(out, {});
  // A mat, a plate one can polish, and a box for umbrellas.
  out.push(part(xf(block(1.7, 0.05, 0.9), { p: [0, 0.14, 0.9] }), { c: '#5b3a52', v: 0.08, surf: 'cloth' }), part(join(xf(block(0.62, 0.4, 0.04, { bev: 0.02 }), { p: [-1.42, 1.62, 0.32] }), xf(loft([{ y: 0, r: 0.2 }, { y: 0.6, r: 0.23 }], { n: 10, capTop: false }), { p: [2.1, 0.02, 0.9] })), { c: '#a17c3c', v: 0.05, top: 0.3, surf: 'metal' }));
  out.push(part(join(...[0, 1, 2].map((i) => xf(tube([[0, 0, 0], [0, 0.8, 0], [0.05, 0.92, 0], [0.1, 0.84, 0]], [0.03, 0.02, 0.014, 0.012], 5), { p: [2.06 + i * 0.05, 0.1, 0.86 + (i % 2) * 0.1], r: [0.1 - i * 0.12, i, 0.08] }))), { c: '#2b2a30', v: 0.05, surf: 'cloth' }));
  return moved(out, {});
}
