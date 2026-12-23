import type { PlaceStructureKind } from '@frontier/shared';
import { card } from '../../../materials/geo/index.ts';
import type { Card } from '../../../materials/surfaces.ts';
import { leafy } from '../biomes/timber.ts';
import { cards, moved, polar, soft } from '../biomes/shapes.ts';
import type { Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';
import { TAU, add, block, circle, drift, join, loft, rnd, rock, tube, xf, type Paint, type Poly, type Rng, type V3 } from './masonry.ts';

/**
 * The temples of Jadewater. Their builders counted the days very carefully, right up to the last one.
 * Pale stone gone green, cinnabar in the grooves, jade for eyes; the jungle is patient and has the roof already.
 */
const CARVED: Paint = { c: (f) => (f.ny > 0.55 ? (f.g % 3 ? '#66743e' : '#7a8450') : f.g % 7 === 3 ? '#7a7763' : f.nx < -0.55 ? '#74775f' : '#989179'), v: 0.07, top: 0.08, fade: [-0.3, 2.6, 0.62], surf: 'stone' };
const COURSES: Paint = { ...CARVED, surf: 'brick' }, CINNABAR: Paint = { c: (f) => (f.g % 4 === 1 ? '#6d4233' : '#8c4c38'), v: 0.1, top: 0.05, surf: 'stone' }, JADE: Paint = { c: '#4fae86', v: 0.1, top: 0.25, surf: 'none' }, HOLE: Paint = { c: '#17140f', v: 0.02, top: 0, surf: 'none' }, VINE: Paint = { c: '#5d7a35', v: 0.18, top: 0 }, ROOT: Paint = { c: (f) => (f.ny > 0.5 ? '#6d7a45' : f.g % 5 === 2 ? '#8f836c' : '#766a55'), v: 0.07, top: 0.1, surf: 'bark' };
const slab = (w: number, h: number, d: number, p: V3, o: { bev?: number; tx?: number; tz?: number; yaw?: number; tilt?: number } = {}): Poly => xf(block(w, h, d, { y0: 0, bev: o.bev ?? 0.05, ...(o.tx ? { tx: o.tx } : {}), ...(o.tz ? { tz: o.tz } : {}) }), { p, r: [0, o.yaw ?? 0, o.tilt ?? 0] });
/** Creepers that hang over an edge from `a` to `b`, down to `len`, looking along `out`. */
function creep(r: Rng, a: V3, b: V3, n: number, len: number, out: V3, into: Poly, kind: Card = 'hanging', least = 0.2): void {
  for (let i = 0; i < n; i++) { const t = (i + r() * 0.8) / n, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], l = Math.min(len * (0.35 + r() * 0.65), p[1] - least); if (l > 0.35) card(kind, add(p, [out[0] * 0.1, 0.12, out[2] * 0.1]), [out[0] * 0.06, -1, out[2] * 0.06], out, 0.8 + r() * 0.7, l, into); }
}
/** Something with large leaves that has found a crack. */
function sprout(r: Rng, at: V3, s: number, into: Poly, kind: Card = 'bigleaf', n = 5): void { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(); card(kind, at, [Math.sin(a) * 0.8, 1, Math.cos(a) * 0.8], [Math.cos(a), 0.2, -Math.sin(a)], s * (0.8 + r() * 0.4), s * (0.8 + r() * 0.5), into); } }
const green = (p: Poly, round: V3, c = '#6c8c3e'): Prop => (p.f.length ? [part(p, { c, v: 0.18, top: 0, round, sway: (_x, y) => 0.012 + Math.max(0, y) * 0.002 })] : []);

