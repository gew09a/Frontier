import { mulberry32 } from '@frontier/shared';
import { PAL } from './palette.ts';
import { block, cloth, dome, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { crownTeeth, house, iron, lit, merlons, pennant, plank, PLASTER, stone, type Detail } from './carpentry.ts';
import { gateLamp } from './fortress.ts';
import { part, type Prop } from './prop.ts';

/**
 * The fourth tier has its own masonry: white stone, gold crenellations, walls in two storeys. It must
 * be told from a City at eye level on the road, where the great spire is hidden behind the first roof.
 * Everything stands on the footprints of the City pieces it replaces; what juts out does so overhead.
 */
export const WHITE = '#b9b3a2', WHITE_SHADE = '#918a7a', GOLD = '#a88438', ROOF = '#2c4854';
/** A breath of its own light keeps white stone white on the shaded side, where most roads arrive. */
const wall = (h: number): Paint => ({ ...stone(h, WHITE, WHITE_SHADE), v: 0.05, glow: 0.12, fade: [-0.3, h * 0.35, 0.74] });
const gold: Paint = { c: (f) => (f.g % 4 ? GOLD : '#8b6d36'), v: 0.05, top: 0.26, surf: 'metal' }, tiles: Paint = { c: ROOF, v: 0.08, top: 0.18, surf: 'slate' };

/** Merlons with a gold cap each. */
function crest(len: number, y: number, z: number, d: Detail, k: number): Prop {
  const caps = merlons(len, 0, 0, d, k), p = caps.p.slice();
  for (let i = 0; i < p.length; i += 3) p[i + 1] = y + k * 1.0 + (p[i + 1]! / (k * 1.05)) * 0.2;
  // A cap is the merlon again, flat and a little wider.
  for (let i = 2; i < p.length; i += 3) p[i] = z + p[i]! * 1.18;
  return [part(merlons(len, y, z, d, k), wall(30)), part({ ...caps, p }, gold)];
}

/** Long cloth with gold at both ends, hanging free from a bar at the top. */
function longBanner(at: V3, w: number, len: number, c: string, d: Detail, yaw = 0): Prop {
  const t = { p: at, r: [0, yaw, 0] as V3 }, hang = (_x: number, y: number) => Math.max(0, at[1] - y) * 0.018;
  const out: Prop = [part(xf(cloth({ w0: w, w1: w * 0.96, len, cols: d ? 1 : 3, rows: d ? 3 : 8, thick: 0.04, hem: (u) => w * 0.42 * (1 - Math.abs(u)) }), t), { c: (f) => (f.y > at[1] - len * 0.13 || f.y < at[1] - len * 0.86 ? GOLD : c), v: 0.05, sway: hang, surf: 'cloth' })];
  out.push(part(xf(block(w * 1.25, 0.12, 0.12), { p: [at[0], at[1] + 0.05, at[2]], r: [0, yaw, 0] }), gold));
  if (!d) out.push(part(xf(dome([[0, -0.44], [0.4, 0], [0, 0.44], [-0.4, 0]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.02 }], 0.01), { p: [at[0] + Math.sin(yaw) * 0.05, at[1] - len * 0.42, at[2] + Math.cos(yaw) * 0.05], r: [0, yaw, 0], s: w * 0.8 }), { c: GOLD, sway: hang, surf: 'metal' }));
  return out;
}

const onion = (y: number, r: number, h: number, n: number): Poly => loft([{ y, r: r * 0.82 }, { y: y + h * 0.16, r }, { y: y + h * 0.34, r: r * 0.95 }, { y: y + h * 0.54, r: r * 0.56 }, { y: y + h * 0.7, r: r * 0.2 }, { y: y + h, r: 0.03 }], { n });

