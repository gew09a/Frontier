import { block, cloth, clothRow, dome, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { crownTeeth, gableEnd, gableRoof, iron, lit, merlons, moved, pennant, stone, timber, type Detail } from '../carpentry.ts';
import { gateLamp } from '../fortress.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { tolbooth } from './houses.ts';

/**
 * By what one tells from afar how much a place has become: a town has a hall with a belfry, a city its minster, and the
 * largest have both, a tower that somebody built to be higher than his neighbour, and a gate that nobody forgets. Each country puts its own
 * roof on them (`Crown`): spires, domes where it seldom rains, and roofs over roofs where the snow is deep.
 */
export type Crown = 'spire' | 'dome' | 'tiers';

const RUBBLE: Paint = { ...stone(6, '#7f786a', '#686153'), surf: 'brick' }, ASHLAR = (h: number): Paint => ({ ...stone(h, '#8a8272', '#6c6558'), surf: 'brick' }), TRIM: Paint = { ...stone(9, '#8b8475', '#776f61'), fade: [-9, -8, 1], surf: 'stone' };
const DARK: Paint = { c: '#17130f', v: 0.02, surf: 'none' }, SLATE: Paint = { c: '#3e4146', v: 0.07, top: 0.12, surf: 'slate' }, GLASS: Paint = { ...lit, glow: 0.55 };
const TURN: V3 = [0, Math.PI / 2, 0];
/** Four of something at the corners of a square. */
const corners = (r: number, of: (x: number, z: number) => Poly): Poly => join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => of(x * r, z * r))));
/** A window with a point, as wide and as high, looking out by `yaw`. */
const lancet = (w: number, h: number, p: V3, yaw = 0): Poly => xf(loft([{ y: 0, rx: w / 2, rz: 0.06, sq: 1 }, { y: h * 0.72, rx: w / 2, rz: 0.06, sq: 1 }, { y: h, rx: 0.02, rz: 0.06, sq: 1 }], { n: 4, phase: Math.PI / 4 }), { p, r: [0, yaw, 0] });
/** Round all four sides, `r` from the middle: which way each looks. */
const sides = (r: number, of: (p: V3, yaw: number) => Poly): Poly => join(...[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2; return of([Math.sin(a) * r, 0, Math.cos(a) * r], a); }));

/** What a tower wears, `r` wide and from `y` up to `top`. */
function crown(kind: Crown, r: number, y: number, top: number, d: Detail): Prop {
  const h = top - y, n = d ? 6 : 8;
  if (kind === 'dome') return [
    part(loft([{ y, r: r * 0.96 }, { y: y + h * 0.16, r: r * 0.96 }], { n: d ? 8 : 12 }), ASHLAR(40)),
    part(loft([{ y: y + h * 0.16, r: r }, { y: y + h * 0.3, r: r * 1.06 }, { y: y + h * 0.46, r: r * 0.9 }, { y: y + h * 0.6, r: r * 0.52 }, { y: y + h * 0.7, r: r * 0.16 }, { y: y + h * 0.74, r: 0.09 }], { n: d ? 8 : 14 }), { ...SLATE, c: '#3c4a48' }),
    part(join(loft([{ y: y + h * 0.72, r: 0.07 }, { y: top, r: 0.03 }], { n: 5 }), xf(loft([{ y: -0.26, r: 0.05 }, { y: 0, r: 0.26 }, { y: 0.26, r: 0.05 }], { n: 7 }), { p: [0, y + h * 0.84, 0] })), { c: PAL.brass, surf: 'metal' }),
  ];
  if (kind === 'tiers') { const out: Prop = []; let at = y, w = r * 1.25; for (let i = 0; i < 3; i++) { const l = h * [0.3, 0.27, 0.43][i]!; out.push(part(loft([{ y: at, r: w * 1.18 }, { y: at + l * (i === 2 ? 1 : 0.62), r: i === 2 ? 0.04 : w * 0.62 }], { n: 4, phase: Math.PI / 4 }), SLATE)); if (i < 2) out.push(part(xf(block(w * 0.98, l * 0.5, w * 0.98, { y0: at + l * 0.55 }), {}), timber)); at += l; w *= 0.66; } return out; }
  return [part(loft([{ y, r: r * 1.12 }, { y: y + h * 0.1, r: r * 0.86 }, { y: top, r: 0.04 }], { n }), SLATE), part(xf(loft([{ y: -0.2, r: 0.04 }, { y: 0, r: 0.2 }, { y: 0.9, r: 0.03 }], { n: 5 }), { p: [0, top - 0.1, 0] }), { c: PAL.brass, surf: 'metal' })];
}
/** A long cloth in one of the town's two colours, `len` down from where it is tied. */
const hanging = (p: V3, w: number, len: number, c: string, d: Detail, yaw = 0): Prop => [part(xf(cloth({ w0: w, w1: w * 0.95, len, cols: 2, rows: d ? 2 : 5, thick: 0.03, hem: (u) => 0.45 * (1 - Math.abs(u)) }), { p, r: [0, yaw, 0] }), { c: (f) => (clothRow(f.g, 2) === 0 ? PAL.brass : c), v: 0.06, sway: (_x, y) => (p[1] - y) * 0.018, surf: 'cloth' })];

