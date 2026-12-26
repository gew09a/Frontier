import { BUILDS } from '../../../materials/way.ts';
import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, iron, lit, plank, rope, timber, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/** The Candlepit, the Webwood and the Far Shore: what is cut into the ground, spun over it, and washed up on it. */
const TAU = Math.PI * 2;
const cut: Paint = BUILDS ? { c: (f) => (f.ny > 0.7 ? '#a39b85' : f.g % 6 === 1 ? '#938a78' : '#a0977f'), v: 0.05, top: 0.06, fade: [0, 1.6, 0.8], surf: 'stone' } : { c: (f) => (f.ny > 0.7 ? '#d6caae' : f.g % 7 === 0 ? '#9c907a' : f.g % 3 ? '#c0b49a' : '#afa288'), v: 0.07, top: 0.12, fade: [0, 1.6, 0.7], surf: 'stone' }, waste: Paint = { c: (f) => (f.g % 3 ? '#a59a83' : '#8b806b'), v: 0.09, top: 0.14, surf: 'stone' };
const silk: Paint = { c: '#c9ccd2', v: 0.05, glow: 0.2, surf: 'none' }, shroud: Paint = { c: (f) => (f.g % 3 ? '#b4b6bb' : '#9ea1a9'), v: 0.06, top: 0.2, glow: 0.05, surf: 'cloth' }, tar: Paint = { c: (f) => (f.g % 3 ? '#2d2723' : '#3a322b'), v: 0.08, top: 0.16, surf: 'timber' };
const grey: Paint = { c: (f) => (f.g % 4 ? '#7d756a' : '#69625a'), v: 0.1, top: 0.16, surf: 'timber' }, red: Paint = { c: '#a8322a', v: 0.06, top: 0.14, surf: 'cloth' };
/** A thread as a narrow band seen from both sides. */
const thread = (a: V3, b: V3, w: number, into: Poly, up: V3 = [0, 0, 1]): void => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; let nx = dy * up[2] - dz * up[1], ny = dz * up[0] - dx * up[2], nz = dx * up[1] - dy * up[0]; const l = Math.hypot(nx, ny, nz) || 1; nx *= w / l; ny *= w / l; nz *= w / l;
  const o = into.p.length / 3, g = into.g.length; into.p.push(a[0] - nx, a[1] - ny, a[2] - nz, a[0] + nx, a[1] + ny, a[2] + nz, b[0] + nx, b[1] + ny, b[2] + nz, b[0] - nx, b[1] - ny, b[2] - nz); into.f.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); into.g.push(g, g, g + 1, g + 1);
};

// ── The Candlepit ───────────────────────────────────────────────────────────────
/**
 * A face as quarrymen leave it: seven metres of rock taken out in blocks, so that what stays is steps, corners and the marks of
 * wedges. Three of them, and none of them has a round place on it.
 */
