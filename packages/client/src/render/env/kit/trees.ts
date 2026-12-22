import { mulberry32, type Rng } from '@frontier/shared';
import { card, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { Detail } from './carpentry.ts';
import { vine } from './curve.ts';
import { part, type Prop } from './prop.ts';

/**
 * Everything that has bark. A tree is grown, not assembled: a trunk that has been leaning into the
 * same wind for a hundred years, limbs that leave it where they found light, and leaves in sprays
 * at their ends. Those are cards round a dark heart, so a crown has a torn edge against the sky and
 * never the outline of the shape it was built on.
 */
const TAU = Math.PI * 2;
const along = (a: V3, d: V3, k: number): V3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];

/** Dark, middle and light of a foliage. */
export type Leaves = readonly [string, string, string];
export const OAK: Leaves = ['#36402a', '#5a6e41', '#7d8a50'], AUTUMN: Leaves = ['#4a3426', '#83583a', '#a5804e'], NEEDLES: Leaves = ['#263330', '#435648', '#64765c'], SICKLY: Leaves = ['#45432e', '#716a43', '#968a58'];
const BARK = '#4d4034', BARK_DARK = '#372e29';

interface Clump { at: V3; r: number; flat: number }

/** Leaves of one clump: many small sprays at every angle, darker underneath, over a heart that only stops the sky from showing through. */
function leafage(r: Rng, c: Clump, middle: V3, leaf: Leaves, d: Detail, sway: Paint['sway'], thin = 1): Prop {
  const size = c.r * (d ? 1.05 : 0.8), n = Math.max(4, Math.round((d ? 13 : 27) * thin)), ry = c.r * c.flat, kind = thin < 0.6 ? 'twigs' : 'broadleaf', out: Prop = [], tones: Poly[] = [0, 1, 2].map(() => ({ p: [], f: [], g: [], uv: [], crease: 0 }));
  if (thin > 0.85 && !d) out.push(part(xf(rock(r, c.r * 0.5, { detail: 0, cuts: 0, rough: 0.14, squash: [1, c.flat, 1] }), { p: c.at }), { c: leaf[1], v: 0.02, top: 0.08, sway, round: middle, surf: 'leaf' }));
  const turn = r() * TAU;
  for (let i = 0; i < n; i++) {
    const y = 1 - (1.8 * (i + 0.5)) / n, q = Math.sqrt(Math.max(0, 1 - y * y)), a = turn + i * 2.39996 + r() * 0.7, k = 0.5 + r() * 0.42, X = Math.sin(a) * q, Z = Math.cos(a) * q, s = size * (0.7 + r() * 0.6);
    // Tilted every way, so that none of them ever faces the eye as one flat leaf.
    const up: V3 = [X + (r() - 0.5) * 1.5, y * 0.7 + (r() - 0.35) * 1.1, Z + (r() - 0.5) * 1.5], face: V3 = [r() - 0.5, (r() - 0.5) * 1.2, r() - 0.5], light = y + (r() - 0.5) * 0.8;
    card(kind, [c.at[0] + X * c.r * k, c.at[1] + y * ry * k - s * 0.18, c.at[2] + Z * c.r * k], up, face, s, s, tones[light > 0.35 ? 2 : light > -0.45 ? 1 : 0]);
  }
  tones.forEach((t, i) => { if (t.f.length) out.push(part(t, { c: i === 0 ? leaf[1] : leaf[i as 1]!, v: i === 0 ? 0.08 : 0.2, top: 0, sway, round: middle })); });
  return out;
}

export interface Growth {
  h: number; trunk: number; leaf: Leaves;
  /** How many limbs, where along the trunk they leave it, how far they reach as a share of the height. */
  limbs: number; from: number; reach: number;
  /** Size of a clump of leaves as a share of the height. */
  clump: number; flat?: number;
  /** Share of limbs that are dead. */
  bare?: number;
  /** How crooked, 0..1. */
  gnarl?: number;
  bark?: Paint['c'];
  /** 1 thick, 0.4 one can see through it. */
  thin?: number;
}

