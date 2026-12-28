import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { gableRoof, house, iron, moved, plank, timber, type Detail, type HouseSpec } from '../../kit/carpentry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { BUILDS } from '../../../materials/way.ts';
import { drownedHouse } from './carving.ts';
import { ONCE_PIECES } from './abbeyOnce.ts';
import { OUTSIDE_PIECES } from './abbeyOutside.ts';
import { PIT_PIECES } from './abbeyPit.ts';
import { ROOM_PIECES } from './abbeyRooms.ts';
import { SEWING_PIECES } from './abbeySewing.ts';
import { STONE_PIECES } from './abbeyStone.ts';
import { TERRACE_PIECES } from './abbeyTerraces.ts';
import { TOWN_PIECES } from './abbeyTown.ts';
import { TAU, dice, linen, type Piece } from './common.ts';

/**
 * What stands in the valley of Saint Orla, and nowhere else. Everything has stood in water, and most of it stands there still: dark and green
 * at the foot, pale where the river's light reaches it. `plain` is what one sees of it from the other side of the valley.
 */
const Q = Math.PI / 2, wet = '#3d4237';
const wetOak: Paint = { c: (f) => (f.g % 5 === 0 ? '#4c4338' : '#3b362d'), v: 0.09, top: 0.2, surf: 'timber' }, paleOak: Paint = { c: (f) => (f.g % 4 === 0 ? '#6f6350' : '#5b5143'), v: 0.08, top: 0.18, surf: 'timber' };
const field: Paint = { c: (f) => ['#8d8778', '#7b7667', '#9a9382', '#6d6a5c'][f.g % 4]!, v: 0.08, top: 0.16, fade: [-0.4, 2.2, 0.6], surf: 'stone' };
const pale: Paint = { c: (f) => (f.g % 5 === 0 ? '#9c9382' : '#aca28e'), v: 0.05, top: 0.14, surf: 'stone' };
const hemp: Paint = { c: '#8f7f5f', v: 0.07, top: 0.1, surf: 'cloth' }, sail: Paint = { c: (f) => (f.g % 7 === 0 ? '#8f8a78' : '#a7a18d'), v: 0.05, top: 0.14, surf: 'cloth' };
const leadGrey: Paint = { c: (f) => (f.g % 3 ? '#7f878a' : '#969c9b'), v: 0.05, top: 0.24, surf: 'metal' }, slate = ['#3f474c', '#4a4a48', '#39434a', '#4e463f'];
const amber: Paint = { c: '#ffb14e', glow: 0.8, v: 0.05, top: 0 };

// ── Penny Street: six houses in four washes, each a little out of true ──
const WASH = ['#9a8a6e', '#86795f', '#a08d78', '#7d7768'];
export const HOUSE_SPECS: Readonly<Record<string, (v: number) => HouseSpec>> = {
  a: (v) => ({ w: 8.2, d: 5.6, wall: 5.6, rise: 3.2, floor: 2.9, jetty: 0.3, gableFront: false, footing: 0.9, shutter: null, plaster: WASH[v]!, roof: { kind: 'slate', color: slate[v]!, over: 0.4, ends: 0.3 }, doorX: -2.2, windows: [[0.4, 1.9], [2.7, 1.9], [-2.6, 4.4], [0, 4.4], [2.6, 4.4]], side: [[0, 4.4]], chimney: [2.9, -1, 9.8] }),
  b: (v) => ({ w: 6.2, d: 5.4, wall: 7.9, rise: 3, floor: 2.9, jetty: 0.36, gableFront: false, footing: 0.8, shutter: null, plaster: WASH[(v + 1) % 4]!, roof: { kind: 'slate', color: slate[(v + 2) % 4]!, over: 0.36, ends: 0.3 }, doorX: 1.6, windows: [[-1.1, 1.9], [-1.7, 4.3], [1.4, 4.3], [-1.7, 6.8], [1.4, 6.8]], side: [[0.6, 4.3], [-0.6, 6.8]], chimney: [-2, 0.6, 11.6] }),
  c: (v) => ({ w: 5, d: 6.1, wall: 8.6, rise: 4, floor: 3, jetty: 0.42, gableFront: true, footing: 0.8, shutter: null, plaster: WASH[(v + 2) % 4]!, roof: { kind: 'slate', color: slate[(v + 1) % 4]!, over: 0.36, ends: 0.4 }, doorX: -1.1, windows: [[1.1, 1.9], [-1, 4.5], [1.1, 4.5], [0, 7.2], [0, 9.8]], side: [[1.4, 4.5], [-1.2, 7.2]], chimney: [1.5, -1.8, 13] }),
  d: (v) => ({ w: 7.8, d: 6.4, wall: 5.2, rise: 4, floor: 2.8, jetty: 0.2, gableFront: false, footing: 1, shutter: null, plaster: WASH[(v + 3) % 4]!, roof: { kind: 'slate', color: slate[v]!, over: 0.5, ends: 0.35 }, doorX: 0.3, doorW: 1.7, windows: [[-2.5, 1.8], [2.7, 1.8], [-2.4, 4.1], [2.4, 4.1]], side: [[1.4, 4.1], [-1.4, 4.1]], chimney: [-2.6, 1, 10] }),
  e: (v) => ({ w: 6.2, d: 6.8, wall: 9, rise: 4.3, floor: 3.1, jetty: 0.4, gableFront: true, footing: 0.9, shutter: null, plaster: WASH[v]!, roof: { kind: 'slate', color: slate[(v + 3) % 4]!, over: 0.4, ends: 0.45 }, doorX: 1.3, windows: [[-1.3, 2], [-1.6, 4.7], [1.4, 4.7], [-1.3, 7.5], [1.3, 7.5], [0, 10.4]], side: [[1.8, 4.7], [-1, 4.7], [0.4, 7.5]], chimney: [-1.9, -2, 13.8] }),
  f: (v) => ({ w: 8.2, d: 5.2, wall: 9.6, rise: 3, floor: 3, jetty: 0.34, gableFront: false, footing: 0.8, shutter: null, plaster: WASH[(v + 2) % 4]!, roof: { kind: 'slate', color: slate[(v + 1) % 4]!, over: 0.36, ends: 0.3 }, doorX: -2.6, windows: [[0, 1.9], [2.6, 1.9], [-2.6, 4.5], [0.2, 4.5], [2.7, 4.5], [-2.5, 7.8], [1.3, 7.8]], side: [[0, 4.5], [0, 7.8]], chimney: [2.7, -0.8, 13.4] }),
};
/** Where the water has stood: everything below it goes dark and green. And old houses lean. */
/** Light in the town is candle light through old glass, and it is the only warm thing in the valley. One attic behind Tallow Lane knows better. */
const home: Paint = { c: (f) => ['#ffb650', '#ffc467', '#ff9f3c'][f.g % 3]!, glow: 1, v: 0.06, top: 0, surf: 'none' };
const sunk = (prop: Prop, v: number, high: number): Prop => { const lean = (v % 2 ? 1 : -1) * (0.012 + 0.006 * v); return prop.map((q) => ({ poly: warp(q.poly, (x, y, z) => [x + y * lean + Math.max(0, y - 5) * lean * 1.6, y, z + y * lean * 0.5]), paint: q.paint.glow ? home : q.paint.surf === 'slate' ? q.paint : { ...q.paint, fade: [-0.2, high, 0.42] as const } })); };
/**
 * A house of this town from close by. The kit's own costs up to 4600 triangles, most of it in the frames of windows; forty-five stand here wall to wall. So:
 * the walls and timbers it has from afar, the real roof course by course, and every window with a frame cut from one board.
 */
