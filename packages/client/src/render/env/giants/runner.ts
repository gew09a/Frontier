import { giants } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { house, tableOf } from './houses.ts';
import { clamp01, dice, layerOf, lerp3, mix, patches, smooth, tone, type Skin, type Tone } from './skin.ts';

/**
 * The way up: a vine eleven metres thick with a road on its back, the shelf where it ends for today, and the vine going on over one's head. One knows it for a road by three
 * things: its back is worn pale with two ruts, its leaves stand upright on both sides, and every so many metres there hangs a lamp.
 */
export interface Lamp { x: number; y: number; z: number; /** Metres its light reaches. */ r: number; /** It hangs on a string of so many metres, and not on a stalk. */ hung?: number; /** Where it hangs from, and which way is out. */ fx: number; fy: number; fz: number; a: number }
const TAU = Math.PI * 2;
const WORN = tone('#b9a47c'), RUT = tone('#7f6a4c'), VINE = tone('#5d7a38'), VINE_DEEP = tone('#2f4426'), VINE_PALE = tone('#93a35a'), ROOT = tone('#8d7b62'), ROOT_DEEP = tone('#43382f'), ROOT_PALE = tone('#b7a48c'), LEAF = tone('#4f8f35'), LEAF_LIGHT = tone('#9cc84e'), LEAF_DEEP = tone('#24502a'), RED = tone('#a85a3e'), VIOLET = tone('#6a3fae'), VIOLET_LIGHT = tone('#b08be6'), VIOLET_DEEP = tone('#33205c');
const CAP = tone('#d08a5c'), CAP_PALE = tone('#ffe6cc'), CAP_RIM = tone('#ef7f45'), CAP_DARK = tone('#8a4632'), GILL = tone('#f7dcc4'), MOSS_LOW = tone('#5d7f3c'), MOSS_MID = tone('#8aa94c'), MOSS_TOP = tone('#cbd672'), TRODDEN = tone('#c9ae88'), GLASS = tone('#ffc070'), IRON = tone('#4b3b2c');

/** The vine beyond the shelf: nobody walks on it yet. It leans on the bark, and winds twice round her. */
export interface Upper { x: number; y: number; z: number; a: number }
export function upperOf(f: giants.Form): Upper[] {
  const r = f.runner; if (!r) return []; const out: Upper[] = [], from = r.shelf.turn + 0.62, N = 112, turns = 12.6; let o = 43;
  for (let i = 0; i <= N; i++) { const t = i / N, a = from + t * turns, y = r.high + 13 + t * 100, bark = Math.max(giants.barkOut(f, a, y - 2), giants.barkOut(f, a - 0.12, y), giants.barkOut(f, a + 0.12, y)); o = mix(o, Math.max(bark, 27) + 5.2, i < 6 ? 0.25 : 0.4); out.push({ x: f.giant.x + Math.sin(a) * o, y: y + Math.sin(t * 9) * 1.2, z: f.giant.z + Math.cos(a) * o, a }); }
  return out;
}
export function lampsOf(f: giants.Form, ground: (x: number, z: number) => number): Lamp[] {
  const r = f.runner; if (!r) return []; const out: Lamp[] = [], { x: X, z: Z } = f.giant;
  const put = (x: number, y: number, z: number, a: number, s = 1): void => { out.push({ x: x - Math.sin(a) * 1.1 * s, y: y + 3.0 * s, z: z - Math.cos(a) * 1.1 * s, r: 9, fx: x, fy: y, fz: z, a }); };
  for (let a = r.from + 0.10, k = 0; a < r.to - 0.05; a += 13.5 / giants.runnerOut(r, a), k++) { const o = giants.runnerOut(r, a) + giants.RUNNER_HALF + 0.5; { const x = X + Math.sin(a) * o, z = Z + Math.cos(a) * o; put(x, Math.max(giants.runnerHigh(r, a) - 0.4, ground(x, z), ground(x - Math.sin(a) * 1.2, z - Math.cos(a) * 1.2)), z, a); } }
  for (const q of [-0.95, 0.85]) { const a = r.shelf.turn + q, o = r.shelf.r - 0.7; put(r.shelf.x + Math.sin(a) * o, r.shelf.y + 0.5, r.shelf.z + Math.cos(a) * o, a); }
  // At every other turn of the root that comes down the rock, on the side of the valley: in the dark they show the way to her.
  for (const q of giants.stairsOf(f)) q.p.forEach((p, i, l) => { if (i % 2 === 0 || i === l.length - 1) return; const b = l[i + 1]!, m = Math.hypot(b.x - p.x, b.z - p.z), sx = (b.z - p.z) / m, sz = -(b.x - p.x) / m, side = ground(p.x + sx * 4, p.z + sz * 4) < ground(p.x - sx * 4, p.z - sz * 4) ? 1 : -1; put(p.x + sx * side * 2.7, p.y - 0.3, p.z + sz * side * 2.7, Math.atan2(sx * side, sz * side)); });
  for (const h of giants.hutsOf(f)) { const a = h.door + 0.42, o = h.r * 1.12 + 0.55, x = h.x + Math.sin(a) * o, z = h.z + Math.cos(a) * o; out.push({ x, y: h.y + 2.35, z, r: 6, hung: 1.2 + h.r * 0.2, fx: x, fy: h.y, fz: z, a }); }
  const up = upperOf(f); for (let i = 3; i < up.length; i += 3) { const u = up[i]!; put(u.x + Math.sin(u.a) * 5.3, u.y - 0.4, u.z + Math.cos(u.a) * 5.3, u.a, 1.5); }
  return out;
}
/** How much light of the lamps falls on a place: 1 right under one. */
export const lampLight = (lamps: readonly Lamp[]) => (x: number, y: number, z: number): number => { let s = 0; for (const l of lamps) { const dx = x - l.x, dy = y - l.y, dz = z - l.z; if (dx > 22 || dx < -22 || dz > 22 || dz < -22 || dy > 22 || dy < -22) continue; s += 1 / (1 + (dx * dx + dy * dy + dz * dz) / 14) - 0.03; } return clamp01(s); };

