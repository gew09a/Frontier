import { mulberry32 } from '@frontier/shared';
import { blade, block, cloth, clothCol, clothRow, dome, fin, finely, isBladeEdge, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { chain, toGrip, type Body } from '../../characters/body.ts';
import { folk } from '../../characters/bodies/npcs.ts';
import { fringe, necklace } from '../../characters/bodies/peoples/kit.ts';
import { horn } from '../../characters/parts.ts';
import type { Hues } from './hues.ts';

/** What the Vhar put on: hides, bone, hair and paint. Every piece by itself; who wears what stands in vhar.ts and lords.ts. */

/** Small, and there are many of them: nobody counts the sides of a tooth. */
const rough = (make: () => Poly): Poly => finely('plain', make);
export const flat = (c: string, v = 0.05): Paint => ({ c, v, line: 0, top: 0 });
const mottled = (a: string, c: string, v = 0.09): Paint => ({ c: (f) => (f.g % 5 === 2 ? c : a), v, top: 0.1 });
export const hideOf = (H: Hues): Paint => mottled(H.hide, H.dark), darkOf = (H: Hues): Paint => ({ c: H.dark, v: 0.09, top: 0.08 }), lightOf = (H: Hues): Paint => mottled(H.light, H.hide), boneOf = (H: Hues): Paint => ({ c: (f) => (f.g % 5 === 1 ? H.shade : H.bone), v: 0.07, top: 0.14 }), ironOf = (H: Hues): Paint => ({ c: H.iron, v: 0.1, top: 0.26 }), furOf = (H: Hues): Paint => ({ c: (f) => (f.g % 4 === 0 ? H.furDark : H.fur), v: 0.12, top: 0.12 });
export const WOOD: Paint = { c: (f) => (f.g % 6 === 1 ? '#6d543c' : '#58432f'), v: 0.1 };

export interface Cut { tunic?: string; legs?: string; bare?: boolean; long?: number; belly?: number; beard?: string; hair?: string; bald?: boolean; paint?: 0 | 1 | 2 }
/** The body as everybody has it, and what lies on the skin: grease, soot, ochre. */
export function person(b: Body, H: Hues, o: Cut = {}): void {
  const hair = o.hair ?? H.hair, tunic = o.tunic ?? H.hide;
  folk(b, { tunic, trim: H.dark, sleeve: o.bare === false ? tunic : H.skin, legs: o.legs ?? H.dark, skin: H.skin, hair, boots: H.dark, long: o.long ?? 0.26, belly: o.belly ?? 0, bareHead: o.bald, white: H.eye, ...(o.beard ? { beard: o.beard } : {}) });
  b.part('hips', xf(block(0.085, 0.085, 0.05, { bev: 0.012 }), { p: [0, 0.09, 0.165 + (o.belly ?? 0) * 1.3], r: [0, 0, 0.785] }), boneOf(H));
  if (o.paint) facePaint(b, H, o.paint);
}
/** One stroke of the hand across the eyes; whoever has done something for it has more. */
function facePaint(b: Body, H: Hues, k: 1 | 2): void {
  b.part('head', xf(block(0.268, 0.05, 0.012), { p: [0, 0.196, 0.158] }), flat(H.second === H.paint ? H.dark : k > 1 ? H.second : H.paint));
  if (k > 1) b.part('head', join(...[-1, 0, 1].map((x) => xf(block(0.022, 0.1, 0.012), { p: [x * 0.046, 0.055 - Math.abs(x) * 0.006, 0.166 - Math.abs(x) * 0.012], r: [-0.2, x * 0.3, 0] }))), flat(H.paint));
}
/** Rings of paint round bare arms, broad enough to be seen from the next hill. */
export function armPaint(b: Body, H: Hues, sides: 'both' | 'R' = 'both'): void {
  b.sides((_s, n) => { if (sides === 'R' && n === 'L') return; b.part(`arm${n}`, join(...[-0.1, -0.19].map((y) => loft([{ y: y - 0.03, r: 0.092 }, { y: y + 0.03, r: 0.094 }], { n: 8 }))), flat(H.paint)); b.part(`fore${n}`, loft([{ y: -0.2, r: 0.069 }, { y: -0.13, r: 0.073 }], { n: 8 }), flat(H.paint)); });
}

// ── On the head ──
/** Hair nobody has cut since the last war, down to the shoulders. */
export function mane(b: Body, c: string, len = 0.3): void {
  b.part('head', fringe(12, 0.27, [0.135, 0.135], len, 0.06, { from: 1.05, to: 5.23, flare: 0.05, seed: 9, rag: 0.4, z: -0.01 }), { c, v: 0.14 }); b.part('head', loft([{ y: 0.24, rx: 0.168, rz: 0.172, z: -0.012 }, { y: 0.33, rx: 0.14, rz: 0.15, z: -0.02 }, { y: 0.39, rx: 0.05, rz: 0.06, z: -0.03 }], { n: 9 }), { c, v: 0.12 });
}
/** Hide drawn over the skull with a roll of fur round it. */
export function cap(b: Body, H: Hues, o: { fur?: boolean; flaps?: boolean } = {}): void {
  b.part('head', loft([{ y: 0.225, rx: 0.17, rz: 0.18 }, { y: 0.31, rx: 0.165, rz: 0.175 }, { y: 0.4, rx: 0.1, rz: 0.11 }, { y: 0.425, rx: 0.02, rz: 0.03 }], { n: 9 }), hideOf(H));
  if (o.fur !== false) b.part('head', roll(11, 0.235, 0.17, 0.178, 0.045), furOf(H));
  if (o.flaps) b.part('head', join(...[-1, 1].map((s) => xf(block(0.03, 0.17, 0.12, { bev: 0.01, tz: 0.8 }), { p: [s * 0.163, 0.13, -0.01], r: [0, 0, s * 0.08] }))), hideOf(H));
}
export const roll = (n: number, y: number, rx: number, rz: number, r: number, seed = 3): Poly => { const g = mulberry32(seed); return join(...Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return xf(rock(g, r * (0.9 + g() * 0.3), { detail: 0, cuts: 0, rough: 0.14 }), { p: [Math.sin(a) * rx, y + (i % 2 ? 0.012 : -0.012), Math.cos(a) * rz], r: [g() * 3, g() * 3, 0] }); })); };
/** Two of a kind, from the temples. `up`: how far they reach, `out`: how wide. */
export const horns = (up: number, out: number, r = 0.05, fore = 0.08): Poly => join(...[-1, 1].map((s) => horn([[s * 0.13, 0.27, 0], [s * (0.15 + out * 0.6), 0.29, 0.02], [s * (0.15 + out), 0.3 + up * 0.45, fore * 0.6], [s * (0.15 + out * 0.86), 0.3 + up, fore]], r, 6)));
export const hornPaint = (H: Hues): Paint => ({ c: (f) => (f.y > 0.44 ? H.bone : f.g % 7 === 3 ? H.dark : H.shade), v: 0.08, top: 0.2 });
/** Antlers of something that was hard to catch. */
export const antlers = (up: number, out: number): Poly => join(...[-1, 1].flatMap((s) => { const at = (x: number, y: number, z: number): V3 => [s * (0.09 + out * x), 0.34 + up * y, z]; return [tube([at(0, 0, 0), at(0.4, 0.16, -0.06), at(0.86, 0.5, -0.06), at(1, 0.8, 0.02), at(0.82, 1, 0.1)], [0.036, 0.034, 0.03, 0.022, 0.004], 6), horn([at(0.2, 0.08, -0.02), at(0.26, 0.24, 0.1), at(0.16, 0.38, 0.18)], 0.026, 5), horn([at(0.7, 0.4, -0.06), at(0.64, 0.62, -0.12), at(0.5, 0.78, -0.16)], 0.026, 5), horn([at(0.95, 0.64, -0.02), at(1.2, 0.74, 0.02), at(1.3, 0.92, 0.05)], 0.024, 5)]; }));
/** A beast's skull worn low over the brow: one looks out under its teeth. */
export function skullCap(b: Body, H: Hues, s = 1): void {
  b.part('head', xf(loft([{ y: 0.17, rx: 0.052, rz: 0.05, z: 0.27, sq: 0.3 }, { y: 0.22, rx: 0.07, rz: 0.08, z: 0.235, sq: 0.3 }, { y: 0.29, rx: 0.15, rz: 0.145, z: 0.1, sq: 0.2 }, { y: 0.37, rx: 0.165, rz: 0.17, z: 0.02 }, { y: 0.43, rx: 0.1, rz: 0.11, z: -0.01 }], { n: 9 }), { s: [s, 1, s] }), boneOf(H));
  b.part('head', join(...[-1, 1].map((k) => xf(rock(mulberry32(4), 0.038, { detail: 0, cuts: 0, squash: [0.6, 1, 1] }), { p: [k * 0.124 * s, 0.305, 0.16 * s] }))), flat('#1d1714', 0));
}
/** Helmet of boiled hide with cheeks, and iron where a blow comes from above. */
export function helmet(b: Body, H: Hues, o: { face?: boolean; c?: Paint } = {}): void {
  const c = o.c ?? darkOf(H);
  b.part('head', loft([{ y: 0.215, rx: 0.178, rz: 0.19 }, { y: 0.3, rx: 0.172, rz: 0.184 }, { y: 0.39, rx: 0.12, rz: 0.13 }, { y: 0.43, rx: 0.03, rz: 0.04 }], { n: 10 }), c);
  b.part('head', loft([{ y: 0.21, rx: 0.186, rz: 0.198 }, { y: 0.25, rx: 0.184, rz: 0.196 }], { n: 10 }), boneOf(H));
  b.part('head', join(...[-1, 1].map((s) => xf(block(0.03, 0.2, 0.13, { bev: 0.012, tz: 0.7 }), { p: [s * 0.162, 0.125, 0.045], r: [0, s * 0.18, s * 0.06] }))), c);
  // A plate of bone before the face: two holes, and nothing one could talk to.
  if (o.face) { b.part('head', xf(dome([[0, -0.17], [0.085, -0.11], [0.125, 0.02], [0.13, 0.12], [-0.13, 0.12], [-0.125, 0.02], [-0.085, -0.11]], [{ s: 0.98, z: 0 }, { s: 1, z: 0.028 }, { s: 0.6, z: 0.062 }], 0.02), { p: [0, 0.13, 0.155] }), boneOf(H)); b.part('head', join(...[-1, 1].map((s) => xf(block(0.066, 0.026, 0.02), { p: [s * 0.058, 0.185, 0.212], r: [0, s * 0.35, s * 0.18] }))), flat('#120e0c', 0)); b.part('head', join(...[-0.045, 0, 0.045].map((x) => xf(block(0.014, 0.1, 0.012), { p: [x, 0.055, 0.21 - Math.abs(x) * 0.2], r: [-0.12, 0, 0] }))), flat(H.paint)); }
}
/** Horsehair along the crown, from the brow to the nape, bound so tight that it stands: what one sees of a spearman over a hedge. */
export function crest(b: Body, c: string, tip: string, h = 0.26): void {
  const n = 11, at = (i: number, r: number, back = 0): V3 => { const a = 0.95 - (i / (n - 1)) * 2.5; return [0, 0.225 + Math.cos(a) * r, Math.sin(a) * r - back]; };
  b.part('head', fin(Array.from({ length: n }, (_, i) => at(i, 0.175)), Array.from({ length: n }, (_, i) => at(i, 0.175 + h * (0.72 + 0.28 * Math.sin((i / (n - 1)) * Math.PI)) - (i % 2) * 0.03, 0.05)), 0.036, 0.022), { c: (f) => (Math.hypot(f.y - 0.225, f.z + 0.03) > 0.17 + h * 0.42 ? tip : c), v: 0.12 });
}
/** Tusks set upright round the brow like the stakes of the wall he comes from: only those who eat before the others may wear them. */
export function stakes(b: Body, H: Hues, n = 7, h = 0.34): void {
  b.part('head', rough(() => join(...Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * 2 - 1, a = u * 1.5, s = Math.sin(a), k = Math.cos(a), l = h * (1 - Math.abs(u) * 0.42); return tube([[s * 0.17, 0.25, k * 0.17], [s * 0.19, 0.25 + l * 0.5, k * 0.18], [s * 0.18, 0.25 + l, k * 0.15]], [0.042, 0.038, 0.004], 5); }))), { c: (f) => (f.y < 0.33 ? H.shade : H.bone), v: 0.07, top: 0.1 });
  b.part('head', loft([{ y: 0.235, rx: 0.2, rz: 0.21 }, { y: 0.3, rx: 0.202, rz: 0.212 }], { n: 11 }), ironOf(H));
}
/** The whole face of a wolf over one's own, ears up, and the rest of him down the back. */
export function wolfHood(b: Body, H: Hues): void {
  const fur: Paint = { c: (f) => (Math.abs(f.x) < 0.045 && f.ny > -0.2 ? H.furDark : H.fur), v: 0.12, top: 0.12 };
  b.part('head', loft([{ y: 0.02, rx: 0.17, rz: 0.15, z: -0.06, open: 0.3 }, { y: 0.16, rx: 0.185, rz: 0.19, z: -0.02, open: 0.5 }, { y: 0.27, rx: 0.18, rz: 0.2, open: 0.42 }, { y: 0.37, rx: 0.12, rz: 0.15, z: 0.0, open: 0.12 }, { y: 0.41, rx: 0.03, rz: 0.05, z: -0.02, open: 0.03 }], { n: 10, arc: [0.8, 5.48], thick: 0.026 }), fur);
  b.part('head', xf(loft([{ y: -0.04, rx: 0.115, rz: 0.075 }, { y: 0.1, rx: 0.07, rz: 0.05 }, { y: 0.2, rx: 0.045, rz: 0.034 }], { n: 7 }), { p: [0, 0.36, 0.09], r: [1.75, 0, 0] }), fur); b.part('head', xf(rock(mulberry32(2), 0.03, { detail: 0, cuts: 0 }), { p: [0, 0.325, 0.295] }), flat('#1a1513', 0));
  b.part('head', join(...[-1, 1].map((s) => xf(loft([{ y: -0.02, rx: 0.058, rz: 0.03 }, { y: 0.08, rx: 0.046, rz: 0.022 }, { y: 0.2, r: 0.004 }], { n: 5 }), { p: [s * 0.105, 0.38, 0.0], r: [-0.1, s * 0.3, -s * 0.3], s: 1.3 }))), { c: H.furDark, v: 0.1 });
  b.part('head', join(...[-1, 1].flatMap((s) => [0, 1].map((i) => horn([[s * (0.05 - i * 0.012), 0.3, 0.2 + i * 0.06], [s * (0.052 - i * 0.012), 0.27, 0.205 + i * 0.06], [s * (0.046 - i * 0.012), 0.24, 0.2 + i * 0.06]], 0.012, 4)))), { c: H.bone, v: 0.04 });
}

