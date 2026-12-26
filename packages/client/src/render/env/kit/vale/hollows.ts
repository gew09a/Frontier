import { GROWS } from '../../../materials/way.ts';
import { mulberry32, type Rng } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, plank, skin, timber, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import { bony, sacking, wheel } from './street.ts';

/** The quarry with its burrowkin, and the wood that belongs to the spiders. */
const TAU = Math.PI * 2;
const CHALK = '#8d8473', CHALK_DARK = '#5f584c';
/** Cut rock: paler where it was split last, green on the ledges, black where water runs down. */
const chalk = (h: number): Paint => ({ c: (f) => (f.ny > 0.7 ? '#5a5a40' : f.ny > 0.2 ? '#968c79' : f.g % 5 === 0 ? CHALK_DARK : CHALK), v: 0.06, top: 0.14, fade: [-0.5, h * 0.4, 0.62], surf: 'stone' });
const wax: Paint = { c: '#c4b48c', v: 0.05, top: 0.1, glow: 0.12, surf: 'none' };
const flame: Paint = { c: (f) => (f.ny > 0.3 ? '#ffd78a' : '#ffab46'), glow: 1, v: 0, surf: 'none' };

/** Split rock: pale where it broke last, ochre where water has sat in it, dark under every overhang, and green on whatever is flat enough. */
const crag = (seed: number): Paint => ({ c: (f) => { if (f.ny > 0.6) return GROWS ? (f.g % 3 ? '#626a44' : '#6f7350') : f.g % 3 ? '#6f7448' : '#858050'; if (f.ny < -0.35) return '#544c3f'; const k = Math.sin((f.g + seed) * 12.9898) * 43758.5453, b = k - Math.floor(k), band = Math.sin(f.y * 1.7 + f.x * 0.25 + seed) > 0.55; if (GROWS) return band ? '#8f8674' : b < 0.25 ? '#847c6e' : b < 0.6 ? '#978e7e' : '#a1988a'; return band ? '#a59776' : b < 0.25 ? '#857a68' : b < 0.6 ? '#a0947d' : '#b3a88f'; }, v: 0.06, top: 0.12, fade: [-1, 4, 0.66], surf: 'stone' });
/**
 * Rock that stands: a few broad faces from its foot to its head, crossed by the beds it was laid down in. Every bed
 * stands out a little or falls back a little, and where one ends there is a ledge. `r` how wide at the foot, `top` its height.
 */
