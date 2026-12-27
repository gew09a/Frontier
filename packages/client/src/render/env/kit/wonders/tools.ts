import { mulberry32, type Rng } from '@frontier/shared';
import { block, cloth, finely, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Surface } from '../../../materials/surfaces.ts';
import { add, card, cards, polar } from '../biomes/shapes.ts';
import { cask, type Detail } from '../carpentry.ts';
import { vine } from '../curve.ts';
import { part, type Prop } from '../prop.ts';

/** What everything as large as a house is put together from. Metres; `d` 0 is close by, 1 is from afar. */
export const TAU = Math.PI * 2, N = Math.PI, E = Math.PI / 2;
export { add, block, card, cards, cask, cloth, finely, join, loft, part, polar, rock, tube, vine, warp, xf };
export type { Detail, Paint, Poly, Prop, V3 };
export const rnd = (n: number): Rng => mulberry32(n), many = <T>(n: number, f: (i: number, t: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0)), both = <T>(f: (s: -1 | 1) => T): T[] => [f(-1), f(1)];

// ── Paint ──
/** Two or three tones of the same thing, one facet in so many, and a last one for what looks up. */
export const tone = (surf: Surface, a: string, b = a, c = b, o: Partial<Paint> & { up?: string } = {}): Paint => { const { up, ...more } = o; return { c: (f: Facet) => (up && f.ny > 0.55 ? up : f.g % 7 === 0 ? c : f.g % 3 ? a : b), v: 0.07, top: 0.13, surf, ...more }; };
export const glow = (c: string, k = 0.9): Paint => ({ c, glow: k, v: 0.03, top: 0, surf: 'none' });
export const WOOD = tone('timber', '#5d4937', '#4f3d2e', '#6b5643'), GREY_WOOD = tone('timber', '#77705f', '#686253', '#858069'), DARK_WOOD = tone('timber', '#3b2d23', '#32261e', '#46372b'), TAR = tone('timber', '#2a2623', '#221f1d', '#35302b'), IRON = tone('metal', '#4a4746', '#3f3c3c', '#5d5650', { top: 0.2 }), RUST = tone('metal', '#6d4a36', '#5b3e30', '#7d5a40', { top: 0.18 }), COPPER = tone('metal', '#9a6238', '#86532f', '#7f9a78', { top: 0.22 }), BRASS = tone('metal', '#93733c', '#7f6233', '#a98848', { top: 0.24 });
export const GREY = tone('brick', '#87837a', '#79756c', '#939085', { fade: [-0.3, 4, 0.7] }), PALE = tone('stone', '#a8a18f', '#9a9382', '#b5ae9b', { fade: [0, 3, 0.74] }), DARK_STONE = tone('stone', '#56545a', '#4b494f', '#65636a', { fade: [0, 3, 0.74] }), CORD: Paint = { c: '#948158', v: 0.06, surf: 'none' }, BLACK: Paint = { c: '#15120f', v: 0.02, top: 0, surf: 'none' }, WHITE = tone('plaster', '#cfcabb', '#bfb9a9', '#d9d5c8'), LINEN = tone('cloth', '#cfc7b2', '#c0b7a1', '#dad3c1'), PAPER: Paint = { c: (f) => (f.g % 4 ? '#d9d1b8' : '#c7bd9f'), v: 0.05, top: 0.06, surf: 'cloth' }, GOLD = tone('metal', '#b8923f', '#a27f35', '#d0ab55', { top: 0.28 }), SNOW = tone('snow', '#dfe6ec', '#d2dbe4', '#e9eef2', { top: 0.1 }), ICE = tone('ice', '#7fb0cc', '#6d9fbe', '#a6cbdc', { top: 0.2 }), SALT = tone('salt', '#dcd8cc', '#cfcabc', '#e8e5dc');
export const WARM = glow('#ffc070', 1);

