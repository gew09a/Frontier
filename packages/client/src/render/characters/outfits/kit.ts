import { mulberry32 } from '@frontier/shared';
import { block, cloth, clothRow, dome, fin, join, loft, rock, tube, warp, xf, type Facet, type Paint, type Poly, type Ring, type V3, type WeightFn } from '../../materials/geo/index.ts';
import { chain } from '../body.ts';
import { capeLink, type Frame } from './frames.ts';
import type { Tailor } from './types.ts';

/**
 * What garments are made of. Everything is drawn in the proportions of the piece's home body
 * (`b.home`), grown outward by `g`: a shirt by 0.005, a gambeson by 0.03, a breastplate by 0.045.
 */

const N = 11;
/** Seat and hips, up to the belt. */
export const hipsForm = (f: Frame, g = 0, o: { low?: number; n?: number; sq?: number } = {}): Poly => {
  const [x, z] = f.hip, sq = o.sq ?? 0.22;
  return loft([{ y: -(o.low ?? 0.17), rx: x * 0.6 + g, rz: z * 0.74 + g, sq }, { y: -0.05, rx: x + g, rz: z + g, sq }, { y: 0.13, rx: f.waist[0] + g, rz: f.waist[1] + g, sq: sq * 0.8 }], { n: o.n ?? N });
};
/** From the belt to the lowest rib. */
export const bellyForm = (f: Frame, g = 0, o: { n?: number } = {}): Poly => {
  const len = f.rig.chestY - f.rig.spineY, [x, z] = f.waist, [cx, cz] = f.chest;
  return loft([{ y: -0.05, rx: x + g, rz: z + g, sq: 0.2 }, { y: len * 0.45, rx: x + (cx - x) * 0.12 + g, rz: z + (cz - z) * 0.12 + g, sq: 0.22 }, { y: len + 0.03, rx: x + (cx - x) * 0.52 + g, rz: z + (cz - z) * 0.6 + g, sq: 0.24 }], { n: o.n ?? N });
};
/** Ribs and shoulders. `deep` is how far down it starts, `wide` extra breadth across the chest only. */
export const chestForm = (f: Frame, g = 0, o: { deep?: number; wide?: number; n?: number; sq?: number; top?: number; keel?: number } = {}): Poly => {
  const [x, z] = f.chest, sq = o.sq ?? 0.28, h = f.rig.neckY - f.rig.chestY, w = o.wide ?? 0, k = o.keel ?? 0;
  const p = loft([
    { y: -(o.deep ?? 0.04), rx: x * 0.8 + g, rz: z * 0.86 + g, z: 0.008, sq }, { y: h * 0.1, rx: x * 0.95 + g + w * 0.7, rz: z * 1.0 + g, z: 0.014, sq },
    { y: h * 0.44, rx: x + g + w, rz: z * 1.04 + g, z: 0.014, sq }, { y: h * 0.75, rx: x * 0.92 + g + w * 0.6, rz: z * 0.92 + g, z: 0, sq: sq * 0.8 }, { y: (o.top ?? 1) * h, rx: x * 0.5 + g, rz: z * 0.66 + g, z: -0.008, sq: 0.08 },
  ], { n: o.n ?? 12 });
  return k ? warp(p, (a, y, c) => [a, y, c > 0.05 ? c + k * Math.max(0, 1 - Math.abs(a) / (x * 0.62)) : c]) : p;
};
export const neckForm = (f: Frame, r = 1): Poly => { const h = f.rig.neckY - f.rig.chestY, k = f.head * r; return loft([{ y: h - 0.09, rx: 0.1 * k, rz: 0.1 * k, z: -0.01 }, { y: h + 0.05 * k, rx: 0.072 * k, rz: 0.08 * k, z: 0.004 }], { n: 8 }); };
/** A ring round the throat: gorgets, collars, scarves. Heights from the top of the chest. */
export const collar = (f: Frame, rings: readonly (Omit<Ring, 'y'> & { y: number; g: number })[], o: { n?: number; arc?: readonly [number, number]; thick?: number } = {}): Poly => {
  const h = f.rig.neckY - f.rig.chestY;
  return loft(rings.map((r) => ({ ...r, y: h + r.y, rx: 0.1 * f.head + r.g, rz: 0.1 * f.head + r.g * 0.92 })), { n: o.n ?? 10, ...(o.arc ? { arc: o.arc, thick: o.thick ?? 0.02 } : {}) });
};