export function bluff(r: Rng, at: V3, wide: number, deep: number, top: number, down: number, d: Detail, draw = 0.72): Poly {
  const n = d ? 9 : Math.round(13 + wide * 2.4), faces = Array.from({ length: 5 }, (_, i) => ({ a: ((i + (r() - 0.5) * 0.7) / 5) * TAU, d: 0.62 + r() * 0.42 })), lean = [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5], dip = 0.05 + r() * 0.05, way = r() * TAU, rows: { y: number; k: number; x: number; z: number; w: number }[] = [], row = (y: number, k: number, o: readonly number[]): void => { rows.push({ y, k, x: o[0]!, z: o[1]!, w: o[2]! }); };
  const from = -Math.min(0.8, down * 0.3), beds = Math.max(2, Math.round((top - from) / (d ? 2.6 : 1.35)));
  // Every bed has slid a little on the one below it.
  const loose = GROWS ? 0.3 : 1, slid = (): number[] => [(r() - 0.5) * 0.2 * loose, (r() - 0.5) * 0.2 * loose, (r() - 0.5) * 0.55 * loose];
  let y = from, k = 1, o = [0, 0, 0];
  row(-down, 1.06, o);
  for (let i = 0; i < beds; i++) { const h = ((top - from) / beds) * (0.7 + r() * 0.6), t = Math.min(1, (y - from) / (top - from)), s = (1 + (draw - 1) * t ** 1.5) * (0.965 + r() * 0.09); const was = o; if (i) { o = slid(); row(y + 0.03, Math.min(k, s) * (GROWS ? 0.985 : 0.97), was); } row(y + 0.12, s, o); row(y + h * 0.92, s * 0.985, o); k = s; y += h; }
  row(y + 0.1, k * 0.88, o); row(y + 0.26, k * 0.5, o); row(y + 0.3, 0.02, o);
  const round = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; let sum = 0; for (const f of faces) { const c = Math.cos(a - f.a) / f.d; if (c > 0.2) sum += c ** 26; } return Math.min(1.14, 1 / Math.max(0.03, sum) ** (1 / 26)); });
  return skin(n, rows.length - 1, (i, j) => { const a = ((i % n) / n) * TAU, q = rows[j]!, w = round[i % n]! * q.k * (1 + 0.018 * Math.sin(i * 2.3 + j * 1.7)), up = Math.max(0, q.y) / top, tilt = q.y > from ? Math.cos(a - way) * dip * wide * q.k : 0; return [at[0] + (Math.sin(a + q.w) * w + q.x) * wide + lean[0]! * up, at[1] + q.y + tilt, at[2] + (Math.cos(a + q.w) * w + q.z) * deep + lean[1]! * up]; }, 48);
}
/** A rock face. The foot stays inside what one bumps into; the shoulders reach over to the next one, so that several of them are one cliff. */
export function cliff(v: number, d: Detail): Prop {
  const r = mulberry32(v + 301), turn = r() * TAU, out: Poly[] = [bluff(r, [0, 0, 0], 3.5, 3.2, 7.6 + v * 0.35, 9, d)];
  for (let i = 0; i < (d ? 2 : 3); i++) { const a = turn + i * 2.1 + r() * 0.5; out.push(bluff(r, [Math.sin(a) * 1.9, 0, Math.cos(a) * 1.9], 1.75 + r() * 0.4, 1.6 + r() * 0.4, 3.0 + r() * 2.6, 5, d, 0.8)); }
  const prop: Prop = [part(join(...out), crag(v * 17))];
  if (d) return prop;
  prop.push(part(join(...Array.from({ length: 7 }, () => { const a = r() * TAU, q = 3.0 + r() * 0.8; return xf(rock(r, 0.32 + r() * 0.42, { detail: 1, cuts: 9, depth: 0.55 }), { p: [Math.sin(a) * q, -0.08, Math.cos(a) * q], r: [0, r() * 6, 0] }); })), crag(v)));
  return prop;
}

/** An adit under a rock face: props, a black hole, rails that come out of it, and a lantern somebody keeps filled. */
export function mineEntrance(_v: number, d: Detail): Prop {
  const r = mulberry32(88), out: Prop = [];
  // The rock stands to both sides, and a lintel of it lies across.
  const face: Poly[] = [bluff(r, [-2.4, 0, -0.75], 1.12, 1.35, 4.6, 2.5, d, 0.85), bluff(r, [2.4, 0, -0.7], 1.1, 1.3, 4.2, 2.5, d, 0.85), bluff(r, [0.1, 3.45, -0.95], 3.3, 1.25, 2.1, 0.25, d, 0.7)];
  out.push(part(join(...face), chalk(5)), part(xf(block(3.2, 3.2, 0.5, { y0: -0.2 }), { p: [0, 0, 0.1] }), { c: '#0d0b0b', v: 0, top: 0, surf: 'none' }));
  out.push(part(join(...[-1, 1].map((s) => tube([[s * 1.75, -0.4, 0.95], [s * 1.62, 1.6, 0.9], [s * 1.5, 3.2, 0.82]], [0.23, 0.2, 0.19], d ? 5 : 8)), xf(loft([{ y: -2.15, r: 0.22 }, { y: 2.15, r: 0.2 }], { n: d ? 5 : 8 }), { r: [0, 0, Math.PI / 2 + 0.03], p: [0, 3.3, 0.85] }), ...[-1, 1].map((s) => tube([[s * 1.6, 2.35, 0.9], [s * 0.85, 3.2, 0.86]], [0.12, 0.11], 5))), { ...timber, surf: 'bark' }));
  if (d) return out;
  out.push(part(join(...[-1.1, -0.55, 0, 0.55, 1.1].map((x) => xf(block(0.5, 0.09, 1.5), { p: [x, 3.55 + (x === 0.55 ? 0.05 : 0), 0.9], r: [0.1, 0, (r() - 0.5) * 0.06] })), ...[1.1, 1.75, 2.4].map((z) => xf(block(1.3, 0.1, 0.18), { p: [0, 0.02, z], r: [0, (r() - 0.5) * 0.14, 0] }))), plank), part(join(...[-0.42, 0.42].map((x) => xf(block(0.07, 0.09, 2.3), { p: [x, 0.11, 1.55] }))), iron));
  out.push(part(join(xf(loft([{ y: -0.2, r: 0.12 }, { y: -0.15, r: 0.13 }], { n: 7 }), { p: [2.1, 3.0, 1.2] }), xf(loft([{ y: 0.13, r: 0.15 }, { y: 0.28, r: 0.03 }], { n: 7 }), { p: [2.1, 3.0, 1.2] }), tube([[1.95, 3.35, 0.85], [2.1, 3.42, 1.2], [2.1, 3.25, 1.2]], [0.03, 0.025, 0.02], 4)), iron), part(xf(loft([{ y: -0.15, r: 0.09 }, { y: 0.13, r: 0.1 }], { n: 7 }), { p: [2.1, 3.0, 1.2] }), { c: '#ffb457', glow: 1, surf: 'none' }));
  out.push(part(join(...Array.from({ length: 7 }, () => xf(rock(r, 0.2 + r() * 0.3, { detail: 1, cuts: 4 }), { p: [(r() > 0.5 ? 1 : -1) * (1.6 + r() * 1.1), 0.02, 1.0 + r() * 0.5], r: [0, r() * 6, 0] }))), chalk(1)));
  return out;
}

