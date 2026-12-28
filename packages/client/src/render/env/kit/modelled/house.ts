import type { HouseSpec, RoofSpec } from '../carpentry.ts';
import { rotate, type V3 } from '../../../materials/geo/index.ts';
import type { Heap, Map3 } from './heap.ts';
import { dyed, ROOFING, type Style } from '../city/culture.ts';
import { band, WALL_OF, wallOf, type Gap } from './walls.ts';

/** Any house the game can think of, out of carved parts: it is told the same as kit/carpentry.ts, so whoever lays out a town need not know. */
export const WOOD = '#6d5746', PLANK = '#826a52', STONE = '#7d7462', IRON = '#454241', DEEP = 0.9;
/** Wood and stone of whoever builds just now. */
const now = { wood: WOOD as string, plank: PLANK as string, stone: STONE as string };
export function among<T>(st: Style | null, make: () => T): T { const was = { ...now }; if (st) { now.wood = st.timber[0]; now.plank = st.timber[0]; now.stone = st.stone[0]; } try { return make(); } finally { Object.assign(now, was); } }
const { PI, abs, ceil, hypot, max, min, sin, cos, round } = Math;
export const turn = (yaw: number, p: V3 = [0, 0, 0]): Map3 => (x, y, z) => { const v = rotate([x, y, z], [0, yaw, 0]); return [v[0] + p[0], v[1] + p[1], v[2] + p[2]]; };
/** Bent like a branch: `by` metres out of line in the middle. */
export const bow = (long: number, by: number, axis: 1 | 2 = 1): Map3 => (x, y, z) => { const d = by * (1 - (2 * x / long) ** 2); return axis === 1 ? [x, y + d, z] : [x, y, z + d]; };

/** A timber from a to b, as thick as it is told; longer than a tree grows, it is joined. */
export function timber(h: Heap, a: V3, b: V3, th: number, o: { c?: string; deep?: number; part?: string; bow?: number; axis?: 1 | 2; k?: number } = {}): void {
  const len = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), part = o.part ?? (len > 1.9 ? 'beam' : o.bow ? 'brace' : 'post'), n = max(1, round(len / 3.4)), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), up = Math.asin((b[1] - a[1]) / len), l = len / n;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, m: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], w = h.dice(0.93, 1.07); h.lay(part, { to: [l + (n > 1 ? 0.03 : 0), th * w, (o.deep ?? th) * w], c: o.c ?? now.wood, k: o.k, bend: o.bow ? bow(l, o.bow, o.axis) : undefined, by: (x, y, z) => { const v = rotate([x, y, z], [0, 0, up]), q = rotate(v, [0, yaw, 0]); return [q[0] + m[0], q[1] + m[1], q[2] + m[2]]; } }); }
}
/** One row of stones along x, faces out along z. `free`: nothing is laid between these two. */
export function course(h: Heap, from: number, to: number, y: number, high: number, deep: number, at: Map3, free: readonly [number, number] | null = null, broad: readonly [number, number] = [0.38, 0.78], c = now.stone): void {
  const k = h.far ? 1.8 : 1; let x = from;
  while (x < to - 0.02) {
    let w = h.dice(broad[0], broad[1]) * k; if (to - x - w < broad[0] * 0.7) w = to - x; const mid = x + w / 2; x += w;
    if (free && mid > free[0] && mid < free[1]) continue;
    const t = h.dice(-0.03, 0.03), turned = h.r() < 0.5 ? -1 : 1, out = h.dice(-0.02, 0.035), hh = high * h.dice(0.95, 1.10);
    h.lay('stone', { to: [w - 0.012, hh, deep], c, k: h.dice(0.84, 1.16), by: (a, b, d) => { const v = rotate([turned * a, b, d], [0, 0, t]); return at(mid + v[0], y + high / 2 + v[1], v[2] + out); } });
  }
}

