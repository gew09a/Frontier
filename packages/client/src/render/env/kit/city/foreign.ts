import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { hollow, lit, pennant, plank, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { scales } from '../town/houses.ts';

/** Shapes that no change of paint turns a gabled house into: the mud-brick of the dry south and the felt of the steppe. */
const MUD = ['#b89a6e', '#ab8b5f', '#c0a67c'] as const, MUD_DARK = '#8a6d48', SHADE = '#2e231b';
const mud = (c: string, h: number): Paint => ({ c, v: 0.05, top: 0.1, fade: [-0.3, Math.min(2, h * 0.5), 0.72], surf: 'plaster' });

interface Box { x?: number; z?: number; w: number; d: number; h: number; /** Where it begins. */ y?: number; /** A wall round the roof. */ bare?: boolean }
export interface MudSpec {
  boxes: readonly Box[];
  tone?: 0 | 1 | 2;
  doorX?: number; doorW?: number;
  /** Small windows of the front: x, y. */
  holes: readonly (readonly [number, number])[];
  /** Domes: x, z, height they stand at, radius. */
  domes?: readonly (readonly [number, number, number, number])[];
  /** Cloth over the front, or over a roof: x, y, z, width, depth, colour. */
  sails?: readonly (readonly [number, number, number, number, number, string])[];
  /** Pillars before the front with a roof on them. */
  porch?: { w: number; d: number; h: number };
  smoke?: boolean;
  /** One can go in: the first box is hollow behind a doorway of this width and height, and the cloth is tied back. */
  open?: readonly [w: number, h: number];
  /** No way in on the ground: the room lies above an arcade. */
  aloft?: boolean;
}
/** Thick walls that lean inwards, beams sticking out under the roof, few holes and small ones: it is about shade. */
export function mudHouse(o: MudSpec, d: Detail): Prop {
  const out: Prop = [], inn = o.open, c = MUD[o.tone ?? 0], front = o.boxes[0]!, zf = (front.z ?? 0) + front.d / 2;
  for (const b of o.boxes) {
    const y = b.y ?? -0.35, x = b.x ?? 0, z = b.z ?? 0, k = 1 - Math.min(0.06, b.h * 0.011);
    if (inn && b === front) out.push(part(xf(join(hollow(b.w, b.d, y, b.h, 0.24, [(o.doorX ?? 0) - x, inn[0], inn[1]]), block(b.w - 0.1, 0.22, b.d - 0.1, { y0: b.h - 0.24 })), { p: [x, 0, z] }), mud(c, b.h)));
    else out.push(part(xf(block(b.w, b.h - y, b.d, d ? { y0: y, tx: k, tz: k } : { y0: y, tx: k, tz: k, bev: 0.09 }), { p: [x, 0, z] }), mud(c, b.h)));
    if (!b.bare) {
      const flat = inn && b === front ? 1 : k, w = b.w * flat, q = b.d * flat, rim = join(...[-1, 1].flatMap((s) => [xf(block(w, 0.55, 0.26, d ? { y0: 0 } : { y0: 0, bev: 0.07 }), { p: [x, b.h - 0.06, z + s * (q / 2 - 0.13)] }), xf(block(0.26, 0.55, q, d ? { y0: 0 } : { y0: 0, bev: 0.07 }), { p: [x + s * (w / 2 - 0.13), b.h - 0.06, z] })]));
      out.push(part(rim, mud(c, 0.1)));
      if (!d) {
        // Horns at the corners, and the ends of the beams that carry the roof.
        out.push(part(join(...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => xf(loft([{ y: 0, r: 0.2 }, { y: 0.32, r: 0.13 }, { y: 0.5, r: 0.03 }], { n: 6 }), { p: [x + sx * (w / 2 - 0.15), b.h + 0.4, z + sz * (q / 2 - 0.15)] })))), mud(c, 0.1)));
        const n = Math.max(2, Math.round(b.w / 1.25));
        out.push(part(join(...Array.from({ length: n }, (_, i) => xf(loft([{ y: 0, r: 0.085 }, { y: 0.42, r: 0.075 }], { n: 6 }), { r: [Math.PI / 2, 0, 0], p: [x - b.w / 2 + ((i + 0.5) * b.w) / n, b.h - 0.42, z + q / 2 - 0.05] }))), timber));
      }
    }
  }
  const dx = o.doorX ?? 0, dw = inn?.[0] ?? o.doorW ?? 1.2, dh = inn?.[1] ?? 2.35, top = o.boxes[0]!.h;
  if (!inn && !o.aloft) out.push(part(xf(block(dw, 2.35, 0.16, { y0: 0 }), { p: [dx, 0, zf - 0.04] }), { c: SHADE, surf: 'none' }));
    // In the wall they belong to: the upper storey stands back from the lower one.
  const wallAt = (x: number, y: number): number => o.boxes.reduce((m, b) => (y > (b.y ?? -0.35) && y < b.h && Math.abs(x - (b.x ?? 0)) < b.w / 2 ? Math.max(m, (b.z ?? 0) + b.d / 2 - (y - (b.y ?? 0)) * (inn && b === front ? 0 : 0.012 * (b.d / b.h))) : m), -9);
  if (o.holes.length) out.push(part(join(...o.holes.map(([x, y]) => xf(block(0.5, 0.72, 0.14), { p: [x, y, y > top ? wallAt(x, y) : zf - 0.02 - y * 0.012] }))), { c: (f) => (f.g % 12 < 6 ? '#e8a850' : SHADE), glow: (f) => (f.g % 12 < 6 ? 0.55 : 0), v: 0.05 }));
  for (const [x, z, y, r] of o.domes ?? []) out.push(part(xf(loft([{ y: -0.3, r }, { y: 0.35, r: r * 0.99 }, { y: r * 0.55, r: r * 0.86 }, { y: r * 0.86, r: r * 0.52 }, { y: r * 1.02, r: r * 0.12 }], { n: d ? 9 : 18 }), { p: [x, y, z] }), { ...mud(o.tone === 2 ? '#7c8f88' : '#c4ad84', 0.1), top: 0.2 }), part(xf(loft([{ y: 0, r: 0.07 }, { y: 0.7, r: 0.02 }], { n: 5 }), { p: [x, y + r, z] }), { c: PAL.brass, surf: 'metal' }));
  if (o.porch) {
    const { w, d: q, h } = o.porch, n = Math.max(2, Math.round(w / 2.4));
    out.push(part(xf(block(w, 0.34, q + 0.3, { y0: h }), { p: [0, 0, zf + q / 2] }), mud(c, 0.1)), part(join(...Array.from({ length: n + 1 }, (_, i) => xf(loft([{ y: -0.3, r: 0.24 }, { y: h - 0.5, r: 0.2 }, { y: h, r: 0.34 }], { n: d ? 6 : 10 }), { p: [-w / 2 + 0.25 + (i * (w - 0.5)) / n, 0, zf + q - 0.1] }))), mud(c, h)));
  }
  if (d) return out;
  for (const [x, y, z, w, q, col] of o.sails ?? []) out.push(part(xf(cloth({ w0: w, w1: w * 0.94, len: q, cols: 4, rows: 4, thick: 0.03 }), { r: [-Math.PI / 2 + 0.24, 0, 0], p: [x, y, z] }), { c: (f) => (f.g % 8 < 4 ? col : '#cdb890'), v: 0.05, sway: (_x: number, _y: number, zz: number) => Math.max(0, zz) * 0.02, surf: 'cloth' }), part(join(...[-1, 1].map((s) => tube([[x + s * w * 0.46, 0, z + q * 0.95], [x + s * w * 0.46, y - q * 0.23, z + q * 0.95]], [0.05, 0.045], 5))), timber));
  if (o.aloft) return out;
  out.push(part(xf(join(xf(block(dw + 0.5, 0.2, 0.24), { p: [0, dh + 0.1, 0] }), ...[-1, 1].map((s) => xf(block(0.18, dh + 0.05, 0.2, { y0: 0 }), { p: [(s * (dw + 0.2)) / 2, 0, 0] }))), { p: [dx, 0, zf] }), timber));
  // A cloth in the doorway keeps the flies outside.
  out.push(part(xf(cloth(inn ? { w0: 0.5, w1: 0.22, len: 2, cols: 2, rows: 4, thick: 0.05 } : { w0: dw * 0.96, w1: dw * 0.9, len: 1.9, cols: 3, rows: 4, thick: 0.02 }), { p: [inn ? dx + dw / 2 - 0.12 : dx + 0.1, dh - 0.03, zf + 0.09] }), { c: (f) => (f.g % 4 < 2 ? ['#2c6272', '#a4482c', '#8a6a2c'][o.tone ?? 0]! : '#c9b48c'), v: 0.07, sway: (_x, y) => (dh - y) * 0.05, surf: 'cloth' }));
  const r = mulberry32(Math.round(front.w * 7 + top * 3));
  out.push(part(join(...[0, 1, 2].slice(0, 1 + Math.floor(r() * 3)).map((i) => xf(loft([{ y: 0, r: 0.14 }, { y: 0.24, r: 0.27 }, { y: 0.42, r: 0.24 }, { y: 0.56, r: 0.12 }, { y: 0.64, r: 0.15 }], { n: 10 }), { p: [dx + (dx > 0 ? -1 : 1) * (dw / 2 + 0.6 + i * 0.5), 0, zf + 0.35 + (i % 2) * 0.15] }))), { c: (f) => (f.g % 5 ? '#8f5a3a' : '#a56c45'), v: 0.06, surf: 'plaster' }));
  if (r() < 0.6) out.push(part(join(...[0, 1, 2, 3, 4].map((i) => xf(rock(r, 0.11, { detail: 0, cuts: 0 }), { p: [dx + (dx > 0 ? -1 : 1) * (dw / 2 + 0.55 + i * 0.03), 1.25 + i * 0.13, zf + 0.12 + r() * 0.04] }))), { c: '#a4482c', surf: 'none' }));
  return out;
}

