import { mulberry32 } from '@frontier/shared';
import { block, clump, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, stone, timber, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/**
 * The west front of Saint Orla's, as one finds it from the land: a gable without a roof behind it, a
 * doorway with the dark in it, half a tower, and the line the river has drawn on all of it. Stands on
 * the colliders of shared/src/dungeons/fronts.ts; its doorway is at the origin and looks along +z.
 */
const TAU = Math.PI * 2;
/** Coursed blocks with a ragged top: `top(x)` says how high the wall still stands. */
function masonry(x0: number, x1: number, z: number, deep: number, top: (x: number) => number, rnd: () => number): Poly {
  const out: Poly[] = [], H = 0.82;
  for (let row = 0, y = -0.4; y < 13; row++, y += H) for (let x = x0 - (row % 2 ? 0.5 : 0); x < x1; x += 1.15) {
    const a = Math.max(x0, x), b = Math.min(x1, x + 1.15), m = (a + b) / 2;
    if (b - a < 0.15 || y + H * 0.6 > top(m)) continue;
    out.push(xf(block(b - a - 0.02, H - 0.02, deep + (rnd() - 0.5) * 0.12, { bev: 0.04 }), { p: [m, y + H / 2, z + (rnd() - 0.5) * 0.06], r: [0, 0, (rnd() - 0.5) * 0.012] }));
  }
  return join(...out);
}
const arch = (w: number, spring: number, rise: number, z: number, thick: number, n = 12): Poly => { const pts: V3[] = [[-w, 0, z]]; for (let i = 0; i <= n; i++) { const s = -1 + (2 * i) / n; pts.push([w * s, spring + rise * Math.sqrt(1 - Math.abs(s) ** 1.8), z]); } pts.push([w, 0, z]); return tube(pts, pts.map(() => thick), 7); };

export function abbeyFront(_v = 0, d: Detail = 0): Prop {
  const r = mulberry32(41), wall: Paint = { ...stone(9, '#807a69', '#605b4d'), fade: [-0.4, 3.4, 0.5] }, cut: Paint = { c: (f) => (f.g % 4 ? '#908873' : '#787160'), v: 0.05, top: 0.14, surf: 'stone', fade: [-0.4, 2.6, 0.55] };
  const gable = (x: number): number => Math.min(10.6 - Math.abs(x) * 0.72 + 0.7 * Math.sin(x * 2.3), x > 2.6 ? 7.6 + 0.5 * Math.sin(x * 4) : 99);
  const out: Prop = [part(join(masonry(-5.7, -1.72, -0.5, 1.3, gable, r), masonry(1.72, 5.7, -0.5, 1.3, gable, r), masonry(-1.72, 1.72, -0.5, 1.3, (x) => (Math.abs(x) < 0.01 ? 0 : 0), r)), wall)];
  // Over the door the wall goes on, round the ring where a window was.
  const over: Poly[] = [];
  for (let y = 5.0, row = 0; y < 10.4; y += 0.82, row++) for (let x = -1.72 - (row % 2 ? 0.4 : 0); x < 1.72; x += 0.95) { const a = Math.max(-1.72, x), b = Math.min(1.72, x + 0.95), m = (a + b) / 2; if (b - a < 0.15 || Math.hypot(m, y + 0.4 - 7.5) < 1.35 || y + 0.6 > gable(m)) continue; over.push(xf(block(b - a - 0.02, 0.8, 1.3, { bev: 0.04 }), { p: [m, y + 0.41, -0.5] })); }
  out.push(part(join(...over), wall));
  out.push(part(join(arch(1.62, 3.1, 1.75, 0.12, 0.26), arch(1.95, 3.1, 2.05, 0.3, 0.2), arch(1.3, 3.1, 1.45, -0.12, 0.2), ...[-1, 1].flatMap((s) => [1.3, 1.62, 1.95].map((x, i) => xf(loft([{ y: -0.2, r: 0.3 }, { y: 0.3, r: 0.3 }, { y: 0.36, r: 0.2 }], { n: 8 }), { p: [s * x, 0, -0.12 + i * 0.2] }))), xf(tube(Array.from({ length: 23 }, (_, i): V3 => [Math.sin((i / 22) * TAU) * 1.42, 7.5 + Math.cos((i / 22) * TAU) * 1.42, 0.12]), Array.from({ length: 23 }, () => 0.2), 7), {}), ...[0, 1, 2, 4, 5].map((i) => { const a = (i / 6) * TAU; return tube([[Math.sin(a) * 0.4, 7.5 + Math.cos(a) * 0.4, 0.05], [Math.sin(a) * 1.4, 7.5 + Math.cos(a) * 1.4, 0.05]], [0.07, 0.09], 5); })), cut));
  // What is behind the door is not lit.
  out.push(part(join(xf(block(3.2, 4.4, 0.1, { y0: -0.2 }), { p: [0, 0, -1.35] })), { c: '#07090a', v: 0, top: 0, surf: 'none' }), part(xf(loft([{ y: 0.05, rx: 1.1, rz: 0.02 }, { y: 1.3, rx: 0.8, rz: 0.02 }, { y: 2.6, rx: 0.1, rz: 0.01 }], { n: 12 }), { p: [0, 0, -1.28] }), { c: '#1c4a48', glow: 0.35, v: 0, top: 0, surf: 'none' }));
  // One leaf of the door still hangs, the other has been a raft.
  out.push(part(join(...[0, 1, 2, 3].map((i) => xf(block(0.36, 3.3 + (i % 2) * 0.1, 0.12, { y0: 0 }), { p: [-1.42 + Math.sin(0.9) * i * 0.37 * 0.2, 0, -0.15 - i * 0.34], r: [0, 1.2, 0] })), xf(block(1.5, 0.12, 3.3), { p: [2.6, 0.12, 2.8], r: [0.03, 0.7, 0.04] })), timber), part(join(...[0.7, 2.5].map((y) => xf(block(0.1, 0.12, 1.3), { p: [-1.33, y, -0.65], r: [0, 0.03, 0] }))), iron));
  // The tower: a drum, open on one side, with the frame of the lesser bells askew in it.
  const drum: Poly[] = [];
  for (let row = 0; row < 16; row++) for (let i = 0; i < 12; i++) { const a = ((i + (row % 2) / 2) / 12) * TAU, y = -0.4 + row * 0.86, high = 9.5 + 3.4 * Math.cos(a + 0.6) + Math.sin(a * 5); if (y + 0.5 > high || (d && row % 2)) continue; drum.push(xf(block(1.12, d ? 1.7 : 0.84, 0.7, { bev: d ? 0 : 0.04 }), { p: [-7.4 + Math.sin(a) * 1.85, y + 0.42, -1.6 + Math.cos(a) * 1.85], r: [0, a, 0] })); }
  out.push(part(join(...drum), wall));
  out.push(part(join(xf(block(0.24, 4.6, 0.26, { y0: 0 }), { p: [-8.4, 7.6, -1.9], r: [0.1, 0, 0.16] }), xf(block(0.24, 3.8, 0.26, { y0: 0 }), { p: [-6.5, 7.4, -1.3], r: [-0.08, 0, -0.1] }), xf(block(3.0, 0.24, 0.26), { p: [-7.5, 11.1, -1.6], r: [0, 0.3, 0.22] })), timber));
  // The nave walls, going off into nothing.
  out.push(part(join(xf(masonry(-3.2, 3.2, 0, 1.0, (x) => 4.8 - (x + 3.2) * 0.55 + 0.6 * Math.sin(x * 3), r), { r: [0, -Math.PI / 2, 0], p: [5.4, 0, -4.2] }), xf(masonry(-2.4, 2.4, 0, 1.0, (x) => 4.6 - (x + 2.4) * 0.7 + 0.5 * Math.sin(x * 4), r), { r: [0, -Math.PI / 2, 0], p: [-5.6, 0, -5.4] })), wall));
  if (d) return out;
  const steps = [0, 1, 2].map((i) => xf(block(4.6 - i * 0.5, 0.16, 2.2 - i * 0.6, { y0: -0.06, bev: 0.03 }), { p: [0, i * 0.12, 1.2 - i * 0.2] })), fallen: Poly[] = [];
  for (let i = 0; i < 22; i++) { const a = -1.3 + r() * 2.6, q = 5.2 + r() * 4.6, k = 0.34 + r() * 0.5, x = Math.sin(a) * q * (i % 2 ? 1 : -1), z = 1 + Math.cos(a) * q * 0.45; if (Math.abs(x) < 2.6) continue; fallen.push(xf(i % 3 ? block(k * 1.5, k, k, { bev: 0.05 }) : rock(r, k * 0.7, { cuts: 5 }), { p: [x, k * 0.28, z], r: [r() - 0.5, r() * 6, r() - 0.5] })); }
  out.push(part(join(...steps, ...fallen), cut));
  // Ivy where it is dry enough, weed where it was not.
  out.push(part(join(...Array.from({ length: 16 }, (_, i) => clump(r, 'broadleaf', [3.2 + (i % 4) * 0.62, 1.6 + Math.floor(i / 4) * 1.5 + r() * 0.5, 0.36], [0.6, 0.8, 0.16], 7, 0.7))), { c: (f) => (f.g % 3 ? '#3f4c2e' : '#59653c'), v: 0.1, surf: 'leaf' }));
  out.push(part(join(...[-2.5, 2.45].map((x) => xf(loft([{ y: 0, r: 0.05 }, { y: 0.22, r: 0.045 }], { n: 8 }), { p: [x, 0.02, 1.0] }))), { c: '#c7b88e', glow: 0.12, surf: 'none' }), part(join(...[-2.5, 2.45].map((x) => xf(loft([{ y: 0, r: 0.013 }, { y: 0.04, r: 0.03 }, { y: 0.15, r: 0.002 }], { n: 6 }), { p: [x, 0.24, 1.0] }))), { c: '#ffbb5c', glow: 1, surf: 'none' }));
  return out;
}
