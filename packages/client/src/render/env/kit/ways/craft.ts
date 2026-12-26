import { mulberry32 } from '@frontier/shared';
import { byBuilt } from '../../../materials/way.ts';
import { block, isFine, join, loft, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { gableEnd, hollow, iron, lit, moved, skin, stone, THATCH, THATCH_DARK, timber, extrude, type Detail, type HouseSpec, type RoofSpec } from '../carpentry.ts';
import { planted } from '../greens.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/**
 * Carpentry at true measure: the same calls as carpentry.ts, so every house of the kit comes over by itself. A door is as high as a
 * door, a window as deep in its wall as a window, a frame flush with what it holds, a roof as thick as what it is laid with. Three
 * hands build with it (materials/way.ts): sober, harsh, painted; they differ in the numbers below and in how much has gone to ruin.
 */
interface Hand {
  door: readonly [wide: number, high: number]; post: number; rail: number; brace: number; proud: number; /** Metres from stud to stud. */ stud: number;
  /** Tiles: how thick, how far one course shows, how ragged its edge, how many have slipped. */ tile: readonly [thick: number, course: number, rag: number, slipped: number];
  thatch: number; sag: number; over: number; lean: number; foot: number;
  /** How many of the houses stand on a ground floor of stone, and how many have boards above instead of loam. */ rubble: number; boards: number;
  shutters: number; /** Loam that has fallen off, boards that hang. */ ruin: number;
}
const HAND: Hand = byBuilt<Hand>(
  { door: [0.82, 0.84], post: 0.2, rail: 0.17, brace: 0.13, proud: 0.022, stud: 0.92, tile: [0.075, 0.34, 0.018, 0.02], thatch: 0.32, sag: 0.007, over: 0.66, lean: 0.22, foot: 0.8, rubble: 0.4, boards: 0.14, shutters: 0.42, ruin: 0.12 },
  { door: [0.82, 0.83], post: 0.22, rail: 0.18, brace: 0.14, proud: 0.03, stud: 1.25, tile: [0.085, 0.42, 0.045, 0.1], thatch: 0.36, sag: 0.02, over: 0.52, lean: 0.8, foot: 1, rubble: 0.62, boards: 0.6, shutters: 0.7, ruin: 0.8 },
  { door: [0.97, 0.95], post: 0.25, rail: 0.21, brace: 0.168, proud: 0.05, stud: 1.32, tile: [0.125, 0.46, 0.012, 0], thatch: 0.42, sag: 0.004, over: 0.82, lean: 0.03, foot: 0.95, rubble: 0.42, boards: 0.12, shutters: 0.72, ruin: 0.04 },
);
export const LEAN = HAND.lean;
/** Edges are taken off by a plane, as broad as a thumb, where the painted way wants a line of light to run along them. */
const PLANED = byBuilt(0.008, 0.008, 0.017);
/** Painted: no two houses of a street have the same coat, and none of them is loud. Loam in warm tones, a roof of slate, tile or old shingle, one colour for all the woodwork that opens. */
const COATS = { loam: ['#dcc69a', '#cfa468', '#d8cdb6', '#c49272', '#c7b98c', '#dbb488', '#b9b7a0'], roof: ['#546a80', '#97503a', '#7c6a56', '#5f7484', '#a5613f', '#6a6a5c'], wood: ['#2f6470', '#8a3a30', '#4b6a3c', '#b07a2e', '#3e5684', '#7a5a3c'], cloth: ['#8c3530', '#2f5c74', '#b8893a', '#55703c'] } as const;
const blend = (a: string, b: string, t: number): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
/** What somebody has chosen for a house, leaning towards what the country builds with. */
const coat = (kind: keyof typeof COATS, own: string, k: number, much: number): string => blend(own, COATS[kind][Math.floor(k * 0.9999 * COATS[kind].length)]!, much);
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dice = (...n: number[]): number => { const s = Math.sin(n.reduce((a, b, i) => a + b * (12.9898 + i * 37.719), 4.1)) * 43758.5453; return s - Math.floor(s); };
const plankOf = (c: string): Paint => ({ c, v: 0.1, top: 0.06, surf: 'timber' });
const DOOR = byBuilt('#4d3d30', '#352b23', '#54382a'), BOARD = byBuilt('#6a5d4d', '#40382f', '#6e5540');
/** What the door of the house in hand is painted with. */
let leafTone: string = DOOR;
let PAINTS: boolean = byBuilt(false, false, true);
/** What is built in here keeps the kit's own colours: another country puts its own in their place, and knows them by name (city/culture.ts). */
export function plainly<T>(build: () => T): T { const was = PAINTS; PAINTS = false; try { return build(); } finally { PAINTS = was; } }

// ── Roofs ───────────────────────────────────────────────────────────────────────
interface Lie { D: number; low: number; full: number; slope: number; x1: number; th: number; seed: number }
/** One side, laid in courses that hang a finger's breadth over each other; no two tiles end quite alike, and where one has slipped the next one lies bare. */
function laid(o: Lie, s: number, d: Detail): Poly {
  const { D, low, full, slope, x1, seed } = o, [th, course, rag, slipped] = HAND.tile, long = Math.hypot(D, full), N = d ? 1 : Math.max(4, Math.min(16, Math.round(long / course))), m = d ? 1 : Math.max(6, Math.min(26, Math.round((x1 * 2) / 0.42))), out: Poly[] = [];
  const nx = slope / Math.hypot(1, slope), ny = 1 / Math.hypot(1, slope), at = (t: number, up: number, x: number): V3 => [x * s, low + full * t + ny * up, s * (D * (1 - t) + nx * up)];
  for (let c = 0; c < N; c++) {
    const p: Poly = { p: [], f: [], g: [], crease: 30 }; let g = 0;
    for (let i = 0; i < m; i++) {
      // Each tile by itself, so that its lower edge may end where it likes.
      const k = dice(seed, c, i, s), gone = !d && k < slipped && c > 0, a = -x1 + (2 * x1 * i) / m, b = -x1 + (2 * x1 * (i + 1)) / m, t0 = c / N + (d ? 0 : ((k - 0.5) * 2 * rag + (gone ? 0.6 * course : 0)) / long), t1 = Math.min(1, (c + 1) / N + 0.02), up = th * (0.86 + 0.3 * dice(k, 3)), n = p.p.length / 3;
      p.p.push(...at(t0, c ? th * 0.2 : -0.03, a), ...at(t0, c ? th * 0.2 : -0.03, b), ...at(t0, up, a), ...at(t0, up, b), ...at(t1, th * 0.42, a), ...at(t1, th * 0.42, b));
      p.f.push(n, n + 1, n + 3, n, n + 3, n + 2, n + 2, n + 3, n + 5, n + 2, n + 5, n + 4); p.g.push(g, g, g + 1, g + 1); g += 2;
    }
    out.push(p);
  }
  const p = join(...out); p.lie = unit([0, 1, s * slope]);
  return p;
}
/** One side of reed or straw: cut straight at the eaves, dressed flat, a little fuller in the middle. */
function dressed(o: Lie, s: number, top: number, d: Detail): Poly {
  const { D, low, full, slope, x1, th, seed } = o, soft = byBuilt(0.5, 0.85, 0.75), U = d ? [-1, 0, 1] : [-1, -0.985, -0.95, -0.88, -0.77, -0.68, -0.55, -0.44, -0.31, -0.2, -0.07, 0.06, 0.17, 0.3, 0.42, 0.56, 0.66, 0.79, 0.87, 0.95, 0.985, 1], h = Math.hypot(1, slope), nose = [[-0.34, 0], [0, -0.01], [0.035, 0.09], [0.02, 0.74], [-0.05, 0.93], [-0.16, 1]] as const, up = d ? 1 : 5, rough = byBuilt(0.018, 0.05, 0.03);
  const p = skin(U.length - 1, nose.length + up - 1, (i, j) => {
    const u = U[i]!, x = u * x1, e = Math.max(0, (Math.abs(u) - 0.94) / 0.06), round = Math.sqrt(Math.max(0, 1 - e * e * soft)), wave = rough * (Math.sin(x * 1.3 + seed) + 0.7 * Math.sin(x * 4.1 + seed * 1.7)), thick = th * round;
    if (j < nose.length) { const [a, b0] = nose[j]!, z = D + a + wave, b = b0 - (j < 3 && !d ? (dice(i, seed, s) - 0.3) * byBuilt(0.10, 0.22, 0.17) * (j === 2 ? 0.4 : 1) : 0); return [x * s, low - (z - D) * slope + b * thick * h * 0.94, s * z]; }
    const t = 0.06 + 0.94 * ((j - nose.length + 1) / up), z = D * (1 - t);
    return [x * s, Math.min(top + 0.02, low + full * t + thick * 1.04 + rough * 1.2 * Math.sin(x * 1.9 + t * 7 + seed)), s * z];
  }, 58);
  p.lie = unit([0, 1, s * slope]);
  return p;
}
export function gableRoof(r: RoofSpec, d: Detail): Prop {
  const thatch = r.kind === 'thatch', over = (r.over ?? 0.45) * HAND.over, ends = (r.ends ?? 0.4) * HAND.over, th = thatch ? HAND.thatch : HAND.tile[0], D = r.span / 2 + over, slope = r.rise / (r.span / 2), low = r.eave - over * slope, x1 = r.len / 2 + ends, full = r.rise + over * slope, top = low + full + th;
  const rnd = mulberry32(Math.round(r.len * 31 + r.span * 17 + r.rise * 7)), seed = rnd() * 6, dip = r.len * HAND.sag, off = (rnd() - 0.5) * 0.6, out: Prop = [];
  const sag = (p: Poly): Poly => (d || p.p.length === 0 ? p : warp(p, (x, y, z) => { const q = Math.min(1, Math.abs(x / x1 - off * 0.4)); return [x, y - dip * (1 - q * q) * Math.max(0, (y - low) / full), z]; }));
  const o: Lie = { D, low, full, slope, x1, th, seed }, moss = byBuilt('#5d6044', '#3f4531', '#5a6240');
  // Moss sits where water stays: low down, and never in one line.
  const skinPaint: Paint = thatch ? { c: (f) => (f.ny < -0.15 ? THATCH_DARK : dice(Math.round(f.x * 0.8), Math.round(f.y * 0.8), Math.round(f.z * 0.8) + seed) < byBuilt(0.14, 0.34, 0.08) ? moss : THATCH), v: 0.05, top: 0.06, surf: 'thatch' } : { c: (f) => { const k = dice(Math.round(f.x * 2.3), Math.round(f.y * 3), Math.round(f.z * 2.3) + seed); return k < byBuilt(0.05, 0.12, 0.014) ? moss : k > 0.93 && !PAINTS ? '#6d6458' : r.color; }, v: byBuilt(0.1, 0.14, 0.1), top: 0.06, surf: 'slate' };
  for (const s of [-1, 1]) out.push(part(sag(thatch ? dressed(o, s, top, d) : laid(o, s, d)), skinPaint));
  if (!d) out.push(part(sag(join(...[-1, 1].map((s) => skin(6, 1, (i, j) => [(-x1 + (x1 * i) / 3) * s, low + full * j + 0.005, s * D * (1 - j)], 40, true)))), { c: '#3a3029', v: 0.06, surf: 'timber' }));
  // The ridge: a saddle of the same stuff, or a row of half round tiles.
  if (thatch) {
    const m = d ? 1 : Math.max(6, Math.round(x1 * 1.6)), K = [-1, -0.97, -0.4, 0, 0.4, 0.97, 1], w = byBuilt(0.42, 0.34, 0.5);
    out.push(part(sag(skin(m, K.length - 1, (i, j) => { const x = -x1 * 0.995 + (x1 * 1.99 * i) / m, k = K[j]!, a = Math.abs(k), z = -k * (w + (d ? 0 : 0.025 * Math.sin(i * 2.7 + seed))); return [x, top + 0.075 - Math.abs(z) * slope * 0.95 + (a > 0.98 ? -0.07 : 0), z]; }, 60)), { c: THATCH_DARK, v: 0.05, surf: 'thatch' }));
    if (!d) out.push(part(sag(join(...[-1, 1].flatMap((s) => [w * 0.5, w * 0.86].map((z) => tube([[-x1 * 0.98, top + 0.1 - z * slope * 0.95, s * z], [0, top + 0.1 - z * slope * 0.95, s * z], [x1 * 0.98, top + 0.1 - z * slope * 0.95, s * z]], [0.014], 4))))), { c: '#5b4b38', v: 0.08, surf: 'timber' }));
  } else {
    const n = d ? 1 : Math.max(5, Math.round((x1 * 2) / 0.4)), len = (x1 * 2) / n;
    out.push(part(sag(join(...Array.from({ length: n }, (_, k) => xf(loft([{ y: 0, rx: 0.055, rz: 0.12 }, { y: len + 0.03, rx: 0.065, rz: 0.135 }], { n: d ? 5 : 8, cut: true }), { r: [0, 0, -Math.PI / 2], p: [-x1 + k * len, top - 0.03, 0] })))), { c: r.color, v: 0.1, top: 0.08, surf: 'slate' }));
  }
  // A board up the edge of the gable, no thicker than a board. It ends at the ridge.
  const bh = byBuilt(0.17, 0.2, 0.24), t0 = thatch ? th * 0.35 : -0.02;
  if (!thatch || byBuilt(false, true, true)) out.push(part(sag(join(...[-1, 1].flatMap((e) => [-1, 1].map((s) => { const a = e * (x1 - (thatch ? 0.16 : 0.0)), b = a - e * 0.045; return extrude([[s * D, low + t0 - bh], [s * D, low + t0 + 0.02], [0, low + full + t0 + 0.02], [0, low + full + t0 - bh]], Math.min(a, b), Math.max(a, b)); })))), { ...plankOf(BOARD), surf: d ? undefined : 'timber' }));
  // The feet of the rafters.
  if (!d && !thatch) { const count = Math.max(3, Math.round((x1 * 2) / 0.62)); out.push(part(sag(join(...[-1, 1].flatMap((s) => Array.from({ length: count }, (_, k) => xf(block(0.075, 0.1, 0.42, { bev: 0 }), { r: [s * Math.atan(slope), 0, 0], p: [-x1 + ((k + 0.5) * 2 * x1) / count, low - 0.045 + 0.16 * slope, s * (D - 0.17)] }))))), { c: '#4a3e32', v: 0.08, surf: 'timber' })); }
  return out;
}

// ── Doors and windows ───────────────────────────────────────────────────────────
/** Order matters to openDoor: frame, leaf, iron, step. */
export function door(w0: number, h0: number, p: V3, yaw = 0, _arch = false): Prop {
  const w = w0 * HAND.door[0], h = h0 * (h0 > 2 ? HAND.door[1] : 1), t = { p, r: [0, yaw, 0] as V3 }, n = Math.max(4, Math.round(w / 0.19)), b = w / n, big = w > 1.6;
  const leaf = isFine() ? join(...Array.from({ length: n }, (_, i) => xf(block(b - 0.007, h - 0.02 - dice(i, w) * 0.015, 0.05, { y0: 0.02, bev: 0.006 }), { p: [-w / 2 + (i + 0.5) * b, 0, dice(i, 4) * 0.006] }))) : block(w, h, 0.06, { y0: 0 });
  const post = HAND.post * 0.72, strap = big ? 0.8 : 0.72;
  return [
    part(xf(join(...[-1, 1].map((s) => xf(block(post, h + 0.1, 0.13, { y0: 0 }), { p: [s * (w / 2 + post / 2), 0, 0.01] })), xf(block(w + post * 2 + 0.1, post * 1.15, 0.15), { p: [0, h + post * 0.55, 0.015] })), t), timber),
    part(xf(leaf, t), { ...plankOf(leafTone), v: 0.12 }),
    part(xf(join(...[0.2, 0.78].map((y) => xf(block(w * strap, 0.045, 0.014), { p: [-w * (1 - strap) / 2, h * y, 0.036] })), xf(tube(Array.from({ length: 7 }, (_, i): V3 => [Math.sin((i / 6) * Math.PI * 2) * 0.045, Math.cos((i / 6) * Math.PI * 2) * 0.045, 0]), [0.009], 4), { p: [w * 0.36, h * 0.47, 0.045] })), t), iron),
    part(xf(block(w + 0.34, 0.13, 0.42, { bev: 0.02, y0: -0.12 }), { p: [p[0] + Math.sin(yaw) * 0.2, p[1], p[2] + Math.cos(yaw) * 0.2], r: [0, yaw, 0] }), { ...stone(9), surf: 'stone' }),
  ];
}
/** Deep in the wall: a frame as broad as a hand, glass in lead behind it, a sill one could just stand a cup on. */
export function windowAt(w0: number, h0: number, p: V3, yaw: number, d: Detail, shutter: string | null = PAL.teal, /** Somebody always sits behind this one: it is never shut. */ awake = false): Prop {
  const w = w0 * byBuilt(0.84, 0.72, 0.98), h = h0 * byBuilt(1.02, 0.9, 1.08), t = { p, r: [0, yaw, 0] as V3 }, k = dice(p[0], p[1], p[2], yaw), closed = !awake && shutter !== null && k < HAND.shutters * 0.6, has = shutter !== null && k < HAND.shutters;
  const wood = byBuilt('#6b6152', '#453d34', shutter ?? '#5b4a38'), leaf = (x: number, turn: number, drop = 0): Poly => { const lw = w * 0.5, n = 3; return xf(join(...Array.from({ length: n }, (_, i) => xf(block(lw / n - 0.006, h * 1.02 - dice(i, k) * 0.02, 0.028, { bev: d ? 0 : 0.005 }), { p: [-lw / 2 + ((i + 0.5) * lw) / n, 0, 0] })), ...[-0.3, 0.3].map((y) => xf(block(lw * 0.94, 0.06, 0.02), { p: [0, h * y, 0.022] }))), { p: [x, drop, 0.045], r: [0, 0, turn] }); };
  if (d) return [closed ? part(xf(block(w, h, 0.06), t), plankOf(wood)) : part(xf(block(w, h, 0.05), t), lit)];
  const f = byBuilt(0.065, 0.065, 0.088), out: Prop = [part(xf(join(...[-1, 1].map((s) => xf(block(f, h + f * 2, 0.1, { bev: PLANED * 0.8 }), { p: [s * (w / 2 + f / 2), 0, 0] })), xf(block(w + f * 2, f, 0.1, { bev: PLANED * 0.8 }), { p: [0, h / 2 + f / 2, 0] }), xf(block(w + f * 2 + byBuilt(0.07, 0.07, 0.1), byBuilt(0.05, 0.05, 0.075), byBuilt(0.15, 0.15, 0.19), { bev: byBuilt(0.01, 0.01, 0.016) }), { p: [0, -h / 2 - 0.025, 0.02] })), t), timber)];
  if (closed) {
    out.push(part(xf(join(leaf(-w / 4, 0), leaf(w / 4, HAND.ruin > 0.5 && k < 0.12 ? -0.05 : 0)), t), plankOf(wood)));
    // Shutters never quite meet: whoever is up late has a line of light between them.
    out.push(part(xf(xf(block(0.011, h * 0.9, 0.03, { bev: 0 }), { p: [0, 0, 0.047] }), t), lit));
  }
  else {
    // The glass stands a hand behind the face of the frame; small panes, because large ones cannot be had.
    const cols = Math.max(2, Math.round(w / 0.2)), rows = Math.max(3, Math.round(h / 0.22)), bars = [...Array.from({ length: cols - 1 }, (_, i) => xf(block(i === (cols >> 1) - 1 && cols % 2 === 0 ? 0.04 : 0.014, h, 0.02, { bev: 0 }), { p: [-w / 2 + ((i + 1) * w) / cols, 0, 0.012] })), ...Array.from({ length: rows - 1 }, (_, i) => xf(block(w, 0.012, 0.02, { bev: 0 }), { p: [0, -h / 2 + ((i + 1) * h) / rows, 0.012] }))];
    out.push(part(xf(block(w, h, 0.02, { bev: 0 }), { p: [p[0] - Math.sin(yaw) * 0.012, p[1], p[2] - Math.cos(yaw) * 0.012], r: [0, yaw, 0] }), lit), part(xf(join(...bars), t), { c: byBuilt('#4b463f', '#2f2c29', '#4a3f34'), v: 0.04, surf: 'timber' }));
    if (has) out.push(part(xf(join(leaf(-w * 0.75 - f, 0), leaf(w * 0.75 + f, HAND.ruin > 0.5 && k > 0.3 ? -0.09 : 0, HAND.ruin > 0.5 && k > 0.3 ? -0.04 : 0)), t), plankOf(wood)));
  }
  if (PAINTS && !closed && yaw === 0 && p[1] > 1 && dice(k, 23) < 0.34) out.push(...sill(w, [p[0], p[1] - h / 2 - 0.02, p[2] + 0.12], k));
  return out;
}
/** Somebody waters it. */
export function sill(w: number, p: V3, k: number): Prop {
  const n = Math.max(3, Math.round(w / 0.2)), spots = Array.from({ length: n * 2 }, (_, i): V3 => [p[0] - w / 2 + ((i + 0.5) * w) / (n * 2), p[1] - 0.02, p[2] + 0.05 + (i % 2) * 0.06]);
  return [part(xf(block(w + 0.08, 0.15, 0.2, { bev: 0.012 }), { p: [p[0], p[1] - 0.085, p[2] + 0.07] }), plankOf(BOARD)), ...planted(mulberry32(Math.round(k * 1e6)), spots, k * 7 % 1 < 0.5 ? 'wildflower' : 'blossom', 0.3, ['#3f5a2a', '#58763a', '#7a9448'], ['#c4483e', '#d8a83c', '#e4dccb', '#8a5aa0'][Math.floor(k * 97) % 4]!)];
}
/** Straight up, one course standing out below its mouth, black where the smoke goes over it. */
export function chimney(p: V3, h: number, w0 = 0.62): Prop {
  const w = Math.min(w0 * byBuilt(0.84, 0.84, 0.97), byBuilt(0.86, 0.86, 1)), S: Paint = { ...stone(99), fade: [h + 0.1, h - 1.1, byBuilt(0.42, 0.3, 0.55)] };
  return [part(xf(join(block(w, h, w, { y0: 0, tx: 0.93, tz: 0.93 }), block(w * byBuilt(1.08, 1.08, 1.16), byBuilt(0.08, 0.08, 0.14), w * byBuilt(1.08, 1.08, 1.16), { y0: h - byBuilt(0.2, 0.2, 0.28), bev: PLANED * 1.8 })), { p }), { ...S, fade: [p[1] + h, p[1] + h - 1.2, byBuilt(0.42, 0.3, 0.55)] }), part(xf(block(w * 0.6, 0.02, w * 0.6, { y0: h - 0.005, bev: 0 }), { p }), { c: '#100e0d', v: 0, surf: 'none' })];
}

// ── Houses ──────────────────────────────────────────────────────────────────────
type Hole = readonly [x: number, half: number, y0: number, y1: number];
/** One wall's worth of frame, seen from outside: sill, rail, posts at the corners, studs that make way for doors and windows, a brace at each end. */
function frame(w: number, y0: number, y1: number, face: number, holes: readonly Hole[], corner: boolean, d: Detail): Poly[] {
  const out: Poly[] = [], T = 0.12, z = face - T / 2 + HAND.proud, bar = (x: number, y: number, bw: number, bh: number, r = 0, dz = 0): void => { out.push(xf(block(bw, bh, T, { bev: d ? 0 : PLANED }), { p: [x, y, z + dz], r: [0, 0, r] })); }, h = y1 - y0, { post, rail, brace } = HAND;
  if (corner) for (const s of [-1, 1]) bar(s * (w / 2 - post / 2 + HAND.proud), (y0 + y1) / 2, post, h);
  bar(0, y1 - rail / 2, w + 0.02, rail);
  // The sill ends at the posts of a door: nobody climbs over a beam to get into his own house.
  let at = -w / 2 - 0.01; for (const [x, half] of holes.filter(([, , a, b]) => a <= y0 && b > y0 + rail).sort((a, b) => a[0] - b[0])) { if (x - half - at > 0.05) bar((at + x - half) / 2, y0 + rail / 2, x - half - at, rail); at = x + half; }
  if (w / 2 + 0.01 - at > 0.05) bar((at + w / 2 + 0.01) / 2, y0 + rail / 2, w / 2 + 0.01 - at, rail);
  if (d) return out;
  const free = (x: number, a: number, b: number): boolean => !holes.some(([hx, half, h0, h1]) => Math.abs(x - hx) < half + 0.1 && a < h1 && b > h0);
  const n = Math.max(1, Math.round((w - post) / HAND.stud)), step = (w - post) / n, mid = y0 + h * 0.52;
  for (let i = 1; i < n; i++) { const x = -w / 2 + post / 2 + i * step; if (free(x, y0, y1)) bar(x, (y0 + y1) / 2, post * 0.62, h - rail * 2, 0, -0.004); else { const over = Math.max(...holes.filter(([hx, half]) => Math.abs(x - hx) < half + 0.1).map(([, , , b]) => b)); if (y1 - over > 0.5) bar(x, (over + 0.12 + y1 - rail) / 2, post * 0.55, y1 - rail - over - 0.12, 0, -0.004); } }
  // Between the studs a rail halfway up, broken where there is a window.
  const cuts = holes.filter(([, , a, b]) => mid > a - 0.1 && mid < b + 0.1).map(([x, half]) => [x - half - 0.07, x + half + 0.07] as const).sort((a, b) => a[0] - b[0]); let from = -w / 2;
  for (const [a, b] of [...cuts, [w / 2, w / 2] as const]) { if (a - from > 0.35) bar((from + a) / 2, mid, a - from, post * 0.55, 0, -0.008); from = Math.max(from, b); }
  // From the foot of the post up to the rail, or from its head down.
  for (const s of [-1, 1]) { const lx = Math.min(step * 0.98, 1.1), x0 = s * (w / 2 - post), x = x0 - (s * lx) / 2; if (!free(x, y0, y1) || !free(x0 - s * lx * 0.9, y0, y1)) continue; const l = Math.hypot(lx, h - rail * 2); bar(x, (y0 + y1) / 2, brace, l * 0.99, s * Math.atan2(lx, h - rail * 2) * (byBuilt(1, 1, -1)), -0.012); }
  return out;
}
const DEEP = 0.9;
/** Timber-framed building, door on +z, body inside w x d: the measures of carpentry.ts, built by somebody who has built one before. */
export function house(o: HouseSpec, d: Detail): Prop {
  const out: Prop = [], foot = Math.max(0.28, (o.footing ?? 0.55) * HAND.foot * 0.8), jet = (o.jetty ?? 0) * 0.9, floor = o.floor ?? o.wall, W = o.w - byBuilt(0.3, 0.3, 0.2), D = o.d - byBuilt(0.3, 0.3, 0.2), W2 = W + jet * 1.2, D2 = D + jet * 2, two = floor < o.wall;
  const die = dice(o.w, o.d, o.wall, o.doorX ?? 0), rubble = o.gableFront === undefined && !two ? die < HAND.rubble * 0.7 : die < HAND.rubble, boards = dice(die, 7) < HAND.boards, plaster = PAINTS ? coat('loam', o.plaster ?? '#a2977f', dice(die, 11), 0.78) : o.plaster ?? '#a2977f', roof = PAINTS && o.roof.kind !== 'thatch' ? { ...o.roof, color: coat('roof', o.roof.color, dice(die, 13), 0.74) } : o.roof;
  const sh = o.shutter === undefined ? (PAINTS ? coat('wood', PAL.teal, dice(die, 17), 0.85) : PAL.teal) : o.shutter !== null && PAINTS ? coat('wood', o.shutter, dice(die, 17), 0.8) : o.shutter;
  leafTone = PAINTS && sh && dice(die, 19) < 0.62 ? blend(sh, DOOR, 0.35) : DOOR;
  const gap = [o.doorX ?? 0, (o.doorW ?? 1.3) * HAND.door[0] + 0.12, (o.doorH ?? 2.45) * HAND.door[1] + 0.12] as const, open = o.open === true && !d && !o.noDoor;
  const S: Paint = { ...stone(rubble ? floor : foot + 0.4, '#827a6b', '#665f53'), surf: 'brick' };
  out.push(part(open ? hollow(o.w - 0.1, o.d - 0.1, -DEEP, foot, 0.34, [gap[0], gap[1] + 0.06, gap[2]]) : block(o.w - 0.1, foot + DEEP, o.d - 0.1, { bev: d ? 0 : 0.02, y0: -DEEP }), S));
  // Rain that jumps up from the ground, and a green breath of damp where it stays.
  const loam: Paint = { c: plaster, v: 0.03, top: 0.03, fade: [foot, foot + 1.25, byBuilt(0.5, 0.34, 0.6)], surf: 'plaster' }, planks: Paint = { ...plankOf(BOARD), v: 0.13 }, below = rubble && !(boards && !two) ? { ...S, fade: [foot, foot + 1.4, 0.7] as const } : boards && !two ? planks : loam, above = boards ? planks : { ...loam, fade: [floor, floor + 0.9, 0.82] as const };
  const box = (w: number, dd: number, a: number, b: number): Poly => block(w, b - a, dd, { y0: a, bev: 0 });
  /** Upright boards all round, each with an edge of its own. */
  const boarded = (w: number, dd: number, a: number, b: number): Poly => { const all: Poly[] = []; for (const [len, q, yaw] of [[w, dd / 2, 0], [w, dd / 2, Math.PI], [dd, w / 2, Math.PI / 2], [dd, w / 2, -Math.PI / 2]] as const) { const n = Math.round(len / 0.24), bw = len / n; for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * bw; if (yaw === 0 && !o.noDoor && a < 1 && Math.abs(x - gap[0]) < gap[1] / 2 + 0.02) continue; const k = dice(i, len, a); all.push(xf(xf(block(bw - 0.008, b - a - 0.04 + (k - 0.5) * 0.08, 0.025, { bev: 0 }), { p: [x, (a + b) / 2, q + 0.012 + (i % 2) * 0.012] }), { r: [0, yaw, 0] })); } } return join(...all); };
  out.push(part(open ? hollow(W, D, foot, floor, 0.2, gap) : box(W, D, foot, floor), below));
  if (below === planks && !d) out.push(part(boarded(W, D, foot, floor), planks));
  if (jet > 0 || two) { out.push(part(box(W2, D2, floor, o.wall), above)); if (above === planks && !d) out.push(part(boarded(W2, D2, floor, o.wall), planks)); }
  const ridgeX = !o.gableFront, len = ridgeX ? W2 : D2, span = ridgeX ? D2 : W2, turn = (prop: Prop): Prop => (ridgeX ? prop : moved(prop, { r: [0, Math.PI / 2, 0] }));
  out.push(...turn([part(gableEnd(len - 0.04, span, o.wall, o.rise), boards ? planks : { c: plaster, v: 0.04, top: 0.03, surf: 'plaster' })]), ...turn(gableRoof({ len, span, eave: o.wall, rise: o.rise, ...roof }, d)));

  // ── Holes in the walls, by side: front, back, right, left ──
  const zf = D2 / 2, zg = D / 2, dh = (o.doorH ?? 2.45) * HAND.door[1], dw = (o.doorW ?? 1.3) * HAND.door[0], dx = o.doorX ?? 0, front = o.windows, above_ = front.filter(([, y]) => y > floor && y < o.wall), rear = o.rear ?? (above_.length ? above_ : [[-o.w * 0.22, 1.9] as const]), hole = (x: number, y: number): Hole => [x, 0.33, y - 0.46, y + 0.46];
  const holes: Hole[][] = [[...front.map(([x, y]) => hole(x, y)), ...(o.noDoor ? [] : [[dx, dw / 2 + 0.1, 0, dh + 0.12] as Hole])], rear.map(([x, y]) => hole(x, y)), (o.side ?? []).map(([z, y]) => hole(-z, y)), (o.side ?? []).map(([z, y]) => hole(z, y))], beams: Poly[] = [];
  const all = (w: number, dd: number, a: number, b: number): void => { for (const [i, [l, q, yaw]] of ([[w, dd / 2, 0], [w, dd / 2, Math.PI], [dd, w / 2, Math.PI / 2], [dd, w / 2, -Math.PI / 2]] as const).entries()) beams.push(...frame(l, a, b, q, holes[i]!.filter(([, , h0, h1]) => h0 < b && h1 > a), true, d).map((p) => xf(p, { r: [0, yaw, 0] }))); };
  if (below === loam) all(W, D, foot, floor); if ((two || jet > 0) && above !== planks) all(W2, D2, floor, o.wall);
  // The ends of the joists carry what stands out over the street.
  if (jet > 0 && !d) for (const s of [-1, 1]) for (let i = 0, n = Math.round(W2 / 0.62); i < n; i++) beams.push(xf(block(0.12, 0.14, jet + 0.32), { p: [-W2 / 2 + ((i + 0.5) * W2) / n, floor - 0.07, s * (zg + jet / 2 - 0.1)] }));
  // Gables: a collar, a post up to the ridge, and two that lean on it.
  if (!boards) for (const e of [-1, 1]) {
    const g: Poly[] = [], q = len / 2 - 0.05 + HAND.proud, slope = o.rise / (span / 2), stick = (x: number, y: number, bw: number, bh: number, r = 0): void => { g.push(xf(block(bw, bh, 0.1, { bev: d ? 0 : PLANED }), { p: [x, y, q], r: [0, 0, r] })); }, c = o.rise * 0.44;
    stick(0, o.wall + 0.02, span, HAND.rail); stick(0, o.wall + c, (span / 2 - c / slope) * 2 - 0.1, HAND.rail * 0.85); stick(0, o.wall + o.rise * 0.46, HAND.post * 0.7, o.rise * 0.84);
    if (!d) { for (const s of [-1, 1]) { const x = s * span * 0.235; stick(x, o.wall + c / 2, HAND.post * 0.6, c - 0.1); stick(s * span * 0.36, o.wall + (o.rise * 0.27) / 2, HAND.post * 0.55, o.rise * 0.24); } }
    beams.push(...g.map((p) => xf(p, { r: [0, (e * Math.PI) / 2 + (ridgeX ? 0 : Math.PI / 2), 0] })));
  }
  if (beams.length) out.push(part(join(...beams), { ...timber, v: 0.1, top: 0.05 }));
  if (o.noDoor) { /* Another part of the house has one. */ } else if (d) out.push(part(xf(block(dw, dh, 0.1, { y0: 0 }), { p: [dx, 0.05, zg] }), plankOf(DOOR))); else out.push(...(open ? openDoor : door)(o.doorW ?? 1.3, o.doorH ?? 2.45, [dx, 0.05, zg + 0.035]));
  leafTone = DOOR;
  for (const [i, [x, y]] of front.entries()) out.push(...windowAt(0.72, 0.82, [x, y, (y > floor ? zf : zg) + 0.02], 0, d, sh, !i));
  for (const [i, [z, y]] of (o.side ?? []).entries()) for (const s of [-1, 1]) out.push(...windowAt(0.7, 0.8, [s * ((y > floor ? W2 : W) / 2 + 0.02), y, z], (s * Math.PI) / 2, d, sh, !i));
  for (const [i, [x, y]] of rear.entries()) out.push(...windowAt(0.66, 0.76, [-x, y, -(y > floor ? D2 / 2 : D / 2) - 0.02], Math.PI, d, sh, !i));
  if (o.chimney) out.push(...chimney([o.chimney[0], o.wall * 0.8, o.chimney[1]], o.chimney[2] - o.wall * 0.8 + 0.35));
  // Where the loam has come off one sees what holds it: hazel, woven.
  if (!d && !boards && HAND.ruin > 0.05) { const r = mulberry32(Math.round(die * 1e5)), n = Math.round(HAND.ruin * 6); for (let i = 0; i < n; i++) { const up = two && r() < 0.5, y = up ? floor + 0.6 + r() * (o.wall - floor - 1) : foot + 0.5 + r() * 0.8, side = Math.floor(r() * 4), l = side < 2 ? (up ? W2 : W) : up ? D2 : D, q = (side < 2 ? (up ? D2 : D) : up ? W2 : W) / 2, x = (r() - 0.5) * (l - 1.4), a = 0.22 + r() * 0.4 * HAND.ruin, b = 0.18 + r() * 0.3; if (rubble && !up) continue; if (holes[side]!.some(([hx, half, h0, h1]) => Math.abs(x - hx) < half + a + 0.1 && y - b < h1 && y + b > h0)) continue; const yaw = [0, Math.PI, Math.PI / 2, -Math.PI / 2][side]!, N = 11, ring: number[] = [0, 0, 0], f: number[] = [], g: number[] = []; for (let k = 0; k < N; k++) { const w = (k / N) * Math.PI * 2, m = 0.7 + 0.45 * dice(k, x, y); ring.push(Math.cos(w) * a * m, Math.sin(w) * b * m, 0); f.push(0, k + 1, ((k + 1) % N) + 1); g.push(0); } out.push(part(xf({ p: ring, f, g }, { p: [x * Math.cos(yaw) + (q + 0.006) * Math.sin(yaw), y, -x * Math.sin(yaw) + (q + 0.006) * Math.cos(yaw)], r: [0, yaw, 0] }), { c: '#6b5a44', v: 0.05, surf: 'timber' })); } }
  return out;
}
/** A door that stands open: the frame, the step, and the leaf against the wall. */
export function openDoor(w0: number, h: number, p: V3): Prop {
  const w = w0 * HAND.door[0], [fr, leaf, bands, step] = door(w0, h, [0, 0, 0]), swing = { r: [0, -2.25, 0] as V3, p: [p[0] - w / 2 - 0.02, p[1], p[2] + 0.05] as V3 };
  return [part(xf(fr!.poly, { p }), fr!.paint), ...[leaf!, bands!].map((q) => part(xf(xf(q.poly, { p: [w / 2, 0, 0] }), swing), q.paint)), part(xf(step!.poly, { p }), step!.paint)];
}
/** Teeth on a wall: narrower, taller, further apart, as they are where somebody has to stand behind them. */
export const TOOTH = byBuilt(0.86, 0.9, 1);
/** A wall in one piece, whatever its upper edge has come to: stations from left to right, each with where it begins and ends. No joint runs up it from course to course, as it does where a wall is a row of boxes. */
export function standing(at: readonly (readonly [x: number, from: number, to: number])[], deep: number, narrower = 1): Poly {
  const z = deep / 2, k = z * narrower, face = skin(at.length - 1, 3, (i, j) => { const [x, a, b] = at[i]!; return [x, j === 0 || j === 3 ? a : b, j === 0 ? z : j === 1 ? k : j === 2 ? -k : -z]; }, 35);
  const end = (q: readonly [number, number, number], s: number): Poly => skin(1, 1, (i, j) => [q[0], j ? q[2] : q[1], (i ? -1 : 1) * s * (j ? k : z)], 35);
  return join(face, end(at[at.length - 1]!, 1), end(at[0]!, -1));
}