const SAIL = ['#2c6272', '#a4482c', '#8a6a2c'];
export const mudCottage = (v: number, d: Detail): Prop => mudHouse({ tone: v as 0, boxes: [{ w: 6, d: 5, h: 3.1 + v * 0.15 }, ...(v === 1 ? [{ x: -1.4, z: -0.7, w: 2.8, d: 3, h: 4.6, y: 3 }] : [])], doorX: v ? 1.3 : -1.3, holes: [[v ? -1.4 : 1.4, 1.8]], sails: v === 2 ? [[-1.2, 2.7, 2.5, 2.4, 1.7, SAIL[1]!]] : [], domes: v === 2 ? [[1.3, -0.4, 3.35, 1.3]] : [] }, d);
export const mudLonghouse = (v: number, d: Detail): Prop => mudHouse({ tone: (v % 3) as 0, boxes: [{ w: 10.8, d: 6, h: 3.4 }, { x: 3.2, z: -0.8, w: 3.8, d: 3.8, h: 5.4, y: 3.2 }], doorW: 1.6, holes: [[-3.8, 1.9], [-2.1, 1.9], [2.2, 1.9], [3.9, 1.9], [3.2, 4.5]], sails: [[-2.6, 4.7, -1.2, 4.4, 2.6, SAIL[v % 3]!]] }, d);
export const mudTownhouse = (v: number, d: Detail): Prop => mudHouse({ tone: v as 0, boxes: [{ w: 5.2, d: 5.2, h: 3.2 }, { x: v === 1 ? 0.5 : -0.4, z: -0.5, w: 4.2, d: 4.1, h: 6.0 + v * 0.3, y: 3 }], doorX: v === 1 ? 1.1 : -0.9, holes: [[v === 1 ? -1.1 : 1.2, 1.9], [-0.9, 4.7], [0.7, 4.7]], sails: v === 2 ? [[0, 3.0, 2.6, 3.2, 1.5, SAIL[0]!]] : [], domes: v === 0 ? [[-0.4, -0.5, 6.2, 1.5]] : [] }, d);
export const mudFine = (v: number, d: Detail): Prop => mudHouse({ tone: v as 0, boxes: [{ w: 5.2, d: 5.2, h: 6.3 }, { x: v === 1 ? -0.6 : 0.6, z: -0.5, w: 3.8, d: 4.0, h: 8.9 + v * 0.4, y: 6 }], doorX: v === 1 ? 1.0 : -0.9, doorW: 1.4, holes: [[v === 1 ? -1.1 : 1.2, 1.9], [-1.3, 4.6], [0, 4.6], [1.3, 4.6], [-0.4, 7.5], [1.0, 7.5]], domes: v === 1 ? [] : [[v === 2 ? 0.6 : 0.6, -0.5, 9.1 + v * 0.4, 1.7]], sails: v === 1 ? [[0.9, 7.9, 1.4, 3, 1.3, SAIL[1]!]] : [] }, d);
/** Narrow and deep and wall to wall: what stands above stands back, and leaves a roof on which people sleep in summer. 4.8 by 8.6, as in every other town. */
export const mudNarrow = (v: number, d: Detail): Prop => {
  const right = v % 2 ? 1 : -1;
  return mudHouse({ tone: (v % 3) as 0, boxes: [{ w: 4.8, d: 8.6, h: 3.3 + (v % 4) * 0.13 }, { x: right * 0.12, z: -0.8 - (v % 2) * 0.6, w: 4.3, d: 6.2, h: 6.1 + (v % 3) * 0.3, y: 3.1 }, ...(v % 3 === 1 ? [{ x: -right * 0.55, z: -2.1, w: 2.9, d: 3.2, h: 9, y: 5.9 }] : [])], doorX: right * 1.45, doorW: 1.1, holes: [[-right * 0.9, 1.9], [-1.05, 4.9], [0.95, 4.9]], domes: v === 5 ? [[right * 0.12, -1.9, 6.6, 1.7]] : [], sails: v % 4 === 2 ? [[-right * 0.75, 2.8, 4.35, 2.3, 1.5, SAIL[v % 3]!]] : v === 7 ? [[0, 4.9, 2.3, 3.6, 1.7, SAIL[1]!]] : [] }, d);
};
export const mudByre = (v: number, d: Detail): Prop => mudHouse({ tone: (v % 3) as 0, boxes: [{ z: -1, w: 6.2, d: 2, h: 2.5 }], doorX: v % 2 ? 1.6 : -1.6, doorW: 1.4, holes: [], porch: { w: 6.1, d: 1.8, h: 2.15 } }, d);
/** Corn keeps in the cool, under three domes with a hole in each. 14 by 7.4. */
export const mudBarn = (_v: number, d: Detail): Prop => mudHouse({ tone: 1, boxes: [{ w: 13.8, d: 7.2, h: 4.7 }], doorW: 2.9, holes: [[-5.4, 3.5], [-3.2, 3.5], [3.2, 3.5], [5.4, 3.5]], domes: [[-4.5, 0, 4.9, 2.15], [0, 0, 4.9, 2.4], [4.5, 0, 4.9, 2.15]] }, d);
/** What it stands on, and in their shade the scales. */
const mudPiers = (d: Detail): Prop => [
  part(join(...[-3.85, -1.3, 1.3, 3.85].flatMap((x) => [-1, 1].map((s) => xf(loft([{ y: -0.4, r: 0.42 }, { y: 0.2, r: 0.36 }, { y: 2.2, r: 0.31 }, { y: 2.75, r: 0.46 }, { y: 3.05, r: 0.72 }], { n: d ? 6 : 12 }), { p: [x, 0, s * 2.35] }))), ...[-1, 1].map((s) => xf(block(0.5, 0.75, 4.6, { y0: 0 }), { p: [s * 3.85, 0, 0] }))), mud(MUD[2], 3)), ...(d ? [] : scales()),
];
/** The hall on the market: a cool room over an arcade, and in its shade whoever has something to weigh. 8.4 by 5.6. */
export const mudTolbooth = (_v: number, d: Detail): Prop => [
  ...mudHouse({ tone: 2, aloft: true, boxes: [{ w: 8.6, d: 5.8, h: 6.2, y: 3 }], holes: [[-3.1, 4.7], [-1.1, 4.7], [1.1, 4.7], [3.1, 4.7]], domes: [[0, 0, 6.5, 2.2]], sails: [[2.2, 3.1, 2.9, 3.4, 1.7, SAIL[0]!]] }, d),
  ...mudPiers(d),
];
/** The same with a tower on its roof, from which somebody calls the hours: it is the first thing one sees of the place. */
export const mudTownHall = (_v: number, d: Detail): Prop => [
  ...mudHouse({ tone: 2, aloft: true, boxes: [{ w: 8.6, d: 5.8, h: 6.2, y: 3 }, { w: 3.4, d: 3.4, h: 15.4, y: 6 }, { w: 2.5, d: 2.5, h: 19.2, y: 15.2 }], holes: [[-3.1, 4.7], [-1.1, 4.7], [1.1, 4.7], [3.1, 4.7], [0, 9], [0, 13], [0, 17.3]], domes: [[0, 0, 19.6, 1.4], [-3.4, -1.9, 6.4, 0.8], [3.4, -1.9, 6.4, 0.8]], sails: [[2.2, 3.1, 2.9, 3.4, 1.7, SAIL[0]!]] }, d),
  ...mudPiers(d),
];
/** Where everybody goes in the evening when it cools: one great dome and two towers, and between them the door. 10.8 by 19.4. */
export const mudMinster = (_v: number, d: Detail): Prop => [
  ...mudHouse({ tone: 2, boxes: [{ z: -2.3, w: 10.4, d: 14.6, h: 6.8 }, { z: -2.6, w: 8.6, d: 9.4, h: 9.6, y: 6.5 }, { x: -3.75, z: 7.4, w: 3, d: 3, h: 22.6 }, { x: 3.75, z: 7.4, w: 3, d: 3, h: 22.6 }], doorW: 2.4, holes: [[-3.75, 9], [-3.75, 15], [3.75, 9], [3.75, 15], [-3.75, 20], [3.75, 20], [-1.6, 8.4], [1.6, 8.4]], domes: [[0, -2.6, 10, 4.2], [-3.75, 7.4, 23, 1.5], [3.75, 7.4, 23, 1.5]] }, d),
  part(join(xf(block(4.7, 2.2, 2.4, { y0: 5 }), { p: [0, 0, 7.2] }), ...[-1, 1].flatMap((s) => [xf(block(0.9, 1.1, 2.4, { y0: 4 }), { p: [s * 1.85, 0, 7.2] })])), mud(MUD[2], 0.1)),
];
/** Five storeys, each a step back from the one below, and on every step somebody's garden. 4.8 by 8.6. */
export const mudMerchant = (v: number, d: Detail): Prop => {
  const right = v % 2 ? 1 : -1, up = v % 4 === 0 || v % 4 === 3 ? 1 : 0;
  return mudHouse({ tone: (v % 3) as 0, boxes: [{ w: 4.8, d: 8.6, h: 3.6 }, { z: -0.35, w: 4.6, d: 7.7, h: 7, y: 3.4 }, { z: -0.8, w: 4.3, d: 6.6, h: 10.2, y: 6.8 }, { x: right * 0.1, z: -1.4, w: 3.9, d: 5.2, h: 13.2, y: 10 }, ...(up ? [{ x: right * 0.3, z: -2, w: 3, d: 3.6, h: 16, y: 13 }] : [])], doorX: right * 1.45, doorW: 1.1, holes: [[-right * 0.9, 1.9], [-1.3, 5.5], [0, 5.5], [1.3, 5.5], [-1.1, 8.8], [1.1, 8.8], [0, 11.9]], domes: up ? [[right * 0.3, -2, 16.4, 1.1]] : [[right * 0.1, -1.4, 13.6, 1.6]], sails: [[-right * 0.75, 2.9, 4.35, 2.3, 1.5, SAIL[v % 3]!], [0, 5.3, 3.4, 3.8, 1.3, SAIL[(v + 1) % 3]!]] }, d);
};
export const mudInn = (_v: number, d: Detail): Prop => mudHouse({ tone: 0, boxes: [{ z: -0.7, w: 12.4, d: 7.2, h: 3.7 }, { x: -2.8, z: -1.2, w: 6.4, d: 5.6, h: 6.9, y: 3.5 }], doorW: 1.8, holes: [[-4.6, 1.9], [-2.6, 1.9], [2.6, 1.9], [4.6, 1.9], [-4.8, 5.4], [-2.8, 5.4], [-0.9, 5.4]], porch: { w: 11.6, d: 1.4, h: 3.0 }, sails: [[3.4, 5.2, -2.6, 4.8, 3.4, SAIL[1]!]] }, d);
export const mudStore = (_v: number, d: Detail): Prop => mudHouse({ tone: 1, boxes: [{ w: 6.8, d: 5.6, h: 4.4 }], doorW: 2.2, holes: [[-2.4, 3.3], [2.4, 3.3]], domes: [[-1.7, -0.3, 4.6, 1.4], [1.7, -0.3, 4.6, 1.4]] }, d);
export const mudSmithy = (_v: number, d: Detail): Prop => [...mudHouse({ tone: 1, boxes: [{ z: -1.2, w: 6.8, d: 3, h: 3.6 }, { x: 2.2, z: -1.4, w: 1.5, d: 1.5, h: 6.8, y: 3.4, bare: true }], holes: [[-2.2, 2.0]], doorX: -0.6, porch: { w: 6.6, d: 2.3, h: 2.8 } }, d), part(xf(block(1.5, 1.0, 1.1, { y0: 0, bev: 0.06 }), { p: [1.9, 0, 1.2] }), mud(MUD_DARK, 1)), part(xf(block(1.1, 0.28, 0.7), { p: [1.9, 1.1, 1.2] }), { c: PAL.ember, glow: 1, v: 0.1 })];
export const mudChapel = (_v: number, d: Detail): Prop => mudHouse({ tone: 2, boxes: [{ z: -0.6, w: 6.4, d: 8.6, h: 4.6 }, { x: -2.1, z: 3.7, w: 2.1, d: 2.1, h: 10.4, y: -0.3 }], doorX: 0.9, doorW: 1.6, holes: [[2.5, 2.6], [-0.7, 2.6]], domes: [[0.2, -1.6, 4.8, 2.9], [-2.1, 3.7, 10.7, 1.0]] }, d);
export const mudHall = (_v: number, d: Detail): Prop => mudHouse({ tone: 1, boxes: [{ w: 7.2, d: 6, h: 4.0 }], doorX: -1.5, doorW: 1.7, holes: [[1.0, 1.9], [2.6, 1.9]], sails: [[1.6, 3.2, 3.0, 3.6, 1.5, SAIL[1]!]] }, d);
export const mudGuildhall = (_v: number, d: Detail): Prop => [...mudHouse({ tone: 2, boxes: [{ w: 10, d: 8, h: 5.4 }, { z: -0.7, w: 6.4, d: 5.4, h: 7.4, y: 5.2 }], doorW: 2.1, holes: [[-3.6, 2.0], [3.6, 2.0], [-3.6, 4.2], [-1.4, 4.2], [1.4, 4.2], [3.6, 4.2]], domes: [[0, -0.7, 7.6, 2.7], [-4.1, 3.1, 5.6, 0.8], [4.1, 3.1, 5.6, 0.8]] }, d), ...pennant([0, 10.6, -0.7], 1.8, 1.3, PAL.teal, d)];
export const mudWatch = (_v: number, d: Detail): Prop => mudHouse({ tone: 1, boxes: [{ w: 6, d: 5.6, h: 3.4 }, { x: -1.5, z: -0.6, w: 2.9, d: 2.9, h: 8.6, y: 3.2 }], doorX: 1.1, holes: [[-1.5, 1.9], [-1.5, 6.4]] }, d);
export const mudDepot = (_v: number, d: Detail): Prop => mudHouse({ tone: 1, boxes: [{ w: 10, d: 8, h: 5.2 }, { x: 3, z: -1, w: 3.6, d: 5, h: 7.2, y: 5 }], doorW: 2.8, holes: [[-3.6, 3.6], [-2.2, 3.6], [2.4, 3.6], [3.8, 3.6]], sails: [[-2.6, 6.7, -2.6, 4.4, 3.4, SAIL[2]!]] }, d);
export const mudHarbour = (_v: number, d: Detail): Prop => mudHouse({ tone: 0, boxes: [{ w: 9.2, d: 6.8, h: 4 }, { x: -2.4, z: -0.8, w: 3.4, d: 3.4, h: 7.4, y: 3.8 }], doorX: -1.4, doorW: 1.6, holes: [[1.2, 1.9], [3.2, 1.9], [-2.4, 5.6]], domes: [[-2.4, -0.8, 7.6, 1.3]], sails: [[2.2, 3.3, 3.4, 4, 1.7, SAIL[0]!]] }, d);
export const mudStables = (_v: number, d: Detail): Prop => mudHouse({ tone: 1, boxes: [{ z: -1.9, w: 10.4, d: 2.6, h: 3.3 }], doorX: -3.9, holes: [[3.9, 1.9]], porch: { w: 10.2, d: 3.5, h: 2.7 } }, d);

