import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/** What fire leaves standing, and what the Webwood has put up in its place. Shapes in shared/vale/rooms.ts and FOOTPRINTS. */
const CHAR: Paint = { c: (f) => (f.g % 7 === 2 ? '#4a403a' : f.g % 5 === 1 ? '#2f2926' : '#231e1c'), v: 0.09, top: 0.16, surf: 'timber' };
const SOOT: Paint = { c: (f) => (f.y > 3.4 ? '#4b443d' : f.g % 6 === 1 ? '#8b7f6c' : '#7a6f5f'), v: 0.07, top: 0.06, fade: [0.4, 2.6, 0.62], surf: 'plaster' };
const STONE: Paint = { c: (f) => (f.y > 2.2 ? '#3f3833' : f.g % 5 === 1 ? '#8a8072' : f.g % 4 === 2 ? '#5b534a' : '#776e62'), v: 0.08, top: 0.12, fade: [0, 1.2, 0.72], surf: 'cobble' };
const beam = (a: V3, b: V3, w = 0.12, w1 = w * 0.8): Poly => tube([a, [(a[0] + b[0]) / 2 + w * 0.2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], [w, w * 0.95, w1], 5);

/** A chimney with its hearth, and no house. The pot is still on the hook. */
export function chimneyStack(v: number, d: Detail): Prop {
  const r = mulberry32(700 + v), h = [6.6, 5.4, 7.3][v]!, lean = [0.1, -0.16, 0.05][v]!, out: Prop = [part(join(
    xf(block(0.42, 1.5, 1.0, { y0: -0.4 }), { p: [-0.66, 0, 0] }), xf(block(0.42, 1.5, 1.0, { y0: -0.4 }), { p: [0.66, 0, 0] }), xf(block(1.74, 0.6, 1.04, { y0: 1.08, tx: 0.86 }), {}), xf(block(0.95, 1.5, 0.24, { y0: -0.4 }), { p: [0, 0, -0.38] }),
    loft([{ y: 1.62, rx: 0.78, rz: 0.5, sq: 1 }, { y: 2.5, rx: 0.46, rz: 0.42, sq: 1, x: lean * 0.2 }, { y: h * 0.7, rx: 0.43, rz: 0.4, sq: 1, x: lean * 0.7 }, { y: h, rx: 0.42, rz: 0.38, sq: 1, x: lean, tx: v === 1 ? 0.6 : 0.2 }], { n: 4, phase: Math.PI / 4 }), ...(v === 1 ? [] : [xf(block(0.98, 0.16, 0.9), { p: [lean * 0.86, h - 0.45, 0] })]),
  ), STONE), part(xf(block(0.9, 0.1, 0.8), { p: [0, 0.02, 0.1] }), { c: '#191614', v: 0.05, top: 0, surf: 'none' })];
  if (d) return out;
  out.push(part(join(tube([[-0.42, 1.0, 0], [0, 1.02, 0.1], [0.1, 0.94, 0.12]], [0.02, 0.02, 0.02], 4), xf(loft([{ y: 0, r: 0.1 }, { y: 0.07, r: 0.2 }, { y: 0.24, r: 0.18 }, { y: 0.27, r: 0.21 }], { n: 9 }), { p: [0.1, 0.55, 0.12] })), iron));
  out.push(part(join(...Array.from({ length: 16 }, () => { const a = r() * 6.28, q = 0.95 + r() * 0.55; return xf(block(0.34, 0.16, 0.2, { bev: 0.02 }), { p: [Math.sin(a) * q, 0.05 + r() * 0.1, Math.cos(a) * q], r: [r() * 0.5, r() * 6, r() * 0.4] }); }), ...Array.from({ length: 5 }, () => xf(rock(r, 0.24 + r() * 0.14, { detail: 0, cuts: 3 }), { p: [(r() - 0.5) * 2.1, 0.06, (r() - 0.5) * 2.1] }))), STONE));
  out.push(part(join(beam([-1.45, 0.12, 0.75], [0.9, 0.5, 1.2]), beam([1.05, 0.1, -1.1], [1.35, 0.3, 0.8], 0.1), beam([-1.2, 0.1, -0.95], [-0.5, 1.9, -0.6], 0.1)), CHAR));
  return out;
}

/** The bones of a house: posts, plates and half its rafters, with a few panels left in between to show how many rooms it had. */
export function burntFrame(v: number, d: Detail): Prop {
  const r = mulberry32(720 + v), X = 2.85, Z = 2.45, H1 = 2.65, H2 = 4.9, top = 7.3, m = v === 1 ? -1 : 1, out: Prop = [];
  // Footing, open where the door was.
  const foot = (x: number, z: number, w: number, l: number, h: number): Poly => xf(block(w, h + 0.5, l, { y0: -0.5, tx: 0.94, tz: 0.94 }), { p: [x, 0, z] });
  out.push(part(join(foot(0, -Z, 2 * X + 0.4, 0.42, 0.85), foot(-X, 0, 0.42, 2 * Z, 0.7), foot(X, 0, 0.42, 2 * Z, 0.55 + v * 0.1), foot(-X + 0.62, Z, 1.3, 0.42, 0.6), foot(1.75, Z, 2.3, 0.42, 0.75), foot(m * 2.1, -Z + 0.35, 1.25, 0.9, 1.7)), STONE), part(xf(loft([{ y: 1.6, rx: 0.62, rz: 0.46, sq: 1 }, { y: 2.5, rx: 0.42, rz: 0.38, sq: 1 }, { y: 7.9 - v * 0.8, rx: 0.4, rz: 0.36, sq: 1, tx: 0.3 }], { n: 4, phase: Math.PI / 4 }), { p: [m * 2.1, 0, -Z + 0.25] }), STONE));
  const post = (x: number, z: number, h: number): Poly => tube([[x, 0.2, z], [x + 0.03, h * 0.5, z], [x, h, z + 0.02]], [0.17, 0.15, h > 4 ? 0.12 : 0.05], d ? 4 : 6);
  // The back stands to the ridge; the front has gone by thirds.
  const f = [[4.9, 3.4], [3.0, 4.9], [4.9, 4.9]][v]!, bones: Poly[] = [post(-X, -Z, H2), post(0, -Z, H2), post(X, -Z, H2), post(-X, Z, f[0]!), post(X, Z, f[1]!), post(-X, 0, 4.9), post(X, 0, v ? 2.7 : 4.9), beam([-X, H1, -Z], [X, H1, -Z], 0.13), beam([-X, H2, -Z], [X, H2, -Z], 0.14), beam([-X, H1, -Z], [-X, H1, Z], 0.13), beam([X, H1, -Z], [X, H1, v === 1 ? Z : 0.3], 0.13), beam([-X, H2, -Z], [-X, H2, v === 1 ? 0.2 : Z], 0.13), beam([-X, H1, Z], [-0.2 + v * 0.8, H1 - 0.1, Z], 0.12, 0.05), beam([-X, H2, -Z], [0, top, -Z], 0.13), beam([X, H2, -Z], [0, top, -Z], 0.13)];
  if (v !== 0) bones.push(beam([X, H2, Z], [X, H2, -Z], 0.12)); if (v === 2) bones.push(beam([-X, H2, Z], [0, top, Z], 0.13), beam([X, H2, Z], [0.5, top - 0.6, Z], 0.12, 0.04), beam([0, top, -Z], [0, top - 0.1, Z], 0.12)); else bones.push(beam([0, top, -Z], [0.1, top - 0.3, 0.2 + v], 0.12, 0.05));
  out.push(part(join(...bones), CHAR), part(xf(loft([{ y: 0, rx: X - 0.1, rz: Z - 0.1, sq: 0.7 }, { y: 0.05, rx: X - 0.5, rz: Z - 0.5, sq: 0.7 }], { n: 12, capBot: false }), {}), { c: '#2a2522', v: 0.1, top: 0, surf: 'stone' }));
  // Panels: plaster that was stronger than the wood round it. One has a window in it, and the sky behind that.
  const panel = (a: readonly [number, number], b: readonly [number, number], y0: number, y1: number, ragged: number): Poly => { const n = 5, q: Poly = { p: [], f: [], g: [] }, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = (-dz / l) * 0.07, nz = (dx / l) * 0.07; for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + dx * t, z = a[1] + dz * t, y = y1 - ragged * r(); q.p.push(x + nx, y0, z + nz, x + nx, y, z + nz, x - nx, y, z - nz, x - nx, y0, z - nz); } const quad = (a0: number, b0: number, c0: number, e0: number, g: number): void => { q.f.push(a0, b0, c0, a0, c0, e0); q.g.push(g, g); }; for (let i = 0; i < n; i++) { const k = i * 4, j = k + 4; quad(k, j, j + 1, k + 1, i * 3); quad(k + 1, j + 1, j + 2, k + 2, i * 3 + 1); quad(k + 2, j + 2, j + 3, k + 3, i * 3 + 2); } return q; };
  out.push(part(join(panel([-X, -Z], [-m * 0.1, -Z], 0.8, H1, 0.15), panel([-0.1, -Z], [X, -Z], 0.8, v ? 1.7 : H1, 0.9), panel([-X, -Z], [-1.6, -Z], H1, H2, 0.3), panel([-1.6, -Z], [-0.8, -Z], H1, H1 + 0.7, 0.05), panel([-0.8, -Z], [0, -Z], H1, H2, 0.2), panel([-X, 0], [-X, -Z], 0.7, H1, 0.2), panel([-X, Z], [-X, 0], 0.7, 1.9, 1.0), panel([X, -Z], [X, 0], 0.6, v === 1 ? H1 : 1.9, 0.6), ...(v === 2 ? [panel([X, -Z], [X, 0], H1, H2, 0.8), panel([0.7, Z], [X, Z], 0.75, H1, 0.4)] : [panel([-X, Z], [-1.2, Z], 0.6, v ? 1.7 : H1, 0.4)])), SOOT));
  if (d) return out;
  // Rafters that did not come down, and those that did; a rag of thatch; the door, flat, where somebody ran over it.
  const raf: Poly[] = []; for (const [i, z] of [-1.7, -0.9, -0.1].entries()) { if (v !== 1 || i < 2) raf.push(beam([-X, H2, z], [-0.2 + i * 0.05, top - 0.2 - i * 0.5, z], 0.075, 0.03)); if (i < 1 + (v % 2)) raf.push(beam([X, H2, z], [0.2 + i * 0.7, top - 0.3 - i * 0.9, z], 0.075, 0.03)); }
  raf.push(beam([-1.9, 0.1, 1.4], [0.6, 0.7, -0.4], 0.13), beam([1.9, 0.12, 1.2], [-0.4, 0.55, -0.9], 0.12), beam([0.2, 0.3, -1.9], [1.7, 2.5, -1.6], 0.1), beam([-2.5, H1, 1.2], [0.4, 0.4, 0.2], 0.12, 0.09), ...Array.from({ length: 8 }, () => xf(block(0.9 + r(), 0.07, 0.24), { p: [(r() - 0.5) * 4.2, 0.1 + r() * 0.1, (r() - 0.5) * 3.4], r: [(r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.2] })));
  out.push(part(join(...raf), CHAR), part(join(...[0, 1, 2].map((i) => xf(rock(r, 0.5, { detail: 1, cuts: 0, rough: 0.2, squash: [1.3, 0.35, 1.0] }), { p: [-2.0 + i * 0.5, H2 + 0.45 + i * 0.52, -1.5 + r()], r: [0, 0, 0.7] }))), { c: '#5b4d35', v: 0.12, surf: 'thatch' }), part(xf(block(1.15, 0.08, 2.1), { p: [-0.45, 0.08, Z - 0.05], r: [0.03, 0.35, 0] }), { c: '#5a4634', v: 0.08, surf: 'timber' }), part(xf(block(0.62, 0.5, 0.06), { p: [m * 2.1, 0.5, -Z + 0.82] }), { c: '#120f0d', v: 0, surf: 'none' }));
  out.push(part(join(...Array.from({ length: 12 }, () => xf(rock(r, 0.14 + r() * 0.16, { detail: 0, cuts: 3 }), { p: [(r() - 0.5) * 6.6, 0.04, (r() - 0.5) * 6] }))), STONE));
  return out;
}

/**
 * The Distaff. It was the tallest pine on the scarp, and it died before the wood did; she has been winding on it ever since.
 * Anybody who has lost his way under the trees looks for the pale thing against the sky, and then goes the other way.
 */
export function silkTree(_v: number, d: Detail): Prop {
  const r = mulberry32(909), n = d ? 7 : 14, bark: Paint = { c: (f) => (f.g % 6 === 1 ? '#6b6470' : '#4c4650'), v: 0.08, top: 0.1, surf: 'bark' }, silk: Paint = { c: (f) => (f.g % 4 === 1 ? '#b7bccb' : '#d3d6de'), v: 0.05, top: 0.12, glow: 0.12, surf: 'cloth' }, out: Prop = [];
  const mast = (y: number): V3 => [Math.sin(y * 0.09) * 0.9, y, Math.cos(y * 0.07) * 0.6 - 0.6];
  out.push(part(tube([0, 1.2, 4, 9, 15, 21, 27, 32, 35.5].map((y) => (y ? mast(y) : [0, -1, 0]) as V3), [2.6, 1.9, 1.5, 1.32, 1.15, 0.95, 0.66, 0.3, 0.05], n), bark));
  const limbs: V3[][] = []; for (let i = 0; i < 13; i++) { const y = 10.5 + i * 1.75, a = i * 2.4, q = 8.6 - Math.abs(i - 4) * 0.42 + r() * 1.4, p = mast(y); limbs.push([p, [p[0] + Math.sin(a) * q * 0.5, y + 1.0, p[2] + Math.cos(a) * q * 0.5], [p[0] + Math.sin(a) * q, y + 0.2 - r() * 1.4, p[2] + Math.cos(a) * q]]); }
  out.push(part(join(...limbs.map((l) => tube(l, [0.34, 0.2, 0.05], d ? 4 : 6)), ...(d ? [] : [0, 1, 2, 3, 4].map((i) => tube([[0, 0.8, 0], [Math.sin(i * 1.3) * 2.6, 0.3, Math.cos(i * 1.3) * 2.6], [Math.sin(i * 1.3 + 0.2) * 4.8, -0.6, Math.cos(i * 1.3 + 0.2) * 4.8]], [0.8, 0.45, 0.12], 7)))), bark));
  // The winding: a great spindle of it round the upper mast, thickest where she sits.
  out.push(part(loft([{ y: 17.5, r: 1.1 }, { y: 19.5, r: 2.1 }, { y: 23, r: 3.2 }, { y: 26, r: 2.7 }, { y: 29.5, r: 1.4 }, { y: 32.5, r: 0.5 }].map((k) => ({ ...k, x: mast(k.y)[0], z: mast(k.y)[2] })), { n: d ? 9 : 16, capTop: false, capBot: false }), silk));
  // Sheets from limb to limb, and long lines down to wherever something once walked past.
  const webs: Poly[] = []; for (let i = 0; i + 2 < limbs.length; i++) { const a = limbs[i]!, b = limbs[i + 2]!, p = (l: V3[], t: number): V3 => (t < 0.5 ? [l[0]![0] + (l[1]![0] - l[0]![0]) * t * 2, l[0]![1] + (l[1]![1] - l[0]![1]) * t * 2, l[0]![2] + (l[1]![2] - l[0]![2]) * t * 2] : [l[1]![0] + (l[2]![0] - l[1]![0]) * (t * 2 - 1), l[1]![1] + (l[2]![1] - l[1]![1]) * (t * 2 - 1), l[1]![2] + (l[2]![2] - l[1]![2]) * (t * 2 - 1)]); const k = d ? 2 : 4, pts: number[] = [], f: number[] = [], g: number[] = []; for (let j = 0; j <= k; j++) { const u = p(a, 0.12 + (j / k) * 0.8), w = p(b, 0.12 + (j / k) * 0.8), s = Math.sin((j / k) * Math.PI) * 0.5; pts.push(...u, (u[0] + w[0]) / 2 * 0.92, (u[1] + w[1]) / 2 - s, (u[2] + w[2]) / 2 * 0.92, ...w); } for (let j = 0; j < k; j++) for (let c = 0; c < 2; c++) { const q = j * 3 + c, t = q + 3; f.push(q, t, t + 1, q, t + 1, q + 1, q, t + 1, t, q, q + 1, t + 1); g.push(j, j, j + 9, j + 9); } if (i % 2 === 0 || !d) webs.push({ p: pts, f, g }); }
  out.push(part(join(...webs), { ...silk, sway: (_x, y) => (y > 6 ? 0.04 : 0) }));
  if (d) return out;
  out.push(part(join(...Array.from({ length: 11 }, (_, i) => { const l = limbs[i]!, a = i * 2.4 + 0.3, q = 9 + r() * 6; return tube([l[2]!, [(l[2]![0] + Math.sin(a) * q) / 2, l[2]![1] * 0.42, (l[2]![2] + Math.cos(a) * q) / 2], [Math.sin(a) * q, 0, Math.cos(a) * q]], [0.05, 0.035, 0.06], 4); })), silk));
  // What hangs in it. Two of them had boots on.
  out.push(part(join(...[1, 2, 4, 5, 7, 8].map((i) => { const e = limbs[i]![2]!, h = 1.4 + r() * 1.3; return join(tube([e, [e[0], e[1] - 1.6 - r(), e[2]]], [0.03, 0.03], 3), xf(loft([{ y: -h, r: 0.05 }, { y: -h * 0.6, r: 0.36 }, { y: 0, r: 0.42 }, { y: h * 0.35, r: 0.1 }], { n: 8 }), { p: [e[0], e[1] - 2.0, e[2]] })); })), { ...silk, c: '#c2c3c6', sway: (_x, y) => (y > 4 ? 0.05 : 0) }), part(xf(cloth({ w0: 0.7, w1: 0.4, len: 2.2, cols: 2, rows: 4, thick: 0.02 }), { p: [limbs[3]![2]![0], limbs[3]![2]![1], limbs[3]![2]![2]] }), { c: '#6b3a3a', v: 0.08, sway: (_x, y) => (y > 4 ? 0.12 : 0), surf: 'cloth' }));
  return out;
}