/** Limb hanging from its joint, `g` wider than the bare one. */
export function limbForm(len: number, r0: number, r1: number, o: { bulge?: number; at?: number; n?: number; over?: number } = {}): Poly {
  const at = o.at ?? 0.35, mid = r0 + (r1 - r0) * at + (o.bulge ?? 0.08) * r0, ov = o.over ?? 0.03;
  return loft([{ y: -len - ov, rx: r1 * 0.85, rz: r1 * 0.9 }, { y: -len * 0.92, rx: r1, rz: r1 * 1.06 }, { y: -len * at, rx: mid, rz: mid * 1.06, z: r0 * 0.05 }, { y: 0, rx: r0, rz: r0 * 1.06 }, { y: r0 * 0.6, rx: r0 * 0.55, rz: r0 * 0.55 }], { n: o.n ?? 7 });
}
/** Open tube round a limb: cuffs, greaves, bracers. Radii are how much wider than the limb. */
export const cuff = (rings: readonly { y: number; r: number; z?: number; tz?: number; tx?: number; sq?: number }[], o: { n?: number } = {}): Poly => loft(rings.map((r) => ({ ...r, rx: r.r, rz: r.r * 1.05 })), { n: o.n ?? 8 });

/** Weights of a full skirt: hips at the waist, then the panel that faces that way. */
export function skirtWeights(b: Tailor, top: number, full: number): WeightFn {
  const h = b.bone('hips'), F = b.bone('skirtF'), K = b.bone('skirtB'), R = b.bone('skirtR'), L = b.bone('skirtL');
  return (x, y, z) => {
    const d = Math.hypot(x, z) || 1, t = Math.min(1, Math.max(0, (top - y) / full)), c = (z / d) ** 2;
    return [[h, 1 - t], [z > 0 ? F : K, c * t], [x < 0 ? R : L, (1 - c) * t]];
  };
}

/** Outline of a full skirt: half widths at a depth below the hip joint. Hanging things ask it how far out they have to be. */
export const skirtAt = (f: Frame, y: number, full = 1): { x: number; z: number; mid: number } => {
  const t = Math.min(1, Math.max(0, (0.08 - y) / 0.76)), e = Math.pow(t, 0.82);
  return { x: f.hip[0] * 1.1 + 0.225 * full * e, z: f.hip[1] * 1.12 + 0.265 * full * e, mid: -0.035 * e };
};
/** A skirt all the way round, `len` below the hip joint. `hem` bends the lower edge per angle (0 = front, positive = longer). `bands` are strips sewn on it at a height. */
export interface SkirtOpts { from?: number; len: number; full?: number; g?: number; n?: number; rows?: number; pleat?: number; pleats?: number; hem?: (a: number) => number; paint: Paint; open?: readonly [number, number]; thick?: number; bands?: readonly { y: number; h: number; paint: Paint; g?: number }[] }
export function skirt(b: Tailor, o: SkirtOpts): void {
  const f = b.home, top = o.from ?? 0.14, rows = o.rows ?? 5, g = o.g ?? 0, rings: Ring[] = [], pl = o.pleat ?? 0.045, k = o.pleats ?? 8;
  const ring = (y: number, more: number): Ring => { const s = skirtAt(f, y, o.full); return { y, rx: s.x + g + more, rz: s.z + g + more, z: s.mid }; };
  const shape = (p: Poly): Poly => warp(p, (x, y, z) => {
    const a = Math.atan2(x, z), deep = Math.min(1, Math.max(0, -y * 1.6)), m = 1 + pl * Math.sin(a * k) * deep, low = Math.min(1, Math.max(0, (top - y) / (top + o.len)));
    return [x * m, y - (o.hem?.(a) ?? 0) * low * low, z * m];
  });
  const sweep = (r: Ring[]): Poly => shape(loft(r, { n: o.n ?? 16, ...(o.open ? { arc: o.open, thick: o.thick ?? 0.02 } : { capTop: false }) })), w = skirtWeights(b, 0.03, 0.24);
  for (let i = rows; i >= 0; i--) rings.push(ring(top - ((top + o.len) * i) / rows, 0));
  // The last strip is the hem, so that it can have a colour of its own.
  const edge = rings[0]!;
  rings.splice(1, 0, { ...edge, y: edge.y + 0.055, rx: edge.rx! - 0.012, rz: edge.rz! - 0.014 });
  b.part('hips', sweep(rings), o.paint, w);
  for (const t of o.bands ?? []) b.part('hips', sweep([ring(t.y - t.h / 2, t.g ?? 0.007), ring(t.y + t.h / 2, t.g ?? 0.007)]), t.paint, w);
}