export function cutFace(v: number, d: Detail): Prop {
  const r = mulberry32(v * 13 + 5), rocks: Poly[] = [], W = 7.4, cols = d ? 4 : 7;
  // Taken out in courses that run through, each a step further back, and long blocks in every one of them.
  let left = -W / 2, right = W / 2;
  if (BUILDS) for (let y = -2.4, k = 0; y < 3.7 + (v === 1 ? 0.8 : 0); k++) {
    const h = y < 0 ? 2.5 : [0.95, 0.8, 1.1][k % 3]!, z = -0.4 - k * 0.3, n = d ? 2 : 3 + ((k + v) % 2); // Towards the top less and less is left, always resting on what lies below.
    if (y > 2.2) { if ((k + v) % 2) left += W * (0.14 + r() * 0.16); else right -= W * (0.14 + r() * 0.16); }
    let x = left - (y > 2.2 ? 0 : ((k * 0.37 + v * 0.21) % 1) * 0.5);
    for (let i = 0; i < n && x < right - 0.2; i++) { const w = i === n - 1 ? right + 0.1 - x : Math.min(right + 0.1 - x, (W / n) * (0.75 + r() * 0.5)); rocks.push(xf(block(w - 0.03, h - 0.02, 2.8, { y0: 0, ...(d ? {} : { bev: 0.045 }) }), { p: [x + w / 2, y, z + (r() - 0.5) * 0.12], r: [0, (r() - 0.5) * 0.02, 0] })); x += w; }
    y += h;
  } else for (let i = 0; i < cols; i++) {
    const w = W / cols, x = -W / 2 + (i + 0.5) * w; let y = -2.4, z = -0.4 + (r() - 0.5) * 0.5; const top = 3.6 + (r() - 0.35) * 1.7 + (v === 1 ? (i / cols) * 1.1 : v === 2 ? -Math.abs(i - cols / 2) * 0.35 : 0);
    while (y < top) { const h = y < 0 ? 2.5 : 0.85 + r() * 0.75, dd = 2.6 + r() * 0.5; rocks.push(xf(block(w * (1.02 + r() * 0.1), h + 0.04, dd, { y0: 0, ...(d ? {} : { bev: 0.05 }) }), { p: [x + (r() - 0.5) * 0.12, y, z], r: [0, (r() - 0.5) * 0.09, 0] })); y += h; z -= r() < 0.55 ? 0.34 + r() * 0.42 : 0; }
  }
  const out: Prop = [part(join(...rocks), cut)];
  if (!d) {
    // The holes for the wedges in a row, where the next one would have come off; what fell; a bush that took its chance.
    out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(block(0.09, 0.34, 0.08), { p: [-1.7 + i * 0.34, 1.45 + v * 0.1, 1.18] }))), { c: '#4e463a', v: 0, surf: 'none' }));
    out.push(part(join(...Array.from({ length: 9 }, () => xf(block(0.3 + r() * 0.5, 0.25 + r() * 0.35, 0.3 + r() * 0.4, { bev: 0.03 }), { p: [(r() - 0.5) * W, 0.05, 1.5 + r() * 0.9], r: [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5] }))), waste));
    if (!BUILDS) out.push(part(join(...Array.from({ length: 3 }, () => xf(rock(r, 0.4 + r() * 0.2, { detail: 1, cuts: 0, rough: 0.28, squash: [1.3, 0.55, 0.8] }), { p: [(r() - 0.5) * W * 0.8, 2.6 + r() * 1.3, -0.3] }))), { c: (f) => (f.g % 3 ? '#66713c' : '#7d8447'), v: 0.13, top: 0.22, surf: 'leaf' }));
  }
  return out;
}
/** Logs laid crosswise and filled with stones: what keeps the bank off the ramp. */
export function cribWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 61), W = 4.2, H = 2.5, logs: Poly[] = [], n = d ? 3 : 7;
  for (let k = 0; k < n; k++) { const y = -0.2 + (k / (n - 1)) * H, z = -0.1 - (k / n) * 0.42, w = d ? 0.3 : 0.175; logs.push(tube([[-W / 2 - 0.12 - r() * 0.2, y, z], [W / 2 + 0.12 + r() * 0.2, y + (r() - 0.5) * 0.05, z]], [w, w * 0.94], d ? 4 : 6)); if (!d && k < n - 1) for (const x of [-1.6, 0, 1.6]) logs.push(tube([[x + (k % 2) * 0.5 - 0.25, y + 0.18, z + 0.34], [x + (k % 2) * 0.5 - 0.25, y + 0.18, z - 1.0]], [0.13, 0.13], 6)); }
  return [part(join(...logs), { c: (f) => (Math.abs(f.nx) > 0.8 || f.nz > 0.93 && f.g % 6 === 0 ? '#9a7b54' : f.g % 4 ? '#5d4c39' : '#4c3e2f'), v: 0.1, top: 0.12, surf: 'timber' }), part(xf(block(W, H + 0.3, 0.9, { y0: -0.5, tz: 0.8 }), { p: [0, 0, -0.72] }), waste)];
}
/** At the head of the ramp: two piers that were too good to sell, a beam, and under it a rail with forty hooks. Eleven of the lamps are back. */
export function pitGate(_v: number, d: Detail): Prop {
  const r = mulberry32(40), blocks: Poly[] = [], out: Prop = [];
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) blocks.push(xf(block(1.7 - k * 0.1, 1.06, 1.5 - k * 0.06, { y0: 0, ...(d ? {} : { bev: 0.05 }) }), { p: [s * 3.5 + (r() - 0.5) * 0.1, -0.5 + k * 1.04, (r() - 0.5) * 0.08], r: [0, (r() - 0.5) * 0.08, 0] }));
  out.push(part(join(...blocks), cut), part(join(xf(block(9.4, 0.5, 0.55), { p: [0, 4.95, 0], r: [0, 0, 0.012] }), xf(block(8.6, 0.3, 0.4), { p: [0, 5.75, 0] }), ...[-3, -1, 1, 3].map((x) => xf(block(0.24, 0.7, 0.24), { p: [x, 5.35, 0] }))), timber), part(xf(block(3.4, 0.95, 0.12), { p: [0, 5.5, 0.32], r: [0.05, 0, -0.02] }), plank));
  // A candle painted on the board: anybody can read that.
  out.push(part(join(xf(block(0.26, 0.5, 0.05), { p: [0, 5.42, 0.42] }), xf(block(2.7, 0.06, 0.04), { p: [0, 5.15, 0.4] })), { c: '#d9cfb0', v: 0.03, surf: 'none' }), part(xf(loft([{ y: 0, r: 0.07 }, { y: 0.1, r: 0.1 }, { y: 0.3, r: 0.01 }], { n: 6 }), { p: [0, 5.68, 0.43] }), { ...lit, glow: 1 }));
  out.push(part(tube([[-2.6, 4.42, 0.05], [2.6, 4.42, 0.05]], [0.05, 0.05], 5), iron));
  const there = [0, 1, 4, 6, 7, 11, 13, 14, 17, 18, 19], pots: Poly[] = [], hooks: Poly[] = [];
  for (let i = 0; i < 20; i++) { const x = -2.45 + i * 0.258; if (!d) hooks.push(tube([[x, 4.42, 0.05], [x, 4.2, 0.07]], [0.014, 0.014], 3)); if (there.includes(i) && (!d || i % 2 === 0)) pots.push(xf(loft([{ y: -0.34, r: 0.075 }, { y: -0.14, r: 0.085 }, { y: 0, r: 0.03 }], { n: 6 }), { p: [x, 4.2, 0.07] })); }
  if (hooks.length) out.push(part(join(...hooks), iron)); out.push(part(join(...pots), { ...lit, c: '#e2a54a', glow: 0.55 }));
  // Rails that go down through it, and a bell that is rung when a shift comes up.
  if (!d) out.push(part(xf(loft([{ y: 0.34, r: 0.04 }, { y: 0.2, r: 0.18 }, { y: -0.12, r: 0.24 }, { y: -0.2, r: 0.31 }], { n: 9 }), { p: [3.5, 5.36, 0.95] }), brass), part(rope([[3.5, 5.2, 0.95], [3.45, 3.4, 1.0], [3.55, 1.7, 0.95]], 0.025), { c: '#a08a5e', v: 0.05, surf: 'none' }), part(tube([[3.5, 5.8, 0], [3.5, 5.8, 1.0]], [0.09, 0.07], 5), timber));
  return out;
}
/** A block on rollers, with the ropes still on it. Eight men got it so far. */
export function stoneSled(v: number, d: Detail): Prop {
  const out: Prop = [part(xf(block(2.7, 1.45, 1.6, { y0: 0, ...(d ? {} : { bev: 0.05 }) }), { p: [0, 0.62, 0], r: [0, 0.03, 0.02] }), cut), part(join(...[-1, 1].map((s) => xf(block(3.8, 0.24, 0.24), { p: [0.1, 0.48, s * 0.62] })), ...[-1.3, -0.2, 0.9, 1.9].map((x) => xf(tube([[0, 0, -1.15], [0, 0, 1.15]], [0.18, 0.17], d ? 5 : 8), { p: [x, 0.18, 0], r: [0, (x + 0.3) * 0.05, 0] }))), timber)];
  if (!d) out.push(part(join(rope([[1.9, 0.6, 0.5], [3.4, 0.12, 0.8], [5.0, 0.04, 0.6]], 0.045), rope([[1.9, 0.6, -0.5], [3.2, 0.1, -0.9], [4.8, 0.04, -1.3]], 0.045), rope([[-0.5, 2.09, -0.84], [-0.5, 2.1, 0.84], [-0.5, 0.6, 0.86]], 0.04), rope([[0.6, 2.1, -0.84], [0.6, 2.11, 0.84], [0.6, 0.6, 0.86]], 0.04)), { c: '#a08a5e', v: 0.06, surf: 'none' }), part(xf(block(0.5, 0.42, 0.03), { p: [-0.3 + v * 0.4, 1.35, 0.83] }), { c: '#a8322a', v: 0.04, surf: 'none' }));
  return out;
}