interface Line { x: number; y: number; z: number; /** Outwards. */ a: number; s: number }
/** The body of the vine along a line. `top`: how high its back lies at a place, or nothing where it is only looked at. */
function vine(line: readonly Line[], skin: Skin, fine: boolean, stout: number, light: (x: number, y: number, z: number) => number, top: ((x: number, z: number) => number) | null): void {
  const timber = layerOf('bark'), across = fine && top ? [-5.9, -5.0, -3.9, -2.6, -1.7, -0.9, 0, 0.9, 1.7, 2.6, 3.9, 5.0, 5.9] : [-5.7, -3, 0, 3, 5.7], under = fine ? 17 : 13, rows: number[][] = [], N = line.length - 1;
  line.forEach((q, j) => {
    const ends = stout * (top ? 1 : Math.min(1, 0.05 + j / 11, 0.05 + (N - j) / 13)), node = Math.max(0, 1 - Math.abs(((q.s + 2 * Math.sin(q.s * 0.7)) % 9.5) - 4.7) / 0.7), ox = Math.sin(q.a), oz = Math.cos(q.a), row: number[] = [], worn = patches(q.s * 0.11, 3.7);
    across.forEach((d) => {
      const w = top ? d : d * ends, x = q.x + ox * w, z = q.z + oz * w, y = top ? Math.max(top(x, z), q.y - 0.95) : q.y + 0.02 - Math.max(0, Math.abs(w) - 3.6) ** 2 * 0.16 * ends, rut = Math.max(0, 1 - Math.abs(Math.abs(d) - 1.75) / 0.85), side = smooth(3.4, 5.2, Math.abs(d)), grass = smooth(0.35, 0, Math.abs(d)) * 0.5;
      const c = lerp3(lerp3(lerp3(WORN, RUT, rut * 0.75 + 0.2 * worn), VINE, side * 0.85 + grass), VINE_DEEP, side * 0.25, 1 - 0.30 * node * (1 - rut * 0.6)); row.push(skin.corner(x, y - rut * 0.10 + node * 0.05, z, c, d * 0.8, q.s * 0.5, d / 9, q.s / 26, 0.55, timber, light(x, y, z)));
    });
    for (let i = 1; i < under; i++) {
      // Four shoots that have grown round each other: that is what holds a road up.
      const w = (i / under) * Math.PI, turn = w * 4 - q.s * 0.11, rib = Math.abs(Math.sin(turn * 0.5)), b = 0.86 + 0.24 * rib, dx = Math.cos(w) * 6.3 * (0.92 + 0.12 * rib) * ends, dy = -0.8 - Math.sin(w) * 7.0 * b * ends, x = q.x + ox * dx, y = q.y + dy, z = q.z + oz * dx, shade = mix(1, 0.5, Math.sin(w)) * mix(0.34, 1, smooth(0, 0.75, rib)), pale = dice(Math.floor(turn / TAU) * 3.3 + 1);
      row.push(skin.corner(x, y, z, lerp3(lerp3(ROOT, ROOT_DEEP, 0.35 * pale), VINE, 0.08 + 0.42 * patches(q.s * 0.13, w * 2 + pale * 9), shade), turn * 1.1, q.s * 0.7, turn / TAU * 1.0, q.s / 13, 1, timber, light(x, y, z)));
    }
    rows.push(row);
  });
  const M = rows[0]!.length; for (let j = 1; j < rows.length; j++) for (let i = 0; i < M; i++) { const k = (i + 1) % M; skin.square(rows[j - 1]![i]!, rows[j - 1]![k]!, rows[j]![k]!, rows[j]![i]!); }
  for (const j of [0, rows.length - 1]) { const r = rows[j]!, q = line[j]!, m = skin.corner(q.x, q.y - 2.2, q.z, lerp3(VINE_DEEP, ROOT, 0.4), 0, 0, 0, 0, 0.5, timber); for (let i = 0; i < M; i++) { const k = (i + 1) % M; if (j === 0) skin.face(r[k]!, r[i]!, m); else skin.face(r[i]!, r[k]!, m); } }
}

