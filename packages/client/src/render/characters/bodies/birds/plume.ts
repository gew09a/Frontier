import { join, loft, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';
import type { FlyerPlan } from '../../wings/plan.ts';
import { Sheet } from '../dragons/skin.ts';

/**
 * Feathered wings, on the same bones as the ones of skin. The long quills of the hand fan out between
 * the fingers, those of the arm hang between forearm and flank, and two rows of coverts lie over the
 * roots of both like slates. A quill is four-sided and flat, so it has a ridge, and the ridge is what
 * catches the light.
 */
export interface PlumeLook {
  /** Long quills: base, tip. Rows of coverts from the arm backward. Under side of all. */
  quill: string; tip: string; coverts: readonly [string, string]; under: string; arm: Paint;
  /** Bar across the long quills, or none. */ bar?: string;
  /** Half thickness of the arm at shoulder, elbow, wrist. */ thick: readonly [number, number, number];
  /** Width of a quill as a share of its length. */ width?: number; hand?: number; count?: number;
  /** Where the wing meets the flank, left side: before and behind. */ flank: readonly [V3, V3];
}
type W = [number, number][];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** One quill from `a` to `b` in a sheet that remembers its weights; `w(r)` gives them along the way. */
function quill(s: Sheet, a: V3, b: V3, width: number, flat: number, w: (r: number) => W, blunt = 0.86): void {
  const at = [0, 0.18, 0.55, blunt, 1], r = [0.35, 0.8, 1, 0.82, 0.05], t = tube(at.map((k) => mix(a, b, k)), r.map((k) => k * width), 4, flat), base = s.poly.p.length / 3;
  for (let i = 0; i < t.p.length / 3; i++) s.corner([t.p[i * 3]!, t.p[i * 3 + 1]!, t.p[i * 3 + 2]!], w(at[Math.min(4, Math.floor(i / 4))]!));
  let last = -1;
  for (let i = 0; i < t.f.length; i += 3) { if (t.g[i / 3] !== last) { last = t.g[i / 3]!; s.groups++; } s.poly.g.push(s.groups); s.poly.f.push(t.f[i]! + base, t.f[i + 1]! + base, t.f[i + 2]! + base); }
  s.groups++;
}

export function plumeWing(b: Body, d: -1 | 1, n: 'R' | 'L', flyer: FlyerPlan, k: PlumeLook): void {
  const { wing: w } = flyer, [sx, sy, sz] = w.at, id = (q: string) => b.bone(`${q}${n}`), m = w.fingers.length, count = k.count ?? 9;
  const S: V3 = [sx, sy, sz], E: V3 = [sx + w.elbow[0], sy, sz + w.elbow[1]], H: V3 = [E[0] + w.wrist[0], sy, E[2] + w.wrist[1]], flip = (p: V3): V3 => [d * p[0], p[1], p[2]];
  const f0 = w.fingers.map((_, i) => id(`f${i}`)), f1 = w.fingers.map((_, i) => id(`f${i}b`)), w0 = id('w0'), w1 = id('w1'), w2 = id('w2'), s0 = id('s0'), s1 = id('s1'), rib = b.bone('spine');
  const long = new Sheet(), width = k.width ?? 0.075, lead = Math.hypot(...w.fingers[0]!), hand = (k.hand ?? 0.16) * lead, dir0: V3 = [w.fingers[0]![0] / lead, 0, w.fingers[0]![1] / lead];
  /** Where a long quill of the hand starts and ends, 0 the foremost. */
  const primary = (u: number): { a: V3; b: V3; w: (r: number) => W } => {
    const g = u * (m - 1), i = Math.min(m - 2, Math.floor(g)), t = g - i, p = w.fingers[i]!, q = w.fingers[i + 1]!, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, a: V3 = [H[0] + dir0[0] * hand * (1 - u), sy, H[2] + dir0[2] * hand * (1 - u)];
    return { a, b: [H[0] + x, sy, H[2] + z], w: (r) => { const o = smooth(w.knee - 0.2, w.knee + 0.2, r); return [[f0[i]!, (1 - t) * (1 - o)], [f1[i]!, (1 - t) * o], [f0[i + 1]!, t * (1 - o)], [f1[i + 1]!, t * o]]; } };
  };
  const last = w.fingers[m - 1]!, groups: number[] = [];
  for (let i = 0; i < count; i++) { const p = primary(i / (count - 1)), len = Math.hypot(p.b[0] - p.a[0], p.b[2] - p.a[2]), y = -0.012 * i - 0.008; groups.push(long.groups); quill(long, flip([p.a[0], sy + y, p.a[2]]), flip([p.b[0], sy + y, p.b[2]]), len * width, 0.16, p.w, 0.8); }
  // Arm quills: as many again, turning from the way of the last long one to straight back.
  const arms = Math.round(count * 0.9), wide = Math.hypot(last[0], last[1]);
  for (let i = 0; i < arms; i++) {
    const v = (i + 0.7) / arms, a = v < 0.78 ? mix(H, E, v / 0.78) : mix(E, S, (v - 0.78) / 0.5), t = smooth(0, 0.9, v), dx = last[0] / wide * (1 - t) - 0.06 * t, dz = last[1] / wide * (1 - t) - t, q = Math.hypot(dx, dz), len = wide * (0.94 - 0.2 * v), y = -0.012 * count - 0.01 - 0.008 * i, near = v < 0.42 ? s1 : s0;
    groups.push(long.groups);
    quill(long, flip([a[0], sy + y, a[2]]), flip([a[0] + (dx / q) * len, sy + y, a[2] + (dz / q) * len]), len * width * 1.12, 0.14, (r) => { const o = smooth(0.0, 0.3, r); return v < 0.78 ? [[w1, 1 - o], [near, o]] : [[w0, (1 - o)], [s0, o * 0.55], [rib, o * 0.45]]; }, 0.88);
  }
  const top = (f: Facet): string => (f.ny < -0.05 ? k.under : Math.hypot(Math.abs(f.x) - H[0], f.z - H[2]) > lead * 0.7 && Math.abs(f.x) > H[0] * 0.75 ? k.tip : k.bar && f.g % 6 === 3 ? k.bar : k.quill);
  b.part('root', long.poly, { c: top, v: 0.09, top: 0.1, line: 0.6 }, long.weights);

  // Coverts: two sheets over the whole arm and the hand, their hems cut into feather tips.
  const l0 = Math.hypot(...w.elbow), l1 = Math.hypot(...w.wrist), l2 = hand * 2.2, all = l0 + l1 + l2, tipH: V3 = [H[0] + dir0[0] * l2, sy, H[2] + dir0[2] * l2];
  const along = (u: number): { p: V3; w: W } => {
    const s = u * all, e = smooth(l0 - 0.12 * all, l0 + 0.12 * all, s), h = smooth(l0 + l1 - 0.06 * all, l0 + l1 + 0.06 * all, s);
    return { p: s < l0 ? mix(S, E, s / l0) : s < l0 + l1 ? mix(E, H, (s - l0) / l1) : mix(H, tipH, (s - l0 - l1) / l2), w: [[w0, (1 - e)], [w1, e * (1 - h)], [w2, h]] };
  };
  for (const [depth, y, tone, cols] of [[0.56, 0.02, k.coverts[1], 16], [0.33, 0.045, k.coverts[0], 13]] as const) {
    const row = new Sheet();
    row.grid(cols, 2, (u, v) => {
      const { p, w: held } = along(u), back = mix([-0.05, 0, -1], [last[0] / wide, 0, last[1] / wide], smooth(0.25, 0.8, u)), out = mix(back, [dir0[0] * 0.8, 0, dir0[2] - 0.35], smooth(0.8, 1, u)), chord = wide * depth * (1 - 0.42 * u) * (1 + (Math.round(u * cols) % 2 ? 0.16 : -0.1) * (v > 0.9 ? 1 : 0)), lift = k.thick[0] * (1 - u * 0.75);
      const o = v * 0.75, by: W = u < 0.3 ? [[s0, 0.6], [rib, 0.4]] : u < 0.62 ? [[s0, 0.5], [s1, 0.5]] : u < 0.76 ? [[s1, 0.5], [f0[m - 1]!, 0.5]] : [[f0[Math.max(0, m - 2)]!, 1]];
      return { p: flip([p[0] + out[0] * chord * v, sy + y + lift * (1 - v) * 0.55, p[2] + k.thick[0] * 0.55 * (1 - v) * (1 - 0.6 * u) + out[2] * chord * v]), w: [...held.map(([q, x]) => [q, x * (1 - o)] as [number, number]), ...by.map(([q, x]) => [q, x * o] as [number, number])] };
    }, 0.018, d < 0);
    b.part('root', row.poly, { c: (f) => (f.ny < 0 ? k.under : tone), v: 0.11, top: 0.1, line: 0.75 }, row.weights);
  }
  // Under it all an arm.
  const [ra, rb, rc] = k.thick, bone = (len: number, yaw: number, r0: number, r1: number): Poly => b.mir(d, xf(xf(loft([{ y: -0.1 * len, r: r0 * 0.7 }, { y: 0.12 * len, rx: r0 * 0.8, rz: r0 * 1.2 }, { y: 0.6 * len, rx: r1, rz: r1 * 1.15 }, { y: 1.03 * len, r: r1 * 0.85 }], { n: 6 }), { r: [0, 0, -Math.PI / 2] }), { r: [0, yaw, 0] }));
  b.part(`w0${n}`, bone(l0, Math.atan2(-w.elbow[1], w.elbow[0]), ra, rb), k.arm); b.part(`w1${n}`, bone(l1, Math.atan2(-w.wrist[1], w.wrist[0]), rb, rc), k.arm); b.part(`w2${n}`, bone(l2 * 0.8, Math.atan2(-dir0[2], dir0[0]), rc, rc * 0.7), k.arm);
}

/** Quills in a fan behind the rump: `spread` radians to either side, the middle ones longest. Held by the links of the tail. */
export function tailFan(b: Body, bones: readonly string[], z0: number, y0: number, look: { count: number; len: number; spread: number; width: number; quill: string; tip: string; under: string; bar?: string; fork?: number; drop?: number }): void {
  const s = new Sheet(), id = bones.map((q) => b.bone(q));
  for (let i = 0; i < look.count; i++) {
    const u = look.count > 1 ? (i / (look.count - 1)) * 2 - 1 : 0, a = u * look.spread, len = look.len * (1 - 0.16 * u * u + (look.fork ?? 0) * Math.abs(u)), y = y0 - 0.012 * (look.count / 2 - Math.abs(u) * look.count / 2), g = look.drop ?? 0;
    quill(s, [u * 0.05, y, z0], [Math.sin(a) * len, y - g * len, z0 - Math.cos(a) * len], look.width, 0.14, (r) => (id.length > 1 ? [[id[0]!, 1 - smooth(0.2, 0.7, r)], [id[1]!, smooth(0.2, 0.7, r)]] : [[id[0]!, 1]]), 0.9);
  }
  b.part('root', s.poly, { c: (f) => (f.ny < -0.05 ? look.under : z0 - f.z > look.len * 0.74 ? look.tip : look.bar && f.g % 6 === 3 ? look.bar : look.quill), v: 0.09, top: 0.1, line: 0.6 }, s.weights);
}
/** Rows of lances lying back along a neck or a back, root to tip: `half` is how far round from the top they reach, radians. */
export const lances = (t: { at(z: number): { y: number; w: number; h: number } }, rows: readonly (readonly [z: number, len: number, count: number])[], half: number, w: number, lift = 0.35): Poly => join(...rows.flatMap(([z, len, n], j) => { const s = t.at(z), e = t.at(z - len * 0.7); return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5 + (j % 2) * 0.5) / n - 0.5) * 2 * half, x = Math.sin(a), y = Math.cos(a), k = 1 + 0.16 * (i % 2 ? 1 : -1); return tube([[x * s.w * 0.9, s.y + y * s.h * 0.9, z], [x * (s.w * 0.5 + e.w * 0.5 + len * lift * 0.4), (s.y + e.y) / 2 + y * ((s.h + e.h) / 2 + len * lift * 0.4), z - len * 0.5 * k], [x * (e.w + len * lift * 0.55), e.y + y * (e.h + len * lift * 0.45) - len * 0.08, z - len * k]], [w * 0.7, w, 0.003], 4, 0.45); }); }));
/** Ruff or beard of short pointed feathers standing off a ring: angle range round +z, y falls with `drop`. */
export const ruff = (n: number, r: readonly [number, number], y: number, len: number, w: number, o: { from?: number; to?: number; drop?: number; out?: number; rz?: number } = {}): Poly => join(...Array.from({ length: n }, (_, i) => { const a = (o.from ?? -Math.PI) + ((i + 0.5) / n) * ((o.to ?? Math.PI) - (o.from ?? -Math.PI)), x = Math.sin(a), z = Math.cos(a), k = 1 + 0.18 * (i % 2 ? 1 : -1), out = o.out ?? 0.5, rz = o.rz ?? 1; return tube([[x * r[0], y, z * r[0] * rz], [x * (r[0] + (r[1] - r[0]) * 0.6 + len * out * 0.3), y - (o.drop ?? 0.4) * len * 0.45, z * (r[0] + (r[1] - r[0]) * 0.6 + len * out * 0.3) * rz], [x * (r[1] + len * out * 0.5), y - (o.drop ?? 0.4) * len * k, z * (r[1] + len * out * 0.5) * rz]], [w * 0.8, w, 0.003], 4, 0.45); }));