// ── Timber ──
/** A squared beam from here to there. */
export const beam = (a: V3, b: V3, w = 0.2, w1 = w): Poly => finely('plain', () => tube([a, b], [w * 0.7, w1 * 0.7], 4));
/** A round one: a mast, a pole, a prop. */
export const pole = (a: V3, b: V3, r = 0.12, r1 = r * 0.8, n = 7): Poly => tube([a, b], [r, r1], n);
/** Boards side by side, `w` wide, `h` high, `t` thick, no two quite alike; its lower edge at y = 0. */
export function boards(r: Rng, w: number, h: number, t = 0.08, n = Math.max(3, Math.round(w / 0.32)), ragged = 0): Poly { const b = w / n; return join(...many(n, (i) => { const k = h - r() * ragged; return xf(block(b * 0.95, k, t * (0.8 + r() * 0.4), { y0: 0 }), { p: [-w / 2 + (i + 0.5) * b, 0, (r() - 0.5) * t * 0.4], r: [0, 0, (r() - 0.5) * 0.02] }); })); }
/** The same lying down, plank over plank. */
export const planks = (r: Rng, w: number, h: number, t = 0.08, n = Math.max(3, Math.round(h / 0.34))): Poly => join(...many(n, (i) => xf(block(w - r() * 0.1, (h / n) * 0.94, t, { y0: 0 }), { p: [(r() - 0.5) * 0.06, (i * h) / n, (r() - 0.5) * t * 0.5] })));
export const ladder = (a: V3, b: V3, w = 0.55, step = 0.42): Poly => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.floor(l / step)), side = Math.atan2(b[0] - a[0], b[2] - a[2]) + E, dx = (Math.sin(side) * w) / 2, dz = (Math.cos(side) * w) / 2; return finely('plain', () => join(...both((s) => beam([a[0] + dx * s, a[1], a[2] + dz * s], [b[0] + dx * s, b[1], b[2] + dz * s], 0.09)), ...many(n, (i) => { const t = (i + 0.6) / n, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; return beam([p[0] - dx, p[1], p[2] - dz], [p[0] + dx, p[1], p[2] + dz], 0.06); }))); };
/** Four legs, two storeys, crossed braces: what somebody has worked on. Its middle at 0, 0. */
export function staging(w: number, h: number, dd: number, d: Detail, floors: readonly number[] = [h * 0.5, h * 0.95]): Poly {
  const x = w / 2, z = dd / 2, out: Poly[] = []; for (const a of [-1, 1]) for (const b of [-1, 1]) out.push(pole([a * x, -0.4, b * z], [a * x * 0.98, h + 0.7, b * z], 0.1, 0.08, d ? 4 : 6));
  for (const y of floors) out.push(xf(block(w + 0.5, 0.09, dd + 0.3), { p: [0, y, 0] })); if (d) return join(...out);
  for (const b of [-1, 1]) for (const [i, y] of floors.entries()) { const y0 = i ? floors[i - 1]! : 0.2; out.push(beam([-x, y0, b * z], [x, y - 0.1, b * z], 0.07), beam([-x, y - 0.2, b * z], [x, y - 0.2, b * z], 0.08)); } return join(...out);
}
/** A wheel standing upright, looking along x: rim, spokes, hub. */
export function wheel(R: number, spokes: number, w: number, d: Detail, thick = 0.12, hub = R * 0.16): Poly {
  const n = d ? Math.max(8, spokes) : Math.max(16, spokes * 2), rim = (x: number): Poly => finely('plain', () => tube(many(n + 1, (i): V3 => [x, Math.cos((i / n) * TAU) * R, Math.sin((i / n) * TAU) * R]), [thick], 4));
  return join(...(w > 0.3 ? both((s) => rim((s * w) / 2)) : [rim(0)]), ...many(spokes, (i) => { const a = (i / spokes) * TAU; return beam([0, 0, 0], [0, Math.cos(a) * R, Math.sin(a) * R], thick * 0.8); }), xf(loft([{ y: -w / 2 - 0.12, r: hub }, { y: w / 2 + 0.12, r: hub }], { n: d ? 6 : 10 }), { r: [0, 0, E] }));
}
export const rope = (pts: readonly V3[], r = 0.05): Poly => finely('plain', () => tube(pts, pts.map(() => r), 4));
/** Hanging between two points. */
export const slack = (a: V3, b: V3, sag: number, r = 0.04, n = 7): Poly => rope(many(n, (_, t): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]), r);
/** Links, each turned against the last. */
export const chain = (a: V3, b: V3, size = 0.16, d: Detail = 0): Poly => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / (size * 1.7))); return d ? rope([a, b], size * 0.4) : finely('plain', () => join(...many(n, (i) => { const t = (i + 0.5) / n, yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), up = Math.atan2(Math.hypot(b[0] - a[0], b[2] - a[2]), b[1] - a[1]); return xf(tube(many(7, (k): V3 => [Math.sin((k / 6) * TAU) * size * 0.55, Math.cos((k / 6) * TAU) * size, 0]), [size * 0.2], 4), { r: [up, yaw + (i % 2 ? E : 0), 0], p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }); }))); };