/** A root that hangs, five corners round. */
export function hang(skin: Skin, x: number, y: number, z: number, down: number, r: number, k: number, light: (x: number, y: number, z: number) => number, knots = 5, free = false): void {
  const bark = layerOf('bark'), rows: number[][] = [], N = 5, c0 = lerp3(ROOT, VINE, 0.55 * dice(k * 3.3) ** 2, 0.55 + 0.65 * dice(k * 5.1));
  for (let j = 0; j <= knots; j++) {
    const t = j / knots, sway = 0.3 + 0.9 * dice(k * 17), wx = Math.sin(t * 6 + k) * sway * Math.sin(t * Math.PI), wz = Math.cos(t * 5 + k * 2) * sway * Math.sin(t * Math.PI), rr = free ? r * (1.15 - t) : r * (1.35 - 0.75 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.8) + (r > 0.6 ? 1.5 : 0.8) * smooth(0.72, 1, t)), row: number[] = [], py = y - down * t, px = x + wx, pz = z + wz, l = light(px, py, pz) * 0.8;
    for (let i = 0; i <= N; i++) { const w = ((i % N) / N) * TAU; row.push(skin.corner(px + Math.sin(w) * rr, py, pz + Math.cos(w) * rr, lerp3(c0, ROOT_DEEP, 0.25 + 0.35 * t), i * 0.5, py * 0.4, i / 5, py / 9, 0.35, bark, l)); }
    skin.seam(row[0]!, row[N]!); rows.push(row);
  }
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) skin.square(rows[j]![i]!, rows[j]![i + 1]!, rows[j - 1]![i + 1]!, rows[j - 1]![i]!);
}

