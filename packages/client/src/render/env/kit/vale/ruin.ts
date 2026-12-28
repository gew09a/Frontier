import { BUILDS } from '../../../materials/way.ts';
import { standing } from '../ways/craft.ts';
import { RED_STAIR, mulberry32 } from '@frontier/shared';
import { known, block, card, cloth, dome, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { crownTeeth, extrude, iron, merlons, plank, stone, timber, type Detail, hollow } from '../carpentry.ts';
import { vine } from '../curve.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { flames } from '../wreck.ts';
import { bony, sacking, steel, sword } from './street.ts';

/** Bandits, the dead, and the castle: what is left when nobody mends anything. */
const TAU = Math.PI * 2;
const SASH = '#7a2624';
/** Thornkeep's stone: darker and colder than anything the town builds with. */
const dark = (h: number): Paint => stone(h, '#6b6872', '#4f4c56');
const grave: Paint = { ...stone(1.2, '#74746c', '#5a5a55'), surf: 'stone' };

/** Ragged top for a wall that has been falling for a century: heights along x, deterministic. */
const crumble = (seed: number, x: number, amp: number): number => amp * (0.5 + 0.5 * Math.sin(x * 1.7 + seed * 2.1) * Math.cos(x * 0.9 - seed)) + amp * 0.3 * Math.sin(x * 5.3 + seed);

// ── Redsash ─────────────────────────────────────────────────────────────────────

/** Hides and stolen sailcloth over bent poles, a red sash on the front pole so that nobody mistakes whose it is. */
export function banditTent(v: number, d: Detail): Prop {
  const r = mulberry32(v + 77), n = d ? 9 : 16, open = [0.36, TAU - 0.36] as const, c = ['#5c4b3a', '#4e4a3e', '#5b4238'][v % 3]!;
  const skin = (inside: number): Poly => warp(loft([{ y: -0.05, r: 1.95 - inside }, { y: 0.9, r: 1.55 - inside }, { y: 1.7, r: 0.92 - inside }, { y: 2.35, r: 0.32 - inside * 0.5 }], { n, arc: open, thick: 0.05 }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.05 * Math.cos(a * 7) - 0.03 * y; return [x * k, y + 0.06 * Math.cos(a * 7), z * k]; });
  const out: Prop = [part(skin(0), { c: (f) => (f.nx * f.x + f.nz * f.z < 0 ? '#2a211c' : c), v: 0.07, top: 0.12, fade: [0, 1, 0.66], surf: 'cloth' })];
  out.push(part(join(...[0, 1, 2, 3, 4, 5].map((i) => { const a = 0.4 + (i / 5) * (TAU - 0.8), X = Math.sin(a), Z = Math.cos(a); return tube([[X * 1.98, -0.15, Z * 1.98], [X * 0.95, 1.65, Z * 0.95], [-X * 0.22, 2.85 + r() * 0.3, -Z * 0.22]], [0.055, 0.045, 0.025], d ? 4 : 6); })), { ...timber, surf: 'bark' }));
  if (d) return out;
  // Patches, bedding, a boot-worn chest inside; the sash outside.
  out.push(part(join(...[0, 1, 2].map((i) => { const a = 1.3 + i * 1.6 + r() * 0.5, y = 0.6 + r() * 0.6; return xf(block(0.6, 0.55, 0.04), { p: [Math.sin(a) * (1.72 - y * 0.42), y, Math.cos(a) * (1.72 - y * 0.42)], r: [-0.5, a, r() * 0.5] }); })), { c: '#6b5b45', v: 0.1, surf: 'cloth' }), part(xf(block(0.8, 0.22, 1.7, { bev: 0.08 }), { p: [-0.5, 0.1, -0.3], r: [0, 0.2, 0] }), sacking));
  out.push(part(xf(cloth({ w0: 0.34, w1: 0.22, len: 1.3, cols: 2, rows: 5, thick: 0.02, hem: (u) => 0.18 * u }), { p: [0.72, 2.0, 1.32], r: [0.1, 0.4, 0] }), { c: SASH, v: 0.05, surf: 'cloth', sway: (_x, y) => Math.max(0, 2 - y) * 0.16 }));
  return out;
}

/** Crossed stakes over a dead wagon, shields nailed on. Fits 4 m by 1. */
export function barricade(v: number, d: Detail): Prop {
  const r = mulberry32(v + 13), n = d ? 4 : 7, stakes: Poly[] = [], boards: Poly[] = [];
  for (let i = 0; i < (d ? 5 : 9); i++) { const x = -1.85 + (i * 3.7) / (d ? 4 : 8), s = i % 2 ? 1 : -1, H = 1.7 + r() * 0.5; stakes.push(xf(loft([{ y: -0.4, r: 0.085 }, { y: H - 0.35, r: 0.07 }, { y: H, r: 0.006 }], { n }), { p: [x, 0, -s * 0.3], r: [s * (0.38 + r() * 0.14), r(), (r() - 0.5) * 0.3] })); }
  stakes.push(xf(loft([{ y: -2.0, r: 0.09 }, { y: 2.0, r: 0.08 }], { n }), { r: [0, 0, Math.PI / 2 + 0.03], p: [0, 0.82, 0] }));
  for (let i = 0; i < (d ? 2 : 4); i++) boards.push(xf(block(1.5 + r() * 0.8, 0.26, 0.07), { p: [(r() - 0.5) * 1.8, 0.35 + i * 0.27, 0.16 + (i % 2) * 0.05], r: [0, 0, (r() - 0.5) * 0.3] }));
  const out: Prop = [part(join(...stakes), { ...timber, c: (f) => (f.y > 1.35 ? '#7d684c' : '#46372a') }), part(join(...boards), plank)];
  if (!d) out.push(part(xf(loft([{ y: 0, r: 0.46 }, { y: 0.07, r: 0.42 }, { y: 0.13, r: 0.12 }, { y: 0.2, r: 0.1 }], { n: 14 }), { r: [Math.PI / 2 - 0.1, 0, 0.2], p: [0.7 - v * 0.9, 0.85, 0.24] }), { c: v ? SASH : PAL.wood, v: 0.06, surf: 'timber' }), part(xf(cloth({ w0: 0.3, w1: 0.2, len: 0.8, cols: 2, rows: 3 }), { p: [-1.3, 1.5, 0.3] }), { c: SASH, surf: 'cloth', sway: (_x, y) => Math.max(0, 1.5 - y) * 0.2 }));
  return out;
}

/** Curved masonry between two angles, top edge falling as it likes. Thick, hollow behind. */
function shell(R: number, thick: number, y0: number, a0: number, a1: number, n: number, top: (a: number) => number, lean = 0.04): Poly {
  const p: number[] = [], f: number[] = [], g: number[] = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, h = top(a), s = Math.sin(a), c = Math.cos(a), k = R - lean * h; p.push(s * R, y0, c * R, s * k, h, c * k, s * (k - thick), h, c * (k - thick), s * (R - thick), y0, c * (R - thick)); }
  let id = 0;
  const quad = (a: number, b: number, c: number, e: number) => { f.push(a, b, c, a, c, e); g.push(id, id); id++; };
  for (let i = 0; i < n; i++) { const a = i * 4, b = a + 4; quad(a, b, b + 1, a + 1); quad(a + 1, b + 1, b + 2, a + 2); quad(a + 2, b + 2, b + 3, a + 3); }
  quad(0, 1, 2, 3); const e = n * 4; quad(e, e + 3, e + 2, e + 1);
  return known({ p, f, g }, { as: 'shell', size: [R, R, R], wall: { r: R, thick, lean, y0, from: a0, to: a1, top } });
}