/** The hall of a market town: the room on its piers with the scales under it, and over its roof the belfry, for fires, for the market and for the evening. It is the first thing one sees of the place. 8.4 by 5.6. */
export function townHall(_v: number, d: Detail, top: Crown = 'spire'): Prop {
  // As it always was, but for the little bell on the ridge.
  const out = tolbooth(0, d, true), w = 3.3, foot = 6.4, gallery = 14.2, r = w / 2;
  out.push(part(xf(block(w, gallery - foot, w, { y0: foot }), {}), { ...ASHLAR(60), fade: [foot, foot + 3, 0.8] }), part(join(...[9.6, 12.2].map((y) => xf(block(w + 0.24, 0.22, w + 0.24), { p: [0, y, 0] })), xf(block(w + 0.7, 0.4, w + 0.7), { p: [0, gallery, 0] })), TRIM));
  // The clock, which looks to all sides, because everybody pays for it.
  out.push(part(sides(r + 0.05, (p, a) => xf(loft([{ y: 0, r: 0.82 }, { y: 0.1, r: 0.8 }], { n: d ? 8 : 16 }), { p: [p[0], 11, p[2]], r: [Math.PI / 2, 0, -a] })), { c: '#b2a78e', surf: 'plaster' }));
  if (!d) out.push(part(sides(r + 0.17, (p, a) => join(xf(block(0.07, 0.62, 0.05, { y0: 0 }), { p: [p[0], 11, p[2]], r: [0, a, 0] }), xf(block(0.44, 0.07, 0.05), { p: [p[0] + Math.cos(a) * 0.2, 11, p[2] - Math.sin(a) * 0.2], r: [0, a, 0] }))), iron));
  out.push(part(sides(r + 0.01, (p, a) => lancet(0.5, 1.4, [p[0], 7.7, p[2]], a)), GLASS), part(join(...[0, 1, 2, 3].map((i) => xf(merlons(w + 0.6, gallery + 0.2, r + 0.28, d, 0.42), { r: [0, (i * Math.PI) / 2, 0] }))), TRIM));
  // Up there it is open on all sides, so that one hears the bell.
  out.push(part(corners(r * 0.72, (x, z) => xf(block(0.36, 3.1, 0.36, { y0: gallery + 0.2 }), { p: [x, 0, z] })), ASHLAR(60)), part(xf(block(w * 0.9, 0.3, w * 0.9), { p: [0, gallery + 3.4, 0] }), TRIM), part(xf(loft([{ y: 0, r: 0.62 }, { y: 0.2, r: 0.5 }, { y: 0.75, r: 0.3 }, { y: 0.9, r: 0.05 }], { n: 9 }), { p: [0, gallery + 1.4, 0] }), { c: PAL.brass, surf: 'metal' }), ...crown(top, r * 0.98, gallery + 3.5, 23, d));
  for (const i of [0, 2]) { const a = (i * Math.PI) / 2; out.push(...hanging([Math.sin(a) * (r + 0.42), 9.9, Math.cos(a) * (r + 0.42)], 1.1, 3, i ? PAL.crimson : PAL.teal, d, a)); }
  return out;
}