/** A leaf as high as a man, standing on its stalk and bending over at its point. For a skin that is seen from both sides. */
export function blade(green: Skin, x: number, y: number, z: number, a: number, high: number, wide: number, bend: number, k: number, light: (x: number, y: number, z: number) => number, N = 3, violet = false): void {
  const none = layerOf('leaf'), dx = Math.sin(a), dz = Math.cos(a), sx = dz, sz = -dx, c0 = violet ? VIOLET : dice(k * 2.7) > 0.95 ? RED : LEAF, tip = violet ? VIOLET_LIGHT : LEAF_LIGHT, foot = violet ? VIOLET_DEEP : LEAF_DEEP, own = 0.82 + 0.4 * dice(k * 6.1), l = light(x, y + 1, z), rows: number[][] = [];
  for (let j = 0; j <= N; j++) { const t = j / N, w = wide * Math.sin(Math.PI * (0.10 + 0.86 * t) ** 0.85) * (j === N ? 0.12 : 1), out = bend * t * t, h = high * (t - 0.22 * bend * t * t * t) - (bend > 1.4 ? bend * 1.5 * t * t : 0), row: number[] = []; for (let i = -1; i <= 1; i++) { const fold = Math.abs(i) * w * 0.38; row.push(green.corner(x + sx * i * w + dx * (out - fold), y + h, z + sz * i * w + dz * (out - fold), lerp3(lerp3(foot, c0, smooth(-0.1, 0.5, t)), tip, (i === 0 ? 0.55 : 0.18) * t + 0.06, own), i * w, h, 0, 0, 0, none, l, 0, 0.05 * t)); } rows.push(row); }
  for (let j = 1; j <= N; j++) for (let i = 0; i < 2; i++) { const p = rows[j - 1]!, q = rows[j]!; green.square(p[i]!, p[i + 1]!, q[i + 1]!, q[i]!); }
}

function lamp(skin: Skin, l: Lamp, light: (x: number, y: number, z: number) => number): void {
  const wood = layerOf('timber'), metal = layerOf('metal'), rows: number[][] = [], N = 4;
  // Its stalk grows out of the edge and bends in over the road.
  for (let j = 0; j <= 5; j++) { if (l.hung) { if (j > 1) break; const row: number[] = []; for (let i = 0; i <= N; i++) { const w = ((i % N) / N) * TAU; row.push(skin.corner(l.x + Math.sin(w) * 0.02, l.y + 0.5 + j * l.hung, l.z + Math.cos(w) * 0.02, IRON, 0, 0, 0, 0, 0, wood)); } rows.push(row); continue; } const t = j / 5, b = t * t * t, x = mix(l.fx, l.x, b), z = mix(l.fz, l.z, b), y = l.fy + (l.y + 0.75 - l.fy) * Math.sin(t * 1.75) / Math.sin(1.75), r = mix(0.13, 0.045, t), row: number[] = []; for (let i = 0; i <= N; i++) { const w = ((i % N) / N) * TAU; row.push(skin.corner(x + Math.sin(w) * r, y, z + Math.cos(w) * r, lerp3(IRON, VINE, 0.5 * (1 - t)), i * 0.1, y, 0, 0, 0, wood, light(x, y, z))); } rows.push(row); }
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) skin.square(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!);
  // Glass between a lid and a floor. 5: a lamp, for the world's own light (toon.ts).
  const ring = (y: number, r: number, c: readonly number[], glow: number, s: number): number[] => Array.from({ length: 7 }, (_, i) => { const w = ((i % 6) / 6) * TAU; return skin.corner(l.x + Math.sin(w) * r, l.y + y, l.z + Math.cos(w) * r, c, i * 0.2, y, 0, 0, 0, s, 0.4, glow); }), join = (p: number[], q: number[]): void => { for (let i = 0; i < 6; i++) skin.square(p[i]!, p[i + 1]!, q[i + 1]!, q[i]!); };
  join(ring(-0.30, 0.12, GLASS, 5, 0), ring(-0.05, 0.25, GLASS, 5, 0)); join(ring(-0.05, 0.25, GLASS, 5, 0), ring(0.26, 0.17, GLASS, 5, 0)); join(ring(0.24, 0.31, IRON, 0, metal), ring(0.56, 0.03, IRON, 0, metal)); join(ring(-0.36, 0.05, IRON, 0, metal), ring(-0.28, 0.17, IRON, 0, metal));
}