/** Sheet hanging from the belt on one side: tabards, loincloths, coat-tails, tassets of cloth. It lies on whatever is worn below. */
export function hang(b: Tailor, side: 'F' | 'B' | 'R' | 'L', o: { w0: number; w1: number; len: number; cols?: number; rows?: number; thick?: number; curl?: number; hem?: (u: number) => number; pleat?: number; flare?: number; belly?: number; x?: number; out?: number; paint: Paint }): void {
  const f = b.home, rows = o.rows ?? 4, across = side === 'F' || side === 'B', turn = side === 'F' ? 0 : side === 'B' ? Math.PI : side === 'R' ? -Math.PI / 2 : Math.PI / 2;
  // Outside of a full skirt it follows the cone; over legs alone it hangs off the hip and swings.
  const base = skirtAt(f, 0.05), rest = across ? f.hip[1] * 0.8 : f.hip[0] * 0.7, reach = (y: number): number => { const s = skirtAt(f, y); return (across ? s.z - s.mid * (side === 'F' ? -1 : 1) : s.x) - (across ? base.z : base.x); };
  const lift = (o.out ?? 0) + (across ? f.hip[1] : f.hip[0]) - rest + 0.02, wide = b.with.skirt;
  let p = cloth({ w0: o.w0, w1: o.w1 * (wide ? 1.18 : 1), len: o.len, cols: o.cols ?? 4, rows, thick: o.thick ?? 0.02, curl: (o.curl ?? 0.05) + (wide ? 0.03 : 0), flare: wide ? 0 : o.flare ?? 0.05, belly: wide ? 0 : o.belly ?? 0.015, hem: o.hem, pleat: o.pleat });
  p = warp(p, (x, y, z) => [x + (o.x ?? 0) * (side === 'B' ? -1 : 1), y, z + lift + (wide ? Math.max(0, reach(y + 0.05)) + 0.035 : 0)]);
  b.part(`skirt${side}`, xf(p, { r: [0, turn, 0] }), o.paint);
}
export const rowPaint = (cols: number, last: number, c: string, hem: string, o: Partial<Paint> = {}): Paint => ({ v: 0.055, ...o, c: (f) => (clothRow(f.g, cols) >= last ? hem : c) });

/** A cloak: three links, from the nape to the calves. `len` in links (1 to 3.1). */
export interface CapeOpts { w0: number; w1: number; len: number; cols?: number; rows?: number; curl?: number; pleat?: number; hem?: (u: number) => number; flare?: number; thick?: number; paint: Paint; out?: number; /** Halves of a split one: how far off the middle, and how much further at the hem. */ x?: number; splay?: number }
export function cape(b: Tailor, o: CapeOpts): void {
  const link = capeLink(b.home.rig), bones = [b.bone('cape0'), b.bone('cape1'), b.bone('cape2')], len = o.len * link, f = b.home, cy = f.rig.shoulderY + 0.02;
  // Over a full skirt it has to lie on the cloth, not go through it.
  const lie = (y: number): number => { if (!b.with.skirt) return 0; const s = skirtAt(f, cy + y - f.rig.hipY); return Math.max(0, s.z - s.mid + 0.045 - (f.chest[1] + 0.03)); };
  const p = warp(cloth({ w0: o.w0, w1: o.w1, len, cols: o.cols ?? 6, rows: o.rows ?? 7, thick: o.thick ?? 0.022, curl: o.curl ?? 0.12, flare: o.flare ?? 0.04, pleat: o.pleat ?? 0.016, hem: o.hem }), (x, y, z) => [x - (o.x ?? 0) - (o.splay ?? 0) * Math.min(1, -y / len), y, z + (o.out ?? 0) * Math.min(1, -y * 5) + lie(y)]);
  b.part('cape0', xf(p, { r: [0, Math.PI, 0] }), o.paint, chain(bones, [link, link, link]));
}

/** Stacked plates over a shoulder, outermost first. Drawn on the left. */
export const lame = (rings: readonly { y: number; rx: number; rz: number; x?: number; tz?: number }[], o: { n?: number; sq?: number; tx?: number; tilt?: number; s?: number; p?: V3 } = {}): Poly =>
  xf(loft(rings.map((q) => ({ ...q, sq: o.sq ?? 0.5, tx: o.tx ?? 0.14 })), { n: o.n ?? 8 }), { p: o.p ?? [0.06, 0.035, -0.01], r: [0, 0, o.tilt ?? -0.3], s: o.s ?? 1 });