// ── With the door open ──
/** The same houses round the rooms of everybody else (shared/vale/rooms.ts): high enough for their ceilings, their doors where those have one. */
export const mudOpen = {
  townhouse: (v: number, d: Detail): Prop => mudHouse({ tone: v as 0, open: [1.3, 2.35], boxes: [{ w: 5.3, d: 5.3, h: 3.2 }, { x: v === 1 ? 0.5 : -0.4, z: -0.5, w: 4.2, d: 4.1, h: 6.0 + v * 0.3, y: 3 }], doorX: v === 1 ? 1.1 : -0.95, holes: [[v === 1 ? -1.3 : 1.3, 1.9], [-0.9, 4.8], [0.9, 4.8]], sails: v === 2 ? [[0, 3.1, 2.7, 3.4, 1.3, SAIL[1]!]] : [] }, d),
  inn: (_v: number, d: Detail): Prop => mudHouse({ tone: 0, open: [1.9, 2.5], doorX: 1.5, boxes: [{ z: -1.1, w: 12.4, d: 6.7, h: 4.8 }, { x: -3.75, z: 3.2, w: 4.8, d: 2.2, h: 4.7 }, { x: -2.6, z: -1.4, w: 6.4, d: 5, h: 7.6, y: 4.5 }], holes: [[4.4, 2.0], [-4.6, 6.0], [-2.6, 6.0], [-0.6, 6.0]], domes: [[3.6, -1.2, 4.9, 1.7]], sails: [[3.2, 3.3, 2.3, 5.2, 2, SAIL[0]!]] }, d),
  store: (_v: number, d: Detail): Prop => mudHouse({ tone: 1, open: [1.4, 2.35], doorX: 2.5, boxes: [{ z: -0.5, w: 8.4, d: 5.1, h: 3.5 }, { x: -2.2, z: -0.9, w: 3.4, d: 3.6, h: 5.2, y: 3.3 }], holes: [[-2.6, 1.9], [-0.6, 1.9]], sails: [[-1.6, 3.0, 2.05, 4.4, 1.5, SAIL[2]!]] }, d),
  smithy: (_v: number, d: Detail): Prop => [...mudHouse({ tone: 1, open: [5.4, 2.9], boxes: [{ w: 6.8, d: 5.4, h: 4 }, { x: 1.7, z: -1.2, w: 1.4, d: 1.4, h: 6.8, y: 3.8, bare: true }], holes: [] }, d)],
  armory: (_v: number, d: Detail): Prop => mudHouse({ tone: 1, open: [1.5, 2.4], doorX: 1.1, boxes: [{ z: -0.5, w: 7.2, d: 4.7, h: 3.9 }], holes: [[-1.2, 2.0], [-2.6, 2.0]], porch: { w: 6.8, d: 0.9, h: 2.9 }, domes: [[-2, -0.8, 4, 1.3]] }, d),
  storehouse: (_v: number, d: Detail): Prop => mudHouse({ tone: 1, open: [2.4, 2.5], boxes: [{ w: 6.8, d: 5.6, h: 4.2 }], holes: [[-2.5, 3.2], [2.5, 3.2]], domes: [[-1.7, -0.3, 4.4, 1.4], [1.7, -0.3, 4.4, 1.4]] }, d),
  guildhall: (_v: number, d: Detail): Prop => [...mudHouse({ tone: 2, open: [2.1, 2.7], boxes: [{ w: 10, d: 8, h: 5.7 }, { z: -0.7, w: 6.4, d: 5.4, h: 7.8, y: 5.5 }], holes: [[-3.6, 2.0], [3.6, 2.0], [-3.6, 4.2], [-1.4, 4.2], [1.4, 4.2], [3.6, 4.2]], domes: [[0, -0.7, 7.9, 1.9]] }, d), ...pennant([-4.4, 5.6, 3.4], 2.6, 0.9, SAIL[0]!, d)],
  lodge: (_v: number, d: Detail): Prop => mudHouse({ tone: 2, open: [1.5, 2.35], doorX: -0.9, boxes: [{ w: 8, d: 6, h: 4.7 }], holes: [[1.4, 2.1], [2.9, 2.1]], domes: [[1.6, -0.4, 4.8, 1.6]], sails: [[-0.9, 3.0, 3.05, 3.4, 1.4, SAIL[1]!]] }, d),
} as const;

