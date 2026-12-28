import type { giants } from '@frontier/shared';
import { cardOf, clamp01, dice, layerOf, lerp3, mix, patches, smooth, tone, type Skin, type Tone } from './skin.ts';

/**
 * Houses nobody has built: knots of her bark, hollow inside, with a cap of fungus for a roof. Three of them have grown out of her side. What hands have done is little: a round door,
 * a round window with a light behind it, a table to sit at and look out. Nobody is in.
 */
type Light = (x: number, y: number, z: number) => number;
const TAU = Math.PI * 2, BARK = tone('#a8937f'), BARK_DEEP = tone('#4a3d3a'), BARK_PALE = tone('#cbb8a2'), MOSS = tone('#7ba23c'), WOOD = tone('#8a5a34'), WOOD_DARK = tone('#4d3020'), DARK = tone('#1b1512'), GLASS = tone('#ffc766'), GILL = tone('#fbe6cf'), SPOT = tone('#fff0d8');
const CAPS: readonly (readonly [Tone, Tone])[] = [[tone('#c4552f'), tone('#f0a05a')], [tone('#d18a34'), tone('#f7cf74')], [tone('#8a4a7a'), tone('#d79ac0')], [tone('#d18a34'), tone('#f7cf74')], [tone('#c4552f'), tone('#f0a05a')]];
/** 3.03: a pane with somebody's lamp behind it, faint by day and warm at night (toon.ts). */
const LIT = 3.03;

interface Stand { x: number; y: number; z: number }
/** A shape turned round an upright line: from one height to the next, with a radius that may depend on the direction. */
function turned(skin: Skin, at: Stand, rows: readonly (readonly [h: number, r: number])[], N: number, paint: (a: number, j: number, h: number) => readonly number[], bend: (a: number, j: number) => number, surf: number, plates: number, light: Light, lean: readonly [number, number] = [0, 0]): void {
  const got = rows.map(([h, r], j) => { const row: number[] = []; for (let i = 0; i <= N; i++) { const a = ((i % N) / N) * TAU, w = r * bend(a, j), x = at.x + Math.sin(a) * w + lean[0] * h, z = at.z + Math.cos(a) * w + lean[1] * h, y = at.y + h; row.push(skin.corner(x, y, z, paint(a, j, h), (i / N) * Math.max(3, Math.round(r * 4)) * 0.75, h * 0.6, (i / N) * 2, h / 8, plates, surf, light(x, y, z) * 0.85)); } skin.seam(row[0]!, row[N]!); return row; });
  for (let j = 1; j < got.length; j++) for (let i = 0; i < N; i++) skin.square(got[j - 1]![i]!, got[j - 1]![i + 1]!, got[j]![i + 1]!, got[j]![i]!);
}
/** A round thing on a wall, looking in direction `a`: a ring and what is in it. `drop`: a door goes straight down below its middle. */
function opening(skin: Skin, at: Stand, a: number, out: number, y: number, r: number, drop: number, glow: number, c: Tone, light: Light): void {
  const timber = layerOf('timber'), N = drop ? 14 : 12, ux = Math.sin(a), uz = Math.cos(a), sx = uz, sz = -ux, spot = (i: number, q: number): readonly [number, number] => { const w = drop ? -0.5 * Math.PI * 0 + (i / N) * Math.PI : (i / N) * TAU; return [Math.cos(w) * q, Math.sin(w) * q]; }, put = (u: number, v: number, o: number, k: readonly number[], g: number, s: number): number => skin.corner(at.x + ux * (out + o) + sx * u, at.y + y + v, at.z + uz * (out + o) + sz * u, k, u, v, 0, 0, 0, s, light(at.x + ux * out, at.y + y, at.z + uz * out), g);
  const line: (readonly [number, number, number, number])[] = []; if (drop) line.push([1, -drop, 1.24, -drop]); for (let i = 0; i <= N; i++) { const [u, v] = spot(i, 1); line.push([u, v * 1, u * 1.24, v * 1.24]); } if (drop) line.push([-1, -drop, -1.24, -drop]);
  // The ring stands out of the bark and is thickest in its middle.
  const rows = line.map(([u, v, p, q], i) => { const own = 0.8 + 0.3 * dice(i * 3.1 + out), d = drop && (i === 0 || i === line.length - 1); return [put(u * r, d ? v : v * r, 0.02, lerp3(WOOD_DARK, WOOD, 0.3, own), 0, timber), put(((u + p) / 2) * r, d ? v : ((v + q) / 2) * r, 0.17, lerp3(WOOD, BARK_PALE, 0.35, own), 0, timber), put(p * r, d ? v : q * r, -0.06, lerp3(WOOD_DARK, WOOD, 0.5, own), 0, timber)]; });
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < 2; j++) skin.square(rows[i - 1]![j]!, rows[i - 1]![j + 1]!, rows[i]![j + 1]!, rows[i]![j]!);
  const m = put(0, drop ? -drop * 0.3 : 0, 0.03, c, glow, drop ? timber : 0), hull = line.map(([u, v], i) => put(u * r, drop && (i === 0 || i === line.length - 1) ? v : v * r, 0.03, lerp3(c, DARK, drop ? 0.25 + 0.3 * dice(i) : 0), glow, drop ? timber : 0));
  for (let i = 1; i < hull.length; i++) skin.face(m, hull[i - 1]!, hull[i]!); if (drop) skin.face(m, hull[hull.length - 1]!, hull[0]!); else skin.face(m, hull[hull.length - 1]!, hull[0]!);
}
const bar = (skin: Skin, at: Stand, a: number, out: number, y: number, r: number, upright: boolean): void => { const ux = Math.sin(a), uz = Math.cos(a), sx = uz, sz = -ux, t = layerOf('timber'), w = 0.035, q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([p, v]) => { const u = upright ? p * w : p * r, h = upright ? v * r : v * w; return skin.corner(at.x + ux * (out + 0.08) + sx * u, at.y + y + h, at.z + uz * (out + 0.08) + sz * u, WOOD_DARK, u, h, 0, 0, 0, t); }); skin.square(q[0]!, q[1]!, q[2]!, q[3]!); };

