import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, iron, lit, plank, rope, timber, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/** The Smoulder and the Paymaster's Camp: people who burn wood without a flame, and people who pay with other people's money. */
const TAU = Math.PI * 2;
const sod: Paint = { c: (f) => (f.ny > 0.86 ? '#2b2621' : f.g % 5 === 0 ? '#59602f' : f.g % 3 ? '#4a3c2c' : '#3b3026'), v: 0.12, top: 0.12, surf: 'earth' }, char: Paint = { c: (f) => (f.g % 3 ? '#1f1c1b' : '#2e2a28'), v: 0.08, top: 0.16, surf: 'none' };
const ember: Paint = { c: '#ff7a24', v: 0.12, glow: 0.95, surf: 'none' }, billet: Paint = { c: (f) => (Math.abs(f.ny) > 0.8 ? '#b08d5e' : f.g % 4 ? '#6b5540' : '#57452f'), v: 0.1, top: 0.1, surf: 'timber' }, sack: Paint = { c: (f) => (f.g % 5 ? '#7a6a4e' : '#5f523c'), v: 0.08, top: 0.18, surf: 'cloth' };
const canvas: Paint = { c: (f) => (f.g % 6 < 3 ? '#a89a80' : '#8d7f68'), v: 0.06, top: 0.16, surf: 'cloth' }, red: Paint = { c: '#7d2a26', v: 0.07, top: 0.14, surf: 'cloth' };
/** Round, but not turned on a wheel. */
const lumpy = (p: Poly, k: number, by = 0.09): Poly => warp(p, (x, y, z) => { const a = Math.atan2(x, z), m = 1 + by * Math.sin(a * 3 + k) + by * 0.7 * Math.sin(a * 5 - k * 1.7 + y); return [x * m, y * (1 + 0.05 * Math.sin(a * 2 + k)), z * m]; });

// ── The Smoulder ────────────────────────────────────────────────────────────────
/**
 * A clamp: thirty cords of wood standing on end under sods, burning for a week without a flame. One draws well, one has sunk in
 * on one side and shows what is going on in there, and one is only just being put up.
 */