/** The tower Rusk holds: half of it still stands, the other half is what one climbs over to get in. */
export function brokenTower(_v: number, d: Detail, open = false): Prop {
  const n = d ? 18 : 36, top = (a: number): number => { const t = (Math.cos(a - 2.7) + 1) / 2; return Math.round((3.0 + 10.2 * t ** 1.3 + crumble(3, a * 2.4, 1.1)) / 0.8) * 0.8 + 0.25 * Math.sin(a * 13); };
  const out: Prop = [part(shell(4.15, 0.95, -0.5, 0.34, TAU - 0.34, n, top, 0.035), stone(9, '#7a7264', '#575147')), part(shell(4.4, 0.4, -0.5, 0.3, TAU - 0.3, d ? 10 : 20, () => 0.7, 0), stone(1, '#6a6357', '#4f4a41'))];
  // Doorway: an arch that no longer carries anything.
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.95, 3.4, 1.25, { y0: -0.3 }), { p: [s * 1.65, 0, 3.75], r: [0, s * 0.36, 0] })), xf(block(1.6, 0.7, 1.1), { p: [-1.1, 3.35, 3.8], r: [0, -0.2, 0.42] })), stone(3, '#6f685a', '#504a41')));
  if (open) {
    // The stair still goes round the inside of the wall, and comes out where the wall has gone: from there they watch both roads. Feet: shared/vale/decks.ts.
    const steps = d ? 8 : 30, F = RED_STAIR;
    out.push(part(join(...Array.from({ length: steps }, (_, i) => { const t = (i + 0.5) / steps, a = F.from + (F.to - F.from) * t, y = F.top * ((i + 1) / steps); return xf(block(((F.to - F.from) / steps) * 3.35, d ? 0.7 : 0.34, 1.34), { p: [Math.sin(a) * 2.56, y - (d ? 0.35 : 0.17), Math.cos(a) * 2.56], r: [0, a, 0] }); })), stone(6, '#7d7566', '#5c554a')));
    out.push(part(join(...Array.from({ length: d ? 3 : 7 }, (_, i) => { const n2 = d ? 3 : 7, a = F.to + ((F.end - F.to) * (i + 0.5)) / n2; return xf(block(((F.end - F.to) / n2) * 3.4, 0.12, 1.6), { p: [Math.sin(a) * 2.7, F.top - 0.06, Math.cos(a) * 2.7], r: [0, a, 0] }); })), plank), part(join(...[F.to + 0.1, (F.to + F.end) / 2, F.end - 0.1].flatMap((a) => [tube([[Math.sin(a) * 2.0, -0.2, Math.cos(a) * 2.0], [Math.sin(a) * 2.0, F.top - 0.1, Math.cos(a) * 2.0]], [0.13, 0.11], 5), tube([[Math.sin(a) * 1.95, F.top - 0.15, Math.cos(a) * 1.95], [Math.sin(a) * 3.4, F.top - 0.15, Math.cos(a) * 3.4]], [0.1, 0.1], 4)]), ...(d ? [] : [F.to + 0.5, F.end - 0.08].map((a) => tube([[Math.sin(a) * 1.96, F.top, Math.cos(a) * 1.96], [Math.sin(a) * 1.96, F.top + 0.75, Math.cos(a) * 1.96]], [0.06, 0.05], 4)))), timber));
    out.push(part(xf(cloth({ w0: 1.7, w1: 1.5, len: 4.2, cols: d ? 2 : 5, rows: d ? 3 : 8, thick: 0.04, hem: (u) => 0.5 * Math.sin(u * 7) }), { p: [Math.sin(1.05) * 4.32, 6.6, Math.cos(1.05) * 4.32], r: [0, 1.05, 0] }), { c: SASH, v: 0.05, surf: 'cloth', sway: (_x, y) => Math.max(0, 6.6 - y) * 0.025 }));
    // In the middle a fire basket; on the landing somebody's blankets, a crate, and a lantern to signal with.
    out.push(part(join(loft([{ y: 0, r: 0.2 }, { y: 0.45, r: 0.12 }, { y: 0.55, r: 0.4 }, { y: 0.72, r: 0.44 }], { n: 9 })), iron), ...flames([0, 0.7, 0], 0.7, 21, d));
    if (d) return out;
    const r = mulberry32(14), a1 = F.to + 0.55, a2 = F.end - 0.35;
    out.push(part(xf(block(0.62, 0.1, 1.35, { bev: 0.04, y0: 0 }), { p: [Math.sin(a1) * 2.75, F.top, Math.cos(a1) * 2.75], r: [0, a1 + 1.57, 0] }), { c: '#6d3a34', v: 0.08, surf: 'cloth' }), part(xf(block(0.5, 0.42, 0.42, { y0: 0 }), { p: [Math.sin(a2) * 2.95, F.top, Math.cos(a2) * 2.95], r: [0, a2, 0] }), plank), part(xf(loft([{ y: 0.42, r: 0.09 }, { y: 0.66, r: 0.1 }], { n: 6 }), { p: [Math.sin(a2) * 2.95, F.top, Math.cos(a2) * 2.95] }), { c: '#ff9a58', glow: 1, v: 0, surf: 'none' }));
    out.push(part(join(...Array.from({ length: 15 }, (_, i) => { const a = 0.9 + i * 0.36, k = 0.3 + r() * 0.42; return xf(block(k * 1.3, k, k, { bev: 0.05 }), { p: [Math.sin(a) * (4.5 + r() * 0.5), k * 0.3, Math.cos(a) * (4.5 + r() * 0.5)], r: [r() - 0.5, r() * 6, r() - 0.5] }); })), stone(1.4, '#77705f', '#575147')));
    return out;
  }
  // Floors that are not there any more, a gallery that nearly is.
  out.push(part(join(...[-1.9, -0.7, 0.5, 1.6].map((x, i) => tube([[x, 5.4, -3.3], [x * 0.92, 5.3 - i * 0.12, -0.6 + (i % 2) * 1.5]], [0.17, 0.14], d ? 4 : 7)), ...(d ? [] : [-2.6, -2.0, -1.4].map((z) => xf(block(4.6, 0.1, 0.5), { p: [0, 5.58, z], r: [0, 0, 0.02 * z] })))), timber));
  out.push(part(xf(cloth({ w0: 1.7, w1: 1.5, len: 4.2, cols: d ? 2 : 5, rows: d ? 3 : 8, thick: 0.04, hem: (u) => 0.5 * Math.sin(u * 7) }), { p: [-3.15, 8.6, 2.05], r: [0.04, -1.0, 0] }), { c: SASH, v: 0.05, surf: 'cloth', sway: (_x, y) => Math.max(0, 8.6 - y) * 0.025 }));
  if (d) return out;
  const r = mulberry32(14), fallen: Poly[] = [];
  for (let i = 0; i < 26; i++) { const a = -0.44 + r() * 1.7 + (i % 3 ? 0 : 2.4), q = 2.6 + r() * 2.1, k = 0.4 + r() * 0.5; fallen.push(xf(block(k * 1.3, k, k, { bev: 0.05 }), { p: [Math.sin(a) * q, k * 0.3, Math.cos(a) * q], r: [r() - 0.5, r() * 6, r() - 0.5] })); }
  out.push(part(join(...fallen.filter((p) => !(Math.abs(p.p[0]!) < 1.5 && p.p[2]! > 2))), stone(1.4, '#77705f', '#575147')), part(join(...[[1.9, 3.0], [2.5, 7.4], [3.2, 4.0], [2.9, 10.0]].map(([a, y]) => xf(block(0.36, 1.2, 1.3), { p: [Math.sin(a!) * 3.55, y!, Math.cos(a!) * 3.55], r: [0, a!, 0] }))), { c: '#15120f', surf: 'none' }));
  out.push(part(join(...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = 2.0 + i * 0.24; return xf(block(1.15, 0.24, 0.7), { p: [Math.sin(a) * 2.75, 0.4 + i * 0.58, Math.cos(a) * 2.75], r: [0, a, 0] }); })), stone(6, '#6f685a', '#504a41')));
  return out;
}