// ── Stone ──
/** A pier of courses, no two blocks of a size. From afar it is one stone. */
export function pier(r: Rng, w: number, h: number, dd: number, d: Detail, o: { course?: number; taper?: number; lean?: number; y0?: number } = {}): Poly {
  const y0 = o.y0 ?? -0.8, tp = o.taper ?? 0.06; if (d) return xf(block(w, h - y0, dd, { y0: 0, tx: 1 - tp, tz: 1 - tp }), { p: [0, y0, 0] });
  const out: Poly[] = []; for (let y = y0, i = 0; y < h - 0.05; i++) { const c = Math.min(h - y, (o.course ?? 0.9) * (0.8 + r() * 0.4)), k = 1 - (tp * (y - y0)) / (h - y0), two = w > 2.2 && i % 2 === 0, cut = 0.4 + r() * 0.2; for (const [u, ww] of two ? [[-w / 2 + (w * cut) / 2, w * cut], [w / 2 - (w * (1 - cut)) / 2, w * (1 - cut)]] : [[0, w]]) out.push(xf(block(ww! * k * 0.985, c * 0.985, dd * k * (0.97 + r() * 0.05), { y0: 0, bev: 0.07 }), { p: [u! * k + (r() - 0.5) * 0.05, y, (r() - 0.5) * 0.05], r: [0, (r() - 0.5) * 0.03, 0] })); y += c; }
  return join(...out);
}
/** The stones of an arch over an opening `w` wide, springing at `y`. */
export function vault(w: number, y: number, thick: number, dd: number, d: Detail, rise = w / 2): Poly { const n = d ? 5 : 9; return join(...many(n, (i) => { const a = Math.PI * ((i + 0.5) / n), x = -Math.cos(a) * (w / 2 + thick / 2), yy = y + Math.sin(a) * (rise + thick / 2), l = ((Math.PI * (w / 2 + thick)) / n) * 1.02; return xf(block(l, thick * (i === n >> 1 ? 1.25 : 1), dd * (i === n >> 1 ? 1.08 : 1), d ? {} : { bev: 0.05 }), { p: [x, yy, 0], r: [0, 0, E - a] }); })); }
/** Steps going up towards -z; the first edge at z = 0. */
export const stairs = (w: number, n: number, rise: number, run: number, d: Detail, y0 = -0.6): Poly => { const m = d ? Math.ceil(n / 3) : n, k = n / m; return join(...many(m, (i) => xf(block(w, (i + 1) * rise * k - y0, run * k * 1.02, { y0: 0, ...(d ? {} : { bev: 0.05 }) }), { p: [0, y0, -(i + 0.5) * run * k] }))); };
/** Rocks that lie on each other: [x, y, z, half width, half height, half depth]. */
export const rocks = (r: Rng, l: readonly (readonly [number, number, number, number, number, number])[], d: Detail, rough = 0.1): Poly => join(...l.map(([x, y, z, a, b, c]) => xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 11, rough, depth: 0.46, size: Math.max(a, b, c) }), { p: [x, y, z], s: [a, b, c], r: [0, r() * 6, 0] })));
/** A piece of a hillside that stands up: sheer sides with buttresses and ledges, and a top that nobody has levelled. `lean` is how far the top hangs over to [right, before], `top` what is left of its breadth up there. */
export function crag(r: Rng, w: number, h: number, dd: number, d: Detail, o: { lean?: readonly [number, number]; top?: number; ragged?: number; y0?: number; sq?: number; rough?: number } = {}): Poly {
  const rows = d ? 4 : Math.max(6, Math.min(11, Math.round(h / 1.1))), n = d ? 8 : 18, y0 = o.y0 ?? -1, top = o.top ?? 0.76, [lx, lz] = o.lean ?? [0, 0], k = many(4, () => r() * TAU), rough = o.rough ?? 1, ledge = many(rows + 1, () => (r() - 0.5) * 0.09 * rough);
  return finely('plain', () => warp(loft(many(rows + 1, (i, _t) => { const t = i / rows, q = (1 - (1 - top) * t ** 1.4) * (1 + ledge[i]!) * (i === rows ? 0.86 : 1); return { y: y0 + (h - y0) * (t + (i > 0 && i < rows ? ledge[(i + 3) % (rows + 1)]! * 0.5 : 0)), rx: (w / 2) * q, rz: (dd / 2) * q, x: lx * t ** 1.3, z: lz * t ** 1.3, sq: o.sq ?? 0.62 }; }), { n }), (x, y, z) => {
    const t = Math.max(0, (y - y0) / (h - y0)), cx = lx * t ** 1.3, cz = lz * t ** 1.3, a = Math.atan2((x - cx) / w, (z - cz) / dd), q = 1 + rough * (0.07 * Math.sin(a * 3 + k[0]! + t * 1.2) + 0.05 * Math.sin(a * 7 + k[1]! - t * 2) + (d ? 0 : 0.03 * Math.sin(a * 11 + k[2]! + y * 1.7)));
    return [cx + (x - cx) * q, y + t * t * h * (o.ragged ?? 0.09) * (Math.sin(a + k[3]!) + 0.4 * Math.sin(a * 3 + k[2]! + 1)), cz + (z - cz) * q];
  }));
}
/** A head as large as a cart: brow, sockets, a nose somebody has walked into, cheeks; `beard` is how far that hangs down. Its middle lies at 0, `s` is half its height, it looks to +z. */
export function visage(s: number, d: Detail, o: { beard?: number; jaw?: number; seed?: number } = {}): { head: Poly; beard: Poly; eyes: Poly } {
  const jaw = o.jaw ?? 0.8, n = d ? 9 : 20, gauss = (v: number, m: number, w: number): number => Math.exp(-(((v - m) / w) ** 2)), head = finely('plain', () => warp(loft([{ y: -1.04, rx: 0.34 * jaw, rz: 0.4 }, { y: -0.84, rx: 0.62 * jaw, rz: 0.66 }, ...(d ? [] : [{ y: -0.56, rx: 0.76 * jaw + 0.04, rz: 0.78 }, { y: -0.3, rx: 0.76, rz: 0.82 }]), { y: -0.06, rx: 0.8, rz: 0.84 }, ...(d ? [] : [{ y: 0.12, rx: 0.8, rz: 0.86 }]), { y: 0.28, rx: 0.82, rz: 0.88 }, { y: 0.5, rx: 0.8, rz: 0.88 }, { y: 0.78, rx: 0.66, rz: 0.76 }, { y: 1, rx: 0.34, rz: 0.42 }], { n }), (x, y, z) => { if (z <= 0) return [x * s, y * s, z * s]; const f = Math.min(1, z / 0.4), ax = Math.abs(x); return [x * s, y * s, (z + f * (0.14 * gauss(y, 0.3, 0.11) * gauss(ax, 0.26, 0.4) - 0.2 * gauss(y, 0.04, 0.14) * gauss(ax, 0.36, 0.19) + 0.06 * gauss(y, -0.24, 0.16) * gauss(ax, 0.46, 0.18) - 0.1 * gauss(y, -0.56, 0.08) * gauss(ax, 0, 0.36))) * s]; }));
  const nose = xf(loft([{ y: -0.34, rx: 0.17, rz: 0.13, z: 0.98 }, { y: -0.22, rx: 0.2, rz: 0.2, z: 1.02 }, { y: 0, rx: 0.11, rz: 0.16, z: 0.92 }, { y: 0.26, rx: 0.09, rz: 0.1, z: 0.86 }], { n: d ? 4 : 7 }), { s }), ears = both((q) => xf(loft([{ y: -0.26, rx: 0.06, rz: 0.1 }, { y: 0.02, rx: 0.1, rz: 0.17 }, { y: 0.24, rx: 0.05, rz: 0.12 }], { n: d ? 4 : 7 }), { p: [q * 0.84 * s, 0, -0.04 * s], r: [0, 0, q * -0.14], s }));
  const L = o.beard ?? 0, r = rnd(o.seed ?? 7), beard = L ? finely('plain', () => warp(loft([{ y: -0.42, rx: 0.8, rz: 0.52, z: 0.34 }, { y: -0.72, rx: 0.86, rz: 0.56, z: 0.44 }, { y: -0.9 - L * 0.4, rx: 0.68, rz: 0.42, z: 0.52 }, { y: -1 - L * 0.8, rx: 0.42, rz: 0.28, z: 0.56 }, { y: -1.05 - L * 1.1, rx: 0.1, rz: 0.08, z: 0.52 }], { n: d ? 8 : 16 }), (x, y, z) => { const q = 1 + (d ? 0 : 0.09 * Math.sin(Math.atan2(x, z) * 8) + r() * 0.05); return [x * q * s, y * s, z * q * s]; })) : join();
  return { head: join(head, nose, ...ears), beard, eyes: d ? join() : finely('plain', () => join(...both((q) => xf(rock(() => 0.5, 0.13 * s, { detail: 1, cuts: 0 }), { p: [q * 0.35 * s, 0.03 * s, 0.7 * s], s: [1.2, 0.75, 0.6] })))) };
}
/** What has come down round a foot, and what has blown up against it. */
export const scree = (r: Rng, R: number, n: number, size = 0.4, from = 0.75): Poly => join(...many(n, (i) => { const a = i * 2.4 + r(), q = R * (from + r() * (1.25 - from)), s = size * (0.5 + r() * 0.8); return xf(rock(r, 1, { detail: 0, cuts: 5, size: s }), { p: [Math.sin(a) * q, s * 0.2, Math.cos(a) * q], s: [s, s * 0.7, s] }); }));