/** The face they put on everything: it eats the sun every evening, and was paid to give it back. */
function mask(at: V3, s: number, yaw = 0, d: Detail = 0): Prop {
  const to = (p: Poly): Poly => xf(p, { s, r: [0, yaw, 0], p: at }), eye = (q: number): Poly => xf(loft([{ y: 0, r: 0.24 }, { y: 0.12, r: 0.24 }, { y: 0.16, r: 0.18 }], { n: d ? 5 : 9 }), { r: [Math.PI / 2, 0, 0], p: [q * 0.42, 0.72, 0] });
  const face = [slab(1.7, 0.2, 0.26, [0, 0.98, 0.05]), slab(0.34, 0.6, 0.34, [0, 0.42, 0.08], { tx: 0.7 }), eye(-1), eye(1), slab(1.35, 0.14, 0.24, [0, 0.3, 0.04])];
  if (d) return [part(join(...face.map(to)), CARVED), part(join(...[-1, 1].map((q) => to(xf(block(0.18, 0.18, 0.1), { p: [q * 0.42, 0.72, 0.17] })))), JADE)];
  face.push(tube([[0, 0.55, 0.26], [0, 0.38, 0.5], [0, 0.5, 0.68], [0, 0.66, 0.6]].map((p): V3 => p as unknown as V3), [0.15, 0.12, 0.09, 0.05], 6), ...[-1, 1].flatMap((q) => [slab(0.24, 0.62, 0.2, [q * 0.98, 0.34, 0.02]), xf(loft([{ y: 0, r: 0.15 }, { y: 0.12, r: 0.13 }], { n: 7 }), { r: [Math.PI / 2, 0, 0], p: [q * 0.98, 0.66, 0.1] })]));
  const teeth = [-0.48, -0.24, 0, 0.24, 0.48].map((x, i) => xf(block(0.17, i % 4 === 0 ? 0.42 : 0.22, 0.14, { y0: 0, tx: 1.8, tz: 1.4 }), { p: [x, i % 4 === 0 ? -0.1 : 0.1, 0.06] }));
  return [part(join(...[...face, ...teeth].map(to)), CARVED), part(to(slab(1.32, 0.34, 0.08, [0, 0.02, 0.0])), CINNABAR), part(join(...[-1, 1].map((q) => to(xf(loft([{ y: 0, r: 0.13 }, { y: 0.07, r: 0.08 }], { n: 7 }), { r: [Math.PI / 2, 0, 0], p: [q * 0.42, 0.72, 0.15] })))), JADE)];
}
/** Head of the feathered snake, jaws open, looking along +z from its neck. */
function serpent(s: number, d: Detail): Prop {
  const to = (p: Poly): Poly => xf(p, { s }), up = loft([{ y: -0.2, rx: 0.34, rz: 0.26 }, { y: 0.25, rx: 0.44, rz: 0.3, z: -0.04 }, { y: 0.7, rx: 0.36, rz: 0.2, z: -0.02 }, { y: 1.02, rx: 0.24, rz: 0.13, z: 0.0 }, { y: 1.12, rx: 0.14, rz: 0.08, z: -0.03 }], { n: d ? 6 : 10 }), low = loft([{ y: 0, rx: 0.3, rz: 0.12 }, { y: 0.5, rx: 0.27, rz: 0.1 }, { y: 0.88, rx: 0.17, rz: 0.06 }], { n: d ? 5 : 8 });
  const head: Poly[] = [xf(up, { r: [Math.PI / 2 - 0.22, 0, 0], p: [0, 0.2, 0] }), xf(low, { r: [Math.PI / 2 + 0.3, 0, 0], p: [0, -0.1, 0.08] })];
  if (d) return [part(join(...head.map(to)), CARVED)];
  for (let i = 0; i < 9; i++) { const a = -1.9 + (i / 8) * 3.8; head.push(xf(xf(block(0.24, 0.62, 0.08, { y0: 0.26, tx: 0.5 }), { r: [-0.55, 0, 0] }), { r: [0, 0, a], p: [0, 0.1, -0.12] })); }
  head.push(...[-1, 1].flatMap((q) => [xf(block(0.07, 0.24, 0.07, { y0: 0, tx: 2, tz: 2 }), { p: [q * 0.17, 0.08, 0.88] }), slab(0.2, 0.1, 0.34, [q * 0.26, 0.46, 0.22], { tilt: q * -0.35 })]), xf(loft([{ y: 0, r: 0.12 }, { y: 0.14, r: 0.05 }], { n: 6 }), { p: [0, 0.4, 0.82] }));
  return [part(join(...head.map(to)), CARVED), part(join(...[-1, 1].map((q) => to(xf(rock(() => 0.5, 0.085, { detail: 1, cuts: 0, rough: 0 }), { p: [q * 0.3, 0.38, 0.38] })))), JADE), part(to(tube([[0, 0.02, 0.1], [0, -0.06, 0.8], [0.08, 0.0, 1.15]], [0.09, 0.07, 0.02], 5)), CINNABAR)];
}
/** A stone skull. The wall of them is a calendar too, in its way. */
const skull = (p: V3, s: number, yaw: number): Poly[] => [xf(loft([{ y: -0.42, rx: 0.2, rz: 0.24, z: 0.06 }, { y: -0.12, rx: 0.3, rz: 0.3, z: 0.03 }, { y: 0.16, rx: 0.36, rz: 0.36 }, { y: 0.4, rx: 0.24, rz: 0.26 }], { n: 7 }), { p, s, r: [0, yaw, 0] })];
const sockets = (p: V3, s: number, yaw: number): Poly[] => [...[-1, 1].map((q) => xf(xf(block(0.17, 0.17, 0.1), { p: [q * 0.14, 0.04, 0.32] }), { p, s, r: [0, yaw, 0] })), xf(xf(block(0.26, 0.05, 0.1), { p: [0, -0.28, 0.28] }), { p, s, r: [0, yaw, 0] })];

