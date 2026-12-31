import { mulberry32 } from '@frontier/shared';
import { block, cloth, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import { cask, type Detail } from '../env/kit/carpentry.ts';
import { lash, sheet } from '../env/kit/host/parts.ts';
import type { Prop } from '../env/kit/prop.ts';
import { CUT, FRESH, GREY, POLE, TAU, WORN, beam, bundle, canvas, heap, pole, type Heap } from './refugeKit.ts';

/**
 * A house of theirs on its way from four stones to a roof that keeps the rain out, by people who were weavers and clerks a month ago; and what a camp puts up for all of
 * them: a bell, a board of names, a pen, the first yards of a wall. Every stage stands on the same ground, so whoever comes back tomorrow finds the same house further on.
 */
const IRON: Paint = { c: (f) => (f.g % 4 === 1 ? '#5f4334' : '#45423f'), v: 0.08, top: 0.18, surf: 'metal' }, STONE: Paint = { c: (f) => (f.g % 3 ? '#6b665d' : '#5c574f'), v: 0.1, top: 0.12, surf: 'stone' }, MUD: Paint = { c: (f) => (f.g % 3 ? '#4b3b2d' : '#574535'), v: 0.12, top: 0.06, surf: 'mud' };
const DARK: Paint = { c: '#1f1a16', v: 0, top: 0, surf: 'none' }, CORD: Paint = { c: '#8f7a52', v: 0.12, surf: 'none' }, STRAW: Paint = { c: (f) => (f.g % 3 ? '#8f7c4c' : '#7a693f'), v: 0.14, top: 0.08, surf: 'none' }, PAPER: Paint = { c: (f) => (f.g % 4 === 1 ? '#a89a7c' : f.g % 4 === 2 ? '#c2b596' : '#b5a88a'), v: 0.08, surf: 'none' };
/** Doors came along on carts: each is from another house, and once had a colour. */
const DOORS: readonly Paint[] = ['#4f5f63', '#5a5b42', '#6b4335'].map((c) => ({ c, v: 0.07, top: 0.06, surf: 'timber' as const }));
/** Metres: how wide, how deep, height of the eaves, and of the ridge over them; where the door is. One look for each of the three. */
const LOOKS = [{ W: 5.4, D: 4.1, H: 2.2, R: 1.55, door: -0.9 }, { W: 4.9, D: 4.3, H: 2.3, R: 1.35, door: 1.05 }, { W: 5.9, D: 3.9, H: 2.1, R: 1.6, door: 0.3 }] as const;
const DOOR_W = 0.95, DOOR_H = 1.86, ROW = 0.25;
const lay = (x0: number, x1: number, y: number, z: number, out: number, tilt: number): Poly => xf(block(Math.max(0.05, x1 - x0), ROW + 0.035, 0.035, { bev: 0 }), { p: [(x0 + x1) / 2, y, z], r: [out, 0, tilt] });

export function house(stage: 1 | 2 | 3 | 4, v: number, d: Detail): Prop {
  const { W, D, H, R, door } = LOOKS[v % 3]!, r = mulberry32(v * 53 + 307), h = heap(), x = W / 2, z = D / 2, wood = (): Paint => (r() < 0.42 ? GREY : FRESH), post = 0.15;
  // The ground: trodden bare, a stone under each corner, sills on them.
  h.add(MUD, xf(loft([{ y: -0.03, rx: x + 0.9, rz: z + 0.9, sq: 0.5 }, { y: 0.02, rx: x + 0.6, rz: z + 0.6, sq: 0.5 }], { n: 12 }), {}));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]] as const) h.add(STONE, xf(rock(r, 0.27, { detail: 0 }), { p: [a * x, 0.04, b * z], s: [1, 0.7, 1] }));
  h.add(FRESH, beam([-x, 0.2, -z], [x, 0.2, -z], 0.19), beam([-x, 0.2, z], [x, 0.2, z], 0.19), beam([-x, 0.2, -z], [-x, 0.2, z], 0.19), beam([x, 0.2, -z], [x, 0.2, z], 0.19));
  const posts: [number, number][] = [[-x, -z], [x, -z], [x, z], [-x, z], [-W / 6, -z], [W / 6, -z], [door - DOOR_W / 2 - 0.1, z], [door + DOOR_W / 2 + 0.1, z]], ridge = H + R;
  if (stage === 1) { begun(); return h.sold(); }

  // The frame.
  for (const [a, b] of posts) h.add(FRESH, beam([a, 0.2, b], [a, H, b], post)); for (const s of [-1, 1]) h.add(FRESH, beam([-x - 0.2, H, s * z], [x + 0.2, H, s * z], 0.16), beam([s * x, H, -z], [s * x, H, z], 0.16), beam([s * x, H, 0], [s * x, ridge, 0], 0.13));
  h.add(POLE, pole([-x - 0.3, ridge + 0.02, 0], [x + 0.3, ridge, 0], 0.08, d)); if (!d) for (const s of [-1, 1]) for (const b of [-1, 1]) h.add(FRESH, beam([s * x, H - 0.75, b * z], [s * x, H, b * (z - 0.75)], 0.09), beam([s * x, H - 0.7, b * z], [s * (x - 0.7), H, b * z], 0.09));
  const n = d ? 4 : 7, up = Array.from({ length: n }, (_, i) => -x + (W * i) / (n - 1)), over = 0.34, foot = (s: number, a: number): [V3, V3] => [[a, H - over * (R / z) + 0.08, s * (z + over)], [a, ridge + 0.05, s * 0.04]];
  for (const s of [-1, 1]) up.forEach((a, i) => { if (stage === 2 && (s > 0 ? i > n * 0.45 : i > n * 0.8)) return; h.add(POLE, pole(...foot(s, a), 0.055, d)); });

  // Boards on the walls: from below, whatever comes next off the pile; behind first.
  const high = (wall: number): number => (stage === 4 ? 99 : stage === 3 ? [9, 5, 7, 6][wall]! + (v % 2) : [3, 0, 1, 0][wall]!), rows = Math.round((H - 0.24) / ROW), end = (): number => (stage === 3 ? (r() - 0.3) * 0.5 : r() * 0.06), gap = stage === 3 ? 0.1 : 0;
  for (let k = 0; k < rows; k++) {
    const y = 0.33 + k * ROW, t = (r() - 0.5) * 0.012, skip = (): boolean => r() < gap;
    if (k < high(0)) { const m = (r() - 0.5) * W * 0.5; if (!skip()) h.add(wood(), lay(-x - 0.08, m, y, -z - 0.09, 0.05, t)); if (!skip()) h.add(wood(), lay(m, x + 0.08 + end() * 0.3, y, -z - 0.09, 0.05, t)); }
    if (k < high(1)) { const low = y < DOOR_H + 0.3; if (low) { h.add(wood(), lay(-x - 0.08, door - DOOR_W / 2 - 0.04, y, z + 0.09, -0.05, t)); if (!skip()) h.add(wood(), lay(door + DOOR_W / 2 + 0.04, x + 0.08 + end(), y, z + 0.09, -0.05, t)); } else h.add(wood(), lay(-x - 0.08, x + 0.08, y, z + 0.09, -0.05, t)); }
    for (const s of [-1, 1]) if (k < high(s > 0 ? 2 : 3) && !skip()) h.add(wood(), xf(lay(-z - 0.08, z + 0.08 + end() * 0.5, y, 0, -0.05, t), { r: [0, (s * Math.PI) / 2, 0], p: [s * (x + 0.09), 0, 0] }));
  }
  if (stage >= 3) for (const s of [-1, 1]) for (let y = H + 0.1; y < ridge - 0.12; y += ROW) { if (stage === 3 && (s > 0 || y > H + 0.5)) continue; const w = z * (1 - (y - H) / R); h.add(wood(), xf(lay(-w, w, y, 0, -0.05, 0), { r: [0, (s * Math.PI) / 2, 0], p: [s * (x + 0.09), 0, 0] })); }
  // The roof: split boards from ridge to eave, and over what they did not reach a sail.
  if (stage >= 3) {
    const L = Math.hypot(z + over, R + over * (R / z)), pitch = Math.atan2(z + over, R + over * (R / z)), w = d ? 0.62 : 0.31, all = Math.ceil((W + 0.6) / w);
    for (const s of [-1, 1]) for (let i = 0; i < all; i++) {
      if (stage === 3 && (s > 0 ? i > all * 0.34 : i > all * 0.62)) continue; if (stage === 4 && s > 0 && v === 1 && i > all * 0.55 && i < all * 0.9) continue;
      const a = -x - 0.3 + (i + 0.5) * w, len = L - r() * 0.14 + 0.05, one = xf(block(w * 0.97, len, 0.035, { bev: 0 }), { p: [0, -len / 2, 0.09 + (i % 2) * 0.03], r: [0, 0, (r() - 0.5) * 0.02] });
      h.add(r() < 0.5 ? GREY : r() < 0.3 ? CUT : FRESH, xf(one, { r: [-pitch, s > 0 ? 0 : Math.PI, 0], p: [a, ridge + 0.07, 0] }));
    }
    if (stage === 4) { finished(L, pitch); return h.sold(); }
  }
  // Whoever is up there got up there by this.
  const lx = stage === 2 ? -x * 0.45 : x * 0.55; h.add(POLE, pole([lx - 0.22, 0, z + 1.5], [lx - 0.2, H + 0.75, z + 0.25], 0.04, d), pole([lx + 0.22, 0, z + 1.5], [lx + 0.2, H + 0.75, z + 0.25], 0.04, d)); if (!d) h.add(FRESH, ...Array.from({ length: 8 }, (_, i) => { const t = (i + 0.6) / 8.6; return beam([lx - 0.23, (H + 0.75) * t, z + 1.5 - 1.25 * t], [lx + 0.23, (H + 0.75) * t, z + 1.5 - 1.25 * t], 0.035); }));
  pile(h, d, [stage === 2 ? x + 1.2 : -x - 1.2, 0, 0.2], 0.12); if (!d) { litter(h); trestle(h, d, [door + 0.1, 0, z + 1.9], 0.2); if (stage === 2) for (const s of [-1, 1]) h.add(POLE, pole([s * (x + 1.0), -0.05, -z * 0.5], [s * x, H * 0.8, -z * 0.5], 0.05, d)); }
  return h.sold();

  /** Two corners stand, held up by slanting poles; string from stake to stake says where the rest will be. */
  function begun(): void {
    for (const [a, b] of [[-x, -z], [x, -z]] as const) { h.add(FRESH, beam([a, 0.2, b], [a + 0.03, H + (a > 0 ? 0.2 : 0), b], post)); h.add(POLE, pole([a, -0.05, b - 1.2], [a, H * 0.72, b], 0.05, d), pole([a - Math.sign(a) * 1.25, 0.1, b], [a, H * 0.7, b], 0.05, d)); }
    h.add(FRESH, beam([x * 0.2, 0.25, z * 0.2], [x * 0.95, 1.5, z * 0.98], post)); for (const [a, b] of [[-1, 1], [1, 1]] as const) h.add(CUT, beam([a * (x + 0.5), -0.1, b * (z + 0.5)], [a * (x + 0.5), 0.65, b * (z + 0.5)], 0.05)); h.add(CORD, tube([[-x - 0.5, 0.5, z + 0.5], [x + 0.5, 0.52, z + 0.5]], [0.012], 3), tube([[x + 0.5, 0.52, z + 0.5], [x + 0.1, 0.8, -z]], [0.012], 3), tube([[-x - 0.5, 0.5, z + 0.5], [-x - 0.05, 0.8, -z]], [0.012], 3));
    pile(h, d, [-x - 1.3, 0, 0.4], 0.1); if (d) return; litter(h); trestle(h, d, [x * 0.3, 0, z + 1.7], -0.25); h.add(POLE, ...[0, 1, 2, 3].map((i) => tube([[-1.4 + i * 0.05, 0.14 + (i === 3 ? 0.2 : 0), -0.7 + (i % 3) * 0.26], [1.6, 0.13 + (i === 3 ? 0.2 : 0), -0.62 + (i % 3) * 0.27]], [0.11, 0.09], 7)));
  }
  function finished(L: number, pitch: number): void {
    // Poles across the boards, tied down with rope, because nails are counted.
    for (const s of [-1, 1]) for (const t of [0.34, 0.78]) { const y = ridge + 0.2 - Math.cos(pitch) * L * t, q = s * (Math.sin(pitch) * L * t + 0.1); h.add(POLE, pole([-x - 0.35, y, q], [x + 0.35, y + 0.03, q], 0.05, d)); if (!d) h.add(CORD, ...[-0.7, 0.05, 0.72].map((a) => lash([a * x, y, q], 0.075))); }
    if (v === 1) { const a = -x - 0.3 + (W + 0.6) * 0.53, b = -x - 0.3 + (W + 0.6) * 0.92; h.add(canvas(1), sheet([a, (a + b) / 2, b].map((q, i) => [0, 0.35, 0.7, 1.04].map((t): V3 => [q, ridge + 0.16 - Math.cos(pitch) * L * t - (i === 1 ? 0.07 * Math.sin(t * 3) : 0), Math.sin(pitch) * L * t + 0.06])), 0.025)); }
    h.add(DARK, xf(block(DOOR_W + 0.1, DOOR_H, 0.03, { y0: 0, bev: 0 }), { p: [door, 0.28, z - 0.02] })); const open = v === 2 ? 0.9 : 0; h.add(DOORS[v % 3]!, xf(xf(block(DOOR_W, DOOR_H, 0.05, { y0: 0, bev: 0.01 }), { p: [DOOR_W / 2, 0, 0] }), { p: [door - DOOR_W / 2, 0.28, z + 0.08], r: [0, -open, 0] })); if (!d) h.add(IRON, ...[0.35, 1.45].map((y) => xf(xf(block(0.6, 0.05, 0.07, { bev: 0 }), { p: [0.32, y, 0.005] }), { p: [door - DOOR_W / 2, 0.28, z + 0.08], r: [0, -open, 0] })));
    h.add(CUT, beam([door - DOOR_W / 2 - 0.06, 0.24, z + 0.12], [door - DOOR_W / 2 - 0.06, DOOR_H + 0.34, z + 0.12], 0.1, 0.06), beam([door + DOOR_W / 2 + 0.06, 0.24, z + 0.12], [door + DOOR_W / 2 + 0.06, DOOR_H + 0.34, z + 0.12], 0.1, 0.06), beam([door - DOOR_W / 2 - 0.16, DOOR_H + 0.36, z + 0.13], [door + DOOR_W / 2 + 0.16, DOOR_H + 0.36, z + 0.13], 0.07, 0.12)); h.add(STONE, xf(block(1.1, 0.16, 0.5, { y0: 0, bev: 0.03 }), { p: [door, 0, z + 0.45], r: [0, 0.06, 0] }));
    // A window without glass: a shutter, propped open with a stick.
    const wx = door > 0 ? -x * 0.5 : x * 0.52; h.add(DARK, xf(block(0.62, 0.5, 0.03, { bev: 0 }), { p: [wx, 1.45, z + 0.125] })); h.add(GREY, xf(block(0.74, 0.58, 0.035, { bev: 0 }), { p: [wx, 1.6, z + 0.36], r: [-0.95, 0, 0] })); h.add(CUT, beam([wx + 0.2, 1.2, z + 0.13], [wx + 0.22, 1.5, z + 0.5], 0.03));
    // A chimney of field stones and clay up one end.
    const cx = (v % 2 ? -1 : 1) * (x + 0.42); for (let k = 0; k < (d ? 4 : 13); k++) { const w = 0.62 - k * (d ? 0.07 : 0.021), y = k * (d ? 0.96 : 0.295); h.add(STONE, xf(block(w * 1.25, d ? 0.98 : 0.31, w * 1.5, { y0: 0, bev: d ? 0 : 0.04 }), { p: [cx + (r() - 0.5) * 0.04, y, -0.1 + (r() - 0.5) * 0.05], r: [0, (r() - 0.5) * 0.12, 0] })); }
    if (d) return; const c = cask(0.95, 0.3, 0.37, d), bx = door > 0 ? x - 0.5 : -x + 0.5; h.add(GREY, xf(c.wood, { p: [bx, 0, z + 0.6] })); h.add(IRON, xf(c.hoops, { p: [bx, 0, z + 0.6] })); h.add(WORN[(v + 1) % 5]!, bundle(r, d, [door + 0.95, 0, z + 0.4], 0.9)); h.add(WORN[(v + 3) % 5]!, xf(cloth({ w0: 0.7, w1: 0.66, len: 0.6, cols: 3, rows: 2, thick: 0.02 }), { p: [wx, 1.2, z + 0.16] }));
  }
}
/** Boards and poles, waiting. */
function pile(h: Heap, d: Detail, p: V3, yaw: number): void { const t = (q: Poly): Poly => xf(q, { p, r: [0, yaw, 0] }); for (let i = 0; i < (d ? 3 : 14); i++) h.add(i % 4 === 1 ? GREY : i % 3 ? FRESH : CUT, t(xf(block(d ? 0.8 : 0.24, d ? 0.12 : 0.04, 3.0 - ((i * 5) % 4) * 0.14, { bev: 0 }), { p: [d ? 0 : ((i % 3) - 1) * 0.27 + ((i * 7) % 5) * 0.012, 0.1 + (d ? i * 0.12 : Math.floor(i / 3) * 0.046), ((i * 3) % 5) * 0.05], r: [0, ((i * 11) % 7) * 0.008 - 0.02, 0] }))); h.add(POLE, t(xf(block(0.95, 0.09, 0.1, { bev: 0 }), { p: [0, 0.04, -0.9] })), t(xf(block(0.95, 0.09, 0.1, { bev: 0 }), { p: [0, 0.04, 0.9] }))); }
function trestle(h: Heap, d: Detail, p: V3, yaw: number): void { const t = (q: Poly): Poly => xf(q, { p, r: [0, yaw, 0] }); for (const x of [-0.75, 0.75]) h.add(POLE, t(pole([x, -0.03, -0.32], [x, 0.78, 0.1], 0.04, d)), t(pole([x, -0.03, 0.32], [x, 0.78, -0.1], 0.04, d))); h.add(CUT, t(xf(block(2.3, 0.05, 0.27, { bev: 0 }), { p: [0.1, 0.74, 0] }))); h.add(IRON, t(xf(block(0.62, 0.12, 0.012, { bev: 0 }), { p: [0.5, 0.86, 0], r: [0, 0.2, 0.3] }))); }
const litter = (h: Heap): void => { const r = mulberry32(5); h.add(CUT, ...Array.from({ length: 16 }, () => { const a = r() * TAU, q = 2.4 + r() * 1.6; return xf(block(0.08 + r() * 0.14, 0.02, 0.05, { bev: 0 }), { p: [Math.sin(a) * q * 1.15, 0.03, Math.cos(a) * q], r: [0, r() * 3, 0] }); })); };