export interface Roofed extends RoofSpec { /** What it is laid with, where that is neither straw nor tiles. */ laid?: string; sag?: number; /** Metres between two rows, against what is usual. */ fine?: number }
/** Its ridge runs along x. It hangs in the middle, turns up a little at the eaves, and no row lies quite like the next. */
export function roof(h: Heap, r: Roofed): void {
  const S = r.span / 2, T = r.rise / S, over = r.over ?? 0.45, ends = r.ends ?? 0.4, L = hypot(S + over, (S + over) * T), co = 1 / hypot(1, T), si = T * co, X = r.len / 2 + ends, laid = r.laid ?? (r.kind === 'thatch' ? 'straw' : r.kind), thatch = laid === 'straw' || laid === 'turf', f = r.fine ?? 1, sag = (r.sag ?? 0.058 * r.len) * h.dice(0.8, 1.15), s1 = h.dice(0, 9);
  const at = (side: number) => (s: number, x: number, up: number): V3 => { const u = abs(x) / X, e = max(0, s / L - 0.5) * 2; return [x, r.eave + r.rise - s * si + up * co - sag * (1 - u * u) * (1 - 0.55 * s / L) + 0.13 * e * e * f + 0.022 * sin(x * 2.3 + side * 2 + s1) * f + 0.018 * sin(s * 3.1 + x + s1) * f, side * (s * co + up * si)]; };
  if (h.far) { for (const side of [-1, 1]) farSide(h, at(side), L, X, r, f); return; }
  for (const side of [-1, 1]) {
    const m = at(side), mat = laid === 'turf' ? 'turf' : 'mat', rows = max(1, ceil(L / 0.8)), cols = max(1, round((X * 2) / 2.7));
    // The boards one sees from below, and the ends of the rafters.
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const w = L / rows, l = (X * 2 + 0.02) / cols, x0 = -X - 0.01 + (j + 0.5) * l, s0 = (i + 0.5) * w; h.lay('plank', { to: [l + 0.06, 0.05 * f, w * 1.25], c: now.plank, k: 0.62, by: (a, b, d) => m(s0 + d, x0 + a, (-0.095 - ((i + j) % 2) * 0.008) * f + b) }); }
    if (!h.far && over > 0.2) { const n = max(2, round((X * 2) / 0.78)); for (let i = 0; i < n; i++) { const x0 = -X + 0.28 + (i * (X * 2 - 0.56)) / (n - 1), l = min(over + 0.3, 0.95), j = h.dice(-0.03, 0.05); h.lay('post', { to: [l, 0.15 * f, 0.12 * f], c: now.wood, by: (a, b, d) => m(L - l / 2 - 0.02 + j + a, x0 + d, -0.19 * f + b) }); } }
    // Gable boards: past the ridge they cross and stand up like horns.
    for (const e of [-1, 1]) { const horn = 0.30 * f, l = L + horn + 0.02, up = (thatch ? 0.02 : 0.03) * f; h.lay('beam', { to: [l, 0.27 * f, 0.09 * f], c: now.wood, by: (a, b, d) => m(a + (L - horn) / 2, e * (X + 0.02 + side * 0.008) + d, up + b * (1 - 0.25 * a / l)) }); }
    const k = h.far ? 2 : 1;
    if (thatch) {
      const e = 0.40 * k * f, n = ceil((L + 0.02) / e);
      for (let i = n; i >= 1; i--) for (let x = -X + 0.02 - h.dice(0, 0.3) * k; x < X - 0.05;) {
        const w = h.dice(0.74, 1.1) * k * f, x0 = min(max(x + w / 2, -X + w / 2 - 0.06), X - w / 2 + 0.06), low = i === n, s0 = min(i * e, L + 0.05) + (0.10 * sin(x0 * 1.7 + i * 2.1 + s1) + (low ? h.dice(-0.02, 0.04) : h.dice(-0.19, 0.19))) * f; x += w * 0.80; const lift = h.dice(0, 0.022), skew = h.dice(-0.05, 0.05);
        // A bundle as thick as an arm at the eaves; above it long mats that run out into one another, so that it is one coat and has no rows.
        if (low && laid === 'turf') { if (x0 < X) h.lay('pole', { to: [w * 1.05, null, null], c: now.wood, by: (a, b, d) => m(L + 0.02 + d * 0.8, x0 + a, 0.10 * f + b * 0.8) }); } else if (low) h.lay('sheaf', { to: [0.98 * f, 0.34 * f, w * 1.12], c: r.color, k: 1, calm: true, by: (a, b, d) => m(s0 - 0.49 * f + a, x0 + d + skew * a, (0.08 + lift) * f + b) });
        h.lay(mat, { to: [1.22 * f, (laid === 'turf' ? 0.20 : 0.13) * f, w * 1.16], c: r.color, k: 1.04, calm: true, by: (a, b, d) => { const q = max(0.01, s0 - 0.60 * f + a + (low ? 0.05 : 0)); return m(q, x0 + d + skew * a, (0.215 + lift) * f + b - (low ? 0.10 * f * max(0, a / (0.61 * f)) ** 2 : 0)); } });
      }
      // The saddle over the ridge, held down with rods.
      for (let x = -X + 0.18; x < X; x += 0.36 * k) { const w = h.dice(0.44, 0.56) * k * f, x0 = min(x, X - 0.16), l = h.dice(0.78, 0.98) * f; h.lay(mat, { to: [l * 1.15, 0.15 * f, w * 1.3], c: r.color, k: 0.88, calm: true, by: (a, b, d) => m(l / 2 - 0.10 * f + a, x0 + d, 0.315 * f + b - 0.02 * a) }); }
      if (!h.far && laid === 'straw') for (const s0 of [0.42, 0.66]) for (let i = 0; i < cols; i++) { const l = (X * 2 - 0.2) / cols, x0 = -X + 0.1 + (i + 0.5) * l; h.lay('rail', { to: [l + 0.05, 0.045 * f, 0.045 * f], c: now.plank, by: (a, b, d) => m(s0 * f + d + 0.03 * sin(a * 3 + i), x0 + a, 0.375 * f + b) }); }
    } else if (laid === 'copper') {
      const w = X * 2 + 0.04, n = max(1, round(w / (0.66 * f))), q = max(1, round(L / 1.6)); for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const l = L / q, x0 = -w / 2 + (i + 0.5) * w / n, s0 = (j + 0.5) * l, lift = h.dice(0, 0.008), up = ((j + (i % 2) * 0.5) / q) * 0; h.lay('seam', { to: [l + 0.09, null, w / n + 0.006], c: r.color, k: h.dice(0.88, 1.14), by: (a, b, d) => m(min(L + 0.05, max(0.01, s0 + a + up)), x0 + d, 0.055 * f + lift + b + (a / l) * 0.03) }); }
      for (let i = 0; i < cols; i++) { const l = (X * 2 + 0.06) / cols, x0 = -X - 0.03 + (i + 0.5) * l; h.lay('beam', { to: [l + 0.02, 0.07 * f, 0.24 * f], c: r.color, k: 0.85, by: (a, b, d) => m(0.10 * f + d, x0 + a, 0.12 * f + b) }); }
    } else if (laid === 'scale') {
      const e = 0.27 * f, n = ceil(L / e); for (let i = n; i >= 1; i--) { const w = X * 2 + 0.06, q = max(1, round(w / (2.1 * f))), l = w / q, off = (i % 2) * 0.15; for (let j = 0; j < q; j++) { const x0 = -w / 2 + (j + 0.5) * l, s0 = min(i * e, L + 0.05), lift = h.dice(0, 0.010); h.lay('scalerow', { to: [l + (off ? 0.02 : 0), 0.07 * f, 0.50 * f], c: r.color, k: h.dice(0.86, 1.16), by: (a, b, d) => m(max(0.01, s0 - 0.25 * f + d), max(-X - 0.05, min(X + 0.05, x0 + a + off * f)), (0.05 + lift) * f + b + d * 0.12) }); } }
      for (let i = 0; i < cols; i++) { const l = (X * 2 + 0.06) / cols, x0 = -X - 0.03 + (i + 0.5) * l; h.lay('beam', { to: [l + 0.02, 0.07 * f, 0.24 * f], c: now.wood, k: 0.9, by: (a, b, d) => m(0.10 * f + d, x0 + a, 0.14 * f + b) }); }
    } else if (laid === 'felt' || laid === 'clay') {
      h.sheet(laid === 'felt' ? 'felt' : 'plaster', -X, X, 0, L + 0.10, r.color, (x, y, z) => m(L + 0.10 - y, x, 0.09 * f + z + 0.035 * sin(x * 2.1 + s1) * sin(y * 1.7)), { laid: true, step: 0.55, mute: laid === 'clay' }); h.sheet(laid === 'felt' ? 'felt' : 'plaster', -X, X, 0, 0.17 * f, r.color, (x, y, z) => m(L + 0.10 + z, x, y - 0.08 * f), { step: 0.55, k: 0.85, mute: laid === 'clay' });
      if (laid === 'felt' && !h.far) for (let i = 0; i <= cols * 2; i++) { const x0 = -X + 0.12 + (i * (X * 2 - 0.24)) / (cols * 2); h.lay('rope', { to: [L + 0.2, 0.05, 0.05], c: '#8d7c5c', by: (a, b, d) => m((a / (L + 0.2) + 0.5) * (L + 0.1), x0 + d + 0.05 * sin(a * 2), 0.13 * f + b) }); }
    } else {
      const big = min(1.65, max(1, Math.sqrt((L * X * 2) / 34))), e = 0.345 * k * f * big, n = ceil(L / e), tile = laid === 'slate' ? 'slate' : 'shingle';
      // Rows in one piece, and single ones at the eaves, where one sees their edge against the sky, and wherever one has slipped.
      const deep = 0.62 * k * f * big, high = (tile === 'slate' ? 0.05 : 0.062) * f, row = `${tile}row`, put = (part: string, s0: number, x0: number, w1: number, tone: number, lift: number, skew: number): void => { h.lay(part, { to: [deep, high, w1], c: r.color, k: tone, by: (a, b, d) => m(max(0.01, s0 - deep / 2 + a), x0 + d + skew * a, (0.045 + lift) * f + b + (a / deep) * 0.072 * f) }); };
      for (let i = n - 1; i >= 1; i--) {
        // The lowest rows are what one looks at from the street: every slate by itself.
        if (i >= n - 2 || i === 1) { for (let x = -X + 0.02 - h.dice(0, 0.2) * f; x < X - 0.03;) { const w = h.dice(0.27, 0.43) * f * big, a0 = max(x, -X - 0.03), b0 = min(x + w, X + 0.03); x += w + 0.008; if (b0 - a0 < 0.09 * f || h.r() < 0.012) continue; const slid = h.r() < 0.06 ? h.dice(0.05, 0.13) : 0; put(tile, i * e + h.dice(-0.022, 0.03) * f + slid, (a0 + b0) / 2, b0 - a0, h.dice(0.74, 1.24), h.dice(0, 0.02) + slid * 0.12, h.dice(-0.035, 0.035) + slid * 0.6); } continue; }
        const w = (X * 2 + 0.06), q = max(1, round(w / (2.1 * f * big) + h.dice(-0.4, 0.4))); let x = -X - 0.03; const cuts = Array.from({ length: q }, () => h.dice(0.85, 1.15)), all = cuts.reduce((a, b) => a + b, 0);
        for (const c of cuts) { const l = (c / all) * w, x0 = x + l / 2, s0 = i * e + h.dice(-0.018, 0.022) * f, lift = h.dice(0, 0.012), turned = h.r() < 0.5 ? -1 : 1; x += l; h.lay(row, { to: [l + 0.004, high * 1.05, deep], c: r.color, k: h.dice(0.92, 1.12), by: (a, b, d) => m(max(0.01, s0 - deep / 2 + d), x0 + turned * a, (0.045 + lift) * f + b + (d / deep) * 0.072 * f) }); }
        for (let j = round(X * (0.3 + 0.7 * h.r())); j > 0; j--) { const slid = h.dice(0.03, 0.12); put(tile, i * e + slid, h.dice(-X + 0.3, X - 0.3), h.dice(0.27, 0.42) * f * big, h.dice(0.78, 1.25), 0.022 + slid * 0.12, h.dice(-0.09, 0.09)); }
      }
      for (let i = n, x = -X + 0.02 - h.dice(0, 0.2) * k * f; x < X - 0.03;) {
        const w = h.dice(0.27, 0.43) * k * f * big, a0 = max(x, -X - 0.03), b0 = min(x + w, X + 0.03); x += w + 0.008; if (b0 - a0 < 0.09 * f) continue;
        const w1 = b0 - a0, x0 = (a0 + b0) / 2, slid = h.r() < 0.06 ? h.dice(0.05, 0.13) : 0, s0 = min(i * e, L + 0.05) + h.dice(-0.022, 0.03) * f + slid, skew = h.dice(-0.035, 0.035) + slid * 0.6, lift = h.dice(0, 0.02) + slid * 0.12; if (!h.far && h.r() < 0.012) continue;
        h.lay(tile, { to: [0.62 * k * f * big, (tile === 'slate' ? 0.05 : 0.062) * f, w1], c: r.color, k: h.dice(0.74, 1.24), by: (a, b, d) => m(max(0.01, s0 - 0.31 * k * f * big + a), x0 + d + skew * a, (0.045 + lift) * f + b + (a / (0.31 * k * f * big)) * 0.036 * f) });
        if (i === n) h.lay(tile, { to: [0.62 * k * f * big, 0.03 * f, w1], c: r.color, k: 0.6, by: (a, b, d) => m(max(0.01, s0 - 0.31 * k * f * big + a), x0 + d + skew * a, (0.02 + lift) * f - b + (a / (0.31 * k * f * big)) * 0.036 * f) });
      }
      for (let i = 0; i < cols; i++) { const l = (X * 2 + 0.06) / cols, x0 = -X - 0.03 + (i + 0.5) * l; h.lay('beam', { to: [l + 0.02, 0.055 * f, 0.27 * f], c: now.plank, k: 0.9, by: (a, b, d) => m(0.11 * f + d, x0 + a, 0.13 * f + b) }); }
    }
  }
}