/** Five tiers, one stair, and at the top a small room with a very good view and a drain in its floor. */
function stair(v: number, d: Detail): Prop {
  const r = rnd(601 + v), half = [5, 4.15, 3.35, 2.6, 1.95], th = 1.15, out: Prop = [], tiers: Poly[] = [], bands: Poly[] = [], dents: Poly[] = [], broken = v === 1 ? 1 : -1;
  half.forEach((q, i) => {
    const y = i * th; tiers.push(slab(q * 2, th * 0.62, q * 2, [0, y - (i ? 0 : 0.4), 0], { bev: 0.03, tx: 0.95, tz: 0.95 })); bands.push(slab(q * 1.96, 0.2, q * 1.96, [0, y + th - 0.2, 0], { bev: d ? 0 : 0.05 }));
    if (d) { tiers.push(slab(q * 1.86, th * 0.5, q * 1.86, [0, y + th * 0.5, 0], { bev: 0 })); return; }
    tiers.push(slab(q * 1.84, th * 0.36, q * 1.84, [0, y + th * 0.56, 0], { bev: 0 }));
    // Panels between the bands: square ends of beams that were never beams.
    const n = Math.round(q * 1.25), s = q * 0.92; for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n - 0.5) * 2 * s * 0.94; if (Math.abs(x) > 1.6) dents.push(slab(0.42, 0.24, 0.1, [x, y + th * 0.56, s + 0.02])); for (const w of [-1, 1]) dents.push(slab(0.1, 0.24, 0.42, [w * (s + 0.02), y + th * 0.56, x])); }
  });
  const top = th * 5, run = (t: number): V3 => [0, t * top, 5.85 - t * 3.65], N = d ? 6 : 19, W = 1.15, steps = Array.from({ length: N }, (_, i) => { const a = run(i / N), b = run((i + 1) / N); return slab(W * 2, b[1] - a[1] + 0.02, a[2] - 1.5, [0, a[1], (a[2] + 1.5) / 2], { bev: 0 }); });
  const cheek = (q: number): Poly => { const x0 = q * W, x1 = q * (W + 0.42), a = run(-0.02), b = run(1); const lo = Math.min(x0, x1), hi = Math.max(x0, x1), up = 0.34; return { p: [lo, -0.3, a[2] + 0.2, hi, -0.3, a[2] + 0.2, hi, a[1] + up, a[2] + 0.2, lo, a[1] + up, a[2] + 0.2, lo, b[1] + up, b[2] + 0.1, hi, b[1] + up, b[2] + 0.1, hi, b[1] + up, 1.4, lo, b[1] + up, 1.4, lo, -0.3, 1.4, hi, -0.3, 1.4], f: [0, 1, 2, 0, 2, 3, 3, 2, 5, 3, 5, 4, 4, 5, 6, 4, 6, 7, 1, 9, 6, 1, 6, 5, 1, 5, 2, 0, 3, 4, 0, 4, 7, 0, 7, 8], g: [0, 0, 1, 1, 2, 2, 4, 4, 4, 6, 6, 6] }; };
  out.push(part(join(...tiers), COURSES), part(join(...bands, ...dents, cheek(-1), cheek(1)), CARVED), part(join(...steps), { ...CARVED, c: (f) => (f.ny > 0.5 ? (f.g % 4 ? '#8c8a70' : '#6f7b48') : '#7d7863') }));
  // The room on top, with a crest on its roof taller than itself.
  const Y = top - 0.02; out.push(part(join(...[-1, 1].map((q) => slab(0.95, 1.75, 2.2, [q * 0.98, Y, -0.35])), slab(2.9, 1.75, 0.5, [0, Y, -1.2]), slab(3.2, 0.3, 2.6, [0, Y + 1.72, -0.35]), slab(2.9, 0.62, 2.2, [0, Y + 2.0, -0.35], { tx: 0.74, tz: 0.6 })), CARVED), part(slab(1.02, 1.7, 0.1, [0, Y, -0.55], { bev: 0 }), HOLE));
  for (const [i, x] of (d ? [0] : [-0.8, -0.27, 0.27, 0.8]).entries()) if (i !== broken) out.push(part(slab(d ? 1.9 : 0.4, d ? 1.0 : 1.05 + (i % 3 ? 0.35 : 0), 0.34, [x, Y + 2.55, -0.35], { tx: 0.85 }), CARVED));
  if (!d) out.push(part(slab(1.9, 0.16, 0.3, [0, Y + 3.05, -0.35]), CINNABAR), ...mask([0, Y + 1.98, 0.82], 0.62));
  for (const q of [-1, 1]) out.push(...serpent(0.95, d).map((p) => part(xf(p.poly, { p: [q * (W + 0.22), 0.62, 5.62], r: [0.1, q * 0.12, 0] }), { ...p.paint, fade: undefined })));
  if (d) return [...out, part(drift(r, [-3.9, 0.9, -2.8], [2.6, 1.9, 2.4], 8), { c: '#5d6d38', v: 0.1, surf: 'moss' })];
  // What the rains brought down, and what grew on it.
  const low = cards(), hang = cards(), side = v ? 1 : -1;
  out.push(part(join(drift(r, [side * 4.0, 0.5, -3.0], [1.75, 1.7, 1.9]), drift(r, [side * 3.4, 2.1, -1.6], [1.4, 1.1, 1.5]), drift(r, [-side * 3.7, 1.1, 1.4], [0.9, 0.5, 1.6])), { c: (f) => (f.ny > 0.45 ? '#5f7038' : '#5b5038'), v: 0.1, top: 0.1, surf: 'moss' }));
  for (const [i, q] of half.entries()) { const y = (i + 1) * th; creep(r, [-q, y, q * 0.98], [-1.7, y, q * 0.98], 4 - (i >> 1), 1.5, [0, 0, 1], hang); creep(r, [1.7, y, q * 0.98], [q, y, q * 0.98], 4 - (i >> 1), 1.5, [0, 0, 1], hang); for (const s of [-1, 1]) creep(r, [s * q * 0.98, y, -q], [s * q * 0.98, y, q], 6 - i, 1.6, [s, 0, 0], hang); creep(r, [-q, y, -q * 0.98], [q, y, -q * 0.98], 5 - i, 1.6, [0, 0, -1], hang); }
  for (let i = 0; i < 9; i++) { const k = Math.floor(r() * 4), q = half[k]! - 0.25, s = r() < 0.5 ? -1 : 1, w = (r() - 0.5) * 2 * q; sprout(r, r() < 0.4 && Math.abs(w) > 1.8 ? [w, (k + 1) * th - 0.05, q] : [s * q, (k + 1) * th - 0.05, w], 0.9 + r() * 0.5, low, i % 3 ? 'bigleaf' : 'fan', 4); }
  out.push(...green(hang, [0, 1, 0], '#587433'), ...green(low, [0, 0, 0], '#6d8f3c'));
  const tree = leafy({ h: 6.2, girth: 0.2, from: 0.42, top: 0.7, limbs: 5, reach: 0.42, rise: [0.5, 1.1], crook: 0.9, sub: 0, leaf: ['#2c4a22', '#4e7a30', '#8caa46'], bark: (f) => (f.g % 4 ? '#7d7260' : '#94886f'), card: 'bough', clump: 1.15, flat: 0.55, n: 8, size: 1.25, heart: 0.3 }, 611 + v * 5, 0);
  out.push(...moved(tree, [side * 3.5, 2.9, -1.7]), part(join(...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + r(), e = polar(a, 1.5 + r()); return tube([[side * 3.5, 3.4, -1.7], add([side * 3.5, 2.5, -1.7], polar(a, 0.7)), add([side * 3.6, 1.2 + r() * 0.8, -1.7], e), add([side * 3.7, 0.2 + r() * 0.5, -1.7], polar(a + 0.2, 2.0 + r() * 0.6))], [0.13, 0.1, 0.07, 0.02], 4); })), ROOT));
  return out;
}