export function scaffold(v: number, d: Detail): Prop {
  const r = mulberry32(v + 9), n = d ? 4 : 7, poles: Poly[] = [], boards: Poly[] = [];
  for (const x of [-1.8, 0, 1.8]) for (const z of [-1.0, 1.0]) poles.push(tube([[x, -0.3, z], [x + (r() - 0.5) * 0.1, 2.0, z * 0.96], [x + (r() - 0.5) * 0.16, 4.1 + r() * 0.9, z * 0.94]], [0.08, 0.07, 0.055], n));
  for (const y of [1.75, 3.55]) { for (const z of [-1, 1]) poles.push(xf(loft([{ y: -2.15, r: 0.055 }, { y: 2.15, r: 0.05 }], { n }), { r: [0, 0, Math.PI / 2 + (r() - 0.5) * 0.04], p: [0, y - 0.08, z * 0.98] })); for (let i = 0; i < (d ? 2 : 6); i++) if (d || y < 3 || i !== 3) boards.push(xf(block(4.1 - r() * 0.5, 0.06, d ? 0.95 : 0.3), { p: [(r() - 0.5) * 0.3, y, (d ? -0.5 + i : -0.82 + i * 0.33)], r: [0, (r() - 0.5) * 0.05, (r() - 0.5) * 0.02] })); }
  poles.push(tube([[-1.8, 0.1, 1.05], [0, 1.7, 1.05]], [0.05, 0.045], n), tube([[1.8, 1.9, 1.05], [0, 3.5, 1.05]], [0.05, 0.045], n));
  const out: Prop = [part(join(...poles), { ...timber, c: '#4f3e2e' }), part(join(...boards), plank)];
  if (!d) out.push(part(join(...[-0.2, 0.2].map((x) => tube([[1.1 + x, 0, 1.7], [1.1 + x, 1.95, 1.12]], [0.04, 0.035], 5)), ...[0, 1, 2, 3, 4].map((i) => xf(block(0.46, 0.05, 0.05), { p: [1.1, 0.3 + i * 0.36, 1.62 - i * 0.105] }))), plank), part(xf(loft([{ y: 0, r: 0.17 }, { y: 0.3, r: 0.22 }], { n: 9 }), { p: [-1.1, 1.8, 0.3] }), plank));
  return out;
}

