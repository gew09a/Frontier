import { OUTLINES } from '../../parts.ts';
import { block, dome, jewel, join, plaque, rock, mulberry32, stud, tube, warp, xf, type Paint, type Poly, type V3 } from '../kit.ts';
import { cloth_, gem_, mix, plate_, trim_ } from '../palettes.ts';
import type { Piece, Tailor } from '../types.ts';
import { blaze_, cord_, gold_, iron_, letters, light_, oak, steel_ } from './forms.ts';

/** Shields, on the left arm, their face to +z of the hand. */

type P2 = [number, number];
export const shield = (build: (b: Tailor) => void): Piece => ({ home: 'warrior', build: (b) => b.own(() => build(b)) });
const AT = { p: [0.02, 0, 0.1] as V3 };
const bend = (k: number) => (x: number, y: number, z: number): V3 => [x, y, z - x * x * k];
/** Everything on it is bent with it. */
export const onShield = (b: Tailor, p: Poly, paint: Paint, k = 0.55): void => b.part('handL', xf(warp(p, bend(k)), AT), paint);
/** Board with a rim: rim, then the sunk field, then the back. */
export const board = (b: Tailor, o: P2[], rim: Paint['c'], field: string, k = 0.55, depth = 0.02): void => { const c = rim as string; onShield(b, dome(o, [{ s: 0.98, z: -0.02 }, { s: 1, z: depth }, { s: 0.89, z: depth + 0.024 }, { s: 0.86, z: depth }, { s: 0.4, z: depth + 0.035 }], 0.02), { v: 0.045, top: 0.08, c: (f) => (f.g < o.length * 3 ? c : f.g < o.length * 4 + 1 ? field : '#4f3626') }, k); };
const heater = (w: number, h: number): P2[] => [[0, -h * 0.55], [w * 0.3, -h * 0.34], [w * 0.47, -h * 0.06], [w * 0.5, h * 0.4], [w * 0.2, h * 0.43], [0, h * 0.46], [-w * 0.2, h * 0.43], [-w * 0.5, h * 0.4], [-w * 0.47, -h * 0.06], [-w * 0.3, -h * 0.34]];
export const tower = (w: number, h: number): P2[] => [[0, -h * 0.52], [w * 0.36, -h * 0.44], [w * 0.5, -h * 0.26], [w * 0.5, h * 0.3], [w * 0.36, h * 0.44], [0, h * 0.5], [-w * 0.36, h * 0.44], [-w * 0.5, h * 0.3], [-w * 0.5, -h * 0.26], [-w * 0.36, -h * 0.44]];
/** A painted band from one point to another, following the swell of a field that is `w` and `h` from its middle to its rim. */
const across = (a: P2, c: P2, half: number, w: number, h: number): Poly => {
  const n = 9, len = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / len, ny = (c[0] - a[0]) / len, out: Poly = { p: [], f: [], g: [] };
  for (let i = 0; i <= n; i++) for (const k of [-1, 0, 1]) {
    const x = a[0] + ((c[0] - a[0]) * i) / n + nx * half * k, y = a[1] + ((c[1] - a[1]) * i) / n + ny * half * k, s = Math.max(Math.abs(x) / w, Math.abs(y) / h);
    out.p.push(x, y, 0.066 - 0.035 * Math.min(1, Math.max(0, (s - 0.4) / 0.46)));
  }
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const q = i * 3 + k; out.f.push(q, q + 3, q + 4, q, q + 4, q + 1); out.g.push(i, i); }
  return out;
};
/** Where a point of the face lies in front of the arm. */
const flat = (x: number, y: number, z = 0.05): V3 => [x, y, z];

