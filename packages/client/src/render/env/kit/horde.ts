import { mulberry32 } from '@frontier/shared';
import { PAL } from './palette.ts';
import { SPIN_ORBIT } from '../../materials/index.ts';
import { block, cloth, join, loft, rock, shard, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { tent } from './ashen.ts';
import type { Detail } from './carpentry.ts';
import { part, type Prop } from './prop.ts';

/** AI-faction set. Nothing here has a right angle: everything leans, claws or burns. */

const ember: Paint = { c: PAL.ember, glow: 1, v: 0.05, top: 0 }, hot: Paint = { c: '#ffb04a', glow: 1, v: 0.05, top: 0 };
const bone: Paint = { c: PAL.boneShade, v: 0.09, top: 0.2 }, char: Paint = { c: '#4b3a3c', v: 0.13, top: 0.18 }, metal: Paint = { c: '#3b3038', v: 0.1, top: 0.25 };
const dark: Paint = { c: (f) => (f.ny > 0.4 || f.nx < -0.45 ? PAL.obsidianLight : f.g % 4 ? PAL.obsidian : '#2a2336'), v: 0.13, top: 0.26 };
const horn = (path: readonly V3[], r: number, n = 5): Poly => tube(path, path.map((_, i) => r * (1 - i / (path.length - 1)) ** 0.8), n);
const crack = (path: readonly V3[], w: number): Poly => tube(path, path.map((_, i) => (i === 0 || i === path.length - 1 ? w * 0.2 : w)), 4, 0.5);

export function spikeWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 210), n = d ? 5 : 9, out: Poly[] = [], tips: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const x = -2.5 + ((i + 0.5) * 5) / n, H = 2.7 + r() * 1.1, lean = 0.14 + r() * 0.12;
    const p: V3 = [x, 0, -0.15 + (r() - 0.5) * 0.2], q: V3 = [lean, 0, (r() - 0.5) * 0.22];
    out.push(xf(loft([{ y: -0.4, r: 0.27 }, { y: H * 0.72, r: 0.2 }], { n: 5, capTop: false }), { p, r: q }));
    tips.push(xf(loft([{ y: H * 0.72, r: 0.2 }, { y: H, r: 0.01 }], { n: 5, capBot: false }), { p, r: q }));
  }
  const prop: Prop = [part(join(...out), char), part(join(...tips), bone)];
  prop.push(part(xf(loft([{ y: -2.5, r: 0.13 }, { y: 2.5, r: 0.12 }], { n: 5 }), { r: [0, 0, Math.PI / 2], p: [0, 1.35, 0.32] }), char));
  if (d) return prop;
  prop.push(part(join(...[-1.7, 0.1, 1.8].map((x) => xf(block(0.34, 0.4, 0.34, { bev: 0.06 }), { p: [x, 1.35, 0.28], r: [0, 0, 0.2] }))), { c: PAL.crimsonDeep, v: 0.12 }));
  // Outward-raked stakes at the foot.
  prop.push(part(join(...[-1.9, -0.6, 0.7, 2.0].map((x) => xf(loft([{ y: -0.2, r: 0.1 }, { y: 1.6, r: 0.01 }], { n: 4 }), { p: [x + r() * 0.2, 0, 0.1], r: [0.5, 0, (r() - 0.5) * 0.3] }))), char));
  if (v === 1) prop.push(part(xf(cloth({ w0: 1.1, w1: 0.9, len: 1.4, cols: 4, rows: 3, hem: (u) => 0.3 * Math.sin(u * 8) }), { p: [0.6, 1.95, 0.42] }), { c: PAL.crimsonDeep, v: 0.12, sway: (_x, y) => (1.95 - y) * 0.07, surf: 'cloth' }));
  return prop;
}

