import { along, block, both, box, clearly, detailOf, finely, join, lantern, leaf, loft, many, part, pennants, pole, rnd, slung, tone, tube, waves, xf, type Level, type Paint, type Poly, type Prop, type V3 } from './tools.ts';

/** The large things of the Southwest Cape: rope bridges with their gates, the seven lights, the mills, the arches, what hangs over the edges of the rocks. Metres; `l`: 0 close by, 1 across a bay, 2 from afar. */
const BOARDS = tone('timber', '#8a7459', '#776249', '#9c8768'), POSTS = tone('timber', '#5f4633', '#513b2b', '#6f543e'), CABLE: Paint = { c: '#b39a68', surf: 'none', v: 0.05 }, TILES = tone('slate', '#98412f', '#8a3928', '#a54e38'), WASH = tone('plaster', '#e9e1d0', '#ddd3bf', '#f0eadc', { top: 0.06 }), STONE = tone('brick', '#c4b99f', '#b0a58b', '#d3c9b1'), IRON: Paint = { c: '#3a3634', surf: 'metal' };

// ── Bridges ──
/** How high the cables hang over the boards: from the heads of the gates down to one's hand and up again. */
const GATE_H = 8.2, cableUp = (t: number): number => 1.25 + (GATE_H - 1.6) * (2 * t - 1) ** 2;
/** One length of it, from `t0` to `t1` of the way; `y(t)`: how high the boards hang there over the first of them. */
export function bridgeLength(L: number, y: (t: number) => number, t0: number, t1: number, half: number, seed: number, l: Level): Prop {
  const r = rnd(seed + Math.round(t0 * 1000)), at = (x: number, up: number) => (t: number): V3 => [x, y(t0 + (t1 - t0) * t) + up, (t0 + (t1 - t0) * t) * L], m = (t1 - t0) * L, out: Prop = [];
  const step = l === 0 ? 0.5 : l === 1 ? 2.4 : 9, n = Math.max(1, Math.round(m / step)), planks: Poly[] = [];
  for (let i = 0; i < n; i++) {
    if (l === 0 && r() < 0.025) continue; const t = t0 + ((i + 0.5) / n) * (t1 - t0), e = 0.5 / n * (t1 - t0), pitch = Math.atan2(y(t - e) - y(t + e), 2 * e * L);
    planks.push(xf(block((half * 2 - 0.1) * (l ? 1 : 0.93 + r() * 0.12), l === 2 ? 0.5 : l ? 0.14 : 0.085, (m / n) * (l ? 1.02 : 0.84 + r() * 0.08), l ? {} : { bev: 0.02 }), { p: [l ? 0 : (r() - 0.5) * 0.12, y(t) - 0.05, t * L], r: [pitch, l ? 0 : (r() - 0.5) * 0.05, l ? 0 : (r() - 0.5) * 0.03] }));
  }
  out.push(part(join(...planks), BOARDS));
  const k = l === 0 ? Math.ceil(m / 2) : l === 1 ? Math.ceil(m / 5) : Math.ceil(m / 16), thin = l === 0 ? 1 : l === 1 ? 1.5 : 3.6, lines: Poly[] = [], up = (x: number) => (t: number): V3 => { const q = t0 + (t1 - t0) * t; return [x * (1 + 0.16 * (2 * q - 1) ** 2), y(q) + cableUp(q), q * L]; };
  for (const s of [-1, 1]) {
    const x = s * (half + 0.1); lines.push(along(up(x), 0.1 * thin, k, l ? 3 : 5), along(at(x, 1.1), (l === 2 ? 0.05 : 0.055) * thin, k, l ? 3 : 4)); if (l < 2) lines.push(along(at(x * 0.86, -0.12), 0.07 * thin, k, 3)); if (l === 0) lines.push(along(at(x, 0.55), 0.03, k, 3));
    for (let i = 0, h = Math.round(m / (l === 0 ? 1.7 : l === 1 ? 5 : 12)); i < h; i++) { const q = (i + 0.5) / h, a = up(x)(q), b = at(x * 0.9, -0.1)(q); lines.push(finely('plain', () => tube([a, b], [0.03 * thin, 0.03 * thin], 3))); }
    out.push(...pennants(up(x), Math.max(2, Math.round(m / (l === 0 ? 1.1 : l === 1 ? 2.2 : 7))), l === 2 ? 2.4 : l ? 1.15 : 0.8, seed + s + 3, l === 2 ? 0 : 1));
  }
  out.push(part(join(...lines), CABLE)); return out;
}
/** The gate a bridge hangs from: two masts, a roof of tiles over the way, lamps, the cloth of the village, and ropes back to stones in the ground. Looks out over the water, +z. */
export function bridgeGate(half: number, seed: number, l: Level, colour: string): Prop {
  const r = rnd(seed), x = half + 0.75, out: Prop = [], h = GATE_H, wood: Poly[] = both((s) => xf(block(0.72, h + 2.6, 0.72, { bev: l ? 0 : 0.06, tx: 0.74, tz: 0.74, y0: 0 }), { p: [s * x, -2.4, 0], r: [0, 0, s * 0.03] }));
  wood.push(box(half * 2 + 3.4, 0.5, 0.5, [0, h - 0.9, 0]), box(half * 2 + 2.4, 0.36, 0.36, [0, h - 2.6, 0])); if (l < 2) wood.push(...both((s) => pole([s * (x - 0.2), h - 4, 0], [s * (x - 1.5), h - 2.6, 0], 0.14)), ...both((s) => xf(block(0.24, 0.5, 3.4, { bev: 0.04 }), { p: [s * x, h - 0.2, 0] })));
  out.push(part(join(...wood), POSTS));
  const w = half * 2 + 4.6, roof = (s: number): Poly => xf(block(w, 0.22, 2.3, l ? {} : { bev: 0.05 }), { p: [0, h + 0.9, s * 0.95], r: [s * 0.62, 0, 0] }); out.push(part(join(...both(roof), box(w + 0.3, 0.3, 0.34, [0, h + 1.42, 0])), TILES));
  if (l === 2) return out;
  out.push(part(join(...both((s) => slungRope([s * x, h - 0.6, 0], [s * (x + 1.6), -0.3, -7.5], 0.35, l))), CABLE), part(join(...both((s) => xf(block(1.3, 1.5, 1.3, { bev: 0.12, tx: 0.8, tz: 0.7 }), { p: [s * (x + 1.7), 0, -7.6], r: [0, r() * 2, 0] }))), STONE));
  for (const s of [-1, 1]) out.push(...lantern(1.3, l).map((q) => ({ poly: xf(q.poly, { p: [s * (half - 0.2), h - 2.8, 0.1] }), paint: q.paint })));
  // The village's own cloth: long, slit at its end, a wave and a star sewn on it.
  const cl = (sx: number): Poly => { const a = sx * (x + 0.05), q = many(6, (i): V3[] => { const y = h - 1.1 - i * 0.95, z = 0.42 + Math.sin(i * 1.1 + sx) * 0.12; return [[a - 0.55, y, z], [a + 0.55, y, z]]; }); return join(...many(5, (i) => leaf(q[i]![0]!, q[i]![1]!, q[i + 1]![1]!, q[i + 1]![0]!)), leaf(q[5]![0]!, [a, h - 6.5, 0.4], [a - 0.5, h - 7.1, 0.4]), leaf(q[5]![1]!, [a, h - 6.5, 0.4], [a + 0.5, h - 7.1, 0.4])); };
  out.push(part(join(...both(cl)), { c: colour, surf: 'cloth', sway: (_x, y) => Math.max(0, h - 1 - y) * 0.05 })); return out;
}
const slungRope = (a: V3, b: V3, sag: number, l: Level): Poly => along(slung(a, b, sag), 0.07, l ? 3 : 8);