/** One tree. The near version has twigs and roots; the far one keeps trunk, limbs and the torn outline. */
export function grow(o: Growth, seed: number, d: Detail): Prop {
  const r = mulberry32(seed), { h } = o, gnarl = o.gnarl ?? 0.5, wood: Poly[] = [], out: Prop = [], sway = (_x: number, y: number) => Math.max(0, y - h * 0.4) * 0.016;
  const lean: V3 = [(r() - 0.5) * 0.5 * gnarl, 0, (r() - 0.5) * 0.5 * gnarl], N = d ? 3 : 6, path: V3[] = [[0, -0.3, 0]], rad = [o.trunk * 1.9];
  for (let i = 1; i <= N; i++) {
    const t = i / N, w = gnarl * 0.055 * h * Math.sin(t * Math.PI);
    path.push([lean[0] * t * h * 0.22 + (r() - 0.5) * w, h * 0.72 * t, lean[2] * t * h * 0.22 + (r() - 0.5) * w]); rad.push(o.trunk * (i === 1 && !d ? 1.12 : 1 - 0.72 * t));
  }
  if (!d) path.splice(1, 0, [path[1]![0] * 0.2, h * 0.03, path[1]![2] * 0.2]), rad.splice(1, 0, o.trunk * 1.45);
  wood.push(tube(path, rad, d ? 5 : 9));
  if (!d) for (let i = 0; i < 5; i++) { const a = i * 1.27 + r() * 0.6, k = o.trunk * (2 + r() * 1.1), X = Math.sin(a), Z = Math.cos(a); wood.push(tube([[X * o.trunk * 0.7, h * 0.055, Z * o.trunk * 0.7], [X * k * 0.62, 0.1, Z * k * 0.62], [X * k, -0.12, Z * k]], [o.trunk * 0.46, o.trunk * 0.3, 0.02], 5)); }
  const on = (t: number): V3 => { const q = Math.min(path.length - 1.001, t * (path.length - 1)), i = Math.floor(q), a = path[i]!, b = path[i + 1]!, k = q - i; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  const clumps: Clump[] = [], spin = r() * TAU;
  for (let i = 0; i < o.limbs; i++) {
    const t = o.from + ((1 - o.from) * i) / Math.max(1, o.limbs - 1), top = i === o.limbs - 1, dead = r() < (o.bare ?? 0), a = spin + i * 2.4 + (r() - 0.5) * 0.7, L = h * o.reach * (top ? 0.45 : 1.15 - 0.5 * t) * (0.8 + r() * 0.4), X = Math.sin(a), Z = Math.cos(a), s = on(t), rise = top ? 1.1 : 0.42 + r() * 0.5;
    // From afar a crown hides its own limbs; only the bare ones are drawn.
    const seen = !d || dead || top || i < 2;
    const k1 = 0.42 + r() * 0.16, bend = gnarl * L * 0.3 * (r() - 0.5), m: V3 = [s[0] + X * L * k1 + Z * bend, s[1] + L * rise * 0.34, s[2] + Z * L * k1 - X * bend], e: V3 = [s[0] + X * L * 0.92, s[1] + L * rise * 0.85, s[2] + Z * L * 0.92], thick = o.trunk * (0.56 - 0.3 * t);
    if (seen) wood.push(tube(d ? [s, m, e] : [s, m, along(m, [e[0] - m[0], (e[1] - m[1]) * 0.7, e[2] - m[2]], 0.6), e], d ? [thick, thick * 0.6, 0.02] : [thick, thick * 0.72, thick * 0.42, 0.025], d ? 3 : 6));
    if (!d || dead) for (let j = 0; j < (d ? 1 : dead ? 3 : 2); j++) { const b = a + (j % 2 ? 1 : -1) * (0.7 + r() * 0.5), l = L * (0.32 + r() * 0.24), base = along(m, [e[0] - m[0], e[1] - m[1], e[2] - m[2]], 0.15 + j * 0.3); wood.push(tube([base, [base[0] + Math.sin(b) * l * 0.6, base[1] + l * 0.34, base[2] + Math.cos(b) * l * 0.6], [base[0] + Math.sin(b + 0.4) * l, base[1] + l * (0.5 + r() * 0.5), base[2] + Math.cos(b + 0.4) * l]], [thick * 0.42, thick * 0.24, 0.008], d ? 3 : 4)); }
    if (!dead && (!d || i % 2 === o.limbs % 2 || top)) clumps.push({ at: [e[0], e[1] + h * o.clump * 0.25, e[2]], r: h * o.clump * (d ? 1.3 : 1) * (0.8 + r() * 0.4), flat: o.flat ?? 0.72 });
  }
  out.push(part(join(...wood), { c: o.bark ?? BARK, v: 0.05, top: 0.12, fade: [0, h * 0.35, 0.62], surf: 'bark' }));
  const middle: V3 = [lean[0] * h * 0.15, h * 0.52, lean[2] * h * 0.15];
  for (const c of clumps) out.push(...leafage(r, c, middle, o.leaf, d, sway, o.thin ?? 1));
  return out;
}

/** The common broadleaf of the frontier and the Proving Field. */
export const tree = (h: number, seed: number, leaf: Leaves = OAK, trunkR = 0.34, d: Detail = 0): Prop => grow({ h, trunk: trunkR, leaf, limbs: 5, from: 0.52, reach: 0.3, clump: 0.23, gnarl: 0.6 }, seed, d);

/** Old oak: short, thick, wider than it is tall. Every third one is dying back. */
export const oak = (v: number, d: Detail): Prop => grow({ h: 8, trunk: 0.56, leaf: v === 1 ? AUTUMN : OAK, limbs: v === 2 ? 7 : 7, from: 0.4, reach: 0.44, clump: 0.2, flat: 0.62, gnarl: 1, bare: v === 2 ? 0.55 : 0.12 }, 140 + v * 7, d);
/** Birch: pale, thin and ragged, with more twig than leaf. */
export const birch = (v: number, d: Detail): Prop => grow({ h: 6.8, trunk: 0.17, leaf: v === 2 ? AUTUMN : SICKLY, limbs: 6, from: 0.42, reach: 0.22, clump: 0.16, flat: 0.95, gnarl: 0.45, bare: 0.3, thin: 0.7, bark: (f) => (f.g % 9 === 4 || f.y < 0.5 ? '#3c3936' : '#a5a196') }, 170 + v * 7, d);

/** Conifer: whorls of hanging boughs round a mast, gaps where the wind has been. */
export function pine(h: number, seed: number, leaf: Leaves = NEEDLES, d: Detail = 0, bare = 0.12): Prop {
  const r = mulberry32(seed), N = d ? 4 : 9, sway = (_x: number, y: number) => y * 0.006, inner: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, light: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, dark: Poly[] = [], snags: Poly[] = [], lean = (r() - 0.5) * 0.05 * h;
  const mast = tube([[0, -0.4, 0], [0, h * 0.06, 0], [lean * 0.4, h * 0.5, 0], [lean, h * 0.97, 0]], [h * 0.05, h * 0.032, h * 0.02, 0.01], d ? 5 : 8);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), y = h * (0.2 + 0.72 * t), R = h * (0.27 - 0.21 * t) * (0.86 + r() * 0.28), x = lean * t, n = d ? 4 : Math.round(8 - 3 * t);
    // A dark skirt inside, so that no sky shows through the middle.
    dark.push(xf(loft([{ y: -R * 0.42, r: R * (0.5 - bare * 0.6) }, { y: R * 0.7, r: R * 0.06 }], { n: d ? 5 : 8, capTop: false, capBot: false, phase: r() }), { p: [x, y, 0] }));
    for (let k = 0; k < n; k++) {
      const a = ((k + (r() - 0.5) * 0.6) / n) * TAU + i * 0.9, L = R * (0.95 + r() * 0.5), X = Math.sin(a), Z = Math.cos(a), y0 = y + R * 0.36, sag = 0.34 + r() * 0.34;
      if (r() < bare * (1.4 - t)) { if (!d) snags.push(tube([[x, y0, 0], [x + X * L * 0.6, y0 - L * 0.1, Z * L * 0.6]], [0.035, 0.006], 4)); continue; }
      // The bough hangs outward and down; its flat side looks at the sky.
      card('conifer', [x + X * L * 0.06, y0, Z * L * 0.06], [X, -sag, Z], [X * sag, 1, Z * sag], L * (d ? 1.6 : 0.95), L * (d ? 1.12 : 1), k % 2 ? light : inner);
    }
  }
  card('conifer', [lean, h * 0.86, 0], [0, 1, 0], [1, 0, 0.3], h * 0.1, h * 0.17, light); card('conifer', [lean, h * 0.86, 0], [0, 1, 0], [-0.3, 0, 1], h * 0.1, h * 0.17, light);
  const round: V3 = [0, h * 0.3, 0];
  return [
    part(join(mast, ...snags), { c: BARK_DARK, v: 0.05, fade: [0, h * 0.2, 0.7], surf: 'bark' }), part(join(...dark), { c: leaf[0], v: 0.05, top: 0.05, sway, surf: 'leaf' }),
    part(light, { c: leaf[2], v: 0.16, top: 0, sway, round }), part(inner, { c: leaf[1], v: 0.14, top: 0, sway, round }),
  ];
}

