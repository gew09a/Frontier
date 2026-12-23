import type { PlaceStructureKind } from '@frontier/shared';
import { cloth, warp } from '../../../materials/geo/index.ts';
import { door, timber, type Detail } from '../carpentry.ts';
import { vine } from '../curve.ts';
import { part, type Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';
import { TAU, add, block, circle, drift, fallen, join, loft, ragged, rnd, rock, tube, wall, xf, type Paint, type Poly, type V3 } from './masonry.ts';

/** The north builds with whole trees, turf and whatever the ice gives back. Further up, only the ice has kept building. */
const LOG: Paint = { c: (f) => (f.g % 5 === 1 ? '#6b5440' : '#574434'), v: 0.08, top: 0.12, surf: 'timber' };
const TURF: Paint = { c: (f) => (f.g % 4 === 1 ? '#7f8250' : '#676f42'), v: 0.08, top: 0.08, surf: 'turf' };
const SNOWY: Paint = { c: '#dfe8f0', v: 0.02, top: 0.05, surf: 'snow' };
const granite = (h: number): Paint => ({ c: (f) => (f.ny > 0.6 ? '#8a8d86' : f.g % 5 === 1 ? '#7f8288' : '#676a70'), v: 0.07, top: 0.14, fade: [-0.2, h * 0.4, 0.68], surf: 'stone' });
const HIDE: Paint = { c: (f) => (f.g % 6 === 1 ? '#6b5642' : f.g % 6 === 4 ? '#94795a' : '#80674c'), v: 0.08, top: 0.1, fade: [0, 1.2, 0.7], surf: 'cloth' };
const IVORY: Paint = { c: '#d2c6a6', v: 0.06, top: 0.12, surf: 'bone' };
const RUNE = '#7fd8f0';

/** A beast's head for the end of a beam, looking along +z and up. */
const beast = (d: Detail): Poly => d ? tube([[0, 0, 0], [0, 0.7, 0.6], [0, 1.2, 0.5]], [0.2, 0.16, 0.05], 4) : join(vine([[0, -0.2, -0.2], [0, 0.5, 0.45], [0, 1.15, 0.5], [0, 1.45, 0.15], [0, 1.35, -0.12]], [0.2, 0.19, 0.17, 0.13, 0.04], 7, 3), xf(block(0.2, 0.22, 0.62, { bev: 0.05 }), { p: [0, 1.32, 0.62], r: [0.25, 0, 0] }), ...[-1, 1].map((s) => tube([[s * 0.09, 1.42, 0.3], [s * 0.2, 1.65, 0.12], [s * 0.18, 1.85, -0.12]], [0.05, 0.035, 0.005], 5)));

/** The hall: a ship turned over, with a fire down the middle. Its roof comes almost to the ground. */
function hall(v: number, d: Detail): Prop {
  const L = 16, n = d ? 4 : 12, out: Prop = [], bow = (z: number): number => 1 - 0.2 * (z / (L / 2)) ** 2, lift = (z: number): number => 1.35 * (Math.abs(z) / (L / 2)) ** 3, W = 4.5;
  // The roof is a sheet over curved ribs: ridge high at both ends, eaves low, sides bellied.
  const sheet = (inner: number, x0: number, x1: number): Poly => { const p: number[] = [], f: number[] = [], g: number[] = [], m = d ? 3 : 6; let id = 0; for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) { const z = -L / 2 - 0.5 + ((L + 1) * i) / n, t = x0 + ((x1 - x0) * k) / m, w = W * bow(z); p.push(Math.sin((t * Math.PI) / 2) * w * (1 - inner * 0.06), (8.6 + lift(z) - inner) * (1 - Math.abs(t) ** 1.7 * 0.86) + 0.0, z); } for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * (m + 1) + k, b = a + m + 1; if (inner) f.push(a, a + 1, b + 1, a, b + 1, b); else f.push(a, b + 1, a + 1, a, b, b + 1); g.push(id, id); id++; } return { p, f, g, crease: 70 }; };
  out.push(part(join(sheet(0, -1, 0), sheet(0, 0, 1)), v ? { ...TURF, surf: 'turf' } : { c: (f) => (f.g % 5 === 1 ? '#6b5f4c' : '#574c3e'), v: 0.08, top: 0.1, surf: 'slate' }));
  out.push(part(block(W * 1.62, 2.4, L - 0.6, { y0: -0.3, tz: 0.99 }), { ...LOG, fade: [0, 1.6, 0.62] }));
  // Gables: planks, a door in the front one.
  const gable = (z: number): Poly => wall(-W * 0.72, W * 0.72, d ? 6 : 14, () => 0, (x) => Math.max(0.4, (8.2 + lift(z)) * (1 - (Math.asin(Math.min(1, Math.abs(x) / (W * bow(z)))) / (Math.PI / 2)) ** 1.7 * 0.86) - 0.15), -0.16, 0.16);
  out.push(part(join(xf(gable(L / 2 - 0.3), { p: [0, 0, L / 2 - 0.3] }), xf(gable(L / 2 - 0.3), { p: [0, 0, -L / 2 + 0.3] })), { ...LOG, c: (f) => (f.g % 8 < 4 ? '#7b5a3e' : '#694b34'), fade: [0, 3, 0.7] }));
  out.push(part(join(...[-1, 1].flatMap((s) => [xf(beast(d), { p: [0, 8.55 + 1.35, s * (L / 2 + 0.2)], r: [0, s > 0 ? 0 : Math.PI, 0], s: 1.15 })])), { ...LOG, c: '#7a4a34' }));
  if (d) return [...out, part(xf(block(1.7, 2.7, 0.2, { y0: 0 }), { p: [0, 0, L / 2] }), { c: '#2c211a', surf: 'timber' })];
  // Two boards crossed at each end, carved; ribs; the ridge; shields along the wall, and smoke from the middle.
  // The front: a carved beam over the door, posts under it, a row of small windows where the smoke and the light come out.
  const face = L / 2 - 0.08; out.push(part(join(xf(block(6.0, 0.42, 0.34, { bev: 0.05 }), { p: [0, 3.25, face] }), xf(block(4.3, 0.32, 0.3, { bev: 0.05 }), { p: [0, 5.35, face] }), ...[-2.75, -1.12, 1.12, 2.75].map((x) => xf(block(0.32, 3.4, 0.32, { y0: -0.2 }), { p: [x, 0, face] })), ...[-1.35, 0, 1.35].map((x) => xf(block(0.2, 1.8, 0.24, { y0: 0 }), { p: [x, 3.45, face] }))), { ...LOG, c: (f) => (f.g % 4 === 1 ? '#a8794c' : '#8f6440') }));
  out.push(part(join(...[-0.68, 0.68].map((x) => xf(block(0.62, 0.8, 0.08), { p: [x, 4.4, face + 0.02] })), xf(loft([{ y: 0, r: 0.36 }, { y: 0.06, r: 0.36 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [0, 6.5, face] })), { c: '#f0a850', glow: 0.62, v: 0.06, surf: 'none' }), part(join(...[-0.68, 0.68].flatMap((x) => [xf(block(0.05, 0.8, 0.06), { p: [x, 4.4, face + 0.07] }), xf(block(0.62, 0.05, 0.06), { p: [x, 4.4, face + 0.07] })]), xf(block(0.05, 0.72, 0.06), { p: [0, 6.5, face + 0.07] }), xf(block(0.72, 0.05, 0.06), { p: [0, 6.5, face + 0.07] })), timber), part(join(...Array.from({ length: 11 }, (_, i) => xf(block(0.26, 0.26, 0.08), { p: [-2.6 + i * 0.52, 3.25, face + 0.18], r: [0, 0, 0.78] }))), { c: (f) => (f.x * 1.9 % 2 < 1 ? '#7a2f2a' : '#b08a48'), v: 0.08, surf: 'none' }));
  const boards: Poly[] = []; for (const s of [-1, 1]) for (const q of [-1, 1]) boards.push(vine([[q * W * 0.79, 1.15, s * (L / 2 + 0.28)], [q * W * 0.66, 5.3, s * (L / 2 + 0.34)], [q * W * 0.3, 8.7, s * (L / 2 + 0.38)], [-q * 0.42, 11.0, s * (L / 2 + 0.42)]], [0.17, 0.15, 0.14, 0.05], 5, 3));
  boards.push(vine([-1, -0.6, -0.2, 0.2, 0.6, 1].map((t): V3 => [0, 8.68 + lift((t * L) / 2), t * (L / 2 + 0.5)]), [0.2], 6, 2));
  out.push(part(join(...boards), { ...LOG, c: (f) => (f.g % 4 === 1 ? '#a8794c' : '#8a5a3c') }), ...door(1.7, 2.7, [0, 0.05, L / 2 - 0.12]));
  out.push(part(join(...[-1, 1].flatMap((s) => [0, 1].map((i) => xf(loft([{ y: 0, r: 0.56 }, { y: 0.07, r: 0.52 }, { y: 0.14, r: 0.15 }, { y: 0.24, r: 0.12 }], { n: 14 }), { r: [Math.PI / 2, 0, 0], p: [s * 1.93, 2.35 - i * 1.05, L / 2 - 0.1 + i * 0.02] })))), { c: (f) => (f.x > 0 ? '#7a2f2a' : '#33585c'), v: 0.08, surf: 'timber' }));
  out.push(part(xf(join(block(1.5, 0.5, 1.9, { y0: 0 }), xf(block(1.8, 0.14, 2.2), { p: [0, 0.75, 0] })), { p: [0, 8.5, -0.5] }), timber), part(join(...[-1, 1].map((s) => xf(block(0.5, 0.9, 13, { y0: -0.4, tx: 0.7 }), { p: [s * W * 0.95, 0, 0] }))), { ...granite(1), surf: 'cobble' }));
  return out;
}
/** Where they put the old kings: a hill with a door in it. Whoever goes in stoops, and so greets them. */
function barrow(v: number, d: Detail): Prop {
  const r = rnd(301 + v), G = granite(3), out: Prop = [part(xf(loft([{ y: -0.5, rx: 3.9, rz: 3.2 }, { y: 1.2, rx: 3.55, rz: 2.9 }, { y: 2.9, rx: 2.4, rz: 2.0 }, { y: 3.9, rx: 0.9, rz: 0.8 }], { n: d ? 9 : 20 }), { p: [0, 0, -0.5] }), v === 2 ? { ...TURF, c: (f) => (f.g % 4 ? '#6f6a42' : '#837648') } : TURF)];
  const slab = (w: number, h: number, dd: number, p: V3, t: V3 = [0, 0, 0]): Poly => xf(block(w, h, dd, { bev: d ? 0 : 0.09, tx: 0.9, y0: 0 }), { p, r: t });
  out.push(part(join(slab(0.75, 2.5, 0.9, [-1.15, -0.2, 2.1], [0, 0.1, 0.03]), slab(0.8, 2.4, 0.9, [1.15, -0.2, 2.1], [0, -0.1, -0.04]), slab(3.5, 0.62, 1.2, [0, 2.2, 2.05], [0, 0, 0.03]), slab(0.8, 1.5, 0.7, [-2.2, -0.2, 2.15], [0, 0.4, 0.05]), slab(0.8, 1.3, 0.7, [2.25, -0.2, 2.1], [0, -0.4, -0.05])), G));
  out.push(part(xf(block(1.7, 2.3, 0.12, { y0: 0 }), { p: [0, 0, 2.02] }), { c: '#0c0d0f', v: 0, surf: 'none' })); if (d) return out;
  out.push(part(join(...[-0.9, -0.45, 0, 0.45, 0.9].map((x, i) => xf(join(block(0.05, 0.3, 0.05), xf(block(0.05, 0.18, 0.05), { p: [i % 2 ? 0.07 : -0.07, 0.06, 0], r: [0, 0, i % 2 ? -0.8 : 0.8] })), { p: [x, 2.52, 2.67] }))), { c: RUNE, glow: v === 1 ? 0.75 : 0.3, v: 0, surf: 'none' }));
  // Half shut: the stone that closed it has been rolled aside, from the inside.
  out.push(part(join(xf(rock(r, 1, { detail: 2, cuts: 4, rough: 0.04 }), { p: [-1.9 + v * 0.3, 0.62, 3.05], s: [0.85, 0.85, 0.32], r: [0.1, 0.4, 0] }), ...fallen(r, 4, [2.6, 3.0], 0.4, 2.6)), G));
  return out;
}
function runeStone(v: number, d: Detail): Prop {
  const H = [3.2, 2.7, 3.5][v]!, lean: V3 = [0.04, 0, [0.06, -0.1, 0.02][v]!], r = rnd(311 + v), body = xf(loft([{ y: -0.4, rx: 0.78, rz: 0.36, sq: 0.6 }, { y: H * 0.35, rx: 0.74, rz: 0.34, sq: 0.55 }, { y: H * 0.8, rx: 0.6, rz: 0.29, sq: 0.45 }, { y: H, rx: 0.26, rz: 0.17, sq: 0.2 }], { n: d ? 6 : 12 }), { r: lean }), out: Prop = [part(body, granite(H))]; if (d) return out;
  // A serpent, biting its own tail, and in it what it wants read.
  const band: V3[] = Array.from({ length: 17 }, (_, i) => { const a = 0.35 + (i / 16) * 5.6; return [Math.sin(a) * 0.46 * (1 - 0.12 * Math.cos(a)), H * 0.52 + Math.cos(a) * H * 0.3, 0.355 - 0.02 * Math.cos(a)]; });
  const marks = Array.from({ length: 9 }, (_, i) => { const p = band[1 + i * 1.7 | 0]!; return xf(join(block(0.035, 0.16, 0.04), xf(block(0.035, 0.1, 0.04), { p: [0.04, 0.02, 0], r: [0, 0, r() < 0.5 ? 0.8 : -0.8] })), { p: [p[0] * 0.72, H * 0.52 + (p[1] - H * 0.52) * 0.76, 0.36], r: [0, 0, -i * 0.6] }); });
  return [...out, part(xf(tube(band, [0.03, 0.045], 4, 0.6), { r: lean }), { c: '#8e3b32', v: 0.06, surf: 'none' }), part(xf(join(...marks), { r: lean }), { c: RUNE, glow: 0.55, v: 0, surf: 'none' }), part(join(...[0, 1, 2, 3].map((i) => xf(rock(r, 0.24, { detail: 1 }), { p: [Math.sin(i * 1.6) * 0.75, 0.02, Math.cos(i * 1.6) * 0.6] }))), granite(0.5))];
}
/** A post with three faces, one over the other: the one who is asleep is at the bottom. */
function post(v: number, d: Detail): Prop {
  const n = d ? 6 : 11, H = 4.5, out: Prop = [part(loft([{ y: -0.4, r: 0.33 }, { y: 1.2, r: 0.3 }, { y: 1.3, r: 0.25 }, { y: 2.6, r: 0.29 }, { y: 2.7, r: 0.23 }, { y: H, r: 0.24 }], { n }), { ...LOG, c: '#7a5e44' })]; if (d) return [...out, part(xf(block(0.4, 0.5, 0.5), { p: [0, H, 0.1] }), IVORY)];
  const face = (y: number, k: number): Poly[] => [xf(block(0.36 * k, 0.1, 0.12, { bev: 0.03 }), { p: [0, y + 0.22, 0.24] }), xf(block(0.1, 0.26, 0.16, { bev: 0.03 }), { p: [0, y + 0.04, 0.28] }), xf(block(0.28 * k, 0.07, 0.1), { p: [0, y - 0.2, 0.25] })];
  out.push(part(join(...face(0.8, 1), ...face(2.1, 1), ...face(3.5, 1)), { ...LOG, c: '#5d4431' }), part(join(...[0.8, 2.1, 3.5].flatMap((y) => [-1, 1].map((s) => xf(block(0.09, 0.05, 0.03), { p: [s * 0.11, y + 0.12, 0.27] })))), { c: '#b8362c', v: 0.05, surf: 'none' }));
  // Antlers or a skull on top, rags in the wind.
  out.push(part(join(...[-1, 1].flatMap((s) => [vine([[s * 0.1, H, 0], [s * 0.5, H + 0.25, -0.05], [s * 0.72, H + 0.8, 0.05]], [0.06, 0.045, 0.006], 5, 2), tube([[s * 0.45, H + 0.22, -0.04], [s * 0.42, H + 0.6, 0.14]], [0.035, 0.004], 4)])), IVORY), ...[0, 1].map((i) => part(xf(cloth({ w0: 0.16, w1: 0.1, len: 0.8 + i * 0.3, cols: 1, rows: 5, thick: 0.02 }), { p: [i ? 0.28 : -0.3, 2.75 + i * 1.2, 0.05], r: [0, i ? 1.3 : -1.3, 0] }), { c: v === i ? '#8e3b32' : '#3c6470', v: 0.1, surf: 'cloth', sway: (_x, y) => Math.max(0, 3.9 - y) * 0.16 })));
  return out;
}
/** Mammoth ribs, mammoth hide, and a fire of mammoth dung. Nothing is wasted up there, least of all mammoth. */
function hut(v: number, d: Detail): Prop {
  const n = d ? 9 : 18, open = [0.34, TAU - 0.34] as const, r = rnd(321 + v), skin = (k: number): Poly => warp(loft([{ y: -0.05, r: 2.15 - k }, { y: 0.9, r: 2.0 - k }, { y: 1.9, r: 1.45 - k }, { y: 2.6, r: 0.72 - k * 0.6 }, { y: 2.8, r: 0.35 }], { n, arc: open, thick: 0.06 }), (x, y, z) => { const a = Math.atan2(x, z), q = 1 + 0.045 * Math.cos(a * 8) + 0.03 * Math.sin(a * 3 + y * 2 + v); return [x * q, y, z * q]; }), out: Prop = [part(skin(0), { ...HIDE, c: (f) => (f.nx * f.x + f.nz * f.z < 0 ? '#2a201a' : f.g % 6 === 1 ? '#6b5642' : f.g % 6 === 4 ? '#94795a' : '#80674c') })];
  // Two tusks make the door; ribs hold the rest.
  out.push(part(join(...[-1, 1].map((s) => (d ? tube : (p: V3[], w: number[], k: number) => vine(p, w, k, 3))([[s * 1.0, -0.2, 2.05], [s * 1.12, 1.2, 2.3], [s * 0.72, 2.3, 2.2], [s * 0.05, 2.85, 1.8]], [0.17, 0.16, 0.11, 0.02], d ? 4 : 8)), ...(d ? [] : [0, 1, 2, 3, 4].map((i) => { const a = 1.0 + i * 1.07; return vine([[Math.sin(a) * 2.24, -0.1, Math.cos(a) * 2.24], [Math.sin(a) * 2.1, 1.0, Math.cos(a) * 2.1], [Math.sin(a) * 1.45, 2.1, Math.cos(a) * 1.45], [Math.sin(a) * 0.4, 3.0 + r() * 0.5, Math.cos(a) * 0.4]], [0.08, 0.075, 0.06, 0.02], 5, 2); }))), IVORY));
  if (d) return out;
  out.push(part(join(...Array.from({ length: 13 }, (_, i) => { const a = 0.55 + (i / 12) * (TAU - 1.1); return xf(rock(r, 0.24 + r() * 0.1, { detail: 1 }), { p: [Math.sin(a) * 2.22, 0.06, Math.cos(a) * 2.22] }); })), granite(0.6)), part(xf(loft([{ y: 0, r: 0.4 }, { y: 0.14, r: 0.3 }], { n: 8 }), { p: [0, 0.02, 0.4] }), { c: '#ff8a3a', glow: 0.7, v: 0.2, surf: 'none' })); if (v === 2) out.push(part(drift(r, [-0.8, 2.0, -0.6], [1.3, 0.75, 1.1]), SNOWY));
  return out;
}

const COLD = (h: number): Paint => ({ c: (f) => (f.ny > 0.55 ? '#dce8f0' : f.g % 6 === 1 ? '#8ba4b6' : f.g % 6 === 4 ? '#5c7488' : '#738b9e'), v: 0.06, top: 0.08, fade: [-0.3, h * 0.35, 0.7], surf: 'brick' });
const GLACE: Paint = { c: (f) => (f.ny > 0.6 ? '#d4ecf8' : '#8cc8e4'), v: 0.08, top: 0.1, glow: 0.14, surf: 'ice' };
const icicles = (r: () => number, at: (t: number) => V3, n: number, len: number): Poly => join(...Array.from({ length: n }, (_, i) => { const p = at((i + 0.5) / n), l = len * (0.3 + r() * 0.9); return tube([p, add(p, [0, -l, 0])], [0.05 + l * 0.05, 0.004], 4); }));
/** The dead kingdom's wall: as good as the day the ice took it, which is what is wrong with it. */
function iceWall(v: number, d: Detail): Prop {
  const r = rnd(331 + v), H = 6.6, top = ragged(4 + v, v ? 2.6 : 0.8, 0.5), hi = (x: number): number => H - Math.max(0, top(x)), out: Prop = [part(join(wall(-3.02, 3.02, d ? 7 : 16, () => -0.4, hi, -0.62, 0.62), xf(block(1.0, 5.4, 1.75, { y0: -0.4, tz: 0.62 }), { p: [-2.4, 0, 0] })), COLD(H))];
  // Ice has run over it and stands in sheets down the front.
  out.push(part(join(...[-1.2, 0.2, 1.7].slice(0, d ? 2 : 3).map((x, i) => xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 0, rough: 0.12 }), { p: [x, 2.1 + i * 0.5, 0.66], s: [0.75, 2.4 + i * 0.6, 0.26] }))), GLACE), part(join(drift(r, [0.8, -0.2, 0.9], [2.6, 1.0, 0.9], d ? 5 : 10), drift(r, [-0.8, -0.2, -0.9], [2.4, 1.4, 0.9], d ? 5 : 10)), SNOWY));
  if (!d) out.push(part(icicles(r, (t) => [-2.4 + t * 5, hi(-2.4 + t * 5) - 0.05, 0.7], 15, 1.4), GLACE), part(join(...[-1.5, 0.3, 2].map((x) => xf(block(0.36, 1.7, 0.1), { p: [x, 3.9, 0.63] }))), { c: '#a8e4f8', glow: 0.5, v: 0.1, surf: 'none' }));
  return out;
}
function iceTower(v: number, d: Detail): Prop {
  const r = rnd(341 + v), n = d ? 8 : 16, H = [15, 11][v]!, out: Prop = [part(join(loft([{ y: -0.5, r: 3.0 }, { y: 1.2, r: 2.75 }, { y: H * 0.62, r: 2.45 }, { y: H * 0.64, r: 2.8 }, { y: H * 0.72, r: 2.85 }, { y: H * 0.73, r: 2.4 }, { y: H * (v ? 0.86 : 0.8), r: 2.3 }], { n }), ...Array.from({ length: d ? 5 : 9 }, (_, i) => { const a = (i / (d ? 5 : 9)) * TAU; return xf(block(0.8, 0.95, 0.5, { y0: 0 }), { p: [Math.sin(a) * 2.55, H * 0.72, Math.cos(a) * 2.55], r: [0, a, 0] }); })), COLD(H))];
  if (!v) out.push(part(join(loft([{ y: H * 0.8, r: 2.55 }, { y: H * 0.97, r: 1.0 }, { y: H * 1.12, r: 0.03 }], { n })), { c: '#4e6474', v: 0.07, top: 0.1, surf: 'slate' }));
  // One side of it is a frozen fall.
  out.push(part(join(...(d ? [0, 1] : [0, 1, 2, 3]).map((i) => { const a = 0.4 + i * 0.36 + v; return xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 0, rough: 0.1 }), { p: [Math.sin(a) * 2.6, H * (0.3 - i * 0.04), Math.cos(a) * 2.6], s: [0.75, H * (0.34 - i * 0.05), 0.6] }); }), xf(loft([{ y: -0.4, r: 1.3 }, { y: 1.6, r: 0.6 }, { y: 2.5, r: 0.05 }], { n: d ? 5 : 8 }), { p: [Math.sin(1 + v) * 2.6, 0, Math.cos(1 + v) * 2.6] })), GLACE), part(drift(r, [-1.8, -0.3, -1.4], [2.6, 1.5, 2.4], d ? 6 : 12), SNOWY));
  if (!d) out.push(part(icicles(r, (t) => { const a = t * TAU; return [Math.sin(a) * 2.78, H * 0.64, Math.cos(a) * 2.78]; }, 22, 1.8), GLACE), part(join(...[0.9, 2.6, 4.4].flatMap((a) => [0.3, 0.5].map((t) => xf(block(0.4, 1.3, 0.2), { p: [Math.sin(a) * (2.72 - t * 0.4), H * t, Math.cos(a) * (2.72 - t * 0.4)], r: [0, a, 0] })))), { c: '#a8e4f8', glow: 0.55, v: 0.1, surf: 'none' }));
  return out;
}
/** He is still holding court. It is a quiet court. */
function throne(_v: number, d: Detail): Prop {
  const r = rnd(351), out: Prop = [part(join(block(3.4, 0.5, 2.8, { y0: -0.3 }), xf(block(2.6, 0.35, 2.2), { p: [0, 0.35, -0.2] }), xf(block(1.5, 0.75, 1.1, { y0: 0 }), { p: [0, 0.5, -0.3] }), xf(block(1.7, 3.2, 0.42, { y0: 0, tx: 0.72 }), { p: [0, 0.5, -0.95] }), ...[-1, 1].map((s) => xf(block(0.32, 1.1, 1.15, { y0: 0 }), { p: [s * 0.82, 0.5, -0.3] }))), COLD(3))];
  out.push(part(join(...Array.from({ length: d ? 5 : 13 }, (_, i) => { const t = i / (d ? 4 : 12) - 0.5, h = 4.6 - Math.abs(t) * 4.6 + (i % 2) * 0.5; return xf(loft([{ y: 0, r: 0.24 }, { y: h * 0.7, r: 0.14 }, { y: h, r: 0.006 }], { n: 5 }), { p: [t * 3.0, 0.3, -1.05], r: [-0.1, i, -t * 0.7] }); })), GLACE));
  if (!d) out.push(part(join(xf(loft([{ y: 0, rx: 0.3, rz: 0.2 }, { y: 0.6, rx: 0.36, rz: 0.22 }, { y: 0.8, rx: 0.12, rz: 0.12 }], { n: 10 }), { p: [0, 1.2, -0.5] }), xf(rock(r, 0.17, { detail: 1, cuts: 0, squash: [0.9, 1.15, 1] }), { p: [0.03, 2.12, -0.42], r: [0.4, 0, 0.12] }), ...[-1, 1].flatMap((s) => [tube([[s * 0.34, 1.9, -0.5], [s * 0.66, 1.62, -0.2], [s * 0.8, 1.66, 0.2]], [0.07, 0.055, 0.045], 6), tube([[s * 0.16, 1.28, -0.3], [s * 0.22, 1.3, 0.3], [s * 0.24, 0.6, 0.42]], [0.09, 0.08, 0.06], 6)])), { ...IVORY, c: '#a8b4bc' }), part(join(...circle(6, 0.17, [0.03, 2.2, -0.42]).map((_, i) => { const a = (i / 6) * TAU; return tube([[0.03 + Math.sin(a) * 0.16, 2.22, -0.42 + Math.cos(a) * 0.16], [0.03 + Math.sin(a) * 0.2, 2.46, -0.42 + Math.cos(a) * 0.2]], [0.035, 0.005], 4); })), { c: '#c8a040', top: 0.2, surf: 'metal' }), part(icicles(r, (t) => [-0.85 + t * 1.7, 1.55, 0.26], 9, 0.7), GLACE), part(join(drift(r, [-1.2, 0, 0.8], [1.0, 0.45, 0.8]), drift(r, [1.0, 0, -0.9], [1.1, 0.7, 0.7])), SNOWY));
  return out;
}
const many = (variants: number, build: KitEntry['build'], plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
export const NORTH = {
  mead_hall: many(2, hall, () => ({ at: [0, 9.6, -0.5], size: 0.75, soot: 0.3 })), barrow_door: many(3, barrow), rune_stone: many(3, runeStone), carved_post: many(2, post), hide_hut: many(3, hut, () => ({ at: [0, 3, 0], size: 0.2, soot: 0.3 })),
  frozen_wall: many(3, iceWall), frozen_tower: many(2, iceTower), ice_throne: many(1, throne),
} satisfies Partial<Record<PlaceStructureKind, KitEntry>>;