// ── The lights ──
const bands = (h: number, dark: boolean) => (y: number, g: number): string => { const t = y / h; if (dark) return t < 0.2 ? (g % 3 ? '#4d4740' : '#413c37') : g % 5 === 0 ? '#3a3532' : t > 0.62 ? '#2b2726' : g % 3 ? '#565049' : '#4a443e'; return (t > 0.25 && t < 0.38) || (t > 0.5 && t < 0.63) ? (g % 4 === 0 ? '#9d3123' : '#b13a29') : g % 5 === 0 ? '#d9cfbb' : '#ece5d5'; };
/** A lighthouse on a foot of stone, `h` to the floor of its lamp room. The dark one has burnt: its lamp room is open to the sky, and a crack runs down from there. */
export function lighthouse(h: number, dark: boolean, seed: number, l: Level): Prop {
  const r = rnd(seed), out: Prop = [], n = l === 0 ? 26 : l === 1 ? 14 : 9, colour = bands(h, dark), rad = (t: number): number => 3.0 + 2.3 * (1 - t) ** 1.8, rows = l === 2 ? 9 : l === 1 ? 14 : 24, clear = l === 2 ? 0.45 : 0;
  out.push(part(loft([{ y: -5, r: 6.6 }, { y: 2.2, r: 6.1 }, { y: 2.9, r: 5.8 }, { y: 5, r: 5.5 }], { n }), dark ? { c: (f) => (f.g % 3 ? '#57514a' : '#4a453f'), surf: 'brick' } : STONE));
  const body = loft(many(rows + 1, (i) => ({ y: 4.6 + (h - 4.6) * (i / rows), r: rad(i / rows) })), { n }); out.push(part(body, { c: (f) => colour(f.y, f.g), surf: 'plaster', v: 0.06, top: 0.05 }));
  // The gallery, its railing, the room with the fire, and its cap.
  out.push(part(join(loft([{ y: h - 1.4, r: 3.1 }, { y: h - 0.3, r: 4.5 }, { y: h + 0.15, r: 4.6 }], { n })), dark ? { c: '#3c3733', surf: 'brick' } : STONE));
  const rail = (y: number, q: number): Poly => finely('plain', () => tube(many(n + 1, (i): V3 => [Math.sin((i / n) * 6.2832) * 4.35, y, Math.cos((i / n) * 6.2832) * 4.35]), many(n + 1, () => q), 3)), iron: Poly[] = [rail(h + 1.35, l === 2 ? 0.14 : 0.06)]; if (l < 2) { iron.push(rail(h + 0.8, 0.045), ...many(l ? 9 : 22, (i, _t) => { const a = (i / (l ? 9 : 22)) * 6.2832; return pole([Math.sin(a) * 4.35, h, Math.cos(a) * 4.35], [Math.sin(a) * 4.35, h + 1.4, Math.cos(a) * 4.35], 0.045, 0.045, 4); })); }
  const broken = (i: number): number => (dark ? [3.4, 1.2, 0.6, 2.4, 3.8, 2.9, 1.0, 0.5][i]! : 4); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.2832, tall = broken(i); iron.push(pole([Math.sin(a) * 2.3, h, Math.cos(a) * 2.3], [Math.sin(a) * 2.3, h + tall, Math.cos(a) * 2.3], l === 2 ? 0.16 : 0.1, 0.08, 4)); }
  out.push(part(join(...iron), IRON), part(loft([{ y: h, r: 2.5 }, { y: h + 0.9, r: 2.5 }], { n: 8 }), dark ? { c: '#2c2826', surf: 'brick' } : STONE));
  if (!dark) out.push(part(loft([{ y: h + 0.9, r: 1.9 }, { y: h + 3.8, r: 1.9 }], { n: 8 }), { c: (f) => (f.y > h + 2.8 ? '#ffe2a0' : '#ffcf7a'), glow: 1, surf: 'none' }), part(loft([{ y: h + 3.9, r: 3.0 }, { y: h + 4.3, r: 2.9 }, { y: h + 6.2, r: 1.5 }, { y: h + 7.2, r: 0.3 }], { n: l ? 8 : 16 }), TILES), part(join(loft([{ y: h + 7, r: 0.12 }, { y: h + 9.6, r: 0.05 }], { n: 5 }), xf(block(0.06, 0.5, 1.5), { p: [0, h + 9, 0.5], r: [0, 1.1, 0] })), IRON));
  else out.push(part(xf(loft([{ y: 0, r: 2.9 }, { y: 0.4, r: 2.7 }, { y: 2.2, r: 1.3 }, { y: 3, r: 0.2 }], { n: 9 }), { p: [2.6, h + 0.5, 1.4], r: [0.5, 0.4, -1.25] }), { c: '#3d2622', surf: 'slate' }));
  if (l < 2) {
    // Windows up along the stairs, each with a hood of stone, and the door over its flight of steps.
    const dark_ = { c: '#1d1a18', v: 0.02, surf: 'none' as const }, panes: Poly[] = [], hoods: Poly[] = []; for (let i = 0; i < 6; i++) { const t = (i + 0.7) / 6.6, y = 5 + (h - 7) * t, a = 0.6 + i * 1.15, q = rad((y - 4.6) / (h - 4.6)); panes.push(xf(block(0.8, 1.5, 0.3), { p: [Math.sin(a) * (q - 0.02), y, Math.cos(a) * (q - 0.02)], r: [0, a, 0] })); hoods.push(xf(block(1.3, 0.26, 0.5), { p: [Math.sin(a) * (q + 0.04), y + 0.95, Math.cos(a) * (q + 0.04)], r: [0, a, 0] }), xf(block(1.15, 0.2, 0.46), { p: [Math.sin(a) * (q + 0.04), y - 0.85, Math.cos(a) * (q + 0.04)], r: [0, a, 0] })); }
    panes.push(box(1.5, 2.5, 0.4, [0, 2.9, 5.5])); hoods.push(box(2.1, 0.34, 0.9, [0, 5.4, 5.55]), ...many(8, (i) => box(2.4, 2.9 - i * 0.36, 0.55, [0, 0, 5.9 + i * 0.52])));
    out.push(part(join(...panes), dark_), part(join(...hoods), dark ? { c: '#45403a', surf: 'brick' } : STONE));
    if (dark) { const crack = many(9, (i): V3 => { const t = 1 - i * 0.075, q = rad(t) + 0.05, a = 2.1 + Math.sin(i * 2.3) * 0.13; return [Math.sin(a) * q, 4.6 + (h - 4.6) * t, Math.cos(a) * q]; }); out.push(part(finely('plain', () => tube(crack, many(9, (i) => 0.5 * (1 - i / 10)), 4)), dark_)); }
  }
  void r; return clear ? clearly(out, clear) : out;
}

