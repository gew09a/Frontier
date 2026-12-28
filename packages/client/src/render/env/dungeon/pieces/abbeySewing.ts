import { block, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { skin, type Detail } from '../../kit/carpentry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { dice, TAU, type Piece } from './common.ts';

/** The Washing House: where they are wrapped, weighted and let go. The same work every ninety seconds, for whoever comes in on the river. */
const oak: Paint = { c: (f) => (f.g % 4 === 0 ? '#6a5844' : '#524434'), v: 0.09, top: 0.2, surf: 'timber' }, sail: Paint = { c: (f) => (f.g % 6 === 0 ? '#a9a38e' : '#beb8a3'), v: 0.05, top: 0.14, surf: 'cloth' }, hemp: Paint = { c: '#97855f', v: 0.08, top: 0.1, surf: 'cloth' };
const lead: Paint = { c: (f) => (f.g % 3 ? '#7f878a' : '#959b9a'), v: 0.06, top: 0.24, surf: 'metal' }, copper: Paint = { c: (f) => (f.g % 3 ? '#b47a42' : '#87592f'), v: 0.14, top: 0.32, surf: 'metal' }, clay: Paint = { c: '#8d8778', v: 0.05, top: 0.1, surf: 'plaster' }, wax: Paint = { c: '#d3c8a6', v: 0.04, top: 0.1, surf: 'plaster' }, flame: Paint = { c: '#ffd58c', glow: 1, v: 0, top: 0, surf: 'none' };

/** Somebody wrapped, lying along x with his feet towards -x. `open`: the cloth is still folded back from the shoulders up. */
const lying = (y: number, open: boolean, n: number): Poly => xf(loft([{ y: -1.02, rx: 0.15, rz: 0.13 }, { y: -0.8, rx: 0.14, rz: 0.15 }, { y: -0.2, rx: 0.22, rz: 0.18 }, { y: 0.35, rx: 0.31, rz: 0.21 }, { y: 0.62, rx: 0.33, rz: 0.19 }, ...(open ? [{ y: 0.74, rx: 0.36, rz: 0.12 }] : [{ y: 0.76, rx: 0.17, rz: 0.15 }, { y: 0.95, rx: 0.16, rz: 0.16 }, { y: 1.08, r: 0.05 }])], { n }), { r: [-Math.PI / 2, 0, 0], p: [0, y, 0] });

function sewing(_v: number, d: Detail): Prop {
  const q = dice(411), out: Prop = [], W = 6.4, D = 1.5, wood: Poly[] = [], n = d ? 6 : 10;
  for (let i = 0; i < 4; i++) wood.push(xf(block(W, 0.09, D / 4 - 0.02, { bev: d ? 0 : 0.015 }), { p: [0, 0.86, -D / 2 + (D / 4) * (i + 0.5)], r: [0, (q() - 0.5) * 0.004, 0] }));
  for (const x of [-2.6, 0, 2.6]) for (const s of [-1, 1]) wood.push(xf(block(0.13, 1.02, 0.13, { bev: 0 }), { p: [x, 0.42, s * 0.42], r: [s * 0.42, 0, 0] })); for (const x of [-2.6, 0, 2.6]) wood.push(xf(block(0.1, 0.12, 1.3, { bev: 0 }), { p: [x, 0.76, 0] })); wood.push(xf(block(5.4, 0.1, 0.1, { bev: 0 }), { p: [0, 0.36, 0] }));
  out.push(part(join(...wood), oak));
  // One who is nearly done, on the sheet he goes in.
  out.push(part(xf(lying(1.08, true, n), { r: [0, Math.PI / 2, 0], p: [-1.5, 0, 0.02] }), sail));
  const sheet = (i: number, j: number): V3 => { const x = -2.9 + (i / 8) * 2.9, t = j / 8, z = -1.05 + t * 2.1, over = Math.max(0, Math.abs(z) - D / 2); return [x + 0.05 * Math.sin(j * 1.3), 0.925 - over * 2.6 + 0.012 * Math.sin(i * 2 + j) + (over ? 0 : 0.015), Math.sign(z) * Math.min(Math.abs(z), D / 2 + 0.05 + 0.03 * Math.sin(i * 1.8))]; };
  out.push(part(join(skin(8, 8, sheet, 60, true), skin(8, 8, sheet, 60)), sail)); if (d) return out;
  // Bolts of sailcloth, one unrolled; hemp on a stick; the plates, by the dozen.
  out.push(part(join(...[[0, 1.02], [0.24, 1.02], [0.12, 1.21]].map(([z, y]) => xf(loft([{ y: -0.62, r: 0.11 }, { y: 0.62, r: 0.115 }], { n: 9 }), { r: [0, 0, Math.PI / 2], p: [0.75, y!, z! - 0.42] }))), sail));
  out.push(part(join(...Array.from({ length: 11 }, (_, i) => xf(block(0.42, 0.035, 0.3, { bev: 0.008 }), { p: [2.72, 0.93 + i * 0.037, -0.3], r: [0, (q() - 0.5) * 0.22, 0] })), ...Array.from({ length: 4 }, (_, i) => xf(block(0.42, 0.035, 0.3, { bev: 0.008 }), { p: [2.1 + i * 0.09, 0.93 + i * 0.012, 0.4], r: [0, 0.4 + i * 0.2, i * 0.03] }))), lead));
  out.push(part(join(xf(loft([{ y: 0, r: 0.09 }, { y: 0.03, r: 0.13 }, { y: 0.2, r: 0.13 }, { y: 0.23, r: 0.09 }], { n: 9 }), { p: [1.62, 0.91, 0.36] }), tube([[1.62, 1.1, 0.48], [1.3, 0.94, 0.56], [0.6, 0.93, 0.44], [0.1, 0.94, 0.3], [-0.5, 1.2, 0.14]], [0.012], 4), ...[-2.05, -1.55, -1.1].map((x) => tube(Array.from({ length: 9 }, (_, k): V3 => { const a = (k / 8) * TAU, r = x < -2 ? 0.2 : 0.28; return [x + 0.03 * Math.sin(a * 2), 1.08 + Math.cos(a) * r * 0.75, 0.02 + Math.sin(a) * r]; }), [0.018], 3))), hemp));
  // Two bowls. The one with the pennies has been full for a long time.
  const bowl = (x: number, z: number, r: number): Poly => xf(loft([{ y: 0, r: r * 0.5 }, { y: r * 0.6, r }, { y: r * 0.6, r: r * 0.88 }, { y: r * 0.3, r: r * 0.6 }], { n: 11 }), { p: [x, 0.91, z] });
  out.push(part(join(bowl(1.2, -0.45, 0.13), bowl(1.62, -0.05, 0.24)), clay)); const coin = (x: number, y: number, z: number, t: number): Poly => xf(loft([{ y: 0, r: 0.036 }, { y: 0.011, r: 0.036 }], { n: 6 }), { p: [x, y, z], r: [t, 0, t * 0.7] });
  out.push(part(join(xf(loft([{ y: 0, r: 0.2 }, { y: 0.09, r: 0.13 }, { y: 0.13, r: 0.03 }], { n: 9 }), { p: [1.62, 1.03, -0.05] }), ...Array.from({ length: 22 }, (_, i) => { const a = q() * TAU, r = i < 9 ? q() * 0.15 : 0.27 + q() * 0.3; return coin(1.62 + Math.sin(a) * r, i < 9 ? 1.15 - r * 0.5 : 0.912, -0.05 + Math.cos(a) * r, i < 9 ? 0.4 : 0); }), ...Array.from({ length: 14 }, () => coin(1.4 + q() * 0.7, 0.005, 0.95 + q() * 0.5, 0))), copper));
  // Light close to the work.
  for (const [x, z, h] of [[-2.95, -0.5, 0.2], [-0.1, -0.55, 0.13], [0.2, 0.55, 0.24], [2.9, 0.4, 0.16]] as const) out.push(part(xf(block(0.075, h, 0.075, { y0: 0.91, bev: 0 }), { p: [x, 0, z] }), wax), part(xf(block(0.042, 0.1, 0.042, { y0: 0.92 + h, bev: 0, tx: 0.2, tz: 0.2 }), { p: [x, 0, z] }), flame));
  // Four stools, pushed back.
  out.push(part(join(...([[-2.3, 1.15], [-0.6, 1.25], [-2, -1.2], [0.4, -1.3]] as const).flatMap(([x, z]) => [xf(block(0.42, 0.06, 0.34, { bev: 0.012 }), { p: [x, 0.46, z], r: [0, q() - 0.5, 0] }), ...[-1, 1].map((s) => xf(block(0.3, 0.46, 0.05, { y0: 0, bev: 0 }), { p: [x, 0, z + s * 0.12] }))])), oak));
  return out;
}
/** The board at the small door, on two trestles, one end over the sill. Somebody is always lying on it, or has just gone. */
function board(v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(0.72, 0.07, 3, { bev: d ? 0 : 0.015 }), { p: [0, 0.92, 0], r: [0.04, 0, 0] }), ...[-0.32, 0.32].map((x) => xf(block(0.05, 0.12, 3, { bev: 0 }), { p: [x, 0.98, 0], r: [0.04, 0, 0] })), ...[-0.9, 0.7].flatMap((z) => [-1, 1].map((s) => xf(block(0.09, 0.98, 0.09, { bev: 0 }), { p: [s * 0.24, 0.42, z], r: [0, 0, s * -0.26] })))), oak)];
  if (v === 0) out.push(part(xf(lying(1.12, false, d ? 6 : 10), { r: [0.04, Math.PI, 0], p: [0, 0, -0.1] }), sail), part(xf(block(0.4, 0.05, 0.26, { bev: 0 }), { p: [0, 1.06, 1], r: [-1.2, 0, 0] }), lead)); return out;
}
/** Those who are ready: laid side by side against the wall, and one upon the others. */
function ready(_v: number, d: Detail): Prop {
  const bodies: Poly[] = [], plates: Poly[] = []; for (const [i, [x, y, a]] of ([[-0.8, 0.2, 0.04], [-0.05, 0.2, -0.05], [0.72, 0.2, 0.03], [-0.4, 0.55, -0.08], [0.35, 0.56, 0.1]] as const).entries()) { bodies.push(xf(lying(y, false, d ? 5 : 9), { r: [0, a, 0], p: [x, 0, 0.02 * i] })); plates.push(xf(block(0.38, 0.045, 0.26, { bev: 0 }), { p: [x + a, y, 1.08], r: [Math.PI / 2 - 0.1, 0, 0] })); }
  return [part(join(...bodies), sail), part(join(...plates), lead)];
}
/** Sailcloth on a line from beam to beam, wet since the river came. 0: two sheets. 1: three, one torn. */
function sheets(v: number, d: Detail): Prop {
  const q = dice(v + 600), n = v ? 3 : 2, W = 2.3, out: Poly[] = [], H = 4.9, L = n * (W + 0.25);
  for (let i = 0; i < n; i++) { const x0 = -L / 2 + i * (W + 0.25) + 0.12, long = 3 + q() * 0.9, torn = v === 1 && i === 1, c = d ? 3 : 9, r = d ? 2 : 7, ph = q() * 6; const at = (dz: number) => (a: number, k: number): V3 => { const u = a / c, t = k / r, sag = 0.12 * Math.sin(u * Math.PI), hem = torn ? 0.9 * Math.max(0, Math.sin(u * 9 + 1)) * u : 0.06 * Math.sin(u * 7 + ph); return [x0 + u * W * (1 - 0.05 * t), H - sag - t * (long - hem), 0.1 * Math.sin(u * 10 + ph) * (0.35 + t) + 0.14 * t * Math.sin(ph) + dz]; }; out.push(skin(c, r, at(0.008), 60), skin(c, r, at(-0.008), 60, true)); }
  return [part(join(...out), { c: (f) => (f.y < 2.4 ? '#8d8875' : f.g % 5 ? '#b2ac97' : '#a49e8a'), v: 0.05, top: 0.05, surf: 'cloth', sway: (_x, y) => Math.max(0, H - y) * 0.045 }), part(tube([[-L / 2 - 0.4, H + 0.08, 0], [0, H - 0.1, 0], [L / 2 + 0.4, H + 0.08, 0]], [0.022], 3), hemp)];
}
/** What they had on their feet. Nobody goes into the river in shoes; somebody has set them out by size. */
function boots(v: number, d: Detail): Prop {
  const q = dice(v + 640), out: Poly[] = [], rows = 3, cols = d ? 6 : 13;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { if (q() < 0.06) continue; const k = 1.12 - (i / cols) * 0.55, x = -1.7 + (i / cols) * 3.5 + (q() - 0.5) * 0.03, z = r * 0.42 + (q() - 0.5) * 0.05; for (const s of d ? [0] : [-0.055, 0.055]) out.push(xf(loft([{ y: 0, rx: 0.048, rz: 0.14, z: 0.04 }, { y: 0.05, rx: 0.045, rz: 0.12, z: 0.03 }, { y: 0.09, rx: 0.042, rz: 0.06, z: -0.03 }, { y: 0.2 + 0.06 * q(), rx: 0.045, rz: 0.05, z: -0.04 }], { n: 5 }), { p: [x + s * k, 0, z], s: k * 1.15, r: [0, (q() - 0.5) * 0.2, 0] })); }
  return [part(join(...out), { c: (f) => ['#4a3a2e', '#3a322c', '#5c4735', '#2f2c2a'][Math.floor(f.g / 23) % 4]!, v: 0.1, top: 0.2, surf: 'cloth' })];
}
/** The one lamp: on a chain from the ridge, low enough to see a needle by. */
const workLamp = (_v: number, d: Detail): Prop => [part(join(tube([[0, 7.6, 0], [0, 2.95, 0]], [0.018], 3), xf(loft([{ y: 2.62, r: 0.36 }, { y: 2.66, r: 0.35 }, { y: 2.86, r: 0.1 }, { y: 2.96, r: 0.05 }], { n: d ? 6 : 12 }), {}), ...(d ? [] : [0, 1, 2].map((i) => { const a = (i / 3) * TAU; return tube([[Math.sin(a) * 0.3, 2.64, Math.cos(a) * 0.3], [Math.sin(a) * 0.12, 2.36, Math.cos(a) * 0.12]], [0.012], 3); })), xf(loft([{ y: 2.3, r: 0.1 }, { y: 2.38, r: 0.14 }], { n: 8 }), {})), { c: '#5a5148', v: 0.08, top: 0.22, surf: 'metal' }), part(xf(loft([{ y: 2.4, r: 0.05 }, { y: 2.47, r: 0.065 }, { y: 2.6, r: 0.01 }], { n: 6 }), {}), flame)];
const two = (make: (v: number, d: Detail) => Prop, more: Partial<Piece>): Piece => ({ build: (v) => make(v, 0), plain: (v) => make(v, 1), bake: true, lod: 34, hide: 140, ...more });
export const SEWING_PIECES: Readonly<Record<string, Piece>> = { abbey_sewing: two(sewing, {}), abbey_board: two(board, { variants: 2 }), abbey_ready: two(ready, {}), abbey_sheets: two(sheets, { variants: 2 }), abbey_boots: two(boots, { variants: 2, lod: 20 }), abbey_worklamp: two(workLamp, {}) };