/** So much further than one can walk on it the shelf goes: a lip of pale flesh, so that from below one sees what it is, and her roots hang where the ground under it ends for whoever comes by. */
const LIP_M = 3.1;
function shelf(f: giants.Form, skin: Skin, fine: boolean, light: (x: number, y: number, z: number) => number): void {
  const s = f.runner!.shelf, bark = layerOf('bark'), moss = layerOf('turf'), A = fine ? 72 : 24, R = s.r + LIP_M, rings = fine ? [0, 0.08, 0.16, 0.24, 0.32, 0.40, 0.48, 0.56, 0.64, 0.72, 0.79, 0.865, 0.90, 0.95, 0.985] : [0, 0.5, 0.865, 0.985], rows: number[][] = [];
  const edge = (a: number): number => 1 + 0.030 * Math.sin(a * 5 + 1) + 0.018 * Math.sin(a * 11), lie = (a: number, t: number): readonly [number, number, number] => { const r = R * t * (t > 0.9 ? edge(a) : 1), x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, i = Math.min(r, s.r * 0.998), y = Math.max(s.y - 0.4, giants.shelfTop(f, s.x + Math.sin(a) * i, s.z + Math.cos(a) * i)); return [x, r > s.r ? y - 0.10 * (r - s.r) ** 2 : y, z]; };
  // Where the road comes in there is no lip.
  const road = f.runner!, way = Math.atan2(f.giant.x + Math.sin(road.to - 0.05) * giants.runnerOut(road, road.to) - s.x, f.giant.z + Math.cos(road.to - 0.05) * giants.runnerOut(road, road.to) - s.z), open = (a: number): number => 1 - smooth(0.45, 0.22, Math.abs(giants.between(a, way)));
  const flesh = layerOf('bone'), doors = giants.hutsOf(f).map((h) => ({ x: h.x + Math.sin(h.door) * h.r, z: h.z + Math.cos(h.door) * h.r })), mouth = { x: s.x + Math.sin(way) * s.r, z: s.z + Math.cos(way) * s.r }, hub = { x: s.x + Math.sin(s.turn) * 4, z: s.z + Math.cos(s.turn) * 4 }, seat = { x: s.x + Math.sin(s.view) * 16, z: s.z + Math.cos(s.view) * 16 };
  const worn = (x: number, z: number): number => { let d = 9; for (const e of [...doors, mouth, seat]) { const ux = e.x - hub.x, uz = e.z - hub.z, m = clamp01(((x - hub.x) * ux + (z - hub.z) * uz) / (ux * ux + uz * uz)); d = Math.min(d, Math.hypot(x - hub.x - ux * m, z - hub.z - uz * m)); } return 1 - smooth(0.7, 2.0, d + (patches(x * 0.7, z * 0.7) - 0.5) * 1.1); };
  for (const [q, t] of [...rings.map((t) => [t < 0.87 ? 0 : 1, t] as const), [1, 0.865] as const].sort((x, y) => x[1] - y[1] || x[0] - y[0])) { const row: number[] = []; for (let i = 0; i <= A; i++) { const a = ((i % A) / A) * TAU, [x, y, z] = lie(a, t > 0.87 ? mix(0.87, t, open(a)) : t), d = t * R / s.r, band = 0.5 + 0.5 * Math.sin(t * 40 + Math.sin(a * 3) * 0.8), soft = patches(x * 0.31, z * 0.31), fine_ = patches(x * 1.1 + 7, z * 1.1), moss_ = lerp3(lerp3(MOSS_LOW, MOSS_MID, smooth(0.2, 0.6, soft)), MOSS_TOP, smooth(0.55, 0.95, soft * 0.6 + fine_ * 0.5)), flesh_ = lerp3(lerp3(lerp3(CAP, CAP_DARK, band * 0.6), CAP_RIM, smooth(1.0, 1.05, d)), CAP_PALE, smooth(1.05, 1.13, d) * 0.95), c = lerp3(lerp3(moss_, TRODDEN, worn(x, z) * 0.62), flesh_, smooth(1.0, 1.04, d)); row.push(skin.corner(x, y, z, c, x * 0.36 + z * 0.13, z * 0.36 - x * 0.13, (i / A) * 8, t * 2, 0.15 * smooth(0.5, 0.9, t) * (1 - q), q ? flesh : moss, light(x, y, z))); } skin.seam(row[0]!, row[A]!); rows.push(row); }
  // Over the lip and back in underneath, thicker towards the bark.
  for (const [t, d, q] of (fine ? [[1.0, -0.75, 1.0], [0.985, -1.35, 0.86], [0.93, -1.9, 0.72], [0.86, -2.5, 0.6], [0.6, -4.2, 0.48], [0.3, -6.6, 0.36], [0.02, -9, 0.25]] : [[1.0, -0.9, 0.9], [0.5, -4.4, 0.45], [0.02, -9, 0.25]]) as [number, number, number][]) { const row: number[] = []; for (let i = 0; i <= A; i++) { const a = ((i % A) / A) * TAU, u = t > 0.87 ? mix(0.87, t, open(a)) : t, r = R * u * (u > 0.9 ? edge(a) : 1), x = s.x + Math.sin(a) * r - Math.sin(s.turn) * (1 - u) * 9, z = s.z + Math.cos(a) * r - Math.cos(s.turn) * (1 - u) * 9, gill = 0.82 + 0.18 * Math.sin(a * 72), y = s.y + d; row.push(skin.corner(x, y, z, lerp3(lerp3(CAP_DARK, GILL, t > 0.99 ? 0.75 : 0.9), CAP_DARK, 0.12, q * gill), (i / A) * 57, t * 14, (i / A) * 12, t * 2, 0.2, bark, light(x, y, z) * 0.6)); } skin.seam(row[0]!, row[A]!); rows.push(row); }
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < A; i++) skin.square(rows[j - 1]![i]!, rows[j]![i]!, rows[j]![i + 1]!, rows[j - 1]![i + 1]!);
}
/** Round the edge her bark has rolled up, as high as one's knee and thick enough to sit on; down the valley it is worn low, for that is where everybody leans. */
function rim(f: giants.Form, skin: Skin, fine: boolean, light: (x: number, y: number, z: number) => number): void {
  const s = f.runner!.shelf, road = f.runner!, bark = layerOf('bark'), way = Math.atan2(f.giant.x + Math.sin(road.to - 0.05) * giants.runnerOut(road, road.to) - s.x, f.giant.z + Math.cos(road.to - 0.05) * giants.runnerOut(road, road.to) - s.z), A = fine ? 120 : 40, N = fine ? 9 : 5, rows: number[][] = [];
  for (let i = 0; i <= A; i++) {
    const t = i / A, a = way + 0.40 + t * (TAU - 0.80), ends = Math.min(1, 0.15 + t * 14, 0.15 + (1 - t) * 14), west = smooth(1.0, 0.45, Math.abs(giants.between(a, s.view))), w0 = (0.74 + 0.20 * Math.sin(a * 5) + 0.12 * Math.sin(a * 13 + 1)) * ends * (1 - 0.35 * west), o = s.r + 0.75 + 0.18 * Math.sin(a * 7), cx = s.x + Math.sin(a) * o, cz = s.z + Math.cos(a) * o, cy = s.y + (0.72 + 0.18 * Math.sin(a * 3)) * (1 - 0.40 * west), row: number[] = [];
    for (let j = 0; j <= N; j++) { const v = ((j % N) / N) * TAU, rib = Math.abs(Math.sin(v * 2.5 + a * 9)), r = w0 * (0.88 + 0.2 * rib), e = Math.cos(v), k = Math.sin(v), up = k, moss = clamp01(smooth(0.1, 0.8, up) * (0.35 + patches(a * 9, 3))); row.push(skin.corner(cx + Math.sin(a) * e * r, cy + k * r, cz + Math.cos(a) * e * r, lerp3(lerp3(ROOT_DEEP, ROOT_PALE, 0.3 + 0.7 * rib), lerp3(MOSS_MID, MOSS_TOP, patches(a * 20, 1)), moss * 0.85, 0.75 + 0.3 * up), (j / N) * 4.5, a * o * 0.5, j / N, (a * o) / 12, 0.55, bark, light(cx, cy, cz))); }
    skin.seam(row[0]!, row[N]!); rows.push(row);
  }
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < N; j++) skin.square(rows[i - 1]![j]!, rows[i]![j]!, rows[i]![j + 1]!, rows[i - 1]![j + 1]!);
}
/** Shelves of the same kind, from as broad as a table to as broad as a house, two or three over each other: where there is one there are others. Nobody gets up to them. */
function brackets(f: giants.Form, skin: Skin, fine: boolean, light: (x: number, y: number, z: number) => number): void {
  const flesh = layerOf('bone'), k0 = f.giant.thick / 57, r = f.runner, A = fine ? 16 : 7;
  for (let n = 0; n < 11; n += fine ? 1 : 2) {
    const a = n * 2.399 + 0.6 * dice(n * 3.1), y = f.y + mix(33, 150, ((n * 0.618 + 0.13) % 1)); if (r && y < r.high + 14 && a % TAU > r.from - 0.3 && a % TAU < r.shelf.turn + 0.7) continue;
    const out = giants.barkOut(f, a, y) - 2.2 * k0, first = mix(5, 11.5, dice(n * 7.7) ** 1.5) * k0; if (out < 12) continue;
    for (let m = 0; m < 2 + Math.floor(dice(n * 5) * 2); m++) {
      const R = first * (1 - 0.27 * m) * (0.9 + 0.2 * dice(n + m * 3)), b = a + (dice(n * 9 + m) - 0.5) * 0.16, cy = y + first * 0.52 * m, cx = f.giant.x + Math.sin(b) * out, cz = f.giant.z + Math.cos(b) * out, rows: number[][] = [];
      for (const [t, d, c, s] of [[0.05, 0.05, CAP_DARK, 0.8], [0.4, 0.02, CAP, 0.95], [0.62, 0.0, CAP_DARK, 0.95], [0.78, 0.01, CAP, 1], [0.92, 0.0, CAP_RIM, 1], [1, -0.05, CAP_PALE, 1], [0.93, -0.12, GILL, 0.85], [0.5, -0.27, GILL, 0.6], [0.05, -0.5, CAP_DARK, 0.5]] as [number, number, Tone, number][]) { const row: number[] = []; for (let i = 0; i <= A; i++) { const q = b + mix(-1.75, 1.75, i / A), w = R * t * (1 + 0.05 * Math.sin(q * 7 + n)), x = cx + Math.sin(q) * w, z = cz + Math.cos(q) * w, py = cy + d * R; row.push(skin.corner(x, py, z, lerp3(c, c, 0, s), i * R * 0.2, t * R, 0, 0, 0, flesh, light(x, py, z))); } rows.push(row); }
      for (let j = 1; j < rows.length; j++) for (let i = 0; i < A; i++) skin.square(rows[j - 1]![i]!, rows[j]![i]!, rows[j]![i + 1]!, rows[j - 1]![i + 1]!);
    }
  }
}

