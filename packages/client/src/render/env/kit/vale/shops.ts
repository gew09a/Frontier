import { MAGE, mulberry32 } from '@frontier/shared';
import { block, cloth, dome, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, carver, iron, lit, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { flames } from '../wreck.ts';
import { at, beam, bench, boards, box, candle, disc, dye, floor, GLOW, hay, hearth, keg, lamp, mug, pane, plaster, quad, round, sack, sheet, shelfful, slat, stool, table, wall, walls, wood } from './rooms.ts';

/**
 * Where people work: behind every door in a street somebody makes, sells, counts or keeps something. What stands where is
 * written in shared/vale/rooms.ts; keep the two together. The same rooms are used by every town of the continent.
 */
const TAU = Math.PI * 2;
const steel: Paint = { c: (f) => (f.g % 5 === 1 ? '#8f989c' : '#737c82'), v: 0.06, top: 0.24, glow: 0.12, surf: 'metal' };
const rug = (x: number, z: number, w: number, l: number, c: string, rim: string): Prop => [part(at(block(w, 0.02, l, { y0: 0 }), x, 0.085, z), dye(rim)), part(at(block(w - 0.24, 0.02, l - 0.24, { y0: 0 }), x, 0.1, z), dye(c))];
/** Boards overhead, seen from below only, and the beams they lie on. */
function ceiling(x: number, z0: number, z1: number, h: number, d: Detail, n = 3): Prop {
  const out: Prop = [part(quad([-x, h, z0], [x, h, z0], [x, h, z1], [-x, h, z1]), { c: '#7c5e3f', v: 0.05, top: 0, glow: 0.27, surf: 'timber' })];
  if (!d) out.push(part(join(...Array.from({ length: n }, (_, i) => box(-x + ((i + 0.5) * 2 * x) / n, h - 0.2, (z0 + z1) / 2, 0.18, 0.2, z1 - z0))), beam));
  return out;
}
/** Steps along a wall, up into a hole in the ceiling. Looks along +x, rising. */
function steps(x0: number, x1: number, z: number, h: number, dd: number, d: Detail): Prop {
  const n = 9, s = Math.sign(x1 - x0), w = Math.abs(x1 - x0) / n, out: Prop = [part(join(...Array.from({ length: n }, (_, i) => box(x0 + s * w * (i + 0.5), 0.07 + (h * i) / n, z, w * 1.12, 0.08 + (d ? 0.2 : 0), dd))), wood)];
  const run = Math.hypot(x1 - x0, h), a = Math.atan2(h, Math.abs(x1 - x0));
  out.push(part(join(...(d ? [1] : [-1, 1]).map((q) => xf(block(run, 0.26, 0.07), { p: [(x0 + x1) / 2, h / 2 + 0.02, z + (q * dd) / 2], r: [0, 0, s * a] }))), beam));
  if (!d) out.push(part(join(xf(block(run * 0.72, 0.07, 0.07), { p: [x0 + (x1 - x0) * 0.36, h * 0.36 + 0.95, z + dd / 2], r: [0, 0, s * a] }), ...[0.02, 0.36, 0.7].map((t) => box(x0 + (x1 - x0) * t, h * t, z + dd / 2, 0.08, 1.0, 0.08))), wood), part(at(quad([-0.75, 0, -dd / 2], [0.75, 0, -dd / 2], [0.75, 0, dd / 2], [-0.75, 0, dd / 2]), x1 - s * 0.6, h + 0.02, z), { c: '#1d1814', v: 0, top: 0, surf: 'none' }));
  return out;
}
const crate = (x: number, y: number, z: number, k: number, yaw: number): Prop => [part(at(block(0.8 * k, 0.72 * k, 0.8 * k, { y0: 0, bev: 0.02 }), x, y, z, yaw), wood), part(xf(join(...[0.04, 0.56].map((q) => block(0.84 * k, 0.1 * k, 0.84 * k, { y0: q * k }))), { p: [x, y, z], r: [0, yaw, 0] }), beam)];
const sacks = (seed: number, at3: readonly V3[], c = '#a59067'): Prop => { const r = mulberry32(seed); return [part(join(...at3.map(([x, y, z]) => sack(x, y - 0.36, z, 1, r() * 3, (r() - 0.5) * 0.22))), dye(c))]; };
const sword = (x: number, y: number, z: number, lean: number, k = 1): Poly[] => [xf(join(block(0.07, 0.95 * k, 0.02, { y0: 0, tx: 0.4 }), block(0.26, 0.05, 0.05, { y0: -0.03 })), { p: [x, y, z], r: [0, 0, lean] })];

/**
 * Behind the fronts of a street. `v` 0 weaves, 1 bakes, 2 mixes what cures and what does not. `fine`: whoever lives here
 * has somebody else do that, and a carpet.
 */
export function townRoom(v: number, d: Detail, fine = false): Prop {
  const X = 2.43, Z = 2.43, H = 2.88, m = v === 1 ? -1 : 1, door = fine ? (v === 1 ? 1.05 : -0.95) : v === 1 ? 1.1 : -0.95, out: Prop = [];
  out.push(part(floor(-X, X, -Z, Z), boards), ...walls(X, -Z, Z, H, [door, fine ? 1.5 : 1.36, fine ? 2.62 : 2.5], plaster(fine ? ['#c9b48c', '#b9a27c', '#bcb08a'][v]! : ['#ceb685', '#d6b98c', '#b9b489'][v]!, H)), ...ceiling(X, -Z, Z, H, d));
  out.push(...hearth(m * 2.06, -0.35, (-m * Math.PI) / 2, 1.45, H, d), ...steps(-m * 2.25, m * 0.85, -2.05, 2.7, 0.68, d));
  if (d) return out;
  const r = mulberry32(v * 7 + (fine ? 300 : 200)), wx = m * 1.75, wz = 1.95;
  out.push(...pane(-door * 1.21, 1.85, Z - 0.02, Math.PI, 0.72, 0.8), ...pane(-m * (X - 0.02), 1.8, 0.35, (m * Math.PI) / 2));
  if (fine) {
    // Panels up to the elbow, a carpet that was carried here over the mountains, and a clock face without hands.
    out.push(part(join(...([[[-X, -Z + 0.03], [X, -Z + 0.03]], [[-X + 0.03, Z], [-X + 0.03, -Z]], [[X - 0.03, -Z], [X - 0.03, Z]]] as const).map(([a, b]) => wall(a, b, 1.05))), { c: '#5d4430', v: 0.07, top: 0.1, glow: 0.14, surf: 'timber' }));
    out.push(...rug(0, 0.35, 2.5, 2.1, ['#7a3436', '#35585e', '#5d4a72'][v]!, '#b08d4c'), part(join(round(0, 0, 0.5), ...[[-0.86, 0.35], [0.62, 0.72], [0.2, -0.85]].map(([x, z]) => join(box(x!, 0.45, z!, 0.44, 0.07, 0.42), box(x! * 1.24, 0.45, z! * 1.2, 0.4, 0.62, 0.06, Math.atan2(x!, z!)), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(x! + a * 0.17, 0.07, z! + b * 0.16, 0.05, 0.4, 0.05)))))), wood));
    out.push(part(box(wx, 0.07, wz, 1.04, 0.95, 0.66), wood), part(join(...[0, 1, 2].map((i) => box(wx, 0.2 + i * 0.28, wz - 0.34, 0.9, 0.22, 0.03))), beam));
    // Whose portrait it is depends on whom one asks.
    out.push(part(at(sheet(0.86, 1.05), -m * (X - 0.05), 1.75, -0.95, (m * Math.PI) / 2), { c: '#b08d4c', v: 0.05, glow: 0.2, surf: 'metal' }), part(at(sheet(0.68, 0.87), -m * (X - 0.07), 1.75, -0.95, (m * Math.PI) / 2), { c: '#3a3230', v: 0.05, glow: 0.12, surf: 'none' }), part(join(at(disc(0.13, 10), -m * (X - 0.09), 1.9, -0.95, (m * Math.PI) / 2), at(sheet(0.4, 0.36), -m * (X - 0.09), 1.55, -0.95, (m * Math.PI) / 2)), { c: (f) => (f.y > 1.76 ? '#d0a884' : ['#7a3436', '#35585e', '#5d4a72'][v]!), v: 0.04, glow: 0.2, surf: 'none' }));
    if (v === 0) out.push(part(join(at(block(0.36, 0.02, 0.28), wx - 0.2, 1.04, wz, 0.2), at(block(0.3, 0.02, 0.24), wx + 0.24, 1.04, wz + 0.05, -0.3), at(block(0.28, 0.08, 0.36), wx + 0.3, 1.09, wz - 0.12, 0.4)), { c: (f) => (f.y > 1.06 ? '#6b3a36' : '#d8cfae'), v: 0.04, glow: 0.2, surf: 'none' }), ...candle(wx - 0.42, 1.02, wz + 0.1, d));
    else if (v === 1) out.push(part(join(...[-0.3, 0, 0.3].map((q) => at(loft([{ y: 0, r: 0.07 }, { y: 0.05, r: 0.02 }, { y: 0.14, r: 0.02 }, { y: 0.2, r: 0.08 }, { y: 0.27, r: 0.075 }], { n: 8 }), wx + q, 1.02, wz))), { ...brass, glow: 0.2 }), part(at(loft([{ y: 0, r: 0.09 }, { y: 0.12, r: 0.13 }, { y: 0.26, r: 0.05 }, { y: 0.34, r: 0.07 }], { n: 9 }), wx + 0.1, 1.02, wz - 0.2), { ...brass, glow: 0.2 }));
    else out.push(part(xf(rock(r, 0.22, { detail: 2, cuts: 0, rough: 0 }), { p: [wx, 1.36, wz] }), { c: (f) => (f.g % 5 < 2 ? '#7d8a4c' : '#476f84'), v: 0.06, glow: 0.18, surf: 'none' }), part(join(at(loft([{ y: 0, r: 0.13 }, { y: 0.04, r: 0.03 }, { y: 0.14, r: 0.02 }], { n: 8 }), wx, 1.02, wz)), { ...brass, glow: 0.2 }), ...shelfful(wx - 0.5, wx - 0.24, 1.02, wz, 31));
    out.push(...candle(0.05, 0.87, 0.05, d), part(join(mug(0.26, 0.87, 0.2), mug(-0.28, 0.87, 0.12), at(loft([{ y: 0, r: 0.1 }, { y: 0.06, r: 0.2 }, { y: 0.075, r: 0.17 }], { n: 9 }), 0, 0.87, -0.26)), { ...brass, glow: 0.16 }));
  } else {
    out.push(part(join(round(0, 0, 0.44), stool(-0.7, 0.4), stool(0.55, 0.66), box(wx, 0.92, wz, 1.1, 0.1, 0.7), ...[-0.48, 0.48].map((q) => box(wx + q, 0.07, wz, 0.1, 0.86, 0.6))), wood), ...candle(0.1, 0.87, -0.1, d), part(join(mug(-0.2, 0.87, 0.1), mug(0.2, 0.87, 0.18)), { c: '#94704c', v: 0.1, glow: 0.15 }));
    if (v === 0) {
      // A loom with a cloth on it that will be a flag, and wool in every colour that can be got out of an onion.
      const lx = -m * 1.95, lz = 1.0; out.push(part(join(...[-0.55, 0.55].map((q) => box(lx, 0.07, lz + q, 0.12, 1.75, 0.12)), box(lx, 1.62, lz, 0.1, 0.1, 1.2), box(lx + m * 0.05, 0.62, lz, 0.1, 0.1, 1.2)), wood), part(xf(cloth({ w0: 0.96, w1: 0.96, len: 0.95, cols: 4, rows: 3, thick: 0.02 }), { p: [lx + m * 0.04, 1.62, lz], r: [0, (m * Math.PI) / 2, 0] }), { c: (f) => (f.g % 4 < 2 ? '#8c3a35' : '#c9b27a'), v: 0.05, glow: 0.16, surf: 'cloth' }));
      out.push(part(join(...Array.from({ length: 8 }, (_, i) => xf(loft([{ y: -0.3, r: 0.1 }, { y: 0.3, r: 0.1 }], { n: 9 }), { p: [wx - 0.36 + (i % 4) * 0.24, 1.12 + Math.floor(i / 4) * 0.19, wz], r: [Math.PI / 2, 0, 0] }))), { c: (f) => ['#8c3a35', '#3f6f7c', '#c9a14c', '#6d7a42', '#d8cfae', '#6a4a72'][(Math.floor(f.x * 4.2 + 40) + Math.floor(f.y * 5)) % 6]!, v: 0.06, glow: 0.18, surf: 'cloth' }));
    } else if (v === 1) {
      out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(rock(r, 0.13, { detail: 1, cuts: 0, squash: [1.45, 0.75, 0.9] }), { p: [wx - 0.38 + (i % 4) * 0.25, 1.06 + (i > 6 ? 0.14 : 0), wz - 0.16 + Math.floor(i / 4) * 0.24], r: [0, r(), 0] }))), { c: (f) => (f.ny > 0.4 ? '#c08a4a' : '#a06c38'), v: 0.1, glow: 0.2, surf: 'none' }), ...sacks(4, [[-m * 2.0, 0.4, 1.5], [-m * 2.05, 0.4, 0.95], [-m * 2.0, 1.0, 1.25]], '#cbbd96'));
      out.push(part(join(tube([[m * 1.55, 0.1, 0.75], [m * 1.95, 1.9, 0.72]], [0.03, 0.03], 5), xf(block(0.3, 0.42, 0.03), { p: [m * 1.99, 2.06, 0.72], r: [0, 0, -m * 0.2] })), wood));
    } else {
      out.push(...shelfful(wx - 0.5, wx + 0.5, 1.02, wz + 0.16, 12), part(at(loft([{ y: 0, r: 0.1 }, { y: 0.05, r: 0.06 }, { y: 0.1, r: 0.14 }, { y: 0.24, r: 0.17 }], { n: 9 }), wx - 0.1, 1.02, wz - 0.16), { ...brass, glow: 0.16 }), part(box(-m * 2.2, 1.35, 1.2, 0.3, 0.06, 1.5), wood), part(box(-m * 2.2, 1.85, 1.2, 0.3, 0.06, 1.5), wood));
      for (const y of [1.41, 1.91]) out.push(...shelfful(-0.68, 0.68, 0, 0, 60 + y * 10).map((q) => part(xf(q.poly, { p: [-m * 2.2, y, 1.2], r: [0, Math.PI / 2, 0] }), q.paint)));
      out.push(part(join(...Array.from({ length: 11 }, (_, i) => xf(rock(r, 0.12 + r() * 0.05, { detail: 0, cuts: 0, squash: [0.7, 1.7, 0.7] }), { p: [-1.9 + i * 0.38, H - 0.42, 0.95 + (i % 2) * 0.12] }))), { c: (f) => (Math.floor(f.x * 2.6 + 30) % 3 ? '#6f7d3c' : '#9a7a9c'), v: 0.14, glow: 0.16, surf: 'leaf' }));
    }
  }
  out.push(...lamp(-m * 0.3, H - 0.62, 0.7, d));
  return out;
}

