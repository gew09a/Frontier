import { giants } from '@frontier/shared';
import { curve, shapeOn, type P3, type Shape } from './shape.ts';
import { cardOf, clamp01, dice, layerOf, lerp3, mix, patches, smooth, tone, type Light, type Skin, type Tone } from './skin.ts';

/**
 * Houses that hands have only finished. The walls are roots of hers, close together and grown through each other, with bark between them; over that lies a long low roof of bark,
 * course over course, whose eaves hang lower than a man is tall. Two of them stand in folds between her legs, her roots across their backs; round one she has gone on growing until only
 * its front looks out; two lean on the torn edge of the shelf. What is carved is little: a post or two before the door, and the boards of the gable that cross over it. Nobody is in.
 */
const TAU = Math.PI * 2;
const WALL = tone('#75624f'), WALL_DEEP = tone('#2e2521'), WALL_PALE = tone('#94816a'), ROOT = tone('#85705a'), ROOT_DEEP = tone('#3b2f29'), MOSS = tone('#5a7633'), MOSS_DEEP = tone('#2c4522'), LICHEN = tone('#8f9a80'), POST = tone('#6b513a'), POST_DEEP = tone('#2d2019'), POST_PALE = tone('#a08561'), DOOR = tone('#4a3425'), DARK = tone('#17110e'), GLASS = tone('#ffb950');
const HIDE = tone('#a8958c'), HIDE_DEEP = tone('#453a42'), HIDE_PALE = tone('#cfc0b2');
const SHINGLES: readonly Tone[] = ['#5f4d3c', '#6d5a47', '#4f4439', '#7a6c5b', '#5a5046', '#695040'].map(tone);
const CONK = tone('#7a5a40'), CONK_DARK = tone('#4a3428'), CONK_RIM = tone('#c0a780'), CONK_GILL = tone('#a08c70');
/** 3.03: a pane with somebody's lamp behind it, faint by day and warm at night (toon.ts). */
const LIT = 3.03;

/** Half a disc on bark, as old trees have them: brown, ringed, pale only where it still grows. */
export function conk(s: Shape, p: P3, a: number, R: number, k: number, N = 6): void {
  const rows = ([[0.02, 0.34, CONK_DARK, 0.8], [0.55, 0.22, CONK, 0.75 + 0.4 * dice(k)], [0.88, 0.04, CONK_DARK, 1.1], [1, -0.10, CONK_RIM, 0.85], [0.75, -0.26, CONK_GILL, 0.55], [0.05, -0.62, CONK_DARK, 0.5]] as const).map(([t, h, c, l]) => Array.from({ length: N + 1 }, (_, i) => { const w = a + mix(-1.6, 1.6, i / N), r = R * t * (1 + 0.10 * Math.sin(w * 5 + k)); return s.put([p[0] + Math.sin(w) * r, p[1] + h * R, p[2] + Math.cos(w) * r], lerp3(c, c, 0, l), i * R * 0.4, t * R, { surf: layerOf('bone') }); }));
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) s.quad(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!, [p[0] - Math.sin(a) * 0.3 * R, p[1] - 0.08 * R, p[2] - Math.cos(a) * 0.3 * R]);
}
/** A root of hers, ridged as her legs are, green on its back. For the floor too. */
export function limb(s: Shape, line: readonly P3[], n: number, r: (t: number) => number, N: number, k: number, pale = 1): void {
  s.tube(curve(line, n), (t, w) => r(t) * (1 + 0.13 * Math.cos(w * 3 + t * 5 + k) + 0.07 * Math.cos(w * 5 - t * 9 + k)), N, (t, w, up) => { const h = 0.5 + 0.5 * Math.cos(w * 3 + t * 5 + k), moss = smooth(0.15, 0.9, up) * smooth(0.25, 0.65, patches(t * n * 0.7 + k * 3, w * 0.8 + k)); return lerp3(lerp3(HIDE_DEEP, lerp3(HIDE, HIDE_PALE, h * 0.4), 0.30 + 0.62 * h), lerp3(MOSS_DEEP, MOSS, h), moss * 0.9, pale * (0.62 + 0.38 * up)); }, { plates: 0.75, bv: k * 0.37 });
}