/** The cap: steep like a hat that was too large, its brim hanging and never level, ribbed from top to brim, spotted, and pale with gills underneath. */
export function cap(skin: Skin, at: Stand, R: number, H: number, k: number, N: number, light: Light, lean: readonly [number, number] = [0, 0]): void {
  const [deep, pale] = CAPS[k % CAPS.length]!, flesh = layerOf('bark'), big = R > 1.2, droop = (a: number): number => (0.10 * Math.sin(a * 2 + k * 1.7) + 0.05 * Math.sin(a * 5 + k)) * (big ? 1 : 0.5), wave = (a: number, j: number): number => 1 + (0.075 * Math.sin(a * 3 + k * 2) + 0.035 * Math.sin(a * 7 + k)) * (1 - j / 8), top: [number, number][] = [[-0.06, 0.97], [0.03, 1.0], [0.15, 0.96], [0.32, 0.85], [0.52, 0.67], [0.72, 0.47], [0.89, 0.26], [1.0, 0.03]];
  const rows = top.map(([h, r], j) => { const row: number[] = []; for (let i = 0; i <= N; i++) { const a = ((i % N) / N) * TAU, w = r * R * wave(a, j), y = (h + droop(a) * (1 - h) * (1 - h)) * H, rib = 0.5 + 0.5 * Math.sin(a * 22 + Math.sin(h * 5 + k)), s = patches(a * 2.6 + k * 5, h * 3.1 + k * 3), brim = 1 - smooth(-0.02, 0.22, h), c = lerp3(lerp3(deep, pale, clamp01(0.10 + 0.22 * rib * (1 - h) + 0.55 * brim)), SPOT, big && j > 1 && j < 7 ? smooth(0.70, 0.76, s) * 0.9 : 0, 0.92 + 0.14 * rib), x = at.x + Math.sin(a) * w + lean[0] * y, z = at.z + Math.cos(a) * w + lean[1] * y; row.push(skin.corner(x, at.y + y, z, c, (i / N) * Math.max(3, Math.round(R * 2)) * 1.5, h * H, i / N * 3, h * 0.4, 0.14, flesh, light(x, at.y + y, z))); } skin.seam(row[0]!, row[N]!); return row; });
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) skin.square(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!);
  const under = ([[0.34, 0.12], [0.24, 0.45], [0.10, 0.80], [-0.06, 0.97]] as const).map(([h, r], j) => { const row: number[] = []; for (let i = 0; i <= N; i++) { const a = ((i % N) / N) * TAU, w = r * R * (j === 3 ? wave(a, 0) : 1), y = (h + droop(a) * (j / 3) * (1 - h) * (1 - h)) * H, x = at.x + Math.sin(a) * w + lean[0] * y, z = at.z + Math.cos(a) * w + lean[1] * y; row.push(skin.corner(x, at.y + y, z, lerp3(GILL, deep, 0.10 + (3 - j) * 0.14, (0.66 + 0.11 * j) * (i % 2 ? 0.78 : 1.05)), i, r * R, 0, 0, 0, layerOf('bone'), light(x, at.y + y, z))); } return row; });
  for (let j = 1; j < 4; j++) for (let i = 0; i < N; i++) skin.square(under[j - 1]![i]!, under[j - 1]![i + 1]!, under[j]![i + 1]!, under[j]![i]!);
}