/** Two bundles of beast tusks crossing overhead; clear width 6 m. */
export function spikeGate(_v: number, d: Detail): Prop {
  const out: Prop = [];
  for (const s of [-1, 1]) {
    out.push(part(join(horn([[s * 3.55, -0.3, 0], [s * 4.05, 2.6, 0], [s * 3.4, 5.2, 0], [s * 1.2, 6.9, 0.05 * s]], 0.62, 7), horn([[s * 3.75, 1.2, 0.2], [s * 4.8, 3.2, 0.35], [s * 5.1, 5.4, 0.3]], 0.34, 5)), { ...bone, c: (f) => (f.y < 1 ? PAL.ashDark : f.y > 6.1 ? PAL.coal : PAL.bone) }));
    out.push(part(join(...[-0.3, 0.32].map((z) => xf(loft([{ y: -0.4, r: 0.2 }, { y: 4.1, r: 0.15 }, { y: 4.7, r: 0.01 }], { n: 5 }), { p: [s * 3.4, 0, z], r: [0, 0, -s * 0.06] }))), char));
    if (!d) out.push(part(join(...[1.0, 2.2, 3.3].map((y) => xf(loft([{ y: 0, r: 0.62 }, { y: 0.34, r: 0.58 }], { n: 7 }), { p: [s * 3.72, y, 0] }))), { c: PAL.crimsonDeep, v: 0.12 }));
  }
  // Horned skull of something large, lit from inside.
  out.push(part(join(xf(loft([{ y: -0.75, rx: 0.3, rz: 0.4 }, { y: 0, rx: 0.62, rz: 0.55 }, { y: 0.6, rx: 0.5, rz: 0.45 }], { n: 7 }), { p: [0, 6.2, 0.3] }), ...[-1, 1].map((s) => horn([[s * 0.5, 6.5, 0.2], [s * 1.3, 7.0, 0.1], [s * 1.7, 8.0, 0]], 0.24, 5))), { ...bone, c: PAL.bone }), part(join(...[-1, 1].map((s) => xf(block(0.26, 0.2, 0.1), { p: [s * 0.27, 6.3, 0.84], r: [0, 0, s * 0.3] }))), hot));
  return out;
}

export const warTent = (v: number, d: Detail): Prop => (d
  ? [part(loft([{ y: -0.1, r: 2.2 }, { y: 1.6, r: 1.6 }, { y: 3.3, r: 0.2 }], { n: 6 }), { c: (f) => (f.g % 3 ? '#6e4f45' : PAL.crimsonDeep), v: 0.1 }), part(join(horn([[0, 2.6, 0], [0.4, 4, 0.1], [0.5, 4.7, 0]], 0.1, 4), horn([[0, 2.6, 0], [-0.4, 3.9, -0.1], [-0.6, 4.5, 0]], 0.1, 4)), bone), part(xf(block(0.8, 1.2, 0.1, { y0: 0 }), { p: [0, 0, 1.75] }), ember)]
  : tent(2.15, 3.5, 300 + v * 7));

export function emberBrazier(_v: number, d: Detail): Prop {
  const legs = [0, 1, 2].map((i) => { const a = i * 2.094; return tube([[Math.sin(a) * 0.46, -0.1, Math.cos(a) * 0.46], [Math.sin(a) * 0.16, 0.8, Math.cos(a) * 0.16], [Math.sin(a) * 0.5, 1.5, Math.cos(a) * 0.5], [Math.sin(a) * 0.58, 2.05, Math.cos(a) * 0.58]], [0.07, 0.07, 0.06, 0.006], 5); });
  const flames = [0, 1, 2, 3, 4].map((i) => { const a = i * 1.3, k = i ? 0.75 : 1.35, q = i ? 0.2 : 0; return xf(loft([{ y: 0, r: 0.15 * k }, { y: 0.28 * k, r: 0.2 * k }, { y: 0.7 * k, r: 0.09 * k, x: 0.05 }, { y: 1.15 * k, r: 0.004, x: -0.05 }], { n: 5 }), { p: [Math.sin(a) * q, 1.38, Math.cos(a) * q] }); });
  return [part(join(...(d ? [] : legs), loft([{ y: d ? 0 : 1.0, r: d ? 0.25 : 0.14 }, { y: 1.15, r: 0.4 }, { y: 1.45, r: 0.5 }], { n: 7 })), metal), part(join(...(d ? flames.slice(0, 1) : flames)), { c: (f) => (f.y > 2.1 ? PAL.ember : PAL.emberHot), glow: 1, sway: (_x, y) => Math.max(0, y - 1.45) * 0.22 })];
}