export function clamp(v: number, d: Detail): Prop {
  const r = mulberry32(v * 11 + 3), out: Prop = [], R = 3.3, H = 2.7;
  if (v === 2) {
    // Billets on end in two storeys, leaning on a pole; the sods have reached the shoulder on one side.
    const logs: Poly[] = [];
    for (const [y0, q0, h, n] of [[0, 2.9, 1.35, d ? 9 : 30], [0, 2.1, 1.35, d ? 0 : 20], [1.25, 2.05, 1.2, d ? 7 : 22], [1.25, 1.2, 1.25, d ? 0 : 12]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.08, w = (d ? 0.42 : 0.17) + r() * 0.05; logs.push(tube([[Math.sin(a) * q0, y0 - 0.05, Math.cos(a) * q0], [Math.sin(a) * (q0 - 0.42), y0 + h + r() * 0.14, Math.cos(a) * (q0 - 0.42)]], [w, w * 0.9], d ? 4 : 6)); }
    out.push(part(join(...logs), billet), part(tube([[0, 0, 0], [0.05, 4.2, 0]], [0.09, 0.06], 5), timber));
    const wrap = d ? 6 : 14; out.push(part(lumpy(join(...Array.from({ length: wrap }, (_, i) => { const a = 1.9 + (i / wrap) * 2.6, q = 2.98; return xf(block(1.5 / (d ? 0.6 : 1), 0.62 + (i % 3) * 0.3, 0.3), { p: [Math.sin(a) * q, 0.3 + (i % 3) * 0.15, Math.cos(a) * q], r: [0, a, 0] }); })), 1, 0.02), sod));
    if (!d) out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(block(0.55, 0.16, 0.4), { p: [3.6 + (i % 3) * 0.12 - 0.1, 0.08 + Math.floor(i / 3) * 0.17, -0.7 + (i % 3) * 0.44], r: [0, r() * 0.3, 0] }))), sod));
    return out;
  }
  const sunk = v === 1, dome = lumpy(loft([{ y: -0.4, r: R * 1.04 }, { y: 0.35, r: R }, { y: 1.1, r: R * 0.9 }, { y: 1.8, r: R * 0.68 }, { y: 2.35, r: R * 0.42 }, { y: H, r: R * 0.17 }], { n: d ? 9 : 18 }), v * 2 + 1, 0.05);
  out.push(part(sunk ? warp(dome, (x, y, z) => { const k = Math.exp(-((x - 1.5) ** 2 + (z - 1.6) ** 2) * 0.75); return [x - 0.25 * k, y - 0.85 * k * Math.max(0, y) / 2, z - 0.35 * k]; }) : dome, sod));
  // Breathing holes along the foot, every one with its glow, and the seams that a rake has not found yet.
  const holes = d ? 5 : 9; out.push(part(join(...Array.from({ length: holes }, (_, i) => { const a = (i / holes) * TAU + 0.3; return xf(rock(r, 0.17, { detail: 0, cuts: 0, squash: [1.2, 0.9, 0.5] }), { p: [Math.sin(a) * R * 1.0, 0.3, Math.cos(a) * R * 1.0], r: [0, a, 0] }); })), ember));
  if (sunk) out.push(part(xf(rock(r, 0.62, { detail: 1, cuts: 0, rough: 0.35, squash: [1.25, 0.5, 0.9] }), { p: [1.72, 1.22, 1.86], r: [0.7, 0.75, 0] }), ember), part(join(...Array.from({ length: d ? 5 : 12 }, () => xf(tube([[0, -0.45, 0], [0.06, 0.45, 0]], [0.13, 0.1], 5), { p: [1.72 + (r() - 0.5) * 1.3, 1.25 + (r() - 0.5) * 0.55, 1.95 + (r() - 0.5) * 0.9], r: [r() * 3, r() * 3, 0] }))), char));
  // Black round the crown, where the smoke has come out for a week.
  out.push(part(xf(loft([{ y: 0, r: 0.95 }, { y: 0.2, r: 0.62 }, { y: 0.26, r: 0.34 }, { y: 0.1, r: 0.28 }], { n: d ? 7 : 11 }), { p: [0, H - 0.34, 0] }), char));
  if (!d) {
    const la = sunk ? 3.9 : 0.75, s = Math.sin(la), c = Math.cos(la), up = (t: number, o: number): V3 => [s * (R * 1.28 - t * R * 0.82) + c * o, 0.05 + t * 2.75, c * (R * 1.28 - t * R * 0.82) - s * o];
    out.push(part(join(tube([up(0, -0.26), up(1.06, -0.2)], [0.055, 0.045], 4), tube([up(0, 0.26), up(1.06, 0.2)], [0.055, 0.045], 4), ...Array.from({ length: 8 }, (_, i) => tube([up((i + 0.5) / 8, -0.24), up((i + 0.5) / 8, 0.24)], [0.035, 0.035], 4))), plank));
    out.push(part(join(...Array.from({ length: 10 }, () => { const a = r() * TAU, q = R * (1.12 + r() * 0.3); return xf(rock(r, 0.13 + r() * 0.16, { detail: 0, cuts: 0, squash: [1.2, 0.6, 1] }), { p: [Math.sin(a) * q, 0.06, Math.cos(a) * q] }); })), char));
  }
  return out;
}
/** One that has been opened: a black ring, the coal raked out of it to cool, and the rakes. */
export function drawnClamp(_v: number, d: Detail): Prop {
  const r = mulberry32(23), ring = Array.from({ length: d ? 10 : 22 }, (_, i): V3 => { const a = 0.5 + (i / (d ? 9 : 21)) * (TAU - 1.0), q = 3.05 + 0.18 * Math.sin(a * 4); return [Math.sin(a) * q, 0.02, Math.cos(a) * q]; });
  const out: Prop = [part(tube(ring, ring.map((_, i) => 0.42 * (0.4 + 0.6 * Math.sin((i / (ring.length - 1)) * Math.PI)) + 0.14 * (i % 2)), d ? 4 : 6), sod), part(lumpy(xf(loft([{ y: 0, r: 1 }, { y: 0.05, r: 0.98 }], { n: 16 }), { s: [2.8, 1, 2.8] }), 3, 0.05), { c: '#191615', v: 0.06, surf: 'none' })];
  out.push(part(join(...[[-0.7, -0.6, 1.5, 0.95], [1.1, 0.4, 1.1, 0.62], [0.4, 2.7, 0.9, 0.45]].map(([x, z, q, h]) => xf(rock(r, 1, { detail: d ? 1 : 2, cuts: 0, rough: 0.3 }), { p: [x!, 0, z!], s: [q!, h!, q!] })), ...(d ? [] : Array.from({ length: 26 }, () => { const a = r() * TAU, q = 0.8 + r() * 2.4; return xf(rock(r, 0.1 + r() * 0.14, { detail: 0, cuts: 1, squash: [1.4, 0.7, 0.8] }), { p: [Math.sin(a) * q, 0.08, Math.cos(a) * q], r: [0, r() * 3, 0] }); }))), char));
  out.push(part(xf(rock(r, 0.3, { detail: 0, cuts: 0, squash: [1.5, 0.3, 1] }), { p: [-0.5, 0.72, 0.42], r: [0.6, 0, 0] }), ember));
  if (!d) out.push(part(join(...[[2.4, 0.05, 1.7, 1.2, 1.0, -0.2], [2.1, 0.05, 2.2, 0.4, 0.62, 0.9]].map(([a, b, c, e, f, g]) => tube([[a!, b!, c!], [e!, f!, g!]], [0.035, 0.035], 4)), xf(block(0.72, 0.07, 0.07), { p: [1.2, 1.0, -0.2], r: [0, 0.9, 0] }), ...Array.from({ length: 6 }, (_, i) => xf(block(0.035, 0.22, 0.035), { p: [1.2 + (i - 2.5) * 0.075, 0.9, -0.2 - (i - 2.5) * 0.095] }))), timber));
  return out;
}
/** What burners live in: poles leaned together, sods laid on like tiles, a blanket for a door. It is dry, and it is black inside. */
export function sodHut(v: number, d: Detail): Prop {
  const r = mulberry32(v + 31), R = 2.5, H = 3.5, open = 0.42, out: Prop = [], tiles: Poly[] = [], rows = d ? 3 : 6;
  for (let k = 0; k < rows; k++) { const t0 = k / rows, q = R * (1 - t0 * 0.9), n = Math.max(5, Math.round((d ? 7 : 13) * (1 - t0 * 0.72))); for (let i = 0; i < n; i++) { const a = open + ((i + 0.5) / n) * (TAU - open * 2), w = (q * (TAU - open * 2)) / n; if (t0 > 0.62 && k % 2 === 0 && i % 5 === 2 && !d) continue; tiles.push(xf(block(w * 1.12, (H / rows) * 1.32, 0.24 + r() * 0.08), { p: [Math.sin(a) * q, t0 * H * 0.95 + H / rows / 2 - 0.05, Math.cos(a) * q], r: [-0.62, a, (r() - 0.5) * 0.1] })); } }
  out.push(part(join(...tiles), { ...sod, c: (f) => (f.g % 7 === 0 ? '#6f7a3a' : f.g % 3 ? '#57532f' : '#45382a') }), part(loft([{ y: -0.2, r: R * 0.92 }, { y: H * 0.9, r: 0.2 }], { n: 9 }), { c: '#1c1713', v: 0.04, surf: 'none' }));
  out.push(part(join(...Array.from({ length: d ? 4 : 9 }, (_, i) => { const a = open + (i / (d ? 3 : 8)) * (TAU - open * 2); return tube([[Math.sin(a) * (R + 0.18), -0.1, Math.cos(a) * (R + 0.18)], [-Math.sin(a) * 0.34, H + 0.75 + (i % 3) * 0.16, -Math.cos(a) * 0.34]], [0.075, 0.05], 5); })), timber));
  out.push(part(xf(cloth({ w0: 0.9, w1: 1.15, len: 1.75, cols: d ? 1 : 3, rows: d ? 2 : 5, thick: 0.04 }), { p: [v ? 0.28 : -0.12, 1.85, R * 0.72], r: [-0.42, 0, v ? 0.22 : -0.05] }), v ? red : { ...sack, c: '#6a5c48' }), part(xf(block(1.5, 0.14, 0.16), { p: [0, 1.95, R * 0.66] }), timber));
  if (!d) out.push(part(join(...Array.from({ length: 5 }, (_, i) => xf(tube([[-0.5, 0, 0], [0.5, 0, 0]], [0.11, 0.1], 6), { p: [1.9 + (i % 3) * 0.02, 0.1 + Math.floor(i / 3) * 0.2, 1.9 + (i % 3) * 0.22 + Math.floor(i / 3) * 0.1], r: [0, 0.7, 0] }))), billet));
  return out;
}
/** Sold by the sack. The sacks were white once. */
export function coalSacks(v: number, d: Detail): Prop {
  const r = mulberry32(v + 90), spots: readonly (readonly [number, number, number])[] = ([[[-0.75, 0, 0], [0, 0, 0.1], [0.78, 0, -0.05], [-0.36, 0.72, 0.02], [0.42, 0.7, 0.06], [0.1, 0, 0.82]], [[-0.4, 0, 0], [0.42, 0, 0.1], [0, 0.72, 0.05], [0.9, 0, 0.7]], [[-1.1, 0, 0], [-0.36, 0, 0.1], [0.4, 0, 0], [1.14, 0, 0.12], [-0.72, 0.7, 0.05], [0.02, 0.72, 0], [0.76, 0.7, 0.08], [0.02, 1.4, 0.04]]] as const)[v]!, bags: Poly[] = [], tops: Poly[] = [];
  for (const [x, y, z] of spots) { const a = r() * 6, t = { p: [x, y, z] as V3, r: [(r() - 0.5) * 0.14, a, (r() - 0.5) * 0.14] as V3 }; bags.push(xf(loft([{ y: -0.02, rx: 0.33, rz: 0.27 }, { y: 0.22, rx: 0.42, rz: 0.34 }, { y: 0.55, rx: 0.36, rz: 0.3 }, { y: 0.74, rx: 0.2, rz: 0.17 }, { y: 0.84, rx: 0.24, rz: 0.2 }], { n: d ? 5 : 9 }), t)); tops.push(xf(rock(r, 0.17, { detail: 0, cuts: 1, squash: [1.2, 0.6, 1] }), { ...t, p: [x, y + 0.84, z] })); }
  return [part(join(...bags), sack), part(join(...tops), char)];
}
/** Split wood between stakes, four metres a piece, chest-high, bark side up. It is how one tells a burner's lane from any other in the wood. */
export function cordWood(v: number, d: Detail): Prop {
  const r = mulberry32(v * 3 + 8), H = v ? 1.75 : 1.35, logs: Poly[] = [];
  if (d) logs.push(block(3.9, H, 0.95, { y0: 0 }));
  else for (let y = 0; y * 0.235 < H; y++) for (let i = 0; i < 15; i++) { if ((y + 1) * 0.235 > H && r() < 0.45) continue; const w = 0.115 + r() * 0.03; logs.push(xf(tube([[0, 0, -0.5 - r() * 0.06], [0, 0, 0.5 + r() * 0.06]], [w, w * 0.95], 5), { p: [-1.86 + i * 0.262 + (y % 2) * 0.1, 0.13 + y * 0.235, 0], r: [0, 0, r() * 3] })); }
  return [part(join(...logs), { ...billet, c: (f) => (Math.abs(f.nz) > 0.8 ? (f.g % 4 ? '#b5946a' : '#96764c') : '#5b4936') }), part(join(...[-1.98, 1.98].flatMap((x) => [-0.32, 0.32].map((z) => xf(block(0.1, H + 0.75, 0.1, { y0: -0.35 }), { p: [x, 0, z], r: [0, 0, x * -0.03] })))), timber)];
}
/** A screen of woven hazel, set up on whichever side the wind is on. The wind is what kills a clamp. */
export function windHurdle(v: number, d: Detail): Prop {
  const W = 3.2, H = 2.15, poles = d ? 4 : 7, out: Prop = [part(join(...Array.from({ length: poles }, (_, i) => tube([[-W / 2 + (i / (poles - 1)) * W, -0.25, 0], [-W / 2 + (i / (poles - 1)) * W + 0.03, H + 0.12 + (i % 2) * 0.16, -0.12]], [0.05, 0.035], 4)), tube([[-0.9, -0.1, -1.15], [-0.86, H * 0.82, -0.12]], [0.05, 0.04], 4), tube([[0.95, -0.1, -1.1], [0.9, H * 0.82, -0.12]], [0.05, 0.04], 4)), timber)];
  if (d) out.push(part(xf(block(W, H, 0.09, { y0: 0.05 }), { r: [-0.055, 0, 0] }), { c: '#5e4a34', v: 0.1, surf: 'timber' }));
  else out.push(part(join(...Array.from({ length: 15 }, (_, k) => { const y = 0.12 + k * 0.14, path = Array.from({ length: 9 }, (_, i): V3 => [-W / 2 - 0.06 + (i / 8) * (W + 0.12), y + Math.sin(i * 1.9 + k) * 0.02, -y * 0.055 + ((i + k) % 2 ? 0.055 : -0.055)]); return tube(path, [0.075], 4, 0.6); }).filter((_, k) => !(v && k > 12))), { c: (f) => (f.g % 4 ? '#6b553a' : '#54422d'), v: 0.13, top: 0.14, surf: 'timber' }));
  return out;
}