/** The minster of a city, its tower to the street: whoever comes over the last hill has it before him, over every roof. 10.8 by 19.2. */
export function minster(_v: number, d: Detail, top: Crown = 'spire'): Prop {
  const out: Prop = [], nave = 6.2, aisle = 10.4, back = -7.2, front = 4.6, len = front - back, mid = (front + back) / 2, eave = 11, low = 5, tw = 5.2, tz = 6.4;
  // ── Nave and aisles ──
  out.push(part(xf(block(aisle, low + 0.9, len, { y0: -0.9 }), { p: [0, 0, mid] }), RUBBLE), part(xf(block(nave, eave - low, len, { y0: low }), { p: [0, 0, mid] }), ASHLAR(40)));
  out.push(part(join(...[-1, 1].map((s) => xf(block(2.7, 0.2, len + 0.3), { p: [s * 4.15, low + 0.72, mid], r: [0, 0, s * -0.6] })), ...[-1, 1].map((s) => xf(block(0.5, 0.34, len + 0.2), { p: [s * 5.1, low + 0.05, mid] }))), SLATE));
  out.push(...moved([part(gableEnd(len - 0.04, nave, eave, 4.6), ASHLAR(40)), ...gableRoof({ len, span: nave, eave, rise: 4.7, over: 0.35, ends: 0.12, kind: 'slate', color: '#3e4146' }, d)], { r: TURN, p: [0, 0, mid] }));
  // ── Where the priests stand: round, and lower than the rest ──
  out.push(part(xf(loft([{ y: -0.9, r: 2.75 }, { y: 8.2, r: 2.75 }], { n: d ? 8 : 12 }), { p: [0, 0, back] }), ASHLAR(30)), part(xf(loft([{ y: 8.1, r: 3 }, { y: 11.2, r: 0.1 }], { n: d ? 8 : 12 }), { p: [0, 0, back] }), SLATE));
  // ── What holds the walls up ──
  const bays = d ? 3 : 4, props: Poly[] = [], caps: Poly[] = [], panes: Poly[] = []; for (let i = 0; i <= bays; i++) for (const s of [-1, 1]) {
    const z = back + 0.6 + ((len - 1.2) * i) / bays; props.push(xf(block(0.62, 6.6, 0.72, { y0: -0.7, tx: 0.7 }), { p: [s * 5.12, 0, z] })); if (!d) { props.push(xf(block(2.5, 0.32, 0.36), { p: [s * 4, 7.55, z], r: [0, 0, s * -0.86] })); caps.push(xf(loft([{ y: 5.8, r: 0.3 }, { y: 7.3, r: 0.02 }], { n: 4, phase: Math.PI / 4 }), { p: [s * 5.1, 0, z] })); }
    if (i < bays) { const m = z + (len - 1.2) / bays / 2; panes.push(lancet(0.95, 2.5, [s * (aisle / 2 + 0.01), 1.5, m], s * (Math.PI / 2)), lancet(0.9, 2.9, [s * (nave / 2 + 0.01), 7.2, m], s * (Math.PI / 2))); }
  }
  for (const a of [-0.8, 0, 0.8]) panes.push(lancet(0.7, 4, [Math.sin(Math.PI + a) * 2.72, 2.4, back + Math.cos(Math.PI + a) * 2.72], Math.PI + a));
  // ── A gable to either side, where the nave is crossed ──
  const cross = -2.6; out.push(part(xf(block(aisle + 0.3, 9 + 0.8, 4.1, { y0: -0.8 }), { p: [0, 0, cross] }), ASHLAR(30)), ...moved([part(gableEnd(aisle + 0.26, 4.1, 9, 3.4), ASHLAR(30)), ...gableRoof({ len: aisle + 0.3, span: 4.1, eave: 9, rise: 3.5, over: 0.25, ends: 0.1, kind: 'slate', color: '#3e4146' }, d)], { p: [0, 0, cross] }));
  for (const s of [-1, 1]) panes.push(lancet(1.7, 5.4, [s * (aisle / 2 + 0.17), 3, cross], s * (Math.PI / 2)));
  // ── The tower ──
  const wall = 18.6; out.push(part(xf(block(tw, wall + 0.9, tw, { y0: -0.9 }), { p: [0, 0, tz] }), { ...ASHLAR(60), fade: [0, 6, 0.74] }), part(xf(join(...[6.6, 12, 16.9].map((y) => xf(block(tw + 0.28, 0.28, tw + 0.28), { p: [0, y, 0] })), xf(block(tw + 0.7, 0.45, tw + 0.7), { p: [0, wall, 0] }), ...(d ? [] : [0, 1, 2, 3].map((i) => xf(merlons(tw + 0.5, wall + 0.2, tw / 2 + 0.24, d, 0.5), { r: [0, (i * Math.PI) / 2, 0] })))), { p: [0, 0, tz] }), TRIM));
  props.push(xf(corners(tw / 2, (x, z) => xf(block(1, 13.4, 1, { y0: -0.8, tx: 0.72, tz: 0.72 }), { p: [x, 0, z] })), { p: [0, 0, tz] })); caps.push(xf(corners(tw / 2, (x, z) => xf(loft([{ y: wall + 0.2, r: 0.42 }, { y: wall + 1.5, r: 0.4 }, { y: wall + 3.6, r: 0.02 }], { n: 4, phase: Math.PI / 4 }), { p: [x, 0, z] })), { p: [0, 0, tz] }));
  out.push(part(join(...props), ASHLAR(16)), part(join(...caps), TRIM), part(join(...panes), GLASS));
  // Slats before the bells, and between them it is dark.
  out.push(part(xf(sides(tw / 2 + 0.01, (p, a) => join(...[-0.85, 0.85].map((x) => lancet(0.95, 3.4, [p[0] + Math.cos(a) * x, 12.7, p[2] - Math.sin(a) * x], a)))), { p: [0, 0, tz] }), DARK), part(xf(sides(tw / 2 + 0.01, (p, a) => lancet(0.8, 2.6, [p[0], a === 0 ? 2 : 8.4, p[2]], a)), { p: [0, 0, tz] }), GLASS));
  // The rose, in glass of three colours, and under it the way in.
  const face = tz + tw / 2; out.push(part(xf(loft([{ y: 0, r: 1.5 }, { y: 0.16, r: 1.42 }], { n: d ? 10 : 18 }), { p: [0, 9.3, face], r: [Math.PI / 2, 0, 0] }), TRIM), part(xf(join(...Array.from({ length: d ? 6 : 12 }, (_, i) => { const a = (i / (d ? 6 : 12)) * Math.PI * 2; return xf(dome([[-0.16, -0.36], [0.16, -0.36], [0.26, 0.3], [0, 0.44], [-0.26, 0.3]], [{ s: 1, z: 0 }, { s: 0.9, z: 0.05 }], 0.02), { p: [Math.sin(a) * 0.86, Math.cos(a) * 0.86, 0], r: [0, 0, -a] }); }), xf(dome([[-0.2, -0.2], [0.2, -0.2], [0.28, 0], [0.2, 0.2], [-0.2, 0.2], [-0.28, 0]], [{ s: 1, z: 0 }, { s: 0.9, z: 0.05 }], 0.02), {})), { p: [0, 9.3, face + 0.17] }), { c: (f) => ['#d98a3c', '#a8482f', '#5f8fa0'][Math.floor(f.g / 7) % 3]!, glow: 0.6, v: 0.06, surf: 'none' }));
  const arch: Poly[] = [], n = d ? 5 : 9; for (const [k, q] of (d ? [[1.55, 0.2]] : [[1.85, 0.3], [1.5, 0.12]]) as [number, number][]) for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI; arch.push(xf(block((Math.PI * k) / n * 0.92, 0.32, 0.4 + q), { p: [Math.sin(a) * k, 2.9 + Math.cos(a) * k * 1.25, face + q / 2], r: [0, 0, -a] })); }
  out.push(part(join(...arch, ...[-1.72, 1.72].map((x) => xf(block(0.5, 3.2, 0.6, { y0: -0.3 }), { p: [x, 0, face + 0.16] }))), TRIM), part(join(xf(block(2.6, 3, 0.2, { y0: 0 }), { p: [0, 0.1, face + 0.02] }), xf(loft([{ y: 3.1, rx: 1.3, rz: 0.1, sq: 1 }, { y: 4.6, rx: 0.05, rz: 0.1, sq: 1 }], { n: 4, phase: Math.PI / 4 }), { p: [0, 0, face + 0.02] })), { c: PAL.leatherDark, v: 0.08, surf: 'timber' }));
  if (!d) out.push(part(join(...[-0.64, 0.64].flatMap((x) => [0.9, 1.7, 2.5].map((y) => xf(block(1.1, 0.09, 0.05), { p: [x, y, face + 0.14] }))), xf(block(0.07, 4, 0.05, { y0: 0.1 }), { p: [0, 0, face + 0.14] })), iron), part(join(...[0, 1].map((i) => xf(block(3.6 - i * 0.6, 0.2, 0.5, { y0: 0 }), { p: [0, i * 0.2 - 0.12, face + 0.58 - i * 0.3] }))), TRIM));
  for (const s of [-1, 1]) out.push(...hanging([s * 2.05, 8.8, face + 0.42], 0.85, 4.2, s < 0 ? PAL.teal : PAL.crimson, d));
  // ── And over all of it what one sees from the next country ──
  out.push(...moved([part(loft([{ y: wall + 0.2, r: tw * 0.44 }, { y: wall + 2, r: tw * 0.44 }], { n: 8 }), ASHLAR(60)), ...crown(top, tw * 0.44, wall + 2, 32, d)], { p: [0, 0, tz] }));
  if (!d) out.push(...moved([part(loft([{ y: 12, r: 0.62 }, { y: 14.2, r: 0.55 }], { n: 6 }), timber), part(loft([{ y: 14.1, r: 0.82 }, { y: 19, r: 0.03 }], { n: 6 }), SLATE)], { p: [0, 0, cross] }));
  return out;
}

