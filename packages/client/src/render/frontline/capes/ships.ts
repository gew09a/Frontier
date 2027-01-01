import { along, block, both, box, clearly, join, leaf, loft, many, part, pole, rnd, slung, tone, tube, finely, waves, xf, type Level, type Paint, type Poly, type Prop, type V3 } from './tools.ts';

/** Ships of wood, whole or as the sea has left them: from a boat for two to one with three masts. Keel at y = 0, bow towards +z, the middle of her length at z = 0. */
export type ShipKind = 'dinghy' | 'smack' | 'cog' | 'brig' | 'great' | 'war';
interface Spec { readonly L: number; readonly B: number; readonly D: number; readonly bow: number; readonly aft: number; readonly castle: number; readonly fore: number; readonly masts: readonly (readonly [t: number, h: number, yards: number])[]; readonly sprit: number }
export const SHIPS: Readonly<Record<ShipKind, Spec>> = {
  dinghy: { L: 5.6, B: 1.05, D: 0.95, bow: 0.4, aft: 0.15, castle: 0, fore: 0, masts: [], sprit: 0 },
  smack: { L: 13, B: 2.3, D: 2.5, bow: 1.2, aft: 0.6, castle: 0, fore: 0, masts: [[0.58, 12, 1]], sprit: 2.5 },
  cog: { L: 25, B: 4.4, D: 5.2, bow: 2.2, aft: 1.2, castle: 2.6, fore: 1.4, masts: [[0.52, 25, 1]], sprit: 5 },
  brig: { L: 40, B: 6.0, D: 7.6, bow: 3, aft: 2, castle: 3.6, fore: 1.8, masts: [[0.36, 35, 2], [0.68, 31, 2]], sprit: 10 },
  great: { L: 66, B: 9.2, D: 12, bow: 4, aft: 3.5, castle: 8, fore: 3.2, masts: [[0.24, 38, 2], [0.5, 54, 3], [0.75, 45, 2]], sprit: 17 },
  war: { L: 52, B: 7.4, D: 9.5, bow: 5, aft: 3, castle: 6.5, fore: 3, masts: [[0.3, 36, 1], [0.58, 46, 2]], sprit: 12 },
};
/** What has happened to her. `from`, `to`: which part of her length this is, for one that has broken in two. `strip`: how much of her sides is gone from above, `holes`: and besides, `rig`: how much still stands, 0 to 1. */
export interface Hurt { readonly from: number; readonly to: number; readonly strip: number; readonly holes: number; readonly rig: number }
export const WHOLE: Hurt = { from: 0, to: 1, strip: 0, holes: 0, rig: 1 };
export interface Coat { readonly plank: readonly [string, string, string]; readonly band: string; readonly band2: string; readonly rib: string; readonly sail: string; readonly sail2: string; readonly foul: string }
export const COATS: readonly Coat[] = [
  { plank: ['#8c8272', '#837969', '#958b7b'], band: '#7d4a3c', band2: '#9a8a64', rib: '#5f5548', sail: '#c4b9a2', sail2: '#9a8f79', foul: '#4d5342' },
  { plank: ['#75624e', '#6d5b48', '#7d6a56'], band: '#48595c', band2: '#8d8068', rib: '#4b3f34', sail: '#b3a68d', sail2: '#877b68', foul: '#414838' },
  { plank: ['#594d43', '#52473d', '#61554a'], band: '#77673f', band2: '#5c4636', rib: '#3a312a', sail: '#a49884', sail2: '#786e60', foul: '#383f33' },
  { plank: ['#856d56', '#7d6650', '#8d755d'], band: '#58664c', band2: '#a99c7e', rib: '#55473c', sail: '#93503f', sail2: '#713f35', foul: '#484e3c' },
];
export const WAR: Coat = { plank: ['#2e2826', '#241f1e', '#3a3230'], band: '#6d1f1a', band2: '#3b2a26', rib: '#1f1a19', sail: '#8f1f19', sail2: '#1e1717', foul: '#23261f' };
export const TRADE: Coat = { plank: ['#8a6a4a', '#775939', '#9c7c5a'], band: '#a93a2a', band2: '#e4dac4', rib: '#5b4633', sail: '#e6dcc6', sail2: '#b03327', foul: '#4a5142' };

