import { mulberry32 } from '@frontier/shared';
import { block, cloth, clothRow, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { gableEnd, gableRoof, iron, lit, moved, plank, stone, timber, windowAt, type Detail } from '../carpentry.ts';
import { peep } from '../eyes.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/**
 * A city, where ground is dear and air costs nothing: narrow houses of three and four storeys with the gable to the street, each
 * storey a little further out than the one below, until people could shake hands across it. Below work is done and sold.
 */
const RUBBLE: Paint = { ...stone(2.6, '#7f786a', '#686153'), surf: 'brick' }, DARK: Paint = { c: '#17130f', v: 0.02, surf: 'none' };
/** What is on the ground floor, look by look: a workshop open to the street, steps up to a door, an arcade one walks under. */
const BELOW = ['shop', 'steps', 'arcade', 'shop', 'door', 'shop', 'steps', 'arcade'] as const, STOREYS = [4, 3, 4, 3, 4, 4, 3, 4] as const;
const W = 4.7, REAR = -4.2, FRONT = 4.2, GROUND = 3, UP = 2.42, STEP = 0.3;
export const highOf = (v: number): number => GROUND + (STOREYS[v % 8]! - 1) * UP;
/** Round the market of the largest towns they are five and six storeys high, with steps up the gable, an arcade or a shop below, and the colours of the house hanging down the front. */
const MERCHANT = { storeys: [6, 5, 5, 6], below: ['arcade', 'shop', 'arcade', 'shop'], out: 0.2 } as const;
export const merchantOf = (v: number): number => GROUND + (MERCHANT.storeys[v % 4]! - 1) * UP;
export const merchantHouse = (v: number, d: Detail): Prop => highHouse(v, d, true);

/** A window somewhere up there or round the back: a frame, a light, and nothing that anybody could count from below. */
const pane = (w: number, h: number, p: V3, yaw: number, d: Detail): Prop => d ? [part(xf(block(w, h, 0.12, { bev: 0 }), { p, r: [0, yaw, 0] }), lit)] : [part(xf(join(block(w + 0.24, h + 0.24, 0.1, { bev: 0 }), xf(block(w + 0.34, 0.1, 0.24, { bev: 0 }), { p: [0, -h / 2 - 0.08, 0.02] })), { p, r: [0, yaw, 0] }), timber), part(xf(join(...[-1, 1].map((s) => xf(block(w * 0.46, h, 0.15, { bev: 0 }), { p: [s * w * 0.25, 0, 0] }))), { p, r: [0, yaw, 0] }), { ...lit, glow: 0.6 })];

/** 4.8 by 8.6, and up to a metre more of it over the street. */
export function highHouse(v: number, d: Detail, rich = false): Prop {
  const r = mulberry32(v * 53 + 11), n = rich ? MERCHANT.storeys[v % 4]! : STOREYS[v % 8]!, below = rich ? MERCHANT.below[v % 4]! : BELOW[v % 8]!, OUT = rich ? MERCHANT.out : STEP, right = v % 2 ? 1 : -1, wall = rich ? merchantOf(v) : highOf(v), back = below === 'arcade' ? 1.15 : below === 'steps' ? 0.75 : 0, zg = FRONT - back, lift = below === 'steps' ? 0.72 : 0.05;
  const plaster = ['#978c74', '#877a62', '#a0957d', '#7c725e', '#948567', '#a59a86', '#80745c', '#8f8069'][v % 8]!, shutter = [PAL.crimson, PAL.moss, PAL.leatherDark, null, PAL.teal, PAL.crimson, null, PAL.moss][v % 8]!, out: Prop = [], beams: Poly[] = [], worn = d ? {} : { bev: 0.03 };
  // ── Below: stone, because of the damp, the fire and the carts ──
  out.push(part(xf(block(W, GROUND + 0.9, zg - REAR, { y0: -0.9 }), { p: [0, 0, (zg + REAR) / 2] }), { ...RUBBLE, fade: [0, 1.8, 0.7] }));
  if (back) for (const x of below === 'arcade' ? [-2.1, 0, 2.1] : [-2.15, 2.15]) {
    out.push(part(xf(block(0.5, GROUND + 0.5, 0.5, { y0: -0.5, bev: d ? 0 : 0.04 }), { p: [x, 0, FRONT - 0.27] }), RUBBLE));
    if (!d && below === 'arcade') for (const s of [-1, 1]) if (Math.abs(x + s * 0.5) < 2.3) beams.push(xf(block(0.18, 0.95, 0.24), { p: [x + s * 0.42, GROUND - 0.36, FRONT - 0.27], r: [0, 0, s * -0.75] }));
  }
  const door = (x: number, y: number, z: number): void => { out.push(part(xf(block(1.02, 2.1, 0.13, { y0: 0 }), { p: [x, y, z] }), { c: PAL.leatherDark, v: 0.08, surf: 'timber' })); if (!d) out.push(part(join(xf(block(1.34, 0.2, 0.26, { bev: 0.02 }), { p: [x, y + 2.18, z] }), ...[-1, 1].map((s) => xf(block(0.16, 2.15, 0.24, { y0: 0 }), { p: [x + s * 0.6, y, z] }))), timber)); };
  door(right * 1.45, lift, zg + 0.03);
  if (below === 'shop') {
    // One works by the light of the street, and sells across the board that shuts it by night.
    const x = -right * 0.72, z = zg + 0.01; out.push(part(xf(block(2.2, 1.45, 0.1), { p: [x, 1.72, z] }), DARK));
    if (!d) {
      out.push(part(join(xf(block(2.46, 0.2, 0.26, { bev: 0.02 }), { p: [x, 2.52, z + 0.03] }), ...[-1, 1].map((s) => xf(block(0.18, 1.6, 0.24), { p: [x + s * 1.17, 1.72, z + 0.03] }))), timber));
      out.push(part(join(xf(block(2.24, 0.08, 0.62), { p: [x, 0.98, z + 0.34], r: [0.06, 0, 0] }), xf(block(2.3, 0.06, 0.95), { p: [x, 2.42, z + 0.48], r: [0.42, 0, 0] }), ...[-1, 1].map((s) => tube([[x + s * 0.95, 0.3, z + 0.04], [x + s * 0.95, 0.95, z + 0.55]], [0.035, 0.035], 4)), xf(block(1.9, 0.05, 0.3), { p: [x, 1.75, z + 0.02] })), plank));
      out.push(part(join(...Array.from({ length: 8 }, (_, i) => xf(rock(r, 0.09 + r() * 0.06, { detail: 1, cuts: 0, rough: 0.1 }), { p: [x - 0.88 + i * 0.25, 1.1, z + 0.3 + (i % 2) * 0.14] })), ...Array.from({ length: 5 }, (_, i) => xf(loft([{ y: 0, r: 0.07 }, { y: 0.12, r: 0.1 }, { y: 0.22, r: 0.05 }], { n: 7 }), { p: [x - 0.7 + i * 0.36, 1.78, z + 0.08] }))), { c: ['#8f7a4e', '#7a4a38', '#8a8272', '#6d7450'][v % 4]!, v: 0.2, surf: 'none' }), part(xf(block(0.5, 0.4, 0.04), { p: [x + 0.7, 1.55, z - 0.02 + 0.06] }), { ...lit, glow: 0.5 }));
    }
  } else if (below === 'steps') {
    const x = right * 1.45; out.push(part(join(...[0, 1, 2].map((i) => xf(block(1.5, 0.24 * (3 - i) + 0.4, 0.3, { y0: -0.4, bev: d ? 0 : 0.025 }), { p: [x - right * (0.2 + 0), 0, zg + 0.2 + i * 0.28] }))), { ...stone(9, '#8b8475', '#776f61'), fade: [-9, -8, 1], surf: 'stone' }));
    // Beside them a hatch, for the barrels.
    if (!d) out.push(part(xf(block(1.5, 0.09, 1), { p: [-right * 0.95, 0.34, zg + 0.42], r: [0.62, 0, 0] }), plank), ...windowAt(0.62, 0.7, [-right * 0.9, 1.95, zg + 0.03], 0, d, null));
  } else if (below === 'arcade') out.push(...windowAt(1.3, 1.05, [-right * 0.75, 1.6, zg + 0.03], 0, d, null)); else out.push(...windowAt(0.66, 0.78, [-right * 0.9, 1.75, zg + 0.03], 0, d, shutter));
  // Whoever has a corner has light from the side as well, behind bars, and a door to the yard.
  for (const s of [-1, 1]) out.push(...peep(0.56, 0.66, [s * (W / 2 + 0.03), 1.75, 1.3], (s * Math.PI) / 2, d), ...peep(0.56, 0.66, [s * (W / 2 + 0.03), 1.75, -2.2], (s * Math.PI) / 2, d));
  out.push(part(xf(block(0.95, 2, 0.12, { y0: 0 }), { p: [-0.8, 0.03, REAR - 0.03] }), { c: PAL.leatherDark, v: 0.08, surf: 'timber' }), ...peep(0.56, 0.66, [0.95, 1.75, REAR - 0.03], Math.PI, d));
  // ── Above: wood and loam, storey over storey ──
  for (let k = 1; k < n; k++) {
    const y = GROUND + (k - 1) * UP, z = FRONT + OUT * k, m = (z + REAR) / 2, len = z - REAR;
    out.push(part(xf(block(W, UP, len, { y0: y }), { p: [0, 0, m] }), { c: plaster, v: 0.03, top: 0.05, fade: [y, y + 0.9, 0.84], surf: 'plaster' }));
    beams.push(xf(block(W + 0.12, 0.24, 0.24), { p: [0, y + 0.1, z - 0.02] }), xf(block(W + 0.1, 0.2, 0.2), { p: [0, y + 0.1, REAR + 0.02] }), ...[-1, 1].map((s) => xf(block(0.2, 0.2, len), { p: [s * W * 0.5, y + 0.1, m] })), ...[-1, 1].flatMap((s) => [z - 0.03, REAR + 0.03].map((q) => xf(block(0.26, UP, 0.26, { y0: y, ...worn }), { p: [s * (W / 2 - 0.02), 0, q] }))));
    if (!d && !(rich && k > 2)) {
      // The ends of the beams it rests on, and what keeps the corners square.
      beams.push(...[-1.75, -0.87, 0, 0.87, 1.75].map((x) => xf(block(0.16, 0.18, OUT + 0.3), { p: [x, y - 0.06, z - OUT / 2 - 0.02] })), ...[-1, 1].map((s) => xf(block(0.14, k % 2 ? 1.5 : 1.25, 0.15), { p: [s * (W / 2 - 0.42), y + (k % 2 ? 0.95 : 1.6), z], r: [0, 0, s * (k % 2 ? -0.5 : 0.62)] })), ...(k % 2 ? [-0.72, 0.72].map((x) => xf(block(0.13, UP, 0.14, { y0: y }), { p: [x, 0, z] })) : []));
    }
    // So high up nobody sees the bars.
    if (rich && k > 2) for (const x of [-1.42, 0, 1.42]) out.push(...pane(0.66, 1.05, [x, y + 1.3, z + 0.02], 0, d));
    else for (const x of k === n - 1 && v % 3 === 0 ? [-0.95, 0.95] : [-1.42, 0, 1.42]) out.push(...windowAt(k === 1 ? 0.78 : 0.66, k === 1 ? 1.02 : 0.84, [x, y + 1.32, z + 0.02], 0, d, k === 1 ? shutter : k % 2 ? null : shutter));
    for (const x of [-1.1, 1.1]) out.push(...(rich ? pane(0.62, 0.76, [x, y + 1.3, REAR - 0.03], Math.PI, d) : peep(0.62, 0.76, [x, y + 1.3, REAR - 0.03], Math.PI, d)));
    for (const s of [-1, 1]) for (const q of k === 1 ? [1.6] : [1.9, -1.5]) out.push(...(rich ? pane(0.6, 0.74, [s * (W / 2 + 0.03), y + 1.3, q], (s * Math.PI) / 2, d) : peep(0.6, 0.74, [s * (W / 2 + 0.03), y + 1.3, q], (s * Math.PI) / 2, d)));
  }
  // ── The gable, with the beam everything comes up by that is too heavy for the stairs ──
  const top = FRONT + OUT * (n - 1), len = top - REAR, rise = 3.1 + (v % 3) * 0.3, mid: V3 = [0, 0, (top + REAR) / 2], turn: V3 = [0, Math.PI / 2, 0];
  out.push(...moved([part(gableEnd(len - 0.04, W, wall, rise), { c: plaster, v: 0.04, top: 0.05, surf: 'plaster' }), ...gableRoof({ len, span: W, eave: wall, rise, over: 0.26, ends: rich ? 0.04 : 0.42, kind: v % 3 === 1 ? 'shingle' : 'slate', color: ['#4f3a2e', '#4a4540', '#5a4030', '#463a33'][v % 4]! }, d)], { r: turn, p: mid }));
  beams.push(xf(block(0.17, rise * 0.84, 0.16, { y0: wall }), { p: [0, 0, top + 0.02] }), xf(block(W * 0.52, 0.16, 0.16), { p: [0, wall + rise * 0.42, top + 0.02] }), xf(block(W + 0.1, 0.2, 0.2), { p: [0, wall - 0.04, top] }));
  out.push(...windowAt(0.6, 0.7, [0, wall + 0.72, top + 0.05], 0, d, null), ...peep(0.56, 0.66, [0, wall + 0.7, REAR - 0.05], Math.PI, d));
  if (!d && v % 2) { beams.push(xf(block(0.16, 0.18, 1.1), { p: [0, wall + rise - 0.62, top + 0.5] })); out.push(part(join(tube([[0, wall + rise - 0.7, top + 0.92], [0, wall + 0.3, top + 0.92]], [0.018, 0.018], 3), xf(loft([{ y: -0.1, r: 0.05 }, { y: 0.08, r: 0.09 }], { n: 6 }), { p: [0, wall + rise - 0.76, top + 0.92] })), iron)); }
  if (rich) {
    // Steps of stone up the gable: whoever builds them has paid for the fire wall and wants it seen.
    const N = 5, tread = (W / 2 + 0.1) / N, stair: Poly[] = []; for (const s of [-1, 1]) for (let i = 0; i < N; i++) stair.push(xf(block(tread + 0.04, 1.25 + (i === 0 ? 0.5 : 0), 0.34, { y0: 0 }), { p: [s * (W / 2 + 0.16 - tread * (i + 0.5)), wall - (i === 0 ? 0.5 : 0) + (rise * i) / N, top + 0.12] }));
    out.push(part(join(...stair, xf(block(0.62, 0.9, 0.3, { y0: 0 }), { p: [0, wall + rise - 0.1, top + 0.12] })), { ...stone(30, '#8a8272', '#6c6558'), fade: [-9, -8, 1] }));
    // The colours of the house, from under the third floor down to over the second.
    const c = v % 2 ? PAL.crimson : PAL.teal; for (const x of [-2.04, 2.04]) out.push(part(xf(cloth({ w0: 0.5, w1: 0.46, len: 4.1, cols: 2, rows: d ? 2 : 4, thick: 0.03, hem: (u) => 0.35 * (1 - Math.abs(u)) }), { p: [x, GROUND + UP * 3 - 0.2, top - OUT * Math.max(0, n - 4) + 0.24] }), { c: (f) => (clothRow(f.g, 2) === 0 ? PAL.brass : c), v: 0.06, sway: (_x, y) => (GROUND + UP * 3 - y) * 0.02, surf: 'cloth' }));
  }
  // A sign or a lantern, so that one finds the door again.
  if (!d && v % 4 === 0) out.push(part(xf(loft([{ y: -0.14, r: 0.08 }, { y: 0.12, r: 0.11 }], { n: 6 }), { p: [right * 0.62, 2.35, zg + 0.36] }), { ...lit, glow: 0.9 }), part(join(xf(loft([{ y: 0.12, r: 0.15 }, { y: 0.26, r: 0.02 }], { n: 6 }), { p: [right * 0.62, 2.35, zg + 0.36] }), tube([[right * 0.62, 2.6, zg + 0.36], [right * 0.62, 2.66, zg]], [0.016, 0.016], 3)), iron));
  // The chimney goes up between two neighbours.
  out.push(part(xf(block(0.62, rise + 1.1, 0.72, { y0: wall + 0.2 }), { p: [-right * 1.55, 0, -1.9] }), RUBBLE), part(xf(block(0.78, 0.18, 0.88, { y0: wall + rise + 1.25 }), { p: [-right * 1.55, 0, -1.9] }), stone(9, '#6f685b', '#5d574b')));
  out.push(part(join(...beams), timber));
  return out;
}

/** A room over the mouth of a lane, from one house to the next. One walks under it; between its walls there are 3.8 metres, and it is three deep. */
export function laneArch(v: number, d: Detail): Prop {
  const half = 1.9, z = 1.4, spring = 2.05, crown = 3.05, floor = 3.2, wall = floor + (v % 3 === 2 ? 4.5 : 2.35), out: Prop = [], n = d ? 5 : 9, wedge: Poly[] = [];
  // Stones on edge, from one foot to the other.
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI, x = Math.sin(a) * (half + 0.12), y = spring + Math.cos(a) * (crown - spring + 0.14); wedge.push(xf(block((Math.PI * (half + 0.1)) / n * 0.86, 0.42, z * 2 + 0.06, { bev: d ? 0 : 0.03 }), { p: [x, y, 0], r: [0, 0, -Math.atan2(Math.sin(a) * (crown - spring), Math.cos(a) * half)] })); }
  out.push(part(join(...wedge, ...[-1, 1].map((s) => xf(block(0.24, spring + 0.6, z * 2, { y0: -0.5, bev: d ? 0 : 0.03 }), { p: [s * (half + 0.1), 0, 0] }))), { ...stone(9, '#857d6d', '#6d6658'), fade: [-9, -8, 1], surf: 'stone' }));
  // What is between the arch and the floor of the room.
  out.push(part(join(...[-1, 1].flatMap((s) => [xf(block(0.9, 1.05, z * 2 - 0.05, { y0: 2.2 }), { p: [s * (half - 0.22), 0, 0] })])), RUBBLE), part(block(half * 2 + 0.42, wall - floor, z * 2 + 0.24, { y0: floor }), { c: ['#978c74', '#877a62', '#8f8069'][v % 3]!, v: 0.04, fade: [floor, floor + 0.9, 0.84], surf: 'plaster' }));
  const beams: Poly[] = []; for (const s of [-1, 1]) { beams.push(xf(block(half * 2 + 0.44, 0.24, 0.24), { p: [0, floor + 0.08, s * (z + 0.12)] }), xf(block(half * 2 + 0.44, 0.2, 0.2), { p: [0, wall - 0.05, s * (z + 0.12)] }), ...[-1.95, -0.66, 0.66, 1.95].map((x) => xf(block(0.17, wall - floor, 0.17, { y0: floor }), { p: [x, 0, s * (z + 0.12)] }))); for (let y = floor + 1.3; y < wall; y += 2.2) for (const x of [-1.3, 0, 1.3]) out.push(...windowAt(0.62, 0.82, [x, y, s * (z + 0.14)], s > 0 ? 0 : Math.PI, d, v % 2 ? PAL.moss : null)); }
  out.push(part(join(...beams), timber), part(gableEnd(half * 2 + 0.3, z * 2 + 0.2, wall, 1.75), { c: '#6b5a45', v: 0.08, surf: 'timber' }), ...gableRoof({ len: half * 2 + 0.3, span: z * 2 + 0.24, eave: wall, rise: 1.8, over: 0.28, ends: 0.12, kind: 'slate', color: '#4c443d' }, d));
  if (!d) out.push(part(xf(loft([{ y: -0.14, r: 0.08 }, { y: 0.12, r: 0.11 }], { n: 6 }), { p: [0, 2.5, 0] }), { ...lit, glow: 0.9 }), part(join(xf(loft([{ y: 0.12, r: 0.15 }, { y: 0.26, r: 0.02 }], { n: 6 }), { p: [0, 2.5, 0] }), tube([[0, 2.74, 0], [0, 3, 0]], [0.015, 0.015], 3)), iron));
  return out;
}
