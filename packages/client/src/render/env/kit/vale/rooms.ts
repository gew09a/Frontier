import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, lit, plank, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { flames } from '../wreck.ts';

/**
 * What is inside the houses one can walk into. While somebody is in there his house is not drawn, only this: walls,
 * floor and roof are single sheets that face inward, so whichever side the camera is on, that side is open. Where things
 * stand is written in shared/vale/rooms.ts; keep the two together.
 *
 * The sun does not come in here, so everything carries a little light of its own: the colour of the fire.
 */
const quad = (a: V3, b: V3, c: V3, d: V3): Poly => ({ p: [...a, ...b, ...c, ...d], f: [0, 1, 2, 0, 2, 3], g: [0, 0] });
const GLOW = 0.2;
const plaster = (c: string, h: number, glow = GLOW): Paint => ({ c, v: 0.04, top: 0, fade: [0, h * 0.7, 0.72], glow, surf: 'plaster' });
const boards: Paint = { c: (f) => (f.g % 3 === 1 ? '#7d6042' : f.g % 5 === 2 ? '#5f4831' : '#6f553a'), v: 0.07, top: 0, glow: GLOW, surf: 'timber' };
const beam: Paint = { c: '#4d3a29', v: 0.07, top: 0.1, glow: 0.1, surf: 'timber' };
const wood: Paint = { c: (f) => (f.g % 4 === 1 ? '#86664a' : '#75583c'), v: 0.08, top: 0.16, glow: 0.12, surf: 'timber' };
const hay: Paint = { c: (f) => (f.g % 5 === 1 ? '#b08f4c' : '#c7a65e'), v: 0.1, top: 0.14, glow: 0.14, surf: 'thatch' };
const dye = (c: string): Paint => ({ c, v: 0.06, top: 0.08, glow: 0.14, surf: 'cloth' });
const at = (p: Poly, x: number, y: number, z: number, yaw = 0): Poly => xf(p, { p: [x, y, z], r: [0, yaw, 0] });
const box = (x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0): Poly => at(block(w, h, d, { y0: 0 }), x, y, z, yaw);

