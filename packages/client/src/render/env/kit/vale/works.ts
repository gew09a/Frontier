import { OAK_STAIR, STAIR, mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, plank, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { flames } from '../wreck.ts';

/** Things built to be climbed or crept into. Their floors are in shared/vale/decks.ts and terrain.ts; keep the two together. */
const TAU = Math.PI * 2;
const { core: C, out: O, top: H, h1, h2, h3 } = STAIR;
const box = (x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0): Poly => xf(block(w, h, d, { y0: 0 }), { p: [x, y, z], r: [0, yaw, 0] });

/** The watch stair of Northwatch: a stump of old masonry, and a stair somebody nailed round it in a week. */
export function stairTower(_v: number, d: Detail): Prop {
  const out: Prop = [], r = mulberry32(640);
  out.push(part(join(xf(loft([{ y: -1.2, rx: C + 0.12, rz: C + 0.12, sq: 1 }, { y: 0.7, rx: C + 0.05, rz: C + 0.05, sq: 1 }, { y: H - 0.12, rx: C - 0.12, rz: C - 0.12, sq: 1 }], { n: 4 }), { r: [0, 0, 0] })), stone(6, '#857c6e', '#5f574c')), part(box(0, H - 0.14, 0, C * 2 + 0.1, 0.16, C * 2 + 0.1), plank));
  // Flights: [from, to, height there] along each side, then the landing at the corner.
  const treads: Poly[] = [], posts: Poly[] = [], rails: Poly[] = [], mid = (C + O) / 2, wide = O - C;
  const flight = (along: 'x' | 'z', fixed: number, a: number, b: number, ya: number, yb: number, sign: number): void => {
    const n = d ? 4 : Math.max(5, Math.round(Math.abs(b - a) / 0.4)), at = (q: number, y: number, side = 0): V3 => (along === 'x' ? [q, y, fixed + side * sign] : [fixed + side * sign, y, q]);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, q = a + (b - a) * t, y = ya + (yb - ya) * t, w = Math.abs(b - a) / n + 0.07, p = at(q, y); treads.push(along === 'x' ? box(p[0], y - 0.1, p[2], w, 0.1, wide - 0.06) : box(p[0], y - 0.1, p[2], wide - 0.06, 0.1, w)); }
    for (const s of [-0.82, 0.82]) posts.push(tube([at(a, ya - 0.22, s), at(b, yb - 0.22, s)], [0.11, 0.11], 4));
    rails.push(tube([at(a, ya + 0.95, 0.94), at(b, yb + 0.95, 0.94)], [0.05, 0.05], 4)); if (!d) rails.push(tube([at(a, ya + 0.5, 0.94), at(b, yb + 0.5, 0.94)], [0.035, 0.035], 4));
    for (const t of [0.02, 0.5, 0.98]) { const q = a + (b - a) * t, y = ya + (yb - ya) * t; posts.push(tube([at(q, -0.6, 0.94), at(q, y + 1.0, 0.94)], [0.1, 0.08], 5)); if (!d && y > 2) posts.push(tube([at(q, y - 1.4, 0.9), at(q, y - 0.25, -0.7)], [0.06, 0.06], 4)); }
  };
  flight('x', mid, -O, C, 0, h1, 1); flight('z', mid, C, -C, h1, h2, 1); flight('x', -mid, C, -C, h2, h3, -1); flight('z', -mid, -C, 1.0, h3, H, -1);
  const landing = (x: number, z: number, y: number): void => { for (let i = 0; i < (d ? 1 : 5); i++) treads.push(box(x, y - 0.1 + (i % 2) * 0.008, z + (d ? 0 : -0.8 + i * 0.4), wide, 0.1, d ? wide : 0.37)); posts.push(tube([[x + Math.sign(x) * 0.94, -0.6, z + Math.sign(z) * 0.94], [x + Math.sign(x) * 0.94, y + 1.1, z + Math.sign(z) * 0.94]], [0.13, 0.1], 5)); rails.push(tube([[x + Math.sign(x) * 0.94, y + 0.95, z - 0.94], [x + Math.sign(x) * 0.94, y + 0.95, z + 0.94]], [0.05, 0.05], 4), tube([[x - 0.94, y + 0.95, z + Math.sign(z) * 0.94], [x + 0.94, y + 0.95, z + Math.sign(z) * 0.94]], [0.05, 0.05], 4)); };
  landing(mid, mid, h1); landing(mid, -mid, h2); landing(-mid, -mid, h3);
  treads.push(box(-mid, H - 0.1, 1.8, wide, 0.1, 1.66)); posts.push(tube([[-O + 0.06, -0.6, 2.5], [-O + 0.06, H + 1.0, 2.5]], [0.13, 0.09], 5)); rails.push(tube([[-O + 0.06, H + 0.95, 1.0], [-O + 0.06, H + 0.95, 2.6]], [0.05, 0.05], 4), tube([[-O, H + 0.95, 2.55], [-C, H + 0.95, 2.55]], [0.05, 0.05], 4));
  out.push(part(join(...treads), plank), part(join(...posts), { ...timber, c: '#4d3b2b' }), part(join(...rails), { c: '#6b543c', v: 0.08, top: 0.14, surf: 'timber' }));
  // Merlons on the three sides one does not come up by.
  const teeth: Poly[] = []; for (const q of [-2.2, -0.75, 0.75, 2.2]) teeth.push(box(q, H, -C + 0.24, 0.85, 1.0, 0.44), box(C - 0.24, H, q, 0.44, 1.0, 0.85), box(q, H, C - 0.24, 0.85, 1.0, 0.44)); teeth.push(box(-C + 0.24, H, -1.6, 0.44, 1.0, 1.3), box(0, H, -C + 0.24, 5.0, 0.45, 0.4), box(C - 0.24, H, 0, 0.4, 0.45, 5.0), box(0, H, C - 0.24, 5.0, 0.45, 0.4));
  out.push(part(join(...teeth), stone(1, '#8d8475', '#675e52')));
  // The flag, the pan of coals, and a glass on three legs that points at Thornkeep.
  out.push(part(tube([[1.9, H, -1.9], [1.9, H + 6.4, -1.9]], [0.09, 0.05], 6), timber), part(xf(cloth({ w0: 1.25, w1: 1.0, len: 2.6, cols: d ? 1 : 3, rows: d ? 2 : 6, thick: 0.03 }), { r: [0, 0, Math.PI / 2], p: [1.95, H + 5.6, -1.9] }), { c: '#3f5f8a', v: 0.06, surf: 'cloth', sway: (x) => Math.abs(x - 1.95) * 0.16 }));
  const pan = { p: [1.5, H, 1.4] as V3 };
  out.push(part(xf(join(loft([{ y: 0.72, r: 0.26 }, { y: 0.95, r: 0.46 }, { y: 0.98, r: 0.4 }], { n: 9 }), ...[0, 1, 2].map((i) => tube([[Math.sin(i * 2.1) * 0.5, 0, Math.cos(i * 2.1) * 0.5], [Math.sin(i * 2.1) * 0.16, 0.85, Math.cos(i * 2.1) * 0.16]], [0.035, 0.03], 4))), pan), iron), ...flames([1.5, H + 1.0, 1.4], 0.8, 9, d));
  if (d) return out;
  out.push(part(join(...[0, 1, 2].map((i) => tube([[-1.2 + Math.sin(i * 2.1 + 0.4) * 0.45, H, -1.8 + Math.cos(i * 2.1 + 0.4) * 0.45], [-1.2, H + 1.15, -1.8]], [0.03, 0.026], 4))), timber), part(tube([[-1.2, H + 1.12, -1.45], [-1.2, H + 1.24, -2.0], [-1.2, H + 1.32, -2.35]], [0.05, 0.065, 0.085], 7), { c: PAL.brass, v: 0.05, top: 0.24, surf: 'metal' }));
  out.push(part(join(box(0.1, H, -1.95, 1.0, 0.44, 0.4), xf(rock(r, 0.26, { detail: 1, cuts: 0, squash: [1, 0.6, 1] }), { p: [0.4, H + 0.55, -1.95] })), plank));
  return out;
}