export function lootPile(v: number, d: Detail): Prop {
  const r = mulberry32(v + 29), out: Prop = [], n = d ? 5 : 10;
  // A chest that was opened with an axe.
  out.push(part(join(xf(block(1.0, 0.5, 0.62, { y0: 0 }), { p: [-0.2, 0, -0.15], r: [0, 0.25, 0] }), xf(extrude([[-0.31, 0], [0.31, 0], [0.24, 0.2], [0, 0.29], [-0.24, 0.2]], -0.5, 0.5), { p: [-0.34, 0.62, -0.5], r: [-1.1, 0.25, 0] })), { ...plank, c: '#5a3c28' }));
  out.push(part(join(...[-0.36, 0.36].map((x) => xf(block(0.09, 0.54, 0.68, { y0: 0 }), { p: [-0.2 + x * 0.97, 0, -0.15 - x * 0.25], r: [0, 0.25, 0] }))), iron), part(xf(rock(r, 0.42, { detail: 1, cuts: 0, rough: 0.12, squash: [1, 0.42, 0.62] }), { p: [-0.2, 0.5, -0.15], r: [0, 0.25, 0] }), { c: '#a8823c', v: 0.16, top: 0.24, glow: 0.08, surf: 'metal' }));
  out.push(part(join(xf(rock(r, 0.34, { detail: 1, cuts: 0, rough: 0.06, squash: [1, 0.9, 0.9] }), { p: [0.66, 0.27, 0.1] }), xf(rock(r, 0.28, { detail: 1, cuts: 0, rough: 0.06 }), { p: [0.5, 0.24, 0.6] }), xf(rock(r, 0.3, { detail: 1, cuts: 0, rough: 0.06, squash: [1.2, 0.7, 0.9] }), { p: [-0.8, 0.2, 0.42] })), sacking));
  if (d) return out;
  out.push(part(join(xf(loft([{ y: 0, r: 0.13 }, { y: 0.03, r: 0.13 }, { y: 0.06, r: 0.035 }, { y: 0.4, r: 0.03 }, { y: 0.44, r: 0.09 }], { n }), { p: [0.1, 0, 0.72] }), xf(loft([{ y: 0, r: 0.09 }, { y: 0.02, r: 0.03 }, { y: 0.14, r: 0.03 }, { y: 0.17, r: 0.1 }, { y: 0.32, r: 0.12 }], { n }), { p: [-0.32, 0.09, 0.66], r: [0, 0, 1.4] }), ...Array.from({ length: 14 }, () => { const a = r() * 1.8 - 0.9, q = 0.45 + r() * 0.5; return xf(loft([{ y: 0, r: 0.045 }, { y: 0.015, r: 0.045 }], { n: 6 }), { p: [Math.sin(a) * q, 0.01, Math.cos(a) * q], r: [r() * 0.3, 0, r() * 0.3] }); })), { c: '#a8823c', v: 0.1, top: 0.22, glow: 0.06, surf: 'metal' }), part(xf(sword(1.1), { r: [0.2, 0.4, 2.75], p: [0.9, 1.0, -0.4] }), steel));
  return out;
}

// ── The Barrowfield ─────────────────────────────────────────────────────────────