// ── People, of stone, box or snow ──
export interface Body { /** Height without what is on the head. */ h: number; /** Width of it, 1 is a well fed king. */ w?: number; hood?: boolean; /** Where the hands are, from the middle of the shoulders, in heights: [out, up, before] for left and right; nothing: folded before him. */ left?: V3; right?: V3; /** The head turned down or to a side. */ nod?: number; turn?: number; /** Only down to here he is out of the ground, a share of the height. */ from?: number; bare?: boolean }
/** A robed figure as sculptors make them who are paid by the day: one long fall of cloth, shoulders, a head. In one skin and two arms. */
export function body(o: Body, d: Detail): { robe: Poly; arms: Poly; head: Poly; /** Where the middle of the head is, and half its height. */ at: V3; s: number } {
  const { h } = o, w = (o.w ?? 1) * h, n = d ? 9 : 18, y = (t: number): number => h * t, folds = (p: Poly): Poly => (d ? p : warp(p, (a, b, c) => { const q = Math.atan2(a, c), k = 1 + 0.055 * Math.sin(q * 9 + 1) * Math.max(0, Math.min(1, 1 - b / (h * 0.62))); return [a * k, b, c * k]; }));
  const robe = folds(loft([{ y: y(-0.04), rx: w * 0.2, rz: w * 0.17 }, { y: y(0.02), rx: w * 0.19, rz: w * 0.165 }, { y: y(0.25), rx: w * 0.155, rz: w * 0.135 }, { y: y(0.48), rx: w * 0.135, rz: w * 0.11 }, { y: y(0.62), rx: w * 0.145, rz: w * 0.105 }, { y: y(0.74), rx: w * 0.17, rz: w * 0.105 }, { y: y(0.8), rx: w * 0.155, rz: w * 0.095 }, { y: y(0.835), rx: w * 0.075, rz: w * 0.07 }, { y: y(0.86), r: w * 0.052 }].filter((q) => q.y >= h * (o.from ?? -1)), { n }));
  const hand = (s: number, to?: V3): Poly => { const sh: V3 = [s * w * 0.155, y(0.765), 0], e: V3 = to ? [sh[0] + to[0] * h * 0.5 * s + s * w * 0.03, sh[1] + to[1] * h * 0.45 - h * 0.05, to[2] * h * 0.45] : [s * w * 0.2, y(0.6), h * 0.03], q: V3 = to ? [sh[0] + to[0] * h * s, sh[1] + to[1] * h, to[2] * h] : [s * w * 0.03, y(0.555), h * 0.115]; const l = Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]) || 1, u: V3 = [(q[0] - e[0]) / l, (q[1] - e[1]) / l, (q[2] - e[2]) / l], palm = add(q, u, h * 0.035); return join(tube([add(sh, [-s * w * 0.03, w * 0.012, 0]), add(sh, [s * w * 0.022, -w * 0.01, 0]), e, q], [w * 0.03, w * 0.054, w * 0.044, w * 0.03], d ? 5 : 9), xf(rock(() => 0.5, 1, { detail: d ? 0 : 1, cuts: 0, rough: 0 }), { s: [w * 0.032, w * 0.05, w * 0.024], r: [Math.acos(Math.max(-1, Math.min(1, u[1]))), Math.atan2(u[0], u[2]), 0], p: palm }), ...(d ? [] : [tube([add(q, u, h * 0.01), add(add(q, u, h * 0.04), [-s * w * 0.036, 0, w * 0.012])], [w * 0.013, w * 0.009], 4)])); };
  const s = h * 0.075, at: V3 = [0, y(0.915), h * 0.012 + (o.nod ?? 0) * h * 0.04], face = loft([{ y: -s * 1.05, rx: s * 0.42, rz: s * 0.5 }, { y: -s * 0.7, rx: s * 0.66, rz: s * 0.72 }, { y: 0, rx: s * 0.8, rz: s * 0.86 }, { y: s * 0.55, rx: s * 0.78, rz: s * 0.86 }, { y: s * 1.05, rx: s * 0.36, rz: s * 0.44 }], { n: d ? 7 : 14 });
  const nose = xf(block(s * 0.24, s * 0.62, s * 0.3, { tx: 0.6, tz: 0.4 }), { p: [0, -s * 0.02, s * 0.86] }), brow = xf(block(s * 1.02, s * 0.16, s * 0.26), { p: [0, s * 0.3, s * 0.72] }), turned = (p: Poly): Poly => xf(p, { r: [(o.nod ?? 0) * 0.8, o.turn ?? 0, 0], p: at });
  const hood = loft([{ y: -s * 1.6, rx: s * 1.5, rz: s * 1.25, z: -s * 0.1 }, { y: -s * 0.4, rx: s * 1.14, rz: s * 1.2 }, { y: s * 0.6, rx: s * 1.04, rz: s * 1.16, z: s * 0.05 }, { y: s * 1.35, rx: s * 0.6, rz: s * 0.8, z: -s * 0.1 }, { y: s * 1.62, rx: s * 0.12, rz: s * 0.2, z: -s * 0.4 }], { n: d ? 8 : 16 });
  return { robe, arms: join(hand(-1, o.left), hand(1, o.right)), head: turned(o.hood ? hood : o.bare ? face : join(face, nose, brow)), at, s };
}

