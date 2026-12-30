import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import type { Detail } from '../env/kit/carpentry.ts';
import { part, type Prop } from '../env/kit/prop.ts';
import { hides, pole, ring, tusk } from './nativeKit.ts';

/**
 * What the Vhar put up wherever they rule, over their own houses and over other people's walls: long torn cloth the colour of dried blood, tusks at every way in,
 * fire, masks, cages, chains. Their sign is a ring of teeth, open below. What is done there is never shown, only the place for it, before or after. Fronts look to +z.
 *
 * A first idea of it, until the art team brings models of its own: one function for each kind, and nothing outside of this file knows how it is made. Sizes, and so where
 * things may stand, come from shared/frontline/kinds.ts. The two mountains of steps: templeKit.ts. Which of them are drawn in one go: reignPack.ts.
 */
const TAU = Math.PI * 2;
export const TARRED: Paint = { c: (f) => (f.g % 5 === 2 ? '#43301f' : f.g % 7 === 3 ? '#1f1712' : '#30231a'), v: 0.12, top: 0.14, surf: 'bark' }, /** Where the axe has been: the heart of the trunk. */ HEART: Paint = { c: '#8a6c47', v: 0.1, top: 0.1, surf: 'timber' }, PLANK: Paint = { c: (f) => (f.g % 3 ? '#41301f' : '#33261a'), v: 0.12, top: 0.16, surf: 'timber' };
export const TUSK: Paint = { c: (f) => (f.y < 0.8 ? '#7a6448' : f.y < 2.4 ? '#b8a681' : '#d8cba9'), v: 0.08, top: 0.1, surf: 'bone' }, TOOTH: Paint = { c: '#cfc09c', v: 0.1, top: 0.1, surf: 'bone' }, IRON: Paint = { c: (f) => (f.g % 6 === 1 ? '#4c3427' : '#2b282b'), v: 0.12, top: 0.24, surf: 'metal' }, BRONZE: Paint = { c: '#8a6a3c', v: 0.12, top: 0.22, surf: 'metal' }, CORD: Paint = { c: '#7d6644', v: 0.12, surf: 'none' };
export const BLACKSTONE: Paint = { c: (f) => (f.g % 5 === 1 ? '#4d474b' : f.g % 7 === 2 ? '#332d31' : '#3f393d'), v: 0.12, top: 0.18, surf: 'stone' }, /** What has run down there for eighty years. */ STAIN: Paint = { c: '#3c0a08', v: 0.12, top: 0, surf: 'none' };
/** The cloth carries a little light of its own: red is red from the next hill on. */
const RED: Paint = { c: (f) => (f.g % 5 === 1 ? '#6d120d' : f.g % 7 === 3 ? '#8d1a12' : '#7d150f'), glow: 0.14, v: 0.09, top: 0.04, surf: 'cloth' }, INK: Paint = { c: '#140d0d', v: 0.05, top: 0, surf: 'none' };
export const REDPAINT: Paint = { c: '#74160f', glow: 0.08, v: 0.12, top: 0.05, surf: 'none' };

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const cone = (a: V3, b: V3, r: number, n = 5): Poly => tube([a, [lerp(a[0], b[0], 0.55), lerp(a[1], b[1], 0.55), lerp(a[2], b[2], 0.55)], b], [r, r * 0.6, 0.004], n);

// ── Fire ──
/** Tongues in a bundle, `h` metres high, from `at` up. They lick at the wind. */
export function flames(at: V3, h: number, d: Detail, seed = 1): Prop[number] {
  const r = mulberry32(seed * 71 + 9), n = d ? 2 : h > 3 ? 9 : 5;
  return part(join(...Array.from({ length: n }, (_, i) => { const k = i ? 0.42 + r() * 0.38 : 1, a = i * 2.4 + r(), q = i ? h * 0.19 * (0.6 + r() * 0.6) : 0, b = (r() - 0.5) * 0.16 * h * k; return xf(loft([{ y: 0, r: 0.1 * h * k }, { y: 0.22 * h * k, r: 0.145 * h * k, x: b * 0.4 }, { y: 0.56 * h * k, r: 0.075 * h * k, x: -b }, { y: h * k, r: 0.004, x: b * 1.4 }], { n: d ? 4 : h > 3 ? 8 : 5 }), { p: [at[0] + Math.sin(a) * q, at[1], at[2] + Math.cos(a) * q], r: [0, a, 0] }); })), { c: (f) => (f.y < at[1] + h * 0.3 ? '#ffce6e' : f.y < at[1] + h * 0.62 ? '#ff9130' : '#ea5512'), glow: 1, v: 0.06, top: 0, surf: 'none', sway: (_x, y) => Math.max(0, y - at[1] - h * 0.12) * 0.24 });
}
/** An iron ring, lying. */
function hoop(p: V3, r: number, t: number, n = 12, turn?: V3): Poly { const line = Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * TAU; return [Math.sin(a) * r, 0, Math.cos(a) * r]; }); return xf(tube(line, line.map(() => t), 4), { p, ...(turn ? { r: turn } : {}) }); }
/** Iron hooks round a fire. `w`: how wide. */
export function basket(at: V3, w: number, d: Detail, seed = 1, lit = true): Prop {
  const n = d ? 4 : 7, hooks = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, x = Math.sin(a), z = Math.cos(a), q = (k: number, y: number): V3 => [at[0] + x * w * k, at[1] + y * w, at[2] + z * w * k]; return tube([q(0.2, 0), q(0.52, 0.2), q(0.58, 0.5), q(0.42, 0.9)], [w * 0.055, w * 0.055, w * 0.045, 0.004], d ? 3 : 5); });
  return [part(join(...hooks, xf(loft([{ y: 0, r: w * 0.2 }, { y: w * 0.18, r: w * 0.36 }], { n: d ? 5 : 9 }), { p: at }), ...(d ? [] : [hoop([at[0], at[1] + w * 0.34, at[2]], w * 0.52, w * 0.045, 12)])), IRON), ...(lit ? [flames([at[0], at[1] + w * 0.12, at[2]], w * 1.55, d, seed)] : [])];
}
/** Links from one point to another, hanging through: flat ones and upright ones in turn. */
export function chain(a: V3, b: V3, sag: number, l: number): Poly {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + sag * 1.6, n = Math.max(2, Math.round(L / (l * 0.72))), at = (t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * t * (1 - t) * sag, lerp(a[2], b[2], t)], k = l * 0.24;
  return join(...Array.from({ length: n }, (_, i) => {
    const p = at(i / n), q = at((i + 1) / n), m: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], u: V3 = [(q[0] - p[0]) * 0.62, (q[1] - p[1]) * 0.62, (q[2] - p[2]) * 0.62], flat = Math.hypot(u[0], u[2]), long = Math.hypot(u[0], u[1], u[2]) || 1, side: V3 = flat < 1e-3 ? (i % 2 ? [0, 0, k] : [k, 0, 0]) : i % 2 ? [(u[2] / flat) * k, 0, (-u[0] / flat) * k] : [((-u[0] / flat) * u[1] * k) / long, (flat / long) * k, ((-u[2] / flat) * u[1] * k) / long];
    const on = (e: number, w: number): V3 => [m[0] + u[0] * e + side[0] * w, m[1] + u[1] * e + side[1] * w, m[2] + u[2] * e + side[2] * w]; return tube([on(-1, 0), on(-0.5, 1), on(0.5, 1), on(1, 0), on(0.5, -1), on(-0.5, -1), on(-1, 0)], [l * 0.075], 3);
  }));
}