// ── The mills ──
export const MILL_H = 14.5;
export function mill(seed: number, l: Level): Prop {
  const n = l === 0 ? 16 : 9, out: Prop = [part(loft([{ y: -2.5, r: 4.7 }, { y: 1.6, r: 4.5 }, { y: 2.2, r: 4.3 }], { n }), STONE), part(loft([{ y: 2.1, r: 4.15 }, { y: 6, r: 3.75 }, { y: 10, r: 3.3 }, { y: MILL_H - 1.6, r: 2.95 }], { n }), WASH), part(loft([{ y: MILL_H - 1.9, r: 3.3 }, { y: MILL_H - 1.2, r: 3.35 }, { y: MILL_H + 0.9, r: 2.7 }, { y: MILL_H + 2.5, r: 1.3 }, { y: MILL_H + 3.2, r: 0.15 }], { n }), TILES)];
  out.push(part(xf(loft([{ y: 0, r: 0.36 }, { y: 2, r: 0.3 }], { n: 7 }), { p: [0, MILL_H - 0.2, 2.2], r: [Math.PI / 2, 0, 0] }), POSTS)); if (l === 2) return clearly(out);
  const deck = many(l ? 9 : 14, (i) => { const a = (i / (l ? 9 : 14)) * 6.2832; return xf(block(2.5, 0.14, 1.6), { p: [Math.sin(a) * 4.9, 5.1, Math.cos(a) * 4.9], r: [0, a, 0] }); }), struts = many(l ? 9 : 14, (i) => { const a = (i / (l ? 9 : 14)) * 6.2832; return join(pole([Math.sin(a) * 4.0, 3.1, Math.cos(a) * 4.0], [Math.sin(a) * 5.4, 5.05, Math.cos(a) * 5.4], 0.1, 0.1, 4), pole([Math.sin(a) * 5.5, 5.1, Math.cos(a) * 5.5], [Math.sin(a) * 5.5, 6.1, Math.cos(a) * 5.5], 0.06, 0.06, 4), ); });
  out.push(part(join(...deck), BOARDS), part(join(...struts, finely('plain', () => tube(many(15, (i): V3 => [Math.sin((i / 14) * 6.2832) * 5.5, 6.05, Math.cos((i / 14) * 6.2832) * 5.5]), many(15, () => 0.06), 4)), box(1.5, 2.3, 0.3, [0, 0, 4.42]), box(1.1, 1.9, 0.3, [0, 5.2, 3.72])), POSTS));
  out.push(part(join(...[[1.3, 8.6], [-1.2, 8.2], [2.9, 3.4], [-2.6, 3.6]].map(([a, y]) => xf(block(0.8, 1.1, 0.3), { p: [Math.sin(a!) * (4.25 - y! * 0.1), y!, Math.cos(a!) * (4.25 - y! * 0.1)], r: [0, a!, 0] }))), { c: '#2c5f80', surf: 'timber' })); void seed; return out;
}
/** Four arms with cloth on them, looking along +z, their hub at 0. */
export function sails(R: number, colour: string): Prop {
  const wood: Poly[] = [], cloth: Poly[] = []; for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, t = (p: Poly): Poly => xf(p, { r: [0, 0, a] }); wood.push(t(box(0.3, R, 0.24, [0, 0, 0])), t(box(0.09, R * 0.76, 0.1, [1.9, R * 0.2, 0.12])), ...many(5, (i) => t(box(2.3, 0.09, 0.1, [0.95, R * (0.22 + i * 0.185), 0.1])))); cloth.push(t(leaf([0.16, R * 0.22, 0.04], [1.86, R * 0.22, 0.34], [1.86, R * 0.95, 0.3], [0.16, R * 0.95, 0.0]))); }
  return [part(join(...wood), POSTS), part(join(...cloth), { c: (f) => (f.y * f.x > 0 ? colour : '#ded4bd'), surf: 'cloth' })];
}