/** A house for the dead, half in its mound. The door stands open a hand's breadth, and there is light in the gap. */
export function crypt(_v: number, d: Detail, open = false): Prop {
  const n = d ? 6 : 12, S = stone(4, '#6d6b64', '#504e4a'), out: Prop = [];
  out.push(part(open && !d ? join(hollow(5.0, 6.2, -0.4, 3.0, 0.38, [0, 1.8, 2.7]), hollow(5.3, 6.7, -0.35, 0.15, 0.5, [0, 1.8, 1])) : join(block(5.0, 3.4, 6.2, { y0: -0.4, tx: 0.97, tz: 0.98 }), xf(block(5.3, 0.5, 6.7, { y0: -0.35 }), {})), S), part(xf(extrude([[-2.75, 3.0], [2.75, 3.0], [2.75, 3.3], [0, 4.75], [-2.75, 3.3]], -3.35, 3.35), { r: [0, Math.PI / 2, 0] }), { ...S, c: (f) => (f.ny > 0.4 ? '#56584a' : '#6d6b64') }));
  out.push(part(join(...[-1, 1].flatMap((s) => (open ? [1.36, 2.24] : [1.05, 2.15]).map((x) => xf(loft([{ y: 0.1, r: 0.33 }, { y: 0.3, r: 0.26 }, { y: 2.6, r: 0.22 }, { y: 2.8, r: 0.32 }, { y: 2.98, r: 0.34 }], { n }), { p: [s * x, 0, 3.12] }))), ...(open ? [] : [0, 1].map((i) => xf(block(4.6 - i * 0.5, 0.18, 0.7 - i * 0.24, { y0: 0 }), { p: [0, i * 0.17, 3.45] })))), { ...S, surf: 'stone' }));
  // One leaf stands against the wall, the other has come off and lies where it fell.
  if (open && !d) out.push(part(join(xf(block(0.86, 2.5, 0.12, { y0: 0.05 }), { p: [-1.16, 0, 3.56], r: [0, -1.25, 0.03] }), xf(block(0.86, 2.4, 0.12, { y0: 0 }), { p: [1.9, 0.12, 5.6], r: [Math.PI / 2 - 0.03, 0.4, 0] })), { ...iron, c: '#4a504c' }));
  else out.push(part(xf(block(1.5, 2.45, 0.16, { y0: 0.2 }), { p: [0, 0, 3.02] }), { c: '#7fb08a', glow: 0.75, v: 0.05, surf: 'none' }), part(join(xf(block(0.72, 2.45, 0.14, { y0: 0.2 }), { p: [-0.38, 0, 3.12] }), xf(block(0.72, 2.45, 0.14, { y0: 0.2 }), { p: [0.52, 0, 3.24], r: [0, -0.32, 0.02] })), { ...iron, c: '#3d4340' }));
  out.push(part(join(xf(block(0.7, 0.86, 0.12), { p: [0, 3.72, 3.36] })), { c: '#3c3b39', surf: 'none' }), part(xf(rock(mulberry32(8), 0.24, { detail: 1, cuts: 1, squash: [0.85, 1, 0.7] }), { p: [0, 3.78, 3.42] }), bony));
  if (d) return out;
  const r = mulberry32(31);
  // Roots and turf creeping down over the roof, a crack in the corner.
  out.push(part(join(...Array.from({ length: 9 }, (_, i) => { const x = -2.4 + i * 0.6, z = -2.6 + r() * 4.8, s = x > 0 ? 1 : -1; return tube([[x * 0.5, 4.5 - Math.abs(x) * 0.3, z], [x, 3.75 - Math.abs(x) * 0.12, z + 0.2], [s * 2.75, 2.7, z + 0.1], [s * 2.62, 0.6 + r() * 1.4, z + (r() - 0.5) * 0.7]], [0.05, 0.07, 0.05, 0.01], 5); })), { c: '#37302a', surf: 'bark' }), part(join(...Array.from({ length: 8 }, () => xf(rock(r, 0.5 + r() * 0.35, { detail: 1, cuts: 0, rough: 0.2, squash: [1.3, 0.35, 1.2] }), { p: [(r() - 0.5) * 3.6, 4.0 - r() * 0.3, -2.9 + r() * 3.4] }))), { c: '#4a4f38', v: 0.1, surf: 'turf' }));
  return out;
}

export function gravestone(v: number, d: Detail): Prop {
  const out: Prop = [], bev = d ? {} : { bev: 0.05 }, n = d ? 5 : 9;
  if (v === 0) out.push(part(xf(warp(block(0.62, 1.15, 0.17, { y0: -0.2, ...bev, n: 8 }), (x, y, z) => [x * (y > 0.6 ? 0.86 : 1), y + (y > 0.8 ? 0.12 * Math.cos(x * 4) : 0), z]), { r: [-0.09, 0, 0.06] }), grave));
  else if (v === 1) out.push(part(xf(join(block(0.19, 1.35, 0.17, { y0: -0.2, ...bev }), xf(block(0.72, 0.19, 0.17, bev), { p: [0, 0.78, 0] }), ...(d ? [] : [xf(tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * TAU; return [Math.sin(a) * 0.23, 0.78 + Math.cos(a) * 0.23, 0]; }), Array.from({ length: 9 }, () => 0.04), 5), {})])), { r: [0.05, 0, -0.1] }), grave));
  else if (v === 2) out.push(part(join(xf(block(0.6, 0.55, 0.18, { y0: -0.2, ...bev }), { r: [0, 0, 0.05] }), xf(block(0.56, 0.6, 0.17, bev), { p: [0.18, 0.09, 0.42], r: [1.45, 0.3, 0] })), grave));
  else out.push(part(join(block(0.62, 0.3, 0.5, { y0: -0.12, ...bev }), xf(loft([{ y: 0.15, r: 0.2 }, { y: 0.95, r: 0.13 }, { y: 1.1, r: 0.01 }], { n: 4 }), { r: [0, 0, 0.05] })), grave));
  // The mound in front of it; some have been opened from below.
  out.push(part(xf(rock(mulberry32(v + 3), 1, { detail: d ? 0 : 1, cuts: 0, rough: 0.1 }), { s: [0.42, 0.13, 0.85], p: [0, 0, 1.0] }), { c: v === 2 ? '#3a2f27' : '#4a4635', v: 0.06, surf: 'earth' }));
  if (!d && v === 0) out.push(part(join(xf(loft([{ y: 0, r: 0.045 }, { y: 0.13, r: 0.04 }], { n }), { p: [0.2, 0.06, 0.4] })), { c: '#a89c80', glow: 0.1, surf: 'none' }), part(xf(loft([{ y: 0, r: 0.012 }, { y: 0.04, r: 0.026 }, { y: 0.12, r: 0.002 }], { n: 5 }), { p: [0.2, 0.2, 0.4] }), { c: '#ffb457', glow: 1, surf: 'none', sway: (_x, y) => 10 + Math.max(0, y - 0.2) * 0.1 }));
  return out;
}