/** The first yards of a wall: posts driven, boards coming on from the left, stones waiting for its foot. Pieces of 5 m, one beside the other. */
export function wall(v: number, d: Detail): Prop {
  const r = mulberry32(v * 59 + 401), h = heap(); for (let i = 0; i < 4; i++) { const x = -2.35 + i * 1.56, tall = 2.2 + r() * 0.3 - (v && i > 1 ? 0.2 * i : 0); h.add(POLE, pole([x, -0.4, 0], [x + (r() - 0.5) * 0.06, tall, 0], 0.09, d)); if (!d && i % 2 === 0) h.add(POLE, pole([x + 0.1, -0.1, -1.1], [x, tall * 0.75, -0.06], 0.055, d)); }
  const to = v ? [2.35, 1.6, 0.7, 0.7, -0.75, -0.8] : [2.45, 2.4, 2.45, 2.4, 1.6, 2.4, 0.8]; to.forEach((x, k) => h.add(r() < 0.55 ? GREY : FRESH, xf(block(x + 2.45 + r() * 0.1, 0.26, 0.04, { bev: 0 }), { p: [(x - 2.45) / 2, 0.24 + k * 0.29, 0.1], r: [0, 0, (r() - 0.5) * 0.02] })));
  h.add(STONE, ...Array.from({ length: d ? 5 : 14 }, (_, i) => { const s = 0.17 + r() * 0.13; return xf(rock(r, s, { detail: 0 }), { p: [-2.4 + (i / (d ? 5 : 14)) * (v ? 3.2 : 4.9), s * 0.45 + (i % 3 === 1 ? 0.16 : 0), 0.38 + r() * 0.2] }); })); if (v && !d) { pile(h, d, [1.5, 0, 1.6], 1.45); h.add(STONE, ...Array.from({ length: 9 }, () => { const s = 0.14 + r() * 0.12; return xf(rock(r, s, { detail: 0 }), { p: [-1.3 + r() * 0.9, s * 0.6 + r() * 0.2, 1.3 + r() * 0.6] }); })); }
  return h.sold();
}
/** The bell of a town that is not there any more. It says when there is food, and when somebody comes. */
export function bell(_v: number, d: Detail): Prop {
  const r = mulberry32(433), h = heap(), Y = 2.55; for (const s of [-1, 1]) { h.add(POLE, pole([s * 1.1, -0.15, -0.6], [s * 0.88, Y + 0.25, 0.04], 0.08, d), pole([s * 1.1, -0.15, 0.6], [s * 0.88, Y + 0.25, -0.04], 0.08, d)); h.add(CORD, lash([s * 0.89, Y + 0.05, 0], 0.13)); } h.add(FRESH, beam([-1.25, Y + 0.05, 0], [1.25, Y + 0.08, 0], 0.2));
  h.add({ c: (f) => (f.g % 5 === 1 ? '#4c4a38' : f.g % 5 === 3 ? '#77633a' : '#665635'), v: 0.09, top: 0.16, surf: 'metal' }, xf(loft([{ y: 0, r: 0.52 }, { y: 0.05, r: 0.5 }, { y: 0.2, r: 0.4 }, { y: 0.5, r: 0.31 }, { y: 0.72, r: 0.27 }, { y: 0.84, r: 0.16 }, { y: 0.88, r: 0.05 }], { n: d ? 9 : 18, capBot: false }), { p: [0, Y - 0.98, 0] }), xf(loft([{ y: 0.02, r: 0.47 }, { y: 0.1, r: 0.05 }], { n: 9 }), { p: [0, Y - 0.98, 0] })); h.add(IRON, tube([[0, Y - 0.2, 0], [0.05, Y - 1.08, 0]], [0.035, 0.06], 5));
  h.add(CORD, tube([[0.05, Y - 1.1, 0], [0.12, 1.0, 0.08], [0.1, 0.62, 0.05]], [0.018], 4)); h.add(STONE, ...[-1.1, 1.1].flatMap((x) => [-0.6, 0.6].map((z) => xf(rock(r, 0.2, { detail: 0 }), { p: [x + 0.12, 0.08, z] })))); return h.sold();
}
/** Whoever is looking for somebody hangs his name here. Hundreds of them by now, one over the other, and a few lights at its foot. */
export function names(_v: number, d: Detail): Prop {
  const r = mulberry32(467), h = heap(); for (const x of [-1.75, 0, 1.75]) { h.add(POLE, pole([x, -0.3, -0.06], [x + (r() - 0.5) * 0.08, 2.35 + r() * 0.2, -0.06], 0.075, d)); if (!d) h.add(POLE, pole([x, -0.05, -0.95], [x, 1.7, -0.1], 0.045, d)); } h.add(GREY, ...Array.from({ length: 6 }, (_, k) => xf(block(3.8 - r() * 0.25, 0.27, 0.045, { bev: 0 }), { p: [(r() - 0.5) * 0.15, 0.68 + k * 0.285, 0.03], r: [0, 0, (r() - 0.5) * 0.018] })));
  h.add(GREY, xf(block(4.1, 0.045, 0.75, { bev: 0 }), { p: [0, 2.42, 0.16], r: [0.28, 0, 0.01] })); if (d) { h.add(PAPER, xf(block(3.2, 1.2, 0.02, { bev: 0 }), { p: [0, 1.4, 0.06] })); return h.sold(); }
  h.add(PAPER, ...Array.from({ length: 78 }, () => { const w = 0.1 + r() * 0.13; return xf(block(w, w * (0.8 + r() * 0.7), 0.008, { bev: 0 }), { p: [(r() - 0.5) * 3.45, 0.68 + r() * 1.4, 0.062 + r() * 0.03], r: [(r() - 0.6) * 0.3, 0, (r() - 0.5) * 0.4] }); })); h.add(WORN[2]!, ...[-1.2, 0.9].map((x) => xf(cloth({ w0: 0.12, w1: 0.16, len: 0.55, cols: 2, rows: 3, thick: 0.012 }), { p: [x, 1.9, 0.09] }))); h.add(WORN[0]!, xf(cloth({ w0: 0.1, w1: 0.13, len: 0.7, cols: 2, rows: 3, thick: 0.012 }), { p: [0.2, 2.0, 0.09] }));
  const wax: Paint = { c: '#c9bc9b', v: 0.05, surf: 'none' }, flame: Paint = { c: '#ffb45a', glow: 0.95, v: 0, top: 0, surf: 'none' }; for (let i = 0; i < 9; i++) { const x = -1.5 + i * 0.36 + r() * 0.14, z = 0.4 + r() * 0.35, k = 0.07 + r() * 0.12; h.add(wax, xf(loft([{ y: 0, r: 0.04 }, { y: k, r: 0.035 }], { n: 6 }), { p: [x, 0, z] })); if (i % 3) h.add(flame, xf(loft([{ y: 0, r: 0.012 }, { y: 0.03, r: 0.02 }, { y: 0.08, r: 0.003 }], { n: 5 }), { p: [x, k, z] })); }
  h.add(WORN[3]!, bundle(r, d, [1.6, 0, 0.6], 0.55)); h.add(MUD, xf(block(4.2, 0.03, 1.8, { bev: 0 }), { p: [0, 0, 1.1] })); return h.sold();
}
/** Held together by what there was: hurdles, a door, the side of a cart, the end of a bed. The gap is before it, with a pole across. */
export function pen(_v: number, d: Detail): Prop {
  const r = mulberry32(499), h = heap(), X = 3.4, Z = 2.7, corners: V3[] = [[-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z]];
  h.add(MUD, xf(loft([{ y: -0.03, rx: X, rz: Z, sq: 0.6 }, { y: 0.02, rx: X - 0.15, rz: Z - 0.15, sq: 0.6 }], { n: 12 }), {}));
  corners.forEach((a, k) => { const b = corners[(k + 1) % 4]!, L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / 1.7), at = (t: number, y: number, o = 0): V3 => [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t + o]; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, what = (i + k * 2) % 5; h.add(POLE, pole(at(t0, -0.2), at(t0, 1.15 + r() * 0.2), 0.055, d));
    if (k === 2 && i === 1) { h.add(POLE, pole(at(t0, 0.75, 0.08), at(t1, 0.7, 0.08), 0.04, d)); continue; }
    const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), m = at((t0 + t1) / 2, 0), t = (q: Poly): Poly => xf(q, { p: m, r: [0, yaw, 0] }), w = L / n;
    if (what === 2) h.add(DOORS[(k + 1) % 3]!, t(xf(block(w * 0.98, 0.82, 0.045, { y0: 0.05, bev: 0.01 }), { r: [0.05, 0, 0.02] }))); else if (what === 4) { h.add(GREY, ...[0.25, 0.55, 0.85].map((y) => t(xf(block(w * 1.02, 0.2, 0.035, { bev: 0 }), { p: [0, y, 0.03], r: [0, 0, (r() - 0.5) * 0.05] })))); } else { for (const y of [0.3, 0.62, 0.95]) h.add(POLE, pole(at(t0, y + r() * 0.05), at(t1, y + r() * 0.05), 0.035, d)); if (!d && what === 0) for (let q = 1; q < 7; q++) h.add(POLE, pole(at(t0 + ((t1 - t0) * q) / 7, 0.02, 0.04 * (q % 2 ? 1 : -1)), at(t0 + ((t1 - t0) * q) / 7, 1.0, 0), 0.018, d)); } } });
  h.add(GREY, xf(block(1.6, 0.3, 0.5, { y0: 0, tx: 1.1, tz: 1.2, bev: 0.01 }), { p: [-1.9, 0, -2.0], r: [0, 0.1, 0] })); h.add({ c: '#3f4a4a', v: 0.02, surf: 'none' }, xf(block(1.45, 0.02, 0.4, { bev: 0 }), { p: [-1.9, 0.27, -2.0], r: [0, 0.1, 0] })); h.add(STRAW, xf(loft([{ y: 0, r: 0.8 }, { y: 0.2, r: 0.55 }, { y: 0.36, r: 0.12 }], { n: d ? 7 : 12 }), { p: [2.2, 0, -1.6], s: [1, 1, 0.8] }), ...(d ? [] : Array.from({ length: 14 }, () => xf(block(0.34, 0.012, 0.03, { bev: 0 }), { p: [(r() - 0.5) * 5.6, 0.035, (r() - 0.5) * 4.4], r: [0, r() * 3, 0] })))); return h.sold();
}