/** A gilded guardian with a spear, for places well above anyone's head. */
function guardian(at: V3, k: number, d: Detail): Prop {
  const n = d ? 5 : 7;
  const body = join(loft([{ y: 0, r: 0.46 }, { y: 1.25, r: 0.27 }, { y: 1.75, rx: 0.46, rz: 0.27 }, { y: 2.0, r: 0.13 }], { n }), xf(rock(mulberry32(3), 0.23, { detail: 0, cuts: 0 }), { p: [0, 2.24, 0.02] }), loft([{ y: 2.3, r: 0.25 }, { y: 2.42, r: 0.23 }, { y: 2.85, r: 0.02 }], { n: 5 }), tube([[0.56, -0.05, 0.22], [0.56, 3.1, 0.12]], [0.05, 0.05], 4), xf(loft([{ y: 0, r: 0.14 }, { y: 0.5, r: 0.005 }], { n: 4 }), { p: [0.56, 3.05, 0.12] }), xf(block(0.62, 0.95, 0.12, { bev: 0.05 }), { p: [-0.36, 1.0, 0.36], r: [0, -0.3, 0] }));
  return [part(xf(body, { p: at, s: k }), gold)];
}

export function metroWall(v: number, d: Detail): Prop {
  const out: Prop = [part(block(5.02, 5.7, 1.5, { y0: -0.4, tz: 0.92 }), wall(5.5)), part(xf(block(5.02, 3.5, 0.95, { y0: 0 }), { p: [0, 5.3, -0.3] }), wall(20))];
  out.push(part(join(xf(block(5.02, 0.26, 1.66), { p: [0, 5.3, 0] }), xf(block(5.02, 0.24, 1.12), { p: [0, 8.8, -0.3] })), gold), ...crest(5, 5.42, 0.58, d, 0.6), ...crest(5, 8.9, -0.02, d, 0.72));
  out.push(part(join(...[-1.65, 0, 1.65].map((x) => xf(block(0.46, 1.5, 0.12), { p: [x, 7.35, 0.19] }))), lit));
  // A pier with a gilded pinnacle on every joint gives the long wall a beat.
  out.push(part(xf(block(0.8, 9.3, 0.9, { y0: -0.3, tz: 0.6 }), { p: [2.2, 0, 0.42] }), wall(6)), part(xf(loft([{ y: 0, r: 0.6 }, { y: 0.3, r: 0.5 }, { y: 1.9, r: 0.03 }], { n: d ? 4 : 6 }), { p: [2.2, 8.95, 0.3] }), gold));
  if (v) out.push(...longBanner([v === 1 ? -0.82 : 0.78, 8.5, 0.98], 1.35, 5.9, v === 1 ? PAL.teal : PAL.crimson, d));
  if (d) return out;
  const r = mulberry32(v + 15);
  out.push(part(join(...Array.from({ length: 7 }, (_, i) => xf(block(0.3, 0.5, 0.36), { p: [-2.1 + i * 0.62, 4.95, 0.68] }))), { c: WHITE_SHADE, v: 0.05 }));
  out.push(part(join(...Array.from({ length: 4 }, () => xf(block(0.6 + r() * 0.5, 0.36, 0.12), { p: [(r() - 0.6) * 3.6, 0.6 + r() * 3.6, 0.72] }))), { c: WHITE, v: 0.07, top: 0.15 }));
  out.push(part(join(...[-1.65, 0, 1.65].map((x) => xf(join(block(0.72, 0.16, 0.2, { y0: 0.78 }), block(0.66, 0.14, 0.24, { y0: -0.9 })), { p: [x, 7.35, 0.22] }))), gold));
  return out;
}