/** Dug this winter: raw earth, two boards for a cross, whatever the living could spare. */
export function freshGrave(v: number, d: Detail): Prop {
  const r = mulberry32(v + 11), lean = (r() - 0.5) * 0.22, out: Prop = [
    part(warp(rock(r, 1, { detail: d ? 1 : 2, cuts: 0, rough: 0.12 }), (x, y, z) => [x * 0.55, Math.max(-0.2, y) * 0.3, z * 1.05]), { c: '#46382c', v: 0.05, surf: 'earth' }),
    part(xf(join(block(0.13, 1.25, 0.06, { y0: -0.25 }), xf(block(0.68, 0.12, 0.05), { p: [0, 0.72, 0.05], r: [0, 0, lean * 0.6] })), { p: [0, 0, -1.05], r: [-0.06, 0, lean] }), plank),
  ];
  if (d) return out;
  out.push(part(join(...Array.from({ length: 6 }, () => xf(rock(r, 0.1 + r() * 0.08, { detail: 1, cuts: 2 }), { p: [(r() - 0.5) * 1.3, 0.03, (r() - 0.5) * 2.3] }))), { ...grave, c: '#77715f' }));
  // A helmet, a candle, or nothing.
  if (v === 0) out.push(part(xf(loft([{ y: 0, r: 0.17 }, { y: 0.1, r: 0.18 }, { y: 0.22, r: 0.1 }, { y: 0.26, r: 0.01 }], { n: 10 }), { p: [0.05, 0.24, -0.45], r: [0.2, 0, 0.15] }), steel));
  if (v === 1) out.push(part(xf(loft([{ y: 0, r: 0.05 }, { y: 0.16, r: 0.045 }], { n: 7 }), { p: [0.1, 0.26, -0.5] }), { c: '#a89c80', surf: 'none' }), part(xf(loft([{ y: 0, r: 0.012 }, { y: 0.05, r: 0.03 }, { y: 0.14, r: 0.002 }], { n: 5 }), { p: [0.1, 0.43, -0.5] }), { c: '#ffb457', glow: 1, surf: 'none', sway: (_x, y) => 10 + Math.max(0, y - 0.42) * 0.12 }));
  return out;
}

/** A gibbet: the post, the arm, an iron cage that turns in the wind. Empty, for now. */
export function gibbet(_v: number, d: Detail): Prop {
  const n = d ? 5 : 8, hang = (_x: number, y: number) => Math.max(0, 4.2 - y) * 0.03, cage: Poly[] = [];
  for (let i = 0; i < (d ? 5 : 8); i++) { const a = (i / (d ? 5 : 8)) * TAU, X = Math.sin(a), Z = Math.cos(a); cage.push(vine([[0, 3.62, 0], [X * 0.3, 3.4, Z * 0.3], [X * 0.36, 2.6, Z * 0.36], [X * 0.27, 1.95, Z * 0.27], [0, 1.78, 0]], [0.02, 0.022, 0.022, 0.022, 0.018], 4, 2)); }
  for (const [y, q] of [[3.35, 0.32], [2.65, 0.37], [2.05, 0.3]] as const) cage.push(loft([{ y, r: q }, { y: y + 0.05, r: q }], { n: d ? 7 : 14, capTop: false, capBot: false }));
  const out: Prop = [part(join(tube([[0, -0.5, 0], [0.04, 2.2, 0], [0, 4.6, 0]], [0.19, 0.16, 0.13], n), xf(block(1.9, 0.18, 0.18), { p: [0.75, 4.3, 0] }), xf(block(0.13, 1.35, 0.13), { p: [0.45, 3.85, 0], r: [0, 0, -0.82] }), ...[0, 1, 2].map((i) => { const a = i * 2.1; return tube([[Math.sin(a) * 0.75, -0.1, Math.cos(a) * 0.75], [0, 0.95, 0]], [0.08, 0.07], n); })), timber)];
  out.push(part(xf(join(...cage, tube([[0, 4.25, 0], [0, 3.6, 0]], [0.022, 0.022], 4)), { p: [1.45, 0, 0] }), { ...iron, sway: hang }));
  if (!d) out.push(part(join(...[0, 1, 2, 3].map((i) => { const a = i * 1.7; return xf(rock(mulberry32(i + 5), 0.2, { detail: 1, cuts: 3 }), { p: [Math.sin(a) * 0.4, 0.04, Math.cos(a) * 0.4] }); })), { ...grave, c: '#6d6759' }));
  return out;
}

export function ironFence(v: number, d: Detail): Prop {
  const r = mulberry32(v + 44), bars: Poly[] = [], n = d ? 7 : 15, bend = v === 1;
  for (let i = 0; i < n; i++) {
    const x = -1.88 + (i * 3.76) / (n - 1);
    if (bend && i > n * 0.45 && i < n * 0.65) continue;
    const t = bend ? Math.exp(-((i - n * 0.55) ** 2) / 8) * 0.5 * (i < n * 0.55 ? -1 : 1) : 0, h = 1.35 + (i % 2) * 0.12;
    bars.push(tube([[x, -0.1, 0], [x + t * 0.5, h * 0.6, 0], [x + t, h, r() * 0.1 - 0.05], [x + t, h + 0.16, 0]], [0.026, 0.024, 0.032, 0.002], d ? 3 : 5));
  }
  const rails = bend ? [[-1.95, 0.1], [0.62, 1.95]] : [[-1.95, 1.95]];
  for (const [a, b] of rails as [number, number][]) for (const y of [0.22, 1.18]) bars.push(xf(block(b - a, 0.05, 0.045), { p: [(a + b) / 2, y - (bend && a > 0 ? 0.08 : 0), 0], r: [0, 0, bend ? (a > 0 ? -0.05 : 0.04) : 0] }));
  return [part(join(...bars), { ...iron, c: '#353538', v: 0.08 }), part(join(...[-1.95, 1.95].map((x) => join(xf(block(0.34, 1.35, 0.34, { y0: -0.2, tx: 0.9, tz: 0.9 }), { p: [x, 0, 0] }), xf(loft([{ y: 1.12, r: 0.24 }, { y: 1.2, r: 0.24 }, { y: 1.4, r: 0.02 }], { n: 4 }), { p: [x, 0, 0] })))), stone(1.2, '#6a6862', '#504e4a'))];
}