export function house(skin: Skin, green: Skin, h: giants.Hut, k: number, fine: boolean, light: Light): void {
  const at: Stand = h, r = h.r, N = fine ? 30 : 12, high = 2.75 + 0.22 * r, lean: [number, number] = h.leans ? [-Math.sin(h.door) * 0.05, -Math.cos(h.door) * 0.05] : [0.03 * Math.sin(k), 0.03 * Math.cos(k * 2)], bark = layerOf('bark');
  const lump = (a: number, j: number): number => 1 + 0.05 * Math.sin(a * 3 + k) + 0.035 * Math.sin(a * 7 + k * 3) + (0.05 - 0.004 * j) * Math.abs(Math.sin(a * 8 + 0.35 * j + k)), wall = (a: number, y: number): number => { const t = clamp01(y / high); return r * (0.97 + 0.22 * (1 - t) ** 3 + 0.16 * t * t); };
  turned(skin, at, [-0.6, 0, 0.35, 0.9, 1.6, 2.3, high, high + 0.5].map((y) => [y, wall(0, y)]), N, (a, j, y) => { const rib = Math.abs(Math.sin(a * 8 + 0.35 * j + k)); return lerp3(lerp3(BARK_DEEP, lerp3(BARK, BARK_PALE, patches(a * 2, y + k) * 0.7), 0.25 + 0.75 * rib), MOSS, clamp01((1 - smooth(0.1, 1.1, y)) * (0.4 + patches(a * 4 + k, y * 2)) + smooth(0.62, 0.9, patches(a * 2.3 + k * 3, y * 0.6)) * 0.6) * 0.8, 0.95); }, lump, bark, 0.5, light, lean);
  cap(skin, { x: h.x + lean[0] * high, y: h.y + high - 0.30, z: h.z + lean[1] * high }, r * 1.55 + 0.3, r * 1.12 + 1.0, k, fine ? N + 14 : 14, light, h.leans ? [-Math.sin(h.door) * 0.30, -Math.cos(h.door) * 0.30] : [0.12 * Math.sin(k * 3), 0.12 * Math.cos(k * 3)]);
  if (h.leans && fine) cap(skin, { x: h.x - Math.sin(h.door + 0.5) * r * 0.75, y: h.y + high + r * 1.05 + 0.4, z: h.z - Math.cos(h.door + 0.5) * r * 0.75 }, r * 0.95, r * 0.8 + 0.4, k, 26, light);
  // Door and windows sit on the ribs, a hand's breadth out.
  const face = (a: number, y: number): number => wall(a, y) * lump(a, 3) + 0.06; opening(skin, at, h.door, face(h.door, 1.0), 1.28, 0.62, 1.28, 0, WOOD, light); opening(skin, at, h.door, face(h.door, 1.4) + 0.05, 1.45, 0.17, 0, LIT, GLASS, light);
  for (const q of h.leans ? [-0.95, 0.95] : [-1.15, 1.15, 2.6]) { const a = h.door + q, o = face(a, 1.6), R = 0.36 + 0.10 * dice(k * 3 + q); opening(skin, at, a, o, 1.72, R, 0, LIT, GLASS, light); if (fine) { bar(skin, at, a, o, 1.72, R, true); bar(skin, at, a, o, 1.72, R, false); } }
  // What grows at the foot of a wall, and a few small ones of the roof's kind.
  if (!fine) return;   for (let j = 0; j < 12; j++) { const a = h.door + 0.75 + (j / 12) * 4.9 + 0.2 * dice(j + k * 5), o = r * 1.22 + 0.25 + 0.5 * dice(j * 3 + k); if (j % 3 === 0) cap(skin, { x: h.x + Math.sin(a) * o, y: h.y + 0.12 + 0.25 * dice(j), z: h.z + Math.cos(a) * o }, 0.16 + 0.22 * dice(j * 7 + k), 0.14 + 0.12 * dice(j), k + j, 7, light); else fern(green, h.x + Math.sin(a) * o, h.y - 0.05, h.z + Math.cos(a) * o, 0.6 + 0.5 * dice(j * 5 + k), j * 3 + k, light); }
}
const FERN = tone('#3f7434'), FERN_TIP = tone('#a9cf57');
/** Fronds that go up and over to all sides. */
export function fern(green: Skin, x: number, y: number, z: number, long: number, k: number, light: Light): void {
  const card = cardOf('frond'), n = 5 + Math.floor(dice(k) * 3), l = light(x, y + 0.4, z), own = 0.85 + 0.3 * dice(k * 3.3);
  for (let q = 0; q < n; q++) { const a = (q / n) * TAU + dice(k + q * 7) * 0.6, ux = Math.sin(a), uz = Math.cos(a), L = long * (0.8 + 0.4 * dice(k * 5 + q)), w = L * 0.30, rows = ([[0, 0.02], [0.42, 0.52], [0.98, 0.62]] as const).map(([o, h], j) => [-1, 1].map((e) => { const i = green.corner(x + ux * o * L + uz * e * w, y + h * L, z + uz * o * L - ux * e * w, lerp3(FERN, FERN_TIP, j * 0.42, own), (e + 1) / 2, 1 - j / 2, 0, 0, 0, 0, l, 0, 0.04 * j); green.picture(i, card, null); return i; })); for (let j = 1; j < 3; j++) green.square(rows[j - 1]![0]!, rows[j - 1]![1]!, rows[j]![1]!, rows[j]![0]!); }
}