export function metroTower(v: number, d: Detail): Prop {
  const n = d ? 8 : 10, out: Prop = [];
  out.push(part(loft([{ y: -0.4, r: 2.45 }, { y: 1.4, r: 2.28 }, { y: 11, r: 2.0 }, { y: 11.7, r: 2.5 }, { y: 12.6, r: 2.5 }], { n }), wall(9)), part(loft([{ y: 12.6, r: 1.62 }, { y: 16.6, r: 1.5 }], { n }), wall(60)));
  out.push(part(join(loft([{ y: 5.2, r: 2.28 }, { y: 5.55, r: 2.27 }], { n }), loft([{ y: 11.55, r: 2.56 }, { y: 11.95, r: 2.6 }], { n }), loft([{ y: 16.4, r: 1.62 }, { y: 16.75, r: v === 1 ? 1.75 : 2.05 }], { n })), gold));
  out.push(part(crownTeeth(2.3, 12.6, n, 0.62), wall(60)), part(xf(crownTeeth(2.3, 0, n, 0.68), { p: [0, 13.2, 0], s: [1, 0.24, 1] }), gold));
  if (v === 1) out.push(part(onion(16.7, 2.0, 5.6, n), gold));
  else out.push(part(loft([{ y: 16.75, r: 2.05 }, { y: 17.2, r: 1.8 }, { y: 23.2, r: 0.06 }], { n }), tiles), part(loft([{ y: 22.4, r: 0.24 }, { y: 22.7, r: 0.3 }, { y: 23.9, r: 0.02 }], { n: 6 }), gold));
  out.push(...pennant([0, v === 1 ? 22.0 : 23.4, 0], 1.9, 1.6, v === 2 ? PAL.teal : PAL.crimson, d));
  const slits: Poly[] = [];
  for (let i = 0; i < (d ? 4 : 6); i++) { const a = (i / (d ? 4 : 6)) * 6.283, X = Math.sin(a), Z = Math.cos(a); slits.push(xf(block(0.42, 1.7, 0.16), { p: [X * 1.55, 14.7, Z * 1.55], r: [0, a, 0] })); if (i % 2) slits.push(xf(block(0.34, 1.1, 0.16), { p: [X * 2.14, 7.6, Z * 2.14], r: [0, a, 0] })); }
  out.push(part(join(...slits), lit));
  for (const yaw of [0, Math.PI]) out.push(...longBanner([0, 10.9, Math.cos(yaw) * 2.34], 1.25, 4.9, v === 2 ? PAL.crimson : PAL.teal, d, yaw));
  return out;
}