/** They knew the pointed arch and did not trust it. Stones that lean on each other were good enough. */
function gate(v: number, d: Detail): Prop {
  const r = rnd(621 + v), body: Poly[] = [], trim: Poly[] = [], out: Prop = [], jit = (): number => (d ? 0 : (r() - 0.5) * 0.05);
  for (const s of [-1, 1]) {
    for (let i = 0; i < (d ? 1 : 4); i++) { const h = d ? 3 : 0.75; body.push(slab(2.0, h - 0.01, 2.3 + jit(), [s * 2.82 + jit(), i * h - (i ? 0 : 0.3) + (i ? 0 : 0), jit()], { bev: 0.05 })); if (!i) body.push(slab(2.0, 0.4, 2.3, [s * 2.82, h - 0.4, 0], { bev: 0 })); }
    const m = d ? 2 : 5; for (let i = 0; i < m; i++) { const k = d ? 2.5 : 1, x = 1.82 - 0.36 * (i + 1) * k, w = 3.84 - Math.max(0.0, x), gone = v === 2 && s > 0 && i >= m - 1; body.push(slab(gone ? 1.6 : w, 0.45 * k - 0.01, 2.2 + jit(), [s * (gone ? 3.0 : Math.max(0, x) + w / 2), 3 + i * 0.45 * k, jit()], { bev: 0.04 })); }
    trim.push(slab(2.2, 0.42, 2.6, [s * 2.84, -0.2, 0]), slab(2.2, 0.26, 2.5, [s * 2.84, 2.76, 0]));
  }
  trim.push(slab(8.0, 0.3, 2.6, [0, 5.2, 0])); body.push(slab(7.6, 0.75, 2.3, [0, 5.48, 0], { tx: 0.86, tz: 0.7 })); if (v !== 2) trim.push(slab(4.6, 0.5, 0.7, [0, 6.2, 0], { tx: 0.8 }), ...(d ? [] : [-1.6, -0.8, 0, 0.8, 1.6].map((x, i) => slab(0.5, 0.55 + (i % 2) * 0.2, 0.5, [x, 6.6, 0], { tx: 0.6 }))));
  out.push(part(join(...body), COURSES), part(join(...trim), CARVED), ...mask([0, 4.05, 1.1], 1.0, 0, d)); if (d) return out;
  out.push(...mask([2.84, 0.7, 1.12], 0.86), ...mask([-2.84, 0.7, 1.12], 0.86), ...mask([0, 4.05, -1.1], 1.0, Math.PI), part(join(...[-1, 1].flatMap((s) => [1, -1].map((z) => slab(1.7, 0.14, 0.06, [s * 2.84, 2.5, z * 1.16])))), CINNABAR));
  const hang = cards(), low = cards(), s = v === 1 ? 1 : -1; creep(r, [-3.9, 5.5, 1.3], [3.9, 5.5, 1.3], 11, 2.2, [0, 0, 1], hang, 'hanging', 3.3); creep(r, [-3.9, 5.5, -1.3], [3.9, 5.5, -1.3], 11, 2.2, [0, 0, -1], hang, 'hanging', 3.3); creep(r, [s * 3.95, 5.5, -1.2], [s * 3.95, 5.5, 1.2], 4, 5, [s, 0, 0], hang);
  for (let i = 0; i < 5; i++) sprout(r, [(r() - 0.5) * 6, 6.05, (r() - 0.5) * 1.2], 0.9, low, i % 2 ? 'fan' : 'bigleaf', 4);
  // A fig has sat down on one side of it and will not get up again.
  const grip = Array.from({ length: 8 }, (_, i) => { const z = -1.25 + (i / 7) * 2.5, f = Math.abs(z) > 1 ? 1 : 0; return tube([[s * 2.4, 6.4, z * 0.5], [s * 3.5, 5.95, z * 0.9], [s * (4.05 - f * 0.3), 5.0, z * 1.1], [s * (3.98 - f * 0.4), 3.2 + r(), z * 1.12 + (r() - 0.5) * 0.3], [s * (3.95 - f * 0.5), 1.4, z * 1.15 + (r() - 0.5) * 0.3], [s * (4.2 + r() * 0.3), -0.2, z * 1.5]], [0.2, 0.2, 0.15, 0.12, 0.13, 0.05], 5); });
  const tree = leafy({ h: 7, girth: 0.32, from: 0.32, top: 0.62, limbs: 6, reach: 0.44, rise: [0.4, 1], crook: 0.9, sub: 1, leaf: ['#2c4a22', '#4e7a30', '#8caa46'], bark: (f) => (f.g % 4 ? '#7d7260' : '#94886f'), card: 'bough', clump: 1.35, flat: 0.55, n: 8, size: 1.4, heart: 0.3 }, 631 + v * 5, 0);
  return [...out, part(join(...grip), ROOT), ...moved(tree, [s * 2.3, 6.0, 0]), ...green(hang, [0, 3, 0], '#587433'), ...green(low, [0, 5, 0])];
}

