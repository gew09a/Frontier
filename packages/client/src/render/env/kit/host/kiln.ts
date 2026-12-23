import type { HostStructureKind } from '@frontier/shared';
import type { KitEntry } from '../structures.ts';
import { bellyAt, bottle } from './brick.ts';
import { IRON, SAWN, TAU, add, block, brick, chain, fire, hand, join, loft, mask, part, polar, rnd, splash, standard, tube, xf, WHITE, type Detail, type Paint, type Poly, type Prop, type V3 } from './parts.ts';

/**
 * The Kiln itself. The same shapes as in every hold, by somebody for whom size was never a question of cost. Seen from the
 * next country it is a black hand held up out of the smoke, with a light under each fingertip.
 */
const HOT: Paint = { c: '#ff8a2e', glow: 0.95, v: 0, top: 0, surf: 'none' }, WHITEHOT: Paint = { c: '#ffc766', glow: 1, v: 0, top: 0, surf: 'none' }, RED: Paint = { c: '#c44a18', glow: 0.6, v: 0.05, top: 0, surf: 'none' }, MELT: Paint = { c: (f) => (f.g % 3 ? '#ff7a20' : '#ffb24a'), glow: 0.95, v: 0.05, top: 0, surf: 'none' };
const great = (h: number, soot = 0.62): Paint => ({ ...brick(h, { soot, base: '#59352a' }), fade: [0, h * 0.5, 0.7] });
/** Furnace mouth: an arch of light, a frame of brick, a tongue of whatever ran out. */
function maw(at: V3, a: number, w: number, h: number, d: Detail, o: { spill?: number; paint?: Paint } = {}): Prop {
  const to = (p: Poly): Poly => xf(p, { r: [0, a, 0], p: at }), n = d ? 5 : 11, ring = (k: number, z: number): V3[] => [[-w / 2 - k, 0, z], ...Array.from({ length: n }, (_, i): V3 => { const b = Math.PI - (i / (n - 1)) * Math.PI; return [Math.cos(b) * (w / 2 + k), h - w / 2 + Math.sin(b) * (w / 2 + k), z]; }), [w / 2 + k, 0, z]];
  const face = ring(0, 0.1), q: Poly = { p: face.flat() as number[], f: [], g: [] }; for (let i = 1; i + 1 < face.length; i++) { q.f.push(0, i + 1, i); q.g.push(0); }
  const out: Prop = [part(to(q), o.paint ?? HOT)], a0 = ring(0.05 * w, 0.7), a1 = ring(0.24 * w, 0.7), a2 = ring(0.24 * w, -1.2), a3 = ring(0.05 * w, -1.2), rim: Poly = { p: [...a0, ...a1, ...a2, ...a3].flat() as number[], f: [], g: [] }, m = a0.length; for (let i = 0; i + 1 < m; i++) for (const [x, y] of [[0, 1], [1, 2], [3, 0]] as const) { const p = x * m + i, r = y * m + i; rim.f.push(p, r, r + 1, p, r + 1, p + 1); rim.g.push(i * 3 + x, i * 3 + x); }
  out.push(part(to(rim), { c: '#3e2a23', v: 0.1, top: 0.1, surf: 'brick' })); if (d) return out;
  out.push(part(join(...[-0.36, -0.18, 0, 0.18, 0.36].map((x) => to(tube([[x * w, 0, 0.45], [x * w, h * (1 - x * x * 1.6) * 0.96, 0.45]], [0.035 * w], 4))), ...[0.3, 0.6].map((y) => to(tube([[-w * 0.5, y * h, 0.45], [w * 0.5, y * h, 0.45]], [0.03 * w], 4)))), IRON));
  if (o.spill) out.push(part(to(loft([{ y: 0, rx: w * 0.3, rz: 0.1, z: 0.6 }, { y: -0.02, rx: w * 0.36, rz: o.spill * 0.5, z: o.spill * 0.5 }, { y: -0.6, rx: w * 0.4, rz: o.spill * 0.55, z: o.spill * 0.55 }].reverse(), { n: 9 })), MELT));
  return out;
}
const iron = (r: number, h: number, ys: readonly number[], n: number, w = 0.35): Poly => join(...ys.map((y) => loft([{ y: y * h - w, r: bellyAt(r, h, y * h - w) + 0.12 }, { y: y * h + w, r: bellyAt(r, h, y * h + w) + 0.12 }], { n, capTop: false, capBot: false })));
/** A walk round the belly on brackets, with a rail, and lamps for whoever has the night shift. */
function gallery(r: number, y: number, n: number, w: number): Prop {
  const deck = loft([{ y: y - 0.12, r: r + w }, { y, r: r + w }, { y, r: r - 0.4 }, { y: y - 0.12, r: r - 0.4 }], { n, capTop: false, capBot: false }); return [part(join(deck, ...Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return join(tube([polar(a, r - 0.2, y - w * 1.1), polar(a, r + w * 0.95, y - 0.1)], [0.12, 0.09], 4), tube([polar(a, r + w - 0.1, y), polar(a, r + w - 0.1, y + 1.1)], [0.06], 4)); }), loft([{ y: y + 1.05, r: r + w - 0.06 }, { y: y + 1.17, r: r + w - 0.06 }], { n, capTop: false, capBot: false })), SAWN), part(join(...Array.from({ length: Math.ceil(n / 4) }, (_, i) => { const a = (i / Math.ceil(n / 4)) * TAU + 0.2; return xf(block(0.28, 0.36, 0.28), { p: polar(a, r + w - 0.1, y + 1.4) }); })), HOT)];
}