export function oreCart(v: number, d: Detail): Prop {
  const r = mulberry32(v + 71), tip = v === 1 ? 0.12 : 0, shell: Poly[] = [xf(block(1.05, 0.08, 1.5), { p: [0, 0.42, 0] }), ...[-1, 1].map((s) => xf(block(0.09, 0.66, 1.9), { p: [s * 0.62, 0.78, 0], r: [0, 0, -s * 0.22] })), ...[-1, 1].map((s) => xf(block(1.32, 0.66, 0.09), { p: [0, 0.78, s * 0.9], r: [s * 0.2, 0, 0] }))];
  const out: Prop = [part(xf(join(...shell), { r: [0, 0, tip] }), plank), part(xf(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(d ? loft([{ y: -0.05, r: 0.25 }, { y: 0.05, r: 0.25 }], { n: 7 }) : wheel(0.25, 0.09), { p: [x * 0.52, 0.25, z * 0.52], r: d ? [0, 0, Math.PI / 2] : [0, 0, 0] }))), ...[-0.36, 0.36].map((z) => xf(block(1.42, 0.06, 0.06), { p: [0, 1.08, z * 2.62] }))), { r: [0, 0, tip] }), iron)];
  const load: Poly[] = [];
  for (let i = 0; i < (d ? 3 : 8); i++) load.push(xf(rock(r, 0.26 + r() * 0.14, { detail: 1, cuts: 5, depth: 0.6 }), { p: [(r() - 0.5) * 0.75, 1.02 + r() * 0.14, (r() - 0.5) * 1.3], r: [r(), r() * 6, r()] }));
  out.push(part(join(...load), chalk(1)));
  return out;
}

/** A shrine of stolen candles, melted into one another. */
export function candleCluster(v: number, d: Detail): Prop {
  const r = mulberry32(v + 41), sticks: Poly[] = [], tips: Poly[] = [], puddle: Poly[] = [];
  const candle = (x: number, y: number, z: number, h: number, rad: number): void => {
    sticks.push(xf(loft([{ y: -0.05, r: rad * 1.7 }, { y: 0.05, r: rad * 1.12 }, { y: h * 0.8, r: rad }, { y: h, r: rad * 0.86, tx: 0.2 }], { n: d ? 5 : 8 }), { p: [x, y, z], r: [(r() - 0.5) * 0.14, r() * 3, (r() - 0.5) * 0.14] }));
    tips.push(xf(loft([{ y: 0, r: 0.012 }, { y: 0.05, r: 0.04 }, { y: 0.1, r: 0.03 }, { y: 0.21, r: 0.003 }], { n: 5, capBot: false }), { p: [x, y + h + 0.015, z] }));
  };
  const n = d ? 5 : 12;
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), q = i === 0 ? 0 : 0.2 + Math.sqrt(i / n) * 0.72; candle(Math.sin(a) * q, i < 4 ? 0.2 : 0.02, Math.cos(a) * q, (i === 0 ? 0.62 : 0.14 + r() * 0.38), 0.055 + r() * 0.05); }
  puddle.push(xf(rock(r, 0.62, { detail: 1, cuts: 6, depth: 0.6 }), { s: [1, 0.36, 0.95] }));
  return [part(join(...puddle), chalk(0.6)), part(xf(warp(loft([{ y: 0.14, r: 0.5 }, { y: 0.2, r: 0.42 }], { n: 11, capBot: false }), (x, y, z) => { const k = 1 + 0.25 * Math.sin(Math.atan2(x, z) * 5); return [x * k, y, z * k]; }), {}), wax), part(join(...sticks), { ...wax, fade: [0, 0.3, 0.72] }), part(join(...tips), { ...flame, sway: (_x, y) => 10 + Math.max(0, y - 0.2) * 0.03 })];
}

