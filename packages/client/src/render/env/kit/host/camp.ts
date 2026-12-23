import type { HostStructureKind } from '@frontier/shared';
import type { KitEntry } from '../structures.ts';
import { ASH, ASH_DARK, CANVAS, CLAY, EMBER, IRON, ROPE, SAWN, TAR, TARRED, TAU, WHITE, add, block, chain, fire, hand, handBoth, jar, join, lash, loft, mask, part, polar, rnd, rock, sheet, splash, standard, stones, trunk, trunkPaint, tube, xf, type Detail, type Paint, type Poly, type Prop, type V3 } from './parts.ts';

/** What an army carries about with it, and what it makes other people carry. */

const HEM: Paint = { ...CANVAS, c: (f) => (f.y < 0.34 ? TAR : f.g % 13 === 4 ? '#7a766f' : ASH) };
/** Six to a tent, and one of them snores. The mouth is at +z. */
function tent(v: number, d: Detail): Prop {
  const r = rnd(1001 + v), W = 1.9, L = 2.65, H = 2.65, n = d ? 2 : 7, m = d ? 2 : 5, side = (s: number): Poly => sheet(Array.from({ length: n }, (_, j): V3[] => { const z = -L + (2 * L * j) / (n - 1), sag = 0.16 * Math.sin((j / (n - 1)) * Math.PI); return Array.from({ length: m }, (_, i): V3 => { const t = i / (m - 1); return [s * (W * t ** 0.86 + (d ? 0 : 0.05 * Math.sin(j * 2.3 + i))), (H - sag) * (1 - t) + 0.03 - 0.12 * Math.sin(t * Math.PI), z]; }); }));
  const back: Poly = { p: [-W, 0, -L + 0.05, W, 0, -L + 0.05, 0, H, -L + 0.05], f: [0, 1, 2, 0, 2, 1], g: [0, 0] }, dark: Poly = { p: [-W * 0.86, 0, L - 0.5, W * 0.86, 0, L - 0.5, 0, H * 0.92, L - 0.5], f: [0, 1, 2], g: [0] };
  const out: Prop = [part(join(side(-1), side(1)), HEM), part(back, HEM), part(dark, { c: '#191512', v: 0, top: 0, surf: 'none' }), part(join(tube([[0, H - 0.05, -L - 0.3], [0, H - 0.05, L + 0.45]], [0.07], d ? 3 : 6), ...(d ? [] : [-1, 1].flatMap((s) => [tube([[s * 0.95, -0.2, L + 0.1], [-s * 0.12, H + 0.3, L + 0.1]], [0.07, 0.05], 6), tube([[s * 0.95, -0.2, -L - 0.05], [-s * 0.12, H + 0.3, -L - 0.05]], [0.07, 0.05], 6)]))), SAWN)];
  if (d) return out;
  // One flap tied back, the other not; bedding; somebody's boots.
  out.push(part(sheet([[[0, H - 0.1, L + 0.02], [-0.8, 1.35, L + 0.1], [-W, 0.05, L]], [[0, H - 0.15, L + 0.04], [-0.62, 1.2, L + 0.22], [-1.5, 0.05, L + 0.35]]]), HEM), part(sheet([[[0.02, H - 0.1, L + 0.02], [0.85, 1.3, L + 0.05], [W, 0.05, L]], [[0.0, H - 0.2, L + 0.05], [0.4, 1.2, L + 0.12], [0.75, 0.05, L + 0.3]]]), HEM));
  out.push(part(join(...[-1, 1].flatMap((s) => [-1.8, 0, 1.8].map((z) => tube([[s * W * 0.94, 0.3, z], [s * (W + 0.75), -0.05, z + (r() - 0.5) * 0.3]], [0.018], 3)))), ROPE), part(join(...[-1, 1].flatMap((s) => [-1.8, 0, 1.8].map((z) => xf(block(0.07, 0.4, 0.07), { p: [s * (W + 0.75), 0.05, z], r: [0, 0, s * -0.4] })))), SAWN));
  const k = v === 1 ? -1 : 1, at = 0.52; out.push(part(xf(xf(splash(1.0, v + 2), { r: [-0.63, 0, 0] }), { r: [0, (k * Math.PI) / 2, 0], p: [k * (W * 0.7 ** 0.86 + 0.13), H * 0.3 - 0.06, 0.4] }), WHITE), part(join(xf(loft([{ y: -0.4, r: 0.17 }, { y: 0.4, r: 0.17 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [-0.5, 0.18, L - 0.75] }), xf(block(0.14, 0.3, 0.2), { p: [0.75, 0.14, L + 0.5], r: [0, 0.4, 0] }), xf(block(0.14, 0.3, 0.2), { p: [0.95, 0.1, L + 0.62], r: [0, 0.9, 1.3] })), { c: '#4c3f33', v: 0.1, surf: 'cloth' }));
  return out;
}
/** Whoever gives the orders sleeps dry. */
function pavilion(v: number, d: Detail): Prop {
  const W = 3.2, D = 3.0, wall = 2.2, H = 5.0, n = d ? 4 : 16, eave = Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * TAU + Math.PI / 4, k = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))); return [Math.sin(a) * k * W, wall + (d ? 0 : 0.08 * Math.sin(i * 2.1)), Math.cos(a) * k * D]; }), out: Prop = [];
  const mid = eave.map(([x, y, z]): V3 => [x * 0.42, y + (H - wall) * 0.44, z * 0.42]), tip = eave.map((): V3 => [0, H, 0]), low = eave.map(([x, , z]): V3 => [x * 1.04, 0, z * 1.04]), rim = eave.map(([x, y, z]): V3 => [x * 1.13, y - 0.32, z * 1.13]);
  const front = (p: V3): boolean => p[2] > D * 0.98 && Math.abs(p[0]) < W * 0.42;
  out.push(part(sheet([tip, mid, eave, rim]), { ...CANVAS, c: (f) => (f.y < wall + 0.02 && f.ny > -0.5 && f.y < wall - 0.05 ? TAR : f.g % n < n / 4 || (f.g % n >= n / 2 && f.g % n < (n * 3) / 4) ? ASH : ASH_DARK) }));
  for (let i = 0; i < n; i++) { const a = eave[i]!, b = eave[i + 1]!; if (front([(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2])) continue; out.push(part(sheet([[a, b], [low[i]!, low[i + 1]!]]), { ...HEM, v: 0.03 })); }
  out.push(part(tube([[0, -0.2, 0], [0, H + 0.9, 0]], [0.13, 0.09], d ? 4 : 7), SAWN), part(xf(block(2.7, 2.1, 0.06, { y0: 0 }), { p: [0, 0, D - 0.9] }), { c: '#7a4a28', glow: 0.28, v: 0.03, top: 0, surf: 'none' })); if (d) return out;
  out.push(part(sheet([[[-1.35, wall, D], [1.35, wall, D]], [[-1.5, wall + 0.12, D + 1.1], [1.5, wall + 0.12, D + 1.1]], [[-1.55, wall - 0.12, D + 1.9], [1.55, wall - 0.12, D + 1.9]]]), HEM), part(join(...[-1.45, 1.45].map((x) => tube([[x, -0.3, D + 1.8], [x, wall + 0.05, D + 1.8]], [0.07], 6)), ...[-1, 1].flatMap((s) => [-1, 1].map((z) => tube([[s * W, -0.3, z * D], [s * W, wall + 0.1, z * D]], [0.07], 5)))), SAWN));
  out.push(part(join(...[-1, 1].flatMap((s) => [-1, 1].map((z) => tube([[s * W * 1.1, wall - 0.25, z * D * 1.1], [s * (W + 1.1), 0, z * (D + 1.1)]], [0.02], 3)))), ROPE), ...standard([0, H + 0.85, 0.1], 0.9, 1.0, d, { seed: 31 + v }), part(xf(block(1.05, 0.07, 0.07), { p: [0, H + 0.85, 0.1] }), SAWN), ...mask([-1.45, 1.75, D + 1.92], 1.2), ...mask([1.45, 1.75, D + 1.92], 1.2));
  // A table, for the paper; a stool, for whoever has to explain himself.
  out.push(part(join(xf(block(1.5, 0.08, 0.75), { p: [2.2, 0.82, D + 1.0] }), ...[-0.6, 0.6].flatMap((x) => [-0.28, 0.28].map((z) => xf(block(0.07, 0.82, 0.07, { y0: 0 }), { p: [2.2 + x, 0, D + 1.0 + z] }))), xf(block(0.4, 0.45, 0.4, { y0: 0 }), { p: [2.3, 0, D + 1.8] })), SAWN), part(join(xf(block(0.5, 0.02, 0.36), { p: [2.0, 0.87, D + 1.0], r: [0, 0.2, 0] }), xf(block(0.3, 0.06, 0.4), { p: [2.65, 0.89, D + 1.05] })), WHITE));
  return out;
}
function banner(v: number, d: Detail): Prop {
  const lean = [0.02, -0.06, 0.05][v]!, top: V3 = [lean * 4, 5.2, 0], out: Prop = [part(join(tube([[0, -0.8, 0], top], [0.085, 0.05], d ? 4 : 7), tube([add(top, [-0.85, -0.35, 0.06]), add(top, [0.85, -0.3, 0.06])], [0.045], d ? 3 : 5)), SAWN), ...standard(add(top, [0, -0.36, 0.09]), 1.5, 3.0, d, { seed: 41 + v, torn: 0.3, stiff: 0.07 })]; if (d) return out;
  return [...out, ...mask(add(top, [0, 0.12, 0.1]), 1.25), part(join(stones(rnd(v + 3), 6, 0.3, 0.2)), { c: '#6b665d', v: 0.1, surf: 'stone' }), part(join(lash(add(top, [0, -0.33, 0.02]), 0.1)), ROPE)];
}
/** The fire they are given when they march out. As long as it burns, the place is the Potter's. */
function hearth(v: number, d: Detail): Prop {
  const n = d ? 8 : 16, belly: Poly = xf(loft([{ y: 0, r: 0.42 }, { y: 0.16, r: 0.6 }, { y: 0.52, r: 0.8 }, { y: 0.92, r: 0.74 }, { y: 1.2, r: 0.5 }, { y: 1.28, r: 0.56 }, { y: 1.38, r: 0.56 }], { n, capTop: false }), { p: [0, 0.36, 0] }), out: Prop = [part(belly, { ...CLAY, fade: [0.3, 1.0, 0.72], crease: 60 } as Paint), part(xf(loft([{ y: 0, r: 0.5 }, { y: 0.04, r: 0.47 }], { n }), { p: [0, 1.56, 0] }), { ...EMBER, c: '#ff8626' }), ...fire([0, 1.6, 0], 1.25, 51 + v, d)];
  out.push(part(join(...[0, 1, 2].map((i) => { const a = i * (TAU / 3) + 0.5; return tube([polar(a, 1.0, -0.4), polar(a, 0.86, 0.35), polar(a, 0.6, 0.75)], [0.09, 0.08, 0.05], d ? 4 : 6); })), IRON)); if (d) return out;
  // The hand is not painted on: somebody pressed it in while the clay was wet, and it glows from behind.
  out.push(part(xf(hand(0.72), { p: [0, 0.56, 0.83], r: [-0.05, 0, 0] }), { c: '#ffb768', glow: 0.8, v: 0, top: 0, surf: 'none' }), part(join(...[1.2, 2.2, 3.3, 4.3, 5.2].map((a) => xf(block(0.07, 0.3, 0.05), { p: polar(a, 0.79, 0.95), r: [0, a, 0] }))), EMBER), part(join(stones(rnd(v + 8), 9, 1.05, 0.22)), { c: '#4a4340', v: 0.1, surf: 'stone' }), part(xf(loft([{ y: -0.1, r: 1.15 }, { y: 0.1, r: 0.7 }], { n: 11 }), {}), { c: '#2d2724', v: 0.1, surf: 'earth' }), part(join(tube([[1.0, 0.05, 0.5], [1.7, 0.12, 0.9]], [0.05], 4), tube([[0.9, 0.05, 0.8], [1.35, 0.1, 1.5]], [0.05], 4)), trunkPaint()));
  return out;
}
/** What they have taken, sorted. */
function dump(v: number, d: Detail): Prop {
  const r = rnd(1061 + v), out: Prop = [], crates: Poly[] = [], bands: Poly[] = []; const crate = (x: number, y: number, z: number, s: number, a: number): void => { crates.push(xf(block(s, s * 0.8, s, { y0: 0, bev: d ? 0 : 0.03 }), { p: [x, y, z], r: [0, a, 0] })); if (!d) for (const k of [-0.32, 0.32]) bands.push(xf(block(s * 1.04, 0.09, s * 1.04, { y0: s * (0.4 + k * 0.8) - 0.045 }), { p: [x, y, z], r: [0, a, 0] })); };
  crate(-1.5, 0, -0.7, 1.1, 0.1); crate(-0.35, 0, -0.75, 1.05, -0.05); crate(-1.0, 0.86, -0.7, 0.95, 0.25); crate(0.8, 0, -0.8, 0.95, 0.2); if (!d) crate(-1.7, 0, 0.5, 0.8, -0.3);
  out.push(part(join(...crates), SAWN)); if (bands.length) out.push(part(join(...bands), { ...SAWN, c: '#5b4934' }));
  out.push(part(join(...(d ? [[1.6, 0, 0.3, 1.15]] : [[1.55, 0, -0.1, 1.15], [1.9, 0, 0.75, 1.0], [1.1, 0, 0.85, 1.1], [0.4, 0, 1.0, 0.95]]).map(([x, y, z, h]) => jar([x!, y!, z!], h!, d ? 6 : 10))), CLAY)); if (d) return out;
  const sack = (x: number, y: number, z: number): Poly => xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0.06 }), { p: [x, y, z], s: [0.44, 0.22, 0.3], r: [0, r() * 3, 0] });
  out.push(part(join(sack(-0.7, 0.2, 0.75), sack(-0.05, 0.2, 0.6), sack(-0.4, 0.55, 0.68), sack(0.15, 0.24, -0.1)), { c: (f) => (f.g % 5 ? '#ab9669' : '#8f7c56'), v: 0.08, surf: 'cloth' }));
  // A sheet over the part that must not get wet, tied to nothing in particular.
  out.push(part(sheet([[[-2.2, 0.75, -1.35], [-1.2, 1.35, -1.4], [-0.1, 1.05, -1.42], [1.4, 0.85, -1.4]], [[-2.25, 1.0, -0.7], [-1.1, 1.95, -0.7], [-0.1, 1.3, -0.72], [1.45, 0.92, -0.75]], [[-2.25, 0.7, -0.1], [-1.25, 1.35, -0.05], [-0.15, 1.0, -0.12], [1.35, 0.8, -0.2]]]), CANVAS), part(join(...[[1.55, 0.5, 0.33], [1.1, 0.5, 1.28], [0.4, 0.42, 1.37]].map(([x, y, z]) => xf(hand(0.34), { p: [x!, y! - 0.12, z!] }))), WHITE), part(xf(block(0.34, 0.5, 0.03), { p: [-1.5, 0.5, -0.13], r: [0, 0.1, 0] }), WHITE));
  return out;
}
/** Built for a bear, by the look of it. It has not been used for bears. */
function cage(v: number, d: Detail, open = false): Prop {
  const W = 1.05, H = 2.3, out: Prop = [], bars: Poly[] = [], n = d ? 3 : 6; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; for (let k = 0; k <= n; k++) { const u = -W + (2 * W * k) / n; if (open && i === 0 && Math.abs(u) < 0.75) continue; const p = xf({ p: [u, 0, W], f: [], g: [] }, { r: [0, a, 0] }).p; bars.push(tube([[p[0]!, 0.3, p[2]!], [p[0]!, H, p[2]!]], [0.05], d ? 3 : 5)); } }
  out.push(part(join(...bars), SAWN), part(join(xf(block(2.35, 0.2, 2.35), { p: [0, 0.24, 0] }), xf(block(2.35, 0.16, 2.35), { p: [0, H + 0.04, 0] }), ...[-0.85, 0.85].map((x) => tube([[x, 0.08, -1.5], [x, 0.06, 1.35], [x, 0.3, 1.75]], [0.11], d ? 4 : 6))), trunkPaint())); if (d) return out;
  out.push(part(join(...[0.95, 1.7].map((y) => [0, 1, 2, 3].filter((i) => !(open && i === 0)).map((i) => { const a = (i * Math.PI) / 2; return xf(block(2.2, 0.09, 0.04), { p: polar(a, W + 0.05, y), r: [0, a, 0] }); })).flat(), ...(open ? [] : [xf(block(0.26, 0.3, 0.12), { p: [0.35, 1.25, W + 0.1] })])), IRON), part(xf(rock(rnd(v + 5), 1, { detail: 1, cuts: 0, rough: 0.2 }), { p: [0.2, 0.36, -0.2], s: [0.75, 0.1, 0.65] }), { c: '#a08a52', v: 0.16, surf: 'thatch' }));
  if (open) out.push(part(xf(join(...[-0.5, -0.17, 0.17, 0.5].map((x) => tube([[x, 0, 0], [x, 2.0, 0]], [0.05], 5)), ...[0.15, 1.0, 1.85].map((y) => xf(block(1.15, 0.09, 0.09), { p: [0, y, 0] }))), { r: [-1.45, 0.4, 0], p: [0.9, 0.1, W + 0.3] }), SAWN));
  else out.push(part(chain([0.1, 1.35, W + 0.12], [0.75, 1.2, W + 0.12], 0.16, 6), IRON), ...(v ? mask([0, H + 0.02, W + 0.16], 1.1) : [part(xf(hand(0.4), { p: [-0.55, 0.95, W + 0.09] }), WHITE)]));
  return out;
}
/** Two ropes. The board says what for; the writing is very neat. */
function scaffold(v: number, d: Detail): Prop {
  const r = rnd(1081 + v), out: Prop = [part(join(...(d ? [xf(block(5.0, 0.16, 2.4), { p: [0, 1.45, 0] })] : Array.from({ length: 12 }, (_, i) => xf(block(0.4, 0.09, 2.45 + (r() - 0.5) * 0.16), { p: [-2.3 + i * 0.418, 1.46 + (r() - 0.5) * 0.03, 0] })))), SAWN), part(join(...[-2.3, 0, 2.3].flatMap((x) => [-1, 1].map((z) => trunk(r, [x, 0, z], 1.4, 0.15, { tip: 'flat', deep: 1.6, n: d ? 4 : 6 }))), trunk(r, [-2.0, 1.4, -0.4], 3.1, 0.16, { tip: 'flat', deep: 1.4 }), trunk(r, [2.0, 1.4, -0.4], 3.1, 0.16, { tip: 'flat', deep: 1.4 }), tube([[-2.5, 4.42, -0.4], [2.5, 4.5, -0.4]], [0.14], d ? 4 : 7)), trunkPaint())]; if (d) return out;
  const noose = (x: number): Poly => join(tube([[x, 4.4, -0.4], [x, 3.3, -0.4]], [0.03], 4), xf(tube(Array.from({ length: 9 }, (_, i): V3 => [Math.sin((i / 8) * TAU) * 0.15, Math.cos((i / 8) * TAU) * 0.22, 0]), [0.03], 4), { p: [x, 3.08, -0.4], r: [0, 0.6, 0] }), xf(loft([{ y: -0.1, r: 0.055 }, { y: 0.12, r: 0.05 }], { n: 5 }), { p: [x, 3.38, -0.4] }));
  return [...out, part(join(noose(-0.8), noose(0.75), lash([-2, 4.4, -0.4], 0.2, 1.5), lash([2, 4.46, -0.4], 0.2, 1.5)), ROPE), part(join(tube([[-2.0, 3.5, -0.4], [-1.2, 4.4, -0.4]], [0.08], 5), tube([[2.0, 3.5, -0.4], [1.2, 4.45, -0.4]], [0.08], 5), ...[0, 1, 2, 3].map((i) => xf(block(0.95, 0.09, 0.32), { p: [2.9 + i * 0.0, 1.2 - i * 0.32, 0.4 + i * 0.3] })), xf(block(1.3, 0.75, 0.06), { p: [0, 1.0, 1.28] })), SAWN), part(join(xf(hand(0.5), { p: [-0.35, 0.74, 1.32] }), ...[0.12, 0.0, -0.12].map((y, i) => xf(block(0.5 - i * 0.1, 0.035, 0.02), { p: [0.28, 1.05 + y, 1.32] }))), WHITE)];
}
/** Throws jars. The jars are full. */
function engine(v: number, d: Detail): Prop {
  const r = rnd(1091 + v), out: Prop = [], up = v === 0 ? 1.0 : 0.35, piv: V3 = [0, 3.0, 0.2], tip: V3 = [0, 3.0 + Math.sin(up) * 4.4, 0.2 - Math.cos(up) * 4.4], butt: V3 = [0, 3.0 - Math.sin(up) * 1.5, 0.2 + Math.cos(up) * 1.5];
  out.push(part(join(...[-1, 1].flatMap((s) => [tube([[s * 1.35, 0.3, -2.9], [s * 1.35, 0.3, 2.9]], [0.17], d ? 4 : 7), tube([[s * 1.35, 0.2, -1.5], [s * 0.95, 3.15, 0.15]], [0.15], d ? 4 : 6), tube([[s * 1.35, 0.2, 1.8], [s * 0.95, 3.15, 0.25]], [0.15], d ? 4 : 6)]), ...[-2.4, 0, 2.4].map((z) => tube([[-1.5, 0.32, z], [1.5, 0.32, z]], [0.13], d ? 4 : 6))), trunkPaint()), part(join(tube([butt, piv, tip], [0.2, 0.17, 0.07], d ? 4 : 7), tube([[-1.15, 3.0, 0.2], [1.15, 3.0, 0.2]], [0.11], d ? 4 : 7)), SAWN));
  // The counterweight is a cask of broken pots. Nothing is thrown away in the Host.
  out.push(part(xf(loft([{ y: -0.75, r: 0.62 }, { y: 0, r: 0.78 }, { y: 0.6, r: 0.66 }], { n: d ? 6 : 11 }), { p: add(butt, [0, -0.75, 0]) }), CLAY)); if (d) return out;
  out.push(part(join(xf(loft([{ y: -0.5, r: 0.72 }, { y: -0.4, r: 0.75 }], { n: 11 }), { p: add(butt, [0, -0.75, 0]) }), xf(loft([{ y: 0.3, r: 0.75 }, { y: 0.4, r: 0.73 }], { n: 11 }), { p: add(butt, [0, -0.75, 0]) }), tube([add(butt, [0, 0.1, 0]), add(butt, [0, -0.2, 0])], [0.08], 5)), IRON), part(join(tube([tip, add(tip, [0, -1.0, -0.5]), add(tip, [0, -1.6, 0.1])], [0.03], 4), lash(piv, 0.24, 0), ...[-1, 1].map((s) => lash([s * 0.98, 3.0, 0.2], 0.24, Math.PI / 2))), ROPE), part(join(...[[-0.7, -0.2, 0.9], [0.7, 0.3, 1.0], [0, 0.95, 0.85], [0.2, -0.75, 0.9]].map(([x, z, h]) => jar([x! * 0.9, 0.42, -2.2 + z! * 0.5], h! * 0.72, 8))), CLAY), part(join(...[-1, 1].flatMap((s) => [-2, 2].map((z) => xf(join(loft([{ y: -0.09, r: 0.5 }, { y: 0.09, r: 0.5 }], { n: 12 }), loft([{ y: -0.16, r: 0.12 }, { y: 0.16, r: 0.12 }], { n: 7 })), { r: [0, 0, Math.PI / 2], p: [s * 1.62, 0.42, z] })))), { ...SAWN, c: '#5a4835' }), part(xf(handBoth(0.8, [0, 0, 0], 0.05), { p: [0, 1.4, 1.2] }), { ...WHITE, c: '#cfc8b8' }), part(xf(block(1.6, 1.2, 0.07), { p: [0, 1.75, 1.2] }), TARRED));
  void r; return out;
}
export function wagon(v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(1.7, 0.14, 3.6), { p: [0, 0.85, -0.2] }), ...[-1, 1].map((s) => xf(block(0.09, 0.75, 3.6), { p: [s * 0.88, 1.22, -0.2], r: [0, 0, s * -0.12] })), xf(block(1.75, 0.75, 0.09), { p: [0, 1.22, -2.0] }), tube([[-0.45, 0.8, 1.5], [-0.3, 0.55, 3.2]], [0.07], d ? 3 : 5), tube([[0.45, 0.8, 1.5], [0.3, 0.55, 3.2]], [0.07], d ? 3 : 5)), SAWN)], wheel = (x: number, z: number): Poly => xf(join(loft([{ y: -0.06, r: 0.62 }, { y: 0.06, r: 0.62 }], { n: d ? 7 : 14, capBot: true }), ...(d ? [] : [loft([{ y: -0.14, r: 0.14 }, { y: 0.14, r: 0.14 }], { n: 7 })])), { r: [0, 0, Math.PI / 2], p: [x, 0.58, z] });
  out.push(part(join(wheel(-1.08, -1.3), wheel(1.08, -1.3), wheel(-1.08, 0.95), wheel(1.08, 0.95)), { ...SAWN, c: (f) => (Math.abs(f.nx) > 0.8 ? '#4d3f30' : '#3b3532') }), part(join(...(v ? [[-0.4, -1.4], [0.35, -1.2], [-0.3, -0.5], [0.4, -0.35], [-0.4, 0.4], [0.35, 0.5]] : [[-0.35, -1.3], [0.4, -0.2]]).slice(0, d ? 2 : 6).map(([x, z]) => jar([x!, 0.92, z!], 0.95, d ? 6 : 9))), CLAY)); if (d) return out;
  return [...out, part(xf(hand(0.52), { p: [0.98, 1.0, -0.2], r: [0, Math.PI / 2, 0] }), WHITE), part(xf(hand(0.52), { p: [-0.98, 1.0, -0.2], r: [0, -Math.PI / 2, 0] }), WHITE), ...(v ? [] : [part(sheet([[[-0.95, 1.55, -2.0], [0, 1.95, -2.0], [0.95, 1.55, -2.0]], [[-1.0, 1.55, -0.8], [0, 2.05, -0.8], [1.0, 1.55, -0.8]], [[-0.95, 1.5, 0.1], [0, 1.7, 0.15], [0.95, 1.5, 0.1]]]), CANVAS)])];
}
/** Rules, and under them the hands of everybody who has understood them. */
function board(v: number, d: Detail): Prop {
  const r = rnd(1111 + v), out: Prop = [part(join(trunk(r, [-0.8, 0, 0], 2.4, 0.11, { deep: 0.9, n: d ? 4 : 6 }), trunk(r, [0.8, 0, 0], 2.3, 0.11, { deep: 0.9, n: d ? 4 : 6 })), trunkPaint(2.0)), part(xf(block(1.75, 1.15, 0.07), { p: [0, 1.4, 0.1], r: [0, 0, (r() - 0.5) * 0.06] }), SAWN)]; if (d) return out;
  return [...out, part(join(xf(hand(0.5), { p: [-0.5, 1.4, 0.15] }), ...Array.from({ length: 5 }, (_, i) => xf(block(0.62 - (i % 2) * 0.16, 0.035, 0.02), { p: [0.25 - (i % 2) * 0.08, 1.82 - i * 0.1, 0.15] })), ...Array.from({ length: 9 }, (_, i) => xf(hand(0.17), { p: [-0.66 + i * 0.165, 0.92 + (r() - 0.5) * 0.08, 0.15], r: [0, 0, (r() - 0.5) * 0.7] }))), WHITE)];
}
function rack(_v: number, d: Detail): Prop {
  const r = rnd(1121), pikes = d ? 3 : 6, out: Prop = [part(join(...[-1.05, 1.05].map((x) => trunk(r, [x, 0, 0], 1.4, 0.09, { tip: 'flat', deep: 0.6, n: 5 })), tube([[-1.2, 1.25, 0], [1.2, 1.25, 0]], [0.07], 5), ...Array.from({ length: pikes }, (_, i) => tube([[-0.85 + (i * 1.7) / (pikes - 1), -0.05, 0.35], [-0.85 + (i * 1.7) / (pikes - 1), 2.5, -0.12]], [0.03], 4))), SAWN), part(join(...Array.from({ length: pikes }, (_, i) => xf(loft([{ y: 0, r: 0.05 }, { y: 0.12, rx: 0.075, rz: 0.02 }, { y: 0.45, r: 0.004 }], { n: 4 }), { p: [-0.85 + (i * 1.7) / (pikes - 1), 2.48, -0.12] }))), IRON)]; if (d) return out;
  const shield = xf(loft([{ y: 0, r: 0.42 }, { y: 0.06, r: 0.4 }, { y: 0.1, r: 0.12 }], { n: 12 }), { r: [Math.PI / 2, 0, 0] }); return [...out, part(join(xf(shield, { p: [-0.55, 0.45, 0.4], r: [-0.25, 0, 0] }), xf(shield, { p: [0.5, 0.45, 0.42], r: [-0.25, 0, 0] })), { ...SAWN, c: ASH }), part(join(xf(hand(0.5), { p: [-0.55, 0.22, 0.56], r: [-0.25, 0, 0] }), xf(hand(0.5), { p: [0.5, 0.22, 0.58], r: [-0.25, 0, 0] })), WHITE)];
}
const many = (variants: number, build: KitEntry['build'], plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
export const openCage = (v: number, d: Detail): Prop => cage(v, d, true);
export const CAMP_KIT = {
  host_tent: many(3, tent), host_pavilion: many(2, pavilion), host_banner: many(3, banner), host_hearth: many(1, hearth, () => ({ at: [0, 2.6, 0], size: 0.7, soot: 0.5 })), host_dump: many(2, dump), host_cage: many(2, (v, d) => cage(v, d)), host_scaffold: many(2, scaffold), host_engine: many(2, engine), host_wagon: many(2, wagon), host_board: many(2, board), host_rack: many(1, rack),
} satisfies Partial<Record<HostStructureKind, KitEntry>>;