/** All of it: as one sees it who walks there, as from the valley, and for weak machines, where only what one needs to know is there: where the edge is.
 * `green`: for what is seen from both sides; `boards`: for what one walks on, which never opens up before the lens as a trunk does. */
export function* runnerSteps(f: giants.Form, skin: Skin, grade: 'near' | 'far' | 'plain', lamps: readonly Lamp[], green: Skin, boards: Skin = skin): Steps<void> {
  const r = f.runner; if (!r) return; const fine = grade === 'near', close = grade !== 'far', light = lampLight(lamps), { x: X, z: Z } = f.giant, line: Line[] = [], step = fine ? 1.9 : 6; let s = 0;
  for (let a = r.from - 0.05; a < r.to + 0.10; a += step / giants.runnerOut(r, a)) { const o = giants.runnerOut(r, a); line.push({ x: X + Math.sin(a) * o, y: giants.runnerHigh(r, a), z: Z + Math.cos(a) * o, a, s }); s += step; }
  vine(line, boards, fine, 1, light, (x, z) => giants.runnerTop(f, x, z)); yield 0.1;
  const up = upperOf(f), over: Line[] = []; s = 0; for (let i = 0; i < up.length; i += fine ? 1 : 3) { const u = up[i]!, l = over[over.length - 1]; if (l) s += Math.hypot(u.x - l.x, u.y - l.y, u.z - l.z); over.push({ ...u, s }); }
  vine(over, skin, fine, 1, light, null); yield 0.2;
  shelf(f, boards, fine, light); if (close) rim(f, skin, fine, light); brackets(f, skin, fine, light); yield 0.3;
  const edge = giants.parapetOf(f); let k = 0;
  for (const q of edge) {
    k++; const ox = Math.sin(q.out), oz = Math.cos(q.out);
    if (q.drop > 2.6 && (fine || k % (close ? 2 : 4) === 0)) {
      // Under the edge her roots hang to the ground: a few as thick as pillars, many as thick as an arm, and dark between them.
      const round = Math.hypot(q.x - r.shelf.x, q.z - r.shelf.z) < r.shelf.r + 0.5, back = 0.35 + 1.5 * dice(k * 3), big = k % 11 === 0 || k % 11 === 4, thick = big ? 0.9 + 0.9 * dice(k) : 0.13 + 0.30 * dice(k * 2.3) ** 2;
      hang(skin, q.x - ox * back, q.y - (round ? 1.4 : 1.0), q.z - oz * back, q.drop + 0.4, fine ? thick : thick * 2.2, k, light, fine ? (big ? 6 : 4) : 2);
      if (fine) { hang(skin, q.x - ox * (back + 2.4), q.y - 2, q.z - oz * (back + 2.4), q.drop, 0.3 + 0.5 * dice(k * 7), k + 500, light, 3); if (k % 3 === 0) hang(skin, q.x - ox * (back - 1.2), q.y - 1, q.z - oz * (back - 1.2), q.drop * (0.15 + 0.5 * dice(k * 11)), 0.14 + 0.14 * dice(k * 13), k + 900, light, 3, true); }
    }
    // One leaf to a step, some leaning out and some in, never one like the next; before the shelf's view they are low.
    if (close && q.drop > 0.9 && (fine || k % 2)) for (let i = 0; i < (fine ? 2 : 1); i++) { const n = k * 2 + i, onShelf = Math.hypot(q.x - r.shelf.x, q.z - r.shelf.z) < r.shelf.r + 0.5, west = onShelf ? smooth(1.3, 0.55, Math.abs(giants.between(q.out, r.shelf.view))) : 0, view = onShelf ? 0.75 - 0.35 * west : 1; if (dice(n * 1.7) < 0.16 + west * 0.8) continue; blade(green, q.x + (dice(n * 3) - 0.5) * 0.9, q.y - 0.12, q.z + (dice(n * 5) - 0.5) * 0.9, q.out + (dice(n * 7) - 0.5) * 1.7, (1.25 + 0.85 * dice(n * 11)) * view, 0.30 + 0.16 * dice(n * 13), 0.35 + 0.7 * dice(n * 17), n, light); }
    if (fine && q.drop > 3 && dice(k * 23) > 0.4 && Math.hypot(q.x - r.shelf.x, q.z - r.shelf.z) > r.shelf.r + 0.5) blade(green, q.x + ox * 0.3, q.y - 0.3, q.z + oz * 0.3, q.out + (dice(k * 29) - 0.5) * 0.8, 0.7, 0.34 + 0.2 * dice(k * 31), 1.5 + 1.2 * dice(k * 37), k + 3000, light);
    if (k % 60 === 0) yield 0.3 + 0.5 * (k / edge.length);
  }
  // Over one's head the leaves are only a fringe.
  // It is a road up there as well: a hedge of leaves on both sides, so that from the pass one sees which way it goes.
  for (let i = 2; i < up.length - 3; i += close ? 1 : 2) for (const side of [1, -1]) for (let j = 0; j < (fine ? 6 : 2); j++) {
    const u = up[i]!, w = up[i + 1]!, n = i * 12 + j * 2 + side + 900, t = (j + dice(n * 5)) / (fine ? 6 : 2), x = mix(u.x, w.x, t), y = mix(u.y, w.y, t), z = mix(u.z, w.z, t), o = side * (4.7 + 0.8 * dice(n * 11)), big = fine ? 1 : 1.5;
    if (dice(n * 13) > 0.10) blade(green, x + Math.sin(u.a) * o, y - 0.5, z + Math.cos(u.a) * o, u.a + (side > 0 ? 0 : Math.PI) + (dice(n * 17) - 0.5) * 1.5, (1.7 + 1.5 * dice(n)) * big, (0.44 + 0.26 * dice(n * 19)) * big, 0.4 + dice(n * 23) * 1.5, n, light, 2);
    if (fine && j < 2 && dice(n * 3) > 0.5) hang(skin, x + Math.sin(u.a) * side * 3, y - 6.4, z + Math.cos(u.a) * side * 3, 4 + 15 * dice(n * 7) ** 2, 0.2 + 0.25 * dice(n * 9), n, light, 3, true);
  }
  yield 0.9;
  if (close) for (const l of lamps) if (fine || l.y < r.high + 5) lamp(skin, l, light);
  if (close) giants.hutsOf(f).forEach((h, i) => house(skin, green, h, i, fine, light));
  if (fine) { const t = giants.tableSpot(f)!; tableOf(skin, t.x, t.y, t.z, light); }
}
