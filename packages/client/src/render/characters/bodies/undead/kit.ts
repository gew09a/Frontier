import { mulberry32 } from '@frontier/shared';
import { block, cloth, clothRow, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Body } from '../../body.ts';
import { horn } from '../../parts.ts';

/** Flesh that is no longer anybody's: bald heads with too much jaw, hands with too much finger, and what water and frost leave on it. */

export interface Flesh { skin: string; pale: string; /** Fingers, toes, lips: where it began. */ dead: string; sore: string }
export const PALLID: Flesh = { skin: '#8b9079', pale: '#a9aa8d', dead: '#4d4a4c', sore: '#7d4a48' };
export const DROWNED: Flesh = { skin: '#7f9a92', pale: '#a5b7a6', dead: '#4b5f62', sore: '#6d5a6e' };
export const FROZEN: Flesh = { skin: '#8aa3b4', pale: '#b7cbd3', dead: '#46586e', sore: '#5c4a68' };
export const flesh = (f: Flesh): Paint => ({ v: 0.1, top: 0.16, c: (q) => (q.g % 11 === 3 ? f.sore : q.nz > 0.5 || q.ny > 0.7 ? f.pale : f.skin) });

/** Skull under a tight skin. Eye pits are lit from inside with `eye`; `gape` opens the cheeks. */
export function deadHead(b: Body, k: number, f: Flesh, eye: string, o: { teeth?: boolean; ears?: boolean; long?: number } = {}): void {
  const p = flesh(f), L = o.long ?? 1;
  b.part('head', xf(loft([{ y: -0.02, rx: 0.08, rz: 0.09, z: 0.0 }, { y: 0.06, rx: 0.115, rz: 0.13, z: 0.02 }, { y: 0.14, rx: 0.135, rz: 0.155, z: 0.015 }, { y: 0.23, rx: 0.14, rz: 0.165, z: -0.01 }, { y: 0.31, rx: 0.105, rz: 0.125, z: -0.03 }, { y: 0.345, rx: 0.04, rz: 0.05, z: -0.035 }], { n: 9 }), { s: [k, k, k * L] }), p);
  const at = (q: V3): V3 => [q[0] * k, q[1] * k, q[2] * k * L];
  // Brow and cheekbones, and nothing between them but pits.
  b.part('head', join(tube([at([-0.125, 0.185, 0.08]), at([-0.07, 0.205, 0.155]), at([0, 0.19, 0.17]), at([0.07, 0.205, 0.155]), at([0.125, 0.185, 0.08])], [0.022 * k, 0.03 * k, 0.026 * k, 0.03 * k, 0.022 * k], 5), ...[-1, 1].map((s) => tube([at([s * 0.12, 0.12, 0.05]), at([s * 0.105, 0.095, 0.13]), at([s * 0.04, 0.09, 0.165])], [0.018 * k, 0.026 * k, 0.02 * k], 5))), p);
  b.part('head', join(...[-1, 1].map((s) => xf(block(0.07 * k, 0.06 * k, 0.03 * k, { bev: 0.012 * k }), { p: at([s * 0.058, 0.145, 0.146]), r: [0, s * 0.3, s * 0.16] })), xf(block(0.028 * k, 0.04 * k, 0.02 * k, { tx: 0.3 }), { p: at([0, 0.1, 0.17]) })), { c: '#1d1a1f', v: 0, line: 0 });
  b.part('head', join(...[-1, 1].map((s) => xf(rock(mulberry32(3), 0.02 * k, { detail: 0, cuts: 0, rough: 0 }), { p: at([s * 0.058, 0.146, 0.163]) }))), { c: eye, glow: 1, v: 0, top: 0, line: 0 });
  if (o.ears) b.part('head', join(...[-1, 1].map((s) => horn([at([s * 0.13, 0.13, -0.01]), at([s * 0.2, 0.18, -0.05]), at([s * 0.24, 0.27, -0.1])], 0.034 * k, 4))), { c: f.dead, v: 0.1 });
  const tooth: Paint = { c: '#c9ba93', v: 0.12, line: 0.5 };
  b.part('head', join(...[-0.045, -0.022, 0, 0.022, 0.045].map((x, i) => horn([at([x, 0.035, 0.135 - Math.abs(x) * 0.4]), at([x, 0.0, 0.142 - Math.abs(x) * 0.4]), at([x * 1.05, -0.024 - (o.teeth && i % 4 === 0 ? 0.035 : 0), 0.138 - Math.abs(x) * 0.4])], 0.012 * k, 4))), tooth);
  // Jaw on its own bone, hung a little too low.
  b.part('jaw', xf(join(tube([[-0.1, 0.05, -0.05], [-0.09, -0.02, 0.0], [-0.05, -0.045, 0.1], [0, -0.05, 0.125], [0.05, -0.045, 0.1], [0.09, -0.02, 0.0], [0.1, 0.05, -0.05]], [0.018, 0.028, 0.032, 0.034, 0.032, 0.028, 0.018], 6)), { s: [k, k, k * L] }), { c: f.skin, v: 0.1 });
  b.part('jaw', xf(block(0.11 * k, 0.02 * k, 0.13 * k * L, { bev: 0.004 }), { p: at([0, -0.03, 0.04]) }), { c: '#5a2830', v: 0.05, line: 0 });
  b.part('jaw', join(...[-0.045, -0.02, 0.02, 0.045].map((x, i) => horn([at([x, -0.025, 0.115 - Math.abs(x) * 0.6]), at([x, 0.0, 0.12 - Math.abs(x) * 0.6]), at([x, 0.018 + (o.teeth && i % 3 === 0 ? 0.03 : 0), 0.118 - Math.abs(x) * 0.6])], 0.012 * k, 4))), tooth);
}