function lean(o: HouseSpec): Prop {
  const far = house(o, 1), jet = o.jetty ?? 0, floor = o.floor ?? o.wall, W = o.w - 0.3, D = o.d - 0.3, W2 = W + jet * 1.2, D2 = D + jet * 2, len = o.gableFront ? D2 : W2, span = o.gableFront ? W2 : D2, turn = (q: Prop): Prop => (o.gableFront ? moved(q, { r: [0, Q, 0] }) : q);
  const roof = { len, span, eave: o.wall, rise: o.rise, ...o.roof }, first = 3 + (jet > 0 || floor < o.wall ? 1 : 0), many = gableRoof(roof, 1).length, wood: Poly[] = [], out: Prop = [...far.slice(0, first), ...turn(gableRoof(roof, 0)), ...far.slice(first + many)];
  const frame = (x: number, y: number, z: number, yaw: number, w: number, h: number): void => {
    const p: number[] = [], f: number[] = [], g: number[] = [], bar = (x0: number, y0: number, x1: number, y1: number, d: number): void => { const n = p.length / 3; p.push(x0, y0, d, x1, y0, d, x1, y1, d, x0, y1, d); f.push(n, n + 1, n + 2, n, n + 2, n + 3); g.push(1, 1); }, a = w / 2, b = h / 2, t = 0.085;
    bar(-a - t, b, a + t, b + t, 0.1); bar(-a - t, -b, -a, b, 0.1); bar(a, -b, a + t, b, 0.1); bar(-0.028, -b, 0.028, b, 0.085); bar(-a, -0.028, a, 0.028, 0.085);
    wood.push(xf({ p, f, g }, { p: [x, y, z], r: [0, yaw, 0] }), xf(xf(block(w + 0.4, 0.1, 0.22, { bev: 0 }), { p: [0, -b - 0.05, 0.06] }), { p: [x, y, z], r: [0, yaw, 0] }));
  };
  for (const [x, y] of o.windows) frame(x, y, (y > floor ? D2 : D) / 2 + 0.03, 0, 0.72, 0.82);
  for (const [z, y] of o.side ?? []) for (const s of [-1, 1]) frame(s * ((y > floor ? W2 : W) / 2 + 0.03), y, z, s * Q, 0.7, 0.8);
  const above = o.windows.filter(([, y]) => y > floor && y < o.wall); for (const [x, y] of o.rear ?? (above.length ? above : [[-o.w * 0.22, 1.9] as const])) frame(-x, y, -(y > floor ? D2 : D) / 2 - 0.03, Math.PI, 0.66, 0.76);
  // A door of four boards, with a step before it.
  if (!o.noDoor) { const dx = o.doorX ?? 0, dw = o.doorW ?? 1.3, dh = o.doorH ?? 2.45; for (const [x, w, h, y] of [[dx - dw / 2 - 0.07, 0.15, dh + 0.1, 0], [dx + dw / 2 + 0.07, 0.15, dh + 0.1, 0], [dx, dw + 0.3, 0.16, dh + 0.02]] as const) wood.push(xf(block(w, h, 0.22, { y0: 0, bev: 0 }), { p: [x, y, D / 2 + 0.07] })); out.push(part(join(...[0.7, dh - 0.55].map((y) => xf(block(dw * 0.8, 0.07, 0.04, { bev: 0 }), { p: [dx - dw * 0.08, y, D / 2 + 0.1] })), xf(block(0.05, 0.12, 0.08, { bev: 0 }), { p: [dx + dw * 0.33, dh * 0.45, D / 2 + 0.12] })), iron), part(xf(block(dw + 0.5, 0.22, 0.5, { y0: -0.05, bev: 0.03 }), { p: [dx, 0, D / 2 + 0.3] }), field)); }
  out.push(part(join(...wood), timber)); return out;
}
const town = (k: keyof typeof HOUSE_SPECS): Piece => ({ variants: 4, bake: true, hide: 400, lod: 46, cut: { heavy: true, shut: true, lod: 13, tide: 3.4, moss: 1.3, also: (h, v, far) => drownedHouse(HOUSE_SPECS[k]!(v))(h, v, far) },
  build: (v) => sunk(BUILDS ? house(HOUSE_SPECS[k]!(v), 0) : lean(HOUSE_SPECS[k]!(v)), v, 2.6), plain: (v) => sunk(house(HOUSE_SPECS[k]!(v), 1), v, 2.6) });