/** A side of a roof from far off: a sheet, a board under its edge, and the gable boards, which are what one sees of it. */
function farSide(h: Heap, m: (s: number, x: number, up: number) => V3, L: number, X: number, r: Roofed, f: number): void {
  const laid = r.laid ?? r.kind, thatch = laid === 'thatch' || laid === 'straw' || laid === 'turf', sheet = thatch ? 'thatched' : laid === 'felt' ? 'felt' : laid === 'clay' || laid === 'copper' ? 'plaster' : 'shingled', smooth = sheet === 'plaster', up = (thatch ? 0.27 : 0.10) * f, horn = 0.30 * f, l = L + horn;
  h.sheet(sheet, -X, X, 0, L + 0.04, r.color, (x, y, z) => m(L + 0.04 - y, x, up + z), { step: max(1.5, X * 0.68), laid: true, mute: smooth }); h.sheet('plaster', -X, X, 0, L, '#4a3b2d', (x, y, z) => m(y, x, -0.08 * f - z), { step: max(1.5, X * 0.68), laid: true });
  h.sheet(thatch ? 'thatched' : 'plaster', -X, X, 0, up + 0.09 * f, thatch ? r.color : '#5d4a39', (x, y, z) => m(L + 0.04 + z, x, y - 0.09 * f), { step: max(1.5, X * 0.68), k: 0.8, laid: true });
  for (const e of [-1, 1]) h.lay('beam', { to: [l, (thatch ? 0.40 : 0.27) * f, 0.10 * f], c: now.wood, by: (a, b, d) => m(a + (L - horn) / 2, e * (X + 0.02) + d, 0.05 * f + b * (1 - 0.25 * a / l)) });
}