// ── Kites: the body round 0, looking to +z, its tail streaming to -z and down ──
const KITE = [['#b8342a', '#efe8d6'], ['#d99a2e', '#b8342a'], ['#2c6f9e', '#efe8d6'], ['#efe8d6', '#b8342a'], ['#2f8a83', '#e3b04a']] as const;
export function kite(kind: number, size: number, colours: number, l: 0 | 1 = 0): Prop {
  const [a, b] = KITE[colours % KITE.length]!, c = (hex: string): Paint => ({ c: hex, surf: 'cloth', v: 0.05, top: 0.03, clear: 0.75, glow: 0.12 }), s = size, one: Poly[] = [], two: Poly[] = [], wood: Poly[] = [], tail = (from: V3, len: number, n: number, w: number, side = 0): void => { let p = from; for (let i = 0; i < n; i++) { const t = (i + 1) / n, q: V3 = [from[0] + side * len * 0.16 * t + Math.sin(i * 1.3) * 0.5, from[1] - len * 0.34 * t - 0.6 * Math.sin(i * 0.9), from[2] - len * 0.9 * t], k = w * (1 - 0.6 * t); (i % 2 ? one : two).push(leaf([p[0] - k, p[1], p[2]], [p[0] + k, p[1], p[2]], [q[0] + k * 0.9, q[1], q[2]], [q[0] - k * 0.9, q[1], q[2]])); p = q; } };
  if (kind === 0) { const top: V3 = [0, s * 0.62, -0.5], low: V3 = [0, -s * 0.85, -0.4], le: V3 = [-s * 0.56, s * 0.1, -1.1], ri: V3 = [s * 0.56, s * 0.1, -1.1], m: V3 = [0, s * 0.1, 0]; one.push(leaf(top, le, m), leaf(low, ri, m)); two.push(leaf(ri, top, m), leaf(le, low, m)); wood.push(pole(top, low, 0.07, 0.07, 3), pole(le, ri, 0.07, 0.07, 3)); tail(low, s * 3, l ? 5 : 9, s * 0.1); }
  else if (kind === 1) { for (const q of [-1, 1]) { const nose: V3 = [0, 0, s * 0.3], tip: V3 = [q * s, s * 0.22, -s * 0.42], mid: V3 = [q * s * 0.5, s * 0.2, -s * 0.04], back: V3 = [0, 0.1, -s * 0.34], low: V3 = [q * s * 0.46, s * 0.1, -s * 0.4]; one.push(leaf(nose, mid, back), leaf(mid, low, back)); two.push(leaf(mid, tip, low)); wood.push(pole(nose, mid, 0.07, 0.06, 3), pole(mid, tip, 0.06, 0.04, 3)); } two.push(leaf([0, 0, -s * 0.3], [-s * 0.24, 0.1, -s * 0.8], [0, 0.1, -s * 0.66]), leaf([0, 0, -s * 0.3], [0, 0.1, -s * 0.66], [s * 0.24, 0.1, -s * 0.8])); for (const q of [-1, 1]) tail([q * s * 0.22, 0, -s * 0.78], s * 1.7, l ? 4 : 7, s * 0.06, q); }
  else { const n = l ? 6 : 10; for (let i = 0; i < n; i++) { const t = i / (n - 1), R = s * (0.36 - 0.2 * t), x = Math.sin(t * 5) * s * 0.5 * t, y = -t * s * 1.0 + Math.sin(t * 7) * 0.5, z = -t * s * 2.7, ring = many(7, (k): V3 => [x + Math.sin((k / 6) * 6.2832) * R, y + Math.cos((k / 6) * 6.2832) * R, z]); for (let k = 0; k < 6; k++) (i % 2 ? two : one).push(leaf([x, y, z + (i ? 0 : R * 0.9)], ring[k]!, ring[k + 1]!)); if (i === 0) for (const q of [-1, 1]) two.push(leaf([x + q * R * 0.5, y + R * 0.7, z], [x + q * R * 1.5, y + R * 1.7, z - 0.6], [x + q * R * 0.95, y + R * 0.25, z])); } tail([Math.sin(5) * s * 0.5, -s + 0.3, -s * 2.7], s * 1.2, 4, s * 0.08); }
  return [part(join(...one), c(a)), part(join(...two), c(b)), ...(wood.length ? [part(join(...wood), POSTS)] : [])];
}
/** A gull on spread wings, looking along +z. */
export const gull = (s = 1): Prop => [part(join(leaf([0, 0, 0.35 * s], [0.9 * s, 0.16 * s, 0.1 * s], [0.5 * s, 0.1 * s, -0.2 * s], [0, 0, -0.15 * s]), leaf([0, 0, 0.35 * s], [0, 0, -0.15 * s], [-0.5 * s, 0.1 * s, -0.2 * s], [-0.9 * s, 0.16 * s, 0.1 * s]), xf(block(0.2 * s, 0.18 * s, 0.9 * s, { tx: 0.6, tz: 0.8 }), { p: [0, 0, 0.05 * s] })), { c: '#eceae4', surf: 'none', clear: 0.4 }), part(join(leaf([0.9 * s, 0.16 * s, 0.1 * s], [1.5 * s, 0.08 * s, -0.25 * s], [0.5 * s, 0.1 * s, -0.2 * s]), leaf([-0.9 * s, 0.16 * s, 0.1 * s], [-0.5 * s, 0.1 * s, -0.2 * s], [-1.5 * s, 0.08 * s, -0.25 * s])), { c: '#8d9296', surf: 'none', clear: 0.4 })];

