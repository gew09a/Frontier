import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Facet, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, type Prop } from '../../env/kit/prop.ts';
import { skin } from '../../env/kit/carpentry.ts';

/** What people have built on the Western Moors: low, long, of the stone that lies about, with the moor itself laid on for a roof. Three looks and a burnt one; the door looks to +z, 16.5 m long. */
const WALL = ['#8b857b', '#7a756e', '#9a9286', '#6c6864'], TURF = ['#5f5a38', '#6d6340', '#55512f', '#74543f'], HEATH = ['#7a4c66', '#86597a', '#6b4258'];
export function moorhouse(v: number): Prop {
  const r = mulberry32(900 + v * 41), burnt = v === 3, L = 16.2, D = 6.4, H = 2.15, out: Prop = [], pick = (l: readonly string[], k: number): string => l[Math.abs(Math.floor(k)) % l.length]!;
  const wall = loft([{ y: -1.6, rx: L / 2 + 0.25, rz: D / 2 + 0.25, sq: 0.72 }, { y: 0.1, rx: L / 2 + 0.12, rz: D / 2 + 0.12, sq: 0.72 }, { y: 1.1, rx: L / 2, rz: D / 2, sq: 0.72 }, { y: H, rx: L / 2 - 0.14, rz: D / 2 - 0.14, sq: 0.72 }], { n: 28 });
  out.push(part(wall, { c: (f: Facet) => pick(WALL, f.g * 1.7 + f.y * 3), v: 0.10, top: 0.1, surf: 'stone', fade: [-0.2, 0.9, 0.62] }));
  // Field stones let into the foot and the corners: nobody has hewn any of it.
  const stones: Poly[] = []; for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, k = 1 / Math.max(Math.abs(Math.cos(a)) ** 1 * 0.99, Math.abs(Math.sin(a)) * 0.99, 0.72), x = Math.cos(a) * k * (L / 2 + 0.05), z = Math.sin(a) * k * (D / 2 + 0.05); if (z > 2 && Math.abs(x - 1.2) < 1.3) continue; stones.push(xf(rock(r, 0.34 + r() * 0.34, { detail: 1, cuts: 4, squash: [1.3, 0.75, 0.8] }), { p: [Math.max(-L / 2 - 0.1, Math.min(L / 2 + 0.1, x)), r() * r() * 1.7, Math.max(-D / 2 - 0.1, Math.min(D / 2 + 0.1, z))], r: [0, r() * 6, 0] })); }
  out.push(part(join(...stones), { c: (f: Facet) => pick(WALL, f.g * 0.37), v: 0.12, top: 0.16, surf: 'stone' }));
  // The roof comes down to where a child can touch it; its back sags, its ends are round, and it has grown.
  const COLS = 22, ROWS = 12, rise = 3.35 + 0.3 * r(), lump = Array.from({ length: 40 }, () => r() - 0.5), e = (i: number): number => i / COLS * 2 - 1;
  const at = (i: number, j: number): V3 => { const u = e(i), w = j / ROWS * 2 - 1, end = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 5)), y = H - 0.35 + (rise - 0.42 * (1 - u * u)) * (1 - Math.abs(w) ** 1.55) * (0.30 + 0.70 * end) + 0.16 * lump[(i * 7 + j * 3) % 40]!; return [u * (L / 2 + 0.55), y, w * (D / 2 + 0.75) * (0.55 + 0.45 * end) + 0.06 * lump[(i * 3 + j * 11) % 40]!]; };
  if (!burnt) {
    out.push(part(skin(COLS, ROWS, at, 50, true), { c: (f: Facet) => { const k = Math.sin(f.x * 1.3 + v) + Math.sin(f.z * 1.9 + f.x * 0.6 + v * 2); return k > 0.75 ? pick(HEATH, f.g) : pick(TURF, f.g * 1.3); }, v: 0.14, top: 0.2, surf: 'turf' }), part(skin(COLS, ROWS, (i, j) => { const p = at(i, j); return [p[0], p[1] - 0.34, p[2]]; }, 50), { c: '#3e3527', v: 0.1, top: 0 }));
    // Ropes over it with stones at their ends, against the wind.
    for (let k = 0; k < 6; k++) { const i = 3 + k * 3.2, line: V3[] = Array.from({ length: 9 }, (_, j) => { const p = at(Math.round(i), Math.round(j / 8 * ROWS)); return [p[0], p[1] + 0.07, p[2]]; }); out.push(part(tube(line, line.map(() => 0.055), 4), { c: '#8d7a58', v: 0.08, top: 0.1 })); for (const q of [line[0]!, line[8]!]) out.push(part(xf(rock(r, 0.27, { detail: 0, cuts: 3 }), { p: [q[0], q[1] - 0.42, q[2] + Math.sign(q[2]) * 0.06] }), { c: '#8a847a', v: 0.1, top: 0.15, surf: 'stone' })); }
    out.push(part(xf(loft([{ y: 0, rx: 0.62, rz: 0.6, sq: 0.6 }, { y: 1.5, rx: 0.5, rz: 0.48, sq: 0.6 }], { n: 9 }), { p: [-L * 0.28, H + rise - 1.15, 0.1] }), { c: (f: Facet) => pick(WALL, f.g), v: 0.12, top: 0.2, surf: 'stone' }));
  } else {
    const beams: Poly[] = []; for (let k = 0; k < 9; k++) { const x = -L / 2 + 1.2 + k * 1.75, lean = (r() - 0.5) * 0.9, h = rise * (0.55 + 0.5 * r()); for (const s of [-1, 1]) if (r() > 0.25) beams.push(tube([[x, H - 0.2, s * (D / 2 - 0.1)], [x + lean * 0.6, H + h * 0.6, s * D * 0.18], [x + lean, H + h, s * 0.1]], [0.15, 0.12, 0.06], 5)); }
    out.push(part(join(...beams, tube([[-L / 2 + 1, H + rise * 0.7, 0], [-1, H + rise * 0.9, 0.1], [2.4, 1.0, 0.9]], [0.17, 0.16, 0.1], 5)), { c: '#241f1d', v: 0.12, top: 0.06, surf: 'timber' }), part(xf(block(L - 1.6, 0.5, D - 1.4, { y0: 0 }), { p: [0, 0.05, 0] }), { c: '#2d2826', v: 0.18, top: 0.1, surf: 'earth' }));
  }
  // The door: two uprights, a stone across, boards of a wreck; and two holes with light in them.
  const z = D / 2 + 0.06, x = 1.2; out.push(part(join(xf(block(0.42, 2.0, 0.7, { y0: -0.3 }), { p: [x - 0.85, 0, z] }), xf(block(0.46, 1.95, 0.7, { y0: -0.3 }), { p: [x + 0.85, 0, z], r: [0, 0.06, 0.02] }), xf(block(2.5, 0.46, 0.85), { p: [x, 1.86, z], r: [0, 0, 0.025] })), { c: '#958e82', v: 0.1, top: 0.15, surf: 'stone' }), part(xf(block(1.35, 1.72, 0.12, { y0: 0 }), { p: [x, 0.02, z + 0.08] }), { c: burnt ? '#1c1817' : '#4d3c2e', v: 0.1, top: 0.05, surf: 'timber' }));
  if (!burnt) for (const w of [-4.6, -2.0, 5.2]) out.push(part(xf(block(0.62, 0.5, 0.1), { p: [w, 1.12, D / 2 + 0.10] }), { c: '#ffb95e', glow: 0.7, v: 0.02, top: 0 }), part(xf(block(1.0, 0.2, 0.3), { p: [w, 1.5, D / 2 + 0.08] }), { c: '#958e82', v: 0.1, top: 0.15, surf: 'stone' }));
  return out;
}
/** A standing stone one metre high, to be made as high as it is: split from a bed of rock, broad and thin, its top broken off aslant. */
export function rowStone(v: number): Prop {
  const r = mulberry32(300 + v * 17), w = 0.21 + r() * 0.10, body = xf(rock(r, 1, { detail: 2, cuts: 13, depth: 0.40, rough: 0.14, squash: [w * 1.12, 0.74, 0.16 + r() * 0.05], size: 4 }), { p: [0, 0.40, 0], r: [0, 0, (r() - 0.5) * 0.18] }), foot = xf(rock(r, 0.2, { detail: 1, cuts: 4, squash: [1.3, 0.6, 1] }), { p: [(r() - 0.5) * 0.4, 0, 0.12] });
  return [part(join(body, foot), { c: (f: Facet) => (f.y < 0.08 ? '#5d5a3c' : f.ny > 0.55 ? '#77774c' : ['#8f887d', '#7c766e', '#9c9589', '#8a6a50'][Math.floor(f.g * 1.7) % 9 === 3 ? 3 : f.g % 3]!), v: 0.1, top: 0.2, surf: 'stone', crease: 24, fade: [0, 0.3, 0.7] })];
}
/** One link of the chains the Vhar have laid on the giant: 5 m long, iron as thick as a man's body. It lies along z. */
export const chainLink = (): Prop => { const N = 14, line: V3[] = Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * 1.05, 0, Math.sin(a) * 2.35 + Math.sign(Math.sin(a)) * 0.35 * Math.abs(Math.sin(a))]; }); return [part(tube(line, line.map(() => 0.38), 6), { c: (f: Facet) => (f.g % 5 === 2 ? '#6a4a36' : '#3c3a3d'), v: 0.12, top: 0.22, surf: 'metal' })]; };
/** What hangs down from his neck: forty metres of red, torn at its end, on a beam. Hangs from y = 0. */
export function greatBanner(): Prop {
  const r = mulberry32(77), W = 13, L = 38, COLS = 14, ROWS = 26, torn = Array.from({ length: COLS + 1 }, (_, i) => (i % 3 === 1 ? 4 : 0) + r() * 4);
  // One sheet in long folds; only its last third is torn, and the edges curl back.
  const at = (i: number, j: number): V3 => { const u = i / COLS * 2 - 1, t = j / ROWS, y = -t * (L - torn[i]! * t ** 6); return [u * W / 2 * (1 - 0.07 * t) + 0.25 * Math.sin(t * 9 + i), y, 0.55 * Math.sin(u * 7.5 + 0.9 * t) * (0.35 + t) + 2.2 * Math.sin(t * Math.PI * 0.9) - 0.9 * u * u * t]; };
  const red = join(skin(COLS, ROWS, at, 70), skin(COLS, ROWS, (i, j) => { const q = at(i, j); return [q[0], q[1], q[2] - 0.2]; }, 70, true));
  const sway = (_x: number, y: number): number => Math.min(1, Math.max(0, -y / L)) * 0.45, mark = (pts: readonly (readonly [number, number])[], z: number): Poly => { const p: number[] = [], f: number[] = [], g: number[] = []; for (const [x, y] of pts) p.push(x, y, z); for (let i = 1; i < pts.length - 1; i++) { f.push(0, i, i + 1); g.push(0); } return { p, f, g, crease: 0 } as Poly; };
  const horn = (s: number): Poly => tube([[s * 1.3, -14.5, 3.1], [s * 3.9, -13.2, 3.0], [s * 4.6, -9.8, 2.8], [s * 3.3, -6.6, 2.3]], [0.85, 0.8, 0.55, 0.12], 5, 0.35);
  return [part(red, { c: (f: Facet) => (Math.abs(f.x) > W * 0.42 ? '#3a1414' : f.y < -L * 0.82 ? '#641815' : '#8a211b'), v: 0.03, top: 0, surf: 'cloth', crease: 70, sway }), part(join(horn(-1), horn(1), mark([[-2.2, -14], [0, -12.6], [2.2, -14], [1.5, -18.5], [0, -21.5], [-1.5, -18.5]], 3.5)), { c: '#1d1312', v: 0.04, top: 0, sway }),
    part(join(tube([[-W / 2 - 2, 0.3, 0], [W / 2 + 2, 0.3, 0]], [0.55, 0.5], 7), ...[-1, 1].map((s) => tube([[s * (W / 2 + 1.6), 0.2, 0], [s * (W / 2 + 3.4), 1.2, 0.3], [s * (W / 2 + 3.8), 3.6, 0.2]], [0.6, 0.45, 0.08], 6))), { c: '#4b3a2c', v: 0.1, top: 0.15, surf: 'timber' })];
}