/** Open hand with long jointed fingers and nails; `long` 1 is a man's. */
export function clawHand(b: Body, s: -1 | 1, n: 'R' | 'L', k: number, long: number, skin: Paint, nail: Paint): void {
  b.part(`hand${n}`, xf(block(k * 0.5, k * 0.85, k * 0.8, { bev: k * 0.14, tx: 0.8, tz: 0.8 }), { p: [0, -k * 0.12, 0] }), skin);
  const tips: V3[] = [];
  const fingers = [-0.36, -0.12, 0.12, 0.36].map((z, i) => { const l = long * (i === 0 || i === 3 ? 0.86 : 1), p: V3[] = [[0, -k * 0.45, z * k], [s * k * 0.12, -k * (0.45 + 0.34 * l), z * k * 1.5], [s * k * 0.02, -k * (0.45 + 0.68 * l), z * k * 1.8], [-s * k * 0.14, -k * (0.45 + 0.9 * l), z * k * 1.85]]; tips.push(p[3]!); return tube(p, [k * 0.13, k * 0.12, k * 0.1, k * 0.075], 5); });
  const th: V3[] = [[-s * k * 0.12, -k * 0.1, k * 0.36], [-s * k * 0.18, -k * 0.42, k * 0.66], [-s * k * 0.26, -k * 0.74 * long, k * 0.6]];
  b.part(`hand${n}`, join(...fingers, tube(th, [k * 0.14, k * 0.12, k * 0.08], 5)), skin);
  b.part(`hand${n}`, join(...[...tips, th[2]!].map((t) => horn([t, [t[0] - s * k * 0.1, t[1] - k * 0.16 * long, t[2]], [t[0] - s * k * 0.26, t[1] - k * 0.3 * long, t[2]]], k * 0.08, 4))), nail);
}
/** Bare foot with splayed toes, sole at -ankle. */
export function bareFoot(b: Body, n: 'R' | 'L', ankle: number, len: number, w: number, skin: Paint, nail: Paint): void {
  b.part(`foot${n}`, loft([{ y: -ankle, rx: w, rz: len * 0.42, z: len * 0.2, sq: 0.4 }, { y: -ankle * 0.55, rx: w * 0.9, rz: len * 0.34, z: len * 0.1, sq: 0.3, tz: -0.2 }, { y: 0.03, rx: w * 0.72, rz: w * 0.8, z: 0 }], { n: 7 }), skin);
  b.part(`foot${n}`, join(...[-0.7, 0, 0.7].map((x) => tube([[x * w * 0.8, -ankle * 0.7, len * 0.46], [x * w * 1.25, -ankle * 0.68, len * 0.62], [x * w * 1.4, -ankle * 0.86, len * 0.74]], [w * 0.36, w * 0.33, w * 0.24], 5))), skin);
  b.part(`foot${n}`, join(...[-0.7, 0, 0.7].map((x) => horn([[x * w * 1.36, -ankle * 0.84, len * 0.72], [x * w * 1.48, -ankle * 0.8, len * 0.82], [x * w * 1.5, -ankle + 0.004, len * 0.9]], w * 0.22, 4))), nail);
}