/** A floor of planks laid side by side. */
function floor(x0: number, x1: number, z0: number, z1: number, y = 0.07): Poly {
  const n = Math.max(1, Math.round((z1 - z0) / 0.42)), out: Poly[] = [];
  for (let i = 0; i < n; i++) { const a = z0 + ((z1 - z0) * i) / n, b = z0 + ((z1 - z0) * (i + 1)) / n - 0.012, u = y + (i % 3) * 0.004; out.push(quad([x0, u, b], [x1, u, b], [x1, u, a], [x0, u, a])); }
  return join(quad([x0, y - 0.03, z1], [x1, y - 0.03, z1], [x1, y - 0.03, z0], [x0, y - 0.03, z0]), ...out);
}
/** One wall seen from the room only. Runs from a to b as one looks at it, left to right; `gap` leaves a door out of it. */
function wall(a: readonly [number, number], b: readonly [number, number], h: number, gap?: readonly [from: number, to: number, top: number]): Poly {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), p = (t: number, y: number): V3 => [a[0] + ((b[0] - a[0]) * t) / len, y, a[1] + ((b[1] - a[1]) * t) / len], sheet = (s: number, e: number, y0: number, y1: number): Poly => quad(p(s, y0), p(e, y0), p(e, y1), p(s, y1));
  return gap ? join(sheet(0, gap[0], 0, h), sheet(gap[1], len, 0, h), sheet(gap[0], gap[1], gap[2], h)) : sheet(0, len, 0, h);
}
/** Four of them, door in the front, and the timbers between. */
function walls(x: number, z0: number, z1: number, h: number, door: readonly [x: number, w: number, h: number], paint: Paint): Prop {
  const posts = [[-x, z0], [x, z0], [-x, z1], [x, z1]].map(([px, pz]) => box(px! - Math.sign(px!) * 0.1, 0, pz! + (pz === z0 ? 0.1 : -0.1), 0.2, h, 0.2));
  return [
    part(join(wall([-x, z0], [x, z0], h), wall([-x, z1], [-x, z0], h), wall([x, z0], [x, z1], h), wall([x, z1], [-x, z1], h, [x - door[0] - door[1] / 2, x - door[0] + door[1] / 2, door[2]])), paint),
    part(join(...posts, box(0, h - 0.18, z0 + 0.08, x * 2, 0.18, 0.16), box(-x + 0.08, h - 0.18, (z0 + z1) / 2, 0.16, 0.18, z1 - z0), box(x - 0.08, h - 0.18, (z0 + z1) / 2, 0.16, 0.18, z1 - z0)), beam),
  ];
}
/** The underside of a gable roof whose ridge runs along x, and its rafters. */
function roof(x: number, z0: number, z1: number, eave: number, rise: number, d: Detail, c = '#6a5236'): Prop {
  const m = (z0 + z1) / 2, top = eave + rise, out: Prop = [part(join(quad([-x, eave, z0], [x, eave, z0], [x, top, m], [-x, top, m]), quad([x, eave, z1], [-x, eave, z1], [-x, top, m], [x, top, m])), { c, v: 0.05, top: 0, glow: 0.12, surf: 'thatch' }), part(join({ p: [-x, eave, z1, -x, eave, z0, -x, top, m], f: [0, 1, 2], g: [0] }, { p: [x, eave, z0, x, eave, z1, x, top, m], f: [0, 1, 2], g: [0] }), plaster('#8f8266', eave, 0.14))];
  if (d) return out;
  const n = Math.max(2, Math.round(x)), run = Math.hypot((z1 - z0) / 2, rise), tilt = Math.atan2(rise, (z1 - z0) / 2);
  for (let i = 0; i <= n; i++) { const q = -x + 0.15 + ((x * 2 - 0.3) * i) / n; out.push(part(join(...[-1, 1].map((s) => xf(block(0.12, 0.14, run), { p: [q, eave + rise / 2 - 0.1, m + (s * (z1 - z0)) / 4], r: [s * tilt, 0, 0] })), ...(i % 2 ? [box(q, eave - 0.06, m, 0.16, 0.18, z1 - z0)] : [])), beam)); }
  return out;
}
/** A pane with the day behind it. `yaw`: which way it looks into the room. */
const pane = (x: number, y: number, z: number, yaw: number, w = 0.72, h = 0.82): Prop => [part(at(block(w, h, 0.05), x, y, z, yaw), { ...lit, c: '#ffe3a4', glow: 0.85 }), part(xf(join(block(0.06, h, 0.1), block(w, 0.06, 0.1), xf(block(w + 0.24, 0.12, 0.2), { p: [0, -h / 2 - 0.04, 0.03] }), xf(block(w + 0.2, 0.1, 0.14), { p: [0, h / 2 + 0.04, 0.02] })), { p: [x, y, z], r: [0, yaw, 0] }), beam)];
/** A hearth against a wall, looking down +z before it is turned. */
function hearth(x: number, z: number, yaw: number, w: number, h: number, d: Detail): Prop {
  const t = { p: [x, 0, z] as V3, r: [0, yaw, 0] as V3 }, S = { ...stone(h, '#857a68', '#5f574a'), glow: 0.08 }, out: Prop = [
    part(xf(join(box(-w / 2 + 0.16, 0, 0, 0.32, 1.2, 0.86), box(w / 2 - 0.16, 0, 0, 0.32, 1.2, 0.86), box(0, 1.2, 0, w, h - 1.2, 0.8), box(0, 0, 0.3, w + 0.24, 0.12, 1.1)), t), S),
    part(xf(quad([-w / 2, 0, -0.36], [w / 2, 0, -0.36], [w / 2, 1.2, -0.36], [-w / 2, 1.2, -0.36]), t), { c: '#e07a35', glow: 0.55, v: 0.1, surf: 'none' }), part(xf(box(0, 1.2, 0.18, w + 0.3, 0.14, 0.76), t), wood),
  ], c = Math.cos(yaw), n = Math.sin(yaw), f: V3 = [x + n * -0.02, 0.3, z + c * -0.02];
  out.push(part(xf(join(...[-0.24, 0.24].map((q) => xf(loft([{ y: -w * 0.24, r: 0.085 }, { y: w * 0.24, r: 0.075 }], { n: 6 }), { r: [0, q, Math.PI / 2], p: [0, 0.2, q * 0.5] }))), t), timber), ...flames(f, 0.62, 5, d));
  if (!d) out.push(part(xf(join(loft([{ y: 0.66, r: 0.12 }, { y: 0.74, r: 0.25 }, { y: 0.98, r: 0.24 }, { y: 1.02, r: 0.27 }], { n: 9 }), tube([[-0.25, 1.0, 0], [0, 1.24, 0], [0.25, 1.0, 0]], [0.015, 0.015, 0.015], 4)), { p: [x + n * 0.2, 0, z + c * 0.2] }), iron));
  return out;
}
const candle = (x: number, y: number, z: number, d: Detail): Prop => (d ? [] : [part(at(loft([{ y: 0, r: 0.1 }, { y: 0.03, r: 0.1 }, { y: 0.03, r: 0.032 }, { y: 0.18, r: 0.03 }], { n: 6 }), x, y, z), { c: '#d9cfae', v: 0.02, glow: 0.3, surf: 'none' }), part(at(loft([{ y: 0.18, r: 0.012 }, { y: 0.23, r: 0.028 }, { y: 0.33, r: 0.002 }], { n: 5 }), x, y, z), { c: '#ffd27a', glow: 1, surf: 'none' })]);
const mug = (x: number, y: number, z: number): Poly => at(loft([{ y: 0, r: 0.06 }, { y: 0.15, r: 0.055 }], { n: 7 }), x, y, z);
const keg = (x: number, y: number, z: number, k = 1, lying = false): Prop => { const g = loft([{ y: -0.42 * k, r: 0.27 * k }, { y: -0.18 * k, r: 0.335 * k }, { y: 0.18 * k, r: 0.335 * k }, { y: 0.42 * k, r: 0.27 * k }], { n: 11 }), t = { p: [x, y, z] as V3, r: [lying ? Math.PI / 2 : 0, 0, 0] as V3 }; return [part(xf(g, t), wood), part(xf(join(...[-0.24, 0.24].map((q) => loft([{ y: (q - 0.03) * k, r: 0.342 * k }, { y: (q + 0.03) * k, r: 0.342 * k }], { n: 11, capTop: false, capBot: false }))), t), iron)]; };
/** Hangs from a beam. */
const lamp = (x: number, y: number, z: number, d: Detail): Prop => [part(at(loft([{ y: -0.16, r: 0.1 }, { y: 0.12, r: 0.12 }], { n: 6 }), x, y, z), { c: '#ffbe6a', glow: 1, v: 0, surf: 'none' }), ...(d ? [] : [part(at(join(loft([{ y: -0.2, r: 0.13 }, { y: -0.15, r: 0.14 }], { n: 6 }), loft([{ y: 0.12, r: 0.17 }, { y: 0.28, r: 0.03 }], { n: 6 }), tube([[0, 0.26, 0], [0, 0.9, 0]], [0.014, 0.014], 4)), x, y, z), iron)])];
const table = (x: number, z: number, w: number, dd: number, yaw = 0, h = 0.8): Poly => at(join(xf(block(w, 0.09, dd, { y0: h - 0.09 }), {}), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => box(s * (w / 2 - 0.12), 0, q * (dd / 2 - 0.1), 0.1, h - 0.08, 0.1)))), x, 0.07, z, yaw);
const round = (x: number, z: number, r: number, h = 0.8): Poly => at(join(loft([{ y: h - 0.08, r }, { y: h, r }], { n: 12 }), loft([{ y: 0, r: r * 0.55 }, { y: 0.08, r: r * 0.4 }, { y: 0.14, r: 0.09 }, { y: h - 0.08, r: 0.11 }], { n: 8 })), x, 0.07, z);
const stool = (x: number, z: number): Poly => at(join(loft([{ y: 0.4, r: 0.2 }, { y: 0.47, r: 0.21 }], { n: 9 }), ...[0, 1, 2].map((i) => tube([[Math.sin(i * 2.1) * 0.08, 0.42, Math.cos(i * 2.1) * 0.08], [Math.sin(i * 2.1) * 0.2, 0, Math.cos(i * 2.1) * 0.2]], [0.03, 0.026], 4))), x, 0.07, z);
const bench = (x: number, z: number, w: number, yaw = 0): Poly => at(join(box(0, 0.38, 0, w, 0.07, 0.3), box(-w / 2 + 0.2, 0, 0, 0.08, 0.4, 0.26), box(w / 2 - 0.2, 0, 0, 0.08, 0.4, 0.26)), x, 0.07, z, yaw);
/** Bottles, jars and bread, in a row along x. */
function shelfful(x0: number, x1: number, y: number, z: number, seed: number): Prop {
  const r = mulberry32(seed), jars: Poly[] = [], glass: Poly[] = [];
  for (let x = x0; x < x1; x += 0.17 + r() * 0.12) { const k = 0.8 + r() * 0.5; if (r() < 0.45) jars.push(at(loft([{ y: 0, r: 0.07 * k }, { y: 0.1 * k, r: 0.09 * k }, { y: 0.2 * k, r: 0.05 * k }, { y: 0.23 * k, r: 0.06 * k }], { n: 7 }), x, y, z)); else if (r() < 0.8) glass.push(at(loft([{ y: 0, r: 0.05 * k }, { y: 0.17 * k, r: 0.05 * k }, { y: 0.23 * k, r: 0.018 }, { y: 0.32 * k, r: 0.018 }], { n: 6 }), x, y, z)); }
  return [part(join(...jars), { c: (f) => (f.g % 4 ? '#9a6a48' : '#b98f62'), v: 0.12, glow: 0.15, surf: 'none' }), part(join(...glass), { c: (f) => (f.x * 7 % 3 < 1 ? '#4f7a55' : f.x * 5 % 2 < 1 ? '#7a4a34' : '#6d8a8c'), v: 0.1, top: 0.3, glow: 0.22, surf: 'none' })];
}

