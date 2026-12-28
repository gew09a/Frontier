import { block, cloth, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { skin, type Detail } from '../../kit/carpentry.ts';
import { archStones } from '../../kit/places/masonry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { dice, TAU, type Piece } from './common.ts';

import { ARCADE } from '@frontier/shared';
import { arch } from '../world/gothic.ts';

/** What the house is furnished with: tables that have slid, beds, coffins, a kitchen, a tomb people leave pennies on. */
const Q = Math.PI / 2;
const oak: Paint = { c: (f) => (f.g % 5 === 0 ? '#6a5640' : f.g % 3 ? '#4a3c2d' : '#564531'), v: 0.09, top: 0.2, surf: 'timber' }, wetOak: Paint = { c: (f) => (f.g % 4 === 0 ? '#4c4338' : '#393429'), v: 0.09, top: 0.24, surf: 'timber' };
const linen: Paint = { c: (f) => (f.g % 6 === 0 ? '#9c9784' : '#b5af9b'), v: 0.05, top: 0.14, surf: 'cloth' }, sodden: Paint = { c: (f) => (f.g % 4 === 0 ? '#66685a' : '#7b7b6a'), v: 0.08, top: 0.2, surf: 'cloth' };
const iron: Paint = { c: (f) => (f.g % 3 ? '#474948' : '#383a3a'), v: 0.08, top: 0.22, surf: 'metal' }, copper: Paint = { c: (f) => (f.g % 3 ? '#a5673a' : '#7d4e2f'), v: 0.12, top: 0.32, surf: 'metal' }, clay: Paint = { c: (f) => (f.g % 3 ? '#8f8a79' : '#a39c88'), v: 0.05, top: 0.14, surf: 'plaster' };
const stone: Paint = { c: (f) => ['#7d7a6b', '#6d6a5c', '#8a8574'][f.g % 3]!, v: 0.07, top: 0.16, surf: 'stone' }, trim: Paint = { c: (f) => (f.g % 4 === 1 ? '#a69d88' : '#918875'), v: 0.05, top: 0.16, surf: 'stone' }, wax: Paint = { c: '#d3c8a6', v: 0.04, top: 0.1, surf: 'plaster' }, flame: Paint = { c: '#ffd58c', glow: 1, v: 0, top: 0, surf: 'none' };
const plate = (x: number, y: number, z: number, d: Detail): Poly => xf(loft([{ y: 0, r: 0.07 }, { y: 0.015, r: 0.14 }, { y: 0.03, r: 0.15 }], { n: d ? 5 : 9 }), { p: [x, y, z] });

/** Six metres of table with its benches. 0: laid. 1: everything has slid to one end. 2: nothing on it but water. */
function longTable(v: number, d: Detail): Prop {
  const q = dice(v + 900), wood: Poly[] = [], out: Prop = [];
  for (let i = 0; i < 3; i++) wood.push(xf(block(6, 0.08, 0.32, { bev: 0 }), { p: [0, 0.84, -0.34 + i * 0.34] }));
  for (const x of [-2.4, 0, 2.4]) wood.push(xf(block(0.14, 0.82, 0.86, { y0: 0, bev: 0 }), { p: [x, 0, 0] }));
  for (const s of [-1, 1]) { wood.push(xf(block(5.6, 0.07, 0.3, { bev: 0 }), { p: [0, 0.46, s * 0.86] })); for (const x of [-2.2, 2.2]) wood.push(xf(block(0.1, 0.46, 0.26, { y0: 0, bev: 0 }), { p: [x, 0, s * 0.86] })); }
  out.push(part(join(...wood), v === 2 ? wetOak : oak)); if (v === 2) return out;
  const ware: Poly[] = [], cups: Poly[] = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const x = v === 1 ? 2.86 - i * 0.12 - q() * 0.5 : -2.5 + i; ware.push(plate(x, 0.88 + (v === 1 ? i * 0.03 : 0), s * (v === 1 ? 0.12 + q() * 0.25 : 0.32), d));
    if (!d) cups.push(xf(loft([{ y: 0, r: 0.04 }, { y: 0.11, r: 0.05 }, { y: 0.11, r: 0.035 }], { n: 7 }), { p: [x + 0.2, 0.88, s * 0.18], r: v === 1 ? [0, 0, 1.3] : [0, 0, 0] }));
  }
  out.push(part(join(...ware, ...cups), clay)); if (v !== 0) return out;
  const w: Poly[] = [], f: Poly[] = []; for (const x of [-1.9, 0.1, 2]) { const h = 0.12 + q() * 0.14; w.push(xf(block(0.06, h, 0.06, { y0: 0.88, bev: 0 }), { p: [x, 0, 0] })); f.push(xf(block(0.036, 0.1, 0.036, { y0: 0.88 + h, bev: 0, tx: 0.2, tz: 0.2 }), { p: [x, 0, 0] })); }
  out.push(part(join(...w), wax), part(join(...f), flame)); return out;
}
/** A brother's bed. 0, 1: slept in, wet through. 2: made, and dry. */
function cot(v: number, d: Detail): Prop {
  const q = dice(v + 910), frame: Poly[] = [xf(block(0.8, 0.24, 0.05, { bev: 0 }), { p: [0, 0.5, -0.98] })];
  for (const s of [-1, 1]) frame.push(xf(block(0.07, 0.62, 0.07, { y0: 0, bev: 0 }), { p: [s * 0.4, 0, -0.98] }), xf(block(0.07, 0.42, 0.07, { y0: 0, bev: 0 }), { p: [s * 0.4, 0, 0.98] }), xf(block(0.06, 0.14, 1.96, { bev: 0 }), { p: [s * 0.4, 0.32, 0] }));
  const out: Prop = [part(join(...frame), v === 2 ? oak : wetOak)];
  if (v === 2) { out.push(part(join(xf(block(0.8, 0.16, 1.9, { bev: d ? 0 : 0.04 }), { p: [0, 0.42, 0] }), xf(block(0.6, 0.11, 0.34, { bev: d ? 0 : 0.04 }), { p: [0, 0.55, -0.72] })), linen), part(xf(block(0.83, 0.05, 1.2, { bev: d ? 0 : 0.02 }), { p: [0, 0.515, 0.32] }), { c: (f) => (f.g % 2 ? '#6b5a48' : '#7a6852'), v: 0.05, top: 0.12, surf: 'cloth' })); return out; }
  const n = d ? 3 : 7, m = d ? 3 : 9; out.push(part(skin(n, m, (i, j) => { const u = i / n - 0.5, t = j / m; return [u * (0.92 + 0.14 * Math.sin(t * 5 + v)) + (v ? 0.12 * t : 0), Math.abs(u) > 0.42 ? 0.2 + 0.1 * Math.sin(j) : 0.43 + 0.05 * Math.sin(i * 1.9 + j * 0.8 + v * 2) + 0.05 * q(), -0.9 + t * 1.86]; }, 60, true), sodden));
  if (!d) out.push(part(xf(loft([{ y: 0.005, rx: 0.9, rz: 0.7 }, { y: 0.012, rx: 0.8, rz: 0.6 }], { n: 13 }), { p: [0.3, 0, 0.5] }), { c: '#1d2726', v: 0, top: 0.5, surf: 'none' })); return out;
}
/** Along the desk of a stall: seven candles, burned down and lit again so often that they stand in what has run off them. 1: the first of them is as long as it was, and its wick is white. */
function stallLights(v: number, d: Detail): Prop {
  const q = dice(v + 941), tall: Poly[] = [], run: Poly[] = [], fire: Poly[] = [], n = d ? 5 : 8;
  for (let i = 0; i < 7; i++) { const x = -1.68 + i * 0.56, whole = v === 1 && i === 0, h = whole ? 0.46 : 0.05 + 0.13 * q(), z = 0.36; tall.push(xf(loft([{ y: 0, r: 0.034 }, { y: h, r: 0.031 }], { n }), { p: [x, 2.72, z] })); if (whole) { tall.push(xf(block(0.012, 0.05, 0.012, { y0: 0, bev: 0 }), { p: [x, 2.72 + h, z] })); continue; } run.push(xf(loft([{ y: 0, rx: 0.12 + 0.05 * q(), rz: 0.09 }, { y: 0.02, r: 0.07 }, { y: 0.05, r: 0.036 }], { n }), { p: [x, 2.71, z], r: [0, q() * 3, 0] })); if (!d) run.push(xf(block(0.05 + 0.03 * q(), 0.16 + 0.24 * q(), 0.03, { bev: 0, tx: 0.4 }), { p: [x + 0.03, 2.62, z + 0.09] })); fire.push(xf(loft([{ y: 0, r: 0.006 }, { y: 0.03, r: 0.018 }, { y: 0.09, r: 0.002 }], { n: 6 }), { p: [x, 2.73 + h, z] })); }
  return [part(join(...tall), wax), part(join(...run), wax), part(join(...fire), flame)];
}
/** A dish on a foot, with a rim, for whatever people have on them. */
const plateOnFoot = (_v: number, d: Detail): Prop => { const q = dice(951), n = d ? 7 : 14; return [part(join(xf(loft([{ y: 0, r: 0.2 }, { y: 0.05, r: 0.17 }, { y: 0.1, r: 0.05 }, { y: 0.78, r: 0.045 }, { y: 0.84, r: 0.12 }, { y: 0.86, r: 0.29 }, { y: 0.93, r: 0.32 }, { y: 0.93, r: 0.295 }, { y: 0.885, r: 0.26 }], { n }), {})), copper), part(join(...Array.from({ length: d ? 5 : 17 }, () => { const a = q() * TAU, r = 0.2 * Math.sqrt(q()); return xf(loft([{ y: 0, r: 0.035 }, { y: 0.012, r: 0.035 }], { n: 7 }), { p: [Math.sin(a) * r, 0.89 + 0.02 * q(), Math.cos(a) * r], r: [0.2 * q(), 0, 0.3 * q()] }); })), { c: (f) => (f.g % 3 ? '#8a6a44' : '#a98350'), v: 0.08, top: 0.2, surf: 'metal' })]; };
/** Two spars and rungs, lashed. The last two are dry. */
const lastLadder = (_v: number, d: Detail): Prop => { const H = 9.2, wood: Poly[] = [], rope: Poly[] = []; for (const s of [-1, 1]) wood.push(xf(tube([[s * 0.27, 0, 0], [s * 0.255, H * 0.5, 0.05], [s * 0.23, H, 0.02]], [0.05, 0.045, 0.036], d ? 4 : 6), {})); for (let i = 1; i * 0.36 < H - 0.2; i++) { wood.push(xf(tube([[-0.31, i * 0.36, 0.03], [0.31, i * 0.36 + 0.02, 0.03]], [0.024], d ? 3 : 5), {})); if (!d && i % 2) for (const s of [-1, 1]) rope.push(xf(block(0.12, 0.07, 0.13, { bev: 0.02 }), { p: [s * 0.265, i * 0.36, 0.03] })); } return [part(join(...wood), oak), ...(rope.length ? [part(join(...rope), linen)] : [])]; };
/** On two trestles. A stone on the lid of every one of them, in case. */
function coffin(v: number, d: Detail): Prop {
  const q = dice(v + 920), box: readonly (readonly [number, number])[] = [[-0.2, -1], [0.2, -1], [0.34, -0.35], [0.24, 1], [-0.24, 1], [-0.34, -0.35]], p: number[] = [], f: number[] = [], g: number[] = [], y0 = 0.62, h = 0.46;
  for (const y of [y0, y0 + h]) for (const [x, z] of box) p.push(x, y, z);
  for (let i = 0; i < 6; i++) { const b = (i + 1) % 6; f.push(i, b + 6, b, i, i + 6, b + 6); g.push(i, i); }
  for (let i = 1; i < 5; i++) { f.push(6, 6 + i + 1, 6 + i); g.push(7); }
  const wood: Poly[] = [{ p, f, g, crease: 20 }, xf(block(0.6, 0.05, 2.02, { bev: 0, tx: 0.98 }), { p: [0, y0 + h + 0.02, 0], r: [0, v === 1 ? 0.07 : 0, 0] })];
  for (const z of [-0.65, 0.65]) { wood.push(xf(block(0.8, 0.07, 0.09, { bev: 0 }), { p: [0, y0 - 0.04, z] })); for (const s of [-1, 1]) wood.push(xf(block(0.06, 0.64, 0.06, { bev: 0 }), { p: [s * 0.32, 0.3, z], r: [0, 0, s * 0.18] })); }
  return [part(join(...wood), v === 2 ? wetOak : oak), part(xf(block(0.3 + q() * 0.1, 0.17, 0.24, { bev: d ? 0 : 0.04 }), { p: [0.02, y0 + h + 0.12, -0.1 + q() * 0.3], r: [0, q() * 2, 0] }), stone)];
}
/** What hangs from a beam in a kitchen: pans, and hams that nobody has eaten. */
function pots(_v: number, d: Detail): Prop {
  const q = dice(930), pans: Poly[] = [], black: Poly[] = [], hams: Poly[] = [];
  for (let i = 0; i < 9; i++) {
    const x = -2 + i * 0.5, y = -0.3 - (i % 3) * 0.12; black.push(xf(block(0.018, -y, 0.018, { y0: y, bev: 0 }), { p: [x, 0, 0] }));
    if (i % 4 === 3) hams.push(xf(loft([{ y: 0, r: 0.03 }, { y: -0.12, r: 0.12 }, { y: -0.34, r: 0.16 }, { y: -0.5, r: 0.06 }], { n: d ? 5 : 8 }), { p: [x, y, 0] }));
    else { const r = 0.13 + q() * 0.1; pans.push(xf(loft([{ y: 0, r }, { y: 0.05, r }, { y: 0.09, r: r * 0.8 }, { y: 0.09, r: 0.01 }], { n: d ? 6 : 12 }), { p: [x, y - r, 0.02], r: [Q, 0, 0] })); }
  }
  return [part(block(5, 0.14, 0.14, { bev: 0 }), oak), part(join(...pans), copper), part(join(...black), iron), part(join(...hams), { c: '#6b3f32', v: 0.1, top: 0.16, surf: 'plaster' })];
}
function cauldron(_v: number, d: Detail): Prop {
  const n = d ? 7 : 14, black: Poly[] = [xf(loft([{ y: 0, r: 0.3 }, { y: 0.15, r: 0.52 }, { y: 0.5, r: 0.6 }, { y: 0.8, r: 0.5 }, { y: 0.86, r: 0.56 }, { y: 0.86, r: 0.48 }, { y: 0.5, r: 0.5 }], { n }), { p: [0, 0.35, 0] }), tube([[0, 2.45, 0], [0, 1.45, 0]], [0.015], 3)];
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; black.push(tube([[Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95], [0, 2.5, 0]], [0.035], 4)); }
  return [part(join(...black), iron), part(xf(loft([{ y: 0, r: 0.49 }, { y: 0.01, r: 0.01 }], { n }), { p: [0, 1.02, 0] }), { c: '#2c332c', v: 0, top: 0.4, surf: 'none' })];
}
/** A trough along a wall with a spout for each two of them: here they washed before supper. */
function lavabo(_v: number, d: Detail): Prop {
  const L = 5.4, cut: Poly[] = [xf(block(L, 0.75, 0.16, { y0: 0, bev: 0.03 }), { p: [0, 0, 0.62] }), xf(block(L, 0.5, 0.7, { y0: 0, bev: 0 }), { p: [0, 0, 0.3] }), xf(block(L + 0.3, 0.14, 0.24, { bev: 0.04 }), { p: [0, 0.8, 0.62] })];
  if (!d) for (let i = 0; i < 3; i++) cut.push(...archStones(1.3, 1.9, 0.08, 0.2, 0.24, 7).map((p) => xf(p, { p: [-1.8 + i * 1.8, 0, 0] })));
  const out: Prop = [part(join(...cut), trim), part(xf(block(L - 0.1, 0.02, 0.5, { bev: 0 }), { p: [0, 0.68, 0.3] }), { c: '#20302f', v: 0, top: 0.5, surf: 'none' })];
  if (!d) out.push(part(join(...[-1.8, 0, 1.8].map((x) => tube([[x, 1.3, 0], [x, 1.34, 0.2], [x, 1.26, 0.28]], [0.04], 5))), copper)); return out;
}
/** The twelfth. Everybody who comes by leaves a penny, and somebody polishes it. It is too large for one man. */
function twelfth(_v: number, d: Detail): Prop {
  const q = dice(940), b = d ? 0 : 0.05, cut: Poly[] = [block(2.7, 0.3, 3.9, { y0: 0, bev: b }), block(2.1, 0.95, 3.2, { y0: 0.3, bev: b, tx: 0.96, tz: 0.97 }), block(2.4, 0.2, 3.5, { y0: 1.25, bev: b })];
  for (const x of [-1.5, 1.5]) for (const z of [-2.1, 2.1]) cut.push(xf(loft([{ y: 0, r: 0.3 }, { y: 0.3, r: 0.28 }, { y: 0.45, r: 0.15 }, { y: 3.9, r: 0.14 }, { y: 4.2, r: 0.3 }, { y: 4.4, r: 0.32 }], { n: d ? 6 : 10 }), { p: [x, 0, z] }));
  cut.push(xf(block(3.7, 0.36, 4.9, { bev: b }), { p: [0, 4.56, 0] }), xf(loft([{ y: 0, r: 2.5 }, { y: 0.9, r: 1.5 }, { y: 1.5, r: 0.3 }, { y: 2.3, r: 0.05 }], { n: 4, cut: true }), { p: [0, 4.7, 0], r: [0, Math.PI / 4, 0] }));
  const out: Prop = [part(join(...cut), trim)]; if (d) return out;
  const penny = (): Poly => { const a = q() * TAU, r = Math.sqrt(q()), far = q() > 0.7; return xf(loft([{ y: 0, r: 0.036 }, { y: 0.012, r: 0.036 }], { n: 5 }), { p: far ? [Math.sin(a) * (1.5 + r), 0.005, Math.cos(a) * (2.1 + r)] : [Math.sin(a) * r * 1.05, 1.455 + (1 - r) * 0.05, Math.cos(a) * r * 1.55], r: [far ? 0 : q() * 0.3, 0, q() * 0.3] }); };
  out.push(part(join(...Array.from({ length: 210 }, penny)), copper), part(xf(cloth({ w0: 0.5, w1: 0.46, len: 0.7, cols: 4, rows: 3, pleat: 0.03 }), { p: [1.22, 1.44, 0.6], r: [0, Q, 0] }), linen)); return out;
}
/** The arches round the garth, from pier to pier, and here and there a rafter of the roof that lay on them. In the world's metres. */
function arcade(_v: number, d: Detail): Prop {
  const q = dice(960), FOOT = 6, SPRING = FOOT + 3.95, TOP = SPRING + 2.35, cut: Poly[] = [], wall: Poly[] = [], wood: Poly[] = [], gone = new Set([4, 9, 10]), n = d ? 4 : 9;
  ARCADE.forEach(([ax, az], i) => {
    const [bx, bz] = ARCADE[(i + 1) % ARCADE.length]!, l = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax), half = l / 2 - 0.34, rise = 1.75, line = arch(half, rise, n), lay = (p: Poly, x: number, y: number, r = 0): Poly => xf(xf(p, { r: [0, 0, r], p: [x, y, 0] }), { r: [0, turn, 0], p: [(ax + bx) / 2, SPRING, (az + bz) / 2] });
    // Of those that have come down one stone or two still hold on, left and right.
    for (let k = 0; k + 1 < line.length; k++) { if (gone.has(i) && k > 1 && k < line.length - (i % 2 ? 3 : 4)) continue; const [x0, y0] = line[k]!, [x1, y1] = line[k + 1]!, w = Math.hypot(x1 - x0, y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; cut.push(lay(block(w + 0.03, 0.34, 0.5, { bev: d ? 0 : 0.03 }), mx, my, Math.atan2(y1 - y0, x1 - x0))); const over = TOP - SPRING - my - 0.12 - (gone.has(i) ? 0.5 + q() * 0.5 : 0); if (over > 0.1) wall.push(lay(block(Math.abs(x1 - x0) + 0.02, over, 0.36, { y0: 0, bev: 0 }), mx, my + 0.12)); }
    for (const e of [-1, 1]) wall.push(lay(block(0.36, TOP - SPRING - (gone.has(i) ? 0.9 : 0), 0.4, { y0: 0, bev: 0 }), e * (l / 2 - 0.18), 0));
    if (!gone.has(i)) cut.push(lay(block(l + 0.1, 0.16, 0.62, { bev: d ? 0 : 0.03 }), 0, TOP - SPRING + 0.08));
    if (!d && !gone.has(i) && q() > 0.3) for (const t of [-0.3, 0.12]) { const long = 2.6 + q() * 1.4; wood.push(lay(xf(block(0.13, 0.17, long, { bev: 0 }), { r: [0.2 + q() * 0.1, (q() - 0.5) * 0.1, 0], p: [0, 0, (i < 4 ? 1 : i < 7 ? 1 : 1) * long * 0.42] }), t * l, TOP - SPRING - 0.1)); }
  });
  return [part(join(...cut), trim), part(join(...wall), { ...stone, surf: 'brick' }), ...(wood.length ? [part(join(...wood), wetOak)] : [])];
}
/** Strokes on a wall, in fives. He gets to forty, and begins again. */
function tally(v: number, _d: Detail): Prop {
  const q = dice(v + 950), m: Poly[] = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 40; i++) { const five = i % 5 === 4, x = -1.7 + i * 0.085 + Math.floor(i / 5) * 0.04, at: V3 = [five ? x - 0.19 : x, 2 - row * 0.36, 0.02]; m.push(xf(block(0.016, five ? 0.34 : 0.22 + q() * 0.04, 0.012, { bev: 0 }), { p: at, r: [0, 0, five ? 1.05 : (q() - 0.5) * 0.14] })); }
  return [part(join(...m), { c: '#aeb6a8', v: 0.03, top: 0, surf: 'none' })];
}

const two = (build: (v: number, d: Detail) => Prop, more: Partial<Piece> = {}): Piece => ({ build: (v) => build(v, 0), plain: (v) => build(v, 1), bake: true, lod: 26, hide: 90, ...more });
export const ROOM_PIECES: Readonly<Record<string, Piece>> = {
  abbey_longtable: two(longTable, { variants: 3 }), abbey_cot: two(cot, { variants: 3, bake: false, lod: 16, hide: 60 }), abbey_coffin: two(coffin, { variants: 3, bake: false, lod: 18, hide: 80 }), abbey_pots: two(pots), abbey_cauldron: two(cauldron), abbey_lavabo: two(lavabo),
  abbey_stalllights: two(stallLights, { variants: 2, lod: 22, hide: 90 }), abbey_plate: two(plateOnFoot, { lod: 22, hide: 70 }), abbey_ladder: two(lastLadder, { lod: 40, hide: 160 }),
  abbey_twelfth: two(twelfth, { lod: 34 }), abbey_arcade: two(arcade, { lod: 60, hide: 260 }), abbey_tally: { variants: 3, build: (v) => tally(v, 0), bake: true, hide: 40 },
};
