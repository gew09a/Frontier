import { mulberry32, type Rng } from '@frontier/shared';
import { card, finely, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { skin, type Detail } from './carpentry.ts';
import { vine } from './curve.ts';
import { byGrown, GROWS } from '../../materials/way.ts';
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
/** The woods of the low country are green still, and it is late in their year. */
export const BEECH: Leaves = ['#34452a', '#58743d', '#84984e'], RUSSET: Leaves = ['#4b3a26', '#7d6237', '#a68b4c'], HEMLOCK: Leaves = ['#22302c', '#3b5044', '#5a705a'];
const BARK = '#6b5a48', BARK_DARK = '#56473c';

/** Halfway from one colour to the other. */
const between = (a: string, b: string): string => `#${[1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) + parseInt(b.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('')}`;

interface Clump { at: V3; r: number; flat: number }

/** What one sees of leaves behind leaves. */
const deep = (c: string): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.8).toString(16).padStart(2, '0')).join('')}`;
/** The masses of a crown stand apart from each other. */
const LOBED = GROWS && byGrown(false, false, true);
/** Leaves of one clump: many small sprays at every angle, darker underneath, over a heart that only stops the sky from showing through. */
function leafage(r: Rng, c: Clump, middle: V3, leaf: Leaves, d: Detail, sway: Paint['sway'], thin = 1, old = false): Prop {
  // Painted: every mass of leaves has its own light on top and its own dark underneath. Otherwise a crown is one thing, and quiet.
  if (GROWS) { if (LOBED) middle = [middle[0] * 0.45 + c.at[0] * 0.55, middle[1] * 0.45 + (c.at[1] - c.r * 0.5) * 0.55, middle[2] * 0.45 + c.at[2] * 0.55]; leaf = LOBED ? [leaf[0], leaf[1], between(leaf[1], leaf[2])] : [between(leaf[0], leaf[1]), leaf[1], between(leaf[1], leaf[2])]; thin *= byGrown(1, 0.62, 1.05); }
  const size = c.r * (d ? 1.05 : 0.8) * (old ? 1.16 : 1), n = Math.max(4, Math.round((d ? 13 : 27) * thin)), ry = c.r * c.flat, kind = old ? 'canopy' : thin < 0.6 ? 'twigs' : 'broadleaf', out: Prop = [], tones: Poly[] = [0, 1, 2].map(() => ({ p: [], f: [], g: [], uv: [], crease: 0 }));
  // The dark inside: dense sprays of its own colour gone dark, never a body with an outline.
  if (GROWS && !d) { const dim: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }; for (let i = 0; i < 3; i++) { const a = i * 1.05 + r(), w = c.r * 1.25; card('canopy', [c.at[0], c.at[1] - w * c.flat * 0.5, c.at[2]], [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7], [Math.sin(a), 0, Math.cos(a)], w, w * c.flat, dim); } out.push(part(dim, { c: deep(leaf[0]), v: 0.05, top: 0, sway, round: middle })); }
  else if (thin > 0.85 && !d) out.push(part(xf(rock(r, c.r * 0.5, { detail: 0, cuts: 0, rough: 0.14, squash: [1, c.flat, 1] }), { p: c.at }), { c: leaf[1], v: 0.02, top: 0.08, sway, round: middle, surf: 'leaf' }));
  const turn = r() * TAU;
  for (let i = 0; i < n; i++) {
    const y = 1 - (1.8 * (i + 0.5)) / n, q = Math.sqrt(Math.max(0, 1 - y * y)), a = turn + i * 2.39996 + r() * 0.7, k = 0.5 + r() * 0.42, X = Math.sin(a) * q, Z = Math.cos(a) * q, s = size * (0.7 + r() * 0.6);
    // Tilted every way, so that none of them ever faces the eye as one flat leaf.
    const up: V3 = [X + (r() - 0.5) * 1.5, y * 0.7 + (r() - 0.35) * 1.1, Z + (r() - 0.5) * 1.5], face: V3 = [r() - 0.5, (r() - 0.5) * 1.2, r() - 0.5], light = y + (r() - 0.5) * (LOBED ? 0.35 : 0.8);
    card(kind, [c.at[0] + X * c.r * k, c.at[1] + y * ry * k - s * 0.18, c.at[2] + Z * c.r * k], up, face, s, s, tones[light > 0.35 ? 2 : light > -0.45 ? 1 : 0]);
  }
  tones.forEach((t, i) => { if (t.f.length) out.push(part(t, { c: i === 0 ? leaf[1] : leaf[i as 1]!, v: GROWS ? 0.07 : i === 0 ? 0.08 : 0.2, top: 0, sway, round: middle })); });
  return out;
}

/**
 * A trunk that has come out of the ground, not been set down on it: towards its foot it draws out into
 * ridges, and from every ridge a root goes on. Higher up it is as good as round, and never quite.
 */
function footed(path: readonly V3[], rad: readonly number[], trunk: number, feet: readonly (readonly [number, number])[]): Poly {
  const n = trunk > 0.7 ? 18 : trunk > 0.4 ? 15 : trunk > 0.16 ? 11 : 8, line: V3[] = [], thick: number[] = [];
  // Halfway between two heights once more, or a leaning trunk would be a row of drainpipes.
  path.forEach((p, i) => { const q = path[i + 1], a = path[i - 1], b = path[i + 2]; line.push(p); thick.push(rad[i]!); if (i < 2 || !q || !a || !b) return; const mid = (k: 0 | 1 | 2): number => (p[k] + q[k]) * 0.5625 - (a[k] + b[k]) * 0.0625; line.push([mid(0), (p[1] + q[1]) / 2, mid(2)]); thick.push((rad[i]! + rad[i + 1]!) / 2); });
  return skin(n, line.length - 1, (i, j) => {
    const a = ((i % n) / n) * TAU, c = line[j]!, y = Math.max(0, c[1]) / trunk, foot = Math.exp(-y / 1.1);
    let k = 1 + 0.035 * Math.sin(a * 2 + y * 0.5) + 0.03 * Math.sin(a * 3 - y * 0.35);
    // Grown, not turned: it swells where a limb once was, and one side is flatter than the other.
    if (GROWS) k += (0.055 * Math.sin(a * 2 + y * 1.35 + 1.1) + 0.045 * Math.sin(a * 3 - y * 0.9) + 0.03 * Math.sin(a * 5 + y * 2.3)) * Math.min(1, 0.35 + y * 0.2);
    for (const [at] of feet) { const o = Math.abs(((a - at + Math.PI * 7) % TAU) - Math.PI); k += foot * (0.42 * Math.exp(-((o / 0.3) ** 2)) - 0.07); }
    return [c[0] + Math.sin(a) * thick[j]! * k, c[1], c[2] + Math.cos(a) * thick[j]! * k];
  }, 75);
}
/** How far a trunk goes down: as much as the ground may fall away under one side of it. */
const DEEP = 1.7;
/** Out of the foot of the trunk, along the ground, under it, up once more where a stone was in the way, and gone. */
function root(trunk: number, a: number, k: number, i: number): Poly {
  const turn = (i % 2 ? 1 : -1) * (0.3 + 0.14 * (i % 3)), at = (q: number, y: number, t: number): V3 => { const w = a + turn * t * t; return [Math.sin(w) * q, y, Math.cos(w) * q]; }, w = trunk * (0.3 + 0.05 * (i % 3)), again = i % 3 === 1;
  const line = [at(trunk * 0.5, trunk * 0.86, 0), at(trunk * 1.38, trunk * 0.3, 0.12), at(k * 0.85, trunk * 0.03, 0.4), at(k * 1.2, -trunk * 0.1, 0.62), at(k * 1.55, again ? trunk * 0.03 : -trunk * 0.26, 0.82), at(k * 1.9, -trunk * 0.3, 1)], thick = [w * 1.1, w * 0.95, w * 0.62, w * 0.42, w * 0.3, 0.02];
  return again ? tube(line, thick, 7, 0.85) : tube(line.slice(0, 5), [...thick.slice(0, 4), 0.02], 7, 0.85);
}
/**
 * The earth that has gathered round a trunk: a low mound, highest against the bark and where a root goes through it, that runs out
 * in clods between the grass, with moss on it, a tuft or two and last year's leaves. It lies in the ground as it is, whatever the
 * slope, and more than 1 of `foot` says that it is earth: towards its rim it breaks up (toon.ts), so that it never has an edge.
 */
export function earth(trunk: number, feet: readonly (readonly [number, number])[], needles: boolean, high = 1): Prop {
  const r = mulberry32(Math.round(trunk * 977 + feet[0]![0] * 100)), n = 16, wide = Array.from({ length: n }, () => 0.8 + r() * 0.45), tuft: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, dead: Poly = { p: [], f: [], g: [], uv: [], crease: 0 };
  const near = (a: number): number => { let m = 0; for (const [at] of feet) m = Math.max(m, Math.exp(-(((Math.abs(((a - at + Math.PI * 7) % TAU) - Math.PI)) / 0.36) ** 2))); return m; };
  const OUT = [0.9, 1.3, 1.8, 2.5, 3.3], mound = skin(n, 4, (i, j) => { const a = ((i % n) / n) * TAU, on = near(a), q = OUT[j]! * (j > 1 ? wide[i % n]! * (0.88 + 0.3 * on) : 1), y = [0.46, 0.31, 0.15, 0.07, 0.035][j]! * (j < 3 ? 0.8 + 0.5 * on : 1); return [Math.sin(a) * trunk * q, trunk * y * high + 0.05, Math.cos(a) * trunk * q]; }, 75, true);
  for (let i = 0; i < 8; i++) { const a = i * 2.4 + r(), q = trunk * (1.3 + r() * 1.5), s = 0.3 + trunk * 0.32 + r() * 0.2, at: V3 = [Math.sin(a) * q, trunk * Math.max(0.03, 0.3 - 0.14 * (q / trunk - 1)), Math.cos(a) * q], yaw = r() * TAU; for (const k of i % 3 ? [0, 1.5] : [0]) card(i % 3 ? 'tussock' : 'clover', at, [Math.sin(a) * 0.5, i % 3 ? 1 : 0.2, Math.cos(a) * 0.5], [Math.sin(yaw + k), i % 3 ? 0 : 2, Math.cos(yaw + k)], s * 1.3, s, tuft); }
  for (let i = 0; i < 5; i++) { const a = i * 1.7 + r(), q = trunk * (1.3 + r() * 1.6), z = 0.6 + trunk * 0.45, yaw = r() * TAU; card('litter', [Math.sin(a) * q - Math.sin(yaw) * z * 0.5, trunk * Math.max(0.06, 0.34 - 0.13 * (q / trunk)) + 0.09, Math.cos(a) * q - Math.cos(yaw) * z * 0.5], [Math.sin(yaw), 0, Math.cos(yaw)], [0, 1, 0], z, z, dead); }
  return [
    part(mound, { c: (f) => (f.g % 5 === 1 || f.g % 7 === 3 ? '#5a6039' : needles ? '#574632' : '#54482f'), v: 0.05, top: 0.06, surf: 'earth', foot: (x, _y, z) => 1.02 + 0.98 * Math.min(1, Math.max(0, (3.0 - Math.hypot(x, z) / trunk) / 1.5)) }),
    part(tuft, { c: needles ? '#6a6c48' : '#66753f', v: 0.16, top: 0, flatUp: true, sway: (_x, y) => Math.max(0, y) * 0.12, foot: 1 }), part(dead, { c: needles ? '#6b5236' : '#7a5c34', v: 0.2, top: 0, flatUp: true, foot: 1 }),
  ];
}
const ground = (trunk: number, feet: readonly (readonly [number, number])[], bark: Paint['c'], needles: boolean): Prop => [
  part(join(...feet.map(([a, k], i) => root(trunk, a, k, i))), { c: (f) => (f.ny > 0.55 && f.g % 4 && f.x * f.x + f.z * f.z > trunk * trunk * 3.6 ? '#5c6340' : typeof bark === 'string' ? bark : bark(f)), v: 0.05, top: 0.1, surf: 'bark', foot: 1 }),
  ...earth(trunk, feet, needles),
];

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
  /** Dead stubs on the trunk below the crown. */
  stubs?: number;
}

/**
 * One tree. The near version has twigs and roots; the far one keeps trunk, limbs and the torn outline.
 * Boughs keep the few sides they have even close by: they are ten metres up, and in the leaves.
 */
export const grow = (o: Growth, seed: number, d: Detail): Prop => finely('plain', () => growing(o, seed, d));
function growing(o: Growth, seed: number, d: Detail): Prop {
  const r = mulberry32(seed), { h } = o, gnarl = o.gnarl ?? 0.5, wood: Poly[] = [], out: Prop = [], sway = (_x: number, y: number) => Math.max(0, y - h * 0.4) * 0.016;
  const lean: V3 = [(r() - 0.5) * 0.5 * gnarl, 0, (r() - 0.5) * 0.5 * gnarl], N = d ? 3 : 6, path: V3[] = [[0, -0.3, 0]], rad = [o.trunk * 1.9];
  for (let i = 1; i <= N; i++) {
    const t = i / N, w = gnarl * 0.055 * h * Math.sin(t * Math.PI);
    path.push([lean[0] * t * h * 0.22 + (r() - 0.5) * w, h * 0.72 * t, lean[2] * t * h * 0.22 + (r() - 0.5) * w]); rad.push(o.trunk * (i === 1 && !d ? 1.12 : 1 - 0.72 * t));
  }
  if (d) wood.push(tube([[0, -DEEP, 0], ...path.slice(1)], rad, 5));
  else {
    const feet = Array.from({ length: 5 }, (_, i): readonly [number, number] => [i * 1.27 + r() * 0.6, o.trunk * (1.75 + r() * 0.85)]), low = path[1]!, foot: V3 = [low[0] * 0.2, h * 0.03, low[2] * 0.2];
    wood.push(footed([[0, -DEEP, 0], [low[0] * 0.05, 0, low[2] * 0.05], foot, ...path.slice(1)], [o.trunk * 1.5, o.trunk * 1.62, o.trunk * 1.3, ...rad.slice(1)], o.trunk, feet));
    out.push(...ground(o.trunk, feet, o.bark ?? BARK, o.leaf === NEEDLES));
    // Where the boughs leave it is counted from there.
    path.splice(1, 0, foot);
  }
  const on = (t: number): V3 => { const q = Math.min(path.length - 1.001, t * (path.length - 1)), i = Math.floor(q), a = path[i]!, b = path[i + 1]!, k = q - i; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  const clumps: Clump[] = [], spin = r() * TAU;
  for (let i = 0; i < o.limbs; i++) {
    const t = o.from + ((1 - o.from) * i) / Math.max(1, o.limbs - 1), top = i === o.limbs - 1, dead = r() < (o.bare ?? 0) + (GROWS ? byGrown(0.04, 0.34, 0) : 0), a = spin + i * 2.4 + (r() - 0.5) * 0.7, L = h * o.reach * (top ? 0.45 : 1.15 - 0.5 * t) * (0.8 + r() * 0.4), X = Math.sin(a), Z = Math.cos(a), s = on(t), rise = top ? 1.1 : 0.42 + r() * 0.5;
    // From afar a crown hides its own limbs; only the bare ones are drawn.
    const seen = !d || dead || top || i < 2;
    const k1 = 0.42 + r() * 0.16, bend = gnarl * L * 0.3 * (r() - 0.5), m: V3 = [s[0] + X * L * k1 + Z * bend, s[1] + L * rise * 0.34, s[2] + Z * L * k1 - X * bend], e: V3 = [s[0] + X * L * 0.92, s[1] + L * rise * 0.85, s[2] + Z * L * 0.92], thick = o.trunk * (0.56 - 0.3 * t);
    if (seen) wood.push(tube(d ? [s, m, e] : [s, m, along(m, [e[0] - m[0], (e[1] - m[1]) * 0.7, e[2] - m[2]], 0.6), e], d ? [thick, thick * 0.6, 0.02] : [thick, thick * 0.72, thick * 0.42, 0.025], d ? 3 : 6));
    if (!d || dead) for (let j = 0; j < (d ? 1 : dead ? 3 : 2); j++) { const b = a + (j % 2 ? 1 : -1) * (0.7 + r() * 0.5), l = L * (0.32 + r() * 0.24), base = along(m, [e[0] - m[0], e[1] - m[1], e[2] - m[2]], 0.15 + j * 0.3); wood.push(tube([base, [base[0] + Math.sin(b) * l * 0.6, base[1] + l * 0.34, base[2] + Math.cos(b) * l * 0.6], [base[0] + Math.sin(b + 0.4) * l, base[1] + l * (0.5 + r() * 0.5), base[2] + Math.cos(b + 0.4) * l]], [thick * 0.42, thick * 0.24, 0.008], d ? 3 : 4)); }
    if (!dead && (!d || i % 2 === o.limbs % 2 || top)) clumps.push({ at: [e[0], e[1] + h * o.clump * 0.25, e[2]], r: h * o.clump * (d ? 1.3 : 1) * (0.8 + r() * 0.4), flat: o.flat ?? 0.72 });
  }
  if (!d) for (let i = 0; i < (o.stubs ?? 0); i++) { const b = on(o.from * (0.62 + 0.35 * ((i + r()) / o.stubs!))), a = i * 2.4 + r(), L = o.trunk * (1.1 + r() * 1.6), X = Math.sin(a), Z = Math.cos(a), k = o.trunk * 0.6; wood.push(tube([[b[0] + X * k, b[1], b[2] + Z * k], [b[0] + X * (k + L * 0.6), b[1] + L * 0.16, b[2] + Z * (k + L * 0.6)], [b[0] + X * (k + L), b[1] + L * 0.5, b[2] + Z * (k + L)]], [o.trunk * 0.2, o.trunk * 0.12, 0.012], 4)); }
  out.push(part(join(...wood), { c: o.bark ?? BARK, v: 0.05, top: 0.12, fade: [0, h * 0.35, 0.62], surf: 'bark' }));
  const middle: V3 = [lean[0] * h * 0.15, h * 0.52, lean[2] * h * 0.15];
  for (const c of clumps) out.push(...leafage(r, c, middle, o.leaf, d, sway, o.thin ?? 1, h > 10));
  return out;
}

/** The common broadleaf of the frontier and the Proving Field. */
export const tree = (h: number, seed: number, leaf: Leaves = OAK, trunkR = 0.34, d: Detail = 0): Prop => grow({ h, trunk: trunkR, leaf, limbs: 5, from: 0.52, reach: 0.3, clump: 0.23, gnarl: 0.6 }, seed, d);

// ── The old trees of Briarvale. At its ordinary distance the camera flies five metres high: their boughs begin above that ──

/** Old oak: the thickest of them, its limbs as heavy as other trees. Every third one is dying back. */
export const oak = (v: number, d: Detail): Prop => grow({ h: 26, trunk: 0.92, leaf: v === 1 ? RUSSET : OAK, limbs: 11, from: 0.62, reach: 0.29, clump: 0.112, flat: 0.6, gnarl: 0.5, bare: v === 2 ? 0.4 : 0.08, stubs: 3 }, 140 + v * 7, d);
/** Beech: a grey column without a branch for ten metres, and a roof at the end of it. */
export const beech = (v: number, d: Detail): Prop => grow({ h: 29, trunk: 0.6, leaf: v === 2 ? RUSSET : BEECH, limbs: 12, from: 0.62, reach: 0.23, clump: 0.1, flat: 0.68, gnarl: 0.24, bare: 0.06, stubs: 5, bark: (f) => (f.g % 7 === 3 ? '#57554c' : '#6b675c') }, 240 + v * 7, d);
/** Birch: pale, thin and ragged, with more twig than leaf. */
export const birch = (v: number, d: Detail): Prop => grow({ h: 19, trunk: 0.24, leaf: v === 2 ? AUTUMN : SICKLY, limbs: 9, from: 0.66, reach: 0.14, clump: 0.085, flat: 0.95, gnarl: 0.3, bare: 0.2, thin: 0.75, bark: (f) => (f.g % 9 === 4 || f.y < 0.7 ? '#3c3936' : '#a5a196') }, 170 + v * 7, d);
/** What is left standing of an old tree that died a long time ago. */
export const snag = (v: number, d: Detail): Prop => grow({ h: 18, trunk: 0.56, leaf: OAK, limbs: d ? 6 : 10, from: 0.5, reach: 0.24, clump: 0.1, gnarl: 0.95, bare: 1, bark: v === 1 ? '#8a8276' : '#6a5f56' }, 280 + v * 5, d);

/** A conifer's build: where its boughs begin and how far the lowest reach, both as a share of its height; how many whorls; how thick the mast is. */
export interface Mast { from: number; wide: number; whorls: number; girth: number; /** Dead stubs below the living boughs. */ stubs: number }
const COMMON: Mast = { from: 0.2, wide: 0.27, whorls: 9, girth: 0.05, stubs: 0 };
const TALL: Mast = { from: 0.37, wide: 0.155, whorls: 14, girth: 0.027, stubs: 7 };

/** Conifer: whorls of hanging boughs round a mast, gaps where the wind has been. */
export const pine = (h: number, seed: number, leaf: Leaves = NEEDLES, d: Detail = 0, bare = 0.12, o: Mast = COMMON): Prop => finely('plain', () => needled(h, seed, leaf, d, bare, o));
function needled(h: number, seed: number, leaf: Leaves, d: Detail, bare: number, o: Mast): Prop {
  const r = mulberry32(seed), N = d ? Math.max(4, Math.round(o.whorls * 0.45)) : o.whorls, sway = (_x: number, y: number) => y * 0.006, inner: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, light: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, dark: Poly[] = [], snags: Poly[] = [], lean = (r() - 0.5) * 0.05 * h;
  const g = h * o.girth, feet = Array.from({ length: 5 }, (_, i): readonly [number, number] => [i * 1.29 + (seed % 7) * 0.4 + (i % 2) * 0.3, g * (1.35 + 0.3 * ((i * 3 + seed) % 4) / 3)]);
  const mast = d ? tube([[0, -DEEP, 0], [0, h * 0.06, 0], [lean * 0.4, h * 0.5, 0], [lean, h * 0.97, 0]], [g, g * 0.64, g * 0.4, 0.01], 5)
    : join(footed([[0, -DEEP, 0], [0, 0, 0], [0, h * 0.022, 0], [lean * 0.04, h * 0.07, 0], [lean * 0.16, h * 0.25, 0], [lean * 0.4, h * 0.5, 0], [lean, h * 0.97, 0]], [g * 0.95, g * 0.98, g * 0.78, g * 0.64, g * 0.54, g * 0.4, 0.01], g * 0.64, feet));
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), y = h * (o.from + (0.92 - o.from) * t), R = h * (o.wide - (o.wide - 0.06 * (o.wide / 0.27)) * t) * (0.86 + r() * 0.28), x = lean * t, n = d ? (GROWS ? 5 : 4) : Math.round((GROWS ? 11 : 8) - (GROWS ? 4 : 3) * t);
    // A dark skirt inside, so that no sky shows through the middle.
    if (i > 0 || !o.stubs) dark.push(xf(loft([{ y: -R * (o.stubs ? 0.16 : 0.42), r: R * (o.stubs ? 0.27 : 0.5 - bare * 0.6) * (GROWS ? 0.62 : 1) }, { y: R * 0.7, r: R * 0.06 }], { n: d ? 5 : 8, capTop: false, capBot: false, phase: r() }), { p: [x, y, 0] }));
    for (let k = 0; k < n; k++) {
      const a = ((k + (r() - 0.5) * 0.6) / n) * TAU + i * 0.9, L = R * (GROWS ? (0.92 + r() * 0.44) * (i ? 1 : 0.86) : 0.95 + r() * 0.5), X = Math.sin(a), Z = Math.cos(a), y0 = y + R * (GROWS ? 0.16 + 0.42 * r() : 0.36), sag = (GROWS ? 0.42 : 0.34) + r() * 0.34;
      if (r() < bare * (1.4 - t)) { if (!d) snags.push(tube([[x, y0, 0], [x + X * L * 0.6, y0 - L * 0.1, Z * L * 0.6]], [0.035, 0.006], 4)); continue; }
      // The bough hangs outward and down; its flat side looks at the sky.
      card('conifer', [x + X * L * 0.06, y0, Z * L * 0.06], [X, -sag, Z], [X * sag, 1, Z * sag], L * (d ? 1.6 : 0.95), L * (d ? 1.12 : 1), k % 2 ? light : inner);
    }
  }
  card('conifer', [lean, h * 0.86, 0], [0, 1, 0], [1, 0, 0.3], h * 0.1, h * 0.17, light); card('conifer', [lean, h * 0.86, 0], [0, 1, 0], [-0.3, 0, 1], h * 0.1, h * 0.17, light);
  // Boughs the shade has killed.
  if (!d) for (let i = 0; i < o.stubs; i++) { const y = h * (0.2 + (o.from - 0.18) * ((i + r()) / o.stubs)), a = i * 2.4 + r(), L = 0.7 + r() * 1.6, X = Math.sin(a), Z = Math.cos(a), k = h * o.girth * 0.7; snags.push(tube([[X * k * 0.6, y, Z * k * 0.6], [X * (k + L * 0.6), y - 0.05 * L, Z * (k + L * 0.6)], [X * (k + L), y - 0.3 * L, Z * (k + L)]], [0.07, 0.04, 0.008], 4)); }
  const round: V3 = [0, h * 0.3, 0];
  return [
    part(join(mast, ...snags), { c: BARK_DARK, v: 0.05, fade: [0, h * 0.2, 0.7], surf: 'bark' }), part(join(...dark), { c: GROWS ? deep(leaf[0]) : o.stubs ? between(leaf[0], leaf[1]) : leaf[0], v: 0.05, top: 0.05, sway, surf: 'leaf' }),
    part(light, { c: GROWS ? between(leaf[1], leaf[2]) : leaf[2], v: GROWS ? 0.08 : 0.16, top: 0, sway, round }), part(inner, { c: leaf[1], v: GROWS ? 0.07 : 0.14, top: 0, sway, round }),
    ...(d ? [] : ground(g * 0.64, feet, BARK_DARK, true)),
  ];
}

/** Fir of the upland: a mast one could build a ship from. */
export const fir = (v: number, d: Detail): Prop => pine(32, 320 + v * 5, v === 2 ? HEMLOCK : NEEDLES, d, v === 1 ? 0.2 : 0.08, TALL);

/** Willow: a broken stump of a trunk under a curtain that ends a little over one's head. */
export function willow(v: number, d: Detail): Prop {
  const r = mulberry32(190 + v * 7), h = 16, out = grow({ h, trunk: 0.8, leaf: SICKLY, limbs: 8, from: 0.6, reach: 0.3, clump: 0.13, flat: 0.6, gnarl: 0.9, bare: v === 2 ? 0.35 : 0 }, 190 + v * 7, d), strands: Poly[] = [], n = d ? 22 : 96;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, q = 1.9 + r() * 3.7, X = Math.sin(a), Z = Math.cos(a), y = h * (0.88 - 0.0075 * q * q), L = 2.6 + r() * 3.6, w = (d ? 0.3 : 0.085) * (0.6 + r() * 0.8), p: number[] = [], f: number[] = [], g: number[] = [];
    for (let k = 0; k <= 3; k++) { const t = k / 3, o = q + 0.5 * Math.sin(t * 2.2), ww = w * (1 - 0.72 * t); p.push(X * o - Z * ww, y - L * t, Z * o + X * ww, X * o + Z * ww, y - L * t, Z * o - X * ww); }
    for (let k = 0; k < 3; k++) { const j = k * 2; f.push(j, j + 2, j + 1, j + 1, j + 2, j + 3, j, j + 1, j + 2, j + 1, j + 3, j + 2); g.push(0, 0, 1, 1); }
    strands.push({ p, f, g });
  }
  out.push(part(join(...strands), { c: (f) => (f.y > 11 ? '#6d6a40' : '#54573a'), v: 0.12, top: 0, sway: (_x, y) => Math.max(0, 14 - y) * 0.035, round: [0, 7, 0], surf: 'leaf' }));
  return out;
}

/** A fir the spiders have moved into: half its needles gone, silk from bough to bough, and long threads down to where one walks. */
export function webtree(v: number, d: Detail): Prop {
  const h = 28, r = mulberry32(210 + v * 5), out = pine(h, 210 + v * 5, ['#262e34', '#3a474c', '#566468'], d, 0.42, { ...TALL, wide: 0.165, stubs: 9 }), silk: Poly[] = [];
  for (let i = 0; i < (d ? 4 : 11); i++) {
    const low = i % 3 === 0, a = i * 1.9 + v + r() * 0.6, y = low ? 2.2 + r() * 2.6 : 10.4 + r() * 7, R = low ? 1.2 + r() * 0.7 : 3.9 - (y - 10) * 0.17, b = a + 0.8 + r() * 0.6, p: V3 = [Math.sin(a) * R, y, Math.cos(a) * R], q: V3 = [Math.sin(b) * R, y + (r() - 0.4) * 1.2, Math.cos(b) * R];
    // Old silk sags from bough to bough in loops, one under the other, and drips.
    for (let k = 0; k < (d ? 1 : 3); k++) { const sag = (low ? 0.35 : 0.8) + k * (low ? 0.3 : 0.6) + r() * 0.3; silk.push(vine([p, [(p[0] + q[0]) * 0.52, Math.min(p[1], q[1]) - sag, (p[2] + q[2]) * 0.52], q], [d ? 0.05 : 0.018, d ? 0.09 : 0.034 + k * 0.01, d ? 0.05 : 0.018], 3, d ? 2 : 3)); }
    if (d) continue;
    if (low) silk.push(tube([[0, y + 0.8, 0], p, [p[0] * 1.25, 0, p[2] * 1.25]], [0.03, 0.012, 0.016], 3)); else silk.push(tube([p, [p[0] * 1.02, y * 0.62, p[2] * 1.02], [p[0] * 1.05, 3 + r() * 4, p[2] * 1.05]], [0.014, 0.009, 0.004], 3), tube([q, [q[0], q[1] - 1.6 - r() * 2.4, q[2]]], [0.045, 0.004], 3));
  }
  out.push(part(join(...silk), { c: '#7d838e', glow: 0.14, v: 0.08, sway: (_x, y) => Math.max(0, y) * 0.004, surf: 'none' }));
  return out;
}

/** Dead snag: twisting trunk, clawing branches. */
export function deadTree(h: number, seed: number, trunkR = 0.32, d: Detail = 0): Prop {
  return grow({ h: h * 1.12, trunk: trunkR, leaf: OAK, limbs: d ? 5 : 8, from: 0.3, reach: 0.34, clump: 0.1, gnarl: 1.5, bare: 1, bark: '#3b3430' }, seed, d);
}

export function bush(r: number, seed: number, leaf: Leaves = OAK, d: Detail = 0): Prop {
  const rnd = mulberry32(seed), sway = (_x: number, y: number) => y * 0.03;
  return [0, 1, 2].flatMap((i) => leafage(rnd, { at: [Math.sin(i * 2.3) * r * 0.5, r * (0.46 - i * 0.07), Math.cos(i * 2.3) * r * 0.5], r: r * (0.72 - i * 0.12), flat: 0.8 }, [0, 0, 0], leaf, d, sway, 0.75, true));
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
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + r(), up = i > 3, q = up ? 0.5 : 1.3; card('canopy', [Math.sin(a) * q, h * (up ? 0.5 : 0.3), Math.cos(a) * q], [Math.sin(a) * (up ? 0.25 : 0.7), 1, Math.cos(a) * (up ? 0.25 : 0.7)], [Math.cos(a) + r() - 0.5, 0.2, r() - 0.5 - Math.sin(a)], 4.1, 3.9, up ? high : low); }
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