// ── On the shoulders and down the back ──
/** Locks of fur round the neck, over the shoulders. */
export const mantle = (b: Body, paint: Paint, o: { n?: number; len?: number; r?: number; y?: number; w?: number; seed?: number } = {}): void => { const k = o.r ?? 1, n = Math.round((o.n ?? 15) * 0.72); b.part('chest', loft([{ y: 0.13, rx: 0.3 * k, rz: 0.225 * k }, { y: 0.24, rx: 0.26 * k, rz: 0.2 * k }, { y: 0.33, rx: 0.14, rz: 0.14 }], { n: 11 }), paint); b.part('chest', fringe(n, o.y ?? 0.23, [0.25 * k, 0.185 * k], o.len ?? 0.2, (o.w ?? 0.062) * 1.22, { flare: 0.11, seed: o.seed ?? 5, rag: 0.6 }), paint); };
/** A hide on the back as it came off the beast: a dark line down the spine, its feet at the corners. */
export function pelt(b: Body, H: Hues, o: { len?: number; w?: number; c?: string; stripe?: string; /** Cut straight: a cloak, no beast. */ plain?: boolean; sign?: boolean } = {}): void {
  const len = o.len ?? 0.8, w = o.w ?? 0.62, cols = 6, w0 = Math.min(0.46, w * 0.75), bones = chain([b.bone('cape0'), b.bone('cape1')], [0.42, 0.44]), c = o.c ?? H.fur, mid = o.stripe ?? H.furDark;
  b.part('cape0', xf(cloth({ w0, w1: w, len, cols, rows: 6, thick: 0.03, curl: 0.15, hem: (u) => 0.08 * Math.sin(u * 7 + 1) - (o.plain ? 0 : 0.17 * Math.max(0, 1 - Math.abs(Math.abs(u) - 0.86) * 7)) }), { r: [0, Math.PI, 0] }), { c: (f) => { const k = clothCol(f.g, cols); return k === 2 || k === 3 ? mid : clothRow(f.g, cols) >= 5 ? mid : c; }, v: 0.12, top: 0.06 }, bones);
  if (o.sign) b.part('cape0', xf(warp(xf(sign(H, 0.44 * Math.min(1, w / 0.8)), { p: [0, -len * 0.6, 0.012] }), (x, y, z) => [x, y, z - 0.15 * ((2 * x) / w) ** 2 * (0.35 - (0.65 * y) / len)]), { r: [0, Math.PI, 0] }), flat(H.paint), bones);
}
/** What their shields and cloaks say. Flat, its face to +z, about `s` high. */
export const sign = (H: Hues, s: number): Poly => xf(H.sign === 'claws' ? join(...[-1, 0, 1].map((i) => xf(block(0.14, 1.02 - Math.abs(i) * 0.16, 0.02), { p: [i * 0.27, 0, 0], r: [0, 0, -0.3] }))) : H.sign === 'bars' ? join(...[-1, 0, 1].map((i) => xf(block(0.92 - Math.abs(i) * 0.2, 0.16, 0.02), { p: [0, i * 0.31, 0] }))) : join(...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; return xf(block(0.32, 0.13, 0.02), { p: [Math.sin(a) * 0.42, Math.cos(a) * 0.42, 0], r: [0, 0, -a] }); }), xf(block(0.26, 0.26, 0.02), { r: [0, 0, 0.785] })), { s });
/** Hide stiff as a board on one shoulder or both, and tusks where somebody might lay a hand on it. */
export function shoulder(b: Body, H: Hues, on: 'L' | 'R' | 'both', o: { tusks?: number; s?: number; paint?: Paint } = {}): void {
  b.sides((s, n) => {
    if (on !== 'both' && on !== n) return;
    const k = o.s ?? 1, t = o.tusks ?? 2;
    b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.15, rx: 0.135, rz: 0.155, sq: 0.3 }, { y: -0.03, rx: 0.145, rz: 0.165, sq: 0.3 }, { y: 0.07, rx: 0.09, rz: 0.11 }], { n: 8 }), { p: [0.035, 0.02, 0], r: [0, 0, -0.35], s: k })), o.paint ?? hideOf(H));
    b.part(`pad${n}`, b.mir(s, xf(loft([{ y: -0.16, rx: 0.142, rz: 0.162, sq: 0.3 }, { y: -0.125, rx: 0.145, rz: 0.165, sq: 0.3 }], { n: 8 }), { p: [0.035, 0.02, 0], r: [0, 0, -0.35], s: k })), flat(H.paint));
    if (t) b.part(`pad${n}`, b.mir(s, join(...Array.from({ length: t }, (_, i) => { const z = t === 1 ? 0 : (i / (t - 1) - 0.5) * 0.17; return horn([[0.08 * k, 0.05 * k, z], [0.19 * k, 0.12 * k, z * 1.3], [0.23 * k, 0.29 * k, z * 1.5]], 0.04 * k, 5); }))), boneOf(H));
  });
}
/** The skull of an ox; looks along +z, `s` is the width of the brow. */
export function ox(at: V3, s: number, o: { yaw?: number; tilt?: number; horn?: number } = {}): { bone: Poly; dark: Poly } {
  const to = (p: Poly): Poly => xf(p, { s, p: at, r: [o.tilt ?? 0.15, o.yaw ?? 0, 0] }), h = o.horn ?? 1;
  return finely(s < 0.25 ? 'plain' : 'body', () => ({
    bone: to(join(loft([{ y: -0.95, rx: 0.17, rz: 0.13, z: 0.2 }, { y: -0.72, rx: 0.24, rz: 0.2, z: 0.17 }, { y: -0.3, rx: 0.25, rz: 0.25, z: 0.1 }, { y: 0.02, rx: 0.45, rz: 0.32, z: 0 }, { y: 0.28, rx: 0.36, rz: 0.24, z: -0.06 }], { n: 7 }), ...[-1, 1].map((q) => horn([[q * 0.34, 0.14, 0], [q * (0.4 + 0.5 * h), 0.2, 0.06], [q * (0.4 + 0.95 * h), 0.42 * h + 0.1, 0.12], [q * (0.4 + 0.9 * h), 0.95 * h, 0.1]], 0.15, s < 0.25 ? 4 : 5)))),
    dark: to(join(...[-1, 1].map((q) => xf(rock(mulberry32(3), 0.12, { detail: 0, cuts: 0, squash: [1, 0.8, 0.6] }), { p: [q * 0.26, -0.1, 0.27] })))),
  }));
}
export const oxOn = (b: Body, bone: string, H: Hues, at: V3, s: number, o: Parameters<typeof ox>[2] = {}): void => { const q = ox(at, s, o); b.part(bone, q.bone, boneOf(H)); b.part(bone, q.dark, flat('#1d1714', 0)); };