/** The forge. Iron that is, iron that was, and iron that is not sure yet. */
export function forgeRoom(_v: number, d: Detail): Prop {
  const X = 3.04, Z0 = -2.42, H = 3.0, S: Paint = { ...stone(3), glow: 0.16 }, out: Prop = [];
  out.push(part(quad([-X, 0.07, 2.45], [X, 0.07, 2.45], [X, 0.07, Z0], [-X, 0.07, Z0]), { c: '#5d554b', v: 0.08, top: 0, glow: 0.12, surf: 'stone' }), part(join(wall([-X, Z0], [X, Z0], H), wall([-X, 0.2], [-X, Z0], H), wall([X, Z0], [X, 0.2], H)), S));
  out.push(part(join(quad([-X, 3.05, Z0], [X, 3.05, Z0], [X, 4.75, 0], [-X, 4.75, 0]), quad([X, 3.05, 2.55], [-X, 3.05, 2.55], [-X, 4.75, 0], [X, 4.75, 0])), { c: '#5b4632', v: 0.06, top: 0, glow: 0.16, surf: 'timber' }), part(join(...[-3, 3].map((x) => box(x, 0, 2.3, 0.3, 3, 0.3)), ...[-3, 0, 3].map((x) => box(x, 2.92, 0, 0.2, 0.22, 4.8)), box(0, 2.9, 2.3, 6.3, 0.24, 0.26)), beam));
  out.push(part(join(at(block(1.7, 1.3, 1.2, { y0: 0, bev: 0.06 }), 1.7, 0.05, 0.5), at(block(1.3, 3.0, 1.2, { y0: 0 }), 1.7, 0, -0.95), at(block(1.75, 0.95, 1.3, { y0: 0, tx: 0.7, tz: 0.4 }), 1.7, 2.25, 0.1)), stone(2.6)), part(xf(block(1.2, 0.2, 0.75), { p: [1.7, 1.37, 0.5] }), { c: PAL.ember, glow: 1, v: 0.12 }), ...flames([1.6, 1.4, 0.45], 0.42, 5, d), ...flames([1.95, 1.4, 0.6], 0.3, 9, d));
  out.push(part(join(at(loft([{ y: 0, r: 0.33 }, { y: 0.5, r: 0.3 }], { n: 9 }), 0, 0.05, 0)), timber), part(at(join(block(0.3, 0.2, 0.26, { y0: 0.5 }), xf(block(0.86, 0.2, 0.3, { bev: 0.04, tx: 1.1 }), { p: [0.04, 0.8, 0] })), 0, 0.05, 0, 0.3), iron));
  if (d) return out;
  const r = mulberry32(51);
  out.push(part(xf(block(0.1, 0.03, 0.5), { p: [0.05, 0.98, 0.04], r: [0, 0.8, 0] }), { c: '#ff8a3a', glow: 1, v: 0, surf: 'none' }), part(join(xf(block(0.12, 0.14, 0.26), { p: [-0.42, 0.98, 0.02], r: [0, 0.4, 0] }), tube([[-0.42, 0.98, 0.02], [-0.72, 0.94, 0.32]], [0.022, 0.026], 5)), iron));
  out.push(...keg(-2.35, 0.49, 0.75, 1.02), part(at(loft([{ y: 0, r: 0.27 }, { y: 0.02, r: 0.27 }], { n: 11 }), -2.35, 0.88, 0.75), { c: '#3d5860', v: 0.04, top: 0.3, glow: 0.14, surf: 'none' }));
  // Bellows as large as a calf, a bench, and everything on the wall that has ever been asked for twice.
  out.push(part(xf(loft([{ y: -0.7, rx: 0.08, rz: 0.06 }, { y: -0.4, rx: 0.34, rz: 0.2 }, { y: 0.4, rx: 0.46, rz: 0.3 }, { y: 0.6, rx: 0.3, rz: 0.26 }], { n: 9 }), { p: [0.45, 1.25, -1.35], r: [0, 0.5, -Math.PI / 2] }), { c: '#6b4a34', v: 0.08, glow: 0.12, surf: 'cloth' }), part(join(box(0.2, 0.05, -1.55, 0.1, 1.1, 0.1), box(0.75, 0.05, -1.2, 0.1, 1.1, 0.1), box(-1.5, 0.86, -1.9, 1.95, 0.1, 0.72), ...[-2.35, -0.65].map((x) => box(x, 0.05, -1.9, 0.12, 0.84, 0.6))), wood));
  out.push(part(join(...[-2.2, -1.75, -1.3, -0.85, -0.4].flatMap((x, i) => sword(x, 1.5, Z0 + 0.08, Math.PI + (i % 2 ? 0.08 : -0.05), 0.72 + (i % 3) * 0.14).map((p) => xf(p, { p: [0, 0.95, 0] }))), ...Array.from({ length: 5 }, (_, i) => xf(loft([{ y: -0.02, r: 0.13 }, { y: 0.02, r: 0.13 }], { n: 10, arc: [0.6, 5.7], thick: 0.035 }), { p: [-X + 0.08, 1.55 + (i % 2) * 0.3, -1.95 + i * 0.36], r: [0, 0, Math.PI / 2] })), ...[-2.1, -1.6, -1.0].map((x, i) => at(block(0.3, 0.05, 0.12 + i * 0.05), x, 0.98, -1.85, i))), steel), part(box(-1.3, 2.42, Z0 + 0.06, 2.3, 0.1, 0.08), beam));
  out.push(part(join(...Array.from({ length: 22 }, () => xf(rock(r, 0.09 + r() * 0.09, { detail: 0, cuts: 3 }), { p: [2.55 + (r() - 0.5) * 0.7, 0.1 + r() * 0.16, 1.55 + (r() - 0.5) * 0.8] }))), { c: '#26211f', v: 0.1, top: 0.2, surf: 'stone' }), part(join(...[0, 1, 2, 3].map((i) => tube([[-2.86, 0.08, -0.95 + i * 0.27], [-2.72, 1.9 - i * 0.12, -0.95 + i * 0.27]], [0.03, 0.022], 5))), iron), ...lamp(-1.6, 2.4, 0.9, d));
  return out;
}