/** The tower of the oldest family, or of the council when it had the family thrown out: twenty metres of wall without a window worth the name, and then a room with a view. 7.2 square. */
export function greatTower(_v: number, d: Detail, top: Crown = 'spire'): Prop {
  const out: Prop = [], w = 6.4, up = 19, r = w / 2, brim = 7.6;
  out.push(part(join(xf(block(7.2, 3.2, 7.2, { y0: -0.9, tx: 0.9, tz: 0.9 }), {}), xf(block(w, up - 2, w, { y0: 2 }), {})), { ...ASHLAR(70), fade: [0, 7, 0.7] }), part(join(...[2.35, 8.4, 14].map((y) => xf(block(w + 0.26, 0.26, w + 0.26), { p: [0, y, 0] }))), TRIM));
  if (!d) out.push(part(join(...[0, 1, 2, 3].flatMap((i) => Array.from({ length: 6 }, (_, k) => xf(xf(block(0.36, 1, 0.75, { y0: up - 1.1, tz: 1.5 }), { p: [-2.7 + k * 1.08, 0, r + 0.12] }), { r: [0, (i * Math.PI) / 2, 0] })))), TRIM));
  out.push(part(xf(block(brim, 1.1, brim, { y0: up - 0.1 }), {}), ASHLAR(70)), part(join(...[0, 1, 2, 3].map((i) => xf(merlons(brim - 0.1, up + 1, brim / 2 - 0.24, d, 0.62), { r: [0, (i * Math.PI) / 2, 0] }))), TRIM));
  // Little rooms hang at its corners, each under a roof of its own.
  out.push(part(corners(brim / 2 - 0.1, (x, z) => xf(loft([{ y: up - 2.6, r: 0.2 }, { y: up - 0.9, r: 0.95 }, { y: up + 2.5, r: 0.95 }], { n: d ? 6 : 9 }), { p: [x, 0, z] })), ASHLAR(70)), part(corners(brim / 2 - 0.1, (x, z) => xf(loft(top === 'dome' ? [{ y: up + 2.4, r: 1 }, { y: up + 3.1, r: 0.86 }, { y: up + 3.7, r: 0.3 }, { y: up + 4.1, r: 0.03 }] : [{ y: up + 2.4, r: 1.16 }, { y: up + 5, r: 0.03 }], { n: d ? 6 : 9 }), { p: [x, 0, z] })), SLATE));
  out.push(part(xf(block(4.2, 4, 4.2, { y0: up + 0.9 }), {}), ASHLAR(80)), ...crown(top, 2.5, up + 4.9, 28.4, d));
  const eyes: Poly[] = []; for (const y of [5.2, 10.4]) eyes.push(sides(r + 0.01, (p, a) => lancet(0.36, 1.5, [p[0] + Math.cos(a) * (y > 8 ? 1.3 : -1.3), y, p[2] - Math.sin(a) * (y > 8 ? 1.3 : -1.3)], a))); eyes.push(sides(r + 0.01, (p, a) => join(...[-1.5, 0, 1.5].map((x) => lancet(0.7, 1.7, [p[0] + Math.cos(a) * x, 15, p[2] - Math.sin(a) * x], a)))), sides(2.12, (p, a) => join(...[-0.9, 0.9].map((x) => lancet(0.7, 1.7, [p[0] + Math.cos(a) * x, up + 2.2, p[2] - Math.sin(a) * x], a)))));
  out.push(part(join(...eyes), GLASS), part(join(xf(block(1.5, 2.5, 0.2, { y0: 0 }), { p: [0, 0, 3.55] }), lancet(1.5, 3.3, [0, 0, 3.56])), { c: PAL.leatherDark, v: 0.08, surf: 'timber' }));
  if (!d) out.push(part(join(...[-0.98, 0.98].map((x) => xf(block(0.4, 2.7, 0.4, { y0: -0.2 }), { p: [x, 0, 3.52] })), xf(block(2.5, 0.42, 0.44), { p: [0, 3.35, 3.5] })), TRIM));
  for (const [i, a] of [0, 1, 2, 3].map((k) => [k, (k * Math.PI) / 2] as const)) out.push(...hanging([Math.sin(a) * (r + 0.2), 13.6, Math.cos(a) * (r + 0.2)], 1.5, 5.6, i % 2 ? PAL.crimson : PAL.teal, d, a));
  return out;
}