/** Twin gate towers under gold domes, a lit gallery, guardians in front and a covered bridge high above the arch. */
export function metroGate(_v: number, d: Detail): Prop {
  const out: Prop = [], n = 8, drum = (y0: number, y1: number, rx: number, rz: number, k: number): Poly => loft([{ y: y0, rx, rz, sq: 0.55 }, { y: y1, rx: rx * k, rz: rz * k, sq: 0.55 }], { n });
  for (const s of [-1, 1]) {
    const x = s * 3.95;
    out.push(part(xf(join(drum(-0.4, 12.8, 0.94, 1.5, 0.92), drum(12.8, 13.5, 0.9, 1.4, 1.28), drum(13.5, 14.5, 1.16, 1.78, 1)), { p: [x, 0, 0] }), wall(9)));
    out.push(part(xf(join(drum(4.7, 5.05, 0.98, 1.56, 1), drum(10.6, 10.95, 0.94, 1.5, 1), drum(13.35, 13.65, 1.2, 1.84, 1), xf(onion(0, 1.35, 5.8, n), { p: [0, 14.5, 0], s: [1, 1, 1.25] })), { p: [x, 0, 0] }), gold));
    out.push(part(join(...[8.0, 12.0].map((y) => xf(block(0.4, 1.2, 0.16), { p: [x, y, -1.44] })), xf(block(0.42, 1.2, 0.16), { p: [x, 12.0, 1.4] })), lit), ...pennant([x, 19.9, 0], 2.2, 1.8, s < 0 ? PAL.crimson : PAL.teal, d));
    // The guardian stands on a bracket five metres up.
    out.push(part(xf(loft([{ y: -1.0, r: 0.12 }, { y: 0, r: 0.62 }, { y: 0.18, r: 0.66 }], { n: 6 }), { p: [x, 6.0, 1.62] }), wall(40)), ...guardian([x, 6.18, 1.66], 1.32, d));
    out.push(...longBanner([x, 5.0, 1.72], 1.15, 3.5, s < 0 ? PAL.teal : PAL.crimson, d));
  }
  out.push(part(xf(block(6.4, 4.3, 2.1, { y0: 0 }), { p: [0, 5.2, 0] }), wall(24)), part(join(...[-1, 1].flatMap((s) => [xf(block(0.9, 1.0, 2.0, { y0: 0 }), { p: [s * 2.6, 4.5, 0] }), xf(block(0.75, 0.55, 2.0, { y0: 0 }), { p: [s * 1.85, 4.85, 0] })])), wall(8)));
  out.push(part(join(xf(block(6.5, 0.28, 2.3), { p: [0, 5.35, 0] }), xf(block(6.5, 0.3, 2.34), { p: [0, 9.5, 0] })), gold), ...crest(6.2, 9.65, 0.86, d, 0.7));
  out.push(part(join(...[-2.2, 2.2].flatMap((x) => [1, -1].map((z) => xf(block(0.8, 2.3, 0.12), { p: [x, 7.4, z * 1.08] })))), lit));
  out.push(...gateLamp(4.1, -0.45, 0.75, d));
  // The town's sun, a man's height across.
  out.push(part(xf(dome([[-1.05, -1.25], [1.05, -1.25], [1.4, 0.6], [0, 1.5], [-1.4, 0.6]], [{ s: 1, z: 0 }, { s: 0.88, z: 0.2 }, { s: 0.82, z: 0.1 }], 0.05), { p: [0, 7.45, 1.1] }), { c: (f) => (f.g < 11 ? GOLD : ROOF), v: 0.04, top: 0.2 }), part(xf(join(loft([{ y: 0, r: 0.46 }, { y: 0.08, r: 0.42 }], { n: 8 }), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = -1.5 + i * 0.5; return xf(block(0.15, 0.1, 0.44, { tx: 0.5 }), { p: [Math.sin(a) * 0.82, 0.03, -Math.cos(a) * 0.82], r: [0, -a, 0] }); })), { r: [Math.PI / 2, 0, 0], p: [0, 7.25, 1.24] }), { c: '#fff3d0', glow: 0.25, v: 0.03 }));
  // Bridge: a second storey of town above the road.
  out.push(part(xf(block(6.6, 1.9, 1.5, { y0: 0 }), { p: [0, 11.6, 0] }), wall(60)), part(join(xf(block(6.7, 0.2, 1.7), { p: [0, 11.6, 0] }), xf(block(6.7, 0.18, 1.74), { p: [0, 13.5, 0] })), gold), part(xf(loft([{ y: -3.3, rx: 0.06, rz: 0.06 }, { y: 3.3, rx: 0.06, rz: 0.06 }], { n: 4 }), { r: [0, 0, Math.PI / 2], p: [0, 14.9, 0] }), gold));
  out.push(part(join(...[-1, 1].map((s) => xf(block(6.7, 0.14, 1.75), { p: [0, 14.22, s * 0.5], r: [s * 0.95, 0, 0] }))), tiles), part(join(...[-2.1, -0.7, 0.7, 2.1].flatMap((x) => [1, -1].map((z) => xf(block(0.7, 1.0, 0.1), { p: [x, 12.6, z * 0.77] })))), lit));
  if (d) return out;
  out.push(part(join(...[-2.4, -1.2, 0, 1.2, 2.4].map((x) => xf(loft([{ y: 4.55 - 0.04 * x * x, r: 0.004 }, { y: 4.95, r: 0.09 }, { y: 5.4, r: 0.09 }], { n: 4 }), { p: [x, 0, 0.5] }))), iron));
  for (const s of [-1, 1]) out.push(part(xf(block(0.2, 4.2, 2.6, { y0: 0 }), { p: [s * 2.98, 0.05, -2.0] }), { ...plank, c: '#5f4533' }), part(xf(join(block(0.26, 0.22, 2.6, { y0: 0.9 }), block(0.26, 0.22, 2.6, { y0: 3.1 })), { p: [s * 2.98, 0, -2.0] }), gold));
  return out;
}