/** Everything one forgot at home. The good candles are on the top shelf, and she knows that you looked. */
export function shopRoom(_v: number, d: Detail): Prop {
  const X = 3.9, Z0 = -2.78, Z1 = 1.78, H = 2.75, out: Prop = [part(floor(-X, X, Z0, Z1), boards), ...walls(X, Z0, Z1, H, [2.5, 1.36, 2.5], plaster('#cdb484', H)), ...ceiling(X, Z0, Z1, H, d, 5)];
  out.push(part(join(box(0, 0.07, 0, 2.6, 0.95, 0.52), box(0, 1.0, 0, 2.8, 0.09, 0.7)), wood), part(join(...[-3, -2, -1, 0, 1, 2, 3].flatMap(() => []), ...[0.5, 1.05, 1.6, 2.15].map((y) => box(-0.4, y, Z0 + 0.2, 6, 0.07, 0.36)), ...[-3.36, -1.4, 0.6, 2.56].map((x) => box(x, 0.07, Z0 + 0.2, 0.08, 2.35, 0.38))), beam));
  if (d) return out;
  for (const [i, y] of [0.57, 1.12, 1.67, 2.22].entries()) for (const [k, x] of [-3.26, -1.3, 0.7].entries()) out.push(...shelfful(x, x + 1.76, y, Z0 + 0.22, 90 + i * 7 + k));
  out.push(...pane(-1.35, 1.6, Z1 - 0.02, Math.PI, 3.3, 1.2), ...pane(X - 0.02, 1.75, -0.4, -Math.PI / 2), ...pane(-X + 0.02, 1.75, -0.4, Math.PI / 2));
  // Scales on the counter, a jar nobody is to touch, coins she has counted twice.
  out.push(part(join(at(loft([{ y: 0, r: 0.1 }, { y: 0.03, r: 0.03 }, { y: 0.42, r: 0.02 }], { n: 7 }), -0.6, 1.09, 0), xf(block(0.5, 0.025, 0.025), { p: [-0.6, 1.5, 0], r: [0, 0, 0.08] }), ...[-0.24, 0.24].map((q) => at(loft([{ y: 0, r: 0.04 }, { y: 0.03, r: 0.1 }], { n: 8 }), -0.6 + q, 1.24 + q * 0.08, 0)), ...Array.from({ length: 7 }, (_, i) => at(loft([{ y: 0, r: 0.03 }, { y: 0.012, r: 0.03 }], { n: 6 }), 0.1 + (i % 4) * 0.07, 1.09 + (i > 3 ? 0.012 : 0), -0.1 + (i % 2) * 0.07))), { ...brass, glow: 0.2 }), ...shelfful(0.62, 1.15, 1.09, 0.05, 21), ...candle(1.2, 1.09, -0.12, d));
  out.push(...keg(3.45, 0.49, -2.2), ...keg(3.45, 0.49, -1.45), ...sacks(9, [[-3.45, 0.42, 0.3], [-3.4, 0.42, 1.05], [-3.45, 1.02, 0.7]]), ...crate(-2.6, 0.07, 1.3, 0.72, 0.2));
  // Things that hang: pans, onions, rope, a cage with nobody in it.
  const r = mulberry32(17); out.push(part(join(...[-2.4, -1.9, -1.4].map((x, i) => join(at(loft([{ y: 0, r: 0.13 + i * 0.02 }, { y: 0.07, r: 0.16 + i * 0.02 }], { n: 10 }), x, 2.06, -0.5), tube([[x, 2.1, -0.5], [x, 2.56, -0.5]], [0.012, 0.012], 4)))), iron), part(join(...Array.from({ length: 9 }, (_, i) => xf(rock(r, 0.075, { detail: 0, cuts: 0 }), { p: [0.4 + (i % 3) * 0.12, 2.12 + Math.floor(i / 3) * 0.13, -0.5] }))), { c: '#b5743c', v: 0.12, glow: 0.16, surf: 'none' }), part(join(...[1.5, 1.75].map((x) => xf(loft([{ y: -0.05, r: 0.2 }, { y: 0.05, r: 0.2 }], { n: 10, arc: [0.01, 6.27], thick: 0.06 }), { p: [x, 2.2, -0.5], r: [Math.PI / 2, 0, 0] }))), { c: '#a58f66', v: 0.06, glow: 0.14, surf: 'cloth' }), ...lamp(-0.2, 2.2, 0.9, d), ...lamp(2.6, 2.2, -0.8, d), ...rug(2.5, 0.7, 1.1, 1.5, '#6b5a3a', '#4c4030'));
  return out;
}