/** Two rows of skulls, all different. The masons had models. */
function skullWall(v: number, d: Detail): Prop {
  const r = rnd(641 + v), out: Prop = [], top = v === 1 ? [3.4, 3.4, 2.5, 1.9, 1.9, 2.6] : v === 2 ? [2.6, 3.4, 3.4, 3.4, 3.4, 2.4] : [3.4, 3.4, 3.4, 3.4, 3.4, 3.4], heads: Poly[] = [], holes: Poly[] = [];
  out.push(part(join(...top.map((h, i) => slab(1.02, h + 0.3, 1.2, [-2.5 + i, -0.3, 0], { bev: d ? 0 : 0.03 }))), COURSES), part(join(slab(6.1, 0.55, 1.65, [0, -0.2, 0]), ...top.flatMap((h, i) => (h < 3 ? [] : [slab(1.02, 0.26, 1.55, [-2.5 + i, h - 0.02, 0], { bev: d ? 0 : 0.04 })])), slab(6.02, 0.14, 1.34, [0, 0.72, 0], { bev: 0 }), slab(6.02, 0.14, 1.34, [0, v === 1 ? 0.72 : 2.3, 0], { bev: 0 })), CARVED));
  if (d) return [...out, part(join(...[1, -1].flatMap((z) => (v === 1 ? [1.15] : [1.15, 1.85]).map((y) => slab(5.6, 0.5, 0.1, [0, y - 0.2, z * 0.62], { bev: 0 })))), { ...CARVED, c: '#86806a' })];
  for (const z of [1, -1]) for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) { const x = -2.6 + i * 0.65, y = 1.2 + row * 0.72; if (y + 0.4 > top[Math.min(5, Math.floor(x + 3))]! || r() < 0.1) continue; const s = 0.72 + r() * 0.12, yaw = (z > 0 ? 0 : Math.PI) + (r() - 0.5) * 0.3, p: V3 = [x, y, z * 0.62]; heads.push(...skull(p, s, yaw)); holes.push(...sockets(p, s, yaw)); }
  const hang = cards(), low = cards(); for (const [i, h] of top.entries()) if (h > 3) { creep(r, [-3 + i, h + 0.2, 0.8], [-2 + i, h + 0.2, 0.8], 1, 2.4, [0, 0, 1], hang, 'hanging', 0.6); creep(r, [-3 + i, h + 0.2, -0.8], [-2 + i, h + 0.2, -0.8], 2, 3, [0, 0, -1], hang); } else sprout(r, [-2.5 + i, h, 0], 0.9, low, i % 2 ? 'fan' : 'bigleaf', 5);
  for (let i = 0; i < 4; i++) sprout(r, [(r() - 0.5) * 5.6, -0.05, (r() < 0.5 ? -1 : 1) * 1.0], 0.75, low, 'fan', 4);
  const e = v === 2 ? 1 : -1; return [...out, part(join(...heads), { ...CARVED, c: (f) => (f.ny > 0.6 ? '#77804f' : f.g % 6 === 1 ? '#a89f83' : '#9a937b'), fade: undefined }), part(join(...holes), HOLE), part(join(...Array.from({ length: 5 }, (_, i) => { const z = -0.7 + i * 0.36; return tube([[e * 1.6, 3.7, z * 0.6], [e * 2.5, 3.75, z], [e * 3.08, 3.2, z * 1.1], [e * 3.08, 1.6, z * 1.2 + (r() - 0.5) * 0.3], [e * (3.3 + r() * 0.3), -0.2, z * 1.6]], [0.05, 0.13, 0.11, 0.09, 0.03], 5); })), ROOT), ...green(hang, [0, 1, 0], '#587433'), ...green(low, [0, -1, 0])];
}

