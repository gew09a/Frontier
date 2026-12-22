import { fin, join, loft, tube, xf, type Facet, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';
import { horn } from '../../parts.ts';
import type { FlyerPlan } from '../../wings/plan.ts';
import { Sheet, spar } from './skin.ts';

/** Wings of skin: an arm, long fingers, and one sheet hung between them, the flank and the tips. */

export interface WingLook {
  /** Upper side of the skin, near the arm and near the edge; and the under side. */
  skin: string; edge: string; under: string;
  bone: Paint; claw: Paint;
  /** Thickness of the arm at the shoulder, elbow, wrist, and of the fingers at their root. */
  arm: readonly [number, number, number]; finger: number;
  /** Where the skin leaves the flank: [x, y, z] behind the shoulder and at the hip, left side. */
  flank: readonly [V3, V3];
  /** How deep the edge hangs in between two fingers. */
  scallop?: number;
  /** Torn: chance that a facet near the edge is missing. */
  torn?: number;
  /** Light through the skin. */
  glow?: number;
  /** Height of the sail between the fingers, as arched as it is full. */
  belly?: number;
}
type W = [number, number][];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dice = (n: number): number => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5; return s - Math.floor(s); };

export function skinWing(b: Body, d: -1 | 1, n: 'R' | 'L', flyer: FlyerPlan, k: WingLook): void {
  const { wing: w } = flyer, [sx, sy, sz] = w.at, id = (s: string) => b.bone(`${s}${n}`);
  const S: V3 = [sx, sy, sz], E: V3 = [sx + w.elbow[0], sy, sz + w.elbow[1]], H: V3 = [E[0] + w.wrist[0], sy, E[2] + w.wrist[1]], m = w.fingers.length;
  const tip = w.fingers.map((f): V3 => [H[0] + f[0], sy, H[2] + f[1]]), arch = k.belly ?? 0.07, sag = k.scallop ?? 0.2;
  const spine = b.bone('spine'), hips = b.bone('hips'), w0 = id('w0'), w1 = id('w1'), turn = d > 0;
  const f0 = tip.map((_, i) => id(`f${i}`)), f1 = tip.map((_, i) => id(`f${i}b`));
  /** Along finger i: near half on its root, far half on its outer joint. */
  const finger = (i: number, r: number, q: number): W => { const t = smooth(w.knee - 0.14, w.knee + 0.14, r); return [[f0[i]!, (1 - t) * q], [f1[i]!, t * q]]; };
  const flip = (p: V3): V3 => [d * p[0], p[1], p[2]], sheet = new Sheet(), up: V3 = [0, 1, 0], thick = 0.022;

  // Between the fingers.
  const COLS = 4, ROWS = 5, panels: number[] = [];
  for (let i = 0; i + 1 < m; i++) {
    panels.push(sheet.groups);
    sheet.grid(COLS, ROWS, (u, v) => {
      const r = v * (1 - sag * Math.sin(Math.PI * u) * v * v), p = mix(mix(H, tip[i]!, r), mix(H, tip[i + 1]!, r), u);
      return { p: flip([p[0], p[1] + arch * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, 0.15 + v * 0.8)), p[2]]), w: [...finger(i, r, 1 - u), ...finger(i + 1, r, u)] };
    }, thick, turn, up);
  }
  // Between the last finger, the arm and the flank. Four edges, and everything in between leans on all of them.
  const armLen = [Math.hypot(...w.elbow), Math.hypot(...w.wrist)] as const, bendAt = armLen[0] / (armLen[0] + armLen[1]), [A, Q] = k.flank, last = tip[m - 1]!, C2 = 6, R2 = 5, first = sheet.groups;
  const arm = (u: number): V3 => (u < bendAt ? mix(S, E, u / bendAt) : mix(E, H, (u - bendAt) / (1 - bendAt)));
  sheet.grid(C2, R2, (u, v) => {
    const s = Math.sin(Math.PI * u), hem = mix(Q, last, u), T = arm(u), B0: V3 = [hem[0], hem[1], hem[2] + sag * 1.5 * s * Math.hypot(last[0] - Q[0], last[2] - Q[2]) * 0.5], L = mix(A, Q, v), F = mix(H, last, v);
    const p: V3 = [0, 1, 2].map((c) => (1 - v) * T[c]! + v * B0[c]! + (1 - u) * L[c]! + u * F[c]! - ((1 - u) * (1 - v) * S[c]! + u * (1 - v) * H[c]! + (1 - u) * v * Q[c]! + u * v * last[c]!)) as unknown as V3;
    // The inner corner belongs to the flank, not to the shoulder joint.
    const own = (1 - u) ** 2, e = smooth(bendAt - 0.16, bendAt + 0.16, u);
    const far = v * u, near = v * (1 - u), held = (1 - v) * (1 - own);
    return { p: flip([p[0], p[1] + arch * 1.5 * s * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.8)), p[2]]), w: [[w0, held * (1 - e)], [w1, held * e], ...finger(m - 1, v, far), [spine, (near + (1 - v) * own) * (1 - 0.75 * v)], [hips, (near + (1 - v) * own) * 0.75 * v]] };
  }, thick, !turn, up);
  const front = sheet.groups;
  // And the small sail before the elbow, shoulder to wrist.
  sheet.grid(4, 1, (u, v) => { const a = arm(u), c = mix([sx - 0.02, sy, sz + k.arm[0] * 1.1], H, u), e = smooth(bendAt - 0.16, bendAt + 0.16, u), p = mix(a, [c[0], c[1], c[2] - 0.1 * Math.sin(Math.PI * u)], v); return { p: flip([p[0], p[1] - 0.01, p[2]]), w: [[w0, 1 - e * (0.6 + 0.4 * u)], [w1, e * (0.6 + 0.4 * u)]] }; }, thick, turn, up);
  if (k.torn) {
    // Holes and rags: whole cells go, above and below alike, and round every hole half a cell, so that nothing tears along a ruler.
    const f: number[] = [], g: number[] = [];
    for (let t = 0, half = 0; t < sheet.poly.f.length; t += 3) {
      const q = sheet.poly.g[t / 3]!;
      half = t > 0 && sheet.poly.g[t / 3 - 1] === q ? half + 1 : 0;
      const base = q >= front ? -1 : q >= first ? first : panels.filter((x) => x <= q).pop()!, cols = base === first ? C2 : COLS, rows = base === first ? R2 : ROWS, cell = (q - base) >> 1, row = Math.floor(cell / cols);
      if (base >= 0 && q - base < cols * rows * 2) {
        const risk = k.torn * (row / (rows - 1)) ** 1.3, luck = dice(base * 3.1 + cell), flipped = (base === first ? !turn : turn) !== (((q - base) & 1) === 1), outer = flipped ? 0 : 1;
        if (luck < risk * 0.55 || (luck < risk * 1.35 && half === outer)) continue;
      }
      f.push(sheet.poly.f[t]!, sheet.poly.f[t + 1]!, sheet.poly.f[t + 2]!); g.push(q);
    }
    sheet.poly.f = f; sheet.poly.g = g;
  }
  const tone = (f: Facet): string => {
    if (f.ny < 0) return k.under;
    const base = f.g >= front ? -1 : f.g >= first ? first : panels.filter((x) => x <= f.g).pop() ?? 0, cols = base === first ? C2 : COLS, row = Math.floor(((f.g - base) >> 1) / cols);
    return base < 0 || row <= (base === first ? 1 : 2) ? k.skin : k.edge;
  };
  b.part('root', sheet.poly, { c: tone, v: 0.07, top: 0.06, line: 0.55, glow: k.glow ?? 0.12 }, sheet.weights);

  // The arm, with some meat on it, and the fingers.
  const arm0 = Math.atan2(-w.elbow[1], w.elbow[0]), arm1 = Math.atan2(-w.wrist[1], w.wrist[0]), [ra, rb, rc] = k.arm;
  // Drawn hanging down, laid along the bone: -y goes to where the bone points.
  const along = (len: number, yaw: number, rings: readonly (readonly [number, number, number])[]) => xf(xf(loft(rings.map(([t, rx, rz]) => ({ y: t * len, rx: rz, rz: rx })), { n: 7 }), { r: [0, 0, -Math.PI / 2] }), { r: [0, yaw, 0] });
  const side = (p: ReturnType<typeof loft>) => b.mir(d, p);
  b.part(`w0${n}`, side(along(armLen[0], arm0, [[-0.18, ra * 0.7, ra * 0.8], [0.05, ra, ra * 1.15], [0.4, ra * 0.92, ra], [0.8, rb * 0.95, rb], [1.04, rb * 0.8, rb * 0.85]])), k.bone);
  b.part(`w1${n}`, side(along(armLen[1], arm1, [[-0.05, rb * 0.8, rb * 0.8], [0.03, rb * 1.1, rb * 1.15], [0.28, rb * 1.12, rb * 1.1], [0.7, rc * 0.95, rc * 0.95], [0.95, rc * 1.15, rc * 1.15], [1.03, rc * 0.8, rc * 0.8]])), k.bone);
  // Spike at the elbow.
  b.part(`w1${n}`, side(horn([[0, 0, 0], [-0.02, 0.02, -rb * 1.6], [0.02, 0.05, -rb * 3.4]], rb * 0.62, 5)), k.claw);
  const spars = new Sheet();
  tip.forEach((t, i) => {
    const at = (r: number): V3 => { const p = mix(H, t, r); return flip([p[0], p[1] + 0.012, p[2]]); }, r = k.finger * (i === 0 ? 1.15 : 1), kn = w.knee;
    spar(spars, [at(0), at(kn * 0.5), at(kn - 0.05), at(kn), at(kn + 0.05), at(0.8), at(1), at(1 + 0.12 / Math.max(1, Math.hypot(...w.fingers[i]!)))], [r, r * 0.8, r * 0.78, r * 1.05, r * 0.72, r * 0.45, r * 0.28, 0.001], [0, kn * 0.5, kn - 0.05, kn, kn + 0.05, 0.8, 1, 1.05].map((x) => finger(i, x, 1)), 5);
  });
  b.part('root', spars.poly, k.bone, spars.weights);
  if (w.walks) {
    // What it stands on: three hooked thumbs under the wrist.
    const c = rc;
    b.part(`pw${n}`, side(loft([{ y: -0.27, rx: c * 0.95, rz: c * 1.05, z: c * 0.5, sq: 0.4 }, { y: -0.17, rx: c * 1.05, rz: c * 1.15, z: c * 0.4, sq: 0.3 }, { y: -0.04, rx: c * 1.0, rz: c * 1.05, z: c * 0.1 }, { y: 0.08, rx: c * 0.85, rz: c * 0.85 }], { n: 8 })), k.bone);
    b.part(`pw${n}`, side(join(...([[-0.85, 0.5], [0.05, 1.25], [0.95, 0.7]] as const).map(([x, z]) => horn([[x * c, -0.17, z * c], [x * c * 1.7, -0.1, z * c + c * 1.3], [x * c * 2.0, -0.2, z * c + c * 2.3], [x * c * 2.0, -0.285, z * c + c * 2.6]], c * 0.52, 5)))), k.claw);
  } else b.part(`w2${n}`, side(horn([[0, 0.0, rc * 0.6], [0.05, 0.05, rc * 2.4], [0.16, -0.02, rc * 4.2]], rc * 0.7, 5)), k.claw);
}