/** Somebody has polished all of this for an army that was one man short. */
export function armouryRoom(_v: number, d: Detail): Prop {
  const X = 3.05, Z0 = -2.42, Z1 = 1.42, H = 3.45, S: Paint = { ...stone(3.4, '#8c8474', '#6a6256'), glow: 0.22 }, out: Prop = [part(quad([-X, 0.07, Z1], [X, 0.07, Z1], [X, 0.07, Z0], [-X, 0.07, Z0]), { c: '#75695a', v: 0.06, top: 0, glow: 0.16, surf: 'brick' }), ...walls(X, Z0, Z1, H, [1.1, 1.45, 2.5], S), ...ceiling(X, Z0, Z1, H, d, 4)];
  const suit = (x: number, z: number, yaw: number, k: number, plume: string): Prop => [part(at(join(box(0, 0, 0, 0.5, 0.07, 0.36), box(0, 0, 0, 0.08, 1.3, 0.08)), x, 0.07, z, yaw), wood), part(xf(join(loft([{ y: 0.62, rx: 0.24, rz: 0.2 }, { y: 0.95, rx: 0.25, rz: 0.18 }, { y: 1.35, rx: 0.33, rz: 0.22 }, { y: 1.5, r: 0.12 }], { n: 10 }), loft([{ y: 1.52, r: 0.14 }, { y: 1.72, r: 0.16 }, { y: 1.9, r: 0.05 }], { n: 9 }), ...[-1, 1].map((q) => xf(rock(mulberry32(4), 0.16, { detail: 1, cuts: 0 }), { p: [q * 0.38, 1.36, 0] })), ...[-1, 1].map((q) => tube([[q * 0.42, 1.28, 0], [q * 0.46, 0.8, 0.06]], [0.08, 0.06], 6))), { p: [x, 0.05, z], r: [0, yaw, 0], s: k }), steel), part(xf(join(block(0.05, 0.22, 0.3, { y0: 1.88 }), block(0.2, 0.03, 0.02)), { p: [x, 0.05, z], r: [0, yaw, 0], s: k }), dye(plume))];
  out.push(...suit(-2.6, -0.75, Math.PI / 2, 1, '#8c3a35'), ...suit(-2.6, 0.45, Math.PI / 2, 0.94, '#35585e'), part(join(box(0, 0.86, 0, 1.4, 0.1, 0.74), ...[-0.58, 0.58].map((x) => box(x, 0.07, 0, 0.12, 0.8, 0.62))), wood));
  if (d) return out;
  out.push(part(join(box(-1.0, 0.5, Z0 + 0.14, 3.3, 0.1, 0.24), box(-1.0, 1.7, Z0 + 0.1, 3.3, 0.1, 0.12)), wood), part(join(...Array.from({ length: 9 }, (_, i) => (i % 3 === 2 ? xf(join(tube([[0, 0, 0], [0, 1.7, 0]], [0.03, 0.026], 5), xf(block(0.34, 0.3, 0.03, { tx: 0.5 }), { p: [0.1, 1.55, 0] })), { p: [-2.4 + i * 0.35, 0.6, Z0 + 0.16], r: [-0.03, 0, 0] }) : xf(join(...sword(0, 0, 0, 0, 1.05), box(0, -0.24, 0, 0.05, 0.22, 0.05)), { p: [-2.4 + i * 0.35, 0.86, Z0 + 0.16], r: [-0.03, 0, 0] })))), steel));
  for (const [x, y, c] of [[0.95, 2.45, '#7a3a34'], [1.9, 2.55, '#3f5f6a'], [2.7, 2.35, '#8a7238']] as const) out.push(part(at(disc(0.38), x, y, Z0 + 0.02), { c: (f) => (f.g % 2 ? c : '#b59c62'), v: 0.07, top: 0, glow: 0.18, surf: 'timber' }), part(at(disc(0.1, 8), x, y, Z0 + 0.06), steel));
  // On the table: gloves, a helmet somebody is halfway through, and the hammer. In the corner arrows by the barrel.
  out.push(part(join(at(loft([{ y: 0, r: 0.16 }, { y: 0.14, r: 0.17 }, { y: 0.28, r: 0.08 }, { y: 0.31, r: 0.01 }], { n: 10 }), -0.3, 0.96, 0.02), at(block(0.13, 0.06, 0.26), 0.18, 0.98, 0.1, 0.4), at(block(0.13, 0.06, 0.26), 0.38, 0.98, 0.02, -0.2), xf(block(0.1, 0.1, 0.2), { p: [0.5, 1.02, -0.2], r: [0, 0.5, 0] })), steel), ...candle(0.05, 0.96, -0.2, d), ...keg(2.45, 0.49, -1.95), part(join(...Array.from({ length: 14 }, (_, i) => tube([[2.45 + Math.sin(i * 2.4) * 0.15, 0.3, -1.95 + Math.cos(i * 2.4) * 0.15], [2.45 + Math.sin(i * 2.4) * 0.24, 1.35 + (i % 3) * 0.05, -1.95 + Math.cos(i * 2.4) * 0.24]], [0.012, 0.012], 3))), wood), part(join(...Array.from({ length: 14 }, (_, i) => at(block(0.06, 0.15, 0.06), 2.45 + Math.sin(i * 2.4) * 0.24, 1.33 + (i % 3) * 0.05, -1.95 + Math.cos(i * 2.4) * 0.24, i))), dye('#cfc6a6')), ...crate(2.0, 0.07, -1.2, 0.62, 0.3));
  out.push(...pane(-2.2, 1.95, Z1 - 0.02, Math.PI, 0.4, 0.95), ...pane(-1.1, 1.95, Z1 - 0.02, Math.PI, 0.4, 0.95), ...lamp(-0.6, 2.75, 0.4, d), ...lamp(1.6, 2.75, -0.8, d), ...rug(1.1, 0.4, 1.2, 1.7, '#6e3432', '#4a2a28'));
  return out;
}