/** Willow: a broken stump of a trunk under a curtain that reaches the ground. */
export function willow(v: number, d: Detail): Prop {
  const r = mulberry32(190 + v * 7), h = 6.2, out = grow({ h, trunk: 0.46, leaf: SICKLY, limbs: 5, from: 0.55, reach: 0.34, clump: 0.17, flat: 0.6, gnarl: 1, bare: v === 2 ? 0.4 : 0 }, 190 + v * 7, d), strands: Poly[] = [], n = d ? 12 : 40;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, q = 1.2 + r() * 1.5, X = Math.sin(a), Z = Math.cos(a), y = h * (0.86 - 0.055 * q * q * 0.6), L = 1.5 + r() * 2.2, w = (d ? 0.3 : 0.13) * (0.7 + r() * 0.6), p: number[] = [], f: number[] = [], g: number[] = [];
    for (let k = 0; k <= 3; k++) { const t = k / 3, o = q + 0.32 * Math.sin(t * 2.2), ww = w * (1 - 0.72 * t); p.push(X * o - Z * ww, y - L * t, Z * o + X * ww, X * o + Z * ww, y - L * t, Z * o - X * ww); }
    for (let k = 0; k < 3; k++) { const j = k * 2; f.push(j, j + 2, j + 1, j + 1, j + 2, j + 3, j, j + 1, j + 2, j + 1, j + 3, j + 2); g.push(0, 0, 1, 1); }
    strands.push({ p, f, g });
  }
  out.push(part(join(...strands), { c: (f) => (f.y > 3.6 ? '#6d6a40' : '#54573a'), v: 0.12, top: 0, sway: (_x, y) => Math.max(0, 5.6 - y) * 0.05, round: [0, 2, 0], surf: 'leaf' }));
  return out;
}