/** Four floors where a City has two: the roofs are what shows above the wall. */
export function metroHouse(v: number, d: Detail): Prop {
  const top = [9.6, 10.8, 8.6][v]!, rows = [4.4, 6.6, 8.7].filter((y) => y < top - 0.7);
  const out = house({
    w: 5.2, d: 5.2, wall: top, rise: 3.7, floor: 3.05, jetty: 0.2, gableFront: v !== 1, footing: 0.8, plaster: ['#cfbd8d', '#cab27b', '#bdb894'][v]!, shutter: [ROOF, PAL.crimson, ROOF][v]!,
    roof: { kind: 'shingle', color: [ROOF, PAL.crimson, '#876733'][v]!, over: 0.32, ends: 0.35 },
    doorX: v === 1 ? 1.1 : -0.95, windows: [[v === 1 ? -1.1 : 1.15, 1.95], ...rows.flatMap((y) => [[-1.25, y], [1.25, y]] as [number, number][])], side: rows.map((y, i) => [i % 2 ? -1 : 0.9, y] as [number, number]), chimney: [v === 1 ? -1.6 : 1.7, -1.4, top + 3.2],
  }, d);
  if (v === 2) out.push(part(xf(loft([{ y: 3, r: 0.2 }, { y: 4.2, r: 0.95 }, { y: top + 2.2, r: 0.92 }], { n: 8 }), { p: [2.3, 0, 2.3] }), wall(20)), part(xf(loft([{ y: top + 2.2, r: 1.25 }, { y: top + 2.6, r: 1.05 }, { y: top + 6, r: 0.04 }], { n: 8 }), { p: [2.3, 0, 2.3] }), tiles), part(xf(loft([{ y: top + 1.8, r: 1.02 }, { y: top + 2.2, r: 1.2 }], { n: 8 }), { p: [2.3, 0, 2.3] }), gold), part(join(...[0, 1, 2].map((i) => xf(block(0.36, 0.9, 0.1), { p: [2.3 + Math.sin(i * 1.57) * 0.93, top + 0.6, 2.3 + Math.cos(i * 1.57) * 0.93], r: [0, i * 1.57, 0] }))), lit));
  else out.push(part(xf(loft([{ y: 0, r: 0.16 }, { y: 0.3, r: 0.24 }, { y: 1.3, r: 0.02 }], { n: 6 }), { p: v === 1 ? [2.5, top + 3.75, 0] : [0, top + 3.75, 2.6] }), gold));
  return out;
}

/** City stone and plaster turned white, dull brass turned gold: the same keep, one tier up. */
const GILD: Readonly<Record<string, string>> = {
  '#877e6d': WHITE, '#655e51': WHITE_SHADE, '#80786a': WHITE, '#615a4e': WHITE_SHADE, '#857c6b': WHITE, '#645c50': WHITE_SHADE, [PLASTER]: '#c4bb9f', '#33474b': ROOF, '#533235': '#5a3236',
  [PAL.stone]: WHITE, [PAL.stoneShade]: WHITE_SHADE, [PAL.brassDark]: GOLD, [PAL.brass]: GOLD, [PAL.teal]: ROOF,
  // The great landmarks (town/landmarks.ts): their walls white, their crenellations gold.
  '#8a8272': WHITE, '#6c6558': WHITE_SHADE, '#8b8475': GOLD, '#776f61': '#8f7030', '#3e4146': ROOF, '#3c4a48': ROOF, '#978c74': '#c4bb9f', '#8d826b': '#bdb497', '#4c443d': ROOF,
};
export const gild = (prop: Prop): Prop => prop.map(({ poly, paint }) => {
  const { c } = paint;
  return part(poly, { ...paint, c: typeof c === 'string' ? GILD[c] ?? c : (f) => { const own = c(f); return GILD[own] ?? own; } });
});