const CHALK: Paint = { c: (f) => (f.ny < -0.3 ? '#57503f' : f.g % 5 === 1 ? '#8b806a' : f.g % 7 === 2 ? '#6b6150' : '#7b705c'), v: 0.07, top: 0.12, surf: 'stone' };
/** Three metres of tunnel: two posts, a cap, boards behind them, and the hill on top. Rails underfoot. Runs along z. */
export function galleryFrame(v: number, d: Detail): Prop {
  const r = mulberry32(v + 210), lean = (r() - 0.5) * 0.12, out: Prop = [];
  out.push(part(join(...[-1, 1].map((s) => tube([[s * 2.9, -0.4, 0], [s * (2.75 + lean * s), 2.2, 0.03], [s * 2.5, 4.35, 0]], [0.2, 0.18, 0.17], d ? 5 : 7)), xf(loft([{ y: -3.0, r: 0.21 }, { y: 3.0, r: 0.19 }], { n: d ? 5 : 7 }), { r: [0, 0, Math.PI / 2 + lean * 0.3], p: [0, 4.45, 0] }), ...[-1, 1].map((s) => tube([[s * 2.66, 3.2, 0], [s * 1.6, 4.3, 0]], [0.1, 0.1], 4))), { ...timber, surf: 'bark' }));
  out.push(part(join(...Array.from({ length: d ? 2 : 7 }, (_, i) => box(-2.6 + (i + 0.5) * (5.2 / (d ? 2 : 7)), 4.62 + r() * 0.05, 0, (d ? 2.4 : 0.64) + r() * 0.06, 0.09, 3.1))), plank));
  // What the boards are holding up.
  out.push(part(join(...Array.from({ length: d ? 2 : 5 }, (_, i) => xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 9, rough: 0.05 }), { s: [1.5 + r() * 0.6, 0.62 + r() * 0.4, 1.75], p: [-3.3 + i * (d ? 6 : 1.65), 5.35 + r() * 0.3, (r() - 0.5) * 0.7], r: [0, r() * 3, 0] }))), CHALK));
  if (d) return out;
  out.push(part(join(...[-0.55, 0.55].map((x) => box(x, 0.1, 0, 0.09, 0.1, 3.05))), iron), part(join(...[-1.0, 0, 1.0].map((z) => box((r() - 0.5) * 0.1, 0, z, 1.7, 0.1, 0.22, (r() - 0.5) * 0.1))), timber));
  if (v !== 1) out.push(part(xf(loft([{ y: -0.16, r: 0.1 }, { y: 0.12, r: 0.12 }], { n: 6 }), { p: [v ? 1.9 : -1.9, 3.35, 0.1] }), { c: '#ffbe6a', glow: 1, v: 0, surf: 'none' }), part(join(tube([[v ? 1.9 : -1.9, 3.5, 0.1], [v ? 1.9 : -1.9, 4.3, 0.02]], [0.015, 0.015], 4), xf(loft([{ y: 0.12, r: 0.16 }, { y: 0.26, r: 0.03 }], { n: 6 }), { p: [v ? 1.9 : -1.9, 3.35, 0.1] })), iron));
  return out;
}
/**
 * The chamber the first gallery leads to. Forty candlemakers' sons went down for chalk and found that it had been a
 * church before; they put their lights where the lights had been. Nobody has trimmed them since, and they have not gone out.
 */