/** A pine the spiders have moved into: half its needles gone, silk from bough to bough and down to the ground. */
export function webtree(v: number, d: Detail): Prop {
  const h = 8.2, r = mulberry32(210 + v * 5), out = pine(h, 210 + v * 5, ['#262e34', '#3a474c', '#566468'], d, 0.42), silk: Poly[] = [];
  for (let i = 0; i < (d ? 3 : 7); i++) {
    const a = i * 1.9 + v + r() * 0.6, y = 1.7 + r() * 3.8, R = 1.95 - y * 0.18, b = a + 0.8 + r() * 0.6, p: V3 = [Math.sin(a) * R, y, Math.cos(a) * R], q: V3 = [Math.sin(b) * R, y + (r() - 0.4) * 0.8, Math.cos(b) * R];
    // Old silk sags from bough to bough in loops, one under the other, and drips.
    for (let k = 0; k < (d ? 1 : 3); k++) { const sag = 0.35 + k * 0.32 + r() * 0.2; silk.push(vine([p, [(p[0] + q[0]) * 0.52, Math.min(p[1], q[1]) - sag, (p[2] + q[2]) * 0.52], q], [d ? 0.03 : 0.012, d ? 0.05 : 0.02 + k * 0.008, d ? 0.03 : 0.012], 3, d ? 2 : 3)); }
    if (!d) silk.push(tube([p, [p[0] * 1.1, y * 0.45, p[2] * 1.1], [p[0] * 1.22, 0, p[2] * 1.22]], [0.01, 0.006, 0.012], 3), tube([q, [q[0], q[1] - 1.0 - r() * 1.4, q[2]]], [0.03, 0.003], 3));
  }
  out.push(part(join(...silk), { c: '#7d838e', glow: 0.14, v: 0.08, sway: (_x, y) => Math.max(0, y) * 0.006, surf: 'none' }));
  return out;
}

