import { mulberry32 } from '@frontier/shared';
import { grassTuft } from '../nature.ts';
import { add, arc, card, cards, join, loft, part, polar, rock, soft, strip, tube, xf, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import { PAINTED } from '../../../materials/look.ts';
import type { Card } from '../../../materials/surfaces.ts';
import { blossoms, clover, cobbles, fallen, fern as softFern, rank, shrub, spikes, sward } from '../sward.ts';
import type { CoverId } from './types.ts';

/**
 * What covers the ground. All of it white: whoever scatters it gives every tuft its colour (CoverPart.tint),
 * and `bloom` is the colour of its petals, plumes or caps, which no tint touches.
 */
const WHITE = '#ffffff';
/** Crossed cards standing in one spot. */
function stand(kind: Card, w: number, h: number, n: number, seed: number, sway: number, bloom?: string, glow?: number): Prop {
  const r = mulberry32(seed), out = cards();
  for (let i = 0; i < n; i++) { const a = (i * Math.PI) / n + r() * 0.4, o = (r() - 0.5) * w * 0.35; card(kind, [Math.cos(a) * o, -0.05, Math.sin(a) * o], [(r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3], [Math.sin(a), 0, Math.cos(a)], w, h * (0.85 + r() * 0.3), out); }
  return [part(out, { c: WHITE, v: 0.06, top: 0, flatUp: true, fade: [0, h * 0.6, 0.55], sway: soft(sway), ...(bloom ? { bloom } : {}), ...(glow ? { glow } : {}) })];
}
/** Lies flat, a hand above the ground. */
function mat(kind: Card, size: number, n: number, seed: number, y: number): Prop {
  const r = mulberry32(seed), out = cards();
  for (let i = 0; i < n; i++) { const a = r() * 6.28, x = (r() - 0.5) * size * 0.7 * (n - 1), z = (r() - 0.5) * size * 0.7 * (n - 1), s = size * (0.8 + r() * 0.4); card(kind, [x - Math.sin(a) * s * 0.5, y + r() * y, z - Math.cos(a) * s * 0.5], [Math.sin(a), (r() - 0.5) * 0.16, Math.cos(a)], [0, 1, 0], s, s, out); }
  return [part(out, { c: WHITE, v: 0.08, top: 0, flatUp: true })];
}
function fern(): Prop {
  const r = mulberry32(8), out = cards();
  for (let i = 0; i < 6; i++) strip('frond', arc([0, -0.02, 0], i * 1.05 + r() * 0.5, 0.75 + r() * 0.3, 0.95 + r() * 0.35, 0.95, 2), 0.46, 0, out);
  return [part(out, { c: WHITE, v: 0.12, top: 0, flatUp: true, fade: [0, 0.5, 0.45], sway: soft(0.5) })];
}
function reeds(): Prop {
  const r = mulberry32(12), tails: Poly[] = [], stems: Poly[] = [], sway = (_x: number, y: number): number => Math.max(0, y) * 0.16;
  for (let i = 0; i < 3; i++) { const p = polar(i * 2.2 + r(), 0.13), h = 1.3 + r() * 0.4, top: V3 = [p[0] * 1.6, h, p[2] * 1.6]; stems.push(tube([[p[0], -0.1, p[2]], top], [0.013, 0.009], 3)); tails.push(xf(loft([{ y: -0.16, r: 0.02 }, { y: -0.12, r: 0.045 }, { y: 0.12, r: 0.041 }, { y: 0.2, r: 0.004 }], { n: 4, capTop: false }), { p: top })); }
  return [...stand('tussock', 0.95, 1.4, 3, 12, 0.14), part(join(...stems), { c: '#c8c49a', sway, surf: 'none' }), part(join(...tails), { c: '#8a6248', v: 0.08, sway, surf: 'none' })];
}
function cushion(): Prop {
  const r = mulberry32(5), out: Poly[] = [];
  for (let i = 0; i < 3; i++) { const p = polar(i * 2.1 + r(), i ? 0.24 + r() * 0.1 : 0), q = 0.24 - i * 0.05; out.push(xf(loft([{ y: -0.03, r: q * 1.15 }, { y: q * 0.16, r: q * 0.88 }, { y: q * 0.25, r: q * 0.42 }], { n: 7, phase: r() }), { p, s: [1, 1, 0.7 + r() * 0.5], r: [0, r() * 6, 0] })); }
  return [part(join(...out), { c: WHITE, v: 0.1, top: 0.1, fade: [0, 0.08, 0.62], surf: 'moss' })];
}
function cinderweed(): Prop {
  const r = mulberry32(6), sway = (_x: number, y: number): number => Math.max(0, y) * 0.22, stalks: Poly[] = [], coals: Poly[] = [];
  for (let i = 0; i < 5; i++) { const p = polar(i * 1.7 + r(), 0.05 + r() * 0.08), h = 0.32 + r() * 0.34, tip: V3 = [p[0] * 3, h, p[2] * 3]; stalks.push(tube([[p[0], -0.04, p[2]], [p[0] * 1.6, h * 0.6, p[2] * 1.6], tip], [0.02, 0.013, 0.006], 3)); if (i % 2 === 0) coals.push(tube([add(tip, [0, -0.02, 0]), [tip[0] * 1.15, h + 0.07, tip[2] * 1.15]], [0.024, 0.003], 4)); }
  return [part(join(...stalks), { c: '#2c2628', sway, v: 0.1, surf: 'none' }), part(join(...coals), { c: '#ff6a24', glow: 0.8, sway, v: 0, surf: 'none' })];
}
/** A few caps on thin stalks. `glow` lights the cap from below. */
export function caps(seed: number, n: number, h: number, w: number, cap: Paint['c'], stalk: string, glow: number, sides = 6, plain = false): Prop {
  const r = mulberry32(seed), stems: Poly[] = [], tops: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const k = i ? 0.45 + r() * 0.45 : 1, p = polar(i * 2.3 + r() * 0.8, i ? w * (0.9 + r() * 0.9) : 0), y = h * k, q = w * (0.55 + 0.45 * k), l: V3 = [p[0] + (r() - 0.5) * h * 0.3, 0, p[2] + (r() - 0.5) * h * 0.3];
    stems.push(tube([[p[0], -0.05, p[2]], [(p[0] + l[0]) / 2 + p[0] * 0.2, y * 0.55, (p[2] + l[2]) / 2 + p[2] * 0.2], [l[0], y, l[2]]], [q * 0.24, q * 0.15, q * 0.13], 4));
    tops.push(xf(loft(plain ? [{ y: -q * 0.2, r: q }, { y: q * 0.2, r: q * 0.7 }, { y: q * 0.5, r: q * 0.05 }] : [{ y: -q * 0.10, r: q * 0.22 }, { y: -q * 0.24, r: q }, { y: q * 0.12, r: q * 0.78 }, { y: q * 0.44, r: q * 0.3 }, { y: q * 0.52, r: q * 0.05 }], { n: sides, phase: r(), capBot: true }), { p: [l[0], y, l[2]], r: [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4] }));
  }
  return [part(join(...stems), { c: stalk, v: 0.05, surf: 'none', ...(glow ? { glow: glow * 0.3 } : {}) }), part(join(...tops), { c: cap, v: 0.08, top: glow ? 0 : 0.2, surf: 'none', glow: glow ? (f) => (f.ny < -0.15 ? glow : glow * 0.55) : 0 })];
}

/** The same sorts of real blades and leaves, wherever there is one. The rest stays a card: thorns, glowing caps, embers. `far`: for the crop that begins twenty paces off, a third of the price. */
function leafy(id: CoverId, bloom: string, far: boolean): Prop | null {
  switch (id) {
    case 'lawn': return far ? sward(11, 8, 0.40, 0.022, 0.38, 0.55, 5) : sward(3, 7, 0.32, 0.015, 0.25, 0.5, 3);
    case 'grass': return sward(3, 8, 0.44, 0.021, 0.34, 0.55, 5);
    case 'turfgrass': return sward(5, 8, 0.25, 0.018, 0.32, 0.5, 5);
    case 'tallgrass': return far ? rank(9, 0.66, '#fff2cc', 1.2, 5, 4) : rank(9, 0.66);
    case 'plumes': return far ? rank(21, 0.92, bloom, 2.2, 5, 4) : rank(21, 0.92, bloom, 1.7);
    case 'flowers': return far ? blossoms(23, 6, 1.75, 2.2, bloom, true) : blossoms(23, 12, 1.7, 1.3, bloom);
    case 'bells': return far ? spikes(25, 5, 0.42, 0.050, bloom, true) : spikes(25, 6, 0.42, 0.040, bloom);
    case 'spires': return far ? spikes(27, 5, 0.86, 0.044, bloom, true) : spikes(27, 6, 0.86, 0.042, bloom);
    case 'fern': return far ? softFern(8, 5, 0.86, 4) : softFern(8, 7, 0.82);
    case 'heather': return [...sward(29, far ? 4 : 7, 0.24, 0.02, 0.26, 0.6, far ? 4 : 5), ...spikes(33, far ? 7 : 14, 0.37, far ? 0.052 : 0.034, bloom, true).slice(1)];
    case 'reeds': return far ? [...sward(12, 7, 1.35, 0.022, 0.26, 0.3, 4), ...rank(13, 1.45, '#8a6248', 2.2, 2, 2).slice(1)] : null;
    case 'moss': return [part(join(...[0, 1].map((i) => xf(loft([{ y: -0.03, r: 0.27 - i * 0.07 }, { y: 0.045, r: 0.21 - i * 0.05 }, { y: 0.065, r: 0.10 - i * 0.02 }], { n: 7, phase: i }), { p: [i * 0.27, 0, i * 0.1] }))), { c: WHITE, v: 0.06, top: 0.06, fade: [0, 0.08, 0.66], surf: 'moss' })];
    case 'clover': return clover(31);
    case 'litter': return fallen(33);
    case 'pebbles': return cobbles(5, WHITE);
    case 'seagrass': return sward(37, 8, 0.5, 0.02, 0.24, 0.8, 3);
    default: return null;
  }
}

/** The model of one sort. `bloom` as in CoverPart; a sort without petals ignores it. */
export function coverProp(id: CoverId, bloom = '#e8e0d0', far = false): Prop {
  const real = PAINTED ? leafy(id, bloom, far) : null; if (real) return real;
  switch (id) {
    case 'lawn': case 'grass': return grassTuft(3, 0.46, 4);
    case 'turfgrass': return grassTuft(5, 0.22, 5);
    case 'tallgrass': return stand('tussock', 0.85, 0.66, 3, 9, 0.32);
    case 'plumes': return stand('plume', 1.0, 1.05, 3, 21, 0.34, bloom);
    case 'flowers': return stand('wildflower', 0.95, 0.66, 3, 23, 0.4, bloom);
    case 'bells': return stand('bells', 0.85, 0.48, 3, 25, 0.4, bloom);
    case 'spires': return stand('spire', 0.9, 1.0, 3, 27, 0.26, bloom);
    case 'fern': return fern();
    case 'heather': return stand('heather', 0.78, 0.46, 3, 29, 0.12, bloom);
    case 'reeds': return reeds();
    case 'moss': return cushion();
    case 'clover': return mat('clover', 0.62, 2, 31, 0.05);
    case 'litter': return mat('litter', 0.95, 1, 33, 0.025);
    case 'pebbles': return [part(xf(rock(mulberry32(5), 0.12, { detail: 0, cuts: 3, squash: [1.2, 0.55, 1] }), { p: [0, 0.03, 0] }), { c: WHITE, v: 0.1, top: 0.12, surf: 'stone' })];
    case 'thornweed': return stand('thorn', 0.75, 0.62, 2, 35, 0.08);
    case 'cinderweed': return cinderweed();
    case 'seagrass': return stand('tussock', 0.7, 0.42, 3, 37, 0.5);
    case 'glowcaps': return caps(39, 3, 0.2, 0.08, bloom, '#8f98a8', 0.75, 4, true);
  }
}