/** Where the lamp of a house hangs: beside the door, off the right-hand post. */
export function lampSpot(h: giants.Hut): { x: number; y: number; z: number } { const y = 2.4, p = giants.hutSpot(h, giants.porchOf(h) + 0.42, giants.PORCH_HALF + 0.62 + h.lean * y); return { x: p.x, y: h.y + y, z: p.z }; }
export const LAMP_STRING = 0.25;

export function house(skin: Skin, green: Skin, h: giants.Hut, k: number, fine: boolean, light: Light): void {
  const s = shapeOn(skin, light), A = Math.sin(h.door), B = Math.cos(h.door), W = h.wide, E = W + 0.42 + 0.06 * W, L = h.long, H = h.high, rim = h.of === 'rim', over = 0.29 * H, timber = layerOf('timber'), tilt = k % 2 ? 1 : -1;
  const back = (u: number): number => clamp01(-u / L), narrow = (u: number): number => giants.hutNarrow(h, u), out = (u: number): number => Math.max(0, u / over);
  // The ridge sags like an old horse; at the edge it goes down behind like the keel of a boat, on her it goes up into the bark.
  const top = (u: number): number => { const b = back(u); return (rim ? H * (1 - 0.09 * Math.sin(Math.PI * Math.min(1, b * 1.3)) - 0.48 * smooth(0.40, 1.05, b)) : H * (1 - 0.06 * Math.sin(Math.PI * b) + 0.17 * b * b)) + 0.45 * out(u) ** 2; };
  const low = (u: number, side: number): number => h.eave * (1 + 0.13 * side * tilt) * (rim ? 1 - 0.62 * smooth(0.25, 1, back(u)) : 1) + 0.30 * out(u) + 0.08 * Math.sin(u * 1.7 + k * 2 + side);
  const at = (u: number, v: number, y: number): P3 => { const b = back(u), vv = v + h.lean * y + h.bend * b * b; return [h.x + A * u + B * vv, h.y + y, h.z + B * u - A * vv]; };
  const roof = (u: number, t: number, side: number): number => { const l = low(u, side); return l + (top(u) - l) * Math.max(0, 1 - t) ** 1.42 - Math.max(0, t - 1) * 0.6; }, front = (t: number): number => over * (1 - 0.55 * t);
  const lay = (u: number, t: number, side: number, lift: number): P3 => at(u, side * (E * narrow(u) * t + lift * 0.5), roof(u, t, side) + lift * 0.87);

  // ── The roof: courses of bark from the eaves up, every shingle a piece of its own. ──
  const C = fine ? (W > 1.92 ? 7 : 6) : 3, per = fine ? 0.76 : (L + over) / 2.7;
  for (const side of [-1, 1]) for (let c = 0; c < C; c++) {
    const t0 = 1.04 * (1 - c / C), t1 = Math.max(0, 1.04 * (1 - (c + 1) / C) - 0.34 / C); let u = front(t0) + 0.05, j = 0;
    while (u > -L + 0.05) {
      const n = k * 1000 + c * 97 + j * 7 + (side > 0 ? 500 : 0), wide = per * (0.72 + 0.56 * dice(n)), w = Math.max(-L, u - wide), e0 = fine ? (dice(n + 1) - 0.45) * 0.42 / C : 0, e1 = fine ? (dice(n + 2) - 0.45) * 0.42 / C : 0, l0 = 0.06 + 0.08 * dice(n + 3), l1 = 0.06 + 0.08 * dice(n + 4), behind = at((u + w) / 2, 0, 0.3), last = c === C - 1;
      const wet = smooth(0.40, 0.70, patches(u * 0.42 + k * 7, t0 * 2.6 + side * 3 + k)) * 0.86, own = dice(n + 5), base = dice(n + 6) > 0.93 ? LICHEN : SHINGLES[Math.floor(own * SHINGLES.length)]!, c3 = lerp3(base, lerp3(MOSS_DEEP, MOSS, own), wet, 0.86 + 0.26 * dice(n + 8)), dark = lerp3(c3, DARK, 0.42), end = lerp3(c3, DARK, 0.70), uv = dice(n + 9) * 5;
      const a = s.put(lay(u, t0 + e0, side, l0), c3, uv, 0), b = s.put(lay(w + 0.03, t0 + e1, side, l1), c3, uv + wide, 0), d = s.put(lay(w + 0.03, t1, side, last ? 0.05 : 0.02), dark, uv + wide, 0.8), e = s.put(lay(u, t1, side, last ? 0.05 : 0.02), dark, uv, 0.8); s.quad(a, b, d, e, behind);
      if (fine) { const p = s.put(lay(u, t0 + e0, side, l0), end, uv, 0), q = s.put(lay(w + 0.03, t0 + e1, side, l1), end, uv + wide, 0), r = s.put(lay(w + 0.03, t0 + e1 - 0.01, side, -0.04), end, uv + wide, 0.1), x = s.put(lay(u, t0 + e0 - 0.01, side, -0.04), end, uv, 0.1); s.quad(p, q, r, x, behind); }
      u = w; j++;
    }
  }
  // What it lies on: seen from below under the eaves and the gable, and in the chinks.
  for (const side of [-1, 1]) for (const [lift, up] of [[-0.05, true], [-0.11, false]] as const) { const rows = (fine ? [2, 0, -0.33, -0.66, -1] : [2, -0.5, -1]).map((q) => [0, 0.35, 0.7, 1.0].map((t) => { const u = q === 2 ? front(t) : q * L; return s.put(lay(u, t, side, lift), up ? DARK : WALL_DEEP, u, t * 2, { surf: timber }); })); for (let j = 1; j < rows.length; j++) for (let i = 0; i < 3; i++) s.quad(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!, at(-L * 0.4, 0, up ? 0 : 30)); }
  // The ridge: one long root, mossed over. And the boards of the gable: they follow its line and cross above it like horns.
  { const n = fine ? 8 : 3, line = Array.from({ length: n + 1 }, (_, j): P3 => { const u = mix(over + 0.18, -L, j / n); return at(u, 0.05 * Math.sin(j * 2 + k), top(u) + 0.05); }); s.tube(line, (t) => 0.17 + 0.06 * Math.sin(t * 9 + k), fine ? 6 : 4, (t, _w, up) => lerp3(lerp3(ROOT_DEEP, ROOT, 0.5 + 0.5 * up), lerp3(MOSS_DEEP, MOSS, dice(t * 9 + k)), smooth(0.1, 0.8, up) * smooth(0.3, 0.6, patches(t * 5 + k * 3, 1))), { plates: 0.4 }); }
  for (const side of [-1, 1]) s.tube(curve([1.08, 0.78, 0.45, 0.18, 0].map((t) => lay(front(t) + 0.05, t, side, 0.03)).concat([at(over + 0.30, -side * E * 0.12, top(over) + 0.42), at(over + 0.52, -side * E * 0.17, top(over) + 0.95 + 0.12 * side)]), fine ? 11 : 5), (t, w) => mix(0.16, 0.045, smooth(0.35, 1, t)) * (1 + 0.16 * Math.cos(w * 2 + t * 16)), fine ? 5 : 3, (t, w) => lerp3(POST_DEEP, lerp3(POST, POST_PALE, 0.5 * dice(k + side)), 0.35 + 0.55 * (0.5 + 0.5 * Math.cos(w * 2 + t * 16)), 0.95), { surf: timber });

  // ── The walls ──
  const wallTone = (u: number, y: number, rib: number): Tone => lerp3(lerp3(WALL_DEEP, lerp3(WALL, WALL_PALE, patches(u * 0.8 + k, y) * 0.6), 0.20 + 0.72 * rib), lerp3(MOSS_DEEP, MOSS, rib), clamp01((1 - smooth(0.1, 1.0, y)) * 0.75 + smooth(0.6, 0.85, patches(u * 0.6 + k * 3, y * 0.7)) * 0.5), 0.92);
  for (const side of [-1, 1]) { const n = fine ? 9 : 3, rows = Array.from({ length: n + 1 }, (_, j) => { const u = (-j / n) * L, rib = Math.abs(Math.sin(j * 1.9 + k)), v = W * narrow(u) + 0.11 * rib, high = Math.max(0.2, roof(u, (W * narrow(u)) / (E * narrow(u)), side) - 0.05); return [-0.5, high * 0.4, high].map((y) => s.put(at(u, side * v, y), wallTone(u, Math.max(0, y), rib), u, y, { plates: 0.8, bu: u / 4, bv: y / 7 })); }); for (let j = 1; j < rows.length; j++) for (let i = 0; i < 2; i++) s.quad(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!, at(-L * 0.4, 0, 0.5)); }
  if (rim) { const c = [-1, -0.5, 0, 0.5, 1].map((q) => { const v = q * W * narrow(-L), y = roof(-L, Math.abs(q) * 0.85, Math.sign(q) || 1) - 0.05; return [s.put(at(-L, v, -0.5), WALL_DEEP, v, 0, { plates: 0.8, bu: v / 4 }), s.put(at(-L, v, y), wallTone(v, y, 0.5), v, y, { plates: 0.8, bu: v / 4, bv: y / 7 })]; }); for (let i = 1; i < c.length; i++) s.quad(c[i - 1]![0]!, c[i - 1]![1]!, c[i]![1]!, c[i]![0]!, at(-L * 0.5, 0, 0.5)); }
  const swell = (v: number): number => 0.26 * (1 - (v / W) ** 2), under = (v: number): number => roof(0, Math.min(1, Math.abs(v) / E), Math.sign(v) || 1) - 0.06;
  { const n = fine ? 14 : 5, m = fine ? 4 : 2, cols = Array.from({ length: n + 1 }, (_, i) => { const v = W * ((2 * i) / n - 1), rib = Math.abs(Math.sin(i * 1.7 + k * 2)); return Array.from({ length: m + 1 }, (_q, j) => { const y = j ? (under(v) * j) / m : -0.45; return s.put(at(swell(v) + 0.09 * rib - (Math.abs(v) > W * 0.99 ? 0.02 : 0), v, y), wallTone(v + 9, Math.max(0, y), rib * (0.55 + 0.45 * Math.sin(y * 2.3 + i))), v, y, { plates: 0.85, bu: v / 3.5, bv: y / 6 }); }); }); for (let i = 1; i < cols.length; i++) for (let j = 0; j < m; j++) s.quad(cols[i - 1]![j]!, cols[i - 1]![j + 1]!, cols[i]![j + 1]!, cols[i]![j]!, at(-3, 0, 1)); }
  // Roots over it: up from both corners, bent to each other over the door, and level ones woven through them.
  const vein = (l: readonly (readonly [v: number, y: number])[], r0: number, r1: number, q: number): void => s.tube(curve(l.map(([v, y], i): P3 => { const w = Math.max(-W, Math.min(W, v)); return at(swell(w) + 0.07 + 0.05 * Math.sin(i * 2.4 + q), w, i ? Math.min(y, under(w) - 0.02) : y); }), 6), (t) => mix(r0, r1, t), 4, (t, w, up) => lerp3(lerp3(ROOT_DEEP, ROOT, 0.55 + 0.45 * Math.cos(w * 2 + q)), lerp3(MOSS_DEEP, MOSS, 0.5), smooth(0.45, 0.8, patches(t * 3 + q, q)) * 0.7, 0.8 + 0.25 * up), { plates: 0.3 });
  if (fine) {
    for (const q of [-1, 1]) { for (let i = 0; i < 4; i++) { const n = k * 31 + i * 7 + (q > 0 ? 3 : 0), v = q * mix(1.0, W * 0.98, (i + 0.5 * dice(n)) / 3.4), to = -q * mix(0.05, 0.75, dice(n + 1)); vein([[v + q * 0.12, -0.2], [v * 1.02, H * 0.22], [v * mix(0.80, 0.96, dice(n + 2)), H * 0.44], [mix(v, to, 0.62), H * 0.68], [to, H * 0.92]], 0.15 - 0.018 * i, 0.05, n); } for (let i = 0; i < 2; i++) { const y = 0.55 + 0.62 * i; vein([[q * W, y + 0.1], [q * mix(W, 0.95, 0.5), y - 0.08], [q * 0.92, y + 0.12]], 0.075, 0.06, k * 3 + i + q); } }
  }

  // ── What is carved, and what is glazed ──
  type Frame = (a: number, b: number, o: number) => P3;
  const opening = (g: Frame, r: number, drop: number, glow: number, c: Tone): void => {
    const N = fine ? (drop ? 10 : 9) : 6, line: (readonly [number, number, boolean])[] = []; if (drop) line.push([1, -drop, true]); for (let i = 0; i <= N; i++) { const w = (i / N) * (drop ? Math.PI : TAU); line.push([Math.cos(w), Math.sin(w), false]); } if (drop) line.push([-1, -drop, true]); const far = g(0, 0, -6);
    const rows = line.map(([u, v, foot], i) => { const own = 0.8 + 0.35 * dice(i * 3.1 + k), y = (f: number): number => (foot ? v : v * r * f); return [s.put(g(u * r, y(1), 0.02), lerp3(POST_DEEP, POST, 0.25, own), 0, i * 0.3, { surf: timber }), s.put(g(u * r * 1.10, y(1.10), 0.24), lerp3(POST, POST_PALE, 0.55, own), 0.2, i * 0.3, { surf: timber }), s.put(g(u * r * 1.36, y(1.36), 0.05), lerp3(POST_DEEP, POST, 0.6, own), 0.4, i * 0.3, { surf: timber })]; });
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < 2; j++) s.quad(rows[i - 1]![j]!, rows[i - 1]![j + 1]!, rows[i]![j + 1]!, rows[i]![j]!, far);
    const how = { glow, surf: drop ? timber : 0 }, m = s.put(g(0, drop ? -drop * 0.3 : 0, 0.03), c, 0, 0, how), hull = line.map(([u, v, foot]) => s.put(g(u * r, foot ? v : v * r, 0.03), lerp3(c, DARK, drop ? 0.25 + 0.35 * Math.abs(Math.sin(u * 9)) : 0), u * r, v, how)); for (let i = 1; i < hull.length; i++) s.tri(m, hull[i - 1]!, hull[i]!, far); s.tri(m, hull[hull.length - 1]!, hull[0]!, far);
    if (!drop && fine) for (const q of [0, 1]) { const w = 0.03, z = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => s.put(g(q ? a * w : a * r, q ? b * r : b * w, 0.09), POST_DEEP, a, b, { surf: timber })); s.quad(z[0]!, z[1]!, z[2]!, z[3]!, far); }
  };
  const big = 0.52 + 0.065 * W, face = (v: number, y: number): Frame => (a, b, o) => at(swell(v) + 0.10 + o, v + a, y + b), sill = 1.92 * big;
  opening(face(0, sill), big, sill, 0, DOOR);
  // Under the eaves, on the side one comes along.
  if (rim || k === 2) { const q = k === 3 ? 1 : -1; for (const u of k === 4 ? [-1.9, -4.0] : [-1.7]) opening((a, b, o) => at(u - a * q, q * (W * narrow(u) + 0.06 + o), 0.98 + 0.05 * u * (rim ? 1 : 0) + b), 0.23, 0, LIT, GLASS); }
  const pu = giants.porchOf(h), pv = giants.PORCH_HALF, post = (q: number): number => Math.min(2.5, roof(pu * 0.8, pv / E, q) - 0.12);
  // A light over the beam of the porch, in the point of the gable; one beside the door where the wall is broad enough.
  const high = Math.max(sill + big * 1.36 + 0.42, Math.min(post(1), post(-1)) + 0.62); if (under(0) > high + 0.40) opening(face(0.10 * tilt, high), 0.27, 0, LIT, GLASS); if (W > 2) opening(face(-tilt * (W - 0.52), 1.30), 0.25, 0, LIT, GLASS);
  for (const q of k === 2 ? [1] : [-1, 1]) {
    // Turned like a rope, with three collars.
    const y = post(q), collar = (t: number): number => [0.09, 0.545, 0.91].reduce((m, c) => m + 0.055 * Math.max(0, 1 - Math.abs(t - c) / 0.06), 0); s.tube(Array.from({ length: fine ? 12 : 3 }, (_, i): P3 => at(pu, q * pv, mix(-0.3, y, i / (fine ? 11 : 2)))), (t, w) => (0.155 - 0.045 * t) * (1 + (fine ? 0.24 * Math.cos(w * 2 - t * 15 * q) : 0)) + (fine ? collar(t) : 0), fine ? 6 : 4, (t, w) => (collar(t) > 0.02 ? lerp3(POST, POST_PALE, 0.7) : lerp3(POST_DEEP, POST_PALE, 0.18 + 0.52 * (0.5 + 0.5 * Math.cos(w * 2 - t * 15 * q)))), { surf: timber });
  }
  { const y = Math.min(post(1), post(-1)), half = Math.min(1.75, E * 0.66); s.tube(curve([at(pu, -half - 0.15, y + 0.42), at(pu, -pv, y + 0.03), at(pu, 0, y + 0.20), at(pu, pv, y + 0.03), at(pu, half + 0.15, y + 0.42)], fine ? 9 : 4), (t) => 0.045 + 0.09 * Math.sin(Math.PI * t) ** 0.6, fine ? 5 : 3, (t, _w, up) => lerp3(POST_DEEP, POST_PALE, 0.35 + 0.25 * up + 0.1 * dice(t * 40)), { surf: timber }); }
  if (fine) { const l = lampSpot(h), y = post(1), tip: P3 = [l.x, l.y + 0.5 + LAMP_STRING, l.z]; s.tube(curve([at(pu, pv, y - 0.5), at(pu + 0.1, pv + 0.10, y + 0.15), at(pu + 0.28, pv + 0.36, Math.max(y + 0.35, 3.3)), tip], 6), (t) => mix(0.075, 0.025, t), 4, (_t, _w, up) => lerp3(ROOT_DEEP, ROOT, 0.5 + 0.4 * up)); }

  // ── What holds it ──
  const n = fine ? 14 : 5, N = fine ? 7 : 4, over_ = (u: number, v: number, lift: number): P3 => { const side = v < 0 ? -1 : 1, t = Math.abs(v) / (E * narrow(u)); return t <= 1 ? at(u, v, roof(u, t, side) + lift) : at(u, v, Math.max(0, low(u, side) * (1.25 - (t - 1) * 3.2))); };
  if (h.of === 'fold') for (const [side, u0, r] of [[1, -0.62, 0.46], [-1, -0.40, 0.36], [1, -0.26, 0.24]] as const) limb(s, [at(-L * 1.05, side * 0.5, top(-L) + 3.4), over_(L * (u0 - 0.24), side * E * 0.30, r * 0.95), over_(L * (u0 - 0.08), side * E * 0.66, r * 0.75), over_(L * u0, side * E * 0.98, r * 0.6), at(L * (u0 + 0.05), side * (E + 0.42), 0.42), at(L * u0 + 1.5, side * (E + 0.85), 0.02), at(L * u0 + 3.0, side * (E + 1.0), -0.35)], n, (t) => r * mix(1.25, 0.34, t), N, k * 5 + u0 * 9);
  if (rim) for (const [u0, r, go] of (k === 4 ? [[-0.28, 0.23, 1.5], [-0.62, 0.30, -1.9], [-0.66, 0.19, 1.2]] : [[-0.50, 0.26, 1.4], [-0.56, 0.17, -1.2]]) as [number, number, number][]) { const u = L * u0, e = E * narrow(u); limb(s, [at(u - go * 1.3, e + 1.5, -0.35), at(u - go, e + 0.5, 0.30), over_(u - go * 0.75, e * 0.86, r * 0.6), over_(u - go * 0.3, e * 0.45, r * 0.8), over_(u, 0, r * 0.7), over_(u + go * 0.45, -e * 0.4, r * 0.8), over_(u + go * 0.6, -e * 0.86, r * 0.6), at(u + go * 0.9, -e - 0.45, 0.28), at(u + go * 1.5, -e - 1.5, -0.30)], n, (t) => r * mix(1.3, 0.5, t), fine ? 6 : 4, k * 7 + u0 * 9); }
  if (h.of === 'bark') swallowed(s, at, E, top(0), k, fine);

  // ── What grows on it ──
  if (!fine) return; const flesh = shapeOn(skin, light);
  for (let i = 0; i < 4; i++) { const q = i % 2 ? 1 : -1, v = q * W * 0.97, y = 0.75 + 0.42 * i, p = y < under(v) - 0.2 ? at(0.05, v, y) : at(-1.2 - i * 0.7, q * W * narrow(-1.2 - i * 0.7), 0.5 + 0.12 * i); conk(flesh, p, h.door + q * 0.9, 0.24 + 0.20 * dice(k * 5 + i), k * 9 + i, 5); }
  for (let i = 0; i < 3; i++) { const u = -L * (0.15 + 0.28 * i), t = 0.25 + 0.5 * dice(k * 3 + i), p = lay(u, t, i % 2 ? 1 : -1, 0.06); fern(green, p[0], p[1], p[2], 0.45 + 0.35 * dice(k + i * 5), k * 11 + i, light, SHADE); }
  for (let i = 0; i < 6; i++) { const q = i % 2 ? 1 : -1, u = -0.5 - (i >> 1) * 1.6 - dice(k * 7 + i), p = at(u, q * (E * narrow(u) + 0.12), -0.05); fern(green, p[0], p[1], p[2], 0.55 + 0.5 * dice(k * 5 + i), k * 13 + i, light, SHADE); }
  // Beards of moss along the eaves.
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const u = -0.4 - i * L * 0.28 - dice(k + i * 3 + side), w = 0.7 + 0.6 * dice(k * 3 + i), a = lay(u, 1.03, side, 0.02), b = lay(u - w, 1.03, side, 0.02); beard(green, a, b, 0.35 + 0.45 * dice(k * 2 + i + side), light); }
}
/** Bark that has grown round a front as it does round a rail somebody nailed to it: up out of the floor on one side, over, and down on the other, in folds, dark inside. */
function swallowed(s: Shape, at: (u: number, v: number, y: number) => P3, E: number, H: number, k: number, fine: boolean): void {
  const N = fine ? 28 : 12, rows = ([[-1.5, -2.8, 0], [-0.22, -1.35, 0.08], [0.16, -0.60, 0.7], [0.62, -0.32, 1], [1.10, -0.62, 0.62], [1.62, -0.85, 1], [2.7, -2.1, 0.8], [4.0, -4.2, 0.9], [5.6, -7.0, 0.8]] as const).map(([o, u, lit], j) => Array.from({ length: N + 1 }, (_, i) => { const w = mix(-0.10, 1.10, i / N) * Math.PI, c = Math.cos(w), d = Math.sin(w), lump = 1 + 0.20 * Math.sin(w * 4 + j * 0.9) + 0.10 * Math.sin(w * 9 + j * 2), q = Math.max(0, o) * lump + Math.min(0, o), y = Math.max(-0.5, d * (H + 0.25 + q * 0.85)), uu = u + 0.22 * Math.sin(w * 6 + j * 1.3) * Math.min(1, j) - 0.16 * y, moss = smooth(0.35, 0.9, d) * smooth(0.35, 0.65, patches(w * 3 + k, j * 0.8)) * lit; return s.put(at(uu, -c * (E + 0.15 + q), y), lerp3(lerp3(DARK, lerp3(HIDE, HIDE_PALE, 0.35 * dice(i + j * 3)), lit * (0.72 + 0.2 * Math.sin(w * 13 + j))), lerp3(MOSS_DEEP, MOSS, 0.7), moss * 0.85), q, w * 5, { plates: 0.95, bu: j * 0.16, bv: w * 0.55 }); }));
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) s.quad(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!, at(-13, 0, 1));
  // Two flights of fungus where the wet runs down.
  if (fine) for (let i = 0; i < 7; i++) { const w = (i < 4 ? 0.17 + i * 0.045 : 0.80 + (i - 4) * 0.05) * Math.PI, q = 0.55 + 0.45 * dice(i * 7 + k), d = Math.sin(w) * (H + 0.25 + q * 0.85), p = at(-0.50 - 0.16 * d, -Math.cos(w) * (E + 0.15 + q), d), o = at(1, 0, 0), m = at(0, 0, 0); conk(s, p, Math.atan2(o[0] - m[0], o[2] - m[2]) + (i < 4 ? -0.35 : 0.35), 0.22 + 0.26 * dice(i * 3 + k), i + 40, 5); }
}
const HANG = tone('#27311f'), HANG_TIP = tone('#4a5636');
function beard(green: Skin, a: P3, b: P3, long: number, light: Light): void {
  const card = cardOf('hanging'), l = light(a[0], a[1], a[2]), c = ([[a, 0, 0], [b, 1, 0], [b, 1, 1], [a, 0, 1]] as const).map(([p, u, v]) => { const i = green.corner(p[0], p[1] - v * long + 0.05, p[2], v ? HANG_TIP : HANG, u, 1 - v, 0, 0, 0, 0, l, 0, 0.05 * v); green.picture(i, card, null); return i; }); green.square(c[0]!, c[1]!, c[2]!, c[3]!);
}