/** A cottage from inside: a bed, a fire, a table with one chair too few. */
export function cottageRoom(v: number, d: Detail): Prop {
  const m = v === 1 ? -1 : 1, X = 2.78, Z = 2.28, out: Prop = [part(floor(-X, X, -Z, Z), boards), ...walls(X, -Z, Z, 2.72, [v === 1 ? 1.4 : -1.3, 1.4, 2.5], plaster(['#b3a585', '#a99a7c', '#b89a72'][v]!, 2.7)), ...roof(X, -Z, Z, 2.72, 1.95, d)];
  out.push(...hearth(m * 2.42, -0.9, (-m * Math.PI) / 2, 1.5, 3.6, d));
  if (d) return out;
  const r = mulberry32(v + 31), blanket = [PAL.teal, '#7a3436', '#6d6a3a'][v]!;
  out.push(...pane(m * 1.35, 1.75, Z - 0.02, Math.PI), ...pane(-m * (X - 0.02), 1.75, 0.3, (m * Math.PI) / 2));
  // The bed, its blanket, and a pillow that has kept the shape of a head.
  const bx = -m * 2.05, bz = -1.5;
  out.push(part(join(box(bx, 0.07, bz, 1.14, 0.38, 1.64), box(bx, 0.07, bz - 0.8, 1.24, 0.95, 0.09), box(bx, 0.07, bz + 0.8, 1.24, 0.6, 0.09)), wood), part(at(block(1.08, 0.2, 1.1, { y0: 0, bev: 0.06 }), bx, 0.43, bz + 0.2), dye(blanket)), part(at(block(1.06, 0.13, 1.56, { y0: 0, bev: 0.05 }), bx, 0.42, bz), dye('#cbbf9f')), part(at(rock(r, 0.28, { detail: 1, cuts: 0, rough: 0.05, squash: [1.3, 0.42, 0.8] }), bx, 0.62, bz - 0.52), dye('#ddd2b4')));
  out.push(part(join(round(0, 0, 0.44), stool(-0.72, 0.3), stool(0.42, 0.68)), wood), part(join(mug(0.16, 0.87, 0.1), mug(-0.2, 0.87, -0.12), at(loft([{ y: 0, r: 0.08 }, { y: 0.07, r: 0.15 }, { y: 0.08, r: 0.13 }], { n: 9 }), -0.02, 0.87, 0.2)), { c: '#94704c', v: 0.1, glow: 0.15 }), ...candle(0.05, 0.87, -0.12, d));
  // Shelf, chest, a rug that was somebody's coat, onions and herbs from the tie beam.
  out.push(part(join(box(m * 2.42, 0.07, 1.4, 0.62, 1.3, 1.14), box(-m * 0.4, 1.72, -Z + 0.16, 1.5, 0.07, 0.3), box(-m * 0.4, 2.16, -Z + 0.16, 1.5, 0.07, 0.3)), wood), ...shelfful(-m * 0.4 - 0.68, -m * 0.4 + 0.66, 1.79, -Z + 0.17, 40 + v), ...shelfful(-m * 0.4 - 0.68, -m * 0.4 + 0.66, 2.23, -Z + 0.17, 50 + v));
  out.push(part(at(loft([{ y: 0, rx: 1.35, rz: 0.95 }, { y: 0.025, rx: 1.3, rz: 0.9 }], { n: 14 }), 0.1, 0.085, 0.35), dye(['#6b3a36', '#4c5a50', '#6a5a38'][v]!)), part(join(...Array.from({ length: 7 }, (_, i) => xf(rock(r, 0.13 + r() * 0.05, { detail: 0, cuts: 0, squash: [0.7, 1.5, 0.7] }), { p: [-1.6 + i * 0.5, 2.36, 0.62 + (i % 2) * 0.06] }))), { c: (f) => (f.x > 0.4 ? '#b5743c' : '#6f7d3c'), v: 0.14, glow: 0.14, surf: 'leaf' }), part(tube([[-X, 2.52, 0.64], [0, 2.46, 0.64], [X, 2.52, 0.64]], [0.015, 0.015, 0.015], 4), { c: PAL.creamShade }));
  return out;
}

