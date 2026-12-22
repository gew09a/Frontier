import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { Body } from '../body.ts';

/** What is left of people. Old brown bone, never white, and one cold light somewhere inside. */
export const BONE: Paint = { c: (f: Facet) => (f.ny < -0.35 ? '#8a7a62' : f.g % 7 === 0 ? '#a3927a' : '#c0af8f'), v: 0.08, top: 0.18 };
export const COLD = '#a4f2dd', COLD_DEEP = '#4fb8a6';
export const coldLight: Paint = { c: COLD, glow: 1, v: 0, top: 0, line: 0 };
/** Iron and bronze after four hundred years in wet ground. */
export const RUST: Paint = { c: (f: Facet) => (f.g % 5 === 0 ? '#7f6250' : f.g % 5 === 3 ? '#666e68' : '#6f6761'), v: 0.13, top: 0.26 };
export const ROT = '#4c4a4f';

/** Long bone hanging from its joint: knobbed at both ends, thin between. */
export const longBone = (len: number, r: number): Poly => loft([{ y: -len - r * 0.8, r: r * 0.9 }, { y: -len, r: r * 1.55 }, { y: -len + r * 1.6, r: r * 1.05 }, { y: -len * 0.5, r: r * 0.82 }, { y: -r * 1.4, r: r * 1.1 }, { y: 0.0, r: r * 1.65 }, { y: r * 1.1, r: r * 0.9 }], { n: 6 });

/** Open cage of ribs on the chest bone, spine down its back. `w`, `d` are half width and depth at the widest. */
export function ribCage(b: Body, w: number, d: number, y0: number, h: number, n: number, r = 0.02): void {
  const bows: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = y0 + h * t, k = 0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.75)), float = i === 0;
    for (const s of [-1, 1]) bows.push(tube([[s * 0.02, y + 0.03, -d * 0.85], [s * w * 0.75 * k, y + 0.035, -d * 0.7], [s * w * k, y, 0], [s * w * 0.72 * k, y - 0.045, d * 0.8], ...(float ? [] : [[s * 0.025, y - 0.05, d] as V3])], [r * 0.9, r, r, r * 0.9, r * 0.7], 5));
  }
  b.part('chest', join(...bows), BONE);
  b.part('chest', join(loft([{ y: y0 + 0.02, rx: 0.026, rz: 0.018, z: d }, { y: y0 + h * 0.6, rx: 0.034, rz: 0.02, z: d }, { y: y0 + h, rx: 0.045, rz: 0.022, z: d * 0.86 }], { n: 6 }), ...[-1, 1].map((s) => tube([[0, y0 + h + 0.02, d * 0.7], [s * w * 0.7, y0 + h + 0.05, d * 0.35], [s * w * 1.15, y0 + h + 0.02, 0]], [r, r * 1.05, r * 1.2], 5))), BONE);
}
/** Vertebrae between two heights on one bone. */
export const vertebrae = (y0: number, y1: number, r: number, z = 0): Poly => { const n = Math.max(2, Math.round((y1 - y0) / (r * 1.5))); return join(...Array.from({ length: n }, (_, i) => { const y = y0 + ((i + 0.5) / n) * (y1 - y0); return join(loft([{ y: y - r * 0.6, r: r * 0.8 }, { y, r }, { y: y + r * 0.6, r: r * 0.8 }], { n: 6 }), xf(block(r * 0.7, r * 0.8, r * 1.8, { tz: 0.4 }), { p: [0, y, z - r * 1.3], r: [0.5, 0, 0] })); })); };