export function warBannerPole(v: number, d: Detail): Prop {
  const h = 7.0, out: Prop = [part(join(loft([{ y: -0.4, r: 0.15 }, { y: h, r: 0.07 }], { n: 5 }), tube([[-0.85, h - 0.45, 0.08], [0, h - 0.2, 0.08], [0.85, h - 0.45, 0.08]], [0.05, 0.07, 0.05], 4)), char)];
  out.push(part(join(horn([[0, h - 0.1, 0], [0.1, h + 0.6, 0], [0, h + 1.2, 0]], 0.13, 4), ...[-1, 1].map((s) => horn([[s * 0.1, h, 0], [s * 0.6, h + 0.25, 0], [s * 0.75, h + 0.8, 0]], 0.1, 4))), bone));
  out.push(part(xf(cloth({ w0: 1.7, w1: 1.45, len: 4.1, cols: d ? 3 : 6, rows: d ? 3 : 6, thick: 0.03, pleat: 0.03, hem: (u) => 0.45 * Math.sin(u * 7 + v) }), { p: [0, h - 0.42, 0.12] }), { c: (f) => (f.y < h - 4 ? PAL.crimsonBlack : PAL.crimsonDeep), v: 0.12, sway: (_x, y) => Math.max(0, h - 0.4 - y) ** 1.3 * 0.09, surf: 'cloth' }));
  if (!d) out.push(part(join(xf(loft([{ y: 0, r: 0.34 }, { y: 0.02, r: 0.34 }], { n: 5 }), { r: [Math.PI / 2, 0, 0], p: [0, h - 1.6, 0.15] }), xf(block(0.12, 1.5, 0.02), { p: [0, h - 1.7, 0.15] })), { c: PAL.boneShade, sway: () => 0.12 }));
  return out;
}

export function boneTotem(v: number, d: Detail): Prop {
  const out: Prop = [part(loft([{ y: -0.4, r: 0.32 }, { y: 3.2, r: 0.18 }], { n: 5 }), char)];
  for (const [i, y] of [0.9, 1.95, 2.95].entries()) {
    const k = 1 - i * 0.14, a = (i - 1) * 0.35 + v * 0.4;
    out.push(part(xf(join(loft([{ y: -0.42, rx: 0.2, rz: 0.24, z: 0.16 }, { y: 0.05, rx: 0.42, rz: 0.4, z: 0.1 }, { y: 0.42, rx: 0.32, rz: 0.34, z: 0 }], { n: d ? 5 : 7 }), ...[-1, 1].map((s) => horn([[s * 0.32, 0.24, 0], [s * 0.8, 0.4, 0.05], [s * 1.0, 0.95, 0.05]], 0.13, 4))), { s: k, p: [0, y, 0.05], r: [0.1, a, 0] }), { ...bone, c: i === 1 ? PAL.boneShade : PAL.bone }));
    if (!d) out.push(part(xf(join(...[-1, 1].map((s) => xf(block(0.17, 0.13, 0.08), { p: [s * 0.17, 0.1, 0.47], r: [0, 0, s * 0.3] }))), { s: k, p: [0, y, 0.05], r: [0.1, a, 0] }), hot));
  }
  out.push(part(xf(shard(mulberry32(v), 1.1, 0.16, 4, 0.05), { p: [0, 3.3, 0] }), ember));
  return out;
}

export function obsidianWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 400), n = d ? 3 : 5, out: Poly[] = [];
  out.push(block(5.02, 3.6, 1.95, { y0: -0.4, tz: 0.72 }));
  for (let i = 0; i < n; i++) {
    const w = 5 / n, H = 5.4 + r() * 1.9 + (i % 2) * 0.7;
    out.push(xf(loft([{ y: -0.4, rx: w * 0.56, rz: 0.85, sq: 0.6 }, { y: H * 0.62, rx: w * 0.5, rz: 0.62, sq: 0.5, tx: r() - 0.5 }, { y: H, rx: 0.05, rz: 0.05, x: (r() - 0.5) * 0.4, z: 0.2 }], { n: d ? 5 : 6, phase: r() }), { p: [-2.5 + (i + 0.5) * w, 0, (r() - 0.5) * 0.12] }));
  }
  const prop: Prop = [part(join(...out), dark)];
  prop.push(part(crack([[-1.7 + v, 0.3, 0.92], [-1.3 + v, 1.3, 0.93], [-1.8 + v, 2.2, 0.86], [-1.2 + v, 3.3, 0.78]], 0.11), ember));
  if (d) return prop;
  prop.push(part(join(...[-2, -0.4, 1.3].map((x) => horn([[x, 3.2, 0.5], [x + 0.1, 3.9, 1.1], [x, 4.9, 1.35]], 0.16, 4))), bone), part(crack([[1.3 - v, 0.2, 0.95], [1.6 - v, 1.0, 0.93], [1.2 - v, 1.9, 0.9]], 0.09), ember));
  return prop;
}