/** She has been weeping over the gate for so long that her face has gone. */
export function angelStatue(v: number, d: Detail): Prop {
  const n = d ? 7 : 13, S: Paint = { ...stone(3.4, '#7c7d76', '#5d5e59'), surf: 'stone' }, out: Prop = [];
  out.push(part(join(block(1.5, 0.45, 1.5, { y0: -0.2, bev: 0.06 }), block(1.15, 0.75, 1.15, { y0: 0.24, tx: 0.88, tz: 0.88, bev: 0.04 })), S));
  out.push(part(join(warp(loft([{ y: 0.95, rx: 0.5, rz: 0.46 }, { y: 1.6, rx: 0.33, rz: 0.3 }, { y: 2.2, rx: 0.27, rz: 0.22 }, { y: 2.65, rx: 0.36, rz: 0.22 }, { y: 2.8, rx: 0.13, rz: 0.13 }], { n }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + (y < 1.8 ? 0.09 * Math.sin(a * 7) * (1.9 - y) : 0); return [x * k, y, z * k]; }), xf(rock(mulberry32(2), 0.17, { detail: 1, cuts: 0, rough: 0.04, squash: [0.9, 1.15, 0.95] }), { p: [0, 2.94, 0.1], r: [0.5, 0, 0] }), ...[-1, 1].map((s) => tube([[s * 0.33, 2.6, 0.02], [s * 0.38, 2.2, 0.26], [s * 0.07, 2.42, 0.4]], [0.1, 0.085, 0.06], d ? 4 : 7))), S));
  // Wings: an arm of stone from the shoulder up and out, and from it feathers that hang over each other. One is broken off short.
  const wing = (s: number, k: number): Poly => {
    const n = d ? 4 : 9, arm = (t: number): V3 => [s * (0.14 + t * 0.66), 2.62 + 0.72 * Math.sin(t * 2.3) * k, -0.22 - t * 0.14], out = [tube(Array.from({ length: d ? 3 : 6 }, (_, i) => arm(i / (d ? 2 : 5))), Array.from({ length: d ? 3 : 6 }, (_, i) => 0.105 - 0.055 * (i / (d ? 2 : 5))), d ? 4 : 7)];
    for (const [rows, long, thick] of d ? [[1, 1, 0.05]] as const : [[1, 1, 0.035], [0, 0.46, 0.05]] as const) for (let i = 0; i < n; i++) {
      const t = i / (n - 1), l = (1.85 - t * 1.0) * k * long, w = 0.125, at = arm(t);
      out.push(xf(dome([[-w * 0.6, 0.06], [-w, -l * 0.45], [-w * 0.62, -l * 0.88], [0, -l], [w * 0.62, -l * 0.88], [w, -l * 0.45], [w * 0.6, 0.06]], [{ s: 1, z: 0 }, { s: 0.8, z: thick }]), { p: [at[0], at[1], at[2] + (rows ? -0.02 : 0.035) + 0.012 * (i % 2)], r: [0.1, s * 0.3, s * (0.06 + t * 0.4)] }));
    }
    return join(...out);
  };
  out.push(part(join(wing(-1, 1), wing(1, v === 0 ? 0.55 : 1)), S));
  return out;
}

// ── Thornkeep ───────────────────────────────────────────────────────────────────

/** Six metres of curtain wall, crumbling from the top down. */
export function castleWall(v: number, d: Detail): Prop {
  const n = d ? 5 : 12, W = 6.02, cols: Poly[] = [], out: Prop = [];
  for (let i = 0; i < n; i++) { const w = W / n, x = -W / 2 + (i + 0.5) * w, bite = v === 1 ? 2.6 * Math.exp(-((x - 0.8) ** 2) / 1.6) : v === 2 ? 1.0 : 0, h = 5.4 - bite - Math.abs(crumble(v + 1, x, v === 0 ? 0.35 : 0.8)); cols.push(xf(block(w + 0.02, h + 0.5, 1.72, { y0: -0.5, tz: 0.88, bev: 0 }), { p: [x, 0, 0] })); }
  if (BUILDS) { const m = d ? 5 : 15, w = W / m; cols.length = 0; cols.push(standing(Array.from({ length: m }, (_, i) => { const x = -W / 2 + i * w, mid = x + w / 2, bite = v === 1 ? 2.6 * Math.exp(-((mid - 0.8) ** 2) / 1.6) : v === 2 ? 1.0 : 0, h = Math.round((5.4 - bite - Math.abs(crumble(v + 1, mid, v === 0 ? 0.3 : 0.8)) * 0.8) / 0.3) * 0.3; return [[x, -0.5, h], [x + w, -0.5, h]] as const; }).flat(), 1.72, 0.88)); }
  out.push(part(join(...cols), dark(5)));
  // Merlons that are left.
  if (v !== 1) out.push(part(join(...[-2.35, -0.8, 0.75, 2.3].filter((_, i) => v === 0 ? i !== 2 : i === 0).map((x) => xf(block(0.85, 0.95, 0.6, { y0: 5.0 }), { p: [x, v === 2 ? -0.8 : 0, 0.42] }))), dark(20)));
  if (d) return out;
  const r = mulberry32(v + 87);
  out.push(part(join(...Array.from({ length: v === 1 ? 8 : 4 }, () => { const k = 0.3 + r() * 0.3; return xf(block(k * 1.3, k, k, { bev: 0.05 }), { p: [(r() - 0.5) * 5, k * 0.25, (r() > 0.4 ? 1 : -1) * (0.95 + r() * 0.25)], r: [r() * 0.6, r() * 6, r() * 0.6] }); }), xf(block(0.95, 4.2, 0.6, { y0: -0.4, tz: 0.3 }), { p: [-2.1, 0, 0.88] })), dark(4)));
  // Black ivy has more hold on it than the mortar.
  out.push(part(join(...[0, 1, 2].map((i) => { const x = -1.6 + i * 1.4 + r(), h = v === 1 && Math.abs(x - 0.8) < 1.7 ? 0.42 : 0.86; return vine([[x, -0.2, 0.98], [x + 0.35, 1.3 * h, 0.95], [x - 0.1, 2.6 * h, 0.9], [x + 0.5, 3.7 * h, 0.86], [x + 0.3, 4.6 * h, 0.84]], [0.09, 0.075, 0.055, 0.035, 0.006], 5, 3); })), { c: '#2a2329', v: 0.08, surf: 'bark' }));
  return out;
}