/** The gate of a place that has been besieged and is proud of it: two towers, a long dark passage between them, and a lit gallery over it. Whoever comes up the road goes in between them. 12.4 by 4.8. */
export function greatGate(_v: number, d: Detail, top: Crown = 'spire'): Prop {
  const out: Prop = [], x0 = 4.62, n = d ? 8 : 12, up = 13;
  for (const s of [-1, 1]) {
    const at: V3 = [s * x0, 0, 0]; out.push(part(xf(loft([{ y: -0.6, rx: 1.58, rz: 2.4 }, { y: 1.6, rx: 1.5, rz: 2.25 }, { y: up, rx: 1.46, rz: 2.15 }], { n }), { p: at }), ASHLAR(30)), part(xf(join(loft([{ y: up - 0.9, rx: 1.48, rz: 2.17 }, { y: up, rx: 1.8, rz: 2.5 }, { y: up + 0.8, rx: 1.8, rz: 2.5 }], { n }), loft([{ y: 6.2, rx: 1.58, rz: 2.3 }, { y: 6.5, rx: 1.58, rz: 2.3 }], { n })), { p: at }), TRIM));
    if (!d) out.push(part(xf(crownTeeth(2.05, up + 0.8, 11, 0.5), { p: at, s: [0.82, 1, 1.1] }), TRIM));
    out.push(...moved(crown(top, 1.55, up + 0.9, 19.4, d), { p: at }), part(join(...[4, 8.6].map((y) => lancet(0.42, 1.6, [s * x0, y, 2.26])), lancet(0.42, 1.6, [s * x0, 8.6, -2.26], Math.PI)), GLASS));
    for (const q of [1, -1]) out.push(...hanging([s * x0, 7.9, q * 2.42], 1.15, 4.2, s * q < 0 ? PAL.teal : PAL.crimson, d, q > 0 ? 0 : Math.PI));
  }
  // The house over the passage: a gallery, a row of teeth, and the town's sun.
  out.push(part(join(xf(block(6.6, 6.2, 4, { y0: 5 }), {}), ...[-1, 1].flatMap((s) => [xf(block(0.8, 1.1, 3.9, { y0: 4 }), { p: [s * 2.66, 0, 0] }), xf(block(0.7, 0.6, 3.9, { y0: 4.5 }), { p: [s * 1.98, 0, 0] })])), ASHLAR(26)), part(join(xf(block(6.8, 0.4, 4.5), { p: [0, 11.2, 0] }), xf(block(6.6, 0.26, 4.2), { p: [0, 7.4, 0] }), ...[-1, 1].map((s) => xf(merlons(6.2, 11.4, 2, d, 0.62), { r: [0, s > 0 ? 0 : Math.PI, 0] }))), TRIM));
  out.push(part(join(...[-1, 1].flatMap((s) => [-2.1, -0.7, 0.7, 2.1].map((x) => lancet(0.78, 2.1, [x, 8.2, s * 2.01], s > 0 ? 0 : Math.PI)))), GLASS));
  for (const s of [-1, 1]) out.push(part(xf(dome([[-0.72, -0.86], [0.72, -0.86], [0.96, 0.42], [0, 1.05], [-0.96, 0.42]], [{ s: 1, z: 0 }, { s: 0.86, z: 0.16 }, { s: 0.8, z: 0.1 }], 0.04), { p: [0, 6.2, s * 2.02], r: [0, s > 0 ? 0 : Math.PI, 0] }), { c: (f) => (f.g < 5 ? PAL.brass : f.g < 11 ? PAL.teal : PAL.brass), v: 0.04, top: 0.2 }));
  out.push(...pennant([0, 11.3, 0], 4.6, 2.2, PAL.crimson, d), ...gateLamp(3.75, 0, 0.75, d));
  if (d) return out;
  out.push(part(join(...[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((x) => xf(loft([{ y: 4.35, r: 0.004 }, { y: 4.75, r: 0.09 }, { y: 5.3, r: 0.09 }], { n: 4 }), { p: [x, 0, 1.4] })), xf(block(5.2, 0.12, 0.12), { p: [0, 4.95, 1.4] })), iron), part(join(...[-1, 1].map((s) => xf(block(0.18, 4.2, 2.5, { y0: 0 }), { p: [s * 2.93, 0.05, -0.6] }))), { c: '#47362b', v: 0.08, surf: 'timber' }), part(join(...[-1, 1].flatMap((s) => [1, 3.2].map((y) => tube([[s * 2.8, y, -1.8], [s * 2.8, y, 0.6]], [0.06, 0.06], 4)))), iron));
  return out;
}