// ── On the chest, at the belt, on arms and legs ──
/** The sign of the country between the shoulder blades: whoever runs behind him knows whom he follows, and whoever comes upon him from behind as well. */
export const backSign = (b: Body, H: Hues, s = 0.3, z = -0.196): void => { b.part('chest', xf(sign(H, s), { p: [0, 0.09, z], r: [-0.06, Math.PI, 0] }), flat(H.paint)); };
/** Boiled hide, laced in front. */
export const jerkin = (b: Body, paint: Paint, g = 0): void => { b.part('chest', loft([{ y: -0.05, rx: 0.222 + g, rz: 0.178 + g }, { y: 0.11, rx: 0.256 + g, rz: 0.198 + g, z: 0.01 }, { y: 0.24, rx: 0.226 + g, rz: 0.168 + g }, { y: 0.3, rx: 0.14, rz: 0.13 }], { n: 10 }), paint); };
/** Rows of bone sewn on it, each overlapping the one below. */
export function boneRows(b: Body, H: Hues, o: { rows?: number; g?: number; a?: string; c?: string } = {}): void {
  const g = o.g ?? 0, a = o.a ?? H.bone, c = o.c ?? H.shade, row = (y: number, rx: number, rz: number, n: number, turn: number): Poly => teethRing(n, y, 0.085, 0.03, rx + g, rz + g, 0.02, turn);
  const list = [[0.02, 0.232, 0.186], [0.1, 0.252, 0.198], [0.18, 0.246, 0.188]].slice(0, o.rows ?? 3);
  b.part('chest', join(...list.map(([y, x, z], i) => row(y!, x!, z!, 13, i % 2))), { c: (f) => ((Math.floor(f.g / 2) * 7) % 5 < 2 ? c : a), v: 0.07, top: 0.14 });
}
/** A band with its lower edge in points, hanging from `y`. */
function teethRing(n: number, y: number, h: number, tip: number, rx: number, rz: number, out: number, turn = 0): Poly {
  const p = loft([{ y: y - h, rx: rx + out, rz: rz + out, sq: 0.2 }, { y, rx, rz, sq: 0.2 }], { n: n * 2, phase: turn * (Math.PI / n), capTop: false, capBot: false }), v = p.p.slice();
  for (let i = 0; i < n * 2 && i * 3 + 1 < v.length; i += 2) v[i * 3 + 1] = v[i * 3 + 1]! - tip;
  return { ...p, p: v };
}
/** The same round the hips. */
export function boneSkirt(b: Body, H: Hues, o: { a?: string; c?: string; len?: number } = {}): void {
  const a = o.a ?? H.bone, c = o.c ?? H.shade, h = b.bone('hips'), F = b.bone('skirtF'), K = b.bone('skirtB');
  b.part('hips', join(teethRing(12, 0.04, 0.13, 0.04, 0.21, 0.18, 0.04), teethRing(12, -0.06, 0.13 + (o.len ?? 0), 0.05, 0.24, 0.21, 0.05, 1)), { c: (f) => ((Math.floor(f.g / 2) * 7) % 5 < 2 ? c : a), v: 0.07, top: 0.12 }, (_x, y, z) => { const t = Math.min(1, Math.max(0, (0.02 - y) / 0.26)), f = Math.min(1, Math.max(0, 0.5 + z * 3.2)); return [[h, 1 - t], [F, t * f], [K, t * (1 - f)]]; });
}
export const teeth = (b: Body, H: Hues, n = 8, k = 1): void => { b.part('chest', rough(() => necklace(n, 0.13, 0.024 * k, { x: 0.17, y: 0.25, z: 0.215, long: 2 })), boneOf(H)); };
/** Strips of hide from the belt, before and behind; `tipped`: dipped in paint. */
export const tipped = (H: Hues, len: number): Paint => ({ ...furOf(H), c: (f) => (f.y < -len * 0.55 ? H.paint : f.g % 4 === 0 ? H.furDark : H.fur) });
export const strips = (b: Body, paint: Paint, o: { n?: number; len?: number; w?: number; /** Under a cloak nobody sees the others, and they would come through. */ front?: boolean } = {}): void => { const len = o.len ?? 0.36, w = o.w ?? 0.05, n = o.n ?? 5; b.part('skirtF', fringe(n, 0.02, [0.2, 0.05], len, w, { from: -1.1, to: 1.1, flare: 0.07, seed: 4 }), paint); if (!o.front) b.part('skirtB', fringe(n, 0.02, [0.2, 0.05], len + 0.04, w, { from: 2.04, to: 4.24, flare: 0.07, seed: 6 }), paint); };
/** Hide wound round the shins. */
export const wraps = (b: Body, c: string, n = 3): void => b.sides((_s, k) => b.part(`shin${k}`, join(...Array.from({ length: n }, (_, i) => loft([{ y: -0.27 + i * 0.09, r: 0.1, tx: i % 2 ? 0.3 : -0.3 }, { y: -0.225 + i * 0.09, r: 0.102, tx: i % 2 ? 0.3 : -0.3 }], { n: 7 }))), { c, v: 0.1 }));
export const greaves = (b: Body, paint: Paint): void => b.sides((_s, n) => b.part(`shin${n}`, loft([{ y: -0.28, rx: 0.09, rz: 0.094, z: 0.01 }, { y: -0.1, rx: 0.108, rz: 0.112, z: 0.012 }, { y: 0.05, rx: 0.09, rz: 0.12, z: 0.03 }], { n: 8 }), paint));
export const bracers = (b: Body, paint: Paint, fur?: Paint): void => b.sides((_s, n) => { b.part(`fore${n}`, loft([{ y: -0.25, r: 0.07 }, { y: -0.08, r: 0.086 }], { n: 8 }), paint); if (fur) b.part(`fore${n}`, fringe(8, -0.05, [0.07, 0.07], 0.1, 0.04, { flare: 0.05, seed: 8 }), fur); });
/** One of our kettle hats, on a thong. He is waiting for somebody to ask. */
export const trophyHat = (b: Body, at: V3, r: V3 = [0.2, 0, 1.2]): void => { b.part('hips', xf(loft([{ y: 0, r: 0.15 }, { y: 0.015, r: 0.15 }, { y: 0.035, r: 0.1 }, { y: 0.1, r: 0.07 }, { y: 0.125, r: 0.01 }], { n: 9 }), { p: at, r }), { c: '#98a1a8', v: 0.07, top: 0.24 }); };
export function trophies(b: Body, H: Hues, o: { skulls?: number; hat?: boolean; braids?: boolean } = {}): void {
  for (let i = 0; i < (o.skulls ?? 1); i++) { const a = -1.3 - i * 0.5; oxOn(b, 'hips', H, [Math.sin(a) * 0.23, 0.0, Math.cos(a) * 0.2], 0.085, { yaw: a, horn: 0.5 }); }
  if (o.hat) trophyHat(b, [0.23, -0.02, -0.07]);
  if (o.braids) b.part('hips', join(...[0, 1].map((i) => tube([[0.17 + i * 0.026, 0.07, 0.11 - i * 0.04], [0.2 + i * 0.03, -0.08, 0.13 - i * 0.045], [0.2 + i * 0.03, -0.24 + i * 0.03, 0.12 - i * 0.045]], [0.02, 0.024, 0.006], 4))), { c: (f: Facet) => (f.g % 3 ? '#8a6238' : '#c9a35c'), v: 0.12 });
}