/** Glass set back between heavy timbers, a sill, and two shutters of boards, one of which no longer hangs as it should. In the plane of the wall. */
export function windowIn(h: Heap, x: number, y: number, w: number, high: number, shutter: string | null, glow: number): void {
  h.lay('pane', { to: [w, high, null], p: [x, y, 0.035], c: '#ffc766', glow });
  if (h.far) { timber(h, [x - w / 2 - 0.2, y + high / 2 + 0.07, 0.08], [x + w / 2 + 0.2, y + high / 2 + 0.07, 0.08], 0.17); if (shutter !== null) for (const s of [-1, 1]) h.lay('plank', { to: [high * 1.08, w * 0.5, 0.05], p: [x + s * w * 0.80, y, 0.13], r: [0, 0, PI / 2], c: shutter }); return; }
  const t = 0.12; for (const s of [-1, 1]) timber(h, [x + s * (w / 2 + t * 0.35), y - high / 2 - 0.05, 0.07], [x + s * (w / 2 + t * 0.35), y + high / 2 + 0.05, 0.07], t, { deep: 0.20 });
  timber(h, [x - w / 2 - 0.2, y + high / 2 + 0.07, 0.08], [x + w / 2 + 0.2, y + high / 2 + 0.07, 0.08], 0.17, { deep: 0.25, bow: 0.025 }); timber(h, [x - w / 2 - 0.17, y - high / 2 - 0.06, 0.12], [x + w / 2 + 0.17, y - high / 2 - 0.06, 0.12], 0.10, { deep: 0.32 });
  if (!h.far) h.lay('post', { to: [high, 0.055, 0.07], p: [x, y, 0.075], r: [0, 0, PI / 2], c: now.wood });
  if (shutter === null) return;
  const bad = h.r() < 0.5 ? h.dice(-1, 1) : 0;
  for (const s of [-1, 1]) {
    const open = -s * h.dice(0.10, 0.30), hang = bad * s > 0.3 ? s * h.dice(0.05, 0.10) : h.dice(-0.015, 0.015), sw = w * 0.52, hx = x + s * (w / 2 + t * 0.9), hy = y - (abs(hang) > 0.04 ? 0.03 : 0), by = (a: number, b: number, d: number): V3 => { const v = rotate(rotate([s * a, b, d], [0, 0, hang]), [0, open, 0]); return [hx + v[0], hy + v[1], 0.11 + v[2]]; };
    const n = h.far ? 1 : 3; for (let i = 0; i < n; i++) { const pw = sw / n, l = high * 1.08 + (n > 1 ? h.dice(-0.03, 0.03) : 0); h.lay('plank', { to: [l, pw - 0.008, 0.042], c: shutter, k: h.dice(0.8, 1.15), by: (a, b, d) => by((i + 0.5) * pw + b, a, d) }); }
    if (!h.far) for (const e of [-1, 1]) { h.lay('plank', { to: [sw * 0.96, 0.085, 0.032], c: shutter, k: 0.72, by: (a, b, d) => by(sw / 2 + a, e * high * 0.33 + b, 0.036 + d) }); h.lay('iron', { to: [sw * 0.8, null, 0.045], c: IRON, by: (a, b, d) => by(sw * 0.4 + a, e * high * 0.33 + d, 0.058 + b) }); }
  }
}
/** A door of four boards under a lintel an axe has been at. `open`: it has swung out against the wall. */
export function doorIn(h: Heap, x: number, w: number, high: number, foot: number, open: boolean): void {
  const y0 = 0.02, t = 0.24; for (const s of [-1, 1]) timber(h, [x + s * (w / 2 + t / 2 - 0.02), y0 - 0.1, 0.05], [x + s * (w / 2 + t / 2 - 0.03), high + 0.08, 0.05], t, { deep: 0.30 });
  timber(h, [x - w / 2 - 0.36, high + 0.14, 0.08], [x + w / 2 + 0.36, high + 0.14, 0.08], 0.30, { deep: 0.36, part: 'brace', bow: 0.07 });
  const swing = open ? -2.25 : 0, hx = x - w / 2, by = (a: number, b: number, d: number): V3 => { const v = rotate([a, b, d], [0, swing, 0]); return [hx + v[0], b, (open ? 0.12 : 0.02) + v[2]]; }, n = h.far ? 1 : 4;
  for (let i = 0; i < n; i++) { const pw = w / n; h.lay('plank', { to: [high - 0.06, pw - 0.01, 0.07], c: '#6b523e', k: h.dice(0.85, 1.2), by: (a, b, d) => by((i + 0.5) * pw + b, y0 + high / 2 + a, d) }); }
  if (h.far) { h.lay('slab', { to: [w + 0.5, 0.2, 0.6], p: [x, 0.0, 0.42], c: now.stone }); return; }
  for (const e of [0.2, 0.78]) for (const f of [-1, 1]) h.lay('iron', { to: [w * 0.82, null, 0.085], c: IRON, by: (a, b, d) => by(w * 0.42 + a, high * e + d, f * (0.040 + b)) });
  for (let i = 0; i < 4; i++) h.lay('iron', { to: [0.11, null, 0.025], c: IRON, by: (a, b, d) => { const q = (i * PI) / 2 + a / 0.075; return by(w - 0.2 + cos(q) * (0.075 + b), high * 0.46 + sin(q) * (0.075 + b), 0.06 + d); } });
  h.lay('slab', { to: [w + 0.55, 0.2, 0.62], p: [x + 0.04, 0.0, 0.44], r: [0.02, h.dice(-0.06, 0.06), 0.015], c: now.stone }); if (foot > 0.6) h.lay('slab', { to: [w + 0.9, 0.2, 0.7], p: [x, -0.16, 0.78], r: [0, 0.05, 0], c: now.stone });
}
export function chimney(h: Heap, x: number, z: number, from: number, top: number, w = 0.98): void {
  const lean = [h.dice(-0.02, 0.02), h.dice(-0.02, 0.02)], rows = max(2, round((top - from) / (h.far ? 0.5 : 0.27))), rh = (top - from) / rows, was = h.over, base = was ?? ((a, b, c): V3 => [a, b, c]);
  h.over = (a, b, c) => { const v = base(a, b, c); const u = b - from; return [v[0] + lean[0]! * u, v[1], v[2] + lean[1]! * u]; };
  if (h.far) { for (let s = 0; s < 4; s++) { const m = turn((s * PI) / 2, [x, 0, z]); h.sheet('rubble', -w / 2, w / 2, from, top, now.stone, (p, y, d) => { const q = 1 - 0.1 * (y - from) / (top - from); return m(p * q, y, (w / 2) * q + d); }); } h.lay('slab', { to: [w * 1.16, 0.18, w * 1.12], p: [x, top + 0.1, z], c: '#645b4d' }); h.over = was; return; }
  h.lay('slab', { to: [w - 0.14, top - from, w - 0.18], p: [x, (from + top) / 2, z], c: '#2f2a24' });
  for (let i = 0; i < rows; i++) { const k = 1 - 0.10 * (i / rows), out = i === rows - 2 ? 0.05 : 0, a = (w * k) / 2 + out, sooty = i > rows - 3 ? '#5a5247' : now.stone; for (let s = 0; s < 4; s++) { const odd = (s + i) % 2 ? 0.26 : 0, m = turn((s * PI) / 2, [x, 0, z]); course(h, -a + odd, a + odd - 0.26 + (odd ? 0 : 0.26) * 0, from + i * rh, rh, 0.27, (p, y, d) => m(p, y, a - 0.135 + d), null, [0.3, 0.52], sooty); } }
  const a = w / 2 - 0.13; if (!h.far) for (const s of [-1, 1]) for (const q of [-1, 1]) h.lay('stone', { to: [0.24, 0.26, 0.24], p: [x + s * a * 0.8, top + 0.11, z + q * a * 0.8], r: [0, h.dice(0, 6), 0], c: '#5a5247' });
  h.lay('slab', { to: [w * 1.16, 0.13, w * 1.12], p: [x, top + 0.29, z], r: [h.dice(-0.05, 0.05), h.dice(-0.12, 0.12), h.dice(-0.05, 0.05)], c: '#645b4d' }); h.over = was;
}