export function castleTower(v: number, d: Detail): Prop {
  const n = d ? 9 : 18, out: Prop = [], broken = v === 1;
  if (broken) out.push(part(shell(2.75, 0.8, -0.5, 0, TAU, n, (a) => 7.0 + 3.6 * Math.cos(a - 1.2) + crumble(5, a * 2, 1.0), 0.03), dark(9)));
  else {
    out.push(part(loft([{ y: -0.5, r: 2.95 }, { y: 1.2, r: 2.72 }, { y: 10.2, r: 2.42 }, { y: 10.9, r: 2.95 }, { y: 11.7, r: 2.95 }], { n }), dark(10)), part(crownTeeth(2.72, 11.7, d ? 7 : 11, 0.8), dark(30)));
    // What is left of its roof: ribs and a few slates.
    out.push(part(join(...Array.from({ length: d ? 5 : 8 }, (_, i) => { const a = (i / (d ? 5 : 8)) * TAU; return tube([[Math.sin(a) * 2.3, 11.9, Math.cos(a) * 2.3], [Math.sin(a) * 0.12, 16.0 - (i % 3) * 0.7, Math.cos(a) * 0.12]], [0.12, 0.07], 5); })), timber), part(loft([{ y: 12.2, r: 2.35 }, { y: 14.4, r: 1.05 }], { n: d ? 8 : 14, arc: [0.6, 3.9], thick: 0.12 }), { c: '#33303a', v: 0.08, surf: 'slate' }));
  }
  out.push(part(join(...[0, 1, 2].map((i) => { const a = i * 2.1 + 0.5; return xf(block(0.32, 1.3, 0.5), { p: [Math.sin(a) * 2.48, broken ? 2.6 : 4.6 + (i % 2) * 2.0, Math.cos(a) * 2.48], r: [0, a, 0] }); })), { c: v === 2 ? '#a24a7a' : '#121016', glow: v === 2 ? 0.7 : 0, surf: 'none' }));
  if (d) return out;
  const r = mulberry32(v + 3);
  out.push(part(join(...Array.from({ length: 5 }, (_, i) => { const a = i * 1.3 + r(), at = (t: number, y: number, R: number): V3 => [Math.sin(a + t) * R, y, Math.cos(a + t) * R]; return vine([at(0, -0.3, 3.1), at(0.25, 2.2, 2.85), at(0.02, broken ? 3.2 : 4.6, 2.72), at(0.3, broken ? 3.9 : 6.8 + r() * 2, 2.6)], [0.13, 0.1, 0.07, 0.01], 6); })), { c: '#2a2329', v: 0.08, surf: 'bark' }));
  return out;
}