// ── The Paymaster's Camp ────────────────────────────────────────────────────────
const pale: Paint = { c: '#b3a47c', v: 0.03, surf: 'none' };
const wheel = (x: number, y: number, z: number, R: number, d: Detail): Prop => [part(xf(join(loft([{ y: -0.07, r: R }, { y: 0.07, r: R }], { n: d ? 8 : 14, capTop: false, capBot: false }), loft([{ y: 0.07, r: R * 0.86 }, { y: -0.07, r: R * 0.86 }], { n: d ? 8 : 14, capTop: false, capBot: false }), loft([{ y: -0.14, r: 0.17 }, { y: 0.14, r: 0.15 }], { n: 7 }), ...Array.from({ length: d ? 3 : 5 }, (_, i) => xf(block(R * 1.8, 0.08, 0.09), { r: [0, (i / (d ? 3 : 5)) * Math.PI, 0] }))), { p: [x, y, z], r: [0, 0, Math.PI / 2] }), timber)];
/**
 * The pay wagon: an iron chest on four wheels, with a flap that comes down and becomes a counter. Behind the bars sits a man who
 * says a number, and it is always less than one thought. Two lamps, a hand on a cloth, a step for short people.
 */
export function payWagon(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(5.0, 2.35, 2.3, { bev: 0.05 }), { p: [0, 2.35, 0] })), { c: (f) => (f.g % 3 ? '#4b3a2b' : '#574433'), v: 0.07, top: 0.12, surf: 'timber' })];
  // Bands and rivets: whoever built it thought of everybody who would want to get in.
  out.push(part(join(...[-2.45, -1.55, 1.55, 2.45].map((x) => xf(block(0.16, 2.45, 2.42), { p: [x, 2.35, 0] })), xf(block(5.12, 0.16, 2.42), { p: [0, 1.22, 0] }), xf(block(5.12, 0.16, 2.42), { p: [0, 3.5, 0] }), ...(d ? [] : Array.from({ length: 7 }, (_, i) => tube([[-1.05 + i * 0.35, 1.98, 1.2], [-1.05 + i * 0.35, 3.05, 1.2]], [0.035, 0.035], 4))), xf(block(0.5, 0.16, 0.08), { p: [2.0, 2.3, 1.22] })), iron));
  out.push(part(xf(block(2.6, 1.12, 0.06), { p: [0, 2.52, 1.14] }), { c: '#8a5a22', v: 0.04, glow: 0.5, surf: 'none' }), part(join(xf(block(2.7, 0.09, 0.85), { p: [0, 1.88, 1.58] }), tube([[-1.2, 1.86, 1.95], [-1.2, 1.3, 1.18]], [0.04, 0.04], 4), tube([[1.2, 1.86, 1.95], [1.2, 1.3, 1.18]], [0.04, 0.04], 4), xf(block(1.5, 0.16, 0.7), { p: [0, 0.5, 2.3] }), xf(block(1.3, 0.5, 0.5, { y0: 0 }), { p: [0, 0, 2.3] })), plank));
  // The awning, in the Host's colours, on two poles.
  out.push(part(xf(cloth({ w0: 4.6, w1: 4.9, len: 2.5, cols: d ? 3 : 8, rows: d ? 1 : 4, thick: 0.05 }), { p: [0, 3.62, 1.18], r: [-1.24, 0, 0] }), { ...red, c: (f) => (Math.floor(f.x * 1.25 + 40) % 2 ? '#8b2f2a' : '#b9a888') }), part(join(...[-2.3, 2.3].map((x) => tube([[x, -0.1, 3.5], [x, 2.85, 3.5]], [0.06, 0.05], 5)), tube([[-2.45, 2.84, 3.5], [2.45, 2.84, 3.5]], [0.045, 0.045], 4)), timber));
  for (const [x, z] of [[-1.75, 1.25], [1.75, 1.25], [-1.75, -1.25], [1.75, -1.25]] as const) out.push(...wheel(x, 0.82, z, 0.82, d));
  out.push(part(xf(loft([{ y: 0, rx: 2.62, rz: 1.35 }, { y: 0.42, rx: 2.3, rz: 1.02 }, { y: 0.62, rx: 1.5, rz: 0.5 }], { n: 8 }), { p: [0, 3.55, 0] }), { ...iron, c: '#3a3c42' }));
  out.push(part(join(...[-1, 1].map((s) => xf(loft([{ y: -0.16, r: 0.12 }, { y: 0.12, r: 0.14 }], { n: 6 }), { p: [s * 2.1, 3.05, 1.38] }))), lit), part(join(tube([[2.5, 1.0, 0], [4.6, 0.32, 0]], [0.09, 0.07], 5), xf(block(0.12, 0.12, 1.5), { p: [4.4, 0.4, 0] })), timber));
  // Under the counter three chests, and on it what is left of today.
  if (!d) { const r = mulberry32(6); out.push(part(join(...[[-0.7, 0.18], [-0.35, 0.1], [0.15, 0.24], [0.55, 0.06], [0.85, 0.15]].map(([x, h]) => xf(loft([{ y: 0, r: 0.075 }, { y: h!, r: 0.075 }], { n: 7 }), { p: [x!, 1.93, 1.62 + r() * 0.2] })), xf(loft([{ y: 0.14, r: 0.02 }, { y: 0.1, r: 0.09 }, { y: 0, r: 0.12 }], { n: 7 }), { p: [1.15, 1.93, 1.6] })), brass), part(xf(block(0.42, 0.07, 0.32), { p: [-1.05, 1.96, 1.6], r: [0, 0.3, 0] }), pale)); }
  return out;
}
/** Iron-bound, chained to each other and to a post, with a number on every lid. */
export function chestStack(v: number, d: Detail): Prop {
  const list: readonly (readonly [number, number, number, number])[] = v ? [[-0.7, 0, 0, 0.1], [0.55, 0, 0.1, -0.12], [-0.05, 0.72, 0.04, 0.2]] : [[-1.2, 0, 0, 0.06], [0, 0, 0.12, -0.08], [1.2, 0, 0, 0.12], [-0.6, 0.72, 0.02, -0.05], [0.62, 0.72, 0.06, 0.15], [0, 0, 1.0, 0.5]], bodies: Poly[] = [], bands: Poly[] = [];
  for (const [x, y, z, a] of list) { const t = { p: [x, y, z] as V3, r: [0, a, 0] as V3 }; bodies.push(xf(join(block(1.05, 0.46, 0.66, { y0: 0 }), xf(loft([{ y: -0.52, rx: 0.33, rz: 0.24 }, { y: 0.52, rx: 0.33, rz: 0.24 }], { n: d ? 6 : 9 }), { r: [0, 0, Math.PI / 2], p: [0, 0.46, 0] })), t)); if (!d) bands.push(...[-0.4, 0, 0.4].map((q) => xf(block(0.09, 0.74, 0.7, { y0: 0 }), { ...t, p: [x + Math.cos(a) * q, y, z - Math.sin(a) * q] })), xf(block(0.18, 0.2, 0.06), { ...t, p: [x + Math.sin(a) * 0.35, y + 0.42, z + Math.cos(a) * 0.35] })); }
  const out: Prop = [part(join(...bodies), { c: (f) => (f.g % 4 ? '#5a4632' : '#493826'), v: 0.08, top: 0.16, surf: 'timber' }), part(tube([[-1.95, -0.3, -0.3], [-1.95, 1.5, -0.3]], [0.11, 0.1], 6), timber)];
  if (bands.length) out.push(part(join(...bands, rope([[-1.95, 1.2, -0.25], [-1.2, 0.35, 0.36], [0, 0.6, 0.5], [1.2, 0.4, 0.4], [1.75, 0.02, 0.5]], 0.045)), iron));
  return out;
}
/** Not everybody who comes to the counter is paid. Bars on four wheels, and straw. */
export function cageWagon(v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(3.6, 0.2, 1.9), { p: [0, 1.05, 0] }), xf(block(3.7, 0.16, 2.0), { p: [0, 2.95, 0] }), ...[-1.7, 1.7].flatMap((x) => [-0.88, 0.88].map((z) => xf(block(0.16, 1.9, 0.16), { p: [x, 2, z] }))), tube([[1.8, 0.95, 0], [3.7, 0.3, 0]], [0.08, 0.06], 5)), timber)];
  const n = d ? 5 : 9, bars: Poly[] = []; for (let i = 0; i < n; i++) for (const z of [-0.88, 0.88]) { if (v && z > 0 && i === 3) { bars.push(tube([[-1.5 + (i / (n - 1)) * 3, 1.1, z], [-1.3 + (i / (n - 1)) * 3, 1.9, z + 0.35], [-1.0 + (i / (n - 1)) * 3, 2.3, z + 0.7]], [0.035, 0.03], 4)); continue; } bars.push(tube([[-1.5 + (i / (n - 1)) * 3, 1.1, z], [-1.5 + (i / (n - 1)) * 3, 2.92, z]], [0.035, 0.035], 4)); }
  for (const x of [-1.7, 1.7]) for (const z of d ? [0] : [-0.55, -0.18, 0.18, 0.55]) bars.push(tube([[x, 1.1, z], [x, 2.92, z]], [0.035, 0.035], 4));
  out.push(part(join(...bars), iron), part(xf(rock(mulberry32(v + 2), 0.75, { detail: 1, cuts: 0, rough: 0.3, squash: [1.6, 0.24, 0.8] }), { p: [-0.5, 1.2, 0] }), { c: '#9c8449', v: 0.12, top: 0.16, surf: 'thatch' }));
  for (const [x, z] of [[-1.25, 1.05], [1.25, 1.05], [-1.25, -1.05], [1.25, -1.05]] as const) out.push(...wheel(x, 0.66, z, 0.66, d));
  return out;
}
/** Names on slips of paper, four hundred of them, nailed in columns. One column is for those who have been paid, and it is the short one. */
export function nameWall(_v: number, d: Detail): Prop {
  const r = mulberry32(44), W = 4.4, out: Prop = [part(join(...[-W / 2, 0, W / 2].map((x) => xf(block(0.2, 3.3, 0.2, { y0: -0.4 }), { p: [x, 0, -0.1] })), ...Array.from({ length: d ? 1 : 6 }, (_, i) => xf(block(W, (d ? 2.2 : 0.35), 0.07), { p: [0, (d ? 1.75 : 0.85 + i * 0.36), 0.03], r: [0, 0, (r() - 0.5) * 0.012] })), xf(block(W + 0.7, 0.12, 0.8), { p: [0, 3.05, 0.12], r: [0.24, 0, 0] })), plank)];
  const slips: Poly[] = []; for (let c = 0; c < (d ? 5 : 11); c++) { const n = d ? 4 : c === 10 ? 3 : 7 + Math.floor(r() * 3); for (let i = 0; i < n; i++) slips.push(xf(block(d ? 0.42 : 0.26, d ? 0.3 : 0.15, 0.02), { p: [-W / 2 + 0.34 + c * (d ? 0.92 : 0.375) + (r() - 0.5) * 0.05, 2.72 - i * (d ? 0.48 : 0.21), 0.085], r: [0, 0, (r() - 0.5) * 0.22] })); }
  out.push(part(join(...slips), { c: (f) => (f.g % 9 === 0 ? '#b8a888' : '#d9cfb4'), v: 0.06, surf: 'none' }));
  if (!d) out.push(part(xf(loft([{ y: -0.16, r: 0.11 }, { y: 0.12, r: 0.13 }], { n: 6 }), { p: [W / 2 + 0.2, 2.5, 0.22] }), lit));
  return out;
}
/** Where one waits for one's name: a sail over benches, open on every side, long enough for a company. */
export function waitingSail(_v: number, d: Detail): Prop {
  const W = 7, D = 4.2, cols = d ? 4 : 12, rows = d ? 3 : 8, p: Poly = { p: [], f: [], g: [] }, at = (i: number, k: number): V3 => { const u = i / cols, w = k / rows; return [-W / 2 + u * W, 2.45 + 1.0 * (1 - Math.abs(w * 2 - 1)) - 0.34 * Math.sin(u * Math.PI) * Math.sin(w * Math.PI), -D / 2 + w * D]; };
  for (const lift of [0.03, -0.03]) for (let i = 0; i <= cols; i++) for (let k = 0; k <= rows; k++) { const [x, y, z] = at(i, k); p.p.push(x, y + lift, z); }
  const n = rows + 1, half = (cols + 1) * n; let g = 0; for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) { const a = i * n + k, b = a + 1, c = a + n, e = c + 1; p.f.push(a, b, c, b, e, c, half + a, half + c, half + b, half + b, half + c, half + e); p.g.push(g, g, g + 1, g + 1); g += 2; }
  const out: Prop = [part(p, { ...canvas, c: (f) => (Math.floor((f.x + 40) / 1.17) % 2 ? '#a3937a' : '#7d2f2a') }), part(join(...[-W / 2, 0, W / 2].flatMap((x) => [[x, -D / 2, 2.5], [x, D / 2, 2.5], ...(x === 0 ? [] : [[x, 0, 3.5]])]).map(([x, z, h]) => tube([[x!, -0.2, z!], [x!, h! + 0.12, z!]], [0.07, 0.055], 5))), timber)];
  if (!d) out.push(part(join(...[-1.15, 0.05, 1.25].flatMap((z) => [xf(block(5.4, 0.08, 0.36), { p: [0, 0.48, z] }), ...[-2.3, 0, 2.3].map((x) => xf(block(0.1, 0.48, 0.3, { y0: 0 }), { p: [x, 0, z] }))])), plank), part(join(...[-W / 2, W / 2].flatMap((x) => [-1, 1].map((s) => rope([[x, 2.55, s * (D / 2)], [x * 1.12, 1.2, s * (D / 2 + 0.9)], [x * 1.2, 0, s * (D / 2 + 1.5)]], 0.025)))), { c: '#8d7c5c', v: 0.05, surf: 'none' }));
  return out;
}