export function galleryVault(_v: number, d: Detail): Prop {
  const r = mulberry32(333), out: Prop = [], R = 8.6;
  // Legs of rock, ribs, and the roof on them.
  const legs: Poly[] = [], ribs: Poly[] = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.25; if (i === 2) continue; legs.push(xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 10, rough: 0.05 }), { s: [1.1, 3.6, 1.0], p: [Math.sin(a) * (R - 0.4), 2.2, Math.cos(a) * (R - 0.4)], r: [0, a, 0] })); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.25; ribs.push(tube([[Math.sin(a) * (R - 0.6), 4.7, Math.cos(a) * (R - 0.6)], [Math.sin(a) * 4.6, 6.1, Math.cos(a) * 4.6], [0, 6.7, 0]], [0.28, 0.24, 0.3], d ? 4 : 6)); }
  out.push(part(join(...legs), CHALK), part(join(...ribs), { ...timber, surf: 'bark' }));
  const cap = loft([{ y: 4.7, r: R + 0.9 }, { y: 6.5, r: 5.4 }, { y: 7.0, r: 0.4 }], { n: d ? 9 : 16, capTop: false, capBot: false }), under: Poly = { p: [...cap.p], f: [], g: [] }; for (let i = 0; i < cap.f.length; i += 3) { under.f.push(cap.f[i]!, cap.f[i + 2]!, cap.f[i + 1]!); under.g.push(cap.g[i / 3]!); }
  out.push(part(under, { c: '#6e6350', v: 0.1, top: 0, glow: 0.1, surf: 'stone' }), part(join(...Array.from({ length: d ? 7 : 15 }, (_, i) => { const a = i * 2.4, q = Math.sqrt((i + 0.5) / (d ? 7 : 15)) * 8.4; return xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 9, rough: 0.05 }), { s: [2.4 + r(), 0.9 + r() * 0.5, 2.2 + r()], p: [Math.sin(a) * q, 7.6 - q * 0.26, Math.cos(a) * q], r: [0, r() * 3, 0] }); })), CHALK));
  // The Wax Mother, against the back wall: whoever she was, there is more candle on her than stone.
  const wax: Paint = { c: (f) => (f.g % 6 === 1 ? '#d9c691' : f.g % 9 === 4 ? '#b99f68' : '#e4d5a8'), v: 0.05, top: 0.14, glow: 0.28, fade: [0, 2.2, 0.75], surf: 'none' }, x = -5.9, z = 0.6;
  out.push(part(xf(loft([{ y: 0, r: 1.75 }, { y: 0.35, r: 1.35 }, { y: 0.9, r: 1.0 }, { y: 1.8, r: 0.72 }, { y: 2.7, rx: 0.78, rz: 0.56 }, { y: 3.15, r: 0.3 }, { y: 3.3, r: 0.3 }, { y: 3.65, r: 0.4 }, { y: 4.05, r: 0.2 }], { n: d ? 8 : 14 }), { p: [x, 0, z] }), wax));
  if (d) return out;
  out.push(part(join(...[-1, 1].map((s) => tube([[x + 0.1, 2.75, z + s * 0.62], [x + 0.9, 2.3, z + s * 0.85], [x + 1.5, 1.9, z + s * 0.45]], [0.2, 0.16, 0.12], 7)), ...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, q = 0.75 + (i % 5) * 0.2, y = 2.6 - (i % 7) * 0.36; return tube([[x + Math.sin(a) * q * 0.9, y, z + Math.cos(a) * q * 0.9], [x + Math.sin(a) * q, y - 0.5 - r() * 0.5, z + Math.cos(a) * q]], [0.07, 0.015], 4); })), wax));
  const sticks: Poly[] = [], lights: Poly[] = [];
  for (let i = 0; i < 46; i++) { const a = Math.PI / 2 + (r() - 0.5) * 2.6, q = 1.2 + r() * 1.7, h = 0.12 + r() * 0.34, y = q < 1.7 ? 0.45 : 0.05, p: V3 = [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; sticks.push(xf(loft([{ y: 0, r: 0.06 }, { y: h, r: 0.045 }], { n: 5 }), { p })); lights.push(xf(loft([{ y: h, r: 0.015 }, { y: h + 0.05, r: 0.035 }, { y: h + 0.17, r: 0.002 }], { n: 4 }), { p })); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; sticks.push(xf(loft([{ y: 3.95, r: 0.035 }, { y: 4.3 + (i % 2) * 0.1, r: 0.03 }], { n: 5 }), { p: [x + Math.sin(a) * 0.24, 0, z + Math.cos(a) * 0.24] })); lights.push(xf(loft([{ y: 4.3, r: 0.015 }, { y: 4.38, r: 0.035 }, { y: 4.5, r: 0.002 }], { n: 4 }), { p: [x + Math.sin(a) * 0.24, (i % 2) * 0.1, z + Math.cos(a) * 0.24] })); }
  out.push(part(join(...sticks), wax), part(join(...lights), { c: '#ffd27a', glow: 1, v: 0, surf: 'none' }));
  // Helmets, in rows. Forty, less those that are still worn.
  out.push(part(join(...Array.from({ length: 21 }, (_, i) => xf(loft([{ y: 0, r: 0.24 }, { y: 0.02, r: 0.19 }, { y: 0.14, r: 0.16 }, { y: 0.2, r: 0.05 }], { n: 8 }), { p: [-3.6 + Math.floor(i / 7) * 0.62, 0.03, -2.4 - (i % 7) * 0.0 + (i % 7) * 0.62 - 2.2], r: [0, r(), (r() - 0.5) * 0.2] }))), { c: (f) => (f.g % 5 ? '#6b5136' : '#4e4a46'), v: 0.1, top: 0.16, surf: 'none' }));
  return out;
}
/** Three metres of track, along z. */
export function rails(v: number, d: Detail): Prop {
  const r = mulberry32(v + 77);
  return [part(join(...[-0.55, 0.55].map((x) => box(x, 0.1, 0, 0.09, 0.1, 3.05))), iron), part(join(...(d ? [0] : [-1.0, 0, 1.0]).map((z) => box((r() - 0.5) * 0.12, -0.05, z, 1.7, 0.14, 0.24, (r() - 0.5) * 0.12))), timber)];
}
/** Stone that has been cut and squared and then not fetched: numbers on it in red, and moss on the numbers. Stays inside 1.5 m. */
export function cutStones(v: number, d: Detail): Prop {
  const r = mulberry32(v + 140), out: Poly[] = [], cut = (x: number, y: number, z: number, w: number, h: number, dd: number, yaw: number): void => { out.push(xf(block(w, h, dd, { y0: 0, ...(d ? {} : { bev: 0.04 }) }), { p: [x, y, z], r: [0, yaw, 0] })); };
  if (v === 0) { cut(-0.5, 0, 0.1, 1.5, 0.85, 1.1, 0.1); cut(0.72, 0, -0.1, 0.9, 0.8, 1.2, -0.2); cut(-0.2, 0.86, 0, 1.4, 0.7, 1.0, 0.35); }
  else if (v === 1) { cut(0, 0, 0, 2.2, 1.05, 1.15, 0.05); cut(-0.35, 1.06, 0.05, 1.2, 0.8, 1.0, -0.15); cut(1.0, 0, 0.95, 0.7, 0.6, 0.6, 0.6); }
  else { cut(-0.55, 0, 0.2, 1.1, 1.6, 1.0, 0.2); cut(0.62, 0, -0.2, 1.0, 0.7, 1.3, -0.1); }
  const prop: Prop = [part(join(...out), { c: (f) => (f.ny > 0.7 ? '#c4b99f' : f.g % 4 === 1 ? '#a4987f' : '#b5a98f'), v: 0.05, top: 0.12, fade: [0, 0.8, 0.74], surf: 'stone' })];
  if (!d) prop.push(part(join(...Array.from({ length: 9 }, () => { const a = r() * TAU; return xf(rock(r, 0.12 + r() * 0.16, { detail: 0, cuts: 5 }), { p: [Math.sin(a) * 1.3, 0.03, Math.cos(a) * 1.2] }); })), CHALK), part(join(box(-0.4, 0.4, v === 1 ? 0.6 : 0.68, 0.06, 0.3, 0.02), box(-0.25, 0.4, v === 1 ? 0.6 : 0.68, 0.06, 0.3, 0.02)), { c: '#8c3a2c', surf: 'none' }));
  return prop;
}
/** Steps round something thick, a landing at the top of them, and a rail that somebody has mended. `deep`: how far in the boards go. */
export function ringStair(o: { inner: number; outer: number; from: number; to: number; end: number; top: number; deep: number }, d: Detail): Prop {
  const { inner: A, outer: B, from: F, to: T, end: E, top: H0, deep } = o, r = mulberry32(238), m = (deep + B) / 2, wide = B - deep, treads: Poly[] = [], posts: Poly[] = [], rails: Poly[] = [], n = d ? 9 : Math.round(H0 * 4.72), at = (a: number, q: number, y: number): V3 => [Math.sin(a) * q, y, Math.cos(a) * q];
  for (let i = 0; i < n; i++) { const a = F + ((T - F) * (i + 0.5)) / n, y = (H0 * (i + 0.5)) / n; treads.push(xf(block(((T - F) / n) * B * 0.98, 0.12, wide + (i % 3) * 0.08), { p: at(a, m, y - 0.06), r: [0, a, (r() - 0.5) * 0.02] })); if (i % (d ? 4 : 5) === 2) posts.push(tube([at(a, B - 0.12, -0.5), at(a, B - 0.12, y + 1.0)], [0.1, 0.07], 5), tube([at(a, B - 0.2, y - 0.2), at(a, A - 0.2, y - 1.5)], [0.08, 0.09], 4)); }
  const k = d ? 3 : 8; for (let i = 0; i < k; i++) { const a = T + ((E - T) * (i + 0.5)) / k; treads.push(xf(block(((E - T) / k) * B * 0.99, 0.12, wide), { p: at(a, m, H0 - 0.06), r: [0, a, 0] })); }
  for (const a of [T + 0.05, (T + E) / 2, E - 0.05]) posts.push(tube([at(a, B - 0.12, H0 - 0.1), at(a, B - 0.12, H0 + 1.05)], [0.1, 0.07], 5), tube([at(a, B - 0.2, H0 - 0.2), at(a, A - 0.2, H0 - 1.9)], [0.12, 0.13], 5));
  const line = (y: number, s: number): V3[] => Array.from({ length: s + 1 }, (_, i) => { const a = F + 0.12 + ((E - 0.05 - F - 0.12) * i) / s; return at(a, B - 0.12, Math.min(1, (a - F) / (T - F)) * H0 + y); }); rails.push(tube(line(0.95, d ? 9 : 26), Array.from({ length: (d ? 9 : 26) + 1 }, () => 0.045), 4)); if (!d) rails.push(tube(line(0.5, 26), Array.from({ length: 27 }, () => 0.025), 3)); rails.push(tube([at(E - 0.05, B - 0.12, H0 + 0.95), at(E - 0.05, A + 0.1, H0 + 0.95)], [0.045, 0.045], 4));
  return [part(join(...treads), { ...plank, c: (f) => (f.g % 5 === 1 ? '#8a6c4c' : f.g % 7 === 3 ? '#6b5239' : '#785d42') }), part(join(...posts), { ...timber, surf: 'bark' }), part(join(...rails), { c: '#8c7150', v: 0.08, top: 0.14, surf: 'timber' })];
}
/**
 * The pilgrims' stair. Nobody has been asked whether the oak minds. At the top the bark has closed round a hollow, and in
 * the hollow is a face that was there before the carver: he only opened its eyes.
 */