const ease = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Her lines: half her breadth, where the keel is, and her rail, at so much of her length. */
function lines(s: Spec) {
  const big = s.castle > 5, half = (t: number): number => s.B * Math.max(0.025, t < 0.5 ? 1 - 0.3 * ((0.5 - t) / 0.5) ** 2.2 : Math.max(0, Math.cos(((t - 0.5) / 0.5) ** 2 * 1.5708)) ** 0.85), low = (t: number): number => (t < 0.14 ? ((0.14 - t) / 0.14) ** 2 * 0.22 * s.D : t > 0.68 ? ((t - 0.68) / 0.32) ** 2.4 * s.D * 0.8 : 0);
  const step = (t: number): number => (s.castle ? (big ? 0.55 : 1) * s.castle * ease(0.37, 0.335, t) + (big ? 0.45 * s.castle * ease(0.19, 0.16, t) : 0) : 0) + s.fore * ease(0.79, 0.82, t), sheer = (t: number): number => s.D + s.bow * (t > 0.5 ? ((t - 0.5) / 0.5) ** 2.2 : 0) + s.aft * (t < 0.5 ? ((0.5 - t) / 0.5) ** 2 : 0), top = (t: number): number => sheer(t) + step(t);
  const at = (t: number, q: number, side: number): V3 => { const l = low(t), y = l + (top(t) - l) * q, k = Math.max(0, Math.min(1, (y - l) / (s.D * 0.55))), x = half(t) * Math.pow(1 - Math.pow(1 - k, 2.6), 0.62) * (1 - 0.1 * Math.max(0, (y - s.D * 0.6) / (s.D * 0.6))); return [side * x, y, (t - 0.5) * s.L + (t > 0.8 ? ((t - 0.8) / 0.2) ** 1.5 * (y - l) * 0.34 : 0) - (t < 0.1 ? ((0.1 - t) / 0.1) * y * 0.1 : 0)]; };
  return { half, low, top, sheer, step, at, deck: (t: number): number => sheer(t) - s.D * 0.13 + step(t) * 0.86 };
}
/** So much of her side is still there above the keel, at this place; more than 1: all of it. */
const left = (h: Hurt, t: number, k: number): number => { const cut = Math.min(h.from > 0 ? (t - h.from) * 9 : 9, h.to < 1 ? (h.to - t) * 9 : 9); return Math.min(1.05 - h.strip * (0.72 + 0.5 * waves(t * 9, 0, t * 23, k)), 0.16 + cut * (0.8 + 0.5 * waves(t * 31, k, 2)) ); };