// ── The vines ──
/** Four metres of dry wall, as high as a terrace, and what has begun to belly out of it. */
function drywall(v: number, d: Detail): Prop {
  const q = dice(v + 40), H = 5.1, out: Poly[] = [];
  if (d) return [part(xf(block(4.06, H + 0.4, 1.1, { y0: -0.5, bev: 0 }), {}), field)];
  for (let y = -0.5, row = 0; y < H - 0.2; row++) { const h = 0.52 + q() * 0.26; for (let x = -2.05 - (row % 2) * 0.35; x < 2.03;) { const w = Math.min(0.55 + q() * 0.75, 2.05 - x + 0.02); if (w < 0.2) break; if (x + w > -2.03) out.push(xf(block(w - 0.03, h - 0.02, 1.05 + q() * 0.3, { bev: 0.06 }), { p: [x + w / 2, y + h / 2, (q() - 0.5) * 0.2 + Math.sin((y / H) * Math.PI) * 0.12 * (v % 3)], r: [0, (q() - 0.5) * 0.06, (q() - 0.5) * 0.04] })); x += w; } y += h; }
  return [part(join(...out), field), part(join(...Array.from({ length: 5 }, (_, i) => xf(block(0.7 + q() * 0.4, 0.2, 1.4, { bev: 0.04 }), { p: [-1.7 + i * 0.84, H + 0.02, 0], r: [0, (q() - 0.5) * 0.14, (q() - 0.5) * 0.05] }))), pale)];
}
/** Four stocks on their stakes, a wire between, and what the river has hung on it. */
function vines(v: number, d: Detail): Prop {
  const q = dice(v + 70), stocks: Poly[] = [], stakes: Poly[] = [], weed: Poly[] = [];
  for (let i = 0; i < 4; i++) {
    const x = -1.9 + i * 1.25 + (q() - 0.5) * 0.2, h = 1.7 + q() * 0.4, tip = (q() - 0.5) * 0.4; stakes.push(xf(block(0.09, h, 0.09, { y0: -0.2, bev: 0 }), { p: [x, 0, 0], r: [(q() - 0.5) * 0.12, 0, (q() - 0.5) * 0.14] }));
    if (d) { stocks.push(tube([[x, -0.1, 0.1], [x + tip, 1, 0]], [0.14, 0.09], 3)); continue; }
    const knee: V3 = [x + (q() - 0.5) * 0.3, 0.45 + q() * 0.2, 0.16]; stocks.push(tube([[x + 0.12, -0.15, 0.14], knee, [x + tip * 0.6, 0.95, 0.02]], [0.1, 0.075, 0.09], 5));
    for (const s of [-1, 1]) stocks.push(tube([[x + tip * 0.6, 0.94, 0.02], [x + s * 0.35, 1.18 + q() * 0.2, (q() - 0.5) * 0.2], [x + s * (0.6 + q() * 0.3), 0.9 + q() * 0.6, (q() - 0.5) * 0.3]], [0.05, 0.03, 0.008], 4));
    if (q() < 0.6) weed.push(xf(cloth({ w0: 0.3 + q() * 0.3, w1: 0.12, len: 0.5 + q() * 0.6, cols: 1, rows: 3 }), { p: [x + 0.3, 1.2, 0.05], r: [0, q() * 6, 0] }));
  }
  const out: Prop = [part(join(...stocks), { c: '#2f2a24', v: 0.1, top: 0.22, surf: 'timber' }), part(join(...stakes), paleOak)];
  if (!d) { out.push(part(tube([[-2.1, 1.16, 0], [0, 1.08, 0.03], [2.2, 1.18, 0]], [0.014], 3), iron)); if (weed.length) out.push(part(join(...weed), { c: '#4d5a3f', v: 0.12, surf: 'leaf', sway: (_x, y) => Math.max(0, 1.2 - y) * 0.05 })); }
  return out;
}
/** A beam press as big as a house: a whole oak for a lever, a stone box at its end, a screw one walks round, and a roof on posts over all of it. */
function press(_v: number, d: Detail): Prop {
  const out: Prop = [], posts: Poly[] = [], n = d ? 6 : 10;
  for (const x of [-6.4, -2.2, 2.2, 6.4]) for (const z of [-3.2, 3.2]) posts.push(xf(block(0.46, 5.6, 0.46, { y0: -0.3, bev: d ? 0 : 0.05 }), { p: [x, 0, z] }));
  for (const z of [-3.2, 3.2]) posts.push(xf(block(13.8, 0.44, 0.44), { p: [0, 5.3, z] }));
  out.push(part(join(...posts), wetOak));
  const roof = (s: number): Poly => xf(block(14.6, 0.26, 5), { p: [0, 6.7, s * 2.05], r: [s * 0.62, 0, 0] }); out.push(part(join(roof(1), roof(-1)), { c: '#3f474c', v: 0.09, top: 0.12, surf: 'slate' }));
  // The lever: hewn, thicker at the root, sagging under itself.
  out.push(part(tube([[-6.9, 3.5, 0], [-3.5, 3.3, 0], [0.5, 3.2, 0], [4.6, 3.3, 0], [8.4, 3.62, 0], [10.6, 3.9, 0]], [0.86, 0.9, 0.8, 0.66, 0.54, 0.46], n), { c: (f) => (f.g % 6 === 0 ? '#5a4a39' : '#4a3d30'), v: 0.1, top: 0.2, surf: 'timber' }));
  for (const z of [-1.15, 1.15]) out.push(part(xf(block(0.6, 5, 0.6, { y0: -0.3, bev: 0.06 }), { p: [-6.2, 0, z] }), wetOak));
  // The basket it presses, and the stone trough it stands in.
  out.push(part(xf(loft([{ y: 0.55, r: 1.75 }, { y: 1.7, r: 1.7 }, { y: 2.3, r: 1.62 }], { n: d ? 8 : 18, cut: true }), { p: [-2.6, 0, 0] }), paleOak), part(xf(block(3.2, 0.5, 2.6), { p: [-2.6, 2.6, 0] }), wetOak), part(xf(block(5, 0.8, 4.4, { y0: -0.2, bev: 0.08 }), { p: [-2.6, 0, 0] }), pale));
  out.push(part(xf(block(1.1, 0.05, 6.5), { p: [0.6, 0.18, 3.6] }), { c: '#5e1c22', glow: 0.12, v: 0.05, surf: 'none' }), part(xf(block(0.5, 0.3, 6.5, { y0: -0.1 }), { p: [1.35, 0, 3.6] }), pale), part(xf(block(0.5, 0.3, 6.5, { y0: -0.1 }), { p: [-0.15, 0, 3.6] }), pale));
  // The screw at the far end of it, and the bars men walk round with.
  out.push(part(xf(loft([{ y: 0, r: 0.34 }, { y: 5.2, r: 0.3 }], { n: n }), { p: [9.4, 0, 0] }), wetOak), part(xf(block(2, 1.4, 2, { y0: -0.2, bev: 0.1 }), { p: [9.4, 0, 0] }), pale));
  if (!d) { out.push(part(join(...Array.from({ length: 14 }, (_, i) => xf(tube(Array.from({ length: 9 }, (_, k): V3 => { const a = (k / 8) * TAU; return [Math.sin(a) * 0.37, 1.5 + i * 0.26 + (k / 8) * 0.26, Math.cos(a) * 0.37]; }), [0.05], 3), { p: [9.4, 0, 0] }))), paleOak), part(join(...[0, 1].map((i) => xf(tube([[-3, 1.25, 0], [3, 1.25, 0]], [0.1, 0.1], 6), { r: [0, i * Q + 0.3, 0], p: [9.4, 0, 0] }))), paleOak)); for (const y of [0.9, 1.5, 2.1]) out.push(part(xf(tube(Array.from({ length: 19 }, (_, k): V3 => { const a = (k / 18) * TAU; return [Math.sin(a) * 1.76, y, Math.cos(a) * 1.76]; }), [0.045], 4), { p: [-2.6, 0, 0] }), iron)); }
  return out;
}