const FERN = tone('#3f7434'), FERN_TIP = tone('#a9cf57');
/** In the hall they stand in the sun; up here they are darker. */
export const SHADE: readonly [Tone, Tone] = [tone('#24452a'), tone('#64843f')];
/** Fronds that go up and over to all sides. */
export function fern(green: Skin, x: number, y: number, z: number, long: number, k: number, light: Light, [foot, tip]: readonly [Tone, Tone] = [FERN, FERN_TIP]): void {
  const card = cardOf('frond'), n = 5 + Math.floor(dice(k) * 3), l = light(x, y + 0.4, z), own = 0.85 + 0.3 * dice(k * 3.3);
  for (let q = 0; q < n; q++) { const a = (q / n) * TAU + dice(k + q * 7) * 0.6, ux = Math.sin(a), uz = Math.cos(a), L = long * (0.8 + 0.4 * dice(k * 5 + q)), w = L * 0.30, rows = ([[0, 0.02], [0.42, 0.52], [0.98, 0.62]] as const).map(([o, h], j) => [-1, 1].map((e) => { const i = green.corner(x + ux * o * L + uz * e * w, y + h * L, z + uz * o * L - ux * e * w, lerp3(foot, tip, j * 0.42, own), (e + 1) / 2, 1 - j / 2, 0, 0, 0, 0, l, 0, 0.04 * j); green.picture(i, card, null); return i; })); for (let j = 1; j < 3; j++) green.square(rows[j - 1]![0]!, rows[j - 1]![1]!, rows[j]![1]!, rows[j]![0]!); }
}