export function house(h: Heap, o: HouseSpec, st: Style | null = null): void { among(st, () => { raise(h, o, st); }); }
function raise(h: Heap, o: HouseSpec, st: Style | null): void {
  const dye = st ? dyed(st) : (c: string): string => c, id = st?.id ?? '', wall = WALL_OF[id] ?? 'daub', framed = wall === 'daub', accent = st?.cloth?.[1] ?? '#7a3a30', fret = /^(north|wood|steppe|jungle|gloom)$/.test(id), foot = o.footing ?? 0.55, jet = o.jetty ?? 0, floor = o.floor ?? o.wall, W = o.w - 0.3, D = o.d - 0.3, W2 = W + jet * 1.2, D2 = D + jet * 2, two = floor < o.wall - 0.2, daub = dye(o.plaster ?? '#a2977f'), open = o.open === true && !h.far && !o.noDoor, dx = o.doorX ?? 0, dw = o.doorW ?? 1.3, dh = o.doorH ?? 2.45, shut = o.shutter === null ? null : st?.cloth ? st.cloth[h.r() < 0.55 ? 0 : 1] : (o.shutter ?? '#2c5452');
  const [la, lb, s1, s2, s3] = [h.dice(-0.012, 0.012), h.dice(-0.010, 0.010), h.dice(0, 6), h.dice(0, 6), h.dice(0, 6)] as const;
  // As the ridge has sunk in the middle, so have the plates it rests on.
  const long = o.gableFront ? D2 : W2, span = o.gableFront ? W2 : D2, sag = 0.058 * long, X = long / 2 + (o.roof.ends ?? 0.4), sunk = sag * (1 - (long / 2 / X) ** 2);
  const lean: Map3 = (x, y, z) => { const u = max(0, y - foot), k = min(1, u); return [x + la * u + 0.030 * k * sin(y * 1.3 + z * 0.8 + s1), y + 0.035 * k * sin(x * 0.9 + z * 0.5 + s2), z + lb * u + 0.034 * k * sin(x * 1.1 + y * 0.9 + s3)]; };
  h.over = (x, y, z) => { const t = min(1, max(0, (y - o.wall + 0.75) / 0.75)); return lean(x, y - (0.62 * sag * (1 - min(1, abs(o.gableFront ? z : x) / X) ** 2) + 0.05) * t, z); };
  const gap = o.noDoor ? null : [dx - dw / 2 - 0.16, dx + dw / 2 + 0.16] as const;
  const sides: readonly { yaw: number; len: number; len2: number; out: number; out2: number; holes: readonly (readonly [number, number])[]; front: boolean }[] = [
    { yaw: 0, len: W, len2: W2, out: D / 2, out2: D2 / 2, holes: o.windows, front: true }, { yaw: PI, len: W, len2: W2, out: D / 2, out2: D2 / 2, holes: (o.rear ?? (two ? o.windows.filter(([, y]) => y > floor && y < o.wall) : [[-o.w * 0.22, 1.9] as const])).map(([x, y]) => [x, y] as const), front: false },
    ...[-1, 1].map((s) => ({ yaw: (s * PI) / 2, len: D, len2: D2, out: W / 2, out2: W2 / 2, holes: (o.side ?? []).map(([z, y]) => [-s * z, y] as const), front: false })),
  ];
  // The foot: a dark core, and two or three rows of field stones before it that nobody has cut to measure.
  for (const q of sides) {
    const long = q.front || q.yaw === PI ? o.w : o.d, out = q.out + 0.15, m = turn(q.yaw), free = q.front && open ? gap : null; h.frame = m;
    for (const [a, b] of free ? [[-long / 2, free[0]], [free[1], long / 2]] as const : [[-long / 2, long / 2]] as const) h.lay('slab', { to: [b - a - 0.12, foot + DEEP - 0.06, 0.26], p: [(a + b) / 2, (foot - DEEP) / 2 - 0.02, out - 0.2], c: '#3b352c' });
    if (h.far) { h.sheet('rubble', -long / 2, long / 2, -DEEP, foot, now.stone, (x, y, z) => [x, y, out + z]); continue; }
    const rows = max(1, round(foot / 0.29)), rh = foot / rows; h.sheet('rubble', -long / 2, long / 2, -DEEP, 0.02, now.stone, (x, y, z) => [x, y, out + 0.02 + z]); for (let i = 0; i < rows; i++) course(h, -long / 2 + (i % 2 ? 0.02 : -0.05), long / 2 - 0.1, i * rh, rh, 0.34, (x, y, z) => [x, y, out - 0.15 + z], q.front ? gap : null);
  }
  for (const q of sides) for (const up of two ? [false, true] : [false]) {
    const len = up ? q.len2 : q.len, out = up ? q.out2 : q.out, y0 = up ? floor : foot, y1 = up ? o.wall : floor, t = 0.24, door = q.front && !up && gap ? gap : null, holes = q.holes.filter(([, y]) => (y > floor) === up); h.frame = turn(q.yaw, [sin(q.yaw) * out, 0, cos(q.yaw) * out]);
    const gaps: Gap[] = [...(door ? [[door[0], door[1], y0 - 1, dh + 0.12] as const] : []), ...holes.map(([x, y]) => [x - 0.46, x + 0.46, y - 0.54, y + 0.56] as const)], up2 = !up && two ? y1 - 0.02 : y1;
    if (!framed) wallOf(h, wall, { x0: -len / 2, x1: len / 2, y0: y0 - 0.02, y1: up2, gaps }, (x, y, z) => [x, y, z], st, { turn: q.front || q.yaw === PI ? 0 : 1 });
    else if (door) { h.daub(-len / 2, door[0], y0, y1, daub); h.daub(door[1], len / 2, y0, y1, daub); h.daub(door[0], door[1], dh, y1, daub); } else h.daub(-len / 2, len / 2, y0, y1, daub);
    if (open) { const inner: Map3 = (x, y, z) => [x, y, -0.2 - z], k = '#6d6250'; if (door) { h.daub(-len / 2, door[0], y0, y1, k, inner); h.daub(door[1], len / 2, y0, y1, k, inner); h.daub(door[0], door[1], dh, y1, k, inner); } else h.daub(-len / 2, len / 2, y0, y1, k, inner); }
    // Sill, rail and plate.
    const run = (y: number, th: number, deep = 0.26): void => { for (const [a, b] of door && y < dh ? [[-len / 2, door[0]], [door[1], len / 2]] as const : [[-len / 2, len / 2]] as const) if (b - a > 0.3) timber(h, [a, y, 0.0], [b, y, 0.0], th, { deep, bow: h.dice(-0.02, 0.012) }); };
    if (framed || wall === 'boards' || wall === 'planks' || wall === 'wattle' || wall === 'cane') run(y0 + 0.10, 0.24, 0.30); if (wall !== 'logs') run(y1 - 0.09, 0.26, up || !two ? 0.28 : 0.34);
    // Carved boards where a floor begins and under the eaves.
    if (fret && (q.front || q.yaw !== PI)) band(h, 'fret', -len / 2 - 0.02, len / 2 + 0.02, y1 - 0.10, 0.25, id === 'steppe' || id === 'north' ? accent : now.plank, (x, y, z) => [x, y, z + (wall === 'logs' ? 0.22 : 0.19)], gaps); if (id === 'crown' && q.front && !up) band(h, 'frieze', -len / 2, len / 2, y1 - 0.14, 0.27, st!.stone[0], (x, y, z) => [x, y, z + 0.12], gaps);
    // Posts, wherever no window is in the way; a rail between them at the height of a sill; braces grown bent.
    const at: number[] = [-len / 2 + 0.06, len / 2 - 0.06], n = max(1, round(len / 1.95)); for (let i = 1; i < n; i++) { let x = -len / 2 + (i * len) / n; for (const [wx] of holes) if (abs(x - wx) < 0.62) x = wx + (x < wx ? -0.68 : 0.68); if (door && x > door[0] - 0.4 && x < door[1] + 0.4) continue; if (abs(x) < len / 2 - 0.4 && at.every((a) => abs(a - x) > 0.45)) at.push(x); } at.sort((a, b) => a - b);
    for (const [i, x] of at.entries()) { const edge = i === 0 || i === at.length - 1; if (edge && !q.front && q.yaw !== PI || !framed && (!edge || wall === 'logs' || wall === 'field' || wall === 'ashlar' || wall === 'brick')) continue; timber(h, [x, y0, edge ? -0.02 : 0], [x + h.dice(-0.03, 0.03), y1, edge ? -0.02 : 0], edge ? 0.33 : 0.25, { deep: edge ? 0.33 : 0.25, bow: edge ? 0 : h.dice(-0.05, 0.05) }); }
    const stops = [...at]; if (door) stops.push(door[0], door[1]); stops.sort((a, b) => a - b);
    if (framed) for (let i = 0; i + 1 < stops.length; i++) {
      const a = stops[i]!, b = stops[i + 1]!; if (door && a >= door[0] - 0.01 && b <= door[1] + 0.01 || b - a < 0.5) continue; const seen = holes.some(([x]) => x > a && x < b), mid = y0 + (y1 - y0) * h.dice(0.42, 0.5);
      if (seen) { const w = holes.find(([x]) => x > a && x < b)!; const y = w[1] - 0.62; if (y > y0 + 0.4) timber(h, [a, y, -0.02], [b, y, -0.02], 0.15, { deep: 0.2 }); if (!h.far && y > y0 + 0.65) timber(h, [a + 0.1, y0 + 0.2, -0.03], [b - 0.1, y - 0.05, -0.03], 0.14, { deep: 0.18, part: 'brace', bow: 0.05 }); continue; }
      const first = i === 0, last = i + 2 === stops.length;
      if (first || last) { const s = first ? 1 : -1, x0 = first ? a : b, r = min(b - a - 0.05, 1.15); timber(h, [x0 + s * 0.08, y1 - 0.2 - (y1 - y0) * 0.62, -0.02], [x0 + s * r, y1 - 0.18, -0.02], 0.21, { deep: 0.22, part: 'brace', bow: s * 0.16 }); if (h.r() < 0.35) timber(h, [a, y0 + (y1 - y0) * 0.36, -0.03], [b, y0 + (y1 - y0) * 0.36, -0.03], 0.14, { deep: 0.18 }); } else timber(h, [a, mid, -0.02], [b, mid, -0.02], 0.16, { deep: 0.2, part: 'brace', bow: h.dice(-0.03, 0.03) });
    }
    for (const [x, y] of holes) windowIn(h, x, y, 0.70, 0.84, shut, y < 2.2 && q.front || h.r() < 0.5 ? 3.05 : 3.12);
    if (q.front && !up && !o.noDoor) doorIn(h, dx, dw, dh, foot, open);
    // What carries the upper floor where it stands out.
    if (up && jet > 0.05) { const m = max(2, round(len / 0.8)); for (let i = 0; i < m; i++) { const x = -len / 2 + 0.16 + (i * (len - 0.32)) / (m - 1); timber(h, [x, floor - 0.12, -0.55], [x, floor - 0.12, 0.13], 0.17, { k: 0.9 }); } if (!h.far) for (const s of [-1, 1]) timber(h, [s * (len / 2 - 0.12), floor - 0.85, -jet + 0.03], [s * (len / 2 - 0.12), floor - 0.18, 0.06], 0.16, { part: 'brace', bow: -0.06 }); }
  }
  // Roof and gables: along x, or turned with the gable to the street.
  h.over = lean; const T = o.rise / (span / 2), spin: Map3 = o.gableFront ? turn(PI / 2) : (x, y, z) => [x, y, z]; h.frame = spin;
  roof(h, { len: long, span, eave: o.wall, rise: o.rise, ...o.roof, color: o.roof.kind === 'thatch' && st ? st.thatch[0] : dye(o.roof.color), laid: st ? ROOFING[id]?.[o.roof.kind === 'thatch' ? 0 : 1] : undefined, sag });
  for (const e of [-1, 1]) {
    const m = turn((e * PI) / 2, [e * long / 2, 0, 0]); h.frame = (x, y, z) => spin(...m(x, y, z)); const low = 0.10 + sunk, hs = span / 2;
    if (framed) h.daub(-hs, hs, o.wall - 0.02, o.wall + o.rise, daub, undefined, (x) => max(o.wall, o.wall + o.rise - abs(x) * T - low)); else wallOf(h, wall === 'wattle' ? 'boards' : wall, { x0: -hs, x1: hs, y0: o.wall - 0.02, y1: o.wall + o.rise, gaps: [], hi: (x) => max(o.wall, o.wall + o.rise - abs(x) * T - low) }, (x, y, z) => [x, y, z], st); if (open) h.daub(-hs, hs, o.wall - 0.02, o.wall + o.rise, '#4c4437', (x, y, z) => [x, y, -0.15 - z], (x) => max(o.wall, o.wall + o.rise - abs(x) * T - low));
    if (!framed) { if (!h.far) h.lay('panel', { to: [0.86, 0.86, 0.07], p: [0, o.wall + o.rise * 0.50 - sunk, wall === 'logs' ? 0.20 : 0.11], r: [0, 0, PI / 4], c: fret ? accent : now.plank }); if (wall === 'boards' || wall === 'cane' || wall === 'planks') timber(h, [-hs * 0.92, o.wall + 0.06, 0.06], [hs * 0.92, o.wall + 0.06, 0.06], 0.2, { deep: 0.2 }); continue; }
    timber(h, [0, o.wall, 0], [0, o.wall + o.rise - 0.32 - sunk, 0], 0.22, { deep: 0.24, part: 'beam' }); const y = o.wall + o.rise * 0.44 - sunk, w = (hs * (1 - 0.46)) - 0.12; if (w > 0.4) timber(h, [-w, y, 0.01], [w, y, 0.01], 0.2, { deep: 0.24, bow: 0.05 });
    for (const s of [-1, 1]) { timber(h, [s * hs * 0.60, o.wall - 0.02, -0.01], [s * 0.12, y - 0.1, -0.01], 0.17, { deep: 0.2, part: 'brace', bow: s * -0.10 }); timber(h, [s * (hs - 0.04), o.wall - 0.17 - sunk * 0.6, -0.02], [s * 0.05, o.wall + o.rise - 0.24 - sunk, -0.02], 0.2, { deep: 0.22 }); }
  }
  h.frame = null;
  if (o.chimney) { const [x, z, top] = o.chimney; chimney(h, x, z, o.wall + 0.1, top + 0.30, 1.08); }
}