/** The Lark's Rest: a taproom that goes round two corners. */
export function innRoom(_v: number, d: Detail): Prop {
  const X0 = -5.86, X1 = 5.78, Z0 = -4.12, Z1 = 1.98, Zw = 3.96, Xw = -1.56, H = 4.5, P = plaster('#c2a878', H, 0.24), out: Prop = [];
  out.push(part(join(floor(X0, X1, Z0, Z1), floor(X0, Xw, Z1, Zw)), boards));
  // Back, left all the way into the wing, wing front, wing side, front beside the wing with the door in it, right.
  out.push(part(join(wall([X0, Z0], [X1, Z0], H), wall([X0, Zw], [X0, Z0], H), wall([Xw, Zw], [X0, Zw], H), wall([Xw, Z1], [Xw, Zw], H), wall([X1, Z1], [Xw, Z1], H, [X1 - 2.4, X1 - 0.6, 2.62]), wall([X1, Z0], [X1, Z1], H)), P));
  const wain: Paint = { c: '#5a4430', v: 0.07, top: 0.1, glow: 0.12, surf: 'timber' };
  out.push(part(join(...([[[X0, Z0 + 0.03], [X1, Z0 + 0.03]], [[X0 + 0.03, Zw], [X0 + 0.03, Z0]], [[Xw, Zw - 0.03], [X0, Zw - 0.03]], [[X1 - 0.03, Z0], [X1 - 0.03, Z1]]] as const).map(([a, b]) => wall(a, b, 1.15))), wain));
  // Ceiling, and what holds it: seen from below only.
  out.push(part(join(quad([X0, H, Z0], [X1, H, Z0], [X1, H, Z1], [X0, H, Z1]), quad([X0, H, Z1], [Xw, H, Z1], [Xw, H, Zw], [X0, H, Zw])), { c: '#7a6246', v: 0.05, top: 0, glow: 0.2, surf: 'timber' }));
  out.push(part(join(...[-4.4, -2.2, 2.2, 4.4].map((x) => box(x, H - 0.24, (Z0 + Z1) / 2, 0.2, 0.24, Z1 - Z0)), box(0, H - 0.4, (Z0 + Z1) / 2, 0.28, 0.4, Z1 - Z0), box((X0 + X1) / 2, H - 0.36, 0, X1 - X0, 0.28, 0.24), box((X0 + Xw) / 2, H - 0.36, Z1, Xw - X0, 0.36, 0.26), box(0, 0.05, 0, 0.34, H - 0.1, 0.34), ...[-1, 1].map((s) => xf(block(0.16, 1.3, 0.16), { p: [s * 0.44, H - 0.72, 0], r: [0, 0, s * -0.8] })), ...[[X0 + 0.1, Z0 + 0.1], [X1 - 0.1, Z0 + 0.1], [X1 - 0.1, Z1 - 0.1], [Xw - 0.1, Zw - 0.1], [X0 + 0.1, Zw - 0.1], [Xw, Z1]].map(([x, z]) => box(x!, 0, z!, 0.22, H, 0.22))), beam));
  out.push(...hearth(-5.42, -1.8, Math.PI / 2, 2.3, H - 0.1, d));
  // The bar, and everything Posy will not talk about on the wall behind it.
  out.push(part(join(box(3.5, 0.07, -1.75, 3.4, 1.0, 0.56), box(1.95, 0.07, -2.9, 0.5, 1.0, 1.7), box(3.42, 1.05, -1.72, 3.76, 0.1, 0.78), box(1.95, 1.05, -2.8, 0.72, 0.1, 2.0)), wood), part(join(...[0, 1, 2, 3].map((i) => box(2.35 + i * 0.8, 0.2, -1.46, 0.64, 0.72, 0.04))), beam));
  if (d) return out;
  out.push(part(join(...[1.35, 1.95, 2.55].map((y) => box(4.0, y, Z0 + 0.18, 3.2, 0.07, 0.34)), ...[2.42, 5.58].map((x) => box(x, 0.07, Z0 + 0.18, 0.09, 2.9, 0.36)), box(4.0, 0.07, Z0 + 0.42, 3.1, 0.34, 0.6)), wood), ...shelfful(2.55, 5.5, 1.42, Z0 + 0.2, 3), ...shelfful(2.55, 5.5, 2.02, Z0 + 0.2, 4), ...shelfful(2.55, 5.5, 2.62, Z0 + 0.2, 5), ...[2.85, 3.62, 4.39, 5.16].flatMap((x) => keg(x, 0.75, Z0 + 0.5, 0.95, true)));
  out.push(part(join(...[2.3, 2.62, 3.5, 4.6, 4.86].map((x, i) => mug(x, 1.15, -1.66 + (i % 2) * 0.16)), ...[-0.8, 0.1, 0.62].flatMap((q, i) => [mug(-3.75 + q, 0.87, 2.46 + (i % 2) * 0.2)]), mug(-2.5, 0.87, -1.0), mug(-2.94, 0.87, -1.36), mug(4.4, 0.87, 0.94), mug(4.72, 0.87, 0.6)), { c: (f) => (f.g % 3 ? '#8c8576' : '#a08a5c'), v: 0.08, top: 0.2, glow: 0.12, surf: 'metal' }));
  // Seats for thirty, taken by nobody until dusk.
  out.push(part(join(table(-3.75, 2.55, 2.7, 0.8), bench(-3.75, 1.92, 2.5), bench(-3.75, 3.2, 2.5), round(-2.7, -1.2, 0.74), stool(-3.6, -0.75), stool(-1.85, -0.75), stool(-2.6, -2.15), round(4.5, 0.75, 0.66), stool(3.7, 0.55), stool(4.75, -0.12), stool(2.7, -0.95), stool(3.55, -0.92), stool(4.4, -0.96), bench(5.42, 1.0, 1.5, Math.PI / 2)), wood));
  out.push(part(join(at(loft([{ y: 0, r: 0.1 }, { y: 0.06, r: 0.2 }, { y: 0.075, r: 0.17 }], { n: 9 }), -4.3, 0.87, 2.72), at(loft([{ y: 0, r: 0.1 }, { y: 0.06, r: 0.2 }, { y: 0.075, r: 0.17 }], { n: 9 }), -3.2, 0.87, 2.4), at(loft([{ y: 0, r: 0.2 }, { y: 0.03, r: 0.24 }], { n: 10 }), -2.7, 0.87, -1.15)), { c: '#7d5b3c', v: 0.08, glow: 0.14 }), part(at(rock(mulberry32(9), 0.17, { detail: 1, cuts: 0, squash: [1.5, 0.75, 0.9] }), -2.72, 0.99, -1.16), { c: '#b98244', v: 0.1, glow: 0.2, surf: 'none' }));
  // Stairs up to rooms that cost two silver, along the back wall.
  out.push(part(join(...Array.from({ length: 11 }, (_, i) => box(-0.35 - i * 0.29, 0.07 + i * 0.4, Z0 + 0.5, 0.32, 0.09, 0.86)), xf(block(4.9, 0.3, 0.09), { p: [-1.85, 2.0, Z0 + 0.95], r: [0, 0, -0.945] }), ...[0, 3, 6].map((i) => box(-0.35 - i * 0.29, 0.07 + i * 0.4, Z0 + 0.95, 0.09, 1.0, 0.09)), xf(block(3.6, 0.08, 0.1), { p: [-1.25, 2.28, Z0 + 0.95], r: [0, 0, -0.945] })), wood));
  // Windows, lamps, candles; the lark, carved by a guest who could not pay.
  out.push(...pane(X1 - 0.03, 1.95, -0.2, -Math.PI / 2), ...pane(X1 - 0.03, 1.95, -2.6, -Math.PI / 2), ...pane(4.6, 1.95, Z1 - 0.03, Math.PI), ...pane(-4.75, 1.95, Zw - 0.03, Math.PI), ...pane(-2.75, 1.95, Zw - 0.03, Math.PI), ...pane(X0 + 0.03, 1.95, 2.6, Math.PI / 2));
  out.push(...lamp(2.2, 3.2, -0.2, d), ...lamp(-2.2, 3.2, -0.9, d), ...lamp(-3.7, 3.2, 2.6, d), ...lamp(4.4, 3.2, -1.2, d), ...candle(-3.9, 0.87, 2.6, d), ...candle(-2.55, 0.87, -1.4, d), ...candle(4.55, 0.87, 0.6, d), ...candle(2.0, 1.15, -2.3, d));
  out.push(part(at(loft([{ y: 0, rx: 1.5, rz: 1.05 }, { y: 0.03, rx: 1.45, rz: 1.0 }], { n: 16 }), -4.0, 0.085, -1.0), dye('#6e3432')), part(xf(cloth({ w0: 1.15, w1: 1.0, len: 1.5, cols: 3, rows: 5, thick: 0.03 }), { p: [0.9, 3.95, Z0 + 0.12] }), dye('#7a3436')), part(join(xf(block(0.95, 0.1, 0.05), { p: [0.9, 3.1, Z0 + 0.2], r: [0, 0, 0.5] }), xf(block(0.6, 0.1, 0.05), { p: [0.72, 3.24, Z0 + 0.2], r: [0, 0, -0.5] })), { c: PAL.brass, v: 0.05, glow: 0.2 }));
  out.push(...keg(1.05, 0.49, Z0 + 0.45), ...keg(5.35, 0.49, -0.6, 0.9));
  return out;
}