export function oakStair(_v: number, d: Detail): Prop {
  const { inner: A, outer: B, from: F, to: T, end: E, top: H0 } = OAK_STAIR, r = mulberry32(239), bark = 2.62, at = (a: number, q: number, y: number): V3 => [Math.sin(a) * q, y, Math.cos(a) * q], out: Prop = ringStair({ ...OAK_STAIR, deep: 2.35 }, d);
  if (d) return out;
  // The hollow: a ring of healed bark, dark inside, and the face.
  const h = (T + E) / 2, put = (p: Poly, y: number, q: number = bark): Poly => xf(p, { p: at(h, q, y), r: [0, h, 0] }), ring = Array.from({ length: 15 }, (_, i): V3 => { const a = (i / 14) * TAU; return [Math.sin(a) * 0.72, Math.cos(a) * 1.05, 0]; });
  out.push(part(put(tube(ring, ring.map((_, i) => 0.25 + (i % 3) * 0.03), 6), H0 + 1.45), { c: '#6d543a', v: 0.08, top: 0.12, surf: 'bark' }), part(put(xf(loft([{ y: 0, rx: 0.7, rz: 1.02 }, { y: 0.06, rx: 0.68, rz: 1.0 }], { n: 14 }), { r: [Math.PI / 2, 0, 0] }), H0 + 1.45, bark + 0.05), { c: '#1d1712', v: 0, top: 0, surf: 'none' }));
  out.push(part(join(put(rock(r, 0.42, { detail: 2, cuts: 6, rough: 0.05, squash: [0.85, 1.25, 0.6] }), H0 + 1.45, bark + 0.12), put(xf(block(0.13, 0.42, 0.2, { tx: 0.6 }), { r: [-0.16, 0, 0] }), H0 + 1.42, bark + 0.42), put(block(0.5, 0.07, 0.12), H0 + 1.66, bark + 0.38), put(block(0.24, 0.05, 0.1), H0 + 1.1, bark + 0.36)), { c: '#a68455', v: 0.05, top: 0.16, surf: 'timber' }), part(join(...[-1, 1].map((s) => put(xf(loft([{ y: 0, r: 0.065 }, { y: 0.03, r: 0.05 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [s * 0.15, 0, 0] }), H0 + 1.56, bark + 0.37))), { c: '#ffd98a', glow: 1, v: 0, surf: 'none' }));
  // What people leave: candles, a shoe, bread, small coins nobody has ever taken.
  const wax: Poly[] = [], fl: Poly[] = []; for (let i = 0; i < 15; i++) { const a = h + (r() - 0.5) * 0.95, q = A + 0.1 + r() * 0.4, t = 0.12 + r() * 0.26; wax.push(xf(loft([{ y: 0, r: 0.05 }, { y: t, r: 0.035 }], { n: 5 }), { p: at(a, q, H0) })); fl.push(xf(loft([{ y: t, r: 0.012 }, { y: t + 0.06, r: 0.03 }, { y: t + 0.17, r: 0.002 }], { n: 4 }), { p: at(a, q, H0) })); }
  out.push(part(join(...wax), { c: '#ddd0a8', glow: 0.2, surf: 'none' }), part(join(...fl), { c: '#ffcf78', glow: 1, v: 0, surf: 'none' }), part(join(...Array.from({ length: 9 }, () => xf(loft([{ y: 0, r: 0.045 }, { y: 0.015, r: 0.045 }], { n: 6 }), { p: at(h + (r() - 0.5) * 0.7, A + 0.6 + r() * 0.3, H0 + 0.005) }))), { c: '#c9a14c', glow: 0.12, surf: 'metal' }), part(xf(block(1.3, 0.08, 0.34), { p: at(E - 0.28, (A + B) / 2 + 0.25, H0 + 0.42), r: [0, E - 0.28 + 1.4, 0] }), plank));
  // Ribbons down the rail, a colour to a wish.
  const dye = ['#a8423a', '#3f6f8c', '#d1a548', '#6d8a4a', '#c9c0a4']; for (let i = 0; i < 22; i++) { const a = F + 0.4 + ((E - F - 0.6) * i) / 22, y = Math.min(1, (a - F) / (T - F)) * H0 + 0.95; out.push(part(xf(cloth({ w0: 0.09, w1: 0.07, len: 0.5 + r() * 0.5, cols: 1, rows: 3, thick: 0.012 }), { p: at(a, B - 0.07, y), r: [0, a, 0] }), { c: dye[i % 5]!, v: 0.05, surf: 'cloth', sway: (_x, q) => Math.max(0, y - q) * 0.35 })); }
  return out;
}