/** Where it is decided. The chair at the end is for whoever has to say so. */
export function guildRoom(v: number, d: Detail): Prop {
  const X = 4.72, Z = 3.72, H = 5.4, tone = v ? '#35585e' : '#7a3436', out: Prop = [part(floor(-X, X, -Z, Z), boards), ...walls(X, -Z, Z, H, [0, 2.06, 2.75], plaster('#cdb88c', H)), ...ceiling(X, -Z, Z, H, d, 5)];
  out.push(...hearth(-4.32, -1.6, Math.PI / 2, 2.0, H, d), part(join(...[-1, 1].flatMap((x) => [-2.0, 1.9].map((z) => join(box(x * 2.9, 0, z, 0.34, H, 0.34), ...[-1, 1].map((q) => xf(block(0.16, 1.3, 0.16), { p: [x * 2.9 + q * 0.42, H - 0.72, z], r: [0, 0, q * -0.8] })))))), beam));
  out.push(part(join(box(0, 0.05, -3.1, 3.4, 0.22, 1.2), table(0, 0, 1.24, 3.1)), wood));
  if (d) return out;
  out.push(part(join(...([[[-X, -Z + 0.03], [X, -Z + 0.03]], [[-X + 0.03, Z], [-X + 0.03, -Z]], [[X - 0.03, -Z], [X - 0.03, Z]]] as const).map(([a, b]) => wall(a, b, 1.35))), { c: '#5d4430', v: 0.07, top: 0.1, glow: 0.14, surf: 'timber' }), ...rug(0, 2.6, 1.9, 2.0, tone, '#b08d4c'));
  // The high seat, its banners, and benches for those who will not like it.
  out.push(part(join(box(0, 0.27, -3.2, 0.95, 0.42, 0.7), box(0, 0.27, -3.5, 1.05, 2.1, 0.12), ...[-0.48, 0.48].map((x) => box(x, 0.27, -3.2, 0.1, 0.72, 0.7)), ...[-1.05, 1.05].flatMap((x) => [bench(x, 0, 2.7, Math.PI / 2)])), wood), part(xf(dome([[-0.3, -0.42], [0.3, -0.42], [0.42, 0.2], [0, 0.45], [-0.42, 0.2]], [{ s: 0.8, z: 0 }, { s: 0.7, z: 0.06 }], 0.02), { p: [0, 1.95, -3.42] }), { ...brass, glow: 0.24 }));
  for (const x of [-2.0, 2.0]) out.push(part(xf(cloth({ w0: 1.0, w1: 0.94, len: 2.7, cols: 3, rows: 5, thick: 0.03, hem: (u) => 0.3 * (1 - Math.abs(u)) }), { p: [x, 4.85, -Z + 0.14] }), { c: (f) => (f.y > 4.4 ? '#b08d4c' : tone), v: 0.05, glow: 0.18, surf: 'cloth' }));
  // The table: the vale on a skin, stones for what has been seen where, and the minutes.
  out.push(part(at(block(0.95, 0.015, 1.5), 0, 0.885, -0.35, 0.05), { c: (f) => (f.ny > 0.5 ? '#cdb98a' : '#a58f66'), v: 0.06, glow: 0.22, surf: 'cloth' }), part(join(...Array.from({ length: 9 }, (_, i) => at(loft([{ y: 0, r: 0.035 }, { y: 0.06, r: 0.02 }, { y: 0.09, r: 0.026 }], { n: 6 }), Math.sin(i * 2.2) * 0.34, 0.895, -0.35 + Math.cos(i * 1.7) * 0.58))), { c: (f) => (f.x > 0.05 ? '#8c3a35' : '#3d4a52'), v: 0.05, glow: 0.18, surf: 'none' }), part(join(at(block(0.32, 0.05, 0.44), 0.1, 0.9, 0.9, 0.2), at(block(0.26, 0.08, 0.36), -0.36, 0.91, 1.15, -0.4)), dye('#6b3a36')), part(join(mug(0.42, 0.87, 0.62), mug(-0.44, 0.87, 0.5), mug(0.4, 0.87, -1.25)), { ...brass, glow: 0.16 }), ...candle(-0.3, 0.87, 0.75, d), ...candle(0.42, 0.87, -0.7, d), ...candle(0.1, 0.87, -1.35, d));
  // Shelves of what was agreed, the long side of the room.
  out.push(part(join(box(4.42, 0.07, 0.4, 0.5, 1.0, 3.8), ...[1.55, 2.1, 2.65].map((y) => box(4.52, y, 0.4, 0.34, 0.07, 3.8)), ...[-1.5, 0.4, 2.3].map((z) => box(4.52, 1.07, z, 0.34, 2.1, 0.08))), wood));
  const r = mulberry32(v + 611), books: Poly[] = []; if (carver.told) for (const y of [1.07, 1.62, 2.17]) for (let i = 0; i < 4; i++) out.push(...carver.told({ what: 'part', name: 'books', to: [0.88, 0.36, 0.24], c: ['#8a5a4c', '#5f7a72', '#9a8258'][(i + Math.round(y * 3)) % 3]! }, [4.52, y + 0.18, -0.96 + i * 0.9], -Math.PI / 2)); else for (const y of [1.07, 1.62, 2.17]) for (let z = -1.4; z < 2.2; z += 0.09 + r() * 0.07) if (r() < 0.86) books.push(box(4.52, y, z, 0.24, 0.28 + r() * 0.14, 0.075)); out.push(part(join(...books), { c: (f) => ['#6b3a36', '#3f5a52', '#7a6238', '#41465c', '#8a7a5a'][Math.abs(Math.floor(f.z * 11.3)) % 5]!, v: 0.08, glow: 0.2, surf: 'none' }));
  out.push(...pane(-3.4, 1.95, Z - 0.02, Math.PI), ...pane(3.4, 1.95, Z - 0.02, Math.PI), ...[-3.4, -1.2, 1.2, 3.4].flatMap((x) => pane(x, 4.35, Z - 0.02, Math.PI)), ...pane(-X + 0.02, 4.3, 1.9, Math.PI / 2), ...pane(X - 0.02, 4.3, -2, -Math.PI / 2));
  // A wheel of candles over the table.
  const w = Array.from({ length: 13 }, (_, i): V3 => [Math.sin((i / 12) * TAU) * 1.05, 0, Math.cos((i / 12) * TAU) * 1.05]); out.push(part(xf(join(tube(w, w.map(() => 0.05), 5), ...[0, 1.571].map((a) => xf(block(2.1, 0.07, 0.08), { r: [0, a, 0] })), tube([[0, 0, 0], [0, 1.7, 0]], [0.025, 0.025], 4)), { p: [0, 3.65, 0] }), iron), ...Array.from({ length: 8 }, (_, i) => candle(Math.sin((i / 8) * TAU) * 1.05, 3.7, Math.cos((i / 8) * TAU) * 1.05, d)).flat());
  return out;
}

/** Shelves, sacks and a hoist. `big`: a trading house has the same, and more of it. */
export function storeRoom(big: boolean, d: Detail, /** With a loom and a workbench in it: crafts/stations.ts. */ work = false): Prop {
  const X = big ? 4.72 : 3.14, Z = big ? 3.72 : 2.55, H = big ? 4.8 : 2.95, out: Prop = [part(floor(-X, X, -Z, Z), boards), ...walls(X, -Z, Z, H, big ? [0, 2.96, 3.05] : [0, 2.36, 2.75], { c: '#8b6c4c', v: 0.07, top: 0, fade: [0, H * 0.7, 0.72], glow: 0.26, surf: 'timber' }), ...ceiling(X, -Z, Z, H, d, big ? 5 : 3)];
  out.push(part(join(box(0, 0, 0, 0.3, H, 0.3), ...[-1, 1].map((s) => xf(block(0.15, 1.2, 0.15), { p: [s * 0.4, H - 0.6, 0], r: [0, 0, s * -0.8] }))), beam));
  if (big) {
    out.push(...[[-3.9, 0.07, -2.7, 1.25, 0.1], [-2.95, 0.07, -2.75, 1.05, -0.2], [-3.9, 0.07, -1.35, 1.2, 0.05], [-3.8, 0.97, -2.6, 1.0, 0.3], [-3.0, 0.07, -1.5, 0.9, 0.5], [-3.9, 0.94, -1.3, 0.85, -0.2], [3.2, 0.07, -2.9, 1.2, 0.1], [4.1, 0.07, -2.8, 1.15, -0.1], [3.7, 0.07, -1.7, 1.25, 0.2], [3.65, 0.93, -2.7, 1.1, 0.4], [3.6, 1.72, -2.7, 0.8, 0], [4.0, 0.97, -1.6, 0.8, 0.6]].flatMap(([x, y, z, k, a]) => crate(x!, y!, z!, k!, a!)));
    if (d) return out;
    out.push(...[-0.7, 0.0, 0.7, 1.4].flatMap((x) => keg(x, 0.5, -3.15, 1.05)), ...[-0.35, 0.35, 1.05].flatMap((x) => keg(x, 1.0, -3.1, 0.95, true)), ...sacks(33, [[3.9, 0.42, 0.5], [3.95, 0.42, 1.2], [3.9, 0.42, 1.95], [3.95, 1.05, 0.85], [3.9, 1.05, 1.6], [-3.95, 0.42, 1.4], [-3.9, 0.42, 2.1], [-3.95, 1.02, 1.75]]));
    // The hatch to the floor above, and a bale on its way up that has been on its way since Tuesday.
    out.push(part(at(quad([-0.9, 0, -0.9], [0.9, 0, -0.9], [0.9, 0, 0.9], [-0.9, 0, 0.9]), 1.7, H - 0.03, 0.8), { c: '#1d1814', v: 0, top: 0, surf: 'none' }), part(tube([[1.7, H, 0.8], [1.7, 2.9, 0.8]], [0.03, 0.03], 5), { c: '#b8a67c', glow: 0.14 }), part(at(block(0.95, 0.75, 0.7, { bev: 0.08 }), 1.7, 2.5, 0.8, 0.4), dye('#8d6a42')), part(xf(join(block(0.99, 0.08, 0.74), block(0.08, 0.79, 0.74)), { p: [1.7, 2.5, 0.8], r: [0, 0.4, 0] }), { c: '#b8a67c', glow: 0.14 }));
    out.push(...pane(-3.6, 1.9, Z - 0.02, Math.PI), ...pane(3.6, 1.9, Z - 0.02, Math.PI), ...pane(-3.6, 4.1, Z - 0.02, Math.PI), ...pane(3.6, 4.1, Z - 0.02, Math.PI), ...lamp(-1.6, 3.5, 0.6, d), ...lamp(1.6, 3.5, -1.4, d), ...lamp(0.5, 3.2, 2.0, d));
    return out;
  }
  out.push(part(join(...[0.5, 1.15, 1.8].map((y) => box(0.7, y, -Z + 0.3, 3.0, 0.08, 0.6)), ...[-0.78, 2.18].map((x) => box(x, 0, -Z + 0.3, 0.1, 2.2, 0.6))), wood), ...crate(-2.45, 0.07, -1.95, 1.1, 0.1), ...crate(-2.45, 0.07, -1.0, 1.05, -0.1), ...crate(-2.4, 0.87, -1.6, 0.95, 0.3));
  if (d) return out;
  const r = mulberry32(12); out.push(...shelfful(-0.7, 2.1, 1.23, -Z + 0.3, 71), ...shelfful(-0.7, 2.1, 1.88, -Z + 0.3, 72), part(join(...[-0.3, 0.45, 1.2, 1.85].map((x) => at(block(0.5, 0.34, 0.42, { y0: 0, bev: 0.02 }), x, 0.58, -Z + 0.3, (r() - 0.5) * 0.2))), beam));
  // The book in which it says whose is what, on a barrel.
  out.push(...keg(-1.0, 0.49, 1.6, 0.96), part(join(at(block(0.27, 0.03, 0.4), -1.14, 0.93, 1.6, 0.2), at(block(0.27, 0.03, 0.4), -0.87, 0.93, 1.55, 0.2)), { c: '#d8cfae', v: 0.03, glow: 0.22, surf: 'none' }), ...candle(-1.05, 0.93, 1.35, d));
  if (work) {
    // On the right a workbench, with a stave in the vice and what has come off it. Whoever needs one uses it, and sweeps up.
    out.push(part(join(box(2.55, 0.8, 0.9, 0.8, 0.12, 2.3), ...[-0.95, 0.95].flatMap((z) => [-0.3, 0.3].map((x) => box(2.55 + x, 0.07, 0.9 + z, 0.12, 0.74, 0.12))), box(2.55, 0.3, 0.9, 0.6, 0.06, 1.9), box(2.18, 0.72, 0.3, 0.1, 0.34, 0.3)), wood), part(join(tube([[2.35, 0.99, 0.1], [2.42, 0.99, 1.7]], [0.035, 0.025], 6), ...Array.from({ length: 9 }, () => at(block(0.05 + r() * 0.06, 0.012, 0.12), 2.1 + r() * 0.7, r() < 0.4 ? 0.93 : 0.08, 0.1 + r() * 1.7, r() * 3))), { c: '#d9b983', v: 0.1, glow: 0.18, surf: 'timber' }), part(join(at(block(0.4, 0.03, 0.05), 2.7, 0.94, 1.45, 0.4), at(block(0.14, 0.09, 0.3), 2.72, 0.96, 0.75, -0.3)), iron));
    // On the left a loom. Whose turn it is on it is in the book as well.
    out.push(part(join(...[-0.68, 0.68].map((q) => box(-2.6, 0.07, 1.15 + q, 0.12, 1.75, 0.12)), box(-2.6, 1.62, 1.15, 0.1, 0.1, 1.46), box(-2.52, 0.62, 1.15, 0.1, 0.1, 1.46), box(-2.24, 0.4, 1.15, 0.24, 0.06, 0.9)), wood), part(xf(cloth({ w0: 1.2, w1: 1.2, len: 0.95, cols: 5, rows: 3, thick: 0.02 }), { p: [-2.55, 1.62, 1.15], r: [0, Math.PI / 2, 0] }), { c: (f) => (f.g % 5 < 3 ? '#c9b27a' : '#4f6d74'), v: 0.05, glow: 0.16, surf: 'cloth' }));
    // In Briarvale nobody works in here: sacks, and chests with names burnt into the lids.
  } else out.push(...sacks(5, [[2.6, 0.42, 0.1], [2.6, 0.42, 0.8], [2.62, 0.42, 1.55], [2.6, 1.02, 0.45], [2.62, 1.02, 1.2]]), part(join(...[[-2.6, 0.7], [-2.6, 1.6]].map(([x, z]) => at(join(block(0.75, 0.42, 0.5, { y0: 0 }), xf(loft([{ y: -0.375, r: 0.25 }, { y: 0.375, r: 0.25 }], { n: 10 }), { p: [0, 0.42, 0], r: [0, 0, Math.PI / 2] })), x!, 0.07, z!, Math.PI / 2))), wood), part(join(...[0.7, 1.6].flatMap((z) => [-0.22, 0.22].map((q) => box(-2.6, 0.06, z + q, 0.54, 0.62, 0.06)))), iron));
  out.push(...pane(-X + 0.02, 1.95, 0.6, Math.PI / 2), ...pane(X - 0.02, 1.95, 0.6, -Math.PI / 2), ...lamp(-0.9, 2.35, 0.3, d), ...lamp(1.3, 2.35, 0.6, d));
  return out;
}