/** Somebody important, asleep. Nobody has tried very hard to wake him. */
function face(v: number, d: Detail): Prop {
  const r = rnd(661 + v), n = d ? 9 : 22, tip: { p: V3; r: V3 } = v === 1 ? { p: [0, -0.7, 0], r: [-0.22, 0, 0.2] } : v === 2 ? { p: [0, -0.25, 0], r: [-0.08, 0, -0.09] } : { p: [0, 0, 0], r: [0, 0, 0] }, set = (p: Poly): Poly => xf(p, tip);
  const rows: readonly (readonly [number, number, number, number, number])[] = [[-0.5, 1.5, 1.5, 0, 0.5], [0.35, 1.5, 1.55, 0.06, 0.45], [0.75, 1.62, 1.68, 0.08, 0.4], [1.6, 1.86, 1.72, 0, 0.3], [2.4, 1.92, 1.74, -0.04, 0.3], [3.05, 1.88, 1.74, -0.06, 0.3], [3.35, 1.86, 1.72, -0.06, 0.3]], head: Poly[] = [], out: Prop = [];
  // Courses: every joint is a groove one can lay a finger into.
  const rings = rows.flatMap(([y, x, z, off, sq], i) => (d || i === 0 || i === rows.length - 1 ? [{ y, rx: x, rz: z, z: off, sq }] : [{ y: y - 0.04, rx: x, rz: z, z: off, sq }, { y, rx: x - 0.06, rz: z - 0.06, z: off, sq }, { y: y + 0.04, rx: x, rz: z, z: off, sq }]));
  head.push(loft(rings, { n }), loft([{ y: 3.3, rx: 2.04, rz: 1.9, sq: 0.35 }, { y: 3.72, rx: 2.04, rz: 1.9, sq: 0.35 }, { y: 3.8, rx: 1.86, rz: 1.72, sq: 0.35 }, { y: 4.5, rx: 1.5, rz: 1.4, sq: 0.3 }, { y: 4.85, rx: 0.8, rz: 0.76 }], { n }));
  head.push(xf(loft([{ y: 0, rx: 0.46, rz: 0.3 }, { y: 0.2, rx: 0.5, rz: 0.34 }, { y: 0.55, rx: 0.26, rz: 0.22 }, { y: 1.25, rx: 0.16, rz: 0.12 }], { n: d ? 5 : 9 }), { p: [0, 1.62, 1.72], r: [-0.05, 0, 0] }), ...[-1, 1].map((s) => slab(0.34, 1.7, 0.62, [s * 1.92, 1.3, -0.1], { tx: 0.9 })));
  if (d) return [part(join(...head.map(set)), CARVED), part(set(slab(1.7, 0.12, 0.2, [0, 1.06, 1.68])), CINNABAR), part(join(...[-1, 1].map((s) => set(xf(block(0.8, 0.1, 0.2), { p: [s * 0.78, 2.46, 1.52] })))), HOLE)];
  const lip = (y: number, up: number, k: number): Poly => tube([-1, -0.6, -0.2, 0, 0.2, 0.6, 1].map((t): V3 => [t * 0.92, y + up * (1 - Math.abs(t)) + (Math.abs(t) < 0.1 ? -Math.sign(up) * 0.04 : 0) + t * t * 0.09, 1.86 - t * t * 0.42]), [0.05, 0.13 * k, 0.17 * k, 0.16 * k, 0.17 * k, 0.13 * k, 0.05], 7);
  const lid = (s: number, low: number): Poly => tube([-1, -0.5, 0, 0.5, 1].map((t): V3 => [s * 0.8 + t * 0.46, 2.46 + low * (1 - t * t) * 0.16, 1.64 - (s * 0.8 + t * 0.46) ** 2 * 0.2]), [0.03, 0.1, 0.13, 0.1, 0.03], 6), browed = (s: number): Poly => tube([0.16, 0.5, 0.9, 1.3, 1.62].map((x, i): V3 => [s * x, 2.86 + [0, 0.13, 0.16, 0.06, -0.12][i]!, 1.8 - x * x * 0.3]), [0.07, 0.11, 0.11, 0.09, 0.04], 6);
  head.push(lip(1.2, 0.1, 1), lip(0.96, -0.09, 1.1), ...[-1, 1].flatMap((s) => [lid(s, 1), lid(s, -1), browed(s), xf(loft([{ y: 0, r: 0.34 }, { y: 0.16, r: 0.34 }, { y: 0.2, r: 0.24 }], { n: 10 }), { r: [0, 0, (-s * Math.PI) / 2], p: [s * 2.0, 1.42, -0.1] })]), xf(loft([{ y: -0.1, rx: 0.5, rz: 0.2 }, { y: 0.26, rx: 0.56, rz: 0.24 }], { n: 9 }), { p: [0, 0.35, 1.6] }));
  out.push(part(join(...head.map(set)), { ...CARVED, crease: 34 }), part(join(set(tube([-1, 0, 1].map((t): V3 => [t * 0.86, 1.09 + t * t * 0.08, 1.84 - t * t * 0.42]), [0.03], 4)), ...[-1, 1].map((s) => set(tube([-1, 0, 1].map((t): V3 => [s * 0.8 + t * 0.44, 2.46, 1.73 - (s * 0.8 + t * 0.44) ** 2 * 0.2]), [0.028], 4)))), HOLE));
  // A band across the forehead, with jade in it that nobody has been able to reach. So far.
  const band = Array.from({ length: 9 }, (_, i) => { const a = -1.15 + (i / 8) * 2.3; return set(xf(block(0.34, 0.28, 0.12, { bev: 0.04 }), { r: [0, a, 0], p: [Math.sin(a) * 2.02, 3.52, Math.cos(a) * 1.92] })); }); out.push(part(join(...band.filter((_, i) => i % 2 === 1)), CINNABAR), part(join(...band.filter((_, i) => i % 2 === 0)), JADE));
  const low = cards(), hang = cards(), s = v === 2 ? -1 : 1, vine = Array.from({ length: 7 }, (_, i) => { const a = s * (0.75 + i * 0.32), q = (y: number, k: number): V3 => polar(a + (r() - 0.5) * 0.18, k, y); return set(tube([[0, 4.8, 0], q(4.5, 1.35), q(3.8, 1.98), q(2.6, 2.0), q(1.2, 1.92), q(-0.4, 2.3)], [0.18, 0.17, 0.13, 0.11, 0.09, 0.04], 5)); });
  creep(r, set({ p: [-1.6, 4.0, 1.3], f: [], g: [] }).p as unknown as V3, [-1.9, 3.6, -0.6], 4, 1.7, [-0.9, 0, 0.4], hang); creep(r, [1.7, 3.7, -1.0], [-1.7, 3.7, -1.0], 5, 2.6, [0, 0, -1], hang);
  for (let i = 0; i < 6; i++) sprout(r, polar(i * 1.05 + r(), 1.85 + r() * 0.3, -0.05), 0.75, low, i % 2 ? 'fan' : 'bigleaf', 4); sprout(r, set({ p: [0.3, 4.75, -0.1], f: [], g: [] }).p as unknown as V3, 1.3, low, 'bigleaf', 7);
  return [...out, part(join(...vine), ROOT), ...green(hang, [0, 2, 0], '#587433'), ...green(low, [0, -1, 0])];
}

/** It goes round three times and looks at the door. */
function pillar(v: number, d: Detail): Prop {
  const r = rnd(681 + v), broken = v === 2, h = broken ? 3.3 : 5.3, col = loft([{ y: -0.4, r: 0.78 }, { y: 0.3, r: 0.78 }, { y: 0.36, r: 0.55 }, { y: h - (broken ? 0 : 0.35), r: 0.48, ...(broken ? { tz: 0.35, tx: 0.2 } : {}) }, ...(broken ? [] : [{ y: h - 0.3, r: 0.66 }, { y: h, r: 0.7 }])], { n: d ? 6 : 10 }), turns = broken ? 1.6 : 2.6, m = d ? 12 : 40, dir = v === 1 ? -1 : 1, end = broken ? h - 0.3 : h + 0.5, coil = Array.from({ length: m }, (_, i): V3 => { const t = i / (m - 1), a = dir * (t - 1) * turns * TAU, k = t > 0.9 ? 0.66 - (t - 0.9) * 4.6 : 0.66 + (t < 0.05 ? (0.05 - t) * 6 : 0); return [Math.sin(a) * k, 0.25 + t * (end - 0.25), Math.cos(a) * k]; });
  const out: Prop = [part(join(col, slab(1.5, 0.35, 1.5, [0, -0.25, 0])), COURSES), part(tube(coil, coil.map((_, i) => 0.05 + 0.15 * Math.min(1, (i / m) * 5)), d ? 4 : 7), { ...CARVED, c: (f) => (f.ny > 0.6 ? '#6f7b48' : f.g % 14 < 3 ? '#8c4c38' : '#a0987e'), fade: undefined })];
  if (!broken) out.push(...serpent(0.92, d).map((p) => part(xf(p.poly, { p: [0, h + 0.55, 0.12], r: [0.16, 0, 0] }), { ...p.paint, fade: undefined }))); else out.push(...serpent(0.92, d).map((p) => part(xf(p.poly, { p: [0.45, 0.3, 0.3], r: [0.1, 0.9, 0.5] }), { ...p.paint, fade: undefined })));
  if (d) return out;
  const hang = cards(), low = cards(); for (let i = 0; i < 5; i++) { const a = r() * TAU; creep(r, polar(a, 0.6, h), polar(a, 0.6, h), 1, 2.6, polar(a, 1), hang); } for (let i = 0; i < 4; i++) sprout(r, polar(i * 1.6 + r(), 0.85, -0.05), 0.65, low, i % 2 ? 'fan' : 'bigleaf', 4);
  return [...out, ...green(hang, [0, 2, 0], '#587433'), ...green(low, [0, -1, 0])];
}