// ── Cloth ──
export interface Torn { readonly at: V3; readonly w: number; readonly l: number; readonly seed: number; /** How much it blows. */ readonly wind?: number; /** Nobody sees its back. */ readonly flat?: boolean; readonly sign?: boolean; readonly yaw?: number }
/** A long cloth that eighty winters have been at: whole above, in strips below, no two of one length. On it their sign, a ring of teeth that is open below. */
export function banner({ at, w, l, seed, wind = 0.05, flat = false, sign = true, yaw = 0 }: Torn, d: Detail): Prop {
  const r = mulberry32(seed * 131 + 17), n = d ? 2 : Math.max(4, Math.min(7, Math.round(w * 2.4))), cols = n * (d ? 1 : 2), rows = d ? 1 : Math.max(5, Math.min(12, Math.round(l * 1.1))), whole = l * (d ? 0.72 : 0.5 + 0.12 * r()), ph = r() * 6;
  const fold = (x: number, y: number): number => (0.05 * Math.sin((x / w) * 9 + ph + y * 0.35) + 0.035 * Math.sin((x / w) * 4 - y * 0.8 + ph * 2)) * w * 0.55 * Math.min(1, 0.35 + y / l), p: number[] = [], f: number[] = [], g: number[] = []; let id = 0;
  const layer = (s: 1 | -1): void => {
    const o = p.length / 3, z = (x: number, y: number): number => fold(x, y) + s * 0.012, tri = (a: number, b: number, c: number): void => { if (s > 0) f.push(a, b, c); else f.push(a, c, b); g.push(id); };
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const y = (j / rows) * whole, x = (i / cols - 0.5) * w * (1 - 0.05 * (y / l)); p.push(x, -y, z(x, y)); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = o + j * (cols + 1) + i, b = a + cols + 1; tri(a, b, b + 1); tri(a, b + 1, a + 1); id++; }
    // Strips: each a little narrower the further down, cut off slantwise.
    for (let k = 0; k < n; k++) {
      const dice = mulberry32(seed * 17 + k * 5 + 3), long = (l - whole) * (0.25 + 0.75 * dice()) * (dice() < 0.14 ? 0.35 : 1), x0 = (k / n - 0.5) * w * 0.975, x1 = ((k + 1) / n - 0.5) * w * 0.975, m = d ? 1 : 4, slant = (dice() - 0.5) * 0.5 * (w / n), lean = (dice() - 0.5) * 0.12 * long; let was = -1;
      for (let j = 0; j <= m; j++) { const t = j / m, half = j ? 0.5 * (x1 - x0) * (0.88 - 0.42 * t * t) : (x1 - x0) / 2, c = (x0 + x1) / 2 + lean * t * t, q = p.length / 3; for (const e of [-1, 1]) { const x = c + e * half, y = whole + long * t + (j === m ? e * slant : 0); p.push(x, -y, z(x, y)); } if (was >= 0) { tri(was, q, q + 1); tri(was, q + 1, was + 1); id++; } was = q; }
    }
  };
  layer(1); if (!flat) layer(-1);
  const put = (q: Poly): Poly => xf(q, { p: at, r: [0, yaw, 0] }), sway = (_x: number, y: number): number => Math.max(0, at[1] - y) * wind, out: Prop = [part(put({ p, f, g, crease: 60 }), { ...RED, sway })]; if (!sign) return out;
  // What is painted on it lies on its folds.
  const ink: Poly[] = [], R = w * 0.35, Y = w * 0.62, T = d ? 6 : 13, on = (pts: readonly (readonly [number, number])[], s: 1 | -1): Poly => ({ p: pts.flatMap(([x, y]) => [x, -y, fold(x, y) + s * 0.03]), f: s > 0 ? [0, 1, 2] : [0, 2, 1], g: [0] }), polar = (b: number, q: number): [number, number] => [Math.sin(b) * q, Y - Math.cos(b) * q];
  for (const s of flat ? [1 as const] : [1 as const, -1 as const]) {
    for (let i = 0; i < T; i++) { const a = ((i + 0.5) / T - 0.5) * 5.1, h = 5.1 / T / 2; ink.push(on([polar(a - h, R), polar(a, R * 0.56), polar(a + h, R)], s)); if (!d) ink.push(on([polar(a - h, R * 1.09), polar(a - h, R), polar(a + h, R)], s), on([polar(a - h, R * 1.09), polar(a + h, R), polar(a + h, R * 1.09)], s)); }
    if (!d) for (let i = 0; i < 3; i++) { const y = w * (1.22 + i * 0.36), k = w * (0.17 - i * 0.03); if (y + k * 1.6 < whole) ink.push(on([[-k, y], [0, y + k * 1.7], [k, y]], s)); }
  }
  out.push(part(put(join(...ink)), { ...INK, sway })); return out;
}
/** A few strips of cloth on a string. */
function ribbons(at: V3, l: number, n: number, d: Detail, seed = 1): Prop {
  const r = mulberry32(seed + 5); return Array.from({ length: d ? 1 : n }, (_, i) => {
    const k = l * (0.6 + 0.5 * r()), a = r() * TAU, w = l * 0.09, p: number[] = [], f: number[] = [], g: number[] = [];
    for (const s of [1, -1]) for (let j = 0; j <= 4; j++) { const t = j / 4, x = at[0] + Math.sin(a) * k * 0.4 * t, y = at[1] - k * 0.9 * t ** 1.3, z = at[2] + Math.cos(a) * k * 0.4 * t; p.push(x, y, z, x + w * 0.4, y + w * s * 0.01, z + w * 0.9); }
    for (let j = 0; j < 4; j++) { const q = j * 2, o = q + 10; f.push(q, q + 2, q + 3, q, q + 3, q + 1, o, o + 3, o + 2, o, o + 1, o + 3); g.push(j, j, j + 9, j + 9); } return part({ p, f, g, crease: 60 }, { ...(i % 3 === 2 ? { ...RED, c: '#a89878', glow: 0 } : RED), sway: (_x, y) => Math.max(0, at[1] - y) * 0.22 });
  });
}
/** Teeth and little bells on a line that hangs through. */
export function teeth(a: V3, b: V3, sag: number, n: number, l: number, d: Detail): Prop {
  const at = (t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * t * (1 - t) * sag, lerp(a[2], b[2], t)], out: Prop = [part(tube([0, 0.25, 0.5, 0.75, 1].map(at), [0.022], 3), CORD)]; if (d) return out;
  const up: Poly[] = [], bells: Poly[] = []; for (let i = 1; i < n; i++) { const [x, y, z] = at(i / n); if (i % 4 === 2) bells.push(xf(loft([{ y: -l * 0.95, r: l * 0.24 }, { y: -l * 0.8, r: l * 0.2 }, { y: -l * 0.36, r: l * 0.09 }], { n: 6 }), { p: [x, y, z] })); else up.push(tube([[x, y, z], [x + l * 0.1, y - l * 0.5, z], [x - l * 0.08, y - l * (0.8 + 0.4 * ((i * 0.618) % 1)), z]], [l * 0.15, l * 0.12, 0.004], 4)); }
  out.push(part(join(...up), { ...TOOTH, sway: () => 0.05 })); if (bells.length) out.push(part(join(...bells), { ...BRONZE, sway: () => 0.05 })); return out;
}