export function obsidianTower(v: number, d: Detail): Prop {
  const n = d ? 5 : 6, tw = (a: number): number => 0.5 + a, out: Prop = [], body: Poly[] = [];
  body.push(loft([{ y: -0.5, r: 2.45 }, { y: 3, r: 1.95 }], { n, phase: tw(0), capTop: false }), loft([{ y: 3, r: 2.2 }, { y: 8.5, r: 1.35 }], { n, phase: tw(0.4) }), loft([{ y: 8.2, r: 1.7 }, { y: 11.4, r: 1.15 }], { n, phase: tw(0.8) }));
  out.push(part(join(...body), dark));
  // Claw crown closing over a coal.
  const k = d ? 3 : 5;
  out.push(part(join(...Array.from({ length: k }, (_, i) => { const a = (i / k) * 6.283 + v; return horn([[Math.sin(a) * 1.0, 10.6, Math.cos(a) * 1.0], [Math.sin(a) * 2.3, 12.6, Math.cos(a) * 2.3], [Math.sin(a) * 1.9, 14.8, Math.cos(a) * 1.9], [Math.sin(a) * 0.7, 16.6, Math.cos(a) * 0.7]], 0.42, 5); })), dark));
  out.push(part(xf(rock(mulberry32(v + 2), 0.95, { detail: d ? 0 : 1, cuts: 0, squash: [1, 1.35, 1] }), { p: [0, 13.2, 0] }), hot));
  out.push(part(join(...[0, 1, 2].map((i) => { const a = i * 2.1 + v; return xf(block(0.34, 1.7, 0.3), { p: [Math.sin(a) * 1.72, 5.8, Math.cos(a) * 1.72], r: [-0.13, a, 0] }); })), ember));
  if (!d) out.push(part(join(...[0, 1, 2, 3].map((i) => { const a = i * 1.57 + 0.6 + v; return horn([[Math.sin(a) * 1.9, 2.4, Math.cos(a) * 1.9], [Math.sin(a) * 2.9, 3.4, Math.cos(a) * 2.9], [Math.sin(a) * 3.1, 5, Math.cos(a) * 3.1]], 0.28, 4); })), bone));
  return out;
}