// ── The arches ──
const LAYERS = ['#efe7d4', '#e3d8bf', '#d9b98a', '#ece3cf', '#c8975c', '#e6dcc6', '#f1eada', '#cfa873'] as const;
/** Chalk in layers, each of them as thick as it likes. */
export const layered = (y: number, k: number): number => { const q = y / 5.2 + 0.35 * Math.sin(y * 0.31 + k) + k * 0.7; return Math.floor(q); };
/** A wall of rock the sea has gone through: from foot to foot along x, `w` wide and `h` high, open to +z and -z. */
export function arch(w: number, h: number, seed: number, l: Level): Prop {
  const n = l === 0 ? 46 : l === 1 ? 26 : 14, m = l === 0 ? 20 : l === 1 ? 12 : 7, r = rnd(seed), k = r() * 9, lean = (r() - 0.5) * 0.2, legA = 0.15 + r() * 0.05, legB = 0.15 + r() * 0.07, skin: Poly = { p: [], f: [], g: [], crease: 38 };
  for (let i = 0; i <= n; i++) {
    const t = i / n, th = Math.PI * (1 - t), c = Math.cos(th), s = Math.sin(th), up = Math.max(0, s) ** 0.62, leg = c < 0 ? legA : legB, X = c * w * (0.5 - leg * 0.5), Y = -7 + (h * 0.9 + 7) * up, ahead = Math.PI * (1 - Math.min(1, t + 0.01)), behind = Math.PI * (1 - Math.max(0, t - 0.01)), dx = (Math.cos(ahead) - Math.cos(behind)) * w * (0.5 - leg * 0.5), dy = (Math.max(0, Math.sin(ahead)) ** 0.62 - Math.max(0, Math.sin(behind)) ** 0.62) * (h * 0.9 + 7), dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
    const thick = w * (leg * (0.62 + 0.16 * (1 - up)) + 0.02 * up) * (1 + 0.14 * Math.sin(t * 9 + k)), deep = w * (0.115 + 0.075 * (1 - up) + 0.02 * Math.sin(t * 7 + k * 2));
    for (let j = 0; j < m; j++) {
      const a = (j / m) * 6.2832, q = 0.56, ca = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** q, sa = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** q, y0 = Y + ny * ca * thick, step = ((layered(y0, k) * 7919) % 5 + 5) % 5, out = 1 + 0.045 * (step - 2) + 0.13 * waves(X * 0.09, y0 * 0.16, sa * 2.4, k) + (l === 0 ? 0.05 * waves(X * 0.33, y0 * 0.45, sa * 7, k + 2) : 0);
      // On top it is flat, and wider than what carries it.
      const cap = ca > 0.5 && up > 0.86 ? 1.0 : 1; skin.p.push(X + nx * ca * thick * out * cap + lean * y0 * 0.25, y0 + (out - 1) * ny * ca * thick, sa * deep * out);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, e = b + m, id = i * m + j; skin.f.push(a, b, e, a, e, c); skin.g.push(id, id); }
  const clear = l === 2 ? 0.4 : 0, out: Prop = [part(skin, { c: (f) => (f.ny > 0.72 && f.y > h * 0.62 ? (f.g % 3 ? '#7f8d48' : '#8f9a55') : f.y < 2.4 ? '#8b8069' : LAYERS[((layered(f.y, k) % 8) + 8) % 8]!), surf: 'stone', v: 0.07, top: 0.16, ...(clear ? { clear } : {}) })];
  if (l < 2) out.push(part(join(...many(l ? 8 : 16, (i) => { const s = i % 2 ? 1 : -1, q = 2 + r() * 4.5; return xf(block(q * 1.6, q, q * 1.3, { bev: 0.5, tx: 0.7, tz: 0.72 }), { p: [s * w * 0.42 + (r() - 0.5) * w * 0.3, -1.2 + r() * 1.2, (r() - 0.5) * w * 0.5], r: [r() * 0.5, r() * 6, r() * 0.5] }); })), { c: (f) => (f.y < 1 ? '#8b8069' : '#ddd2ba'), surf: 'stone' }));
  return out;
}

// ── Over the edge ──
/** A great cloth of the Vhar on a beam that stands out over the edge, looking to +z: `w` wide, `len` down. */
export function redCloth(w: number, len: number, l: Level): Prop {
  const n = l === 2 ? 2 : 8, rows = many(n + 1, (i): V3[] => { const y = -0.6 - (i / n) * len, z = 12 + Math.sin(i * 0.9) * 0.5, q = (w / 2) * (1 - 0.06 * Math.sin(i * 1.7)); return [[-q, y, z], [-q * 0.72, y, z + 0.05], [q * 0.72, y, z + 0.05], [q, y, z]]; }), red: Poly[] = [], black: Poly[] = [];
  for (let i = 0; i < n; i++) { const a = rows[i]!, b = rows[i + 1]!; red.push(leaf(a[1]!, a[2]!, b[2]!, b[1]!)); black.push(leaf(a[0]!, a[1]!, b[1]!, b[0]!), leaf(a[2]!, a[3]!, b[3]!, b[2]!)); }
  const e = rows[n]!; red.push(leaf(e[0]!, e[1]!, [-w * 0.34, e[0]![1] - w * 0.55, 12]), leaf(e[2]!, e[3]!, [w * 0.34, e[0]![1] - w * 0.55, 12]));
  // Horns over a flame.
  const y = -len * 0.34, sgn = (pts: readonly (readonly [number, number])[]): Poly => join(...many(pts.length - 2, (i) => leaf([pts[0]![0] * w, y + pts[0]![1] * w, 12.62], [pts[i + 1]![0] * w, y + pts[i + 1]![1] * w, 12.62], [pts[i + 2]![0] * w, y + pts[i + 2]![1] * w, 12.62])));
  black.push(...both((s) => sgn([[s * 0.05, -0.1], [s * 0.2, -0.02], [s * 0.3, 0.16], [s * 0.26, 0.34], [s * 0.2, 0.18], [s * 0.05, 0.1]])), sgn([[0, -0.5], [0.13, -0.26], [0.07, -0.12], [0, -0.02], [-0.07, -0.12], [-0.13, -0.26]]));
  const sway = (_x: number, yy: number): number => (l === 2 ? 0 : Math.max(0, -yy) * 0.035), c = (hex: string): Paint => ({ c: hex, surf: 'cloth', sway, v: 0.05, top: 0, ...(l === 2 ? { clear: 0.4 } : {}) });
  return [part(join(...red), c('#8f1d18')), part(join(...black), c('#221616')), part(join(box(w + 1.6, 0.5, 0.5, [0, -0.7, 12]), ...both((s) => pole([s * w * 0.36, 1.2, -4], [s * w * 0.36, -0.2, 12.8], 0.42, 0.26, 5)), ...both((s) => pole([s * w * 0.36, -7, 2.5], [s * w * 0.36, -0.7, 9], 0.28, 0.24, 5))), POSTS)];
}
/** A crane on the edge, its rope down to the water, a net with barrels half way, looking to +z. `drop`: metres to the sea. */
export function hoist(drop: number, l: Level): Prop {
  const out: Prop = [part(join(box(3.4, 0.4, 5, [0, -0.1, -0.6]), ...both((s) => pole([s * 1.3, 0, -1.6], [s * 0.3, 5.4, 0.6], 0.22, 0.18, 5)), pole([0, 1, -2.6], [0, 6.2, 5.2], 0.26, 0.2, 5), box(2.6, 0.24, 0.24, [0, 2, -1])), POSTS), part(join(along(slung([0, 6.1, 5.1], [0, -drop + 1, 5.1], 0), l ? 0.09 : 0.05, 1, 3), along(slung([0, 6.1, 5.1], [0, 1.4, -2], 0.3), 0.05, 4, 3)), CABLE)]; if (l === 2) return out;
  const y = -drop * 0.42; out.push(part(join(xf(loft([{ y: 0, r: 0.5 }, { y: 0.7, r: 1.1 }, { y: 1.8, r: 0.9 }, { y: 2.8, r: 0.1 }], { n: 7 }), { p: [0, y, 5.1] })), { c: '#8c7650', surf: 'cloth' }), part(xf(loft([{ y: -0.9, r: 0.9 }, { y: 0.9, r: 0.9 }], { n: 10 }), { p: [0, 2, -1], r: [0, 0, Math.PI / 2] }), BOARDS)); return out;
}
/** A lamp on its pole beside a lane. */
export const poleLamp = (l: Level): Prop => [part(join(pole([0, -0.3, 0], [0, 3, 0], 0.09, 0.07, l ? 4 : 6), pole([0, 2.85, 0], [0.62, 3.05, 0], 0.05, 0.04, 4)), POSTS), ...lantern(1, l).map((q) => ({ poly: xf(q.poly, { p: [0.56, 3.0, 0] }), paint: q.paint }))];
/** A mast by the road with socks of cloth that stand in the wind, `high` metres; the wind blows to +z. */
export function mast(high: number, seed: number, l: Level): Prop {
  const r = rnd(seed), out: Prop = [part(join(pole([0, -1, 0], [0, high, 0], l === 2 ? 0.2 : 0.16, 0.09, l ? 4 : 7), ...(l === 2 ? [] : [pole([0, high - 0.6, -0.5], [0, high - 0.6, 1.1], 0.06, 0.05, 4), loft([{ y: -0.3, r: 0.6 }, { y: 0.35, r: 0.4 }], { n: 7 })])), POSTS)], first = Math.floor(r() * 4), n = 3 + Math.floor(r() * 2), C = ['#b3342a', '#e9e1cd', '#2b6a9a', '#d39a30'];
  for (let i = 0; i < n; i++) { const y = high - 0.8 - i * 2.2, len = 6.4 - i * 0.7 + r(), R = 0.62 - i * 0.05, k = l === 0 ? 6 : 3, m = l === 0 ? 8 : 4, cloth = finely('plain', () => tube(many(k + 1, (q): V3 => [Math.sin(q * 1.3 + i) * 0.16 * q / k, y - 0.1 * (q / k) ** 2 * len * 0.9, 0.35 + (q / k) * len]), many(k + 1, (q) => R * (1 - 0.45 * (q / k)) * (q === 0 ? 1 : 1 + 0.08 * Math.sin(q * 2.1))), m)); out.push(part(cloth, { c: (f) => (Math.floor((f.z / len) * 4.2) % 2 ? C[(first + i + 1) % 4]! : C[(first + i) % 4]!), surf: 'cloth', v: 0.05, sway: (_x, _y, z) => 0.05 + z * 0.05, ...(l === 2 ? { clear: 0.5 } : {}) })); }
  return out;
}
/** What holds a house that stands half over the edge: two beams out of the rock and long struts down to it. Behind the house is the drop, -z; `deep` metres they reach down. */
export function struts(hx: number, hz: number, deep: number, l: Level): Prop {
  const x = hx - 0.3, wood: Poly[] = [box(hx * 2 + 1.6, 0.34, hz * 2 + 2.4, [0, -0.36, -0.6]), ...both((s) => box(0.5, 0.6, hz * 2 + 3, [s * x, -0.9, -0.4]))]; for (const s of [-1, 0, 1]) wood.push(pole([s * x, -0.7, -hz - 1], [s * x * 0.9, -deep, 1.6 - hz * 0.1], 0.24, 0.2, l ? 4 : 6)); if (l < 2) wood.push(pole([-x, -deep * 0.45, -hz * 0.35], [x, -deep * 0.45, -hz * 0.35], 0.16, 0.16, 4), pole([-hx - 0.7, 0, -hz - 1.7], [-hx - 0.7, 1, -hz - 1.7], 0.06, 0.06, 4), pole([hx + 0.7, 0, -hz - 1.7], [hx + 0.7, 1, -hz - 1.7], 0.06, 0.06, 4), pole([-hx - 0.7, 1, -hz - 1.7], [hx + 0.7, 1, -hz - 1.7], 0.06, 0.06, 4));
  return [part(join(...wood), POSTS)];
}
/** What the Vhar plant in the middle of a place that is theirs now: a mast as high as the roofs, horns on it, and a cloth down to above people's heads. */
export function standard(seed: number, l: Level): Prop {
  const h = 17, n = l === 2 ? 2 : 7, w = 2.1, rows = many(n + 1, (i): V3[] => { const y = h - 1.9 - (i / n) * 10.5, z = 0.55 + Math.sin(i * 1.1 + seed) * 0.16; return [[-w, y, z], [-w * 0.7, y, z], [w * 0.7, y, z], [w, y, z]]; }), red: Poly[] = [], black: Poly[] = [], c = (hex: string): Paint => ({ c: hex, surf: 'cloth', v: 0.07, sway: (_x, y) => (l === 2 ? 0 : Math.max(0, h - 2 - y) * 0.05), ...(l === 2 ? { clear: 0.4 } : {}) });
  for (let i = 0; i < n; i++) { const a = rows[i]!, b = rows[i + 1]!; red.push(leaf(a[1]!, a[2]!, b[2]!, b[1]!)); black.push(leaf(a[0]!, a[1]!, b[1]!, b[0]!), leaf(a[2]!, a[3]!, b[3]!, b[2]!)); } const e = rows[n]!; red.push(leaf(e[1]!, [-w * 0.1, e[0]![1], 0.55], [-w * 0.45, e[0]![1] - 2.2, 0.5]), leaf([w * 0.1, e[0]![1], 0.55], e[2]!, [w * 0.4, e[0]![1] - 1.5, 0.5]));
  black.push(...both((s) => leaf([s * 0.14, h - 6.2, 0.86], [s * 0.9, h - 5.6, 0.86], [s * 1.15, h - 4.1, 0.86], [s * 0.72, h - 5.1, 0.86])), leaf([0, h - 9, 0.86], [0.5, h - 7.3, 0.86], [0, h - 6.1, 0.86], [-0.5, h - 7.3, 0.86]));
  return [part(join(...red), c('#7a1c17')), part(join(...black), c('#1f1615')), part(join(pole([0, -1.5, 0], [0, h, 0], 0.3, 0.17, l ? 5 : 8), pole([-w - 0.4, h - 1.8, 0.45], [w + 0.4, h - 1.8, 0.45], 0.13, 0.13, 5), ...(l === 2 ? [] : both((s) => pole([s * 1.5, -0.5, 1.5], [0, 3.4, 0], 0.14, 0.1, 5)))), { c: '#2f2622', surf: 'timber' }), part(join(...both((s) => tube([[0, h - 0.1, 0], [s * 0.9, h + 0.5, 0], [s * 1.15, h + 1.9, 0]], [0.24, 0.18, 0.03], l ? 4 : 7))), { c: '#a8987a', surf: 'bone' })];
}