export const shields: readonly Piece[] = [
  shield((b) => {
    // Four planks from a barn door, two cross pieces, rope.
    const w = { c: oak(b.pal), v: 0.16 }; for (const [i, h] of [0.62, 0.72, 0.69, 0.6].entries()) onShield(b, xf(block(0.135, h, 0.034, { bev: 0.008 }), { p: [-0.21 + i * 0.14, (i % 2 ? 0.02 : -0.02), 0], r: [0, 0, (i - 1.5) * 0.02] }), w, 0.2); onShield(b, join(...[-0.18, 0.17].map((y) => xf(block(0.56, 0.075, 0.03, { bev: 0.006 }), { p: [0, y, 0.03], r: [0, 0, y * 0.25] }))), { c: mix(oak(b.pal), '#2a1d17', 0.35), v: 0.12 }, 0.2); onShield(b, join(tube([[-0.28, -0.13, 0.03], [-0.1, 0.0, 0.058], [0.08, 0.12, 0.058], [0.28, 0.23, 0.03]], [0.014], 5), tube([[-0.28, 0.2, 0.03], [0.0, 0.03, 0.064], [0.28, -0.15, 0.03]], [0.014], 5)), cord_(b.pal), 0.2); b.fine(() => onShield(b, join(...[-0.21, -0.07, 0.07, 0.21].flatMap((x) => [-0.18, 0.17].map((y) => xf(stud(0.014), { p: [x, y, 0.045] })))), iron_(b.pal), 0.2));
  }),
  shield((b) => { const o = OUTLINES.round(0.37, 12); board(b, o, b.pal.metalDark, oak(b.pal), 0.35); onShield(b, join(...[-0.18, -0.06, 0.06, 0.18].map((x) => xf(block(0.012, 0.6 - Math.abs(x) * 0.8, 0.01), { p: [x, 0, 0.047] }))), { c: mix(oak(b.pal), '#20160f', 0.5), line: 0 }, 0.35); onShield(b, xf(dome(OUTLINES.round(0.1, 9), [{ s: 1, z: 0 }, { s: 0.85, z: 0.045 }, { s: 0.4, z: 0.078 }], 0.01), { p: [0, 0, 0.042] }), iron_(b.pal), 0.35); b.fine(() => onShield(b, join(...Array.from({ length: 8 }, (_, i) => xf(stud(0.018), { p: [Math.cos(i * 0.785 + 0.4) * 0.345, Math.sin(i * 0.785 + 0.4) * 0.345, 0.034] }))), plate_(b.pal.metal), 0.35)); }),
  shield((b) => {
    const o = heater(0.62, 0.88); board(b, o, b.pal.metal, b.pal.main); onShield(b, across([-0.238, 0.184], [0.232, -0.151], 0.074, 0.31, 0.4), { ...cloth_(b.pal.pale), line: 0 }); onShield(b, xf(dome(OUTLINES.round(0.062, 8), [{ s: 1, z: 0 }, { s: 0.7, z: 0.036 }], 0.01), { p: [0, 0.03, 0.06] }), trim_(b.pal.trim));
  }),
  shield((b) => {
    // Tall, its rim engraved, and his arms standing out from it in metal.
    const o = tower(0.62, 1.12); board(b, o, b.pal.trim, b.pal.main); onShield(b, join(...[-1, 1].map((s) => tube([[s * 0.235, -0.3, 0.05], [s * 0.25, 0, 0.055], [s * 0.235, 0.3, 0.05], [0, 0.42, 0.055]], [0.012], 4))), trim_(b.pal.trim)); onShield(b, join(xf(dome([[0, -0.21], [0.07, -0.12], [0.115, 0.02], [0.1, 0.15], [0.04, 0.09], [0, 0.17], [-0.04, 0.09], [-0.1, 0.15], [-0.115, 0.02], [-0.07, -0.12]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.04 }], 0.01), { p: flat(0, 0.02, 0.052) }), ...[-1, 1].map((s) => xf(block(0.03, 0.16, 0.026, { tx: 0.3, bev: 0.004 }), { p: flat(s * 0.13, 0.19, 0.055), r: [0, 0, -s * 0.5] }))), steel_(b.pal)); onShield(b, xf(jewel(0.032, 1.3), { p: flat(0, 0.03, 0.1) }), gem_(b.pal)); b.fine(() => onShield(b, join(...o.map(([x, y]) => xf(stud(0.02), { p: [x * 0.945, y * 0.945, 0.04] }))), steel_(b.pal)));
  }),
  shield((b) => {
    const plates: [P2[], string][] = [[[[0.02, 0.06], [0.3, 0.12], [0.31, 0.38], [0.02, 0.5]], b.pal.metal], [[[-0.02, 0.06], [-0.02, 0.5], [-0.31, 0.38], [-0.3, 0.12]], b.pal.metalDark], [[[0.02, 0.0], [0.02, -0.56], [0.24, -0.34], [0.31, 0.06]], b.pal.metalDark], [[[-0.02, 0.0], [-0.31, 0.06], [-0.24, -0.34], [-0.02, -0.56]], b.pal.metal]];
    onShield(b, dome(tower(0.6, 1.02), [{ s: 1, z: -0.01 }, { s: 1, z: 0.012 }], 0.012), { c: (f) => (f.nz > 0 && b.pal.lit ? b.pal.gem : f.nz > 0 ? b.pal.dark : '#3a2a24'), glow: (f) => (f.nz > 0.5 && b.pal.lit ? 0.9 : 0) }); for (const [o, c] of plates) onShield(b, dome(o, [{ s: 1.04, z: 0.01 }, { s: 1.04, z: 0.034 }, { s: 0.82, z: 0.056 }], 0), plate_(c)); onShield(b, xf(rock(mulberry32(8), 0.09, { detail: 1, cuts: 5, squash: [1, 1.2, 0.6] }), { p: flat(0, 0.04, 0.06) }), blaze_(b.pal)); onShield(b, join(...[0, 1, 2, 3].map((i) => xf(tube([[0.07, 0.0, 0.0], [0.13, 0.03, 0.03], [0.1, 0.09, 0.055]], [0.022, 0.02, 0.004], 4), { r: [0, 0, i * 1.571 + 0.785], p: flat(0, 0.04, 0.05) }))), steel_(b.pal)); onShield(b, join(xf(letters(0, 0, 1, 0, 2.2), { p: flat(0.16, 0.27, 0.062) }), xf(letters(0.05, 0.05, 1, 0, 2.2), { p: flat(-0.16, 0.22, 0.062) }), xf(letters(0, 0, 1, 0, 2.2), { p: flat(0.14, -0.2, 0.062) }), xf(letters(0.05, 0.05, 1, 0, 2.2), { p: flat(-0.14, -0.25, 0.062) })), light_(b.pal));
  }),
  shield((b) => {
    // A wall, and it is looking at you.
    const o: P2[] = [[0, -0.62], [0.24, -0.46], [0.37, -0.16], [0.4, 0.2], [0.34, 0.5], [0.16, 0.44], [0, 0.56], [-0.16, 0.44], [-0.34, 0.5], [-0.4, 0.2], [-0.37, -0.16], [-0.24, -0.46]]; board(b, o, b.pal.trim, b.pal.metalDark, 0.5, 0.03); const s2 = (f: (s: number) => Poly): Poly => join(f(1), f(-1));
    onShield(b, xf(dome([[-0.028, 0], [0.028, 0], [0.066, -0.2], [0, -0.25], [-0.066, -0.2]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.07 }], 0.01), { p: flat(0, 0.15, 0.06) }), steel_(b.pal), 0.5); onShield(b, s2((s) => xf(tube([[0.02, 0.0, 0.03], [0.11, 0.035, 0.055], [0.22, 0.11, 0.045], [0.31, 0.24, 0.03]], [0.034, 0.045, 0.036, 0.006], 5), { p: flat(0, 0.16, 0.05), s: [s, 1, 1] })), trim_(b.pal.trim), 0.5); onShield(b, s2((s) => xf(dome([[-0.06, -0.02], [0.0, -0.045], [0.065, 0.0], [0.05, 0.035], [-0.05, 0.02]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.02 }], 0.01), { p: flat(s * 0.12, 0.09, 0.065), s: [s, 1, 1] })), blaze_(b.pal), 0.5); onShield(b, xf(dome([[-0.13, 0.03], [-0.06, -0.05], [0.06, -0.05], [0.13, 0.03], [0.05, 0.02], [-0.05, 0.02]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.016 }], 0.01), { p: flat(0, -0.19, 0.062) }), { ...blaze_(b.pal), glow: 0.7 }, 0.5); onShield(b, join(...[-3, -2, -1, 0, 1, 2, 3].map((i) => xf(plaque(0.026, 0.075 - Math.abs(i) * 0.008, 0.026), { p: flat(i * 0.058, -0.36 + Math.abs(i) * 0.035, 0.05) }))), steel_(b.pal), 0.5); onShield(b, xf(jewel(0.045, 1.4), { p: flat(0, 0.36, 0.085) }), blaze_(b.pal), 0.5); onShield(b, join(...Array.from({ length: 7 }, (_, i) => xf(block(0.03, 0.12 - Math.abs(i - 3) * 0.014, 0.02, { y0: 0.05, tx: 0.2 }), { p: flat(0, 0.36, 0.06), r: [0, 0, (i - 3) * 0.42] }))), trim_(b.pal.trim), 0.5);
  }),
];