/** The groove is for the rain. That is what the guide says. */
function altar(v: number, d: Detail): Prop {
  const r = rnd(701 + v), out: Prop = [part(join(slab(2.4, 0.95, 1.3, [0, -0.2, 0], { tx: 0.92, tz: 0.9 }), slab(2.9, 0.24, 1.7, [0, 0.74, 0])), CARVED), part(d ? slab(1.9, 0.36, 1.28, [0, 0.2, 0], { bev: 0 }) : join(...[1, -1].map((z) => slab(1.9, 0.36, 0.05, [0, 0.2, z * 0.61]))), CINNABAR)];
  if (d) return out;
  const stain: Paint = { c: '#3a1712', v: 0.08, top: 0.05, surf: 'none' }, faces = [-0.72, 0, 0.72].flatMap((x) => [1, -1].map((z) => [[x, 0.38, z * 0.62], z] as const));
  out.push(part(join(...faces.flatMap(([p, z]) => skull(p as unknown as V3, 0.5, z > 0 ? 0 : Math.PI))), { ...CARVED, fade: undefined }), part(join(...faces.flatMap(([p, z]) => sockets(p as unknown as V3, 0.5, z > 0 ? 0 : Math.PI))), HOLE));
  out.push(part(join(slab(2.3, 0.03, 0.07, [0, 0.965, 0.5], { bev: 0 }), slab(2.3, 0.03, 0.07, [0, 0.965, -0.5], { bev: 0 }), slab(0.07, 0.03, 1.0, [-1.12, 0.965, 0], { bev: 0 }), slab(0.07, 0.03, 1.0, [1.12, 0.965, 0], { bev: 0 }), slab(0.08, 0.03, 0.36, [0.4, 0.965, 0.68], { bev: 0 }), slab(0.16, 0.5, 0.02, [0.4, 0.46, 0.855], { bev: 0, tx: 1.6 }), xf(block(1.2, 0.016, 0.6), { p: [0.1, 0.985, 0.05], r: [0, 0.2, 0] })), stain));
  const bowl = (x: number, z: number, s: number): Poly => xf(loft([{ y: 0, r: 0.1 }, { y: 0.06, r: 0.17 }, { y: 0.12, r: 0.19 }], { n: 9 }), { p: [x, 0.98, z], s });
  out.push(part(join(bowl(-0.85, 0.2, 1), bowl(0.9, -0.3, 1.2)), { c: '#7c4c34', v: 0.06, surf: 'none' }), part(join(...circle(6, 0.07, [-0.85, 1.12, 0.2]).map((p) => xf(rock(r, 0.05, { detail: 0, cuts: 0 }), { p: add(p, [0, 0, 0]) }))), { c: v ? '#d89a3a' : '#c24a36', v: 0.12, surf: 'none' }));
  const wax = [[-1.25, 0.62], [-1.05, -0.62], [1.2, 0.55], [0.75, 0.66]] as const; out.push(part(join(...wax.map(([x, z], i) => xf(loft([{ y: 0, r: 0.07 }, { y: 0.05, r: 0.045 }, { y: 0.14 + (i % 3) * 0.05, r: 0.04 }], { n: 6 }), { p: [x, 0.98, z] }))), { c: '#cfc2a0', v: 0.05, surf: 'none' }), part(join(...wax.slice(0, 3).map(([x, z], i) => xf(loft([{ y: 0, r: 0.022 }, { y: 0.03, r: 0.028 }, { y: 0.1, r: 0.004 }], { n: 5 }), { p: [x, 1.13 + (i % 3) * 0.05, z] }))), { c: '#ffc25a', glow: 0.95, v: 0, surf: 'none' }));
  const low = cards(); for (let i = 0; i < 4; i++) sprout(r, [(i % 2 ? 1 : -1) * 1.35, -0.05, i < 2 ? 0.8 : -0.8], 0.6, low, i % 2 ? 'fan' : 'bigleaf', 4); return [...out, ...green(low, [0, -1, 0])];
}