// ── In the hands ──
export const grip = (b: Body, bone: string, p: Poly, paint: Paint): void => b.part(bone, toGrip(p), paint);
const tassel = (y: number, len: number, r = 0.03, n = 7): Poly => xf(fringe(n, 0, [r, r], len, 0.034, { flare: 0.06, seed: 3 }), { p: [0, y, 0] });
/** Longer than he is, a leaf of iron between two tusks, hair under it so that nothing runs down the shaft. */
export function spear(b: Body, H: Hues, k: 0 | 1 | 2): void {
  grip(b, 'handR', tube([[0, -0.9, 0], [0.01, 0, 0], [0, 1.22, 0]], [0.021, 0.026, 0.022], 6), WOOD);
  grip(b, 'handR', loft([{ y: 1.18, rx: 0.034, rz: 0.028 }, { y: 1.28, rx: 0.036, rz: 0.02 }, { y: 1.37, rx: 0.082, rz: 0.02 }, { y: 1.48, rx: 0.06, rz: 0.016 }, { y: 1.72, r: 0.003 }], { n: 4 }), { c: H.edge, v: 0.08, top: 0.2 });
  grip(b, 'handR', tassel(1.2, 0.26 + k * 0.04), { c: H.paint, v: 0.12 });
  if (k > 0) grip(b, 'handR', join(...[-1, 1].map((s) => horn([[s * 0.02, 1.2, 0], [s * 0.1, 1.24, 0], [s * 0.13, 1.36, 0]], 0.028, 4))), boneOf(H));
}
export function hatchet(b: Body, H: Hues, bone = 'handR', s = 1): void {
  grip(b, bone, xf(tube([[0, -0.14, 0], [0.012, 0.2, 0], [0, 0.52, 0]], [0.02, 0.022, 0.02], 6), { s }), WOOD);
  grip(b, bone, xf(blade([{ y: 0.3, l: 0.2, r: -0.13, t: 0.004, b: 0.03 }, { y: 0.37, l: 0.2, r: 0.02, t: 0.018, b: 0.05 }, { y: 0.45, l: 0.19, r: 0.035, t: 0.02, b: 0.05 }, { y: 0.52, l: 0.15, r: 0.02, t: 0.012, b: 0.04 }]), { s }), { c: (f) => (isBladeEdge(f.g) && f.x < -0.05 ? H.edge : H.iron), v: 0.1, top: 0.16 });
}
/** Two hands, one head, and the back of it is a tusk. */
export function greatAxe(b: Body, H: Hues, o: { s?: number; twin?: boolean; tuft?: boolean } = {}): void {
  const s = o.s ?? 1, side = (k: 1 | -1): Poly => xf(blade([{ y: 0.52, l: 0.34, r: -0.24, t: 0.004, b: 0.05 }, { y: 0.7, l: 0.4, r: -0.06, t: 0.018, b: 0.1 }, { y: 0.84, l: 0.42, r: 0.04, t: 0.03, b: 0.11 }, { y: 0.98, l: 0.38, r: -0.02, t: 0.024, b: 0.1 }, { y: 1.12, l: 0.26, r: -0.15, t: 0.004, b: 0.05 }]), { s: [k, 1, k] });
  grip(b, 'handR', xf(tube([[0, -0.62, 0], [0.01, 0, 0], [-0.01, 0.6, 0], [0, 1.14, 0]], [0.024, 0.029, 0.029, 0.026], 6), { s }), WOOD);
  grip(b, 'handR', xf(o.twin ? join(side(1), side(-1)) : side(1), { s }), { c: (f) => (isBladeEdge(f.g) && Math.abs(f.x) > 0.2 * s ? H.edge : H.iron), v: 0.1, top: 0.16 });
  if (!o.twin) grip(b, 'handR', xf(horn([[0.02, 0.86, 0], [0.16, 0.9, 0], [0.27, 0.82, 0]], 0.045, 5), { s }), boneOf(H));
  grip(b, 'handR', xf(join(...[0.5, 0.56, 1.1].map((y) => loft([{ y: y - 0.02, r: 0.036 }, { y: y + 0.02, r: 0.036 }], { n: 6 }))), { s }), { c: H.rag, v: 0.1 });
  if (o.tuft !== false) grip(b, 'handR', xf(tassel(0.5, 0.2), { s }), { c: H.paint, v: 0.12 });
}
/** Tall and narrow at the foot; it was the back of an ox. */
const TALL: readonly (readonly [number, number])[] = [[0, -0.68], [0.16, -0.52], [0.27, -0.22], [0.31, 0.14], [0.26, 0.41], [0.11, 0.54], [-0.11, 0.54], [-0.26, 0.41], [-0.31, 0.14], [-0.27, -0.22], [-0.16, -0.52]];
const TOWER: readonly (readonly [number, number])[] = [[-0.24, -0.62], [0.24, -0.62], [0.3, -0.2], [0.3, 0.38], [0.16, 0.54], [-0.16, 0.54], [-0.3, 0.38], [-0.3, -0.2]];
const round = (r: number, n = 10): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 - Math.PI / 2 + Math.PI / n; return [Math.cos(a) * r, Math.sin(a) * r]; });
export function shield(b: Body, H: Hues, kind: 'round' | 'tall' | 'tower', o: { sign?: boolean; half?: boolean; tusks?: boolean; field?: string; mark?: string } = {}): void {
  const line = kind === 'round' ? round(0.29) : kind === 'tall' ? TALL : TOWER, s = kind === 'round' ? 0.4 : 0.56, at: V3 = [0.02, 0, 0.1], n = line.length, field = o.field ?? H.light;
  b.part('handL', xf(dome(line, [{ s: 0.97, z: -0.02 }, { s: 1, z: 0.018 }, { s: 0.88, z: 0.045 }, { s: 0.86, z: 0.042 }], 0.02), { p: at }), { c: (f) => (f.z > 0.13 && Math.hypot(f.x - 0.02, f.y) < 0.24 ? field : f.g < n * 3 ? H.dark : field), v: 0.08, top: 0.08 });
  // Half of it in the colour of the land; from far off it is a flag.
  if (o.half) b.part('handL', xf(dome(line.map(([x, y]): [number, number] => [Math.max(0.0, x) * 0.84, y * 0.84]).filter((p, i, l) => i === 0 || Math.hypot(p[0] - l[i - 1]![0], p[1] - l[i - 1]![1]) > 0.01), [{ s: 1, z: 0 }, { s: 0.99, z: 0.012 }], 0.005), { p: [at[0], at[1], at[2] + 0.044] }), flat(H.paint));
  if (o.sign) b.part('handL', xf(sign(H, s), { p: [at[0], kind === 'round' ? 0 : -0.03, at[2] + 0.055] }), flat(o.mark ?? H.paint));
  if (o.tusks) b.part('handL', join(...[-1, 1].map((k) => horn([[0.02 + k * 0.16, line === TOWER ? 0.5 : 0.44, 0.1], [0.02 + k * 0.22, 0.6, 0.12], [0.02 + k * 0.15, 0.74, 0.12]], 0.036, 5))), boneOf(H));
}
export function knife(b: Body, H: Hues, bone: string, len = 0.6): void {
  grip(b, bone, blade([{ y: 0.05, l: 0.03, r: 0.03, t: 0.016 }, { y: len * 0.35, l: 0.06, r: 0.026, t: 0.016 }, { y: len * 0.78, l: 0.075, r: 0.0, t: 0.012 }, { y: len, l: 0.02, r: 0.03, t: 0.002 }]), { c: (f) => (isBladeEdge(f.g) ? H.edge : H.iron), v: 0.07, top: 0.1 });
  grip(b, bone, join(loft([{ y: -0.13, r: 0.03 }, { y: -0.08, r: 0.02 }, { y: 0.05, r: 0.024 }], { n: 6 }), xf(block(0.12, 0.034, 0.05), { p: [0, 0.055, 0] })), boneOf(H));
}
/** Strap along the grip; the stone rides on a bone of its own. */
export function sling(b: Body, H: Hues): void {
  b.part('handR', join(...[-1, 1].map((s) => tube([[0, 0, 0.02], [s * 0.015, 0, 0.35], [s * 0.05, 0, 0.62]], [0.012, 0.01, 0.02], 4))), { c: H.dark, line: 0.7 }); b.part('stone', rock(mulberry32(6), 0.07, { detail: 0, cuts: 0, rough: 0.1 }), { c: '#8f887c', v: 0.1, top: 0.16 });
}
/** A pole with somebody on top of it who had a longer pole. */
export function staff(b: Body, H: Hues, o: { top?: 'ox' | 'hoop' | 'lamp' | 'branch'; len?: number } = {}): void {
  const L = o.len ?? 1.1, top = o.top ?? 'ox';
  grip(b, 'handR', tube([[0, -0.94, 0], [0.018, -0.2, 0], [-0.016, 0.5, 0], [0, L, 0]], [0.024, 0.03, 0.028, 0.024], 6), WOOD); grip(b, 'handR', join(...[0.3, 0.36, L - 0.12].map((y) => loft([{ y: y - 0.022, r: 0.038 }, { y: y + 0.022, r: 0.038 }], { n: 6 }))), { c: H.paint, v: 0.1 });
  if (top === 'ox') { const q = ox([0, L + 0.12, 0], 0.2, { horn: 0.8, yaw: Math.PI / 2 }); grip(b, 'handR', q.bone, boneOf(H)); grip(b, 'handR', q.dark, flat('#1d1714', 0)); grip(b, 'handR', tassel(L - 0.1, 0.3), { c: H.rag, v: 0.12 }); }
  if (top === 'hoop') { const hoop: V3[] = Array.from({ length: 11 }, (_, i) => { const a = -2.6 + (i / 10) * 5.2; return [Math.sin(a) * 0.17, L + 0.18 + Math.cos(a) * 0.17, 0]; }); grip(b, 'handR', tube(hoop, hoop.map((_, i) => (i % 10 === 0 ? 0.012 : 0.022)), 5), { c: H.shade, v: 0.1 }); grip(b, 'handR', join(...[-0.09, 0, 0.09].map((x, i) => tube([[x, L + 0.3 - Math.abs(x), 0], [x, L + 0.16 - (i % 2) * 0.06, 0], [x, L + 0.08 - (i % 2) * 0.06, 0]], [0.01, 0.026, 0.012], 4))), boneOf(H)); }
  if (top === 'branch') { grip(b, 'handR', join(...[[-0.26, 0.5], [0.2, 0.42], [0.04, 0.6]].map(([x, h]) => horn([[0, L - 0.05, 0], [x! * 0.6, L + h! * 0.4, 0.02], [x!, L + h!, -0.02]], 0.03, 5))), WOOD); const g = mulberry32(12); grip(b, 'handR', join(...[[-0.26, 0.48], [0.2, 0.42], [0.04, 0.58], [-0.12, 0.28]].map(([x, h]) => xf(rock(g, 0.1, { detail: 0, cuts: 0, rough: 0.2, squash: [1.1, 0.8, 1] }), { p: [x!, L + h!, 0], r: [g() * 3, g() * 3, 0] }))), { c: (f) => (f.ny > 0.2 ? '#7d8448' : '#565f36'), v: 0.14 }); }
  if (top === 'lamp') {
    grip(b, 'handR', tube([[0, L - 0.02, 0], [0, L + 0.3, 0], [-0.1, L + 0.4, 0], [-0.2, L + 0.32, 0]], [0.024, 0.022, 0.02, 0.012], 5), WOOD);
    const cage = join(loft([{ y: -0.02, r: 0.07 }, { y: 0.02, r: 0.08 }], { n: 7 }), loft([{ y: 0.2, r: 0.085 }, { y: 0.29, r: 0.02 }], { n: 7 }), ...[0, 1, 2, 3].map((i) => { const a = i * 1.571 + 0.78; return xf(block(0.014, 0.2, 0.014), { p: [Math.sin(a) * 0.07, 0.1, Math.cos(a) * 0.07] }); }));
    grip(b, 'handR', xf(cage, { p: [-0.2, L + 0.02, 0] }), ironOf(H)); grip(b, 'handR', xf(rock(mulberry32(2), 0.055, { detail: 0, cuts: 0, squash: [0.9, 1.4, 0.9] }), { p: [-0.2, L + 0.12, 0] }), { c: '#ffb14a', glow: 1, line: 0, v: 0 });
  }
}
/** Half a tree with stones driven into it. */
export function club(b: Body, H: Hues, o: { s?: number; head?: 'ox' | 'stone' | 'iron' } = {}): void {
  const s = o.s ?? 1, r = mulberry32(9), at = (p: Poly): Poly => xf(p, { s });
  grip(b, 'handR', at(tube([[0, -0.58, 0], [0.012, 0.1, 0], [-0.02, 0.62, 0], [0.01, 1.1, 0]], [0.04, 0.046, 0.075, 0.13], 7)), WOOD); grip(b, 'handR', at(join(...[0.36, 0.44, 0.52].map((y) => loft([{ y: y - 0.025, r: 0.078 }, { y: y + 0.025, r: 0.08 }], { n: 7 })))), { c: H.rag, v: 0.1 });
  if (o.head === 'stone') { grip(b, 'handR', at(xf(rock(r, 0.34, { detail: 1, cuts: 5, rough: 0.08, squash: [1.25, 0.85, 0.95] }), { p: [0, 1.02, 0] })), { c: (f) => (f.ny > 0.6 ? '#a39c8f' : '#7d776f'), v: 0.12, top: 0.2 }); grip(b, 'handR', at(join(...[-0.12, 0.12].map((x) => xf(loft([{ y: -0.03, r: 0.33 }, { y: 0.03, r: 0.33 }], { n: 10 }), { p: [x * 1.2, 1.02, 0], r: [0, 0, 1.57] })))), { c: H.dark, v: 0.1 }); return; }
  grip(b, 'handR', at(xf(loft([{ y: 0, r: 0.13 }, { y: 0.2, r: 0.2 }, { y: 0.44, r: 0.19 }, { y: 0.52, r: 0.1 }], { n: 9 }), { p: [0, 0.78, 0] })), WOOD);
  grip(b, 'handR', at(join(...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, y = 0.92 + (i % 3) * 0.12; return horn([[Math.sin(a) * 0.17, y, Math.cos(a) * 0.17], [Math.sin(a) * 0.27, y + 0.02, Math.cos(a) * 0.27], [Math.sin(a) * 0.35, y + 0.07, Math.cos(a) * 0.35]], 0.036, 4); }))), o.head === 'iron' ? ironOf(H) : boneOf(H));
}