/** Small things. */
export const stud = (r: number): Poly => dome([[0, -r], [r * 0.87, -r * 0.5], [r * 0.87, r * 0.5], [0, r], [-r * 0.87, r * 0.5], [-r * 0.87, -r * 0.5]], [{ s: 1, z: 0 }, { s: 0.45, z: r * 0.7 }], 0.004);
export const buckle = (w: number, h: number): Poly => dome([[0, -h], [w, 0], [0, h], [-w, 0]], [{ s: 1, z: 0 }, { s: 0.92, z: 0.022 }, { s: 0.5, z: 0.04 }], 0.015);
export const plaque = (w: number, h: number, d = 0.03): Poly => dome([[0, -h], [w, -h * 0.35], [w, h * 0.6], [0, h], [-w, h * 0.6], [-w, -h * 0.35]], [{ s: 1, z: 0 }, { s: 0.86, z: d }, { s: 0.3, z: d * 1.35 }], 0.012);
/** Cut stone, point up. */
export const jewel = (r: number, h = 1.5): Poly => loft([{ y: -r * h, r: 0.002 }, { y: -r * 0.1, r: r }, { y: r * 0.3, r: r * 0.95 }, { y: r * h, r: 0.002 }], { n: 5 });
export const spike = (len: number, r: number, bend = 0, n = 5): Poly => tube([[0, 0, 0], [bend * 0.25, len * 0.5, 0], [bend, len, 0]], [r, r * 0.62, 0.001], n);
export const horn = (path: readonly V3[], r: number, n = 6): Poly => tube(path, path.map((_, i) => r * Math.max(0.02, 1 - i / (path.length - 1)) ** 0.75), n);
/** One broad flat feather lying along +y, its face to +z. */
export const feather = (len: number, w: number, bend = 0.12): Poly => warp(xf(block(w, len, 0.014, { y0: 0, tx: 0.45, bev: len * 0.16 }), {}), (x, y, z) => [x, y, z - bend * (y / len) ** 2 * len]);
/** A lock of fur or straw, tip up. */
export const tuft = (len: number, r: number, bend = 0.3): Poly => loft([{ y: -r * 0.4, rx: r * 1.0, rz: r * 0.6 }, { y: len * 0.38, rx: r * 1.35, rz: r * 0.8, z: bend * len * 0.12 }, { y: len, r: 0.002, z: bend * len }], { n: 4 });
/** Fur along a path: overlapping locks, no two alike. `up` turns them, `fall` how far they lie over. */
export function fur(path: readonly V3[], o: { len: number; r: number; seed?: number; out?: (i: number, p: V3) => V3; wild?: number }): Poly {
  const rng = mulberry32(o.seed ?? 5), wild = o.wild ?? 0.35;
  return join(...path.map((p, i) => { const r = o.out?.(i, p) ?? [0, 0, 0]; return xf(tuft(o.len * (1 - wild / 2 + rng() * wild), o.r * (0.85 + rng() * 0.3)), { r: [r[0] + (rng() - 0.5) * wild, r[1] + (rng() - 0.5) * wild, r[2] + (rng() - 0.5) * wild], p }); }));
}
/** Points of a ring round the vertical axis, angle 0 in front. */
export const ringOf = (n: number, rx: number, rz: number, y: number | ((a: number) => number), from = 0, to = Math.PI * 2, z = 0): V3[] => Array.from({ length: n }, (_, i): V3 => { const a = from + ((to - from) * i) / (to - from >= 6.28 ? n : n - 1); return [Math.sin(a) * rx, typeof y === 'number' ? y : y(a), Math.cos(a) * rz + z]; });
export const angleOf = (p: V3): number => Math.atan2(p[0], p[2]);

/** Plate shaped like a leaf, tip down: scales, petals, tassets. */
export const leaf = (w: number, h: number, d = 0.02, tip = 0.35): Poly => dome([[0, -h], [w * 0.5, -h * (1 - tip)], [w * 0.5, -h * 0.12], [w * 0.34, 0], [-w * 0.34, 0], [-w * 0.5, -h * 0.12], [-w * 0.5, -h * (1 - tip)]], [{ s: 1, z: 0 }, { s: 0.72, z: d }], d * 0.6);
export const edgeOf = (n: number, inner: string, rim: string) => (f: Facet): string => (f.g < n ? rim : inner);
export { block, cloth, clothRow, dome, fin, join, loft, rock, tube, warp, xf, mulberry32 };
export type { Facet, Paint, Poly, V3 };

/** A ring of pointed scales, `n` of them, hanging from `y`. Rows of these make scale armour, feathered capes and leafy skirts, at two triangles a scale. */
export function teeth(n: number, o: { y: number; h: number; tip: number; rx: number; rz: number; out: number; z?: number; turn?: number; sq?: number; from?: number; to?: number }): Poly {
  const N = n * 2, sq = o.sq ?? 0.2, p = loft([{ y: o.y - o.h, rx: o.rx + o.out, rz: o.rz + o.out, z: o.z, sq }, { y: o.y, rx: o.rx, rz: o.rz, z: o.z, sq }], { n: N, phase: (o.turn ?? 0) * (Math.PI / n), capTop: false, capBot: false });
  const v = p.p.slice();
  for (let i = 0; i < N; i += 2) { v[i * 3 + 1] = v[i * 3 + 1]! - o.tip; }
  return { ...p, p: v };
}
/** Every scale its own shade, a little lighter where it catches the light. Needs the same `n`. */
export const scales = (n: number, a: string, c: string) => (f: Facet): string => (Math.floor(((f.g + 1) % (n * 2)) / 2) * 7 + Math.floor(f.g / (n * 2)) * 3) % 5 < 2 ? c : a;
