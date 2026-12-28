import { rotate, type V3 } from '../../../materials/geo/index.ts';
import type { Heap } from './heap.ts';
import { course, DEEP, IRON, PLANK, roof, STONE, timber, turn, WOOD } from './house.ts';

/** What stands about a house, out of the same parts and as large as it always was: whoever plays bumps into the same things. */
const { PI, sin, cos, max, min, round } = Math;
type At = (x: number, y: number, z: number) => V3;
const posed = (p: V3, r: V3 = [0, 0, 0]): At => (x, y, z) => { const v = rotate([x, y, z], r); return [v[0] + p[0], v[1] + p[1], v[2] + p[2]]; };
const SACK = '#7d6a4a', STRAW = '#86713e';

export function cask(h: Heap, at: At, k = 1, c = '#7a5e43'): void {
  for (let i = 0; i < 3; i++) h.lay('staves', { to: [0.95 * k, null, null], c, by: (x, y, z) => { const v = rotate([x, y * k, z * k], [(i * 2 * PI) / 3, 0, 0]); return at(v[1], 0.475 * k + v[0], v[2]); } });
  for (const e of [-1, 1]) h.lay('lid', { to: [0.53 * k, null, 0.53 * k], c, k: 0.85, by: (x, y, z) => at(x, 0.475 * k + e * (0.445 * k + y), z) });
}
export function barrels(h: Heap, v: number): void {
  const spots: readonly { p: V3; r: V3 }[] = v === 0 ? [{ p: [-0.36, 0, -0.18], r: [0, 0, 0] }, { p: [0.42, 0, -0.26], r: [0, 1, 0.03] }, { p: [-0.1, 0.37, 0.05], r: [PI / 2, 0.5, 0] }] : [{ p: [-0.38, 0, 0.14], r: [0, 0, 0.02] }, { p: [0.4, 0, 0.18], r: [0, 1, 0.02] }, { p: [0.05, 0, -0.5], r: [0, 2, 0] }, { p: [0.02, 0.95, -0.1], r: [0, 0.4, 0.03] }];
  for (const s of spots) cask(h, posed(s.p, s.r));
}
export function crateAt(h: Heap, p: V3, k: number, yaw: number): void {
  const at = posed(p, [h.dice(-0.02, 0.02), yaw, h.dice(-0.02, 0.02)]), w = 0.80 * k, hi = 0.74 * k;
  for (let s = 0; s < 4; s++) {
    const m = turn((s * PI) / 2), side = (x: number, y: number, z: number): V3 => at(...m(x, y, z)); const n = h.far ? 1 : 3; h.lay('plank', { to: [w * 0.96, hi * 0.94, 0.02], c: '#17120e', by: (a, b, d) => side(a, hi / 2 + b, w / 2 - 0.07 + d) });
    for (let i = 0; i < n; i++) { const t = h.dice(-0.02, 0.02), ph = hi / n; h.lay('plank', { to: [w * 0.94, ph - 0.022 * k, 0.045 * k], c: PLANK, k: h.dice(0.85, 1.25), by: (a, b, d) => side(a, (i + 0.5) * ph + b + a * t, w / 2 - 0.03 + d) }); }
    h.lay('post', { to: [hi + 0.04 * k, 0.125 * k, 0.125 * k], c: WOOD, by: (a, b, d) => side(w / 2 - 0.04 * k + b, hi / 2 + a, w / 2 - 0.04 * k + d) });
    if (!h.far) { for (const y of [0.07, hi - 0.06]) h.lay('plank', { to: [w * 0.92, 0.10 * k, 0.045 * k], c: WOOD, k: 1.15, by: (a, b, d) => side(a, y + b, w / 2 + 0.012 + d) }); if (s % 2 === 0) h.lay('plank', { to: [Math.hypot(w, hi) * 0.80, 0.10 * k, 0.04 * k], c: WOOD, k: 1.15, by: (a, b, d) => { const v = rotate([a, b, d], [0, 0, 0.74]); return side(v[0], hi / 2 + v[1], w / 2 + 0.010 + v[2]); } }); }
  }
  const n = h.far ? 1 : 4; for (let i = 0; i < n; i++) { const pw = (w + 0.05 * k) / n; h.lay('plank', { to: [w + 0.06 * k, 0.05 * k, pw - 0.014], c: PLANK, k: h.dice(0.95, 1.3), by: (a, b, d) => at(a, hi + 0.02 * k + b, -(w + 0.05 * k) / 2 + (i + 0.5) * pw + d) }); }
}
const sackAt = (h: Heap, p: V3, k: number, r: V3): void => { h.lay('sack', { to: [0.82 * k, 0.40 * k, 0.56 * k], p, r, c: SACK, k: h.dice(0.85, 1.15) }); };
export function crates(h: Heap): void { crateAt(h, [-0.36, -0.05, -0.18], 1, 0.12); crateAt(h, [0.48, -0.05, 0.1], 0.86, -0.25); crateAt(h, [-0.28, 0.72, -0.14], 0.8, 0.5); sackAt(h, [-0.22, 0.28, 0.50], 0.9, [0.1, 0.4, 1.25]); sackAt(h, [0.46, 0.75, 0.12], 0.72, [0, 0.9, 0.05]); }