/** Felt on a lattice, a ring at the top for the smoke, a painted door to the south. */
export function yurt(v: number, d: Detail): Prop {
  const n = d ? 9 : 20, r = 2.45, felt = ['#b3a486', '#a3916d', '#bdb196'][v]!, band = ['#8a3f2a', '#2f6470', '#8a6a2c'][v]!;
  const out: Prop = [
    part(loft([{ y: -0.3, r: r + 0.12 }, { y: 0.12, r: r + 0.1 }], { n }), { c: '#6f5c42', surf: 'timber' }),
    part(loft([{ y: 0.1, r }, { y: 1.75, r: r * 1.02 }], { n }), { c: felt, v: 0.05, fade: [0, 1.0, 0.72], surf: 'cloth' }),
    part(loft([{ y: 1.7, r: r * 1.08 }, { y: 2.3, r: r * 0.82 }, { y: 2.95, r: r * 0.42 }, { y: 3.2, r: r * 0.24 }], { n }), { c: felt, v: 0.06, top: 0.16, surf: 'cloth' }),
    part(join(loft([{ y: 1.36, r: r * 1.035 }, { y: 1.72, r: r * 1.045 }], { n }), loft([{ y: 3.14, r: r * 0.27 }, { y: 3.34, r: r * 0.25 }], { n: d ? 8 : 14 })), { c: (f) => (f.g % 3 ? band : '#d0b98a'), v: 0.05, surf: 'cloth' }),
    part(xf(block(1.15, 1.7, 0.24, { y0: 0 }), { p: [0, 0.05, r - 0.04] }), { c: band, v: 0.06, surf: 'timber' }),
  ];
  if (d) return out;
  out.push(part(xf(join(xf(block(1.5, 0.2, 0.34), { p: [0, 1.82, 0] }), ...[-1, 1].map((s) => xf(block(0.17, 1.85, 0.3, { y0: 0 }), { p: [s * 0.66, 0, 0] })), block(1.6, 0.14, 0.7, { y0: -0.02 })), { p: [0, 0, r + 0.02] }), plank));
  out.push(part(join(...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283 + 0.3; return tube([[Math.sin(a) * r * 0.3, 3.22, Math.cos(a) * r * 0.3], [Math.sin(a) * r * 1.1, 1.72, Math.cos(a) * r * 1.1], [Math.sin(a) * r * 1.2, 0.05, Math.cos(a) * r * 1.2]], [0.022, 0.022, 0.02], 3); })), { c: '#6a583e', surf: 'none' }));
  out.push(part(xf(loft([{ y: 0, r: 0.1 }, { y: 0.55, r: 0.09 }], { n: 7 }), { p: [0.2, 3.25, 0] }), { c: '#3a322b', surf: 'metal' }), part(xf(block(0.4, 0.3, 0.05), { p: [0, 1.2, r + 0.1] }), { ...lit, glow: 0.5 }));
  return out;
}
export const at = (p: Poly, v: V3): Poly => xf(p, { p: v });