/** A burrowkin's idea of a house: a mound, a round hole, a roof of whatever was lying about, a candle on top. */
export function burrowHut(v: number, d: Detail): Prop {
  const r = mulberry32(v + 61), n = d ? 8 : 14, out: Prop = [];
  out.push(part(warp(loft([{ y: -0.4, r: 1.92 }, { y: 0.5, r: 1.78 }, { y: 1.35, r: 1.28 }, { y: 1.95, r: 0.62 }, { y: 2.1, r: 0.2 }], { n }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.07 * Math.sin(a * 4 + v * 2 + y) + (Math.abs(a) < 0.5 ? 0.02 : 0); return [x * k, y, z * k]; }), { c: (f) => (f.ny > 0.75 ? '#5d5540' : '#5a4a38'), v: 0.06, top: 0.12, fade: [0, 1, 0.66], surf: 'earth' }));
  out.push(part(xf(loft([{ y: 0, r: 0.62 }, { y: 0.1, r: 0.6 }], { n: d ? 8 : 14 }), { r: [Math.PI / 2 - 0.16, 0, 0], p: [0, 0.68, 1.66] }), { c: '#140f0c', v: 0, surf: 'none' }));
  const rim: Poly[] = [];
  for (let i = 0; i < (d ? 6 : 13); i++) { const a = (i / (d ? 6 : 13)) * TAU; rim.push(xf(rock(r, d ? 0.26 : 0.17, { detail: d ? 0 : 1, cuts: 3 }), { p: [Math.sin(a) * 0.72, 0.68 + Math.cos(a) * 0.72, 1.74 - Math.cos(a) * 0.12] })); }
  out.push(part(join(...rim), chalk(1)));
  // Sticks laid against it, a rag, a pot: treasure, all of it.
  const sticks: Poly[] = [];
  for (let i = 0; i < (d ? 5 : 11); i++) { const a = 0.75 + (i / (d ? 5 : 11)) * 4.8, X = Math.sin(a), Z = Math.cos(a); sticks.push(tube([[X * 1.98, -0.1, Z * 1.98], [X * 1.25, 1.35, Z * 1.25], [-X * 0.12, 2.5 + r() * 0.35, -Z * 0.12]], [0.07, 0.06, 0.025], d ? 4 : 5)); }
  out.push(part(join(...sticks), { ...timber, c: '#4a3a2b', surf: 'bark' }), part(xf(warp(cloth({ w0: 1.7, w1: 2.0, len: 1.2, cols: 5, rows: 4, thick: 0.03, hem: (u) => 0.25 * Math.sin(u * 8 + v) }), (x, y, z) => [x, y, z + 0.18 * (1 - (x / 1.1) ** 2)]), { p: [-0.7, 2.0, -0.85], r: [-0.62, 3.8, 0] }), { ...sacking, c: ['#6a4a34', '#5a5a44', '#6a3a34'][v % 3]! }));
  if (d) return out;
  out.push(part(xf(loft([{ y: 0, r: 0.09 }, { y: 0.26, r: 0.075 }], { n: 7 }), { p: [0.02, 2.15, 0.12] }), wax), part(xf(loft([{ y: 0, r: 0.015 }, { y: 0.06, r: 0.045 }, { y: 0.22, r: 0.003 }], { n: 5 }), { p: [0.02, 2.42, 0.12] }), { ...flame, sway: (_x, y) => 10 + Math.max(0, y - 2.4) * 0.12 }));
  out.push(part(xf(loft([{ y: 0, r: 0.16 }, { y: 0.12, r: 0.24 }, { y: 0.28, r: 0.2 }, { y: 0.32, r: 0.23 }], { n: 10, capTop: false }), { p: [1.15, 0, 1.75] }), iron), part(join(tube([[-1.2, 0, 1.8], [-1.15, 1.25, 1.75]], [0.035, 0.028], 5)), timber), part(xf(rock(r, 0.13, { detail: 1, cuts: 1, squash: [0.9, 1, 1.1] }), { p: [-1.15, 1.34, 1.76] }), bony));
  return out;
}

// ── The Webwood ─────────────────────────────────────────────────────────────────
const silk: Paint = { c: '#a3a9b6', v: 0.05, top: 0, glow: 0.14, surf: 'none' };

/** Flat band between two points, seen from both sides. */
function band(a: V3, b: V3, w: number, out: Poly): void {
  const i = out.p.length / 3, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, x = (-dy / l) * w, y = (dx / l) * w;
  out.p.push(a[0] - x, a[1] - y, a[2], a[0] + x, a[1] + y, a[2], b[0] + x, b[1] + y, b[2], b[0] - x, b[1] - y, b[2]);
  out.f.push(i, i + 1, i + 2, i, i + 2, i + 3, i, i + 2, i + 1, i, i + 3, i + 2); out.g.push(0, 0, 1, 1);
}