// ── The harbour ──
/** A treadwheel crane: a house on a turntable, a wheel somebody walks in, and an arm over the water with something long on its hook. */
function crane(_v: number, d: Detail): Prop {
  const n = d ? 8 : 20, out: Prop = [], arm: V3[] = [[0, 9.4, 1.2], [0, 14.4, 7.4], [0, 18.6, 13.4]];
  out.push(part(xf(block(7.2, 3, 7.2, { y0: -1.2, bev: 0.08 }), {}), { ...field, fade: [-1.2, 2, 0.45] }), part(xf(block(6.6, 6.4, 6.4, { y0: 1.8, tx: 0.94, tz: 0.94 }), {}), { c: (f) => (f.g % 3 ? '#54493b' : '#463d32'), v: 0.09, top: 0.12, fade: [1.8, 4.6, 0.6], surf: 'timber' }));
  // Its frame, and on two sides a door nobody shuts, a hatch, and the light of whoever walks in the wheel.
  if (!d) {
    const X = 3.27, Z = 3.17, frame: Poly[] = [], dark: Poly[] = [], light: Poly[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) frame.push(xf(block(0.34, 6.4, 0.34, { y0: 1.8, tx: 0.9, tz: 0.9 }), { p: [sx * X * 0.985, 0, sz * Z * 0.985] }));
    for (const y of [1.95, 4.9, 8]) { const k = 1 - 0.06 * ((y - 1.8) / 6.4); for (const e of [-1, 1]) frame.push(xf(block(6.6 * k, 0.26, 0.2), { p: [0, y, e * Z * k + e * 0.04] }), xf(block(0.2, 0.26, 6.4 * k), { p: [e * X * k + e * 0.04, y, 0] })); }
    for (const e of [-1, 1]) { frame.push(xf(block(0.18, 3.5, 0.14), { p: [e * 1.9, 3.4, -Z - 0.02], r: [0, 0, e * 0.42] }), xf(block(0.14, 3.5, 0.18), { p: [-X - 0.02, 3.4, e * 1.9], r: [e * -0.42, 0, 0] }), xf(block(0.18, 3.2, 0.14), { p: [e * 1.7, 6.4, -Z + 0.1], r: [0, 0, e * -0.4] }), xf(block(0.14, 3.2, 0.18), { p: [-X + 0.1, 6.4, e * 1.7], r: [e * 0.4, 0, 0] })); }
    for (const [w, h, y, dx] of [[1.3, 2.5, 3.1, 0], [0.9, 0.9, 6.3, 0.2]] as const) { dark.push(xf(block(w, h, 0.05), { p: [dx, y, -Z - 0.02 + (y > 5 ? 0.14 : 0.03)] }), xf(block(0.05, h, w), { p: [-X - 0.02 + (y > 5 ? 0.14 : 0.03), y, dx] })); }
    for (const e of [-1, 1]) for (const [w, h, y, dx] of [[1.3, 2.5, 3.1, 0], [0.9, 0.9, 6.3, 0.2]] as const) frame.push(xf(block(0.12, h + 0.2, 0.12), { p: [dx + e * (w / 2 + 0.05), y, -Z - 0.04 + (y > 5 ? 0.12 : 0)] }), xf(block(0.12, h + 0.2, 0.12), { p: [-X - 0.04 + (y > 5 ? 0.12 : 0), y, dx + e * (w / 2 + 0.05)] }));
    light.push(xf(block(0.5, 0.62, 0.03), { p: [0.2, 6.3, -Z + 0.08] }), xf(block(0.03, 0.62, 0.5), { p: [-X + 0.08, 6.3, 0.2] }));
    out.push(part(join(...frame), paleOak), part(join(...dark), { c: '#191613', v: 0.05, top: 0, surf: 'timber' }), part(join(...light), { c: '#e9a14c', glow: 0.8, v: 0, top: 0, surf: 'none' }));
  }
  const roof = (s: number): Poly => xf(block(7.8, 0.26, 5), { p: [0, 10.1, s * 1.95], r: [s * 0.86, 0, 0] }); out.push(part(join(roof(1), roof(-1)), { c: '#39434a', v: 0.08, top: 0.12, surf: 'slate' }));
  for (const s of [-1, 1]) out.push(part(tube(arm.map(([x, y, z]): V3 => [x + s * (0.95 - z * 0.05), y, z]), [0.3, 0.26, 0.2], d ? 4 : 6), wetOak));
  out.push(part(join(...(d ? [0.5] : [0.15, 0.35, 0.55, 0.75, 0.95]).map((t) => xf(block(1.7 - t * 0.9, 0.18, 0.18), { p: [0, 9.4 + t * 9.2, 1.2 + t * 12.2] }))), wetOak), part(tube([[0, 11.6, -3.6], [0, 18.6, 13.2]], [0.07, 0.07], 3), hemp), part(tube([[0, 18.5, 13.5], [0, 8.2, 13.5]], [0.06, 0.06], 3), hemp));
  // The wheel, in its shed at the side.
  const rim = (x: number, r: number, k: number): Poly => tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * TAU; return [x, 5.2 + Math.sin(a) * r, Math.cos(a) * r]; }), [k], d ? 3 : 5);
  out.push(part(join(rim(3.7, 2.7, 0.16), rim(5.2, 2.7, 0.16), ...Array.from({ length: d ? 4 : 16 }, (_, i) => { const a = (i / (d ? 4 : 16)) * TAU; return xf(block(1.5, 0.1, 0.5), { p: [4.45, 5.2 + Math.sin(a) * 2.6, Math.cos(a) * 2.6], r: [-a + Q, 0, 0] }); }), ...[0, 1, 2].map((i) => xf(block(0.14, 5.3, 0.2), { p: [5.2, 5.2, 0], r: [(i / 3) * Math.PI, 0, 0] }))), paleOak));
  out.push(...moved(shroud(0, d), { p: [0, 5.6, 13.5] }));
  if (!d) out.push(part(join(xf(block(0.5, 0.7, 0.4, { bev: 0.05 }), { p: [0, 8.2, 13.5] }), tube([[0, 7.9, 13.5], [0.2, 7.6, 13.5], [0, 7.35, 13.5]], [0.06], 5)), iron));
  return out;
}
/** Somebody sewn into sailcloth, upright, with a plate of lead at his feet. No face and no limbs: a seam, and three turns of cord. */
export function shroud(v: number, d: Detail): Prop {
  const q = dice(v + 5), body = loft([{ y: -0.05, rx: 0.17, rz: 0.13 }, { y: 0.2, rx: 0.15, rz: 0.14 }, { y: 0.75, rx: 0.22, rz: 0.19 }, { y: 1.3, rx: 0.31, rz: 0.22 }, { y: 1.62, rx: 0.33, rz: 0.2, x: 0.02 * (v % 3) }, { y: 1.78, rx: 0.17, rz: 0.15 }, { y: 1.98, rx: 0.15, rz: 0.15 }, { y: 2.12, r: 0.05 }], { n: d ? 6 : 10 });
  const out: Prop = [part(body, sail), part(xf(block(0.5, 0.1, 0.36, { bev: d ? 0 : 0.02 }), { p: [0, -0.14, 0] }), leadGrey)];
  if (!d) out.push(part(join(...[0.34, 0.95, 1.7].map((y, i) => tube(Array.from({ length: 9 }, (_, k): V3 => { const a = (k / 8) * TAU, r = [0.19, 0.27, 0.27][i]!; return [Math.sin(a) * r, y + 0.03 * Math.sin(a * 2 + q() * 0.1), Math.cos(a) * r * 0.76]; }), [0.018], 3)), tube([[0.01, 0.1, 0.17], [0, 0.8, 0.2], [0.02, 1.4, 0.23], [0, 1.9, 0.16]], [0.014], 3)), hemp));
  return out;
}
/** A broad boat for a heavy load. 1: with two of them in it. */
function boat(v: number, d: Detail): Prop {
  const rib = (t: number): { x: number; y: number }[] => { const w = 1.05 * Math.sin(Math.PI * (0.12 + 0.76 * t)) ** 0.7, up = 0.32 * Math.abs(t - 0.5) ** 1.6 * 4; return [{ x: 0, y: 0.02 + up * 0.5 }, { x: w * 0.7, y: 0.1 + up * 0.6 }, { x: w, y: 0.72 + up }]; };
  const n = d ? 5 : 11, hull: Poly = { p: [], f: [], g: [], crease: 60 }, rows = 5; let g = 0;
  for (let i = 0; i <= n; i++) { const [a, b, c] = rib(i / n) as [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }], z = -2.9 + (5.8 * i) / n; for (const [s, k] of [[-1, c], [-1, b], [0, a], [1, b], [1, c]] as const) hull.p.push(s * k.x, k.y, z); }
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rows; j++) { const a = i * rows + j, b = a + rows; hull.f.push(a, b, b + 1, a, b + 1, a + 1, a, b + 1, b, a, a + 1, b + 1); hull.g.push(g, g, g + 1, g + 1); g += 2; }
  const out: Prop = [part(hull, { c: (f) => (f.g % 4 < 2 ? '#4b4234' : '#3a342a'), v: 0.08, top: 0.12, surf: 'timber' })];
  if (!d) out.push(part(join(...[-1.5, 0.2, 1.7].map((z) => xf(block(1.7, 0.08, 0.34), { p: [0, 0.52, z] })), ...[-1, 1].map((s) => tube(Array.from({ length: 9 }, (_, i): V3 => { const c = rib(i / 8)[2]!; return [s * c.x, c.y + 0.02, -2.9 + (5.8 * i) / 8]; }), [0.05], 4))), paleOak));
  if (v) for (const [x, t] of [[-0.3, 0.05], [0.36, -0.08]] as const) out.push(...moved(shroud(v + (x > 0 ? 1 : 0), d), { r: [Q, 0, 0], p: [x, 0.62, -1 + t] }));
  return out;
}
/** What the brothers carry them on: two poles, some boards, a lamp at the head of it. */
function barrow(v: number, d: Detail): Prop {
  const out: Prop = [part(join(...[-0.36, 0.36].map((x) => tube([[x, 0.66, -1.7], [x, 0.62, 0], [x, 0.66, 1.7]], [0.05], d ? 3 : 5)), ...[-0.8, 0, 0.8].map((z) => xf(block(0.9, 0.05, 0.3), { p: [0, 0.68, z] })), ...[-0.36, 0.36].flatMap((x) => [-0.9, 0.9].map((z) => xf(block(0.07, 0.66, 0.07, { y0: 0 }), { p: [x, 0, z] })))), paleOak), ...moved(shroud(v, d), { r: [Q, 0, 0], p: [0, 0.92, -1.1] })];
  return out;
}
/** A lamp on a post that has been under water for two years and has not gone out. */
function lamp(v: number, d: Detail): Prop {
  const h = 3 + (v % 3) * 0.25, out: Prop = [part(join(tube([[0, -0.2, 0], [0.05 * (v - 1), h * 0.6, 0], [0.09 * (v - 1), h, 0]], [0.09, 0.07, 0.06], d ? 4 : 7), tube([[0.09 * (v - 1), h - 0.1, 0], [0.5, h + 0.12, 0], [0.62, h - 0.02, 0]], [0.035], 4)), iron)];
  out.push(part(xf(loft([{ y: 0, r: 0.11 }, { y: 0.3, r: 0.17 }], { n: 6, cut: true }), { p: [0.62, h - 0.5, 0] }), { ...amber, glow: 0.95 }), part(xf(loft([{ y: 0.3, r: 0.22 }, { y: 0.44, r: 0.05 }], { n: 6, cut: true }), { p: [0.62, h - 0.5, 0] }), iron));
  return out;
}