/** Dead snag: twisting trunk, clawing branches. */
export function deadTree(h: number, seed: number, trunkR = 0.32, d: Detail = 0): Prop {
  return grow({ h: h * 1.12, trunk: trunkR, leaf: OAK, limbs: d ? 5 : 8, from: 0.3, reach: 0.34, clump: 0.1, gnarl: 1.5, bare: 1, bark: '#3b3430' }, seed, d);
}

export function bush(r: number, seed: number, leaf: Leaves = OAK, d: Detail = 0): Prop {
  const rnd = mulberry32(seed), sway = (_x: number, y: number) => y * 0.03;
  return [0, 1, 2].flatMap((i) => leafage(rnd, { at: [Math.sin(i * 2.3) * r * 0.5, r * (0.46 - i * 0.07), Math.cos(i * 2.3) * r * 0.5], r: r * (0.72 - i * 0.12), flat: 0.8 }, [0, 0, 0], leaf, d, sway, 0.7));
}

// ── Trees on the horizon: an outline, a colour, and nothing else ──
const cards = (): Poly => ({ p: [], f: [], g: [], uv: [], crease: 0 });
const mast = (h: number, r: number): Prop[number] => part(tube([[0, -1, 0], [0.1, h * 0.5, 0], [0, h, 0.1]], [r * 1.5, r, r * 0.4], 3), { c: BARK_DARK, v: 0.05, surf: 'none' });

export function distantTree(leaf: Leaves, seed: number, bare: boolean): Prop {
  const r = mulberry32(seed), h = 7.4, low = cards(), high = cards();
  if (bare) {
    const limbs = [0, 1, 2, 3, 4].map((i) => { const a = i * 2.4 + r(), y = h * (0.32 + i * 0.1), l = 2.6 - i * 0.3, X = Math.sin(a), Z = Math.cos(a); return tube([[0, y, 0], [X * l * 0.6, y + l * 0.3, Z * l * 0.6], [X * l, y + l * 0.95, Z * l]], [0.15, 0.08, 0.01], 3); });
    return [mast(h * 0.85, 0.24), part(join(...limbs), { c: BARK_DARK, v: 0.05, surf: 'none' })];
  }
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + r(), up = i > 3, q = up ? 0.5 : 1.3; card('broadleaf', [Math.sin(a) * q, h * (up ? 0.5 : 0.3), Math.cos(a) * q], [Math.sin(a) * (up ? 0.25 : 0.7), 1, Math.cos(a) * (up ? 0.25 : 0.7)], [Math.cos(a) + r() - 0.5, 0.2, r() - 0.5 - Math.sin(a)], 4.1, 3.9, up ? high : low); }
  const round: V3 = [0, h * 0.35, 0];
  return [mast(h * 0.6, 0.3), part(low, { c: leaf[1], v: 0.12, top: 0, round }), part(high, { c: leaf[2], v: 0.14, top: 0, round })];
}
export function distantPine(leaf: Leaves, seed: number): Prop {
  const r = mulberry32(seed), h = 8.6, low = cards(), high = cards();
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const a = i * 0.9 + (k * TAU) / 3 + r() * 0.4, y = h * (0.32 + i * 0.19), L = 2.7 - i * 0.55, X = Math.sin(a), Z = Math.cos(a); card('conifer', [0, y, 0], [X, -0.55, Z], [X * 0.55, 1, Z * 0.55], L * 1.7, L, i > 1 ? high : low); }
  card('conifer', [0, h * 0.8, 0], [0, 1, 0], [1, 0, 0.4], 1.3, 2.0, high);
  const round: V3 = [0, h * 0.25, 0];
  return [mast(h * 0.85, 0.26), part(low, { c: leaf[1], v: 0.1, top: 0, round }), part(high, { c: leaf[2], v: 0.1, top: 0, round })];
}