/** A plant out of two or three pictures that stand across each other. */
export function stand(green: Skin, card: number, x: number, y: number, z: number, wide: number, high: number, turn: number, low: Tone, top: Tone, bloom: Tone | null, light: Light, planes = 2, sway = 0.05): void {
  const l = light(x, y + 0.4, z); for (let q = 0; q < planes; q++) { const a = turn + (q / planes) * Math.PI, sx = Math.cos(a) * wide * 0.5, sz = -Math.sin(a) * wide * 0.5, lx = Math.sin(a) * high * 0.18, lz = Math.cos(a) * high * 0.18, c = ([[-1, 0], [1, 0], [1, 1], [-1, 1]] as const).map(([u, v]) => { const i = green.corner(x + sx * u + lx * v, y + v * high, z + sz * u + lz * v, v ? top : low, (u + 1) / 2, 1 - v, 0, 0, 0, 0, l, 0, sway * v); green.picture(i, card, bloom); return i; }); green.square(c[0]!, c[1]!, c[2]!, c[3]!); }
}

/** Where one sees furthest, a burr of hers as high as a table, and three knees of root round it, worn smooth. */
export function burr(skin: Skin, x: number, y: number, z: number, light: Light): void {
  const s = shapeOn(skin, light);
  for (const [px, pz, r, h, k] of [[0, 0, 0.82, 0.70, 1], [1.35, 0.5, 0.36, 0.40, 2], [-0.4, 1.4, 0.34, 0.44, 3], [0.15, -1.45, 0.38, 0.38, 4]] as const) {
    const N = 9, rows = ([[-0.2, 1.25], [0.25 * h, 0.95], [0.72 * h, 0.86], [h, 0.92], [h + 0.04, 0.70]] as const).map(([q, f], j) => Array.from({ length: N + 1 }, (_, i) => { const w = ((i % N) / N) * TAU, e = r * f * (1 + 0.10 * Math.sin(w * 3 + k) + 0.06 * Math.sin(w * 5 + j)); return s.put([x + px + Math.sin(w) * e, y + q, z + pz + Math.cos(w) * e], j > 2 ? lerp3(POST, WALL_PALE, 0.55 + 0.2 * j - 0.6) : lerp3(lerp3(WALL_DEEP, WALL, 0.4 + 0.25 * j), MOSS, 0.35 * (1 - j / 3)), i * r * 0.6, q, { plates: j > 2 ? 0 : 0.7, bu: i * 0.12, bv: q / 6 }); }));
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) s.quad(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!, [x + px, y - 0.3, z + pz]);
    const m = s.put([x + px, y + h + 0.02, z + pz], lerp3(POST, POST_DEEP, 0.4), 0, 0), l = rows[4]!; for (let i = 0; i < N; i++) s.tri(m, l[i]!, l[i + 1]!, [x + px, y - 1, z + pz]);
  }
}