// ── The Webwood ─────────────────────────────────────────────────────────────────
/**
 * Not a web, the web: between two dead firs, nine metres wide and as high as a house. In one the middle has been left open, just
 * wide enough for somebody to think that it is a gate; one is whole; and one has come down on one side and hangs like a sail.
 */
export function webVeil(v: number, d: Detail): Prop {
  const r = mulberry32(v + 51), W = 4.6, H = 8.2, net: Poly = { p: [], f: [], g: [] }, thick: Poly = { p: [], f: [], g: [] }, hub: V3 = v === 0 ? [0, 5.3, 0] : [(r() - 0.5) * 1.2, 4.4, 0], n = d ? 10 : 19, rings = d ? 4 : 10;
  const trunk = (s: number): Poly => tube([[s * (W + 0.35), -0.5, 0], [s * (W + 0.1), 3, 0.15], [s * (W + 0.25), 6.4, -0.1], [s * (W - 0.1), 10.4 + r(), 0.2]], [0.5, 0.36, 0.25, 0.04], d ? 6 : 9);
  const twigs = [-1, 1].flatMap((s) => (d ? [5.5] : [2.6, 4.1, 5.5, 6.8, 8]).map((y, i) => tube([[s * (W + 0.15), y, 0], [s * (W + 1.0 - (i % 2) * 2.2), y + 0.25, 0.7 - (i % 3) * 0.7], [s * (W + 1.6 - (i % 2) * 3.4), y - 0.15, 1.1 - (i % 3) * 1.1]], [0.1, 0.06, 0.012], 5)));
  const edge = (a: number): V3 => { const x = Math.sin(a), y = Math.cos(a), k = Math.min(x > 0 ? (W - hub[0]) / Math.max(0.01, x) : (W + hub[0]) / Math.max(0.01, -x), y > 0 ? (H - hub[1]) / Math.max(0.01, y) : (hub[1] - 0.05) / Math.max(0.01, -y)); return [hub[0] + x * k, hub[1] + y * k, 0]; };
  const ends = Array.from({ length: n }, (_, i) => edge((i / n) * TAU + (r() - 0.5) * 0.1));
  const at = (i: number, t: number): V3 => { const e = ends[i % n]!, sail = v === 2 ? 0.9 : 0.35; return [hub[0] + (e[0] - hub[0]) * t, hub[1] + (e[1] - hub[1]) * t - 0.22 * Math.sin(t * Math.PI), sail * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin(i))]; };
  // The way through: nothing below the hub within a pace and a half of the middle.
  const free = (q: V3): boolean => v === 0 && Math.abs(q[0]) < 1.75 && q[1] < 3.9, gone = (i: number): boolean => v === 2 && i % n > n * 0.28 && i % n < n * 0.46;
  for (let i = 0; i < n; i++) {
    if (!gone(i)) for (let k = 0; k < 4; k++) { const a = at(i, k / 4), b = at(i, (k + 1) / 4); if (free(a) || free(b)) continue; thread(a, b, 0.028, net); }
    for (let k = 1; k <= rings; k++) { if ((gone(i) || gone(i + 1)) && k > 2) continue; const t = (k / (rings + 0.6)) ** 0.92, a = at(i, t), b = at(i + 1, t), m: V3 = [(a[0] + b[0]) / 2 * 0.975 + hub[0] * 0.025, (a[1] + b[1]) / 2 - 0.09, (a[2] + b[2]) / 2]; if (free(a) || free(b) || free(m)) continue; thread(a, m, 0.02, net); thread(m, b, 0.02, net); }
  }
  // Old silk, thick as sacking, wherever it is fastened; and what hangs down from it.
  const flap = (pts: readonly V3[]): void => { const m = pts.length; for (const side of [1, -1]) { const o = thick.p.length / 3, g = thick.g.length; for (const q of pts) thick.p.push(q[0], q[1], q[2] + side * 0.012); for (let i = 1; i + 1 < m; i++) { if (side > 0) thick.f.push(o, o + i, o + i + 1); else thick.f.push(o, o + i + 1, o + i); thick.g.push(g); } } };
  for (const s of [-1, 1]) { flap([[s * W, H + 0.2, 0], [s * (W - 2.6), H - 0.1, 0.12], [s * (W - 1.5), H - 1.0, 0.3], [s * (W - 0.7), H - 1.7, 0.2], [s * W, H - 3.4, 0]]); flap([[s * W, 0, 0], [s * W, 2.3, 0], [s * (W - 0.6), 1.2, 0.25], [s * (W - 1.7), 0.02, 0.2]]); }
  if (v === 0) { const top = Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 1.8, 2.2 + Math.sin(a) * 1.8, 0.1]; }); for (let i = 0; i < 8; i++) { const a = top[i]!, b = top[i + 1]!, o = (q: V3, j: number): V3 => { const m = 1.3 + 0.17 * Math.sin(j * 2.3 + 1) + (j % 3 === 0 ? 0.22 : 0); return [q[0] * m, 2.2 + (q[1] - 2.2) * m + 0.1, 0.2 + 0.12 * Math.sin(j * 1.7)]; }; flap([a, b, o(b, i + 1), o(a, i)]); } for (const s of [-1, 1]) flap([[s * 1.8, 2.25, 0.1], [s * (s > 0 ? 2.7 : 2.4), 2.25, 0.2], [s * 2.15, 1.1, 0.32], [s * (s > 0 ? 2.5 : 3.0), 0, 0.3], [s * 1.95, 0, 0.1]]); }
  const out: Prop = [part(join(trunk(-1), trunk(1), ...twigs), { c: (f) => (f.g % 3 ? '#2f2a28' : '#3b3431'), v: 0.08, top: 0.14, surf: 'bark' }), part(net, { ...silk, sway: (x, y) => 0.02 * Math.max(0, 1 - Math.hypot(x - hub[0], y - hub[1]) / 5) }), part(thick, { ...shroud, glow: 0.1, sway: (x, y) => 0.01 * Math.max(0, 5 - Math.hypot(x, y - 5)) * 0.4 })];
  if (!d) out.push(part(join(...(v === 0 ? [[-3.3, 5.6], [3.0, 6.3]] : [[-2.4, 5.4], [1.9, 3.1], [2.8, 6.1]]).map(([x, y], i) => join(xf(loft([{ y: -0.62, r: 0.06 }, { y: -0.36, r: 0.24 }, { y: 0.05, r: 0.27 }, { y: 0.42, r: 0.13 }, { y: 0.7, r: 0.02 }], { n: 8 }), { p: [x!, y!, 0.4], r: [0, 0, 0.12 * (i - 1)] }), tube([[x!, y! + 0.6, 0.4], [x! + 0.05, H - 0.4, 0.15]], [0.02, 0.02], 3)))), shroud));
  return out;
}
/** Something of ours, wrapped: a handcart, a man on his knees, a deer that was in the middle of a jump. */
export function silkShroud(v: number, d: Detail): Prop {
  const r = mulberry32(v + 17), lumps: readonly (readonly [number, number, number, number, number, number])[] = ([
    [[0, 0.75, 0, 1.15, 0.6, 0.75], [-0.9, 0.55, 0.6, 0.5, 0.55, 0.2], [-0.9, 0.55, -0.6, 0.5, 0.55, 0.2], [1.3, 0.45, 0, 0.9, 0.16, 0.3]],
    [[0, 0.45, 0, 0.42, 0.5, 0.55], [0, 1.05, 0.02, 0.34, 0.55, 0.27], [0, 1.62, 0.1, 0.19, 0.23, 0.2], [0.3, 1.45, 0.35, 0.12, 0.42, 0.14], [-0.3, 1.45, 0.35, 0.12, 0.42, 0.14]],
    [[0, 1.45, 0, 0.8, 0.36, 0.3], [0.85, 2.0, 0, 0.24, 0.5, 0.16], [1.08, 2.45, 0, 0.32, 0.17, 0.14], [-0.75, 0.85, 0, 0.14, 0.75, 0.2], [0.65, 1.0, 0, 0.14, 0.5, 0.18]],
  ] as const)[v]!;
  const out: Prop = [part(join(...lumps.map(([x, y, z, a, b, c]) => xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 0, rough: 0.12 }), { p: [x, y, z], s: [a, b, c] })), xf(loft([{ y: -0.05, r: 1 }, { y: 0.16, r: 0.72 }, { y: 0.34, r: 0.34 }], { n: d ? 7 : 11 }), { s: [1.5, 1, 1.1] })), shroud)];
  const net: Poly = { p: [], f: [], g: [] }; for (let i = 0; i < (d ? 3 : 9); i++) { const a = (i / (d ? 3 : 9)) * TAU + r() * 0.3, h = v === 2 ? 1.9 : 1.1; thread([Math.sin(a) * 0.3, h, Math.cos(a) * 0.25], [Math.sin(a) * (1.9 + r() * 0.8), 0.02, Math.cos(a) * (1.6 + r() * 0.8)], 0.025, net, [Math.cos(a), 0, -Math.sin(a)]); }
  out.push(part(net, silk)); if (v === 0 && !d) out.push(part(join(tube([[1.4, 0.55, 0.32], [2.6, 0.75, 0.36]], [0.045, 0.04], 4), tube([[1.4, 0.55, -0.32], [2.6, 0.75, -0.36]], [0.045, 0.04], 4)), timber)); if (v === 2 && !d) out.push(part(join(...[-1, 1].map((s) => tube([[1.02, 2.58, s * 0.07], [0.92, 2.95, s * 0.28], [1.05, 3.25, s * 0.34]], [0.03, 0.025, 0.01], 4))), { c: '#8b7a5e', v: 0.05, surf: 'none' }));
  return out;
}
/** The Warden's thread: a red cord from post to post, waist-high, all the way in. He says that the way out is wherever the cord is. */
export function redThread(v: number, d: Detail): Prop {
  const L = 6.4, out: Prop = [part(tube([[-L / 2, -0.35, 0], [-L / 2 + (v ? 0.09 : -0.05), 1.35, 0.03]], [0.085, 0.07], 5), timber), part(rope([[-L / 2, 1.16, 0.04], [-L / 6, 0.86, 0.02], [L / 6, 0.84, 0.02], [L / 2, 1.14, 0.04]], d ? 0.05 : 0.032), red)];
  if (!d) out.push(part(join(...[-L / 2, -0.7, 1.6].map((x, i) => xf(cloth({ w0: 0.09, w1: 0.13, len: 0.42 + i * 0.06, cols: 1, rows: 2, thick: 0.01 }), { p: [x, i ? 0.86 : 1.18, 0.06], r: [0.04, 0, (i - 1) * 0.1] }))), { ...red, sway: (_x, y) => Math.max(0, 1.1 - y) * 0.16 }), ...(v ? [part(xf(loft([{ y: -0.15, r: 0.1 }, { y: 0.1, r: 0.12 }], { n: 6 }), { p: [-L / 2 + 0.1, 1.55, 0.03] }), lit), part(xf(block(0.28, 0.05, 0.28), { p: [-L / 2 + 0.1, 1.38, 0.03] }), iron)] : []));
  return out;
}