/** Each of them fires for nine days. They are lit in turn, so that there is never a night without one. */
function kilnGreat(v: number, d: Detail): Prop {
  const R = 14.6, H = 62, n = d ? 14 : 34, out: Prop = [part(bottle(R, H, n, 12), great(H)), ...fire([0, H - 1, 0], d ? 11 : 9.5, 201 + v, d)];
  const mouths = [0, 1.05, 2.1, 3.14, 4.19, 5.24].map((a) => a + v * 0.3); for (const [i, a] of mouths.entries()) if (!d || i < 4) out.push(...maw(polar(a, bellyAt(R, H, 2) - 0.7, 0.2), a, 4.6, i % 2 ? 6 : 8, d, { spill: i === 0 ? 7 : 0, paint: i === 0 ? WHITEHOT : HOT })); if (d) return [...out, part(iron(R, H, [0.3, 0.6, 0.9], n, 0.6), IRON)];
  out.push(part(iron(R, H, [0.2, 0.34, 0.47, 0.6, 0.74, 0.9], n), IRON), ...gallery(bellyAt(R, H, 21), 21, 22, 1.9), ...gallery(bellyAt(R, H, 34), 34, 16, 1.6), part(xf(splash(11, 21 + v), { p: [0, 9.6, bellyAt(R, H, 15) + 0.35], r: [0.02, 0, 0] }), WHITE));
  // Cracks, where the heat shows through.
  const r = rnd(211 + v); out.push(part(join(...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + r(), pts = Array.from({ length: 6 }, (_x, k): V3 => { const y = 24 + (i % 3) * 7 + k * 2.1; return polar(a + (r() - 0.5) * 0.12, bellyAt(R, H, y) + 0.05, y); }); return tube(pts, [0.02, 0.14, 0.1, 0.16, 0.08, 0.02], 4); })), RED));
  // A stair up the outside, for people one can spare.
  out.push(part(join(...Array.from({ length: 60 }, (_, i) => { const t = i / 60, y = 1 + t * 20, a = 0.55 + t * 2.6; return xf(block(1.5, 0.14, 0.62), { p: polar(a, bellyAt(R, H, y) + 0.7, y), r: [0, a + Math.PI / 2, 0] }); })), SAWN));
  return out;
}
/** Sixteen metres of it, twenty high. What runs down the inside of the spouts is not water. */
function kilnWall(v: number, d: Detail): Prop {
  const L = 8.1, H = 19, r = rnd(221 + v), out: Prop = [part(xf(loft([{ y: -16, rx: L, rz: 5.2, sq: 1 }, { y: 0, rx: L, rz: 3.4, sq: 1 }, { y: H - 2.4, rx: L, rz: 2.3, sq: 1 }, { y: H - 2.3, rx: L, rz: 2.9, sq: 1 }, { y: H, rx: L, rz: 2.9, sq: 1 }], { n: 4, phase: Math.PI / 4 }), { s: [1.06, 1, 1.06] }), great(H, 0.8))], teeth = d ? 3 : 6;
  out.push(part(join(...[-1, 1].flatMap((s) => Array.from({ length: teeth }, (_, i) => xf(block((2 * L) / teeth * 0.62, 2 + (r() - 0.5) * 0.5, 0.8, { y0: 0, tx: 0.84 }), { p: [-L + (2 * L * (i + 0.5)) / teeth, H - 0.05, s * 2.5] })))), great(4, 0.1)));
  out.push(part(join(...[-5.4, -1.8, 1.8, 5.4].map((x) => xf(block(0.55, 2.4, 0.2), { p: [x, 12.2, 2.78] }))), v % 2 ? HOT : RED)); if (d) return out;
  out.push(part(join(xf(block(2.2, 34, 2.4, { y0: -16, tz: 0.3 }), { p: [-6.6, 0, 3.6] }), xf(block(2.2, 34, 2.4, { y0: -16, tz: 0.3 }), { p: [6.6, 0, 3.6] })), great(H, 0.8)), part(join(...Array.from({ length: 9 }, (_, i) => tube([[-7.2 + i * 1.8, H - 1.4, 2.8], [-7.2 + i * 1.8 + (r() - 0.5) * 0.5, H - 0.4, 5], [-7.2 + i * 1.8, H + 2.2, 6.2]], [0.24, 0.18, 0.02], 5)), tube([[-8, 9.6, 3.1], [8, 9.6, 3.1]], [0.16], 5)), IRON));
  if (v === 0) out.push(part(xf(splash(10, 31), { p: [0, 3.2, 3.18], r: [-0.055, 0, 0] }), WHITE));
  else if (v === 1) out.push(...mask([0, 9.4, 3.2], 11));
  // Where the slag goes over: a spout, and a bright line down to the foot.
  else if (v === 2) out.push(part(join(tube([[0, H - 3.4, 2.4], [0, H - 3.8, 4.6]], [0.8, 0.7], 7)), { c: '#3e2a23', v: 0.1, surf: 'brick' }), part(join(tube([[0, H - 3.6, 4.5], [0, H - 5.2, 5], [0, 6, 4.4], [0, -0.4, 4.6]], [0.36, 0.3, 0.42, 1.2], 6)), MELT));
  else if (v === 3) out.push(part(join(...[-3.4, 0, 3.4].map((x) => chain([x, 11, 3.0], [x + (r() - 0.5), 3.4 + r() * 2, 3.5], 0, 12, 0.1))), IRON), ...[-3.4, 3.4].flatMap((x) => mask([x, 3.2, 3.6], 3.6)));
  else out.push(part(join(...(v === 4 ? [-4, 0, 4] : [-2.4, 2.4]).map((x) => xf(block(1.6, 26, 1.6, { y0: -14, tz: 0.3 }), { p: [x, 0, 3.5] }))), great(H, 0.8)), part(join(...(v === 4 ? [-2, 2] : [0]).flatMap((x) => [5, 7.6].map((y) => xf(block(0.4, 1.4, 0.2), { p: [x, y, 3.1] })))), RED));
  return out;
}
/** The one road goes through the mouth of it. That was the architect's joke; he went through it as well. */
function kilnGate(_v: number, d: Detail): Prop {
  const R = 6.3, H = 38, cx = 11.8, n = d ? 12 : 26, G = great(H, 0.72), out: Prop = []; for (const s of [-1, 1]) out.push(part(xf(bottle(R, H, n, 14), { p: [s * cx, 0, 0] }), G), ...fire([s * cx, H - 0.6, 0], 5.2, 231 + s, d), part(xf(iron(R, H, d ? [0.5] : [0.14, 0.3, 0.46, 0.62, 0.78, 0.92], n, 0.25), { p: [s * cx, 0, 0] }), IRON), part(xf(block(3.4, H * 0.55, 9, { y0: -12, tz: 0.7 }), { p: [s * 16.2, 0, 0] }), G));
  const m = d ? 6 : 14, top = 25, arch = (x: number): number => 11.4 + Math.sqrt(Math.max(0, 1 - (x / 6.6) ** 2)) * 4.2, q: Poly = { p: [], f: [], g: [] }; for (let i = 0; i <= m; i++) { const x = -6.6 + (13.2 * i) / m; q.p.push(x, arch(x), 3.6, x, top, 2.6, x, top, -2.6, x, arch(x), -3.6); } let g = 0; for (let i = 0; i < m; i++) { const a = i * 4, b = a + 4; for (const [w, x, y, z] of [[a, b, b + 1, a + 1], [a + 1, b + 1, b + 2, a + 2], [a + 2, b + 2, b + 3, a + 3], [a + 3, b + 3, b, a]] as const) { q.f.push(w, x, y, w, y, z); q.g.push(g, g); g++; } }
  out.push(part(q, G)); 
  // The face over it. Its eyes are two small furnaces; somebody has to climb up and feed them.
  const [clay, holes] = mask([0, 20.4, 3.1], 17); out.push(clay!, part(holes!.poly, WHITEHOT)); if (d) return out;
  out.push(part(join(...[-5, -3, -1, 1, 3, 5].map((x) => xf(loft([{ y: 0, r: 0.03 }, { y: 1.6, r: 0.34 }, { y: 5.4, r: 0.32 }], { n: 6 }), { p: [x, arch(x) - 3.2, 1.6] })), ...[-1, 1].flatMap((s) => [chain([s * 6, 22, 3.4], [s * 15.5, 17, 5.4], 2.4, 22, 0.16), chain([s * 6, 18, 3.6], [s * 15.5, 12, 5.4], 2, 20, 0.16)])), IRON));
  for (const s of [-1, 1]) out.push(...maw([s * cx, 0.4, bellyAt(R, H, 2) - 0.5], 0, 3.2, 5.6, d), ...standard([s * cx, 21, bellyAt(R, H, 14) + 0.9], 4.4, 11, d, { seed: 241 + s, torn: 0.2, stiff: 0.012 }), part(xf(block(5, 0.3, 0.3), { p: [s * cx, 21.1, bellyAt(R, H, 14) + 0.8] }), IRON), part(join(...[0.7, 1.7, -0.7, -1.7].map((a) => xf(block(0.5, 2.4, 0.3), { p: add(polar(a, bellyAt(R, H, 24) + 0.02, 24), [s * cx, 0, 0]), r: [0, a, 0] }))), HOT));
  out.push(part(join(...Array.from({ length: 7 }, (_, i) => xf(block(1.2, 1.7, 0.7, { y0: 0, tx: 0.84 }), { p: [-5.4 + i * 1.8, top, 2.3] }))), great(4, 0.1)));
  return out;
}
function kilnTower(v: number, d: Detail): Prop {
  const R = 6.1, H = 44, n = d ? 12 : 24, G = great(H, 0.66), out: Prop = [part(bottle(R, H, n, 16), G), ...fire([0, H - 0.6, 0], 5.4, 251 + v, d), part(iron(R, H, d ? [0.5, 0.8] : [0.12, 0.28, 0.44, 0.6, 0.76, 0.92], n, 0.25), IRON)]; if (d) return out;
  return [...out, ...gallery(bellyAt(R, H, 18), 18, 14, 1.6), part(join(...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785, y = 9 + (i % 3) * 5; return xf(block(0.5, 2.2, 0.3), { p: polar(a, bellyAt(R, H, y) + 0.02, y), r: [0, a, 0] }); })), HOT), part(xf(splash(6, 41 + v), { p: [0, 3.4, bellyAt(R, H, 6) + 0.2] }), WHITE)];
}
/** A chimney and nothing else. The slopes are full of them; what they are the chimneys of lies underneath. */
function kilnStack(v: number, d: Detail): Prop {
  const H = 33, n = d ? 8 : 14, out: Prop = [part(loft([{ y: -10, r: 3.6 }, { y: 0, r: 3.3 }, { y: 5, r: 2.7 }, { y: 6, r: 2.2 }, { y: H - 2, r: 1.55 }, { y: H - 1.8, r: 1.95 }, { y: H, r: 1.95 }], { n, capTop: false }), great(H, 0.5)), ...fire([0, H - 0.6, 0], 2.6, 261 + v, d)]; if (d) return out;
  return [...out, part(join(...[8, 14, 20, 26].map((y) => { const k = 2.2 - ((y - 6) / 25) * 0.65; return loft([{ y: y - 0.2, r: k + 0.08 }, { y: y + 0.2, r: k + 0.08 }], { n, capTop: false, capBot: false }); }), ...Array.from({ length: 30 }, (_, i) => { const y = 1.5 + i; return xf(block(0.7, 0.08, 0.4), { p: [0, y, (y < 6 ? 2.9 : 2.2 - ((y - 6) / 25) * 0.65) + 0.2] }); })), IRON), ...maw([0, 0.2, 3.0], 0, 1.8, 2.6, d)];
}
/**
 * The seat of it all: a palm of brick as broad as a village, five chimneys for fingers, and a door in the heel of the hand.
 * The Potter had it built round himself. It has been said that he is not done with it.
 */