// ── On the way ──
/** Where they took their hats off. Some have left them. */
function wayCross(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(1.7, 0.4, 1.7, { y0: -0.1, bev: 0.06 }), {}), xf(block(1.1, 0.4, 1.1, { y0: 0.3, bev: 0.05 }), { r: [0, 0.05, 0] }), xf(block(0.46, 3.4, 0.4, { y0: 0.6, tx: 0.84, bev: 0.05 }), { r: [0.02, 0, 0.03] }), xf(block(1.9, 0.42, 0.36, { bev: 0.05 }), { p: [-0.06, 3.1, 0], r: [0, 0, 0.03] }), xf(block(0.4, 0.7, 0.36, { y0: 3.9, bev: 0.05 }), { p: [-0.1, 0, 0] })), pale)];
  if (d) return out;
  const hat = (p: V3, r: V3, c: string): void => { out.push(part(xf(loft([{ y: 0, rx: 0.34, rz: 0.3 }, { y: 0.03, rx: 0.2, rz: 0.18 }, { y: 0.17, rx: 0.16, rz: 0.15 }, { y: 0.2, r: 0.03 }], { n: 11 }), { p, r }), { c, v: 0.08, top: 0.12, surf: 'cloth' })); };
  hat([0.95, 3.2, 0], [0.1, 0, -0.5], '#4f4636'); hat([0.5, 0.42, 0.62], [0, 0.6, 0], '#5d4a3a'); hat([-0.62, 0.42, 0.5], [0.1, 1.9, 0], '#47503f'); hat([-0.72, 0.3, -0.9], [0.9, 0.3, 0], '#5a5344');
  return out;
}
/** A roof on four pillars, half way over, for whoever wanted to be alone with it for a moment. */
function halt(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(4.2, 0.5, 3.4, { y0: -0.3, bev: 0.06 }), {}), ...[-1.5, 1.5].flatMap((x) => [-1.1, 1.1].map((z) => xf(loft([{ y: 0.1, r: 0.32 }, { y: 0.4, r: 0.22 }, { y: 2.7, r: 0.2 }, { y: 3, r: 0.32 }], { n: d ? 5 : 9 }), { p: [x, 0, z] }))), xf(block(3.9, 0.5, 3.1, { y0: 3 }), {}), xf(block(3.4, 2.6, 0.3, { y0: 0.2 }), { p: [0, 0, -1.2] })), pale)];
  for (const s of [-1, 1]) out.push(part(xf(block(4.4, 0.2, 2.6), { p: [0, 4.3, s * 1.02], r: [s * 0.72, 0, 0] }), { c: '#4b5356', v: 0.08, top: 0.12, surf: 'slate' }));
  if (!d) out.push(part(join(...[-0.4, 0.4].map((x) => xf(loft([{ y: 0, rx: 0.15, rz: 0.36 }, { y: 0.12, rx: 0.13, rz: 0.3 }, { y: 0.16, rx: 0.12, rz: 0.12, z: -0.18 }, { y: 0.3, rx: 0.08, rz: 0.09, z: -0.2 }], { n: 8 }), { p: [x * 0.6, 1.5, -0.9] })), xf(block(1.6, 0.3, 0.6, { y0: 1.2, bev: 0.04 }), { p: [0, 0, -0.95] })), pale));
  return out;
}
/** Bars of grey, cast and stamped, forty hundredweight of them. */
function lead(v: number, d: Detail): Prop {
  const q = dice(v + 12), out: Poly[] = []; for (let y = 0; y < (d ? 1 : 3); y++) for (let i = 0; i < (d ? 1 : 4 - y); i++) out.push(d ? block(1.7, 0.7, 1.1, { y0: 0 }) : xf(block(1.6 - y * 0.05, 0.2, 0.24, { y0: 0, tx: 0.9, tz: 0.7, bev: 0.02 }), { p: [(q() - 0.5) * 0.08, y * 0.21, (i - (3 - y) / 2) * 0.28], r: [0, (q() - 0.5) * 0.06, 0] }));
  return [part(join(...out), leadGrey)];
}