/** Portcullis jammed half way, one leaf of the door lying in the mud. */
export function castleGate(_v: number, d: Detail): Prop {
  const n = d ? 8 : 14, out: Prop = [];
  for (const s of [-1, 1]) out.push(part(xf(loft([{ y: -0.5, rx: 0.98, rz: 1.55, sq: 0.6 }, { y: s > 0 ? 7.6 : 8.4, rx: 0.88, rz: 1.38, sq: 0.6 }, { y: s > 0 ? 8.0 : 8.9, rx: 1.1, rz: 1.62, sq: 0.6 }, { y: s > 0 ? 8.5 : 9.7, rx: 1.1, rz: 1.62, sq: 0.6 }], { n }), { p: [s * 3.95, 0, 0] }), dark(8)));
  const arch: Poly[] = [xf(block(6.4, 1.9, 2.0, { y0: 5.4 }), {}), ...[-1, 1].flatMap((s) => [xf(block(0.85, 1.3, 1.95, { y0: 0 }), { p: [s * 2.65, 4.3, 0] }), xf(block(0.8, 0.75, 1.95, { y0: 0 }), { p: [s * 1.9, 4.75, 0] })])];
  out.push(part(join(...arch), dark(7)), part(join(xf(merlons(3.4, 7.3, 0.7, d, 0.8), { p: [-1.4, 0, 0] })), dark(30)));
  out.push(part(join(...[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((x) => xf(loft([{ y: 3.55 - 0.03 * x * x, r: 0.006 }, { y: 3.9, r: 0.085 }, { y: 5.6, r: 0.085 }], { n: 4 }), { p: [x, x * 0.05, 0.3] })), ...[4.3, 4.95].map((y) => xf(block(5.2, 0.13, 0.13), { p: [0, y, 0.3], r: [0, 0, 0.05] }))), { ...iron, c: '#38343a' }));
  // Two torn banners in a colour nobody wears any more.
  out.push(...[-1, 1].map((s): Prop[number] => part(xf(cloth({ w0: 1.1, w1: 0.95, len: 3.6 - s * 0.6, cols: d ? 2 : 5, rows: d ? 3 : 8, thick: 0.04, hem: (u) => 0.5 * Math.sin(u * 8 + s) }), { p: [s * 3.95, 6.9, 1.62] }), { c: '#4a2f55', v: 0.06, surf: 'cloth', sway: (_x, y) => Math.max(0, 6.9 - y) * 0.03 })));
  if (d) return out;
  out.push(part(join(xf(block(2.5, 0.2, 3.9), { p: [2.0, 0.12, 3.2], r: [0.03, 0.5, 0.05] }), xf(block(0.2, 4.4, 2.6, { y0: 0 }), { p: [-2.98, 0.05, -2.0], r: [0, 0, 0.06] })), { ...plank, c: '#3d3029' }));
  const r = mulberry32(66);
  out.push(part(join(...[0, 1, 2, 3, 4].map((i) => { const s = i % 2 ? 1 : -1, x = s * (3.2 + r() * 1.4); return vine([[x, -0.3, 1.75], [x - s * 0.5, 2.2, 1.68], [x + s * 0.2, 4.6, 1.5], [x - s * 1.5, 6.4, 1.2]], [0.16, 0.12, 0.08, 0.01], 6); })), { c: '#2a2329', v: 0.08, surf: 'bark' }));
  return out;
}

/** The seat somebody still sits on. Backs of stone thorn, a cold light where the crown of it was. */
export function throneRuin(_v: number, d: Detail): Prop {
  const S = dark(4), out: Prop = [], r = mulberry32(17);
  out.push(part(join(xf(block(5.2, 0.34, 2.0, { y0: -0.1 }), {}), xf(block(4.0, 0.3, 1.8, { y0: 0.22 }), { p: [0, 0, -0.1] }), xf(block(1.9, 0.75, 1.15, { y0: 0.5 }), { p: [0, 0, -0.2] }), ...[-1, 1].map((s) => xf(block(0.36, 0.72, 1.1, { y0: 1.2, ...(d ? {} : { bev: 0.05 }) }), { p: [s * 0.86, 0, -0.2] })), xf(block(1.95, 3.0, 0.42, { y0: 0.6, tx: 0.72 }), { p: [0, 0, -0.72] })), S));
  // Spires of the back, like fingers; the outer two are broken.
  out.push(part(join(...[[-1.15, 3.2, 0.24], [-0.62, 4.7, 0.26], [0, 5.5, 0.3], [0.62, 4.6, 0.26], [1.15, 2.6, 0.24]].map(([x, h, w]) => xf(loft([{ y: 0.5, r: w! * 1.2 }, { y: h! * 0.7, r: w! * 0.8 }, { y: h!, r: h! > 4 ? 0.02 : w! * 0.6, tx: h! > 4 ? 0 : 0.6 }], { n: d ? 4 : 6 }), { p: [x!, 0, -0.8], r: [0, 0, -x! * 0.09] }))), { ...S, surf: 'stone' }));
  out.push(part(xf(loft([{ y: -0.32, r: 0.02 }, { y: 0, r: 0.24 }, { y: 0.32, r: 0.02 }], { n: 6 }), { p: [0, 3.9, -0.42] }), { c: '#d06aa8', glow: 0.9, surf: 'none' }), part(xf(block(1.5, 0.12, 0.95), { p: [0, 1.3, -0.12] }), { c: '#4a1f33', v: 0.06, surf: 'cloth' }));
  if (!d) out.push(part(join(...Array.from({ length: 7 }, () => { const s = r() > 0.5 ? 1 : -1, x = s * (1.0 + r() * 1.4); return vine([[x, 0, 0.7 - r()], [x * 0.8, 1.3 + r(), -0.2 - r() * 0.4], [x * 0.35, 2.6 + r() * 1.2, -0.55], [x * 0.7, 3.4 + r() * 1.2, -0.7]], [0.1, 0.08, 0.05, 0.008], 6, 3); })), { c: '#2c232b', v: 0.08, surf: 'bark' }), part(join(...[-1, 1].map((s) => xf(rock(r, 0.17, { detail: 1, cuts: 1, squash: [0.85, 1, 1.05] }), { p: [s * 2.0, 0.36, 0.5], r: [0, s, 0] }))), bony));
  return out;
}

/** Brambles as thick as an arm, rearing up and curling over one another, thorns like daggers. */
export function thornWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 50), stems: Poly[] = [], thorns: Poly[] = [], N = d ? 6 : 9;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + r() * 0.5, H = 1.5 + r() * 1.9, q = 0.35 + r() * 0.85, spin = (r() > 0.5 ? 1 : -1) * (0.7 + r() * 0.9), thick = 0.085 + r() * 0.075;
    // Up, over, and curling back in on itself like a claw.
    const at = (t: number, y: number, R: number): V3 => [Math.sin(a + spin * t) * R, y, Math.cos(a + spin * t) * R], curl = 0.5 + r() * 0.35;
    const pts: V3[] = [at(0, -0.3, q), at(0.2, H * 0.45, q + 0.3), at(0.5, H * 0.92, q + 0.35), at(0.9, H, q + 0.75), at(1.2, H * 0.72, q + 0.95), at(1.35, H * 0.72 - curl * 0.8, q + 0.62), at(1.3, H * 0.72 - curl * 0.35, q + 0.35)];
    stems.push(vine(pts, [thick, thick * 0.95, thick * 0.82, thick * 0.66, thick * 0.48, thick * 0.3, 0.008], d ? 4 : 5, 2));
    if (!d) for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) { const p = pts[k]!, e = pts[k + 1]!, t = 0.25 + j * 0.45, s: V3 = [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t, p[2] + (e[2] - p[2]) * t], c = r() * TAU, l = 0.18 + r() * 0.14; if (s[1] > 0) thorns.push(tube([s, [s[0] + Math.sin(c) * l, s[1] + (r() - 0.2) * 0.16, s[2] + Math.cos(c) * l]], [0.038, 0.002], 3)); }
  }
  const out: Prop = [part(join(...stems), { c: '#4a3f44', v: 0.08, top: 0.2, surf: 'bark' })];
  if (thorns.length) out.push(part(join(...thorns), { c: '#85757a', v: 0.08, surf: 'bone' }));
  // What leaves it has are the colour of old blood.
  const twigs: Poly = { p: [], f: [], g: [], uv: [], crease: 0 };
  for (let i = 0; i < (d ? 7 : 16); i++) { const a = r() * TAU, q = 0.5 + r() * 0.8, y = 0.2 + r() * 1.7, k = d ? 1.3 : 0.95; card('twigs', [Math.sin(a) * q, y, Math.cos(a) * q], [Math.sin(a) + r() - 0.5, 0.6 + r() * 0.6, Math.cos(a) + r() - 0.5], [r() - 0.5, r() * 0.4, r() - 0.5], k, k, twigs); }
  out.push(part(twigs, { c: '#6a4450', v: 0.16, top: 0, round: [0, 0.2, 0], sway: (_x, y) => Math.max(0, y) * 0.012 }));
  return out;
}