/** 6.8 m opening between two leaning fangs that almost touch at 12 m. */
export function obsidianGate(_v: number, d: Detail): Prop {
  const out: Prop = [];
  for (const s of [-1, 1]) {
    out.push(part(xf(loft([{ y: -0.5, rx: 1.1, rz: 1.75, sq: 0.4 }, { y: 4.5, rx: 1.0, rz: 1.5, sq: 0.3, x: s * 0.15 }, { y: 9.0, rx: 0.95, rz: 1.1, x: -s * 0.9 }, { y: 12.8, rx: 0.1, rz: 0.12, x: -s * 3.6 }], { n: d ? 5 : 7 }), { p: [s * 4.5, 0, 0] }), dark));
    out.push(part(join(horn([[s * 5.0, 5.5, 0], [s * 6.6, 8, -0.2], [s * 6.7, 11.4, -0.2]], 0.55, 5), horn([[s * 4.9, 2.6, 0.9], [s * 5.9, 4.4, 1.6], [s * 5.8, 6.6, 1.8]], 0.38, 5)), dark));
    out.push(part(crack([[s * 4.3, 0.4, 1.62], [s * 4.7, 1.9, 1.6], [s * 4.2, 3.4, 1.5], [s * 4.5, 5.0, 1.42], [s * 4.0, 6.6, 1.26]], 0.16), ember));
    if (!d) out.push(part(xf(join(loft([{ y: 0, r: 0.12 }, { y: 0.2, r: 0.42 }, { y: 0.45, r: 0.48 }], { n: 6 })), { p: [s * 3.25, 3.0, 1.75] }), metal), part(xf(loft([{ y: 0, r: 0.3 }, { y: 0.5, r: 0.24 }, { y: 1.5, r: 0.01 }], { n: 5 }), { p: [s * 3.25, 3.35, 1.75] }), { ...hot, sway: (_x, y) => Math.max(0, y - 3.5) * 0.18 }));
  }
  // Lintel chain of blades with a burning sigil.
  out.push(part(join(xf(block(6.4, 0.9, 1.3, { tz: 0.6 }), { p: [0, 7.6, 0] }), ...[-2, -1, 0, 1, 2].map((x) => horn([[x * 1.2, 7.3, 0.2], [x * 1.25, 6.4, 0.3], [x * 1.2, 5.9 + Math.abs(x) * 0.25, 0.3]], 0.2, 4))), dark));
  out.push(part(xf(join(xf(block(0.26, 2.1, 0.2), { r: [0, 0, 0.5], p: [-0.42, 0, 0] }), xf(block(0.26, 2.1, 0.2), { r: [0, 0, -0.5], p: [0.42, 0, 0] }), block(0.3, 2.6, 0.24)), { p: [0, 8.5, 0.72] }), hot));
  return out;
}

export function darkKeep(v: number, d: Detail): Prop {
  const out: Prop = [], r = mulberry32(v + 77), body: Poly[] = [];
  body.push(block(12.8, 5.4, 11.8, { y0: -0.5, tx: 0.86, tz: 0.86 }), xf(block(9.4, 6.6, 8.6, { y0: 4.6, tx: 0.8, tz: 0.8 }), { r: [0, 0.1, 0] }), xf(block(6.2, 6, 5.8, { y0: 10.8, tx: 0.74, tz: 0.74 }), { r: [0, -0.12, 0] }));
  out.push(part(join(...body), dark));
  // Blade buttresses at the corners, each tier rotated a little against the last.
  const fins: Poly[] = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.785, X = Math.sin(a), Z = Math.cos(a);
    fins.push(tube([[X * 7.6, -0.4, Z * 7.1], [X * 7.0, 6, Z * 6.6], [X * 7.8, 11, Z * 7.4], [X * 6.6, 16.5, Z * 6.3]], [1.0, 0.75, 0.6, 0.02], 5));
    fins.push(tube([[X * 4.6, 9, Z * 4.4], [X * 4.9, 15, Z * 4.7], [X * 3.5, 21, Z * 3.4]], [0.6, 0.45, 0.02], 5));
  }
  fins.push(xf(shard(r, 9.5, 1.15, 6, 0.04), { p: [0, 16, 0] }));
  out.push(part(join(...fins), dark));
  const win: Poly[] = [];
  for (const s of [-1, 1]) { for (const x of [-2.4, 0, 2.4]) { win.push(xf(block(0.5, 1.7, 0.4), { p: [x, 8, s * 3.98], r: [-s * 0.1, 0, 0] })); win.push(xf(block(0.4, 1.7, 0.5), { p: [s * 4.3, 8, x], r: [0, 0, s * 0.1] })); } win.push(xf(block(0.7, 2.6, 0.4), { p: [0, 13.4, s * 2.62], r: [-s * 0.1, 0, 0] })); }
  out.push(part(join(...win), ember));
  // Mouth of the keep: fanged furnace door.
  out.push(part(xf(block(3.2, 3.8, 0.7, { y0: 0, tx: 0.7 }), { p: [0, 0, 5.55], r: [-0.1, 0, 0] }), { ...hot, fade: [3.6, 0.2, 0.55] }), part(join(...[-1.15, -0.4, 0.4, 1.15].map((x) => horn([[x, 3.7, 6.0], [x, 2.9, 6.15], [x * 0.95, 2.1, 6.05]], 0.2, 4)), ...[-1, 1].map((s) => horn([[s * 2.1, -0.3, 6.0], [s * 2.3, 3, 6.0], [s * 0.7, 5.2, 5.7]], 0.55, 5))), bone));
  if (d) return out;
  out.push(part(join(crack([[-4.4, 0.4, 5.75], [-3.8, 1.8, 5.62], [-4.5, 3.1, 5.4], [-3.7, 4.5, 5.2]], 0.16), crack([[4.6, 0.3, 5.7], [4.0, 1.6, 5.6], [4.6, 2.9, 5.4]], 0.14), crack([[-6.3, 0.6, -1], [-6.05, 2, -0.4], [-5.85, 3.4, -1.3]], 0.16), crack([[6.3, 0.6, 1], [6.05, 2, 0.4], [5.85, 3.4, 1.2]], 0.16)), ember));
  for (const s of [-1, 1]) out.push(part(xf(cloth({ w0: 1.5, w1: 1.3, len: 4.4, cols: 4, rows: 5, hem: (u) => 0.5 * Math.sin(u * 8 + s) }), { p: [s * 3.4, 4.9, 5.42], r: [-0.17, 0, 0] }), { c: (f) => (f.y < 1.6 ? PAL.crimsonBlack : PAL.crimsonDeep), v: 0.12, sway: (_x, y) => (4.9 - y) * 0.03, surf: 'cloth' }));
  return out;
}