/** Six metres of web between two dead trunks, with a hole torn in it and something small still hanging there. */
export function webWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 21), W = 2.9, H = 4.3, net: Poly = { p: [], f: [], g: [] }, hub: V3 = [(r() - 0.5) * 1.1, 2.3 + (r() - 0.5) * 0.5, 0], n = d ? 8 : 13, rings = d ? 3 : 7;
  const trunk = (s: number): Poly => tube([[s * (W + 0.3), -0.4, 0], [s * (W + 0.12), 1.4, 0.1 * s], [s * (W + 0.3), 3.2, -0.12], [s * (W - 0.2), 5.2 + r(), 0.2]], [0.34, 0.24, 0.17, 0.02], d ? 5 : 8);
  const twigs = d ? [] : [-1, 1].flatMap((s) => [1.9, 3.0, 3.9].map((y, i) => tube([[s * (W + 0.15), y, 0], [s * (W + 0.8 - i * 0.5), y + 0.5, 0.4 - i * 0.4], [s * (W + 1.15 - i * 0.9), y + 1.1, 0.5 - i * 0.5]], [0.08, 0.045, 0.006], 5)));
  // Spokes end on a frame that follows trunks, ground and the thread between the tops.
  const rim = (a: number): V3 => { const x = Math.sin(a), y = Math.cos(a), k = Math.min(x > 0 ? (W - hub[0]) / Math.max(0.01, x) : (W + hub[0]) / Math.max(0.01, -x), y > 0 ? (H - hub[1]) / Math.max(0.01, y) : (hub[1] - 0.05) / Math.max(0.01, -y)); return [hub[0] + x * k, hub[1] + y * k, 0]; };
  const ends = Array.from({ length: n }, (_, i) => rim((i / n) * TAU + (r() - 0.5) * 0.16)), torn = Math.floor(r() * n);
  const at = (i: number, t: number): V3 => { const e = ends[i % n]!; return [hub[0] + (e[0] - hub[0]) * t, hub[1] + (e[1] - hub[1]) * t - 0.1 * Math.sin(t * 3), 0.16 * Math.sin(t * Math.PI)]; };
  for (let i = 0; i < n; i++) {
    band(at(i, 0), at(i, 0.5), 0.018, net); band(at(i, 0.5), at(i, 1), 0.02, net);
    for (let k = 1; k <= rings; k++) if (!((i === torn || i === (torn + 1) % n) && k > rings * 0.4)) { const t = k / (rings + 1.1), a = at(i, t), b = at(i + 1, t), m: V3 = [(a[0] + b[0]) / 2 * 0.97 + hub[0] * 0.03, (a[1] + b[1]) / 2 - 0.05, a[2]]; band(a, m, 0.013, net); band(m, b, 0.013, net); }
  }
  const out: Prop = [part(join(trunk(-1), trunk(1), ...twigs), { c: '#2c2826', v: 0.06, top: 0.14, surf: 'bark' }), part(net, { ...silk, sway: (x, y) => 0.012 * Math.max(0, 1 - Math.hypot(x - hub[0], y - hub[1]) / 3) })];
  if (!d) {
    // Thick old silk in the corners.
    const sheet = (s: number, y0: number, y1: number): Poly => ({ p: [s * W, y0, 0, s * (W - 1.0), y0 + 0.05, 0.05, s * W, y1, 0], f: s > 0 ? [0, 2, 1, 0, 1, 2] : [0, 1, 2, 0, 2, 1], g: [0, 1] });
    out.push(part(join(sheet(-1, 0.05, 1.5), sheet(1, 0.05, 1.2), sheet(-1, 4.3, 3.1), sheet(1, 4.2, 2.9)), { ...silk, c: '#80879a', glow: 0.08 }), part(xf(loft([{ y: -0.3, r: 0.04 }, { y: -0.12, r: 0.12 }, { y: 0.1, r: 0.11 }, { y: 0.26, r: 0.03 }], { n: 8 }), { p: at(2, 0.55), r: [0, 0, 0.4] }), { ...silk, c: '#b6b7b2' }));
  }
  return out;
}