function kilnSeat(_v: number, d: Detail): Prop {
  const n = d ? 18 : 40, H = 52, G = great(96, 0.62), out: Prop = [];
  const palm = loft([{ y: -18, rx: 23, rz: 21 }, { y: 0, rx: 22.4, rz: 20.4 }, { y: 7, rx: 20.4, rz: 17.6 }, { y: 16, rx: 19.2, rz: 14.6 }, { y: 28, rx: 20.4, rz: 12.4 }, { y: 40, rx: 21.4, rz: 10.6 }, { y: H - 2, rx: 21, rz: 9 }, { y: H + 4, rx: 18.4, rz: 6.6 }, { y: H + 6, rx: 14, rz: 4 }], { n, capTop: true }); out.push(part(palm, G));
  // Four fingers and a thumb, each a chimney one could drive a cart up.
  const finger = (path: readonly V3[], r0: number, r1: number): Poly => tube(path, path.map((_, i) => { const t = i / (path.length - 1); return (r0 + (r1 - r0) * t) * (i % 2 && i < path.length - 1 ? 1.07 : 1); }), d ? 9 : 16);
  const tips: V3[] = [[-19.5, 88, 1], [-7.6, 101, 0.4], [5.6, 104, 0.4], [17.6, 95, 1], [38, 62, 4]], paths: V3[][] = [[[-16.6, 44, 0], [-17.4, 58, 0], [-18.6, 72, 0.6], tips[0]!], [[-6, 46, 0], [-6.4, 64, 0], [-7.2, 84, 0], tips[1]!], [[5, 46, 0], [5, 64, 0], [5.4, 86, 0], tips[2]!], [[15.8, 44, 0], [16, 60, 0], [17, 78, 0.6], tips[3]!], [[14, 17, 2], [27, 29, 3], [34, 45, 3.6], tips[4]!]];
  for (const [i, p] of paths.entries()) { const w = i === 4 ? 6 : 5.1; out.push(part(finger(p, w, w * 0.6), G)); const t = tips[i]!; out.push(part(xf(loft([{ y: -1.4, r: w * 0.6 }, { y: -1.2, r: w * 0.78 }, { y: 0.6, r: w * 0.78 }, { y: 0.7, r: w * 0.6 }], { n: d ? 9 : 16, capTop: false }), { p: t }), { c: '#241c1a', v: 0.08, top: 0.1, surf: 'brick' }), part(xf(loft([{ y: 0.2, r: w * 0.58 }, { y: 0.3, r: w * 0.56 }], { n: 9 }), { p: t }), HOT), ...fire(add(t, [0, 0.6, 0]), d ? 8 : 7, 271 + i, d)); }
  out.push(...maw([0, 0.6, 19.4], 0, 12, 17, d, { spill: 9, paint: WHITEHOT })); for (const s of [-1, 1]) out.push(...maw([s * 13.4, 0.4, 14.6], s * 0.62, 4.4, 7, d)); out.push(part(xf(hand(19), { p: [0, 21.5, 14.5], r: [-0.12, 0, 0] }), WHITEHOT)); if (d) return out;
  // Lines across the palm. Somebody has read them, and moved away.
  const line = (pts: readonly (readonly [number, number])[], w: number): Poly => tube(pts.map(([x, y]): V3 => { const t = Math.max(0, Math.min(1, (y - 16) / 34)), rz = 14.6 - t * 5.2; return [x, y, Math.sqrt(Math.max(0, 1 - (x / 21) ** 2)) * rz + 0.12]; }), pts.map((_, i) => (i === 0 || i === pts.length - 1 ? 0.04 : w)), 4);
  out.push(part(join(line([[-15, 40], [-12, 34], [-12.6, 27], [-9.8, 20], [-10.6, 13]], 0.3), line([[14, 44], [11.6, 38], [12.4, 31], [9.6, 24], [11, 15]], 0.3), line([[-13, 47], [-6, 45.4], [1, 47.2], [8, 45.6], [14, 48]], 0.26), line([[-17, 24], [-14, 21], [-15, 16]], 0.2)), RED));
  for (const p of paths.slice(0, 4)) out.push(part(join(...[0.3, 0.55, 0.8].map((t) => { const i = Math.min(2, Math.floor(t * 3)), k = t * 3 - i, a = p[i]!, b = p[i + 1]!, at: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], r = 5.1 * (1 - 0.4 * t) + 0.35; return xf(loft([{ y: -0.4, r }, { y: 0.4, r }], { n: 16, capTop: false, capBot: false }), { p: at }); })), IRON), part(join(...[0.42, 0.66].map((t) => { const i = Math.min(2, Math.floor(t * 3)), k = t * 3 - i, a = p[i]!, b = p[i + 1]!; return xf(block(0.7, 3.2, 0.3), { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 5.1 * (1 - 0.4 * t) + 0.25] }); })), HOT));
  // Steps, a road of light, and two rows of iron for people to be tied to.
  out.push(part(join(...[0, 1, 2, 3].map((i) => xf(loft([{ y: -8, rx: 13 - i, rz: 8 - i * 1.4, sq: 0.9 }, { y: 0.5 + i * 0.4, rx: 12.6 - i, rz: 7.6 - i * 1.4, sq: 0.9 }], { n: 18 }), { p: [0, 0, 18.5] }))), { c: '#4a332b', v: 0.08, surf: 'brick' }));
  out.push(part(join(...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => tube([[s * (13 + i * 2.2), -4, 20 - i * 2.8], [s * (13.2 + i * 2.2), 6, 21.4 - i * 2.8], [s * (12.2 + i * 2.2), 9.6, 23.6 - i * 2.8]], [0.5, 0.36, 0.03], 5))), ...[-1, 1].map((s) => chain([s * 17, 40, 8.6], [s * 13, 9.6, 22.6], 3, 30, 0.2))), IRON), part(join(...[-7, -2.4, 2.4, 7].map((x) => xf(block(0.4, 0.2, 7), { p: [x, 0.75, 23] }))), MELT));
  return out;
}
const many = (variants: number, build: KitEntry['build'], plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
export const KILN_KIT = {
  kiln_great: many(2, kilnGreat, () => ({ at: [0, 65, 0], size: 8, soot: 0.95, tall: 1.52 })), kiln_wall: many(7, kilnWall), kiln_gate: many(1, kilnGate), kiln_tower: many(2, kilnTower, (v) => (v ? null : { at: [0, 46, 0], size: 4, soot: 0.95, tall: 1.4 })), kiln_stack: many(2, kilnStack, () => ({ at: [0, 34, 0], size: 4, soot: 0.95, tall: 1.8 })), kiln_seat: many(1, kilnSeat, () => ({ at: [0, 104, 0], size: 13, soot: 0.95, tall: 1.6 })),
} satisfies Partial<Record<HostStructureKind, KitEntry>>;