/** The colossal one. `throne` is the Heartland version: half again as tall, split crown, orbiting shards. */
export function cinderCitadel(v: number, d: Detail): Prop {
  const throne = v === 2, K = throne ? 1.42 : 1, n = d ? 6 : 8, out: Prop = [], r = mulberry32(v + 900);
  const core: Poly[] = [
    loft([{ y: -0.8, r: 9.8 }, { y: 5, r: 8.3 }, { y: 6, r: 6.8 }], { n, phase: 0.2 }), loft([{ y: 5, r: 7.6 }, { y: 15 * K, r: 5.0 }], { n, phase: 0.6 }), loft([{ y: 14 * K, r: 5.8 }, { y: 26 * K, r: 3.4 }], { n, phase: 0.95 }), loft([{ y: 25 * K, r: 4.2 }, { y: 35 * K, r: 2.3 }], { n, phase: 0.3 }),
  ];
  out.push(part(join(...core), { ...dark, fade: [0, 14, 0.8] }));
  // Ribs: eight blades that rise off the base and hook inward around the crown.
  const m = d ? 5 : 8, ribs: Poly[] = [];
  for (let i = 0; i < m; i++) {
    const a = (i / m) * 6.283 + 0.2, X = Math.sin(a), Z = Math.cos(a), q = 0.86 + r() * 0.28, P = (rr: number, y: number): V3 => [X * rr, y, Z * rr];
    ribs.push(tube([P(9.2, -0.6), P(9.6, 9 * q), P(8.4, 18 * K * q), P(9.4, 25 * K * q), P(7.2, 33 * K * q)], [1.7, 1.25, 1.0, 0.8, 0.03], 5));
    if (!d) ribs.push(tube([P(9.4, 6), P(11.2, 9.5), P(11.4, 14 * q)], [0.7, 0.5, 0.02], 4));
  }
  // Split crown.
  for (let i = 0; i < (throne ? 5 : 4); i++) { const a = (i / (throne ? 5 : 4)) * 6.283 + 0.5, X = Math.sin(a), Z = Math.cos(a), P = (rr: number, y: number): V3 => [X * rr, y * K, Z * rr]; ribs.push(tube([P(1.6, 33), P(4.4, 37.5), P(4.6, 42), P(2.2, 48.5)], [1.15, 0.9, 0.65, 0.02], 5)); }
  out.push(part(join(...ribs), dark));
  // Furnace heart held between the crown blades, light leaking down the seams.
  out.push(part(xf(rock(mulberry32(4), 2.3, { detail: d ? 0 : 1, cuts: 0, rough: 0.08, squash: [1, 1.45, 1] }), { p: [0, 40 * K, 0] }), hot));
  const seams: Poly[] = [], slits: Poly[] = [];
  for (let i = 0; i < (d ? 4 : 8); i++) {
    const a = (i / (d ? 4 : 8)) * 6.283 + 0.45, X = Math.sin(a), Z = Math.cos(a), P = (rr: number, y: number, o: number): V3 => [Math.sin(a + o) * rr, y, Math.cos(a + o) * rr];
    seams.push(crack([P(8.6, 0.5, 0), P(8.35, 2.6, 0.06), P(7.75, 4.8, -0.04), P(7.0, 7.4, 0.05), P(6.3, 10.5 * K * 0.95, -0.03)], 0.34));
    slits.push(xf(block(0.8, 4.2 * K, 1.2), { p: [X * 4.95, 19.5 * K, Z * 4.95], r: [0, a, 0] })); if (i % 2 === 0) slits.push(xf(block(0.6, 3.4 * K, 1), { p: [X * 3.0, 30 * K, Z * 3.0], r: [0, a, 0] }));
  }
  out.push(part(join(...seams, ...slits), ember));
  out.push(part(join(...Array.from({ length: throne ? 9 : 6 }, (_, i) => { const a = i * (6.283 / (throne ? 9 : 6)), R = (throne ? 10.5 : 7.4) + (i % 3); return xf(shard(r, 3 + r() * 2.4, 0.55, 5, 0.1), { p: [Math.sin(a) * R, 38 * K + (i % 2) * 3, Math.cos(a) * R], r: [0.2, a, 0.3] }); })), { ...dark, sway: () => SPIN_ORBIT }));
  // Gate: a maw facing the settlement ring.
  out.push(part(xf(block(4.6, 6.4, 1.2, { y0: 0, tx: 0.62 }), { p: [0, 0, 8.4], r: [-0.18, 0, 0] }), { ...hot, fade: [6.2, 0.2, 0.5] }), part(join(...[-1, 1].map((s) => horn([[s * 3.0, -0.4, 9.3], [s * 3.6, 5, 9.0], [s * 1.0, 9, 8.0]], 0.9, 6)), ...(d ? [] : [-1.6, -0.55, 0.55, 1.6].map((x) => horn([[x, 6.4, 8.4], [x, 5.0, 8.8], [x * 0.95, 3.7, 8.7]], 0.32, 4)))), bone));
  return out;
}