/** A plant out of two or three pictures that stand across each other. */
export function stand(green: Skin, card: number, x: number, y: number, z: number, wide: number, high: number, turn: number, low: Tone, top: Tone, bloom: Tone | null, light: Light, planes = 2, sway = 0.05): void {
  const l = light(x, y + 0.4, z); for (let q = 0; q < planes; q++) { const a = turn + (q / planes) * Math.PI, sx = Math.cos(a) * wide * 0.5, sz = -Math.sin(a) * wide * 0.5, lx = Math.sin(a) * high * 0.18, lz = Math.cos(a) * high * 0.18, c = ([[-1, 0], [1, 0], [1, 1], [-1, 1]] as const).map(([u, v]) => { const i = green.corner(x + sx * u + lx * v, y + v * high, z + sz * u + lz * v, v ? top : low, (u + 1) / 2, 1 - v, 0, 0, 0, 0, l, 0, sway * v); green.picture(i, card, bloom); return i; }); green.square(c[0]!, c[1]!, c[2]!, c[3]!); }
}

/** Three seats and a table where one sees furthest: small ones of the roof's kind, worn smooth. */
export function tableOf(skin: Skin, x: number, y: number, z: number, light: Light): void {
  const seat = (px: number, pz: number, r: number, h: number, k: number): void => { turned(skin, { x: px, y, z: pz }, [[-0.1, r * 0.55], [h * 0.4, r * 0.36], [h, r * 0.5]], 10, () => BARK_PALE, () => 1, layerOf('bone'), 0, light); cap(skin, { x: px, y: y + h - 0.12, z: pz }, r, 0.24, k, 14, light); };
  seat(x, z, 0.85, 0.74, 1); seat(x + 1.25, z + 0.5, 0.42, 0.42, 0); seat(x - 0.35, z + 1.35, 0.40, 0.44, 4); seat(x + 0.2, z - 1.4, 0.44, 0.40, 2); void mix;
}