/** Someone's size. Standing, because it was put away for later. */
export function cocoon(v: number, d: Detail): Prop {
  const r = mulberry32(v + 5), n = d ? 7 : 12, lean = (r() - 0.5) * 0.3;
  const out: Prop = [part(warp(loft([{ y: -0.1, r: 0.3 }, { y: 0.3, r: 0.46 }, { y: 0.9, r: 0.5 }, { y: 1.35, r: 0.4 }, { y: 1.7, r: 0.27 }, { y: 1.95, r: 0.08 }], { n }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.05 * Math.sin(a * 5 + y * 7); return [x * k + lean * y * y * 0.2, y, z * k]; }), { c: '#8d909b', v: 0.05, top: 0.12, fade: [0, 0.8, 0.62], surf: 'cloth' })];
  if (d) return out;
  // Bands wound round it, and lines that hold it up.
  const wraps: Poly[] = [];
  for (let i = 0; i < 6; i++) { const y = 0.25 + i * 0.27, R = 0.53 - Math.abs(y - 0.85) * 0.16, pts: V3[] = Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * TAU; return [Math.sin(a) * R + lean * y * y * 0.2, y + 0.1 * Math.sin(a + i), Math.cos(a) * R]; }); wraps.push(tube(pts, pts.map(() => 0.026), 4)); }
  out.push(part(join(...wraps, ...[0, 1, 2, 3].map((i) => { const a = i * 1.6 + r(), X = Math.sin(a), Z = Math.cos(a); return tube([[X * 0.3 + lean * 0.4, 1.5, Z * 0.3], [X * 0.9, 0.6, Z * 0.9], [X * 1.35, 0, Z * 1.35]], [0.016, 0.01, 0.02], 3); })), silk));
  // One of them did not go quietly.
  if (v === 1) out.push(part(join(tube([[0.3, 1.0, 0.38], [0.42, 0.95, 0.62], [0.4, 1.08, 0.74]], [0.045, 0.036, 0.03], 6), ...[0, 1, 2].map((i) => tube([[0.4, 1.08, 0.74], [0.36 + i * 0.04, 1.2, 0.8]], [0.016, 0.006], 4))), bony));
  return out;
}

/** Ribs, a spine, a skull with a long jaw: whatever it was, it was bigger than you. */
export function bones(v: number, d: Detail): Prop {
  const r: Rng = mulberry32(v + 93), out: Poly[] = [], n = d ? 5 : 8;
  out.push(tube(Array.from({ length: 6 }, (_, i): V3 => [-1.0 + i * 0.42, 0.34 + 0.16 * Math.sin(i * 0.7), 0.1 * Math.sin(i)]), [0.07, 0.085, 0.09, 0.085, 0.07, 0.04], n));
  for (let i = 0; i < (d ? 3 : 5); i++) for (const s of [-1, 1]) { if (r() < 0.16) continue; const x = -0.6 + i * (d ? 0.55 : 0.32), h = 0.9 - Math.abs(i - 2) * 0.12; out.push(tube([[x, 0.42, 0], [x + 0.05, 0.55 + h * 0.35, s * 0.42], [x + 0.14, 0.4, s * 0.72], [x + 0.2, -0.04, s * 0.6]], [0.045, 0.042, 0.034, 0.012], d ? 4 : 6)); }
  out.push(xf(rock(r, 0.27, { detail: d ? 1 : 2, cuts: 2, rough: 0.03, squash: [1.05, 0.8, 0.85] }), { p: [-1.42, 0.24, 0.12] }), xf(loft([{ y: 0, rx: 0.17, rz: 0.12 }, { y: 0.4, rx: 0.09, rz: 0.06 }], { n }), { r: [0, 0, 1.45], p: [-1.58, 0.18, 0.12] }));
  for (let i = 0; i < (d ? 2 : 6); i++) { const a = r() * TAU, q = 0.8 + r() * 0.8; out.push(xf(tube([[-0.28, 0, 0], [0.28, 0, 0]], [0.04, 0.035], 5), { p: [Math.sin(a) * q, 0.03, Math.cos(a) * q], r: [0, r() * 6, 0] })); }
  const prop: Prop = [part(join(...out), { ...bony, fade: [-0.05, 0.4, 0.62] })];
  if (!d) prop.push(part(join(...[-1, 1].map((s) => xf(rock(r, 0.065, { detail: 1, cuts: 0 }), { p: [-1.56, 0.3, 0.12 + s * 0.15] }))), { c: '#1a1614', surf: 'none' }));
  return prop;
}