// ── Hollow ware, bones, heaps ──
/** Mouth down, its crown at y = h. */
export const bell = (h: number, R: number, d: Detail): Poly => join(loft([{ y: 0, r: R }, { y: h * 0.06, r: R * 0.97 }, { y: h * 0.22, r: R * 0.78 }, { y: h * 0.55, r: R * 0.6 }, { y: h * 0.8, r: R * 0.52 }, { y: h * 0.9, r: R * 0.36 }, { y: h * 0.94, r: R * 0.1 }], { n: d ? 9 : 20, capBot: false }), loft([{ y: h * 0.05, r: R * 0.88 }, { y: h * 0.5, r: R * 0.5 }], { n: d ? 9 : 20, capTop: true, capBot: true }));
/** A bowl, a pot, a funnel: radii from the bottom up, seen from inside too. */
export const bowl = (rows: readonly (readonly [y: number, r: number])[], d: Detail, thick = 0.12): Poly => { const n = d ? 9 : 20, inner = [...rows].reverse().map(([y, q]) => [Math.max(y, rows[0]![0] + thick), Math.max(0.02, q - thick)] as const); return loft([...rows, ...inner].map(([y, q]) => ({ y, r: q })), { n, capTop: true }); };
/** One rib, tusk or horn: out from its root and round. `a` the way it goes, `up` how high it gets. */
export const tusk = (at: V3, a: number, out: number, up: number, r: number, d: Detail, back = 0.25): Poly => vine([at, add(at, polar(a, out * 0.62, up * 0.14)), add(at, polar(a, out, up * 0.52)), add(at, polar(a, out * (1 - back * 0.4), up * 0.84)), add(at, polar(a, out * (1 - back * 1.6), up))], [r, r * 0.96, r * 0.8, r * 0.5, r * 0.06], d ? 4 : 7, d ? 1 : 2);
/** Things on a heap: `f` makes one, and it is turned and put down on a dome of radius R and height H. */
export const heap = (r: Rng, R: number, H: number, n: number, f: (i: number) => Poly, tip = 0.5): Poly => join(...many(n, (i) => { const t = (i + 0.5) / n, q = Math.sqrt(t), a = i * 2.39996 + r() * 0.5, y = H * (1 - q ** 1.5) * (0.94 + r() * 0.1); return xf(f(i), { r: [(r() - 0.5) * tip, r() * TAU, (r() - 0.5) * tip], p: [Math.sin(a) * R * q, y, Math.cos(a) * R * q] }); }));
export const mound = (R: number, H: number, d: Detail, r: Rng, sink = 0.4): Poly => { const k = r() * 6; return warp(loft([{ y: -sink, r: R * 1.04 }, { y: 0.02, r: R }, { y: H * 0.3, r: R * 0.86 }, { y: H * 0.66, r: R * 0.58 }, { y: H * 0.92, r: R * 0.26 }, { y: H, r: R * 0.06 }], { n: d ? 10 : 20 }), (x, y, z) => { const a = Math.atan2(x, z), q = 1 + 0.09 * Math.sin(a * 2 + k) + 0.06 * Math.sin(a * 5 + k * 2); return [x * q, y * (1 + 0.05 * Math.sin(x + z)), z * q]; }); };
export const box = (w: number, h: number, dd: number, p: V3, yaw = 0, bev?: number, r?: V3): Poly => xf(block(w, h, dd, { y0: 0, ...(bev === undefined ? {} : { bev }) }), { p, r: r ?? [0, yaw, 0] });
export const chair = (h = 1, w = 0.46): Poly => join(box(w, 0.06, w, [0, h * 0.45, 0]), box(w, h * 0.55, 0.05, [0, h * 0.45, -w / 2]), ...both((a) => box(0.05, h * 0.46, 0.05, [a * w * 0.44, 0, w * 0.44])), ...both((a) => box(0.05, h * 0.46, 0.05, [a * w * 0.44, 0, -w * 0.44])));
/** A sheet that hangs, or is blown: across `w`, down `h`, its upper edge at y = 0. */
export const sheet = (w: number, h: number, d: Detail, belly = 0.3, pleat = 0, w1 = w): Poly => finely('plain', () => cloth({ w0: w, w1, len: h, cols: d ? 3 : 9, rows: d ? 2 : 6, thick: 0.03, belly, pleat }));
/** Letters nobody can read from here: strokes in rows on something flat, looking to +z. */
export const writing = (r: Rng, w: number, h: number, rows: number, z: number, y: number, x = 0): Poly => join(...many(rows, (i) => { const out: Poly[] = []; for (let u = -w / 2; u < w / 2 - 0.1; ) { const l = 0.12 + r() * 0.32; if (r() > 0.14) out.push(xf(block(Math.min(l, w / 2 - u), (h / rows) * 0.42, 0.03), { p: [x + u + l / 2, y + h / 2 - ((i + 0.5) * h) / rows, z] })); u += l + 0.09; } return join(...out); }));
/** A ship's side from keel to rail, bow to +z: length, half beam, depth. */
export function hull(L: number, B: number, D: number, d: Detail, o: { sheer?: number; deck?: number } = {}): { skin: Poly; deck: Poly } {
  const n = d ? 6 : 12, m = d ? 4 : 7, sheer = o.sheer ?? D * 0.35, skin: Poly = { p: [], f: [], g: [], crease: 50 }, line = (t: number): { z: number; b: number; top: number; low: number } => { const u = t * 2 - 1; return { z: (u * L) / 2, b: B * Math.max(0.03, u < -0.8 ? 0.62 + (u + 1) * 1.2 : u > 0 ? Math.cos(u ** 1.6 * E) : 1 - 0.22 * u * u), top: D + sheer * (u > 0 ? u ** 2.4 : 0.7 * Math.abs(u) ** 2.2), low: u > 0.55 ? ((u - 0.55) / 0.45) ** 2 * D * 0.7 : 0 }; };
  for (const s of [-1, 1]) { const o0 = skin.p.length / 3; for (let i = 0; i <= n; i++) { const q = line(i / n); for (let j = 0; j <= m; j++) { const t = j / m, y = q.low + (q.top - q.low) * t; skin.p.push(s * q.b * Math.sin(t ** 0.62 * E) * (1 - 0.06 * t), y, q.z + (i === n ? t * D * 0.32 : 0)); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o0 + i * (m + 1) + j, b = a + 1, c = a + m + 1, e = c + 1; skin.f.push(...(s > 0 ? [a, e, b, a, c, e] : [a, b, e, a, e, c])); skin.g.push(j, j); } }
  const back = line(0), stern = xf(block(back.b * 1.94, back.top, 0.2, { y0: 0, tx: 1 }), { p: [0, 0, back.z] }), y = D * (o.deck ?? 0.86), deck: Poly = { p: [], f: [], g: [] };
  for (let i = 0; i <= n; i++) { const q = line(i / n); deck.p.push(-q.b * 0.93, y + (q.top - D) * 0.6, q.z, q.b * 0.93, y + (q.top - D) * 0.6, q.z); } for (let i = 0; i < n; i++) { const a = i * 2; deck.f.push(a, a + 2, a + 3, a, a + 3, a + 1); deck.g.push(i, i); }
  return { skin: join(skin, stern), deck };
}