/** The barn: a threshing floor, three stalls, and a loft one is not to jump from. */
export function barnRoom(_v: number, d: Detail): Prop {
  const X = 4.56, Z = 6.06, eave = 4.0, knee = 6.6, top = 8.8, K = 4.8 * 0.62, wallP: Paint = { c: '#7a5a42', v: 0.08, top: 0, fade: [0, 3, 0.7], glow: 0.16, surf: 'timber' }, r = mulberry32(71), out: Prop = [];
  out.push(part(quad([-X, 0.07, Z], [X, 0.07, Z], [X, 0.07, -Z], [-X, 0.07, -Z]), { c: '#a08455', v: 0.06, top: 0, glow: 0.14, surf: 'thatch' }));
  const gable = (z: number, s: number): Poly => { const p = [[-X, eave], [X, eave], [K, knee], [0, top], [-K, knee]].map(([x, y]): V3 => [x! * s, y!, z]); return { p: p.flat(), f: [0, 1, 2, 0, 2, 3, 0, 3, 4], g: [0, 0, 0] }; };
  out.push(part(join(wall([-X, -Z], [X, -Z], eave), wall([-X, Z], [-X, -Z], eave), wall([X, -Z], [X, Z], eave), wall([X, Z], [-X, Z], eave, [X - 1.75, X + 1.75, 3.35]), gable(-Z, 1), gable(Z, -1)), wallP));
  for (const s of [-1, 1]) { const q = (x0: number, y0: number, x1: number, y1: number): Poly => (s > 0 ? quad([x0, y0, -Z], [x0, y0, Z], [x1, y1, Z], [x1, y1, -Z]) : quad([-x0, y0, Z], [-x0, y0, -Z], [-x1, y1, -Z], [-x1, y1, Z])); out.push(part(join(q(X, eave, K, knee), q(K, knee, 0, top)), { c: '#66503a', v: 0.05, top: 0, glow: 0.12, surf: 'timber' })); }
  // Frames every three metres, and the loft on the two in the back.
  const frame = (z: number): Poly => join(...[-1, 1].flatMap((s) => [box(s * (X - 0.1), 0, z, 0.24, eave, 0.24), xf(block(0.2, 3.1, 0.22), { p: [s * (X + K) / 2 - s * 0.12, (eave + knee) / 2, z], r: [0, 0, s * 0.6] }), xf(block(0.2, 3.7, 0.2), { p: [s * K / 2, (knee + top) / 2 - 0.12, z], r: [0, 0, s * 0.93] })]), box(0, eave - 0.1, z, X * 2, 0.26, 0.24));
  out.push(part(join(...(d ? [0] : [-5.9, -2.9, 0, 3, 5.9]).map(frame), box(0, 0, 0, 0.32, eave, 0.32), box(0, 0, -2.9, 0.32, eave, 0.32)), beam), part(box(0, eave + 0.16, -4.45, X * 2, 0.12, 3.1), wood));
  const heap = (x: number, y: number, z: number, k: number, sq: V3): Poly => xf(rock(r, k, { detail: d ? 1 : 2, cuts: 0, rough: 0.16, squash: sq }), { p: [x, y, z] });
  out.push(part(join(heap(-2.2, eave + 0.7, -4.7, 1.5, [1.4, 0.7, 0.9]), heap(1.9, eave + 0.6, -4.8, 1.4, [1.5, 0.65, 0.9]), heap(3.3, 0.35, -4.7, 1.4, [1, 0.8, 1.05]), heap(-3.2, 0.3, -4.9, 1.25, [1.05, 0.7, 0.8])), hay));
  if (d) return out;
  const stall = (z: number): Poly => join(box(-3.4, 0.1, z, 2.35, 0.16, 0.08), box(-3.4, 0.5, z, 2.35, 0.16, 0.08), box(-3.4, 0.9, z, 2.35, 0.16, 0.08), box(-2.25, 0, z, 0.16, 1.45, 0.16));
  out.push(part(join(stall(-1.6), stall(1.4), stall(4.4), box(-4.2, 0.4, -0.1, 0.5, 0.35, 2.2), box(-4.2, 0.4, 2.9, 0.5, 0.35, 2.2)), wood), part(join(heap(-4.2, 0.72, -0.1, 0.5, [0.5, 0.4, 2]), heap(-3.3, 0.08, 0.2, 0.8, [1.2, 0.16, 1.4]), heap(-3.2, 0.08, 2.9, 0.8, [1.2, 0.16, 1.4]), ...Array.from({ length: 14 }, () => heap((r() - 0.5) * 6, 0.09, (r() - 0.3) * 9, 0.16 + r() * 0.2, [1.6, 0.25, 1]))), hay));
  // The good cart, sacks with nothing written on them, a ladder, tools that hang where they always hung.
  out.push(part(join(box(3.5, 0.62, 1.2, 1.5, 0.12, 2.9), ...[-1, 1].map((s) => box(3.5 + s * 0.74, 0.72, 1.2, 0.08, 0.5, 2.9)), box(3.5, 0.72, -0.2, 1.5, 0.5, 0.08), tube([[3.1, 0.66, 2.6], [3.0, 0.2, 4.3]], [0.05, 0.05], 5), tube([[3.9, 0.66, 2.6], [4.0, 0.2, 4.3]], [0.05, 0.05], 5)), wood), part(join(...[-1, 1].flatMap((s) => [0.5, 1.9].map((z) => xf(loft([{ y: -0.05, r: 0.56 }, { y: 0.05, r: 0.56 }], { n: 14 }), { r: [0, 0, Math.PI / 2], p: [3.5 + s * 0.9, 0.58, z] })))), beam), part(heap(3.5, 1.0, 1.0, 0.9, [0.75, 0.55, 1.4]), hay));
  const sack = (x: number, y: number, z: number): Poly => xf(rock(r, 0.4, { detail: 1, cuts: 0, rough: 0.05, squash: [0.9, 1.15, 0.75] }), { p: [x, y, z], r: [0, r() * 3, (r() - 0.5) * 0.3] });
  out.push(part(join(sack(4.1, 0.45, 4.6), sack(3.5, 0.45, 4.9), sack(3.9, 0.45, 5.3), sack(4.0, 1.1, 4.9), sack(2.9, 0.45, 5.3)), dye('#a59067')), part(join(...[-0.24, 0.24].map((x) => tube([[1.7 + x, 0.05, -2.2], [1.7 + x, 4.6, -3.1]], [0.05, 0.045], 5)), ...Array.from({ length: 11 }, (_, i) => box(1.7, 0.35 + i * 0.4, -2.26 - i * 0.078, 0.5, 0.05, 0.05))), wood));
  out.push(part(join(...[-1.6, -1.1, -0.6, 0.6].map((z, i) => join(tube([[X - 0.12, 0.8, z], [X - 0.12, 2.5, z]], [0.028, 0.026], 5), box(X - 0.14, 2.45, z, 0.05, 0.1, 0.34 + (i % 2) * 0.12)))), iron), ...lamp(0, 2.9, 0.34, d), ...lamp(0, 2.9, -3.2, d), ...pane(0, 5.6, Z - 0.02, Math.PI, 1.3, 1.3), ...keg(1.6, 0.49, -5.4), ...keg(0.9, 0.49, -5.5, 0.9));
  return out;
}