/** Built every spring and washed away every autumn. The people in it look at the temple and shake their heads. */
function reedHut(v: number, d: Detail): Prop {
  const r = rnd(721 + v), n = d ? 9 : 26, R = 1.95, eave = 1.95, tip = 3.9 + (v === 1 ? 0.5 : 0), out: Prop = [], CANE: Paint = { c: (f) => (f.g % 5 === 1 ? '#a5904f' : f.g % 5 === 3 ? '#7c6c3e' : '#948148'), v: 0.1, fade: [0, 1.4, 0.68], surf: 'none' };
  out.push(part(loft([{ y: -0.2, r: R + 0.22 }, { y: 0.12, r: R + 0.16 }], { n: d ? 9 : 14 }), { c: '#5b4c36', v: 0.06, surf: 'earth' }), part(loft([{ y: 0, r: R }, { y: eave + 0.1, r: R * 0.97 }], { n, capTop: false }), CANE));
  const rags = Array.from({ length: n }, () => (r() - 0.5) * 0.22);
  const layer = (y0: number, y1: number, r0: number, r1: number, drop: number): Poly => { const p = loft([{ y: y0 - drop, r: r0 }, { y: y0 + 0.12, r: r0 - 0.14 }, { y: y1, r: r1 }], { n, capBot: false, capTop: false }); for (let i = 0; i < n; i++) p.p[i * 3 + 1]! += d ? 0 : rags[i]!; return p; };
  const span = tip - eave; out.push(part(join(layer(eave, eave + span * 0.5, 2.95, 1.9, 0.18), layer(eave + span * 0.32, eave + span * 0.76, 2.12, 1.12, 0.1), layer(eave + span * 0.66, tip, 1.3, 0.16, 0.08), loft([{ y: eave + 0.06, r: 2.86 }, { y: eave + 0.5, r: 1.2 }], { n, capTop: false, capBot: false })), { c: (f) => (f.ny < -0.2 ? '#4e4428' : f.g % 4 === 1 ? '#7a6d40' : f.g % 9 === 4 ? '#6d7440' : '#8b7b49'), v: 0.09, top: 0.1, surf: 'thatch' }));
  // Under the eaves one sees the inside of the roof as well: turned round, dark.
  const under = loft([{ y: eave - 0.1, r: 2.9 }, { y: eave + 0.6, r: 1.6 }], { n, capTop: false, capBot: false }); under.f = under.f.flatMap((_, i, a) => (i % 3 ? [] : [a[i]!, a[i + 2]!, a[i + 1]!])); out.push(part(under, { c: '#4a4026', v: 0.08, surf: 'thatch' }));
  out.push(part(xf(block(0.95, 1.7, 0.12, { y0: 0 }), { p: [0, 0.08, R - 0.02] }), HOLE)); if (d) return out;
  out.push(part(join(...[-0.55, 0.55].map((x) => tube([[x, -0.3, R + 0.02], [x * 0.96, 1.95, R + 0.02]], [0.06, 0.05], 6)), ...Array.from({ length: 9 }, (_, i) => { const a = 0.55 + (i / 8) * (TAU - 1.1); return tube([polar(a, R + 0.06, -0.2), polar(a, R + 0.03, eave + 0.2)], [0.055, 0.045], 5); }), ...[0.6, 1.3].map((y) => tube(Array.from({ length: 15 }, (_, i) => polar(0.35 + (i / 14) * (TAU - 0.7), R + 0.07, y)), [0.03], 4)), ...[0, 1, 2, 3].map((i) => { const a = i * 1.57 + 0.4; return tube([polar(a, 0.34, tip - 0.35), polar(a + Math.PI, 0.3, tip + 0.45)], [0.035, 0.025], 4); }), tube(circle(9, 0.2, [0, tip - 0.06, 0]).concat([[0, tip - 0.06, 0.2]]), [0.05], 5)), { c: '#6a5638', v: 0.08, surf: 'timber' }));
  // Half a curtain, a basket, and a face on a stick to keep out whoever is not invited.
  const x = v === 2 ? -1.15 : 1.15; out.push(part(xf(block(0.42, 1.35, 0.03, { y0: 0 }), { p: [-0.24, 0.4, R + 0.07], r: [0, 0.1, 0] }), { c: '#8a4a36', v: 0.16, surf: 'cloth', sway: (_x, y) => Math.max(0, 1.7 - y) * 0.04 }), part(xf(loft([{ y: 0, r: 0.2 }, { y: 0.22, r: 0.28 }, { y: 0.4, r: 0.22 }], { n: 9 }), { p: [-x, 0.1, R + 0.28] }), { c: '#a08a50', v: 0.1, surf: 'thatch' }), part(tube([[x, -0.3, R + 0.35], [x + 0.03, 1.55, R + 0.35]], [0.045, 0.035], 5), { c: '#5c4a32', v: 0.06, surf: 'timber' }), part(xf(loft([{ y: 0, rx: 0.08, rz: 0.05 }, { y: 0.25, rx: 0.17, rz: 0.08 }, { y: 0.5, rx: 0.13, rz: 0.06 }], { n: 7 }), { p: [x + 0.03, 1.4, R + 0.4] }), { c: '#b09a68', v: 0.05, surf: 'none' }), part(join(...[-0.07, 0.07].map((q) => xf(block(0.05, 0.04, 0.03), { p: [x + 0.03 + q, 1.7, R + 0.48] })), xf(block(0.09, 0.05, 0.03), { p: [x + 0.03, 1.53, R + 0.475] })), CINNABAR));
  const feathers = cards(); for (let i = 0; i < 5; i++) card('fan', [x + 0.03, 1.82, R + 0.38], [(i - 2) * 0.35, 1, 0], [0, 0, 1], 0.26, 0.42, feathers);
  return [...out, part(feathers, { c: ['#4f8f7a', '#a8763a', '#8a4a5a'][v]!, v: 0.12, top: 0, flatUp: true, sway: soft(0.02) })];
}

const many = (variants: number, build: KitEntry['build'], plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
export const JUNGLE = {
  temple_stair: many(2, stair), temple_gate: many(3, gate), temple_wall: many(3, skullWall), temple_face: many(3, face), serpent_pillar: many(3, pillar), altar_stone: many(2, altar), reed_hut: many(3, reedHut),
} satisfies Partial<Record<PlaceStructureKind, KitEntry>>;