// ── Wood and bone ──
/** A tarred trunk that somebody has sharpened. */
export function spike(a: V3, b: V3, r: number, d: Detail, n = 8): Prop { const k = Math.max(0.6, 1 - (r * 4.4) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), m: V3 = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; return [part(tube([a, m], [r, r * 0.86], d ? 4 : n), TARRED), part(tube([m, b], [r * 0.86, 0.01], d ? 4 : n), HEART)]; }
/** A pair of these at every way in. Stands at `x`; its point comes in over the middle where `s` is the side it stands on. Dressed with iron, cord, and red. */
export function greatTusk(x: number, z: number, h: number, s: number, d: Detail, seed = 1): Prop {
  const at = (u: number, y: number, w = 0): V3 => [x + s * u * h, y * h, z + w * h], line: V3[] = [at(0, -0.04), at(0.085, 0.22), at(0.115, 0.5, 0.012), at(0.02, 0.8, 0.02), at(-0.17, 1, 0.02)], w = h * 0.066, out: Prop = [part(tusk(line, w, d), { ...TUSK, c: (f) => (f.y < h * 0.12 ? '#74603f' : f.y < h * 0.34 ? '#b09d78' : '#d6c9a6') })];
  const band = (t: number, k: number, deep: number): Poly => { const q = t * 4, i = Math.min(3, Math.floor(q)), f = q - i, a = line[i]!, b = line[i + 1]!, lean = Math.atan2(a[0] - b[0], b[1] - a[1]); return xf(loft([{ y: -deep / 2, r: w * k }, { y: deep / 2, r: w * k * 0.97 }], { n: d ? 6 : 12, capTop: false, capBot: false }), { p: [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)], r: [0, 0, lean] }); };
  out.push(part(join(band(0.5, 1.02, h * 0.055), ...(d ? [] : [band(0.6, 0.96, h * 0.022)])), REDPAINT)); if (d) return out;
  const r = mulberry32(seed * 7 + 1); out.push(part(join(band(0.12, 1.12, h * 0.05), band(0.31, 1.1, h * 0.02), band(0.35, 1.08, h * 0.012)), IRON), part(join(...[0.2, 0.225, 0.25].map((t) => band(t, 1.1, h * 0.012))), CORD));
  out.push(part(join(...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU, y = h * 0.075, c: V3 = [x + s * h * 0.035 + Math.sin(a) * w * 1.02, y, z + Math.cos(a) * w * 1.02]; return cone(c, [c[0] + Math.sin(a) * w * 0.8, y + w * 0.3, c[2] + Math.cos(a) * w * 0.8], w * 0.17, 4); })), IRON));
  out.push(part(join(...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + r(), q = h * (0.075 + 0.03 * r()); return xf(rock(r, h * (0.03 + 0.018 * r()), { detail: h > 9 ? 1 : 0, cuts: 5, squash: [1.3, 0.9, 1] }), { p: [x + Math.sin(a) * q, h * 0.012, z + Math.cos(a) * q], r: [0, r() * 6, 0] }); })), BLACKSTONE)); return out;
}
const horns = (w: number, y: number, z: number, t: number, d: Detail): Poly[] => [-1, 1].map((s) => tusk([[s * w * 0.58, y, z], [s * w * 0.74, y + t * 0.6, z + t * 0.25], [s * w * 0.84, y + t * 4.2, z + t * 0.5], [s * w * 0.74, y + t * 8.4, z]], t, d));