// ── The Far Shore ───────────────────────────────────────────────────────────────
/** Where the ferry was fast: two tarred beams with a wheel between them, a bell, and a rope as thick as an arm that goes out into the lake and down. */
export function ferryPost(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(...[-1, 1].map((s) => tube([[s * 1.05, -2.2, 0], [s * 0.86, 5.6, 0]], [0.3, 0.22], d ? 5 : 8)), xf(block(2.9, 0.34, 0.4), { p: [0, 5.35, 0] }), xf(block(2.5, 0.26, 0.3), { p: [0, 2.0, 0] }), tube([[0.95, 0.1, -2.4], [0.88, 4.2, 0]], [0.16, 0.13], 5), tube([[-0.95, 0.1, -2.4], [-0.88, 4.2, 0]], [0.16, 0.13], 5)), tar)];
  out.push(part(xf(join(loft([{ y: -0.12, r: 1.15 }, { y: 0, r: 1.02 }, { y: 0.12, r: 1.15 }], { n: d ? 9 : 16, capTop: false, capBot: false }), loft([{ y: 0.12, r: 0.92 }, { y: -0.12, r: 0.92 }], { n: d ? 9 : 16, capTop: false, capBot: false }), ...[0, 1, 2].map((i) => xf(block(1.95, 0.12, 0.14), { r: [0, (i * Math.PI) / 3, 0] }))), { p: [0, 3.55, 0], r: [0, 0, Math.PI / 2] }), grey), part(tube([[-0.8, 3.55, 0], [0.8, 3.55, 0]], [0.08, 0.08], 6), iron));
  out.push(part(join(tube([[0, 2.44, 0.1], [0, 2.5, 2.4], [0, 1.0, 7.5], [0, -0.7, 12]], [0.1, 0.1, 0.1, 0.09], d ? 4 : 6), ...(d ? [] : [tube([[0, 4.66, 0.1], [0, 4.6, -0.4], [0.1, 2.0, -2.0], [0.4, 0.1, -3.0]], [0.1, 0.1, 0.1, 0.1], 6)])), { c: (f) => (f.g % 2 ? '#8a7650' : '#6d5d40'), v: 0.08, surf: 'none' }));
  // Weed on the rope, a bell, and what the crossing costs.
  if (!d) { const r = mulberry32(9); out.push(part(join(...Array.from({ length: 7 }, (_, i) => xf(cloth({ w0: 0.12, w1: 0.05, len: 0.35 + r() * 0.5, cols: 1, rows: 3, thick: 0.01 }), { p: [0, 2.3 - i * 0.28, 3.2 + i * 0.95], r: [0, r(), 0] }))), { c: '#4c5a34', v: 0.1, surf: 'none', sway: (_x, y) => Math.max(0, 1.6 - y) * 0.05 }), part(xf(loft([{ y: 0.3, r: 0.04 }, { y: 0.18, r: 0.16 }, { y: -0.1, r: 0.22 }, { y: -0.17, r: 0.28 }], { n: 9 }), { p: [1.36, 4.75, 0] }), brass), part(xf(block(1.15, 0.75, 0.07), { p: [0, 1.55, 0.3], r: [0, 0, -0.03] }), plank), part(join(...[0.18, 0, -0.18].map((y, i) => xf(block(0.8 - i * 0.16, 0.05, 0.02), { p: [-0.06, 1.55 + y, 0.345] }))), { c: '#d9cfb0', v: 0.02, surf: 'none' })); }
  return out;
}
/** Half of somebody's boat, keel to the sky, with a door in the stern and a stovepipe through the planks. It has never leaked since. */
export function hullHouse(_v: number, d: Detail): Prop {
  const L = 6.6, n = d ? 5 : 9, ribs = d ? 6 : 9, p: Poly = { p: [], f: [], g: [] };
  const at = (i: number, k: number): V3 => { const t = i / n, a = (k / ribs) * Math.PI, w = 1.95 * Math.sqrt(Math.max(0.02, 1 - (t * 0.985) ** 2.4)), h = 2.55 - 0.25 * t + 0.35 * t ** 3; return [Math.cos(a) * w * (0.35 + 0.65 * Math.min(1, Math.sin(a) * 0 + 1)), Math.max(-0.2, Math.sin(a) ** 0.8 * h), L / 2 - t * L]; };
  for (let i = 0; i <= n; i++) for (let k = 0; k <= ribs; k++) p.p.push(...at(i, k));
  let g = 0; for (let i = 0; i < n; i++) for (let k = 0; k < ribs; k++) { const a = i * (ribs + 1) + k, b = a + 1, c = a + ribs + 1, e = c + 1; p.f.push(a, b, c, b, e, c, a, c, b, b, c, e); p.g.push(g, g, g + 1, g + 1); g += 2; }
  const front = Array.from({ length: ribs + 1 }, (_, k): V3 => { const q = at(0, k); return [q[0] * 0.95, q[1] * 0.96, L / 2 - 0.12]; }), wall: Poly = { p: [0, 0.6, L / 2 - 0.12], f: [], g: [] }; front.forEach((q) => wall.p.push(...q)); for (let k = 1; k <= ribs; k++) { wall.f.push(0, k, k + 1, 0, k + 1, k); wall.g.push(0, 1); }
  const out: Prop = [part(p, { c: (f) => (f.g % 4 < 2 ? '#4a4038' : '#3a322c'), v: 0.09, top: 0.18, surf: 'timber' }), part(wall, grey), part(tube(Array.from({ length: 6 }, (_, i): V3 => { const t = i / 5; return [0, 2.55 - 0.25 * t + 0.35 * t ** 3 + 0.05, L / 2 + 0.25 - t * (L + 0.5)]; }), [0.13, 0.13, 0.13, 0.13, 0.14, 0.16], 5), tar)];
  out.push(part(xf(block(0.95, 1.7, 0.08, { y0: 0 }), { p: [-0.25, 0, L / 2 - 0.05] }), { ...plank, c: '#3f5a5c' }), part(xf(loft([{ y: 0, r: 0.24 }, { y: 0.05, r: 0.24 }], { n: 9 }), { p: [0.75, 1.35, L / 2 - 0.1], r: [Math.PI / 2, 0, 0] }), lit), part(join(tube([[0.7, 1.7, -0.9], [0.72, 3.35, -0.9]], [0.13, 0.12], 7), xf(loft([{ y: 0, r: 0.24 }, { y: 0.16, r: 0.04 }], { n: 7 }), { p: [0.72, 3.46, -0.9] })), iron));
  if (!d) out.push(part(join(xf(block(1.5, 0.14, 0.9), { p: [-0.2, 0.06, L / 2 + 0.5] }), tube([[1.75, 0, L / 2 - 0.3], [1.9, 2.7, L / 2 - 0.6]], [0.05, 0.03], 4), tube([[1.95, 0, L / 2 - 0.45], [1.98, 2.5, L / 2 - 0.75]], [0.05, 0.03], 4), xf(block(0.2, 0.7, 0.05), { p: [1.9, 2.9, L / 2 - 0.62] }), xf(block(0.2, 0.7, 0.05), { p: [1.98, 2.7, L / 2 - 0.78] })), plank), part(join(...[-1.2, -0.4, 0.5].map((z, i) => xf(cloth({ w0: 0.55, w1: 0.5, len: 0.6 + i * 0.1, cols: 2, rows: 3, thick: 0.02 }), { p: [-1.99, 1.0, z], r: [0, -Math.PI / 2, 0] }))), { c: (f) => (f.g % 5 ? '#8e8672' : '#6f7a7c'), v: 0.08, surf: 'cloth', sway: (_x, y) => Math.max(0, 1 - y) * 0.04 }));
  return out;
}
/** Small boats of bark with a candle in each, along a plank: one for everybody the lake has kept. She puts them out on the water when there is no wind. */
export function candleBoats(_v: number, d: Detail): Prop {
  const r = mulberry32(14), boats: Poly[] = [], wax: Poly[] = [], fire: Poly[] = [], n = d ? 5 : 11;
  for (let i = 0; i < n; i++) { const x = -1.6 + (i / (n - 1)) * 3.2, row = i % 2, y = row ? 0.98 : 0.6, z = row ? -0.18 : 0.24; boats.push(xf(loft([{ y: 0, rx: 0.1, rz: 0.05 }, { y: 0.11, rx: 0.19, rz: 0.09 }], { n: 7 }), { p: [x, y, z], r: [0, (r() - 0.5) * 0.7, 0] })); wax.push(xf(loft([{ y: 0, r: 0.04 }, { y: 0.17, r: 0.035 }], { n: 5 }), { p: [x, y + 0.08, z] })); if (i % 4 !== 3) fire.push(xf(loft([{ y: 0, r: 0.02 }, { y: 0.05, r: 0.045 }, { y: 0.15, r: 0.005 }], { n: 5 }), { p: [x, y + 0.26, z] })); }
  return [part(join(xf(block(3.8, 0.07, 0.4), { p: [0, 0.56, 0.24] }), xf(block(3.8, 0.07, 0.4), { p: [0, 0.94, -0.18] }), ...[-1.7, 1.7].map((x) => xf(block(0.16, 1.5, 0.7, { y0: -0.5, tz: 0.6 }), { p: [x, 0, 0] }))), grey), part(join(...boats), { c: '#7a5e40', v: 0.1, surf: 'timber' }), part(join(...wax), { c: '#e0d3b0', v: 0.03, surf: 'none' }), part(join(...fire), { ...lit, glow: 1.2 })];
}
/** Driftwood where the water leaves it: roots without a tree, trees without a root. */
export function driftwood(v: number, d: Detail): Prop {
  const r = mulberry32(v + 29), L = 2.4 + v * 0.7, arms = d ? 2 : 6, out: Poly[] = [tube([[-L, 0.22, 0], [-L * 0.3, 0.3, 0.2], [L * 0.4, 0.26, -0.1], [L, 0.55, 0.15]], [0.2, 0.3, 0.26, 0.1], d ? 5 : 8)];
  for (let i = 0; i < arms; i++) { const s = i % 2 ? 1 : -1, x = s > 0 ? L * (0.2 + r() * 0.6) : -L * (0.7 + r() * 0.3), a = r() * TAU; out.push(tube([[x, 0.28, 0.05], [x + s * 0.3, 0.6 + Math.sin(a) * 0.35, Math.cos(a) * 0.45], [x + s * (0.5 + r() * 0.5), 0.85 + Math.sin(a) * 0.8, Math.cos(a) * 1.0]], [0.13, 0.08, 0.012], 5)); }
  return [part(join(...out), { c: (f) => (f.g % 3 ? '#a39a89' : '#8b8272'), v: 0.09, top: 0.18, surf: 'bark' })];
}