/** Behind the horses. It is warm here, and nobody asks you anything. */
export function stableRoom(_v: number, d: Detail): Prop {
  const X = 4.85, Z0 = -2.62, Z1 = 2.7, H = 3.0, P: Paint = { c: (f) => (f.g % 3 === 1 ? '#7d6042' : '#6d5239'), v: 0.08, top: 0, fade: [0, 2.6, 0.7], glow: 0.2, surf: 'timber' }, out: Prop = [];
  out.push(part(quad([-X, 0.06, Z1], [X, 0.06, Z1], [X, 0.06, Z0], [-X, 0.06, Z0]), { c: '#a08455', v: 0.08, top: 0, glow: 0.14, surf: 'thatch' }), part(join(wall([-X, Z0], [X, Z0], H), wall([-X, Z1], [-X, Z0], H), wall([X, Z0], [X, Z1], H)), P));
  out.push(part(join(quad([-X, H, Z0], [X, H, Z0], [X, H + 2.1, 0], [-X, H + 2.1, 0]), quad([X, H, Z1], [-X, H, Z1], [-X, H + 2.1, 0], [X, H + 2.1, 0])), { c: '#66503a', v: 0.06, top: 0, glow: 0.14, surf: 'thatch' }));
  out.push(part(join(...[-5, -2.5, 0, 2.5, 5].map((x) => box(x * 0.975, 0, 2.62, 0.22, H, 0.22)), ...[-2.5, 0, 2.5].flatMap((x) => [box(x, 0, 0, 0.18, H, 0.18), box(x, 0.12, 1.3, 0.1, 1.45, 2.5), box(x, H - 0.1, 0, 0.16, 0.2, 5.2)])), beam));
  out.push(part(join(...[-3.75, 1.25, 3.75].map((x) => box(x, 0.12, 2.6, 2.2, 1.05, 0.1))), wood));
  // Three of them, end on: which is how one mostly sees a horse in here.
  const horse = (x: number, c: string, turn: number, k: number): Prop => {
    const legs = [[-0.2, 0.35], [0.2, 0.35], [-0.2, 1.65], [0.2, 1.65]].map(([a, z]) => tube([[a!, 1.0, z!], [a!, 0.5, z! + (z! < 1 ? -0.06 : 0.02)], [a!, 0.06, z!]], [0.13, 0.075, 0.08], 6));
    return [part(xf(join(xf(loft([{ y: 0, rx: 0.12, rz: 0.12 }, { y: 0.12, rx: 0.32, rz: 0.33 }, { y: 0.6, rx: 0.35, rz: 0.37 }, { y: 1.2, rx: 0.33, rz: 0.34 }, { y: 1.65, rx: 0.3, rz: 0.36 }, { y: 1.85, rx: 0.16, rz: 0.2 }], { n: 9 }), { p: [0, 1.2, 0.05], r: [Math.PI / 2, 0, 0] }), ...legs, xf(join(tube([[0, 1.4, 1.55], [0, 1.75, 2.05], [0, 2.02, 2.4]], [0.27, 0.21, 0.16], 7), tube([[0, 2.06, 2.34], [0, 1.9, 2.72], [0, 1.66, 3.0]], [0.17, 0.14, 0.1], 7), ...[-1, 1].map((s) => at(loft([{ y: 0, r: 0.05 }, { y: 0.17, r: 0.008 }], { n: 4 }), s * 0.09, 2.18, 2.3))), { r: [0, turn, 0] })), { p: [x, 0, 0], s: k }), { c, v: 0.05, glow: 0.12, surf: 'cloth' }), part(xf(join(tube([[0, 1.45, 0.08], [0, 1.2, -0.14], [0, 0.6, -0.1]], [0.05, 0.1, 0.03], 6), xf(block(0.05, 0.5, 0.7), { p: [0, 1.98, 1.95], r: [0.75, turn, 0] })), { p: [x, 0, 0], s: k }), { c: '#1f1a18', v: 0.06, glow: 0.1, surf: 'cloth' })];
  };
  out.push(...horse(-3.75, '#5a4030', 0.08, 0.98), ...horse(1.25, '#7d6a56', -0.1, 1), ...horse(3.75, '#38302c', 0.05, 0.96));
  if (d) return out;
  const r = mulberry32(88), heap = (x: number, y: number, z: number, k: number, q: V3): Poly => xf(rock(r, k, { detail: 1, cuts: 0, rough: 0.16, squash: q }), { p: [x, y, z] });
  out.push(part(join(heap(4.2, 0.4, -2.2, 0.62, [1, 0.9, 0.7]), heap(-1.6, 0.06, 0.8, 0.7, [1.2, 0.14, 1.3]), ...Array.from({ length: 16 }, () => heap((r() - 0.5) * 9, 0.07, -2.3 + r() * 1.6, 0.14 + r() * 0.18, [1.6, 0.25, 1]))), hay));
  // Tack along the back wall: three saddles, one of them too good for anybody here.
  for (const [i, x] of [-3.6, -2.3, -1.0].entries()) out.push(part(join(box(x, 1.2, Z0 + 0.3, 0.12, 0.12, 0.6)), wood), part(xf(warpSaddle(), { p: [x, 1.36, Z0 + 0.38], r: [0, 0, 0] }), { c: ['#6b4229', '#54382a', '#7a3436'][i]!, v: 0.08, glow: 0.14, surf: 'cloth' }));
  out.push(part(join(...[0.4, 0.8, 1.2, 1.6].map((x, i) => xf(loft([{ y: -0.02, rx: 0.13, rz: 0.24 }, { y: 0.02, rx: 0.13, rz: 0.24 }], { n: 10, arc: [0.01, 6.27], thick: 0.035 }), { p: [x, 1.6 - (i % 2) * 0.1, Z0 + 0.08], r: [Math.PI / 2, 0, 0] }))), { c: '#5a3a28', v: 0.08, glow: 0.12, surf: 'cloth' }), part(join(tube([[2.5, 0.1, Z0 + 0.4], [2.62, 1.9, Z0 + 0.1]], [0.028, 0.026], 5), ...[-0.1, 0, 0.1].map((q) => tube([[2.62 + q, 1.85, Z0 + 0.12], [2.64 + q, 2.25, Z0 + 0.16]], [0.014, 0.006], 4))), wood), part(at(loft([{ y: 0, r: 0.16 }, { y: 0.32, r: 0.21 }], { n: 9 }), 3.2, 0.07, -2.2), wood), ...lamp(-1.25, 2.3, -0.3, d), ...lamp(2.9, 2.35, -1.5, d));
  return out;
}
const warpSaddle = (): Poly => join(xf(loft([{ y: -0.34, rx: 0.26, rz: 0.2 }, { y: -0.1, rx: 0.2, rz: 0.13 }, { y: 0.16, rx: 0.2, rz: 0.13 }, { y: 0.34, rx: 0.24, rz: 0.24 }], { n: 10 }), { r: [Math.PI / 2, 0, 0] }), ...[-1, 1].map((s) => xf(block(0.05, 0.5, 0.4), { p: [s * 0.24, -0.24, 0], r: [0, 0, s * 0.16] })));