/** Water weed and rotten net: strips that hang from a line of points. `len(i)` each. */
export const weeds = (from: readonly V3[], len: (i: number) => number, w = 0.05, seed = 1): Poly => { const r = mulberry32(seed); return join(...from.map((p, i) => { const l = len(i), a = (r() - 0.5) * 0.3, b2 = (r() - 0.5) * 0.3; return tube([p, [p[0] + a * l * 0.4, p[1] - l * 0.35, p[2] + b2 * l * 0.4 + 0.02], [p[0] - a * l * 0.3, p[1] - l * 0.7, p[2] + b2 * l * 0.3 + 0.025], [p[0] + a * l * 0.2, p[1] - l, p[2] + 0.01]], [w * 0.7, w, w * 0.8, w * 0.1], 4, 0.3); })); };
export const WEED: Paint = { c: (f) => (f.g % 3 ? '#4f6a3e' : '#6d7f42'), v: 0.16, top: 0.2, line: 0.8 };
/** Limpets and mussels where something lay long enough. */
export const barnacles = (list: readonly (readonly [V3, number])[]): Poly => join(...list.map(([p, r], i) => xf(loft([{ y: 0, r }, { y: r * 0.9, r: r * 0.42 }], { n: 6 }), { p, r: [0.5 - (i % 3) * 0.4, 0, (i % 2 ? -0.6 : 0.6) * Math.sign(p[0] || 1)] })));
export const SHELL: Paint = { c: (f) => (f.g % 3 ? '#a9a48f' : '#6f7685'), v: 0.12, top: 0.2 };

/** Rag of cloth on a panel bone, torn below. */
export const ragPaint = (top: string, hem: string, cols: number, from: number): Paint => ({ v: 0.13, top: 0.16, c: (f) => (clothRow(f.g, cols) >= from ? hem : top) });
export const rag = (w: number, len: number, seed: number, o: { cols?: number; rows?: number; tear?: number; curl?: number } = {}): Poly => cloth({ w0: w, w1: w * 0.94, len, cols: o.cols ?? 5, rows: o.rows ?? 5, thick: 0.02, curl: o.curl ?? 0.05, pleat: 0.01, hem: (u) => (o.tear ?? 0.14) * (Math.sin(u * 8 + seed) + 0.5 * Math.sin(u * 17 + seed * 2)) });

/** Icicles from a row of points. */
export const icicles = (list: readonly (readonly [V3, number])[]): Poly => join(...list.map(([p, l]) => horn([p, [p[0], p[1] - l * 0.5, p[2]], [p[0], p[1] - l, p[2]]], l * 0.17, 5)));
export const ICE: Paint = { c: (f) => (f.g % 4 === 0 ? '#e6f7fb' : f.g % 4 === 2 ? '#8fc4dc' : '#b9e0ec'), v: 0.06, top: 0.16, glow: 0.18 };
