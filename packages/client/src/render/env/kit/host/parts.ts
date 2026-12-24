import { mulberry32, type Rng } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { flames } from '../wreck.ts';
import type { Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/**
 * What the Host makes everything out of. Trunks that stood in somebody's wood last week, ash-grey canvas,
 * and fired clay: bricks, jars, masks. On all of it the same white hand, a left one, a little too large.
 */
export const TAU = Math.PI * 2;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const rnd = (seed: number): Rng => mulberry32(seed);
export const polar = (a: number, d: number, y = 0): V3 => [Math.sin(a) * d, y, Math.cos(a) * d];

export const HAND = '#e8e2d4', ASH = '#8d8982', ASH_DARK = '#6d6963', TAR = '#2a2624', RUST = '#8a4a2e';
/** Bark below, cut wood where the axe has been. `cut` is the height above which it has. */
export const trunkPaint = (cut = 99): Paint => ({ c: (f) => (f.y > cut ? (f.g % 3 ? '#b18f60' : '#9a7a4e') : f.g % 5 === 2 ? '#6b5a47' : f.g % 7 === 3 ? '#443a30' : '#574a3c'), v: 0.09, top: 0.1, fade: [-0.2, 1.5, 0.7], surf: 'bark' });
export const SAWN: Paint = { c: (f) => (f.g % 6 === 1 ? '#8c7050' : f.g % 6 === 4 ? '#6a543c' : '#7b6246'), v: 0.09, top: 0.12, surf: 'timber' };
export const TARRED: Paint = { c: (f) => (f.g % 5 === 1 ? '#3f3833' : TAR), v: 0.08, top: 0.16, surf: 'timber' };
export const IRON: Paint = { c: (f) => (f.g % 6 === 2 ? '#5c4238' : '#3b3a3c'), v: 0.08, top: 0.2, surf: 'metal' };
export const ROPE: Paint = { c: '#a48e62', v: 0.1, surf: 'none' };
export const CANVAS: Paint = { c: (f) => (f.g % 11 === 5 ? '#7b776f' : ASH), v: 0.06, top: 0.06, surf: 'cloth' };
export const CLAY: Paint = { c: (f) => (f.g % 5 === 1 ? '#a5593a' : f.g % 7 === 3 ? '#7d412b' : '#964e33'), v: 0.07, top: 0.12, surf: 'none' };
export const WHITE: Paint = { c: HAND, v: 0.04, top: 0, surf: 'none' };
export const EMBER: Paint = { c: '#ff9a3c', glow: 0.95, v: 0, top: 0, surf: 'none' };
/** Brick that has been through more fires than it was made for: darker upwards, where the smoke goes. */
export const brick = (h: number, o: { soot?: number; base?: string } = {}): Paint => ({ c: (f) => (f.y > h * (o.soot ?? 0.86) ? '#2f2522' : f.y > h * ((o.soot ?? 0.86) - 0.16) ? '#46302a' : f.y < 0.7 ? '#4a332b' : f.g % 5 === 1 ? '#7f4a38' : f.g % 7 === 4 ? '#573528' : o.base ?? '#6c3f31'), v: 0.08, top: 0.1, fade: [-0.5, h * 0.42, 0.6], surf: 'brick' });

/** A trunk from under the ground to a point, a flat cut or a break. */
export function trunk(r: Rng, at: V3, h: number, w: number, o: { lean?: readonly [number, number]; tip?: 'point' | 'flat'; deep?: number; n?: number } = {}): Poly {
  const deep = o.deep ?? 2.4, [lx, lz] = o.lean ?? [0, 0], bow = (r() - 0.5) * 0.16, n = o.n ?? 7, point = (o.tip ?? 'point') === 'point', y = (t: number): number => -deep + (h + deep) * t;
  const ring = (t: number, k: number): { y: number; r: number; x: number; z: number } => ({ y: y(t), r: w * k, x: lx * (y(t) / h) + Math.sin(t * 3.1) * bow, z: lz * (y(t) / h) });
  return xf(loft([ring(0, 1.12), ring((deep + 0.1) / (h + deep), 1.08), ring(0.62, 0.99), ...(point ? [ring(1 - 0.62 / (h + deep), 0.93), ring(1, 0.12)] : [ring(1, 0.9)])], { n, phase: r() * 3, capBot: deep < 0.5, straight: point }), { p: at });
}
/** The hand: palm and five fingers, flat, looking along +z, its heel on y = 0. `s` is its height in metres. */
export function hand(s: number, spread = 1): Poly {
  const out: Poly = { p: [], f: [], g: [] }, blade = (x: number, y: number, a: number, l: number, w: number): void => { const b = out.p.length / 3, c = Math.cos(a), n = Math.sin(a), at = (u: number, v: number): void => { out.p.push(x + c * u + n * v, y - n * u + c * v, 0); }; at(-w * 0.86, 0); at(w * 0.86, 0); at(w, l * 0.7); at(w * 0.55, l); at(-w * 0.55, l); at(-w, l * 0.7); for (let i = 1; i < 5; i++) { out.f.push(b, b + i, b + i + 1); out.g.push(0); } };
  const palm = [[-0.13, 0], [0.12, 0], [0.24, 0.16], [0.25, 0.42], [0.1, 0.5], [-0.12, 0.5], [-0.25, 0.4], [-0.2, 0.12]]; for (const [x, y] of palm) out.p.push(x!, y!, 0); for (let i = 1; i + 1 < palm.length; i++) { out.f.push(0, i, i + 1); out.g.push(0); }
  blade(-0.19, 0.46, -0.2 * spread, 0.4, 0.052); blade(-0.065, 0.5, -0.05 * spread, 0.5, 0.055); blade(0.065, 0.5, 0.08 * spread, 0.47, 0.054); blade(0.185, 0.44, 0.24 * spread, 0.36, 0.048); blade(-0.2, 0.17, -0.95 * spread, 0.32, 0.06);
  return xf(out, { s });
}
/** Painted with a bucket and in a hurry: the same hand, with what ran down from it. */
export function splash(s: number, seed = 1): Poly {
  const r = rnd(seed), h = hand(s), run = (x: number, y: number, l: number, w: number): Poly => ({ p: [x - w, y, 0, x + w, y, 0, x + w * 0.6, y - l, 0, x - w * 0.6, y - l, 0], f: [0, 3, 2, 0, 2, 1], g: [0, 0] });
  return join(h, ...[-0.11, -0.02, 0.09, 0.17].map((x) => run(x * s, 0.05 * s, (0.12 + r() * 0.34) * s, (0.012 + r() * 0.012) * s)), run(-0.42 * s, 0.28 * s, 0.2 * s, 0.014 * s));
}
/** The same from both sides, for cloth. */
export const handBoth = (s: number, at: V3, gap = 0.03): Poly => { const h = hand(s); return join(xf(h, { p: add(at, [0, 0, gap]) }), xf(h, { r: [0, Math.PI, 0], p: add(at, [0, 0, -gap]) })); };
/** A mask of fired clay, all planes and one ridge, with two slits that do not look at anybody in particular. */
export function mask(at: V3, s: number, yaw = 0, tilt = 0): Prop {
  const to = (p: Poly): Poly => xf(xf(p, { r: [0, 0, tilt], s }), { r: [0, yaw, 0], p: at });
  // Rim, then a ring of planes, then the ridge from brow to chin.
  const rim: V3[] = [[0, 0.36, 0], [0.17, 0.3, -0.02], [0.23, 0.08, -0.05], [0.18, -0.16, -0.04], [0.07, -0.38, 0], [-0.07, -0.38, 0], [-0.18, -0.16, -0.04], [-0.23, 0.08, -0.05], [-0.17, 0.3, -0.02]], inner: V3[] = [[0, 0.27, 0.1], [0.11, 0.17, 0.1], [0.14, 0.04, 0.05], [0.1, -0.14, 0.08], [0.035, -0.31, 0.09], [-0.035, -0.31, 0.09], [-0.1, -0.14, 0.08], [-0.14, 0.04, 0.05], [-0.11, 0.17, 0.1]], n = rim.length, q: Poly = { p: [...rim.flat(), ...inner.flat(), 0, 0.12, 0.14, 0, -0.08, 0.2], f: [], g: [] };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; q.f.push(i, n + j, j, i, n + i, n + j); q.g.push(i, i); }
  const T = n * 2, B = T + 1, I = (i: number): number => n + i; for (const [a, b, c] of [[I(0), T, I(1)], [I(1), T, I(2)], [I(2), T, B], [I(2), B, I(3)], [I(3), B, I(4)], [I(4), B, I(5)], [I(5), B, I(6)], [I(6), B, I(7)], [I(7), B, T], [I(7), T, I(8)], [I(8), T, I(0)]] as const) { q.f.push(a, b, c); q.g.push(20 + (a + b + c)); }
  const slit = (k: number): Poly => xf(block(0.12, 0.034, 0.05), { p: [k * 0.085, 0.06, 0.1], r: [0, k * 0.55, k * 0.3] });
  return [part(to(q), { ...CLAY, c: (f) => (f.g % 3 === 1 ? '#9c5a3c' : f.ny < -0.3 ? '#7d412b' : '#b06a48'), v: 0.05 }), part(join(to(slit(-1)), to(slit(1)), to(xf(block(0.07, 0.016, 0.03), { p: [0, -0.22, 0.13] }))), { c: '#17110e', v: 0, top: 0, surf: 'none' })];
}
/** Rope wound round a crossing. */
export const lash = (at: V3, w: number, yaw = 0): Poly => join(...[-0.06, 0, 0.06].map((y) => xf(tube(Array.from({ length: 7 }, (_, i): V3 => polar((i / 6) * TAU, w, y)), [0.025], 3), { p: at, r: [0, yaw, 0] })));
export const chain = (a: V3, b: V3, sag: number, n: number, w = 0.035): Poly => join(...Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; return xf(block(w * 2.2, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / n * 0.95, w, {}), { p, r: [0, i % 2 ? 0.8 : -0.8, Math.atan2(-(b[0] - a[0]), b[1] - a[1] - sag * 4 * (1 - 2 * t))] }); }));
/** Cloth between lines of points, with a front and a back a finger apart: two sides in one plane fight over who is in the light. */
export function sheet(rows: readonly (readonly V3[])[], thick = 0.03): Poly {
  const m = rows[0]!.length, n = rows.length, pts = rows.flat(), out: Poly = { p: [], f: [], g: [], crease: 50 }; let g = 0;
  const at = (j: number, i: number): V3 => pts[Math.max(0, Math.min(n - 1, j)) * m + Math.max(0, Math.min(m - 1, i))]!;
  const nor = pts.map((_, k): V3 => { const j = Math.floor(k / m), i = k % m, a = at(j, i + 1), b = at(j, i - 1), c = at(j + 1, i), e = at(j - 1, i), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const, v = [c[0] - e[0], c[1] - e[1], c[2] - e[2]] as const, q: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l]; });
  for (const s of [-0.5, 0.5]) pts.forEach((p, k) => out.p.push(p[0] + nor[k]![0] * thick * s, p[1] + nor[k]![1] * thick * s, p[2] + nor[k]![2] * thick * s));
  const o = n * m; for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < m; i++) { const a = j * m + i, b = a + 1, c = a + m, e = c + 1; out.f.push(a, b, e, a, e, c, o + a, o + e, o + b, o + a, o + c, o + e); out.g.push(g, g, g + 1, g + 1); g += 2; }
  return out;
}
/** Cloth hung from a bar, moving at its foot, with the hand on it. `at` is the middle of its upper edge. */
export function standard(at: V3, w: number, l: number, d: Detail, o: { torn?: number; seed?: number; stiff?: number; plain?: boolean; colour?: string; mark?: string } = {}): Prop {
  const cols = d ? 2 : 6, rows = d ? 3 : 9, r = rnd(o.seed ?? 5), hem = Array.from({ length: cols + 1 }, () => r() * (o.torn ?? 0.16)), k = o.stiff ?? 0.05, sway = (_x: number, y: number): number => Math.max(0, at[1] - y) * k, fold = (u: number, v: number): number => Math.sin(u * 7 + (o.seed ?? 0)) * 0.05 * w * v;
  const q = sheet(Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_x, i): V3 => { const u = i / cols - 0.5, v = j / rows; return [at[0] + u * w * (1 - v * 0.06), at[1] - l * v * (1 - (v > 0.8 ? hem[i]! : 0)), at[2] + fold(u, v)]; })), 0.028);
  const hs = Math.min(w * 1.02, l * 0.5);
  return [part(q, { c: (f) => (f.y < at[1] - l * 0.9 ? '#5d5852' : o.colour ?? ASH), v: 0.05, top: 0, surf: 'cloth', sway }), ...(o.plain ? [] : [part(handBoth(hs, [at[0], at[1] - l * 0.5 - hs * 0.5, at[2]], 0.06 * w + 0.02), { ...WHITE, c: o.mark ?? HAND, sway })])];
}
/** A belly-shaped jar with a lip, the way they turn them by the hundred. */
export const jar = (at: V3, h: number, n = 9): Poly => xf(loft([{ y: 0, r: 0.2 }, { y: 0.12, r: 0.3 }, { y: 0.42, r: 0.4 }, { y: 0.72, r: 0.32 }, { y: 0.88, r: 0.2 }, { y: 0.92, r: 0.25 }, { y: 1, r: 0.25 }], { n }), { p: at, s: h });
export const stones = (r: Rng, n: number, ring: number, size: number): Poly => join(...Array.from({ length: n }, (_, i) => xf(rock(r, size * (0.7 + r() * 0.6), { detail: 0, cuts: 3 }), { p: polar((i / n) * TAU + r() * 0.3, ring * (0.9 + r() * 0.2), size * 0.2), r: [r(), r() * 6, r()] })));
export const fire = (at: V3, size: number, seed: number, d: Detail): Prop => flames(at, size, seed, d);
export { block, join, loft, part, rock, tube, xf };
export type { Detail, Paint, Poly, Prop, Rng, V3 };