// ── In the library ──
/** A line from wall to wall, and on it, pegged, what forty-one people had written in four hundred years. Ten metres. */
function pages(v: number, d: Detail): Prop {
  const q = dice(v + 90), sag = 0.7 + q() * 0.6, y = (x: number): number => -sag * (1 - (x / 5) ** 2), leaves: Poly[] = [];
  for (let x = -4.7; x < 4.7; x += d ? 1.7 : 0.5 + q() * 0.14) { if (q() < 0.1) continue; const w = d ? 1.4 : 0.42, l = d ? 0.62 : 0.55 + q() * 0.14; leaves.push(xf(d ? block(w, l, 0.02, { y0: -l, bev: 0 }) : cloth({ w0: w, w1: w * 1.02, len: l, cols: 1, rows: 2 }), { p: [x, y(x), 0], r: [0, (q() - 0.5) * 0.5, 0] })); }
  return [part(join(...leaves), { c: (f) => (f.g % 5 === 0 ? '#cfc5a8' : '#ddd5bd'), v: 0.05, top: 0.04, glow: 0.06, surf: 'cloth', sway: (_x, yy) => Math.max(0, -yy - sag * 0.4) * 0.12 }), part(tube([-5, -2.5, 0, 2.5, 5].map((x): V3 => [x, y(x), 0]), [0.018], 3), hemp)];
}