export function wheel(h: Heap, at: At, R: number): void {
  const c = '#665040', n = 3; for (let i = 0; i < n; i++) { const l = (2 * PI * R) / n; h.lay('beam', { to: [l + 0.01, 0.13, 0.095], c, by: (a, b, d) => { const q = (i * 2 * PI) / n + a / R, r = R - 0.075 + b; return at(cos(q) * r, sin(q) * r, d); } }); for (let j = 0; j < 3; j++) h.lay('iron', { to: [l / 3 + 0.01, 0.02, 0.10], c: IRON, by: (a, b, d) => { const q = (i * 2 * PI) / n + ((j + 0.5) * 2 * PI) / (3 * n) + a / R, r = R - 0.006 + b; return at(cos(q) * r, sin(q) * r, d); } }); }
  const m = h.far ? 4 : 8; for (let i = 0; i < m; i++) { const q = (i * 2 * PI) / m + 0.2; h.lay('post', { to: [R - 0.2, 0.075, 0.06], c, by: (a, b, d) => { const r = (R - 0.02) / 2 + a; return at(cos(q) * r - sin(q) * b, sin(q) * r + cos(q) * b, d); } }); }
  h.lay('log', { to: [0.30, 0.25, 0.25], c, by: (a, b, d) => at(b, d, a) }); h.lay('iron', { to: [0.12, null, 0.10], c: IRON, by: (a, b, d) => at(a, d, 0.152 + b) });
}
export function cart(h: Heap, v: number): void {
  const tip = 0.09, bed = posed([0, 0, 0], [tip, 0, 0]), n = 5;
  for (let i = 0; i < n; i++) h.lay('plank', { to: [2.36 + h.dice(-0.05, 0.05), 0.065, 0.255], c: PLANK, k: h.dice(0.8, 1.2), by: (a, b, d) => bed(-0.52 + i * 0.26 + d, 0.84 + b, -0.55 + a) });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) h.lay('plank', { to: [2.42 + h.dice(-0.08, 0.08), 0.20, 0.05], c: PLANK, k: h.dice(0.85, 1.2), by: (a, b, d) => bed(s * (0.69 + (i * 0.23 + b) * 0.16) + d, 0.99 + i * 0.235 + b + 0.02 * sin(a * 2 + i), -0.55 + a) });
    for (const z of [-1.62, -0.55, 0.5]) h.lay('post', { to: [0.72, 0.09, 0.075], c: WOOD, by: (a, b, d) => bed(s * (0.755 + a * 0.16) + d, 1.02 + a, z + b) });
    // Shafts: two young trees, bent as they grew.
    h.lay('beam', { to: [3.0, 0.115, 0.115], c: WOOD, by: (a, b0, d0) => { const t = a / 3 + 0.5, g = 1.1 - 0.5 * t, b = b0 * g, d = d0 * g; return posed([0, 0, 0], [tip * 0.6, 0, 0])(s * (0.5 - 0.10 * t) + d, 0.74 - 0.26 * t * t + b, -1.05 + a + 1.5); } });
    wheel(h, posed([s * 0.89, 0.68, -0.6], [0, s * PI / 2, 0]), 0.68);
  }
  for (const [z, hi] of [[-1.72, 2], [0.60, 1]] as const) for (let i = 0; i < hi; i++) h.lay('plank', { to: [1.38, 0.2, 0.05], c: PLANK, by: (a, b, d) => bed(a, 0.98 + i * 0.225 + b, z + d) });
  h.lay('beam', { to: [1.62, 0.14, 0.14], c: WOOD, p: [0, 0.68, -0.6] });
  if (v === 0) { for (let i = 0; i < 18; i++) { const u = i / 17, z = -1.5 + (i % 6) * 0.34, y = 1.0 + Math.floor(i / 6) * 0.17, s = i % 2 ? 1 : -1; h.lay('sheaf', { to: [h.dice(0.9, 1.2), 0.26, 0.55], c: STRAW, k: h.dice(0.85, 1.15), by: (a, b, d) => bed(s * (0.18 - 0.05 * u) + s * a * 0.62, y + b + 0.10 * cos(z + 0.5) - 0.32 * (a + 0.4) * (a > -0.1 ? 0.6 : 0), z + d) }); } timber(h, [0.1, 1.2, -1.1], [0.55, 2.25, -0.5], 0.055, { part: 'rail', c: PLANK }); }
  else { sackAt(h, bed(-0.28, 1.05, -1.25), 1, [0, 1.4, 0]); sackAt(h, bed(0.30, 1.06, -1.2), 1.02, [0, 1.75, 0]); sackAt(h, bed(-0.26, 1.05, -0.45), 1, [0, 1.2, 0]); sackAt(h, bed(0.3, 1.05, -0.35), 0.95, [0, 1.9, 0]); sackAt(h, bed(0.02, 1.36, -0.9), 1, [0.05, 0.4, 0.05]); }
}
export function fence(h: Heap, v: number): void {
  for (const x of [-1.86, 0, 1.86]) { const t = h.dice(1.0, 1.32), a = h.dice(-0.09, 0.09); timber(h, [x, -0.35, 0], [x + a, t, h.dice(-0.08, 0.08)], 0.17, { deep: 0.145, part: 'brace', c: '#5a4a39' }); }
  const rail = (y: number, x0: number, x1: number, dy: number): void => { const l = x1 - x0, n = Math.max(1, Math.round(l / 2.1)); for (let i = 0; i < n; i++) { const a = i / n, w = l / n + 0.16; h.lay('rail', { to: [w, h.dice(0.125, 0.15), 0.085], c: '#64533f', by: (p, b, d) => { const t = a + 0.5 / n + p / l; return [x0 + t * l, y + dy * t + b - 0.03 * sin(t * PI * n) + (i % 2 ? 0.03 : -0.02), 0.10 + d + (i % 2 ? 0.035 : 0)]; } }); } };
  rail(0.9, -2.02, 2.02, 0.03); if (v === 0) rail(0.48, -2.02, 2.02, -0.02); else if (v === 1) rail(0.46, -2.02, 0.5, -0.2); else rail(0.5, -2.02, 2.02, -0.44);
}
/** An iron cage under a flared hat. Its middle at `p`. */
export function lantern(h: Heap, p: V3, k = 1): void {
  const at = posed(p), w = 0.24 * k, hi = 0.36 * k; for (let s = 0; s < 4; s++) { const m = turn((s * PI) / 2), q: At = (x, y, z) => at(...m(x, y, z)); h.lay('pane', { to: [w * 0.9, hi, 0.004], c: '#ffb457', glow: 1, by: (x, y, z) => q(x * (1 + 0.25 * y / hi), y, w * 0.45 * (1 + 0.25 * y / hi) + z) }); h.lay('iron', { to: [hi + 0.03, 0.03, 0.036 * k], c: '#38332f', by: (a, b, d) => q((w / 2) * (1 + 0.25 * a / hi) + d, a, (w / 2) * (1 + 0.25 * a / hi) + b) }); }
  h.lay('cap', { to: [w * 1.75, 0.22 * k, w * 1.75], p: [p[0], p[1] + hi / 2 + 0.10 * k, p[2]], c: '#38332f' }); h.lay('cap', { to: [w * 1.25, 0.075 * k, w * 1.25], p: [p[0], p[1] - hi / 2 - 0.02 * k, p[2]], r: [PI, 0, 0], c: '#38332f' });
}
export function lampPost(h: Heap): void {
  const x = -0.30; timber(h, [x + 0.05, -0.35, 0], [x - 0.02, 3.18, 0.02], 0.19, { part: 'beam', bow: 0.05 }); timber(h, [x - 0.12, 2.98, 0.01], [0.24, 3.06, 0.01], 0.13, { part: 'brace', bow: 0.04 }); timber(h, [x + 0.04, 2.42, 0.01], [0.02, 2.96, 0.01], 0.09, { part: 'brace', bow: -0.05 });
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; h.lay('stone', { to: [h.dice(0.26, 0.36), h.dice(0.2, 0.3), 0.26], p: [x + 0.04 + cos(a) * 0.2, 0.03, sin(a) * 0.2], r: [0, -a + PI / 2, h.dice(-0.2, 0.2)], c: STONE }); }
  h.lay('iron', { to: [0.17, 0.02, 0.03], c: '#38332f', p: [0.04, 2.95, 0.01], r: [0, 0, PI / 2] }); lantern(h, [0.04, 2.58, 0.01], 1.12);
}
export function well(h: Heap): void {
  const R = 1.0, rows = h.far ? 2 : 4, rh = 0.93 / rows; h.over = (x, y, z) => [x + 0.02 * y * sin(z * 2), y, z];
  for (let i = -1; i < rows; i++) { const r = R - 0.02 * i, l = PI * r; for (const s of [-1, 1]) course(h, -l / 2 + (i % 2) * 0.1, l / 2 + (i % 2) * 0.1, i * rh, rh, 0.30, (x, y, z) => { const a = x / r + (s * PI) / 2, q = r - 0.10 + z; return [sin(a) * q, y, cos(a) * q]; }, null, [0.34, 0.62]); }
  const n = h.far ? 5 : 9; for (let i = 0; i < n; i++) { const a0 = ((i + 0.5) * 2 * PI) / n, l = ((2 * PI) / n) * 1.0, t = h.dice(-0.012, 0.012); h.lay('slab', { to: [l + 0.05, 0.18 * h.dice(0.92, 1.12), 0.44], c: '#80776a', k: h.dice(0.88, 1.12), by: (x, y, z) => { const a = a0 + x, q = 0.93 + z; return [sin(a) * q, 1.0 + y + t + x * t, cos(a) * q]; } }); }
  for (let i = 0; i < 4; i++) { const m = turn((i * PI) / 2); h.lay('slab', { to: [1.35, 0.5, 0.1], c: '#2a2620', by: (x, y, z) => m(x, 0.8 + y, -0.70 + z) }); }
  for (const s of [-1, 1]) { timber(h, [s * 0.93, 1.02, 0], [s * 0.94, 2.78, 0.02], 0.21, { part: 'beam' }); for (const q of [-1, 1]) timber(h, [s * 0.97, 2.05, 0], [s * 0.97, 2.62, q * 0.55], 0.11, { part: 'brace', bow: 0.05 }); timber(h, [s * 0.97, 2.60, -0.86], [s * 0.97, 2.60, 0.86], 0.15, { part: 'brace', bow: 0.03 }); }
  h.lay('log', { to: [1.95, 0.20, 0.20], c: PLANK, p: [0, 1.98, 0] }); for (let i = 0; i < 5; i++) h.lay('rope', { to: [0.72, 0.05, 0.05], c: '#8d7c5c', by: (a, b, d) => { const q = a * 8.7, r = 0.115 + b; return [0.02 + i * 0.05 + d + a * 0.06, 1.98 + cos(q) * r, sin(q) * r]; } });
  timber(h, [1.02, 1.98, 0], [1.22, 1.98, 0], 0.05, { part: 'iron', c: IRON }); timber(h, [1.2, 1.98, 0], [1.2, 1.72, 0.12], 0.05, { part: 'brace', c: IRON }); timber(h, [1.17, 1.72, 0.12], [1.40, 1.72, 0.12], 0.055, { part: 'log', c: PLANK });
  h.lay('rope', { to: [0.52, 0.04, 0.04], c: '#8d7c5c', p: [0.1, 1.63, 0.11], r: [0, 0, PI / 2] }); cask(h, posed([0.1, 1.06, 0.11], [0.05, 0, 0.06]), 0.36);
  roof(h, { len: 2.15, span: 1.85, eave: 2.58, rise: 0.95, kind: 'shingle', color: '#583f30', over: 0.24, ends: 0.16, fine: 0.68, sag: 0.07 }); h.over = null;
}
/** The founder, in stone: on a plinth of three steps. */
export function statue(h: Heap, v: number): void {
  const step = (y: number, hi: number, w: number, n: number): void => { const k = h.far ? 1 : n; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (i === 0 || j === 0 || i === k - 1 || j === k - 1) h.lay('block', { to: [w / k - 0.012, hi, w / k - 0.012], p: [(i + 0.5) * w / k - w / 2, y + hi / 2, (j + 0.5) * w / k - w / 2], r: [0, h.dice(-0.012, 0.012), 0], c: '#847c6e', k: h.dice(0.88, 1.12) }); };
  step(-0.5, 0.80, 2.4, 3); step(0.30, 0.34, 1.9, 2); h.lay('block', { to: [1.44, 0.92, 1.44], p: [0, 1.08, 0], c: '#8a8274' }); for (let s = 0; s < 4; s++) h.lay('frieze', { to: [1.56, 0.26, 0.14], p: [...turn((s * PI) / 2)(0, 1.42, 0.74)], r: [0, (s * PI) / 2, 0], c: '#8d8577' }); step(1.54, 0.22, 1.78, 2);
  h.lay('plate', { to: [0.84, 0.44, null], p: [0, 1.0, 0.735], c: '#8d6d3a' }); if (v) {
    // Somebody else, in bronze, with a staff: he has walked a long way to stand here.
    const c = '#83735a', k = 1.1, sh: V3 = [-0.37, 3.90, 0.02], hand: V3 = [-0.66, 3.10, 0.34]; h.lay('founder', { to: [1.12, 2.95, 0.74], p: [0, 3.22, 0], r: [0, -0.12, 0], c, k });
    h.lay('arm', { to: [0.92, 0.29, 0.29], c, k, by: (x, y, z) => { const t = x / 0.92 + 0.5; return [sh[0] + (hand[0] - sh[0]) * t - 0.10 * sin(t * PI) - y * 0.93, sh[1] + (hand[1] - sh[1]) * t - y * 0.30, sh[2] + (hand[2] - sh[2]) * t * t + z]; } });
    h.lay('pole', { to: [3.15, 0.085, 0.085], c, k: 0.9, by: (x, y, z) => [hand[0] - 0.02 + y + 0.03 * sin(x * 2.4), 3.33 + x, hand[2] + 0.02 + z] }); return;
  }
  // He holds up a light, for whoever comes home late.
  const c = '#6d7d74', k = 1.12, hand: V3 = [-0.62, 5.02, 0.30], sh: V3 = [-0.36, 3.92, 0.02]; h.lay('founder', { to: [1.14, 2.95, 0.76], p: [0, 3.22, 0], c, k });
  h.lay('arm', { to: [1.34, 0.32, 0.32], c, k, by: (x, y, z) => { const t = x / 1.34 + 0.5, m: V3 = [sh[0] + (hand[0] - sh[0]) * t - 0.16 * sin(t * PI), sh[1] + (hand[1] - sh[1]) * t, sh[2] + (hand[2] - sh[2]) * t * t]; return [m[0] - y * 0.97, m[1] - y * 0.24, m[2] + z]; } }); h.lay('iron', { to: [0.34, 0.03, 0.045], c: '#38332f', p: [hand[0], hand[1] + 0.02, hand[2] + 0.02], r: [0, 0, PI / 2] }); lantern(h, [hand[0], hand[1] + 0.30, hand[2] + 0.02], 1.05);
}
/** An arch of wedges, `half` metres to either side, from `spring` up to `crown`; over it the wall goes on to `top`. */
export function arch(h: Heap, o: { half: number; spring: number; crown: number; top: number; deep: number; thick?: number; c: string; ruin?: boolean }): void {
  const { half: a, spring, crown, top, deep, c } = o, th = o.thick ?? 0.56, rise = crown - spring, R = (a * a + rise * rise) / (2 * rise), cy = crown - R, phi = Math.asin(min(1, a / R)), n = 2 * round((phi * R) / 0.52) + 1, out = (x: number): number => cy + Math.sqrt(max(0, (R + th - 0.06) ** 2 - x * x));
  for (let i = 0; i < n; i++) { const mid = -phi + ((i + 0.5) * 2 * phi) / n, wide = (2 * phi) / n, key = i === (n - 1) / 2, t = th * (key ? 1.28 : i % 2 ? 1.0 : 0.88), slip = o.ruin ? h.dice(-0.05, 0.02) : 0; h.lay('block', { to: [wide * R, t, deep + (key ? 0.22 : 0.10) + h.dice(-0.02, 0.03)], c, k: h.dice(1.0, 1.24), by: (x, y, z) => { const q = mid + (x / R) * 0.985, r = R + t / 2 + y + slip; return [sin(q) * r, cy + cos(q) * r, z]; } }); }
  // What it rests on, and what is between it and the wall above.
  for (const s of [-1, 1]) h.lay('block', { to: [0.56, 0.30, deep + 0.14], c, k: 1.2, p: [s * (a + 0.08), spring - 0.13, 0] });
  if (h.far) { for (const s of [-1, 1]) h.sheet('masonry', -a, a, spring - 0.1, top, c, (x, y, z) => [x * s, y, s * (deep / 2 + z)], { foot: out, step: 0.5, k: 1.1 }); return; }
  for (const s of [-1, 1]) for (let x = a + 0.1; x > 0.3;) { const w = h.dice(0.42, 0.7), x0 = x - w, m = x - w / 2; x = x0; for (let y = out(x0); y < top - 0.05;) { const q = min(top - y, h.dice(0.34, 0.5)), from = y; y += q; if (y < out(m) + 0.05) continue; h.lay('block', { to: [w - 0.012, q - 0.012, deep], c, k: h.dice(0.94, 1.18), by: (p, r, d) => { const X = m + p; return [s * X, max(out(max(0, X)) + 0.005, from + q / 2 + r), d * (1 + 0.01 * sin(X * 9))]; } }); } }
}
/** Brackets in a row along x under a coping, looking out along `side` z. */
export function brackets(h: Heap, x0: number, x1: number, y: number, z: number, side: number, c: string, luck = 0): void {
  const n = max(2, round((x1 - x0) / 0.72)); for (let i = 0; i < n; i++) { if (h.r() < luck || (h.far && i % 2)) continue; const x = x0 + ((i + 0.5) * (x1 - x0)) / n; h.lay('corbel', { to: [0.40, 0.42, 0.26], c, k: h.dice(1.0, 1.2), by: (a, b, d) => [x + d, y + b, side * (z + a)] }); }
  // What they carry.
  const m = max(1, round((x1 - x0) / 0.9)); for (let i = 0; i < m; i++) { if (h.r() < luck * 0.7) continue; const l = (x1 - x0) / m, x = x0 + (i + 0.5) * l; h.lay('block', { to: [l - 0.012, 0.20, 0.42], c, k: h.dice(1.05, 1.22), by: (a, b, d) => [x + a, y + 0.30 + b, side * (z + 0.02 + d)] }); }
}
/** What has fallen lies where it fell: close to the foot, where nobody walks. */
export function fallen(h: Heap, n: number, at: (t: number, off: number) => V3, c: string): void { for (let i = 0; i < n; i++) { const k = h.dice(0.2, 0.46), p = at(h.r(), h.dice(0, 0.32)); h.lay(h.r() < 0.6 ? 'block' : 'stone', { to: [k * 1.25, k * 0.85, k], c, k: h.dice(0.95, 1.2), p: [p[0], p[1] + k * 0.26, p[2]], r: [h.dice(-0.5, 0.5), h.dice(0, 6), h.dice(-0.5, 0.5)] }); } }
/** A breach, and what somebody has put into it in a hurry. */
export function stopgap(h: Heap, x: number, w: number, y0: number, y1: number): void {
  const c = '#5d4b3b', n = 7; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, a = h.dice(-0.10, 0.10), top = y1 - Math.abs(t) * 0.5 + h.dice(-0.45, 0.35); timber(h, [x + t * w, y0 + 2.1 * t * t, h.dice(-0.15, 0.15)], [x + t * w + a, top, h.dice(-0.2, 0.2)], h.dice(0.17, 0.25), { part: 'beam', c }); }
  if (!h.far) { for (const [y, r] of [[y1 - 0.75, 0.10], [y1 - 1.35, -0.07]] as const) timber(h, [x - w * 0.62, y - r * w * 0.5, 0.30], [x + w * 0.62, y + r * w * 0.5, 0.32], 0.17, { part: 'beam', c }); timber(h, [x - w * 0.5, y0 + 0.5, 0.95], [x - w * 0.1, y1 - 0.8, 0.34], 0.16, { part: 'beam', c }); for (let i = 0; i < 3; i++) h.lay('plank', { to: [h.dice(1.2, 1.9), 0.24, 0.05], c: '#6d5a46', p: [x + h.dice(-0.3, 0.3), y1 - 0.45 - i * 0.55, -0.30], r: [0, 0, h.dice(-0.35, 0.35)] }); }
}
/** A tall stone from before anybody's time, in a ring of flat ones. What shines on it stays as it was. */
export function waystone(h: Heap): void {
  for (let i = 0; i < 9; i++) { const a = (i * 2 * PI) / 9; h.lay('slab', { to: [1.04, 0.34, 0.72], p: [sin(a) * 1.25, 0.0, cos(a) * 1.25], r: [0.03, a, h.dice(-0.03, 0.03)], c: STONE, k: h.dice(0.85, 1.12) }); } for (let i = 0; i < 6; i++) { const a = (i * 2 * PI) / 6 + 0.4; h.lay('slab', { to: [0.86, 0.36, 0.7], p: [sin(a) * 0.72, 0.18, cos(a) * 0.72], r: [0.03, a, h.dice(-0.03, 0.03)], c: STONE, k: h.dice(0.9, 1.15) }); }
  for (const part of ['stele', 'steleback']) h.lay(part, { to: [1.18, 3.3, 0.66], p: [0, 1.66, 0], r: [0, 0, 0.02], c: '#83755a', k: 1.06, bend: (x, y, z) => { const k = 1 - 0.10 * (y / 1.65 + 1) / 2; return [x * k, y, z * k]; } });
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; h.lay('stone', { to: [0.5, 0.42, 0.45], p: [sin(a) * 1.4, 0.2, cos(a) * 1.4], r: [0, i, 0], c: STONE }); }
}
export function bench(h: Heap): void {
  h.lay('plank', { to: [1.82, 0.09, 0.23], p: [0, 0.48, 0.115], r: [0, 0, 0.012], c: PLANK }); h.lay('plank', { to: [1.74, 0.085, 0.20], p: [0.02, 0.475, -0.105], r: [0, 0.01, 0.006], c: PLANK, k: 0.85 });
  for (const x of [-0.62, 0.62]) for (const z of [-0.13, 0.13]) timber(h, [x * 1.08, -0.06, z * 1.25], [x, 0.45, z * 0.8], 0.11); timber(h, [-0.62, 0.22, 0], [0.62, 0.2, 0], 0.07);
}
/** Split wood against the wall of a house. */
export function woodpile(h: Heap, x: number, z: number, rows = 4, n = 6): void {
  for (let i = 0; i < rows; i++) for (let j = 0; j < n - i; j++) { const r = h.dice(0.20, 0.25); h.lay('log', { to: [0.62 + h.dice(-0.06, 0.06), r, r * h.dice(0.85, 1.05)], c: '#5b4836', k: h.dice(0.85, 1.25), p: [x + h.dice(-0.03, 0.03), 0.10 + i * 0.195, z + (j + i / 2) * 0.228], r: [h.dice(0, 6), h.dice(-0.05, 0.05), 0] }); }
}
export { DEEP };
/** A saint of the abbey. One of them has lost his head. */
export function saint(h: Heap, v: number): void {
  const c = '#a5a292'; h.lay('block', { to: [1.35, 0.30, 1.35], p: [0, 0.04, 0], c: '#7d836c' }); h.lay('block', { to: [1.02, 0.72, 1.02], p: [0, 0.52, 0], r: [0, 0.03, 0.015], c }); h.lay('block', { to: [1.14, 0.13, 1.14], p: [0, 0.92, 0], c, k: 1.1 });
  const H = 2.35, neck = 0.83; h.lay('founder', { to: [1.05, H, 0.9], c, k: 1.08, by: (x, y, z) => { let Y = y / H + 0.5; if (v === 1 && Y > neck) { const t = Math.min(1, (Y - neck) * 9); x *= 1 - t * 0.55; z *= 1 - t * 0.55; Y = neck + 0.012 * Math.sin(x * 40); } return [x + 0.03 * Y, 0.97 + Y * H, z]; } });
  if (v === 1) h.lay('stone', { to: [0.32, 0.30, 0.34], p: [0.85, 0.12, 0.62], r: [0.4, 1, 0.2], c });
}