export function lavaForge(_v: number, d: Detail): Prop {
  const out: Prop = [], posts: Poly[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) posts.push(tube([[sx * 3.3, -0.4, sz * 2.7], [sx * 2.9, 2.2, sz * 2.4], [sx * 3.2, 4.4, sz * 2.6]], [0.5, 0.36, 0.3], 5));
  posts.push(xf(block(7.4, 0.55, 5.8, { tx: 0.8, tz: 0.8 }), { p: [0, 4.5, 0], r: [0.04, 0, 0.05] }), xf(loft([{ y: 0, r: 1.15 }, { y: 3.4, r: 0.75 }, { y: 3.7, r: 0.95 }], { n: 6 }), { p: [-1.7, 4.4, -0.9] }));
  out.push(part(join(...posts), dark), part(xf(loft([{ y: 0, r: 0.72 }, { y: 0.1, r: 0.7 }], { n: 6 }), { p: [-1.7, 8.05, -0.9] }), hot));
  out.push(part(xf(block(4.6, 1.1, 2.2, { y0: -0.2, tx: 0.92 }), { p: [-0.6, 0, -0.6] }), { c: PAL.slag, v: 0.14 }), part(xf(block(4.0, 0.14, 1.6), { p: [-0.6, 0.95, -0.6] }), hot));
  if (d) return out;
  out.push(part(xf(join(block(0.7, 0.7, 0.6, { y0: 0 }), xf(block(1.3, 0.34, 0.5, { bev: 0.06, tx: 1.2 }), { p: [0, 0.85, 0] })), { p: [2.2, 0, 1.2], r: [0, 0.4, 0] }), metal), part(join(...[0, 1, 2, 3].map((i) => xf(loft([{ y: 0, rx: 0.1, rz: 0.03 }, { y: 1.5, rx: 0.12, rz: 0.03 }, { y: 1.9, r: 0.004 }], { n: 4 }), { p: [1.4 + i * 0.4, 0, 2.55], r: [-0.18, 0, (i - 1.5) * 0.06] }))), { c: (f) => (f.y > 1.1 ? PAL.ember : PAL.obsidianLight), glow: (f) => (f.y > 1.1 ? 0.6 : 0) }));
  return out;
}