/** Leaf of skin at the end of a tail, drawn on the bone of its last link; lies flat, like a rudder for up and down. `up` stands it on edge. */
export function tailLeaf(b: Body, bone: string, z0: number, len: number, wide: number, look: { skin: string; under: string; spar: Paint }, up = false): void {
  const st = up ? { r: [0, 0, Math.PI / 2] as V3 } : {}, half = [[0, 0.02], [0.18, 0.34], [0.42, 0.95], [0.62, 1], [0.82, 0.55], [1, 0.02]] as const;
  for (const d of [-1, 1]) b.part(bone, xf(xf(fin(half.map(([t]): V3 => [0, 0, z0 - len * t]), half.map(([t, q], i): V3 => [0, wide * q * (i % 2 ? 1 : 0.86), z0 - len * (t + 0.16 * q)]), 0.02, 0.006), { r: [0, 0, -d * Math.PI / 2] }), st), { c: (f) => (f.ny > 0 || (up && f.nx > 0) ? look.skin : look.under), v: 0.08, top: 0.08, line: 0.7, glow: 0.12 });
  b.part(bone, xf(join(tube([[0, 0, z0 + 0.1], [0, 0.01, z0 - len * 0.5], [0, 0, z0 - len * 1.06]], [0.04, 0.03, 0.002], 5), ...[-1, 1].flatMap((d) => [[0.1, 0.42, 0.95], [0.3, 0.62, 1.0]].map(([a, t, q]) => tube([[0, 0, z0 - len * a!], [d * wide * q! * 0.55, 0.005, z0 - len * (a! + 0.2)], [d * wide * q! * 1.04, 0, z0 - len * (t! + 0.16)]], [0.024, 0.017, 0.002], 4)))), st), look.spar);
}