/** The watch: a table, a cell, and a list of names with more crosses than ticks. */
export function watchRoom(_v: number, d: Detail): Prop {
  const X = 2.62, Z = 2.42, H = 3.1, S: Paint = { ...stone(3.2, '#8f8676', '#6d6557'), glow: 0.22 }, out: Prop = [part(quad([-X, 0.07, Z], [X, 0.07, Z], [X, 0.07, -Z], [-X, 0.07, -Z]), { c: '#746a5c', v: 0.06, top: 0, glow: 0.16, surf: 'brick' }), ...walls(X, -Z, Z, H, [1.1, 1.45, 2.5], S), ...ceiling(X, -Z, Z, H, d, 3)];
  out.push(part(join(...Array.from({ length: 10 }, (_, i) => box(-2.55 + i * 0.21, 0, -1.2, 0.05, H, 0.05)), ...Array.from({ length: 6 }, (_, i) => box(-0.62, 0, -2.35 + i * 0.21, 0.05, H, 0.05)), ...[0.9, 2.2].map((y) => box(-1.6, y, -1.2, 2.0, 0.07, 0.07))), iron), part(join(table(0, 0, 1.0, 0.8), box(-1.7, 0.42, -2.1, 1.6, 0.08, 0.5)), wood));
  if (d) return out;
  out.push(part(join(stool(-0.85, 0.2), stool(0.5, 0.8), box(1.9, 0.07, -1.95, 1.4, 0.9, 0.6), box(-2.35, 0.36, 1.4, 0.5, 0.1, 1.6), box(1.9, 1.5, -Z + 0.14, 1.5, 0.07, 0.26)), wood), part(at(block(0.5, 0.16, 1.5, { y0: 0, bev: 0.05 }), -2.35, 0.46, 1.4), dye('#5d5a44')), ...shelfful(1.25, 2.5, 1.57, -Z + 0.16, 44), part(join(mug(-0.3, 0.87, 0.14), mug(0.32, 0.87, -0.1)), { c: '#8c8576', v: 0.08, glow: 0.12, surf: 'metal' }), ...candle(0.04, 0.87, 0, d));
  out.push(part(join(...[0, 1, 2, 3].map((i) => tube([[X - 0.12, 0.1, -0.7 + i * 0.3], [X - 0.06, 2.3, -0.7 + i * 0.3]], [0.028, 0.02], 5))), timber), part(join(...[0, 1, 2, 3].map((i) => at(loft([{ y: 0, r: 0.06 }, { y: 0.3, r: 0.004 }], { n: 4 }), X - 0.06, 2.28, -0.7 + i * 0.3))), steel), part(at(sheet(0.7, 0.9), -X + 0.03, 1.8, 0.2, Math.PI / 2), { c: '#cdbf98', v: 0.04, glow: 0.24, surf: 'none' }), part(join(...Array.from({ length: 7 }, (_, i) => at(sheet(0.5 - (i % 3) * 0.1, 0.035), -X + 0.05, 2.1 - i * 0.1, 0.18, Math.PI / 2))), { c: '#4a3a30', v: 0, surf: 'none' }), ...pane(-1.4, 2.0, Z - 0.02, Math.PI, 0.66, 0.66), ...lamp(0.4, 2.45, 0.5, d));
  return out;
}

/** The harbour master's: tide tables, rope, and a stove for people who come in wet. */
export function harbourRoom(_v: number, d: Detail): Prop {
  const X = 4.36, Z = 3.16, H = 2.85, out: Prop = [part(floor(-X, X, -Z, Z), boards), ...walls(X, -Z, Z, H, [-1.6, 1.66, 2.5], plaster('#a89c80', H)), ...ceiling(X, -Z, Z, H, d, 5), ...hearth(3.95, -1.4, -Math.PI / 2, 1.7, H, d), part(join(table(0, 0, 1.4, 0.9), box(1.6, 0.07, -2.75, 2.3, 1.0, 0.6)), wood)];
  if (d) return out;
  out.push(part(at(block(1.0, 0.015, 0.7), 0, 0.885, 0, 0.1), { c: '#c9bd98', v: 0.05, glow: 0.24, surf: 'cloth' }), part(join(stool(-1.0, 0.3), stool(0.95, 0.4), stool(0.1, -0.85), ...[0.6, 1.2, 1.8].map((y) => box(-2.6, y, -Z + 0.22, 2.9, 0.07, 0.4)), box(-4.0, 0.07, -Z + 0.22, 0.08, 1.9, 0.42), box(-1.2, 0.07, -Z + 0.22, 0.08, 1.9, 0.42)), wood), ...shelfful(-3.9, -1.3, 0.67, -Z + 0.22, 8), ...shelfful(-3.9, -1.3, 1.27, -Z + 0.22, 9), ...shelfful(0.6, 2.6, 1.07, -2.75, 10), ...candle(0.4, 0.89, 0.2, d), ...keg(3.7, 0.49, 1.2), ...keg(3.6, 0.49, 2.0, 0.95));
  out.push(part(join(...[0, 1, 2].map((i) => xf(loft([{ y: -0.06, r: 0.3 }, { y: 0.06, r: 0.3 }], { n: 12, arc: [0.01, 6.27], thick: 0.12 }), { p: [-3.6, 0.14 + i * 0.12, 1.6] }))), { c: '#a58f66', v: 0.08, glow: 0.14, surf: 'cloth' }), part(xf(cloth({ w0: 2.2, w1: 1.9, len: 1.3, cols: 6, rows: 4, thick: 0.02 }), { p: [-X + 0.12, 2.6, 0.2], r: [0, Math.PI / 2, 0] }), { c: '#4f5a52', v: 0.12, glow: 0.12, surf: 'cloth' }), ...pane(1.2, 1.8, Z - 0.02, Math.PI), ...pane(3.2, 1.8, Z - 0.02, Math.PI), ...lamp(-1.4, 2.25, 0.8, d), ...lamp(1.8, 2.25, -0.6, d));
  return out;
}