export function cage(v: number, d: Detail): Prop {
  const n = d ? 5 : 9, bars = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return tube([[Math.sin(a) * 1.1, 0.1, Math.cos(a) * 1.1], [Math.sin(a) * 1.16, 1.6, Math.cos(a) * 1.16], [0, 2.7, 0]], [0.055, 0.055, 0.05], 4); });
  const out: Prop = [part(join(loft([{ y: -0.2, r: 1.2 }, { y: 0.16, r: 1.2 }], { n: 9 }), ...bars, xf(loft([{ y: 0, r: 1.2 }, { y: 0.12, r: 1.2 }], { n: 9, capTop: false, capBot: false }), { p: [0, 1.55, 0] }), horn([[0, 2.6, 0], [0.05, 3, 0], [0, 3.4, 0]], 0.14, 4)), metal)];
  if (!d) out.push(part(join(...(v ? [0, 1, 2, 3, 4].map((i) => xf(rock(mulberry32(i + 2), 0.18, { detail: 0 }), { p: [Math.sin(i * 2) * 0.5, 0.26, Math.cos(i * 2) * 0.5] })) : [xf(block(0.7, 0.55, 0.6, { bev: 0.05 }), { p: [0.2, 0.42, 0] }), xf(block(0.5, 0.4, 0.5, { bev: 0.05 }), { p: [-0.4, 0.35, 0.3], r: [0, 0.6, 0] })])), v ? bone : { c: PAL.wood, v: 0.1 }));
  return out;
}

/** The same lookout, taken over: a horned beacon twice as tall as the palisade, burning so the next camp can see it. */
export function ashTower(_v: number, d: Detail): Prop {
  const legs: Poly[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push(tube([[sx * 1.25, -0.4, sz * 1.25], [sx * 0.72, 4.4, sz * 0.72], [sx * 1.15, 8.6, sz * 1.15]], [0.22, 0.17, 0.15], 5));
  if (!d) for (const y of [2.2, 4.4, 6.6]) legs.push(xf(block(2.0, 0.16, 0.16), { p: [0, y, 0.8], r: [0, 0, 0.12] }), xf(block(0.16, 0.16, 2.0), { p: [0.8, y + 0.2, 0], r: [0.12, 0, 0] }));
  const n = d ? 6 : 12, out: Prop = [part(join(...legs, xf(block(3.1, 0.28, 3.1), { p: [0, 8.5, 0], r: [0.03, 0.1, 0] })), char)];
  out.push(part(join(...Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return horn([[Math.sin(a) * 1.5, 8.4, Math.cos(a) * 1.5], [Math.sin(a) * 1.95, 9.4, Math.cos(a) * 1.95], [Math.sin(a) * 1.85, 10.7, Math.cos(a) * 1.85]], 0.17, 4); })), bone));
  out.push(part(loft([{ y: 11, r: 2.3 }, { y: 11.8, r: 1.6 }, { y: 14.4, r: 0.1 }], { n: 6 }), { c: (f) => (f.g % 2 ? PAL.crimsonDeep : '#5c4038'), v: 0.12, top: 0.15 }), part(join(...[-1, 1].map((s) => horn([[s * 1.3, 11.6, 0], [s * 3.0, 12.6, 0], [s * 3.3, 15.2, 0]], 0.36, 5))), bone));
  out.push(part(xf(rock(mulberry32(1), 0.8, { detail: 0, squash: [1, 1.2, 1] }), { p: [0, 9.7, 0] }), hot));
  if (!d) out.push(part(xf(cloth({ w0: 1.5, w1: 1.2, len: 4.2, cols: 4, rows: 5, hem: (u) => 0.6 * Math.sin(u * 7) }), { p: [0, 8.3, 1.62], r: [0.12, 0, 0] }), { c: PAL.crimsonDeep, v: 0.12, sway: (_x, y) => (8.3 - y) * 0.05, surf: 'cloth' }));
  return out;
}