// ── What stands about, one function for each kind ──
/** `vhar_banner`, on a pole of its own: at the way into a village, in every camp. */
export function standard(v: number, d: Detail): Prop {
  const H = [9.6, 8.6, 10.6][v]!, l = H * 0.66, w = [1.9, 1.7, 2.1][v]!, y = H * 0.86, out: Prop = [part(join(tube([[0, -0.7, 0], [0.06, H * 0.5, 0], [0, H, 0]], [0.16, 0.13, 0.09], d ? 4 : 8), tube([[-w * 0.62, y - 0.05, 0.22], [w * 0.62, y + 0.06, 0.22]], [0.075], d ? 4 : 6)), TARRED), part(join(...horns(w, y, 0.22, 0.085, d), tusk([[0, H - 0.1, 0], [0.13, H + 0.4, 0], [-0.03, H + 0.95, 0]], 0.1, d)), TOOTH), ...banner({ at: [0, y - 0.02, 0.25], w, l, seed: v + 3, wind: 0.055 }, d)]; if (d) return out;
  out.push(part(join(...[-0.42, -0.21, 0, 0.21, 0.42].map((t) => ring([t * w, y, 0.22], 0.1, 0.07, 6, [0, 0, Math.PI / 2]))), CORD), part(join(ring([0, 0.55, 0], 0.18, 0.3, 8), ring([0.05, H * 0.34, 0], 0.16, 0.12, 8), ring([0, y, 0], 0.13, 0.3, 8)), IRON), part(join(ring([0.04, H * 0.24, 0], 0.158, 0.34, 8), ring([0.05, H * 0.29, 0], 0.156, 0.12, 8)), REDPAINT));
  out.push(part(join(...[0.6, 2.2, 3.7, 5.3].map((a) => pole([Math.sin(a) * 0.72, -0.2, Math.cos(a) * 0.72], [Math.sin(a) * 0.08, 1.25, Math.cos(a) * 0.08], 0.075, 0.06, 5))), TARRED), ...ribbons([0, H - 0.15, 0], 1.5, 4, d, v)); return out;
}
/** `vhar_burnt_banner`, what fire leaves of one: a black pole, half a beam, a rag. */
export function burntStandard(v: number, d: Detail): Prop { const H = [6.2, 5.1][v]!; return [part(join(tube([[0, -0.7, 0], [0.05, H * 0.55, 0], [0.16, H, 0.05]], [0.16, 0.12, 0.05], d ? 4 : 7), tube([[-0.9, H * 0.78, 0.2], [0.3, H * 0.86, 0.2]], [0.07, 0.03], 4)), { c: (f) => (f.g % 4 === 1 ? '#2b2421' : '#191514'), v: 0.1, top: 0.12, surf: 'bark' }), ...banner({ at: [-0.5, H * 0.8, 0.23], w: 0.7, l: 1.7, seed: v + 40, wind: 0.12, sign: false }, d).map((q) => part(q.poly, { ...q.paint, c: '#3a120e', glow: 0 }))]; }
/** `vhar_hanging`, down a wall of theirs or of somebody else's: a beam on two hooks over the edge, 5 m up. Stands where the length of wall stands, which is 2.4 m thick. The last look is for the front of a gate or a tower, and higher: it stands before that. */
export function hanging(v: number, d: Detail): Prop {
  const great = v === 3, y = great ? 8.4 : 5.05, l = [4.5, 3.9, 4.8, 6.4][v]!, w = [1.9, 1.6, 1.7, 2.4][v]!, z = great ? 0.2 : 1.42, out: Prop = [part(tube([[-w * 0.6, y - 0.03, z], [w * 0.6, y + 0.04, z]], [0.075], d ? 4 : 6), TARRED), ...banner({ at: [0, y - 0.02, z + 0.03], w, l, seed: v * 3 + 11, wind: 0.025, flat: true }, d)]; if (d) return out;
  out.push(part(join(...horns(w, y, z, 0.08, d)), TOOTH), part(join(...[-0.36, 0.36].map((t) => tube([[t * w, y - 0.1, z + 0.12], [t * w, y + 0.12, z], [t * w, y + 0.1, z - 0.55]], [0.035, 0.045, 0.05], 5))), IRON)); return out;
}
/** `vhar_torch` */
export function torch(v: number, d: Detail): Prop { const H = [2.9, 3.3][v]!, out: Prop = [part(tube([[0, -0.5, 0], [0.04, H * 0.5, 0], [0, H, 0]], [0.075, 0.06, 0.055], d ? 4 : 6), TARRED), ...basket([0, H - 0.1, 0], 0.42, d, v + 1)]; if (!d) out.push(part(join(ring([0, H * 0.3, 0], 0.08, 0.22, 6), ring([0, H * 0.72, 0], 0.075, 0.08, 6)), v ? REDPAINT : CORD), ...ribbons([0, H * 0.8, 0], 0.7, 2, d, v)); return out; }
/** A face that nobody has, `s` metres high; its middle at `at`. Three kinds: bone, soot, red. */
export function mask(at: V3, s: number, k: number, d: Detail, tilt = 0): Prop {
  const base: Paint = { c: ['#cdbf9d', '#2a2120', '#76170f'][k % 3]!, v: 0.1, top: 0.12, glow: k % 3 === 2 ? 0.08 : 0, surf: 'timber' }, lines: Paint = k % 3 === 0 ? REDPAINT : { c: '#cbbd9a', v: 0.08, top: 0, surf: 'none' }, to = (p: Poly): Poly => xf(p, { s, p: at, r: [tilt, 0, 0] });
  const out: Prop = [part(to(loft([{ y: -0.56, rx: 0.13, rz: 0.1, z: 0.04 }, { y: -0.36, rx: 0.23, rz: 0.17, z: 0.05 }, { y: -0.02, rx: 0.33, rz: 0.2, z: 0.03 }, { y: 0.2, rx: 0.36, rz: 0.21, z: 0.04 }, { y: 0.42, rx: 0.25, rz: 0.13, z: 0 }], { n: d ? 6 : 12 })), base)];
  // Holes for eyes, slanting; a mouth full of teeth; horns; a crest of splinters.
  const lid = (e: number): Poly => { const p: number[] = [0, 0, 0.03], m = d ? 4 : 8, f: number[] = [], g: number[] = []; for (let i = 0; i < m; i++) { const a = (i / m) * TAU; p.push(Math.sin(a) * 0.105, Math.cos(a) * 0.052, 0); f.push(0, 1 + ((i + 1) % m), 1 + i); g.push(0); } return xf({ p, f, g }, { p: [e * 0.145, 0.1, 0.232], r: [0, e * 0.36, e * 0.42] }); };
  out.push(part(to(join(lid(-1), lid(1), xf(loft([{ y: -0.055, rx: 0.13, rz: 0.03 }, { y: 0.055, rx: 0.15, rz: 0.03 }], { n: d ? 4 : 8 }), { p: [0, -0.28, 0.205] }))), INK), part(to(join(...[-1, 1].map((e) => tusk([[e * 0.26, 0.2, 0], [e * 0.52, 0.24, 0.04], [e * 0.64, 0.5, 0.09], [e * 0.52, 0.8, 0.1]], 0.066, d)))), TOOTH)); if (d) return out;
  out.push(part(to(join(xf(block(0.075, 0.3, 0.09), { p: [0, 0, 0.25], r: [-0.12, 0, 0] }), ...[-1, 1].map((e) => xf(block(0.25, 0.055, 0.1), { p: [e * 0.15, 0.2, 0.24], r: [0, e * 0.36, e * 0.42] })))), base));
  out.push(part(to(join(...[-0.1, -0.05, 0, 0.05, 0.1].flatMap((x, i) => [cone([x, -0.225, 0.236], [x * 0.9, -0.29 - (i % 2) * 0.02, 0.25], 0.02, 4), cone([x, -0.335, 0.23], [x * 0.9, -0.28, 0.25], 0.017, 4)]))), TOOTH), part(to(join(...[-1, 1].map((e) => xf(block(0.045, 0.34, 0.02), { p: [e * 0.15, -0.12, 0.205], r: [0, e * 0.5, e * -0.1] })), xf(block(0.05, 0.2, 0.02), { p: [0, 0.33, 0.175], r: [-0.35, 0, 0] }))), lines));
  out.push(part(to(join(...Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.27, l = 0.86 - Math.abs(i - 3) * 0.05; return cone([Math.sin(a) * 0.2, 0.18 + Math.cos(a) * 0.12, -0.05], [Math.sin(a) * l, 0.05 + Math.cos(a) * l, -0.03], 0.045, 4); }))), TARRED)); return out;
}
/** `vhar_mask`: a post that leans over whoever stands in the middle of its ring, and looks at him. */
export function maskPost(v: number, d: Detail): Prop {
  const H = [4.4, 3.8, 4.8, 4.1][v]!, lean = 0.2, top = (k: number): V3 => [0, H * k, H * k * Math.tan(lean)], out: Prop = [...spike([0, -0.6, -0.12], top(1), 0.15, d, 7), ...mask([0, H * 0.71, H * 0.71 * Math.tan(lean) + 0.17], 1.32, v, d, lean)]; if (d) return out;
  const round = (k: number, deep: number): Poly => ring(top(k), 0.17, deep, 8, [lean, 0, 0]), r = mulberry32(v + 21); out.push(part(join(round(0.2, 0.26), round(0.27, 0.12), round(0.4, 0.2)), REDPAINT), part(join(round(0.12, 0.12), round(0.46, 0.12)), IRON), ...ribbons([0, H * 0.5, H * 0.5 * Math.tan(lean) + 0.14], 1, 3, d, v + 9));
  // Candles, burnt down to nothing, round the foot of it.
  out.push(part(join(...Array.from({ length: 6 }, () => { const a = r() * TAU, q = 0.4 + r() * 0.35, h = 0.1 + r() * 0.2; return xf(loft([{ y: 0, r: 0.07 }, { y: h, r: 0.045 }], { n: 5 }), { p: [Math.sin(a) * q, 0, Math.cos(a) * q] }); })), { c: '#b3a17c', v: 0.1, top: 0.1, surf: 'none' })); return out;
}
/** `vhar_shackles`: iron, a ring, and nobody in it. */
export function shackles(v: number, d: Detail): Prop {
  const H = [2.2, 2.7][v]!, out: Prop = [...spike([0, -0.6, 0], [0.05, H, 0], 0.17, d, 7)]; if (d) return out;
  out.push(part(join(ring([0.02, H * 0.62, 0], 0.19, 0.16, 8), ring([0.01, H * 0.2, 0], 0.2, 0.12, 8), hoop([0, H * 0.62, 0.22], 0.1, 0.025, 8, [Math.PI / 2, 0, 0]), ...[-1, 1].flatMap((s) => [chain([0, H * 0.58, 0.24], [s * 0.55, 0.12, 0.7 + s * 0.1], 0.05, 0.2), hoop([s * 0.62, 0.07, 0.8 + s * 0.1], 0.11, 0.024, 8)])), IRON), part(loft([{ y: 0, r: 0.75 }, { y: 0.025, r: 0.6 }], { n: 9 }), STAIN)); return out;
}
/** `vhar_streamers`: over a lane from pole to pole, higher than a rider: teeth, bells, scraps of red. One walks under it. */
export function streamers(v: number, d: Detail): Prop {
  const X = 5.4, H = 5.6, s = v ? 0.7 : 0.45, a: V3 = [-X - 0.08, H - 0.5, 0], b: V3 = [X + 0.1, H - 0.25, 0], out: Prop = [...spike([-X, -0.6, 0], [-X - 0.12, H, 0], 0.13, d, 6), ...spike([X, -0.6, 0], [X + 0.14, H + 0.3, 0], 0.13, d, 6), ...teeth(a, b, s, 22, 0.28, d)];
  for (const [i, t] of [0.12, 0.27, 0.42, 0.58, 0.73, 0.88].entries()) if (!d || i % 2 === 0) out.push(...banner({ at: [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * t * (1 - t) * s, 0], w: 0.42, l: 0.9 + (i % 3) * 0.35, seed: i + v * 9 + 60, wind: 0.16, sign: false }, 1)); if (!d) out.push(part(join(...[-1, 1].map((e) => ring([e * X, 1.4, 0], 0.145, 0.4, 7))), REDPAINT)); return out;
}
/** `vhar_cages`: a beam between two pairs of trunks, and what hangs from it. Nobody is in them; one door stands open. */
export function cages(v: number, d: Detail): Prop {
  const X = 3.7, H = 5.1, n = 3, out: Prop = [], bars: Poly[] = [], floor: Poly[] = []; for (const s of [-1, 1]) for (const e of [-1, 1]) out.push(...spike([s * X + s * 0.15, -0.6, e * 0.95], [s * X - s * 0.05, H + 0.55, -e * 0.16], 0.14, d, 6));
  out.push(part(tube([[-X - 0.9, H, 0], [X + 0.9, H + 0.08, 0]], [0.16, 0.14], d ? 4 : 8), TARRED), part(join(...[-1, 1].map((s) => tusk([[s * (X + 0.8), H, 0], [s * (X + 1.15), H + 0.08, 0], [s * (X + 1.3), H + 0.55, 0.05], [s * (X + 1.05), H + 1, 0.08]], 0.13, d))), TOOTH));
  for (let i = 0; i < n; i++) {
    const x = (i - 1) * 2.15, y = 1.05 + ((i * 7 + v * 3) % 3) * 0.32, h = 2.25, r = 0.62, m = d ? 5 : 9, open = (i + v) % 3 === 1;
    for (let k = 0; k < m; k++) { const a = (k / m) * TAU + 0.2; if (open && !d && Math.cos(a) > 0.75) continue; const q = (w: number, t: number): V3 => [x + Math.sin(a) * r * w, y + h * t, Math.cos(a) * r * w]; bars.push(tube([q(0.92, 0.02), q(1.12, 0.4), q(0.9, 0.78), [x, y + h, 0]], [0.03], 3)); if (!d && k % 3 === 0) bars.push(cone(q(1.08, 0.3), q(1.5, 0.26), 0.028, 4)); }
    if (!d) { bars.push(hoop([x, y + h * 0.28, 0], r * 1.09, 0.032, 12), hoop([x, y + h * 0.62, 0], r * 1.04, 0.032, 12)); if (open) bars.push(...[0, 1, 2].map((k) => tube([[x + 0.42, y + 0.1, 0.62 + k * 0.17], [x + 0.46, y + h * 0.42, 0.7 + k * 0.17], [x + 0.4, y + h * 0.7, 0.58 + k * 0.14]], [0.028], 3)), tube([[x + 0.45, y + h * 0.28, 0.6], [x + 0.45, y + h * 0.28, 1.06]], [0.03], 3)); }
    bars.push(d ? tube([[x, y + h, 0], [x, H, 0]], [0.04], 3) : chain([x, y + h, 0], [x, H - 0.1, 0], 0, 0.2)); floor.push(xf(loft([{ y: 0, r: r * 0.9 }, { y: 0.08, r: r * 0.95 }], { n: d ? 5 : 10 }), { p: [x, y, 0] }));
  }
  out.push(part(join(...bars), IRON), part(join(...floor), PLANK)); if (d) return out;
  out.push(part(join(...[0, 1, 2].map((i) => xf(loft([{ y: 0, r: 0.6 }, { y: 0.02, r: 0.45 }], { n: 8 }), { p: [(i - 1) * 2.15, 0.01, 0.05] }))), STAIN), part(join(...[-1, 1].map((s) => ring([s * X, H, 0], 0.2, 0.36, 8, [0, 0, Math.PI / 2]))), CORD), ...ribbons([-X, H - 0.1, 0.1], 1.3, 3, d, v), ...ribbons([X, H - 0.1, 0.1], 1.1, 2, d, v + 3)); return out;
}
/** `vhar_tusk`: one, by a road or at a corner. */
export function loneTusk(v: number, d: Detail): Prop { const H = [4.6, 5.8][v]!, s = v ? 1 : -1; return [...greatTusk(0, 0, H, s, d, v), ...(d ? [] : ribbons([s * H * 0.115, H * 0.52, 0.2], 1.2, 3, d, v))]; }
/** `vhar_altar`: one stone on two others, dark on top, channels down its front, chains with nobody in them. A fire on either side. */
export function altar(v: number, d: Detail): Prop {
  const out: Prop = [part(join(block(4.5, 0.75, 2.8, { y0: -0.45 }), block(3.5, 0.32, 2.05, { y0: 0.3 }), block(1.9, 0.5, 1.1, { y0: 0.6 }), block(2.95, 0.36, 1.5, { y0: 1.08, tx: 1.04 })), BLACKSTONE), part(join(block(2.5, 0.03, 1.1, { y0: 1.44 }), ...(d ? [] : [-1, 1].flatMap((s) => [xf(block(0.2, 0.86, 0.03, { y0: 0.6 }), { p: [s * 0.85, 0, 0.79] }), xf(block(0.2, 0.03, 0.5, { y0: 0.61 }), { p: [s * 0.85, 0, 1.0] }), xf(block(0.2, 0.33, 0.03, { y0: 0.3 }), { p: [s * 0.85, 0, 1.04] }), xf(block(0.22, 0.03, 0.42, { y0: 0.3 }), { p: [s * 0.85, 0, 1.24] })]))), STAIN)];
  for (const s of [-1, 1]) out.push(...greatTusk(s * 2.35, -0.85, 3.6 + v * 0.5, s, d, v + s + 3), ...basket([s * 1.85, 0.3, 0.95], 0.4, d, s + 4)); if (d) return out;
  out.push(part(join(...[-1, 1].flatMap((s) => [-0.4, 0.4].flatMap((z) => [chain([s * 1.35, 1.42, z * 0.75], [s * 1.72, 0.7, z], 0.04, 0.17), hoop([s * 1.74, 0.62, z], 0.11, 0.025, 8, [0.4, 0, 0])]))), IRON)); return out;
}
/** `vhar_spikes`: not a wall to hold but one to be looked at: trunks that lean out over whoever comes, iron through them, a face. */
export function spikes(v: number, d: Detail): Prop {
  const r = mulberry32(v + 311), n = d ? 5 : 9, out: Prop = [], trunks: Poly[] = [], tips: Poly[] = [];
  for (let i = 0; i < n; i++) { const x = -2.5 + ((i + 0.5) * 5) / n, h = 3.4 + r() * 1.1 + (i % 3 === v ? 0.8 : 0), w = (2.7 / n) * (0.86 + r() * 0.2), lean = 0.12 + r() * 0.12, m: V3 = [x + (r() - 0.5) * 0.12, h - w * 3.4, -0.3 + lean * h]; trunks.push(tube([[x, -0.7, -0.3], m], [w, w * 0.88], d ? 4 : 7)); tips.push(tube([m, [m[0], h, m[2] + lean * w * 3.6]], [w * 0.88, 0.01], d ? 4 : 7)); }
  out.push(part(join(...trunks, tube([[-2.55, 1.5, 0.28], [2.55, 1.45, 0.3]], [0.1], d ? 4 : 6)), TARRED), part(join(...tips), HEART)); if (d) return out;
  out.push(part(join(...Array.from({ length: 6 }, (_, i) => { const x = -2.2 + i * 0.88, y = 1.5 + (i % 2) * 0.05; return cone([x, y, 0.3], [x + (r() - 0.5) * 0.2, y + 0.3, 1.25], 0.055, 5); }), ...[-1.6, 0, 1.6].map((x) => ring([x, 1.47, 0.29], 0.125, 0.12, 6, [0, 0, Math.PI / 2]))), IRON));
  out.push(...(v === 1 ? banner({ at: [0.3, 2.9, 0.5], w: 1.1, l: 2.2, seed: 77, wind: 0.04, flat: true }, d) : mask([v ? 1.2 : -0.6, 2.35, 0.55], 1.05, v, d, 0.16))); return out;
}
/** `vhar_drum`: as high as a house, on a stage; the club lies on it. The skin shows their sign, worn thin where it is struck. Struck from +z. */
export function greatDrum(_v: number, d: Detail): Prop {
  const Y = 3.55, R = 2.05, L = 1.05, n = d ? 9 : 22, z = -0.55 + L + 0.07, T = d ? 6 : 13, lying = (p: Poly): Poly => xf(p, { r: [Math.PI / 2, 0, 0], p: [0, Y, -0.55] });
  const out: Prop = [part(join(block(6.4, 0.24, 4.4, { y0: 0.86 }), ...([[-2.8, 1.8], [2.8, 1.8], [-2.8, -1.8], [2.8, -1.8], [0, 1.9]] as const).map(([x, w]) => tube([[x * 1.04, -0.6, w * 1.05], [x, 0.9, w]], [0.2, 0.17], d ? 4 : 7))), PLANK), part(lying(loft([{ y: -L, r: R * 0.88 }, { y: 0, r: R }, { y: L * 0.94, r: R * 0.93 }], { n, capTop: false })), { c: (f) => (f.g % 4 === 1 ? '#5c1812' : f.g % 7 === 2 ? '#2f1f17' : '#46160f'), v: 0.1, top: 0.12, surf: 'timber' }), part(lying(loft([{ y: L * 0.8, r: R * 0.965 }, { y: L, r: R * 0.94 }, { y: L + 0.05, r: R * 0.86 }], { n })), { c: (f) => (f.nz > 0.8 ? '#c2ac80' : '#8a6f47'), v: 0.06, top: 0.05, surf: 'cloth' })];
  out.push(part(join(...Array.from({ length: T }, (_, i): Poly => { const a = ((i + 0.5) / T - 0.5) * 5.1, h = 5.1 / T / 2, q = (b: number, k: number): number[] => [Math.sin(b) * k * R, Y + Math.cos(b) * k * R, z]; return { p: [...q(a - h, 0.72), ...q(a, 0.4), ...q(a + h, 0.72)], f: [0, 1, 2], g: [0] }; })), REDPAINT));
  for (const s of [-1, 1]) out.push(part(join(...[0.55, -1.7].map((w) => tube([[s * 2.1, 1.0, w], [s * 1.75, 3.2, -0.55]], [0.17, 0.14], d ? 4 : 6))), TARRED), ...greatTusk(s * 3.0, 0.9, 5.4, s, d, s + 5), ...basket([s * 2.7, 1.1, 1.75], 0.46, d, s + 7)); if (d) return out;
  out.push(part(join(...Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU, x = Math.sin(a) * R, y = Math.cos(a) * R; return cone([x * 0.95, Y + y * 0.95, z - 0.2], [x * 1.14, Y + y * 1.14, z - 0.02], 0.055, 4); })), TOOTH), part(join(...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU, b = ((i + 0.5) / 16) * TAU; return tube([[Math.sin(a) * R * 0.98, Y + Math.cos(a) * R * 0.98, z - 0.34], [Math.sin(b) * R * 1.01, Y + Math.cos(b) * R * 1.01, -0.6], [Math.sin(a) * R * 0.92, Y + Math.cos(a) * R * 0.92, -1.5]], [0.032], 3); })), CORD));
  out.push(part(tube([[0.7, 1.2, 1.35], [2.0, 1.24, 1.75]], [0.07, 0.09], 6), HEART), part(xf(loft([{ y: -0.28, r: 0.14 }, { y: 0, r: 0.25 }, { y: 0.28, r: 0.14 }], { n: 8 }), { p: [0.62, 1.28, 1.32], r: [0, 0, 1.4] }), { c: '#6a543a', v: 0.1, surf: 'cloth' })); return out;
}
/** `vhar_tusk_gate` (0), `vhar_great_tusk_gate` (1): two tusks, a trunk across, their cloth in the middle of it; the large one for a town. Wagons go through. */
export function tuskGate(size: 0 | 1, d: Detail): Prop {
  const O = size ? 4.2 : 3.1, H = size ? 14.5 : 8.2, X = O + H * 0.075, y = H * (size ? 0.6 : 0.66), Z = 0.32 + size * 0.2, t = H * 0.018, W = X + H * 0.16, out: Prop = [];
  for (const s of [-1, 1]) { const bx = s * (X + H * 0.04), by = y - H * 0.2; out.push(...greatTusk(s * X, 0, H, s, d, s + 2), ...(size ? greatTusk(s * (X + 1.1), -1.9, H * 0.72, s, d, s + 6) : []), ...basket([bx, by, Z], size ? 0.85 : 0.52, d, s + 3)); if (!d) out.push(part(chain([bx, y, Z], [bx, by + 0.5, Z], 0, 0.22), IRON)); }
  out.push(part(tube([[-W, y - 0.05, Z], [W, y + 0.08, Z]], [t, t], d ? 4 : 8), TARRED), part(join(...[-1, 1].map((s) => tusk([[s * W * 0.98, y, Z], [s * W * 1.07, y + 0.05, Z], [s * W * 1.12, y + H * 0.05, Z], [s * W * 1.06, y + H * 0.1, Z]], t * 1.1, d))), TOOTH), ...banner({ at: [0, y - 0.04, Z + 0.04], w: size ? 2.5 : 1.4, l: size ? 3.6 : 1.75, seed: 21 + size, wind: 0.05 }, d), ...mask([0, y + (size ? 1.25 : 0.72), Z + 0.12], size ? 2.6 : 1.5, size ? 2 : 0, d, 0.12)); if (d) return out;
  for (const s of [-1, 1]) out.push(...teeth([s * (O - 0.1), y - 0.1, Z], [s * (size ? 1.5 : 0.85), y - 0.08, Z], 0.4, 10, size ? 0.42 : 0.28, d), part(join(...[-1, 0, 1].map((i) => ring([s * (X + H * 0.112), y + 0.02 + i * t * 0.9, Z * 0.5], H * 0.066, t * 0.5, 9, [0.12, 0, s * 0.1]))), CORD), ...ribbons([s * W * 0.94, y, Z], H * 0.16, 3, d, s + 5)); return out;
}
/** `vhar_firetower`: wider above than below, as if it were about to fall on somebody: tarred trunks, a crown of spikes, and the fire that the next place answers. */
export function firetower(v: number, d: Detail): Prop {
  const r = mulberry32(v + 91), Y = 9.6, n = d ? 6 : 11, out: Prop = [], trunks: Poly[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.1, q = (k: number, y: number): V3 => [Math.sin(a) * k, y, Math.cos(a) * k]; trunks.push(tube([q(2.0, -1.0), q(1.72, 3.6), q(1.9, 7.0), q(2.5, Y + 0.3)], [0.52, 0.46, 0.44, 0.38].map((w) => w * (d ? 1.7 : 1)), d ? 4 : 7)); if (i % (d ? 3 : 2) === 0) out.push(...spike(q(2.45, Y), q(3.05, Y + 2.8 + r() * 1.3), 0.16, d, 5)); }
  out.push(part(join(...trunks), TARRED), part(loft([{ y: Y - 0.1, r: 2.55 }, { y: Y + 0.16, r: 2.7 }], { n: d ? 6 : 12 }), PLANK), ...basket([0, Y + 1.5, 0], 1.5, d, v + 2), part(tube([[0, Y, 0], [0, Y + 1.6, 0]], [0.2, 0.26], d ? 4 : 7), IRON), ...banner({ at: [0, Y - 0.25, 2.62], w: 2.0, l: 6.0, seed: v + 30, wind: 0.02, flat: true }, d)); if (d) return out;
  out.push(part(join(...[2.2, 5.6, 8.8].map((y, i) => loft([{ y: y - 0.17, r: [2.36, 2.22, 2.72][i]! }, { y: y + 0.17, r: [2.33, 2.26, 2.8][i]! }], { n: 14, capTop: false, capBot: false })), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU + 0.26, k = i % 2 ? 2.3 : 2.7, y = i % 2 ? 5.6 : 8.8; return cone([Math.sin(a) * k, y, Math.cos(a) * k], [Math.sin(a) * (k + 0.75), y + 0.25, Math.cos(a) * (k + 0.75)], 0.085, 5); })), IRON));
  out.push(part(join(...[0.8, 2.35, 3.9, 5.5].map((a) => tusk([[Math.sin(a) * 2.5, Y - 0.3, Math.cos(a) * 2.5], [Math.sin(a) * 3.4, Y - 0.2, Math.cos(a) * 3.4], [Math.sin(a) * 3.9, Y + 0.6, Math.cos(a) * 3.9], [Math.sin(a) * 3.6, Y + 1.6, Math.cos(a) * 3.6]], 0.22, d))), TUSK), ...mask([0, Y + 0.75, 2.75], 1.7, v ? 2 : 0, d, -0.05), ...hides(r, 7, 1, (u, t, off) => { const a = u * TAU, k = lerp(2.35, 2.55, t) + 0.25 + off; return [Math.sin(a) * k, lerp(7.0, 8.4, t), Math.cos(a) * k]; }, [0, 7.6, 0], d, 2)); return out;
}