/** Her hull, in pieces that can be made one after the other. */
export function hull(kind: ShipKind, h: Hurt, coat: Coat, seed: number, l: Level): Prop {
  const s = SHIPS[kind], g = lines(s), r = rnd(seed), k0 = r() * 9, small = s.L < 9, n = l === 2 ? (small ? 4 : 9) : l === 1 ? (small ? 6 : 16) : Math.min(46, Math.max(10, Math.round(s.L / 1.15))), m = l === 2 ? (small ? 2 : 4) : l === 1 ? (small ? 3 : 7) : small ? 6 : 13, out: Prop = [], skin: Poly = { p: [], f: [], g: [], crease: 30 }, inside: Poly = { p: [], f: [], g: [], crease: 30 };
  const T = (i: number): number => h.from + ((h.to - h.from) * i) / n, gone = (t: number, q: number, side: number): boolean => q > left(h, t, k0 + side) || (h.holes > 0 && q > 0.06 && waves(t * s.L * 0.34 + side * 7, q * 9, t * 17, k0) > 1 - h.holes * 1.25);
  const quad = (to: Poly, a: V3, b: V3, c: V3, d: V3, id: number): void => { const o = to.p.length / 3; to.p.push(...a, ...b, ...c, ...d); to.f.push(o, o + 1, o + 2, o, o + 2, o + 3); to.g.push(id, id); };
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const t0 = T(i), t1 = T(i + 1), q0 = j / m, q1 = (j + 1) / m; if (gone((t0 + t1) / 2, (q0 + q1) / 2, side)) continue;
    // Plank over plank, each a finger's breadth proud of the one above it; close by one sees it.
    const lap = l === 0 && j > 1 ? Math.min(0.14, s.D * 0.014) : 0, out_ = (p: V3): V3 => [p[0] + side * lap, p[1], p[2]], a = out_(g.at(t0, q0, side)), b = out_(g.at(t1, q0, side)), c = g.at(t1, q1, side), d = g.at(t0, q1, side), id = (((side > 0 ? 0 : n) + i) * m + j) * 3 + (l === 0 ? (j * 5 + Math.floor((i + j * 4) / 9) * 7) % 3 : j % 3);
    if (side > 0) quad(skin, a, d, c, b, id); else quad(skin, a, b, c, d, id);
    if (h.holes || h.strip || h.from > 0 || h.to < 1 || l < 2) { const w = Math.min(0.3, s.D * 0.035), e = (p: V3): V3 => [p[0] - side * Math.min(w, Math.abs(p[0]) * 0.8), p[1] + 0.02, p[2]]; if (side > 0) quad(inside, e(a), e(b), e(c), e(d), id); else quad(inside, e(a), e(d), e(c), e(b), id); }
  }
  const foul = s.D * 0.3, rail = (z: number): number => g.top(Math.max(0, Math.min(1, z / s.L + 0.5))), colour = (f: { g: number; x: number; y: number; z: number }): string => { const t = rail(f.z), d = t - f.y; return f.y < foul * (0.8 + 0.3 * waves(f.z * 0.5, 0, f.x, k0)) ? coat.foul : !small && d > s.D * 0.1 && d < s.D * 0.2 ? coat.band : d < s.D * 0.1 && !small ? coat.band2 : coat.plank[f.g % 3]!; };
  out.push(part(skin, { c: colour, surf: 'timber', v: 0.025, top: 0.08 })); if (inside.f.length) out.push(part(inside, { c: coat.rib, surf: 'timber', v: 0.08 }));
  // Keel, stem, stern post, wales, ribs.
  const wood: Poly[] = [], spine: V3[] = many(9, (i) => { const t = h.from + ((h.to - h.from) * i) / 8; return [0, g.low(t) - 0.02, (t - 0.5) * s.L]; }), R = s.D * 0.045; wood.push(finely('plain', () => tube(spine, spine.map(() => R * 1.3), 4)));
  if (h.to >= 1) wood.push(finely('plain', () => tube(many(6, (i): V3 => { const p = g.at(1, i / 5, 1); return [0, p[1] + (i === 5 ? s.D * 0.12 : 0), p[2] + 0.1]; }), many(6, (i) => R * (1.5 - i * 0.08)), l ? 4 : 6)));
  if (l < 2 && !small) for (const side of [-1, 1]) for (const q of [0.52, 0.8]) { let run: V3[] = []; const end = (): void => { if (run.length > 2) wood.push(finely('plain', () => tube(run, run.map(() => R * 0.75), 4))); run = []; }; for (let i = 0; i <= n; i++) { const t = T(i), y = g.sheer(t) * q, p = g.at(t, (y - g.low(t)) / (g.top(t) - g.low(t)), side); if (gone(t, q * 0.9, side)) end(); else run.push([p[0] + side * 0.05, p[1], p[2]]); } end(); }
  const bare = h.strip > 0 || h.holes > 0 || h.from > 0 || h.to < 1, ribs = bare ? Math.round(((h.to - h.from) * s.L) / (l === 0 ? Math.max(0.7, s.L / 26) : l === 1 ? Math.max(1.2, s.L / 15) : Math.max(2, s.L / 8))) : 0;
  for (let i = 0; i < ribs; i++) { const t = h.from + ((h.to - h.from) * (i + 0.5)) / ribs; if (t > 0.94 || t < 0.03) continue; for (const side of [-1, 1]) { const high = Math.min(1.02, 0.62 + r() * 0.42) * (h.strip > 0.6 ? 0.9 : 1); if (r() < 0.08 + h.holes * 0.1) continue; const e = l === 0 ? 6 : 3; wood.push(finely('plain', () => tube(many(e + 1, (k): V3 => { const p = g.at(t, (k / e) * high, side); return [p[0] * 0.94, p[1], p[2]]; }), many(e + 1, (k) => R * (1.15 - 0.5 * (k / e)) * (l === 2 ? 1.5 : 1)), 4))); } }
  out.push(part(join(...wood), { c: (f) => (f.y < foul * 0.7 ? coat.foul : coat.rib), surf: 'timber', v: 0.08 }));
  // What one stands on, where it has held, and the beams under it.
  const deck: Poly = { p: [], f: [], g: [] }, nd = l === 2 ? 4 : n; if (!small) for (let i = 0; i < nd; i++) { const t0 = h.from + ((h.to - h.from) * i) / nd, t1 = h.from + ((h.to - h.from) * (i + 1)) / nd, t = (t0 + t1) / 2; if (left(h, t, k0) < 0.8 || (h.holes && waves(t * 40, 3, t * 11, k0 + 4) > 0.75 - h.holes)) continue; const y0 = g.deck(t0), y1 = g.deck(t1), x0 = Math.abs(g.at(t0, (y0 - g.low(t0)) / (g.top(t0) - g.low(t0)), 1)[0]) * 0.97, x1 = Math.abs(g.at(t1, (y1 - g.low(t1)) / (g.top(t1) - g.low(t1)), 1)[0]) * 0.97, z0 = (t0 - 0.5) * s.L, z1 = (t1 - 0.5) * s.L; quad(deck, [-x0, y0, z0], [-x1, y1, z1], [x1, y1, z1], [x0, y0, z0], i); if (bare) quad(deck, [-x0, y0 - 0.2, z0], [x0, y0 - 0.2, z0], [x1, y1 - 0.2, z1], [-x1, y1 - 0.2, z1], 300 + i); }
  if (deck.f.length) out.push(part(deck, { c: (f) => (f.ny < 0 ? coat.rib : coat.plank[2]), surf: 'timber', v: 0.08 }));
  // The flat of her stern: rows of windows, lamps, a rudder.
  if (h.from <= 0 && !small) {
    const back: Poly = { p: [], f: [], g: [] }, rows = l === 2 ? 2 : 6; for (let j = 0; j < rows; j++) { const a = g.at(0, j / rows, 1), b = g.at(0, (j + 1) / rows, 1); if ((j + 0.5) / rows > left(h, 0.02, k0)) continue; quad(back, [-a[0], a[1], a[2]], [-b[0], b[1], b[2]], [b[0], b[1], b[2]], [a[0], a[1], a[2]], j); quad(back, [-a[0], a[1], a[2] + 0.2], [a[0], a[1], a[2] + 0.2], [b[0], b[1], b[2] + 0.2], [-b[0], b[1], b[2] + 0.2], 40 + j); }
    if (back.f.length) out.push(part(back, { c: (f) => (f.y < foul ? coat.foul : f.g % 2 ? coat.plank[0] : coat.plank[1]), surf: 'timber' }));
    if (l < 2 && s.castle && h.strip < 0.4) { const panes: Poly[] = [], frames: Poly[] = []; for (const [y, k] of s.castle > 5 ? [[g.top(0) - s.castle * 0.34, 5], [g.top(0) - s.castle * 0.74, 6]] as const : [[g.top(0) - s.castle * 0.5, 4]] as const) { const w = Math.abs(g.at(0, (y - g.low(0)) / (g.top(0) - g.low(0)), 1)[0]) * 1.7, z = g.at(0, (y - g.low(0)) / (g.top(0) - g.low(0)), 1)[2]; for (let i = 0; i < k; i++) { const x = ((i + 0.5) / k - 0.5) * w; panes.push(box((w / k) * 0.62, 1.1, 0.16, [x, y - 0.5, z - 0.05])); } frames.push(box(w * 1.06, 0.2, 0.34, [0, y - 0.78, z - 0.08]), box(w * 1.06, 0.2, 0.34, [0, y + 0.66, z - 0.08])); } out.push(part(join(...panes), { c: '#171412', surf: 'none', v: 0.02 }), part(join(...frames), { c: coat.band2, surf: 'timber' })); }
    if (l < 2) out.push(part(xf(block(0.3, s.D * 0.72, s.L * 0.035 + 0.6, { bev: 0.04 }), { p: [0, s.D * 0.38, -s.L / 2 - s.L * 0.02 - 0.5] }), { c: coat.rib, surf: 'timber' }));
  }
  if (small && l < 2) out.push(part(join(...many(3, (i) => { const t = 0.28 + i * 0.22; return box(Math.abs(g.at(t, 0.7, 1)[0]) * 1.9, 0.06, 0.3, [0, s.D * 0.6, (t - 0.5) * s.L]); })), { c: coat.plank[2], surf: 'timber' }));
  // Her rail, post by post, where it has held.
  if (l === 0 && !small) { const posts: Poly[] = []; for (let i = 0; i < n; i++) for (const side of [-1, 1]) { const t = T(i + 0.5); if (left(h, t, k0 + side) < 1 || t > 0.97) continue; const p = g.at(t, 1, side); posts.push(box(0.14, 0.9, 0.14, [p[0] * 0.98, p[1], p[2]])); if (r() > h.holes) { const a = g.at(T(i), 1, side), b = g.at(T(i + 1), 1, side); posts.push(pole([a[0] * 0.98, a[1] + 0.9, a[2]], [b[0] * 0.98, b[1] + 0.9, b[2]], 0.09, 0.09, 4)); } } if (posts.length) out.push(part(join(...posts), { c: coat.band2, surf: 'timber' })); }
  return l === 2 ? clearly(out, 0.3) : out;
}
/** Masts, yards, torn or whole sails, and the ropes that hold them. */
export function rig(kind: ShipKind, h: Hurt, coat: Coat, seed: number, l: Level): Prop {
  const s = SHIPS[kind], g = lines(s), r = rnd(seed + 5), wood: Poly[] = [], ropes: Poly[] = [], one: Poly[] = [], two: Poly[] = [], out: Prop = [], tops: V3[] = [], whole = h.rig >= 1, thick = l === 2 ? 1.5 : 1;
  for (const [t, high, yards] of s.masts) {
    if (t < h.from + 0.03 || t > h.to - 0.03) continue; const stands = whole ? 1 : h.rig * (0.35 + r() * 0.95); if (stands < 0.12) continue; const k = Math.min(1, stands), lean = whole ? 0 : (r() - 0.5) * 0.22, rake = whole ? -0.03 : (r() - 0.5) * 0.18, y0 = g.deck(t), z = (t - 0.5) * s.L, H = high * k, tip: V3 = [lean * H, y0 + H, z + rake * H], on = (q: number): V3 => [lean * H * q, y0 + H * q, z + rake * H * q], R = high * 0.0115 * thick;
    wood.push(pole([0, y0 - s.D * 0.4, z], tip, R * 1.15, R * (1 - 0.45 * k), l === 2 ? 4 : 8)); if (k >= 0.62) { tops.push(tip); if (l < 2 && high > 20) wood.push(xf(loft([{ y: -0.4, r: R * 2 }, { y: 0.3, r: R * 4.4 }, { y: 1.1, r: R * 4.6 }], { n: l ? 6 : 10 }), { p: on(0.62 / k) })); }
    for (let i = 0; i < yards; i++) {
      const q = (0.5 + (i * 0.42) / Math.max(1, yards - 1 || 1)) / k; if (q > 0.97 || (!whole && r() < 0.28)) continue; const w = high * (0.34 - i * 0.07), c = on(q), slip = whole ? 0 : (r() - 0.5) * 0.9, dz = R * 2; wood.push(pole([c[0] - w * Math.cos(slip), c[1] - w * Math.sin(slip), c[2] + dz], [c[0] + w * Math.cos(slip), c[1] + w * Math.sin(slip), c[2] + dz], R * 0.55, R * 0.45, l === 2 ? 3 : 5));
      // A sail: full of wind, or what is left of it, in strips.
      const len = high * (i === 0 ? 0.36 : 0.3) * (whole ? 1 : 0.3 + r() * 0.6), cols = whole ? (l === 2 ? 3 : 6) : l === 2 ? 3 : 8, belly = whole ? w * 0.34 : w * 0.08; for (let a = 0; a < cols; a++) { const u0 = (a / cols) * 2 - 1, u1 = ((a + 1) / cols) * 2 - 1, full = whole ? 1 : r() < 0.3 ? 0.08 : 0.25 + r() * 0.9, P = (u: number, v: number): V3 => [c[0] + u * w * 0.92 * Math.cos(slip) * (1 + (whole ? 0.1 * v : 0)), c[1] + u * w * 0.92 * Math.sin(slip) - v * len, c[2] + dz + belly * Math.sin(v * 2.4) * (1 - 0.5 * u * u) + 0.1]; const parts = whole && l < 2 ? 3 : 1; for (let b = 0; b < parts; b++) { const v0 = (b / parts) * full, v1 = ((b + 1) / parts) * full * (whole ? 1 : 0.8 + r() * 0.2); (a % (whole ? 2 : 3) === 0 ? two : one).push(leaf(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, whole ? v1 : v1 * (0.6 + r() * 0.5)))); } }
    }
    if (l < 2 && k > 0.5) for (const side of [-1, 1]) for (let i = 0; i < (l ? 2 : 4); i++) { if (!whole && r() > h.rig + 0.2) continue; const f = g.at(Math.max(h.from, Math.min(h.to, t - 0.05 + i * 0.022)), 1, side); ropes.push(along(slung(on(0.6 / k), f, whole ? 0 : 0.5), l ? 0.07 : 0.045, whole ? 1 : 3, 3)); }
  }
  for (let i = 1; i < tops.length; i++) if (l < 2) ropes.push(along(slung(tops[i - 1]!, tops[i]!, whole ? 0.8 : 3), l ? 0.08 : 0.05, 5, 3));
  if (s.sprit && h.to >= 1 && (whole || r() < 0.75)) { const p = g.at(1, 0.86, 1), k = whole ? 1 : 0.5 + r() * 0.5, tip: V3 = [0, p[1] + s.sprit * 0.42 * k, p[2] + s.sprit * 0.9 * k]; wood.push(pole([0, p[1] - 0.6, p[2] - s.sprit * 0.15], tip, s.L * 0.008 * thick + 0.05, s.L * 0.005 * thick + 0.03, l === 2 ? 3 : 6)); if (tops.length && l < 2 && (whole || r() < 0.6)) ropes.push(along(slung(tops[tops.length - 1]!, tip, whole ? 0.3 : 2.5), l ? 0.08 : 0.05, 4, 3)); }
  const cl = l === 2 ? { clear: 0.3 } : {}; if (wood.length) out.push(part(join(...wood), { c: coat.rib, surf: 'timber', ...cl })); if (ropes.length) out.push(part(join(...ropes), { c: '#57503f', surf: 'none' })); const sway = (): number => (l === 2 ? 0 : 0.05);
  if (one.length) out.push(part(join(...one), { c: coat.sail, surf: 'cloth', sway, v: 0.08, ...cl })); if (two.length) out.push(part(join(...two), { c: coat.sail2, surf: 'cloth', sway, v: 0.08, ...cl }));
  // The Vhar put horns on everything.
  if (kind === 'war' && l < 2) { const horns: Poly[] = [...both((q) => tube([[q * 0.4, s.D + 3, s.L * 0.53], [q * 2.6, s.D + 5.6, s.L * 0.6], [q * 2.2, s.D + 9, s.L * 0.63]], [0.55, 0.4, 0.06], 6)), ...[0.12, 0.2, 0.28].flatMap((t) => both((q) => { const p = g.at(t, 1, q); return tube([p, [p[0] + q * 1.2, p[1] + 1.6, p[2]], [p[0] + q * 0.8, p[1] + 3.4, p[2]]], [0.24, 0.17, 0.03], 5); }))]; out.push(part(join(...horns), tone('bone', '#b9a98a', '#a39373', '#cabb9c'))); }
  return out;
}
/** Sand the water has laid against her, `L` long and `B` wide to one side. */
export function drift(L: number, B: number, seed: number, l: Level, sand: readonly [string, string] = ['#8b8578', '#7a7468']): Prop { const r = rnd(seed), k = r() * 6, p: Paint = { c: (f) => (f.g % 2 ? sand[0] : sand[1]), surf: 'sand', v: 0.03, top: 0.02 }, n = l === 0 ? 20 : 9, low = loft([{ y: -0.8, rx: B * 1.5, rz: L * 0.6 }, { y: 0.05, rx: B * 1.32, rz: L * 0.55 }, { y: B * 0.1, rx: B * 1.0, rz: L * 0.44 }, { y: B * 0.17, rx: B * 0.5, rz: L * 0.25 }], { n }); return [part({ ...low, p: low.p.map((v, i) => (i % 3 === 1 ? v : v * (1 + 0.14 * Math.sin(Math.atan2(low.p[i - (i % 3)]!, low.p[i - (i % 3) + 2]!) * 3 + k)))) }, p)]; }
/** What lies round her: a mast with its yard, planks, ribs, casks, an anchor as tall as a man and half in the sand. `y`: the ground there. */
export function strewnAbout(L: number, B: number, coat: Coat, seed: number, y: (x: number, z: number) => number, l: Level): Prop {
  const r = rnd(seed + 31), wood: Poly[] = [], pale: Poly[] = [], iron: Poly[] = [], out: Prop = [], spot = (k: number): readonly [number, number] => { const a = r() * 6.28; return [Math.sin(a) * B * (1.5 + r() * k), Math.cos(a) * L * (0.42 + r() * 0.3 * k)]; };
  if (L > 20) { const [x, z] = spot(0.9), a = r() * 3.14, m = L * (0.4 + r() * 0.25), dx = Math.sin(a) * m / 2, dz = Math.cos(a) * m / 2, R = L * 0.0062 + 0.05, g = y(x, z) + R * 0.5; wood.push(pole([x - dx, g, z - dz], [x + dx, g + 0.5, z + dz], R * 1.3, R * 0.8, l ? 5 : 9)); const q = m * 0.2; wood.push(pole([x + dx * 0.3 - dz / m * q * 2, g - 0.2, z + dz * 0.3 + dx / m * q * 2], [x + dx * 0.3 + dz / m * q * 2, g + 1.1, z + dz * 0.3 - dx / m * q * 2], R * 0.6, R * 0.5, 5)); }
  for (let i = 0, n = l === 0 ? 12 : 5; i < n; i++) { const [x, z] = spot(1.1); pale.push(xf(block(0.34, 0.1, 1.6 + r() * 3.2), { p: [x, y(x, z) + 0.08, z], r: [(r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3] })); }
  for (let i = 0, n = l === 0 ? 5 : 2; i < n; i++) { const [x, z] = spot(0.9), h = B * (0.35 + r() * 0.3), a = r() * 6.28, g = y(x, z) - 0.3; wood.push(finely('plain', () => tube([[x, g, z], [x + Math.sin(a) * h * 0.25, g + h * 0.6, z + Math.cos(a) * h * 0.25], [x + Math.sin(a) * h * 0.1, g + h * 1.25, z + Math.cos(a) * h * 0.1]], [0.2, 0.17, 0.09], 5))); }
  if (l === 0) { for (let i = 0; i < 4; i++) { const [x, z] = spot(0.7); out.push(part(xf(loft([{ y: -0.5, r: 0.3 }, { y: 0, r: 0.42 }, { y: 0.5, r: 0.3 }], { n: 10 }), { p: [x, y(x, z) + 0.2, z], r: [1.3 + r() * 0.5, r() * 6.28, 0] }), { c: coat.plank[i % 3]!, surf: 'timber' })); } }
  if (L > 30) { const [x, z] = spot(0.5), g = y(x, z), a = r() * 3.14, t = (p: Poly): Poly => xf(p, { p: [x, g - 0.4, z], r: [0.35, a, 0.2] }); iron.push(t(pole([0, 0, 0], [0, 3.4, 0], 0.15, 0.12, 6)), t(finely('plain', () => tube(many(9, (i): V3 => { const q = (i / 8 - 0.5) * 2.5; return [Math.sin(q) * 1.5, 1.5 - Math.cos(q) * 1.5, 0]; }), many(9, (i) => 0.07 + 0.1 * Math.sin((i / 8) * 3.14)), 5))), t(pole([0, 3, -1.1], [0, 3, 1.1], 0.14, 0.14, 5))); }
  if (wood.length) out.push(part(join(...wood), { c: coat.rib, surf: 'timber' })); out.push(part(join(...pale), { c: (f) => coat.plank[f.g % 3]!, surf: 'timber' })); if (iron.length) out.push(part(join(...iron), { c: '#5b4436', surf: 'metal' })); return out;
}
