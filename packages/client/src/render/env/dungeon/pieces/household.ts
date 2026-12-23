import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { extrude } from '../../kit/carpentry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, blaze, cutStone, dice, legs, linen, oak, oakDark, rust, type Piece, type Where } from './common.ts';

/** What forty-one people ate at, slept beside, wrote on and drank from. */
const SPINES = ['#5b2f28', '#3c4a3a', '#6b5a3a', '#2f3e4a', '#4d3b50', '#73603f', '#40332a'] as const;
const SHEET: Paint = { c: '#a89a78', v: 0.08, top: 0.08, surf: 'none' };

const table = (): Prop => [part(join(...[-0.36, 0, 0.36].map((z, i) => xf(block(5.3, 0.09, 0.35, { bev: 0.02 }), { p: [0, 0.82, z], r: [0, i * 0.004, 0] }))), oak), part(join(...[-1.9, 1.9].flatMap((x) => [xf(block(0.16, 0.78, 0.8, { y0: 0 }), { p: [x, 0, 0] }), xf(block(0.34, 0.1, 1.0, { y0: 0 }), { p: [x, 0, 0] })]), xf(block(3.8, 0.12, 0.1), { p: [0, 0.34, 0] })), oakDark)];
const bench = (): Prop => [part(join(xf(block(4.4, 0.07, 0.34, { bev: 0.02 }), { p: [0, 0.46, 0] })), oak), part(join(...[-1.7, 1.7].map((x) => xf(block(0.12, 0.44, 0.3, { y0: 0 }), { p: [x, 0, 0] }))), oakDark)];
function desk(): Prop {
  return [
    part(join(block(1.6, 0.1, 1.0, { y0: 0.76, bev: 0.02 }), ...[-0.7, 0.7].map((x) => xf(block(0.1, 0.78, 0.9, { y0: 0 }), { p: [x, 0, 0] })), xf(block(1.4, 0.4, 0.06), { p: [0, 0.55, -0.42] }), xf(block(0.9, 0.05, 0.62), { p: [-0.1, 1.02, 0.02], r: [-0.42, 0, 0] })), oak),
    part(join(xf(block(0.62, 0.03, 0.46), { p: [-0.1, 1.07, 0.03], r: [-0.42, 0, 0] }), xf(block(0.4, 0.02, 0.3), { p: [0.5, 0.87, 0.22], r: [0, 0.4, 0] })), SHEET),
    part(join(xf(loft([{ y: 0, r: 0.05 }, { y: 0.09, r: 0.035 }], { n: 7 }), { p: [0.62, 0.86, -0.2] }), xf(block(0.62, 0.05, 0.36, { bev: 0.02 }), { p: [0, 0.46, 0.92] }), xf(legs(0.24, 0.12, 0.46, 0.03), { p: [0, 0, 0.92] })), oakDark),
  ];
}
function bookcase(v: number): Prop {
  const q = dice(v + 300), H = 3.4, books: Poly[] = [], loose: Poly[] = [];
  for (let k = 0; k < 5; k++) for (let x = -1.92; x < 1.86;) { const w = 0.07 + q() * 0.09, h = 0.36 + q() * 0.18; if (q() < 0.13) { x += 0.16 + q() * 0.3; continue; } const lean = q() < 0.12 ? 0.24 : 0; books.push(xf(block(w, h, 0.28 + q() * 0.12, { y0: 0 }), { p: [x + w / 2 + lean * 0.12, 0.3 + k * 0.62, 0.02 + q() * 0.05], r: [0, 0, -lean] })); x += w + 0.012 + lean * 0.3; }
  for (let i = 0; i < 3; i++) loose.push(xf(block(0.3, 0.08, 0.22), { p: [(q() - 0.5) * 3, 3.46 + i * 0.05, 0], r: [0, q() * 3, 0] }));
  return [
    part(join(...[-2.02, 0, 2.02].map((x) => xf(block(0.1, H, 0.62, { y0: 0 }), { p: [x, 0, 0] })), xf(block(4.3, 0.18, 0.76, { bev: 0.04 }), { p: [0, H, 0] }), xf(block(4.2, 0.24, 0.7), { p: [0, 0.12, 0] }), ...[0, 1, 2, 3, 4].map((k) => xf(block(4.0, 0.05, 0.56), { p: [0, 0.28 + k * 0.62, 0] })), xf(block(4.0, H - 0.2, 0.05, { y0: 0.1 }), { p: [0, 0, -0.27] })), oakDark),
    part(join(...books, ...loose), { c: (f) => SPINES[(f.g / 6 | 0) % 7]!, v: 0.12, top: 0.1, surf: 'cloth' }),
  ];
}
const shelfLow = (v: number): Prop => { const q = dice(v + 20); return [part(join(...[-1.5, 1.5].map((x) => xf(block(0.1, 1.15, 0.6, { y0: 0 }), { p: [x, 0, 0] })), xf(block(3.2, 0.08, 0.68), { p: [0, 1.16, 0] }), xf(block(3, 0.06, 0.56), { p: [0, 0.55, 0] })), oakDark), part(join(...Array.from({ length: 9 }, (_, i) => xf(loft([{ y: 0, r: 0.09 }, { y: 0.1, r: 0.13 }, { y: 0.24, r: 0.1 }, { y: 0.3, r: 0.06 }, { y: 0.34, r: 0.07 }], { n: 9 }), { p: [-1.3 + (i % 5) * 0.62 + q() * 0.1, i < 5 ? 0.58 : 1.2, 0], s: 0.8 + q() * 0.4 }))), { c: (f) => ['#6b4a35', '#4f5a4a', '#7b6a4c'][(f.g / 11 | 0) % 3]!, v: 0.08, surf: 'plaster' })]; };
const lectern = (): Prop => [part(join(loft([{ y: 0, r: 0.4 }, { y: 0.12, r: 0.4 }, { y: 0.16, r: 0.14 }, { y: 0.9, r: 0.11 }, { y: 1.0, r: 0.2 }], { n: 8 }), xf(block(0.78, 0.06, 0.6), { p: [0, 1.14, 0.02], r: [-0.5, 0, 0] })), oakDark), part(join(...[-1, 1].map((s) => xf(block(0.33, 0.05, 0.46), { p: [s * 0.17, 1.2, 0.0], r: [-0.5, 0, s * 0.1] }))), SHEET)];
function pew(v: number): Prop {
  return [part(xf(join(xf(block(3.7, 0.07, 0.42, { bev: 0.015 }), { p: [0, 0.46, 0.02] }), xf(block(3.7, 0.62, 0.06), { p: [0, 0.72, -0.26], r: [-0.12, 0, 0] }), ...[-1.85, 1.85].map((x) => xf(extrude([[-0.34, 0], [0.32, 0], [0.32, 0.62], [0.1, 0.72], [-0.2, 1.08], [-0.36, 1.02]], -0.05, 0.05), { p: [x, 0, 0] })), xf(block(3.5, 0.1, 0.12), { p: [0, 0.98, -0.3] })), v === 1 ? { r: [0, 0, 0.05], p: [0, -0.04, 0] } : {}), oak)];
}
function stall(): Prop {
  const seat = (x: number): Poly[] => [xf(block(0.1, 1.45, 0.78, { y0: 0 }), { p: [x - 0.58, 0, 0] }), xf(block(1.06, 0.07, 0.5), { p: [x, 0.5, 0.05] }), xf(block(1.1, 0.12, 0.3), { p: [x, 1.02, 0.16] })];
  return [part(join(...seat(-1.16), ...seat(0), ...seat(1.16), xf(block(0.1, 1.45, 0.78, { y0: 0 }), { p: [1.76, 0, 0] }), xf(block(3.6, 2.5, 0.09, { y0: 0 }), { p: [0, 0, -0.38] }), xf(block(3.8, 0.16, 0.9, { bev: 0.04 }), { p: [0, 2.6, -0.02] }), ...Array.from({ length: 7 }, (_, i) => xf(loft([{ y: 0, r: 0.07 }, { y: 0.16, r: 0.05 }, { y: 0.32, r: 0.004 }], { n: 6 }), { p: [-1.7 + i * 0.566, 2.66, 0.3] }))), oakDark)];
}
const staves = (r: number, h: number): Poly => loft([{ y: 0, r: r * 0.82 }, { y: h * 0.25, r: r * 0.97 }, { y: h * 0.5, r }, { y: h * 0.75, r: r * 0.97 }, { y: h, r: r * 0.82 }], { n: 14 });
const hoops = (r: number, h: number): Poly => join(...[0.12, 0.34, 0.66, 0.88].map((t) => { const k = r * (0.82 + 0.18 * Math.sin(t * Math.PI)) + 0.012; return loft([{ y: h * t - 0.03, r: k }, { y: h * t + 0.03, r: k }], { n: 14, capTop: false, capBot: false }); }));
const barrel = (v: number): Prop => (v === 1 ? [part(xf(staves(0.44, 1.05), { r: [Math.PI / 2, 0, 0.0], p: [0, 0.42, -0.5] }), oak), part(xf(hoops(0.44, 1.05), { r: [Math.PI / 2, 0, 0], p: [0, 0.42, -0.5] }), rust)] : [part(staves(0.44, 1.05), oak), part(hoops(0.44, 1.05), rust)]);
function barrelRack(): Prop {
  const lie = (p: Poly, x: number, y: number): Poly => xf(p, { r: [Math.PI / 2, 0, 0], p: [x, y, -0.6] }), at: readonly (readonly [number, number])[] = [[-1.2, 0.56], [0, 0.56], [1.2, 0.56], [-0.6, 1.62], [0.6, 1.62]];
  return [part(join(...at.map(([x, y]) => lie(staves(0.5, 1.2), x, y))), oak), part(join(...at.map(([x, y]) => lie(hoops(0.5, 1.2), x, y))), rust), part(join(...[-0.5, 0.42].flatMap((z) => [xf(block(3.8, 0.12, 0.14, { y0: 0 }), { p: [0, 0, z] }), xf(block(3.2, 0.1, 0.12), { p: [0, 1.1, z] }), ...[-1.86, 1.86].map((x) => xf(block(0.14, 2.2, 0.14, { y0: 0 }), { p: [x, 0, z] }))])), oakDark)];
}
const tun = (): Prop => [part(xf(loft([{ y: 0, r: 1.02 }, { y: 0.7, r: 1.17 }, { y: 1.45, r: 1.2 }, { y: 2.2, r: 1.17 }, { y: 2.9, r: 1.02 }], { n: 22 }), { r: [Math.PI / 2, 0, 0], p: [0, 1.32, -1.45] }), oak), part(join(...[0.14, 0.7, 1.45, 2.2, 2.76].map((y) => xf(loft([{ y: y - 0.05, r: 1.215 - Math.abs(y - 1.45) * 0.125 + 0.03 }, { y: y + 0.05, r: 1.215 - Math.abs(y - 1.45) * 0.125 + 0.03 }], { n: 22, capTop: false, capBot: false }), { r: [Math.PI / 2, 0, 0], p: [0, 1.32, -1.45] })), xf(loft([{ y: 0, r: 0.05 }, { y: 0.22, r: 0.04 }], { n: 7 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.62, 1.42] })), rust), part(join(...[-0.95, 0.95].map((z) => xf(block(2.3, 0.5, 0.26, { y0: 0 }), { p: [0, 0, z] }))), oakDark)];
const crate = (v: number): Prop => { const q = dice(v + 5); return [part(block(0.92, 0.88, 0.92, { y0: 0.02 }), { ...oak, c: '#4a3828' }), part(join(...[-1, 1].flatMap((s) => [xf(block(1.0, 0.13, 0.05), { p: [0, 0.1, s * 0.48] }), xf(block(1.0, 0.13, 0.05), { p: [0, 0.84, s * 0.48] }), xf(block(0.05, 0.13, 1.0), { p: [s * 0.48, 0.1, 0] }), xf(block(0.05, 0.13, 1.0), { p: [s * 0.48, 0.84, 0] }), xf(block(0.12, 1.02, 0.05), { p: [0, 0.47, s * 0.485], r: [0, 0, 0.72 * (q() > 0.5 ? 1 : -1)] })])), oak)]; };
function hearth(_v: number, at: Where): Prop {
  const st = cutStone(at);
  return [
    part(join(...[-1, 1].map((s) => xf(block(0.66, 1.9, 1.0, { y0: 0, bev: 0.05 }), { p: [s * 1.4, 0, 0.05] })), xf(block(3.8, 0.42, 1.2, { bev: 0.08 }), { p: [0, 2.1, 0.08] }), xf(block(3.2, 0.3, 1.0, { bev: 0.05 }), { p: [0, 2.44, 0.02] }), xf(warp(block(3.0, Math.max(1.4, at.tall - 1.8), 0.84, { y0: 2.55 }), (x, y, z) => [x * (1 - Math.min(0.42, (y - 2.55) * 0.13)), y, z]), {}), xf(block(2.6, 0.12, 1.5), { p: [0, 0.03, 0.3] })), { ...st, fade: [0.2, 3.4, 0.7] }),
    part(xf(block(2.2, 1.9, 0.1, { y0: 0 }), { p: [0, 0, -0.38] }), { c: '#17120e', v: 0, top: 0, surf: 'none' }),
    part(join(xf(loft([{ y: -0.7, r: 0.11 }, { y: 0.7, r: 0.1 }], { n: 7 }), { r: [0, 0.2, Math.PI / 2], p: [0, 0.18, 0.05] }), xf(loft([{ y: -0.6, r: 0.1 }, { y: 0.6, r: 0.08 }], { n: 7 }), { r: [0.1, -0.5, Math.PI / 2], p: [0.1, 0.32, -0.02] })), { c: '#241a14', surf: 'bark' }),
    ...blaze([0, 0.24, 0], 0.5, 0.85, 4),
  ];
}
function sluice(): Prop {
  return [part(join(...[-1, 1].map((s) => xf(block(0.26, 2.7, 0.34, { y0: 0 }), { p: [s * 0.95, 0, 0] })), xf(block(2.3, 0.28, 0.4), { p: [0, 2.7, 0] })), oakDark), part(join(...[0, 1, 2, 3, 4].map((i) => xf(block(1.66, 0.36, 0.1), { p: [0, 0.2 + i * 0.38, 0.02 + (i % 2) * 0.02] }))), oak), part(join(xf(loft([{ y: 0, r: 0.07 }, { y: 1.5, r: 0.07 }], { n: 8 }), { p: [0, 1.7, 0] }), ...[0, 1, 2, 3].map((i) => xf(block(1.0, 0.07, 0.07), { p: [0, 3.2, 0], r: [0, (i * Math.PI) / 4, 0] }))), rust)];
}
const rail = (): Prop => [part(join(...[-0.9, 0, 0.9].map((x) => xf(block(0.12, 1.02, 0.12, { y0: 0 }), { p: [x, 0, 0] })), xf(block(2.0, 0.12, 0.14), { p: [0, 1.0, 0] }), xf(block(1.9, 0.08, 0.08), { p: [0, 0.5, 0] })), oak)];
const beam = (v: number): Prop => [part(warp(xf(block(0.34, 5.6, 0.36, { bev: 0.04 }), { r: [0, 0.5, Math.PI / 2 - 0.12], p: [0, 0.35, 0] }), (x, y, z) => [x, y + 0.06 * Math.sin(x * 2 + v), z]), oakDark), part(xf(block(0.2, 2.6, 0.22, { bev: 0.03 }), { r: [0.3, -0.8, Math.PI / 2 + 0.1], p: [0.9, 0.25, 1.0] }), { ...oakDark, c: '#2c211a' })];
function boat(): Prop {
  const hull = (k: number, y: number): Poly => loft([{ y: 0.06 + y, rx: 0.36 * k, rz: 1.5 * k }, { y: 0.34 + y, rx: 0.62 * k, rz: 1.8 * k }, { y: 0.62, rx: 0.74 * k, rz: 1.96 * k }], { n: 18, capTop: false });
  return [part(join(hull(1, 0), xf(hull(0.92, 0.06), { s: [-1, 1, 1] })), oak), part(join(...[-0.7, 0.5].map((z) => xf(block(1.24, 0.06, 0.26), { p: [0, 0.46, z] })), xf(block(0.07, 0.05, 2.3), { p: [0.4, 0.56, 0.1], r: [0.03, 0.2, 0] })), oakDark), part(xf(loft([{ y: 0, rx: 0.5, rz: 1.5 }, { y: 0.01, rx: 0.49, rz: 1.48 }], { n: 14 }), { p: [0, 0.2, 0] }), { c: '#1c2625', v: 0, top: 0, surf: 'none' })];
}
const net = (): Prop => { const lines: Poly[] = []; for (let i = 0; i <= 8; i++) { const x = -1.2 + i * 0.3, sag = 0.5 * Math.cos((x / 1.2) * 1.2); lines.push(tube([[x, 1.1, 0.1], [x * 0.96, 0.4 - sag * 0.4, 0.22], [x * 0.9, -0.5 - sag, 0.12]], [0.012, 0.012, 0.012], 3)); lines.push(tube([[-1.2, 1.05 - i * 0.2, 0.12], [0, 0.85 - i * 0.24, 0.24], [1.2, 1.05 - i * 0.2, 0.12]], [0.012, 0.012, 0.012], 3)); } return [part(join(...lines), { c: '#6d6047', v: 0.1, surf: 'none' }), part(join(...[-0.9, -0.2, 0.5, 1.0].map((x) => xf(rock(dice(4), 0.07, { detail: 1, cuts: 0 }), { p: [x, 1.08, 0.14] }))), oak)]; };
const sign = (): Prop => [part(join(xf(block(1.5, 0.95, 0.07, { bev: 0.02 }), { r: [0, 0, 0.03], p: [0, 0, 0.08] }), xf(block(1.6, 0.1, 0.12), { p: [0, 0.5, 0.07] })), oak), part(join(...[0, 1, 2, 3].map((i) => xf(block(1.05 - (i % 2) * 0.3, 0.045, 0.01), { p: [-0.08, 0.26 - i * 0.17, 0.125], r: [0, 0, 0.03] }))), { c: '#1f1712', v: 0, surf: 'none' })];
const books = (v: number): Prop => { const q = dice(v + 31), list: Poly[] = []; let y = 0; for (let i = 0; i < 5 + v; i++) { const h = 0.06 + q() * 0.05; list.push(xf(block(0.36 + q() * 0.12, h, 0.27 + q() * 0.06), { p: [(q() - 0.5) * 0.1, y + h / 2, (q() - 0.5) * 0.1], r: [0, q() * 0.9, 0] })); y += h; } for (let i = 0; i < 4; i++) { const a = q() * TAU; list.push(xf(block(0.36, 0.08, 0.27), { p: [Math.sin(a) * 0.55, 0.04, Math.cos(a) * 0.55], r: [0, q() * 3, 0] })); } return [part(join(...list), { c: (f) => (Math.abs(f.ny) < 0.3 && f.g % 6 < 2 ? '#a3946f' : SPINES[(f.g / 6 | 0) % 7]!), v: 0.1, surf: 'cloth' })]; };
const pages = (v: number): Prop => { const q = dice(v + 51); return [part(join(...Array.from({ length: 11 }, () => { const a = q() * TAU, d = Math.sqrt(q()) * 1.5; return warp(xf(block(0.26, 0.012, 0.36), { p: [Math.sin(a) * d, 0.014 + q() * 0.02, Math.cos(a) * d], r: [0, q() * 6, 0] }), (x, y, z) => [x, y + 0.03 * Math.max(0, Math.sin(x * 9 + z * 7)), z]); })), SHEET)]; };
const rug = (v: number): Prop => { const w = v ? 2.2 : 3.4, d = v ? 5.4 : 2.4; return [part(join(xf(block(w, 0.02, d), { p: [0, 0.012, 0] })), { c: v ? '#4b2427' : '#5a4430', v: 0.05, surf: 'cloth' }), part(join(xf(block(w - 0.4, 0.024, 0.09), { p: [0, 0.014, d / 2 - 0.22] }), xf(block(w - 0.4, 0.024, 0.09), { p: [0, 0.014, -d / 2 + 0.22] }), xf(block(0.09, 0.024, d - 0.4), { p: [w / 2 - 0.22, 0.014, 0] }), xf(block(0.09, 0.024, d - 0.4), { p: [-w / 2 + 0.22, 0.014, 0] })), { c: '#7c6636', v: 0.05, surf: 'cloth' })]; };
function banner(v: number): Prop {
  const field = v ? '#263c42' : '#4d2024';
  return [part(xf(loft([{ y: -0.95, r: 0.045 }, { y: 0.95, r: 0.045 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [0, 0.02, 0.22] }), rust), part(xf(cloth({ w0: 1.6, w1: 1.42, len: 2.9, cols: 6, rows: 7, thick: 0.03, belly: 0.12, pleat: 0.03, hem: (u) => 0.25 * Math.sin(u * 8) + 0.3 * Math.abs(u) }), { p: [0, 0, 0.22] }), { c: field, v: 0.07, surf: 'cloth', sway: (_x, y) => Math.max(0, -y) * 0.012 }), part(join(xf(block(0.13, 1.5, 0.02), { p: [0, -1.2, 0.33] }), xf(tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * TAU; return [Math.sin(a) * 0.36, -1.0 + Math.cos(a) * 0.36, 0.34]; }), Array.from({ length: 13 }, () => 0.035), 4), {})), { c: '#8a733f', v: 0.05, surf: 'cloth' })];
}
const plate = (): Prop => [part(join(...[-0.8, 0, 0.7].map((x, i) => xf(loft([{ y: 0, r: 0.12 }, { y: 0.03, r: 0.16 }], { n: 12 }), { p: [i % 2 ? 0.2 : -0.18, 0, x] })), xf(loft([{ y: 0, r: 0.06 }, { y: 0.16, r: 0.07 }], { n: 9 }), { p: [0.1, 0, 0.36] }), xf(loft([{ y: 0, r: 0.06 }, { y: 0.16, r: 0.07 }], { n: 9 }), { r: [0, 0, 1.5], p: [-0.2, 0.07, -0.5] })), { c: '#6c665a', v: 0.08, top: 0.2, surf: 'metal' })];
const crucible = (): Prop => [part(loft([{ y: 0, r: 0.2 }, { y: 0.1, r: 0.3 }, { y: 0.45, r: 0.36 }, { y: 0.5, r: 0.38 }], { n: 12 }), rust)];

export const HOUSEHOLD: Readonly<Record<string, Piece>> = {
  table: { bake: true, build: table }, bench: { hide: 45, build: bench }, desk: { hide: 50, build: desk }, bookcase: { variants: 3, bake: true, build: bookcase }, shelf_low: { variants: 2, build: shelfLow }, lectern: { build: lectern }, pew: { variants: 2, build: pew }, stall: { bake: true, build: stall },
  barrel: { variants: 2, build: barrel }, barrel_rack: { bake: true, build: barrelRack }, tun: { bake: true, build: tun }, crate: { variants: 2, build: crate }, hearth: { bake: true, build: hearth }, sluice: { bake: true, build: sluice }, rail: { build: rail }, beam: { variants: 2, bake: true, build: beam }, boat: { build: boat }, net: { hide: 34, build: net }, sign: { hide: 40, build: sign },
  book_pile: { variants: 3, hide: 34, build: books }, pages: { variants: 3, hide: 34, build: pages }, rug: { variants: 2, bake: true, build: rug }, banner: { variants: 2, bake: true, build: banner }, plate: { hide: 26, build: plate }, crucible: { build: crucible },
};
export { linen };