/** The top room. He says the light is not a candle, and he says it in the voice of a man who has tried to blow it out. */
export function mageRoom(_v: number, d: Detail): Prop {
  const Y = MAGE.up, { x: cx, z: cz, r: R, door } = MAGE, H = 2.75, n = d ? 10 : 20, wide = 0.27, out: Prop = [], put = (p: Poly, a: number, q: number, y: number): Poly => xf(p, { p: [cx + Math.sin(a) * q, Y + y, cz + Math.cos(a) * q], r: [0, a + Math.PI, 0] });
  // Wall and dome are single sheets that look inwards, like every wall in here.
  const ring: Poly[] = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, b = ((i + 1) / (n * 2)) * TAU, m = (a + b) / 2, off = Math.abs(Math.atan2(Math.sin(m - door), Math.cos(m - door))), y0 = off < wide ? 2.25 : 0, p = (q: number, y: number, k: number = R): V3 => [cx + Math.sin(q) * k, Y + y, cz + Math.cos(q) * k]; ring.push(quad(p(b, y0), p(a, y0), p(a, H), p(b, H))); ring.push(quad(p(b, H), p(a, H), p(a, H + 1.7, R * 0.45), p(b, H + 1.7, R * 0.45))); }
  out.push(part(join(...ring), { c: (f) => (f.y > Y + H ? '#3b3d5a' : f.g % 7 === 3 ? '#a89a7e' : '#b5a688'), v: 0.05, top: 0, glow: 0.26, surf: 'plaster' }));
  const boardsAt: Poly[] = []; for (let i = 0; i < 14; i++) { const z0 = -R + (i * 2 * R) / 14, z1 = z0 + (2 * R) / 14 - 0.012, w = (z: number): number => Math.sqrt(Math.max(0, R * R - z * z)); boardsAt.push(quad([cx - w(z1), Y + 0.05, cz + z1], [cx + w(z1), Y + 0.05, cz + z1], [cx + w(z0), Y + 0.05, cz + z0], [cx - w(z0), Y + 0.05, cz + z0])); }
  const dx = Math.sin(door), dz = Math.cos(door); out.push(part(join(...boardsAt, xf(block(1.45, 0.08, 1.2), { p: [cx + dx * (R + 0.3), Y + 0.02, cz + dz * (R + 0.3)], r: [0, door, 0] })), boards));
  // In the middle: brass rings, and what hangs in them and is not held by anything.
  out.push(part(at(loft([{ y: 0, r: 0.4 }, { y: 0.1, r: 0.36 }, { y: 0.2, r: 0.12 }, { y: 0.8, r: 0.1 }, { y: 0.9, r: 0.24 }], { n: 10 }), 0.2, Y + 0.05, 0.15), wood), part(xf(rock(mulberry32(2), 0.17, { detail: 1, cuts: 6 }), { p: [0.2, Y + 1.5, 0.15] }), { c: '#b9a0ff', glow: 1, v: 0.05, surf: 'none' }));
  const hoop = (q: number, a: number, b: number): Poly => { const pts = Array.from({ length: 17 }, (_, i): V3 => [Math.sin((i / 16) * TAU) * q, 0, Math.cos((i / 16) * TAU) * q]); return xf(tube(pts, pts.map(() => 0.018), 4), { p: [0.2, Y + 1.5, 0.15], r: [a, 0, b] }); };
  out.push(part(join(hoop(0.42, 0.4, 0.2), hoop(0.5, 1.2, 0.5), hoop(0.58, -0.6, 1.1)), { ...brass, glow: 0.24 }));
  // The great round window, from behind.
  out.push(part(put(disc(1.0, 18), 0, R - 0.24, 1.4), { c: (f) => (f.g % 2 ? '#b8abff' : '#9d8cff'), glow: 0.85, v: 0.05, surf: 'none' }), part(put(join(slat(0, 0, 0.07, 2.0), slat(0, 0, 2.0, 0.07), ...Array.from({ length: 18 }, (_, i) => xf(slat(0, 1.03, 0.4, 0.12), { r: [0, 0, (i / 18) * TAU] }))), 0, R - 0.26, 1.4), beam));
  if (d) return out;
  const r = mulberry32(909), books: Poly[] = [], shelf: Poly[] = [];
  // Books round the wall, in an order that he would not explain. Where they are missing somebody else has them, and he knows who.
  for (const a0 of [-1.75, -2.3, 2.75]) for (const y of [0.35, 0.95, 1.55, 2.1]) { shelf.push(put(block(1.35, 0.06, 0.32), a0, R - 0.2, y)); if (carver.told) { for (const s of [-0.3, 0.3]) out.push(...carver.told({ what: 'part', name: 'books', to: [0.58, 0.36, 0.22], c: s > 0 ? '#7a5f7c' : '#8a6a50' }).map((q) => part(put(xf(q.poly, { p: [s, 0.21, 0], r: [0, Math.PI, 0] }), a0, R - 0.22, y), q.paint))); continue; } for (let q = -0.6; q < 0.58; q += 0.08 + r() * 0.07) if (r() < 0.8) books.push(xf(put(xf(block(0.07, 0.3 + r() * 0.16, 0.22, { y0: 0.03 }), { p: [q, 0, 0], r: [0, 0, r() < 0.12 ? 0.25 : 0] }), a0, R - 0.22, y), {})); }
  out.push(part(join(...shelf, ...[-1.75, -2.3, 2.75].flatMap((a) => [-0.7, 0.7].map((q) => put(xf(block(0.06, 2.3, 0.34, { y0: 0 }), { p: [q, 0, 0] }), a, R - 0.2, 0)))), wood), part(join(...books), { c: (f) => ['#6b3a36', '#3f5a52', '#7a6238', '#41465c', '#5d4a72'][Math.abs(Math.floor(f.x * 13 + f.z * 9 + f.y * 3)) % 5]!, v: 0.08, glow: 0.2, surf: 'none' }));
  // A desk with a letter that begins "Sirs," for the ninth time; the bed is a hammock, and used for books as well.
  out.push(part(at(join(box(0, 0.72, 0, 1.45, 0.08, 0.75), ...[-0.62, 0.62].map((x) => box(x, 0, 0, 0.1, 0.72, 0.6))), 1.75, Y + 0.05, -1.1, 0.9), wood), part(join(...[0, 1, 2].map((i) => at(block(0.28, 0.012, 0.36), 1.6 + i * 0.2, Y + 0.87 + i * 0.012, -1.0 - i * 0.16, i * 0.5))), { c: '#d8cfae', v: 0.03, glow: 0.24, surf: 'none' }), ...candle(1.95, Y + 0.85, -1.35, d), ...shelfful(1.2, 1.5, Y + 0.85, -0.85, 77));
  const tel = { p: [1.25, Y + 1.35, 2.15] as V3, r: [1.15, 0.35, 0] as V3 }; out.push(part(xf(join(loft([{ y: -0.6, r: 0.06 }, { y: -0.1, r: 0.075 }, { y: -0.1, r: 0.1 }, { y: 0.55, r: 0.12 }, { y: 0.6, r: 0.14 }], { n: 10 })), tel), { ...brass, glow: 0.24 }), part(join(...[0, 1, 2].map((i) => tube([[1.25, Y + 1.3, 2.15], [1.25 + Math.sin(i * 2.1) * 0.42, Y + 0.05, 2.15 + Math.cos(i * 2.1) * 0.42]], [0.03, 0.025], 5))), wood));
  out.push(part(at(loft([{ y: 0, r: 1.25 }, { y: 0.02, r: 1.2 }], { n: 18 }), 0.2, Y + 0.055, 0.15), dye('#41406a')), part(join(...Array.from({ length: 8 }, (_, i) => at(sheet(0.09, 0.3), 0, 0, 0)).map((p, i) => xf(xf(p, { r: [-Math.PI / 2, 0, 0] }), { p: [0.2 + Math.sin((i / 8) * TAU) * 0.95, Y + 0.09, 0.15 + Math.cos((i / 8) * TAU) * 0.95], r: [0, (i / 8) * TAU, 0] }))), { ...brass, glow: 0.28 }));
  out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(loft([{ y: -0.12, r: 0.01 }, { y: 0, r: 0.05 }, { y: 0.12, r: 0.01 }], { n: 4 }), { p: [cx + Math.sin(i * 2.4) * (0.7 + (i % 3) * 0.5), Y + 2.7 + (i % 4) * 0.28, cz + Math.cos(i * 2.4) * (0.7 + (i % 3) * 0.5)] }))), { c: '#d8ccff', glow: 1, v: 0, surf: 'none' }), part(at(sheet(0.01, 0.01), 0, -50, 0), { ...lit, glow: GLOW }));
  return out;
}