/** Skull without its lower jaw, on the head bone; the jaw goes on its own. `cold` lights the sockets. */
export function skull(b: Body, k: number, cold: Paint = coldLight): void {
  b.part('head', xf(join(
    loft([{ y: 0.03, rx: 0.1, rz: 0.11, z: -0.01 }, { y: 0.12, rx: 0.135, rz: 0.15, z: 0 }, { y: 0.23, rx: 0.14, rz: 0.155, z: -0.01 }, { y: 0.31, rx: 0.1, rz: 0.115, z: -0.02 }, { y: 0.34, rx: 0.04, rz: 0.05, z: -0.02 }], { n: 9 }),
    // Cheekbones and the long face under them.
    ...[-1, 1].map((s) => tube([[s * 0.13, 0.12, 0.02], [s * 0.115, 0.095, 0.12], [s * 0.05, 0.085, 0.16]], [0.018, 0.024, 0.018], 5)),
    loft([{ y: 0.0, rx: 0.062, rz: 0.04, z: 0.1 }, { y: 0.09, rx: 0.072, rz: 0.05, z: 0.105 }], { n: 7 }), xf(block(0.24, 0.036, 0.06, { bev: 0.012, tx: 0.86 }), { p: [0, 0.205, 0.125], r: [0.2, 0, 0] }),
  ), { s: k }), BONE);
  const dark: Paint = { c: '#1b181d', v: 0, line: 0 };
  b.part('head', xf(join(...[-1, 1].map((s) => xf(block(0.072, 0.062, 0.03, { bev: 0.012 }), { p: [s * 0.058, 0.15, 0.142], r: [0, s * 0.3, s * 0.12] })), xf(block(0.03, 0.04, 0.02, { tx: 0.3 }), { p: [0, 0.095, 0.158] })), { s: k }), dark);
  b.part('head', xf(join(...[-1, 1].map((s) => xf(rock(mulberry32(3), 0.021, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.06, 0.15, 0.158] }))), { s: k }), cold);
  b.part('head', xf(join(...[-2, -1, 0, 1, 2].map((i) => xf(block(0.018, 0.03, 0.014, { bev: 0.004 }), { p: [i * 0.022, -0.008, 0.138 - Math.abs(i) * 0.007] }))), { s: k }), { c: '#b3a27f', v: 0.12, line: 0.5 });
}
export function jawBone(b: Body, k: number, at: V3 = [0, 0, 0]): void {
  b.part('jaw', xf(join(tube([[-0.1, 0.06, -0.06], [-0.085, 0.0, 0.0], [-0.04, -0.02, 0.09], [0.04, -0.02, 0.09], [0.085, 0.0, 0.0], [0.1, 0.06, -0.06]], [0.014, 0.02, 0.024, 0.024, 0.02, 0.014], 5), ...[-1.5, -0.5, 0.5, 1.5].map((i) => xf(block(0.016, 0.028, 0.012), { p: [i * 0.022, 0.012, 0.092] }))), { s: k, p: at }), BONE);
}
/** Thorn vine along a path, thorns alternating. */
export function thorns(path: readonly V3[], r: number, seed: number, out = 3.2): Poly {
  const g = mulberry32(seed);
  return join(tube(path, path.map((_, i) => (i === 0 || i === path.length - 1 ? r * 0.4 : r)), 5), ...path.slice(1, -1).flatMap((p, i) => [0, 1].map((j) => { const a = g() * 6.28, y = g() - 0.35, l = r * out * (0.8 + g() * 0.7), d: V3 = [Math.cos(a) * l, y * l, Math.sin(a) * l], o = path[i + 1 + j] ?? p, m: V3 = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2, (p[2] + o[2]) / 2], q = j ? m : p; return tube([q, [q[0] + d[0] * 0.5, q[1] + d[1] * 0.5, q[2] + d[2] * 0.5], [q[0] + d[0], q[1] + d[1], q[2] + d[2]]], [r * 0.7, r * 0.4, 0.001], 4); })));
}

/** Hand of bones closed round a grip: palm, four fingers over the front, thumb. `long` stretches the fingers into talons. */
export function boneHand(b: Body, s: -1 | 1, n: 'R' | 'L', k: number, long = 1): void {
  const hand = `hand${n}`;
  b.part(hand, join(xf(block(k * 0.72, k * 0.7, k * 0.66, { bev: k * 0.16, tz: 0.8 }), { p: [0, k * 0.12, 0] }),
    ...[-0.36, -0.12, 0.12, 0.36].map((x) => tube([[-s * k * 0.1, k * 0.2, x * k], [s * k * 0.34, -k * 0.1, x * k * 1.15], [s * k * 0.12 * long, -k * 0.52 * long, x * k * 1.2], [-s * k * 0.3, -k * 0.5 * long * long, x * k * 1.15]], [k * 0.11, k * 0.12, k * 0.1, k * (long > 1 ? 0.02 : 0.07)], 4)),
    tube([[-s * k * 0.3, k * 0.1, k * 0.34], [-s * k * 0.42, -k * 0.2, k * 0.44], [-s * k * 0.16, -k * 0.42, k * 0.4]], [k * 0.12, k * 0.11, k * 0.06], 4)), BONE);
}
/** Flat fan of toe bones under an ankle. */
export const boneFoot = (ankle: number, len: number): Poly => join(loft([{ y: -ankle, rx: 0.035, rz: 0.04, z: -0.03 }, { y: -ankle * 0.4, rx: 0.045, rz: 0.05, z: 0 }, { y: 0.02, r: 0.042 }], { n: 6 }), ...[-0.05, -0.017, 0.017, 0.05].map((x) => tube([[x * 0.5, -ankle * 0.45, 0.02], [x, -ankle * 0.7, len * 0.45], [x * 1.3, -ankle + 0.016, len * 0.85]], [0.022, 0.02, 0.014], 4)));