// ── Saint Orla ──
/** What she stands on. */
function hands(v: number, d: Detail): Prop {
  const q = dice(v + 300), arms: Poly[] = [], n = d ? 4 : 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + q() * 0.5, r = 0.35 + q() * 1.05, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 3.4 + q() * 2.4, bend = (q() - 0.5) * 0.5, top: V3 = [x * 0.72 + bend, h, z * 0.72];
    arms.push(tube([[x * 1.25, -0.4, z * 1.25], [x + bend * 0.3, h * 0.5, z], top], [0.3, 0.2, 0.15], d ? 4 : 7));
    if (d) continue;
    arms.push(xf(block(0.42, 0.44, 0.16, { bev: 0.05 }), { p: [top[0], top[1] + 0.2, top[2]], r: [-0.3, a, 0] }));
    for (let k = 0; k < 4; k++) { const u = -0.16 + k * 0.105, l = 0.42 + (k === 1 || k === 2 ? 0.1 : 0); arms.push(xf(tube([[u, 0.38, 0], [u * 1.25, 0.38 + l * 0.6, 0.02], [u * 1.35, 0.38 + l, 0.14]], [0.05, 0.045, 0.02], 4), { p: top, r: [-0.3, a, 0] })); }
    arms.push(xf(tube([[0.2, 0.1, 0], [0.36, 0.32, 0.04], [0.4, 0.5, 0.12]], [0.06, 0.05, 0.02], 4), { p: top, r: [-0.3, a, 0] }));
  }
  return [part(join(...arms), { c: (f) => (f.g % 6 === 0 ? '#7f8474' : '#979a87'), v: 0.05, top: 0.2, fade: [-0.4, 3, 0.45], surf: 'stone' })];
}

const two = (make: (v: number, d: Detail) => Prop, more: Partial<Piece> = {}): Piece => ({ build: (v) => make(v, 0), plain: (v) => make(v, 1), bake: true, hide: 400, ...more });
export const ABBEY_PIECES: Readonly<Record<string, Piece>> = {
  ...OUTSIDE_PIECES, ...TERRACE_PIECES, ...STONE_PIECES, ...TOWN_PIECES, ...SEWING_PIECES, ...ONCE_PIECES, ...PIT_PIECES, ...ROOM_PIECES,
  abbey_house_a: town('a'), abbey_house_b: town('b'), abbey_house_c: town('c'), abbey_house_d: town('d'), abbey_house_e: town('e'), abbey_house_f: town('f'),
  abbey_drywall: two(drywall, { variants: 5, bake: false, lod: 38 }), abbey_vines: two(vines, { variants: 6, bake: false, lod: 30, hide: 210 }), abbey_press: two(press, { lod: 70, cut: { heavy: true, tide: 2 } }), abbey_crane: two(crane, { lod: 80, cut: { heavy: true, tide: 3 } }), abbey_shroud: two(shroud, { variants: 3, bake: false, lod: 25 }),
  abbey_cross: two(wayCross, { hide: 120, cut: { hewn: true } }), abbey_boat: two(boat, { variants: 2, lod: 45, hide: 220 }), abbey_barrow: two(barrow, { variants: 3, lod: 40, hide: 160 }), abbey_lamp: two(lamp, { variants: 3, bake: false, lod: 34, hide: 260 }), abbey_halt: two(halt, { lod: 60, hide: 260, cut: { hewn: true } }), abbey_lead: two(lead, { variants: 3, bake: false, lod: 25, hide: 90 }),
  abbey_pages: two(pages, { variants: 5, bake: false, lod: 24, hide: 90 }), abbey_hands: two(hands, { variants: 5, bake: false, lod: 40, hide: 160 }),
};
void wet; void linen; void plank; void timber; void mulberry32; void rock;
