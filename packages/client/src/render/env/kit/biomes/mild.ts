import { GROWS } from '../../../materials/way.ts';
import { mulberry32 } from '@frontier/shared';
import type { Leaves } from '../trees.ts';
import { above, add, bole, card, cards, crown, evenly, join, leaves, mix, part, polar, pole, puff, ridges, roots, stone, tube, type Girth, type Poly, type Prop, type V3 } from './shapes.ts';
import { bark, drape, leafy, type Bones } from './timber.ts';
import type { Level, WildEntry } from './types.ts';

/** Trees of the wet and mild west. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });

/**
 * Old growth: a red column three metres thick that carries nothing for the first twenty-five metres,
 * and up there a ragged crown nobody ever sees whole.
 */
const REDWOOD: Leaves = ['#26361f', '#46602f', '#75854a'];
export function redwood(v: number, l: Level): Prop {
  const r = mulberry32(3100 + v * 17), h = 56, split = v === 2, rows: readonly (readonly [number, number, number])[] = [[-0.6, 2.35, 0.62], [0.5, 1.92, 0.5], [1.7, 1.6, 0.34], [4.2, 1.42, 0.22], [10, 1.27, 0.14], [21, 1.05, 0.1], [35, 0.74, 0.05], [47, 0.4, 0], [55, 0.07, 0]];
  const tilt = (y: number): V3 => [Math.sin(y * 0.06 + v) * 0.5 - Math.sin(v) * 0.5, y, Math.cos(y * 0.05 + v * 2) * 0.4 - Math.cos(v * 2) * 0.4], rings: Girth[] = rows.map(([y, q, k]) => ({ p: tilt(y), r: q, k }));
  const rust = (f: { g: number; y: number; nx: number; nz: number; ny: number }): string => (f.y < 5 + 4 * Math.sin(f.g) && f.nx * 0.8 - f.nz * 0.5 > 0.45 ? '#55602f' : f.g % 4 === 3 || f.g % 4 === 2 ? '#51301f' : f.y > 22 ? '#6e4e3c' : '#7b482f');
  const top = split ? 45 : h, N = 42, c = crown(), limbs: Poly[] = [], round: V3 = [0, 24, 0];
  if (l === 2) {
    for (let i = 0; i < 9; i++) { const t = i / 8, y = mix(23, 50, t), q = 6.6 * (1 - 0.62 * t), a = i * 2.4 + r(); card('needles', add(tilt(y), [0, 1.4, 0]), [Math.sin(a), -0.35, Math.cos(a)], [Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35], q * 1.5, q, i > 3 ? c.light : c.mid); }
    card('needles', [0, 44, 0], [0, 1, 0], [1, 0, 0.4], 6, 12, c.light); card('needles', [0, 44, 0], [0, 1, 0], [-0.4, 0, 1], 6, 12, c.mid);
    return [pole(52, 1.35, '#5d3a28'), ...leaves(c, REDWOOD, { round })];
  }
  for (let i = 0; i < N; i++) {
    if (l && i % 2) { r(); continue; }
    const t = i / (N - 1), y = mix(23, top - 2.5, t ** 0.92) + r(), a = i * 2.39996 + v, L = mix(6.6, 2, t ** 1.1) * (r() < 0.2 ? 0.45 : 0.75 + r() * 0.5), s = tilt(y), sag = 0.25 + r() * 0.35, at = (u: number): V3 => add(s, polar(a, L * u, L * (0.22 * u - sag * u * u)));
    if (!l || i % 4 === 0) limbs.push(tube([s, at(0.5), at(1)], [0.19 - 0.12 * t, 0.11 - 0.06 * t, 0.02], l ? 3 : 4));
    // Sprays hang from the bough on both sides and lie over each other; the ones near the trunk are in the dark.
    const n = l ? 2 : 9;
    for (let k = 0; k < n; k++) { const u = 0.2 + 0.72 * ((k + r() * 0.8) / n), b = a + (k % 2 ? 0.55 : -0.55) * (0.5 + r()), z = (l ? 1.55 : 1) * mix(2.6, 1.7, t) * (0.7 + r() * 0.5), dip = 0.25 + r() * 0.65; card('needles', add(at(u), [0, 0.12, 0]), [Math.sin(b), -dip, Math.cos(b)], [Math.sin(b) * dip + (r() - 0.5) * 0.5, 1, Math.cos(b) * dip + (r() - 0.5) * 0.5], z * 1.05, z, u < 0.35 ? c.dark : k % 3 === 2 ? c.light : c.mid); }
  }
  // The tip: broken off by lightning in every third one.
  if (split) limbs.push(tube([tilt(43), add(tilt(46), [0.5, 0, 0.2]), add(tilt(48.5), [0.3, 0, 0.5])], [0.42, 0.24, 0.02], 5)); else puff(c, r, tilt(50.5), [1.3, 4.6, 1.3], { card: 'needles', n: l ? 5 : 22, size: 2.3 });
  const body: Girth[] = split ? [...rings.filter((g) => g.p[1] < 46), { p: tilt(44), r: 0.5 }] : rings, stubs: Poly[] = [];
  if (!l) for (let i = 0; i < 9; i++) { const y = 12 + i * 1.5 + r(), a = i * 2.4 + r(), k = 1.05; stubs.push(tube([add(tilt(y), polar(a, k * 0.8)), add(tilt(y), polar(a, k + 0.8 + r(), -0.12)), add(tilt(y), polar(a + 0.1, k + 1.4 + r() * 1.6, -0.6))], [0.13, 0.07, 0.01], 4)); }
  return [
    part(bole(body, l ? evenly(9, v) : ridges(r, 8, 0.24)), { c: rust, v: 0.07, top: 0.1, fade: [0, 9, 0.62], surf: 'bark' }),
    ...(l ? [] : [part(join(...roots(r, 8, 1.75, 2.6, 0.46, 0.95)), { c: (f) => (f.ny > 0.55 ? '#5d6833' : '#5e3a28'), v: 0.08, top: 0.12, surf: 'bark' })]),
    part(join(...limbs, ...stubs), { c: '#4a3428', v: 0.06, surf: 'bark' }), ...leaves(c, REDWOOD, { round, sway: above(24, 0.006), v: 0.16 }),
  ];
}

/** What stands between the giants: as old, half as high, three times as wide, and wearing more moss than leaves. */
const MAPLE: Leaves = ['#35501f', '#668432', '#a3b04a'];
export const mossoak = (v: number, l: Level): Prop => leafy({
  h: 24, girth: 1.0, from: 0.31, top: 0.62, limbs: 9, reach: 0.4, rise: [0.45, 1.15], crook: 0.95, sub: 2, droop: 0.06, flare: 0.7, cone: 0.25, leaf: v === 2 ? ['#4a5520', '#8b8e32', '#c2ae48'] : MAPLE,
  bark: (f) => (f.ny > 0.05 || f.nx < -0.35 ? (f.g % 3 ? '#54632f' : '#6b773a') : '#483c2c'), surf: 'moss', card: 'bough', clump: 2.5, flat: 0.5, n: 13, size: 2.3, inner: 0.3, fill: 3, ridge: ridges(mulberry32(v + 7), 5, 0.3),
  extra(b, r) {
    const beard = cards();
    drape(b, r, 'hanging', 34, 3.4, 1.9, 5.2, beard, card);
    return [part(beard, { c: '#7d8c3e', v: 0.2, top: 0, round: b.mid, sway: (_x, y) => Math.max(0, 11 - y) * 0.012 }), part(join(...roots(r, 6, 1.0, 1.6, 0.3, 0.45)), { c: (f) => (f.ny > 0.3 ? '#566431' : '#483c2c'), v: 0.08, surf: 'moss' })];
  },
}, 3200 + v * 13, l);

/** The broadleaf wood's own: a short bole, heavy arms and a wide, sunlit dome. */
export const chestnut = (v: number, l: Level): Prop => leafy({
  h: 24, girth: 0.86, from: 0.33, top: 0.68, limbs: 11, reach: 0.31, rise: [0.32, 1.4], crook: 0.5, sub: 1, cone: 0.3, leaf: v === 2 ? ['#5e4a1e', '#a98a34', '#dcb854'] : v === 1 ? ['#3a5224', '#6f8b32', '#b4bc50'] : ['#33501f', '#5f8030', '#a0b048'],
  bark: bark('#5f5140', '#756650', '#5c6a34'), card: 'bough', clump: 2.7, flat: 0.7, n: 16, size: 2.6, heart: 0.46, fill: 5, ridge: ridges(mulberry32(v + 3), 4, 0.34), extra: (_b, r) => [part(join(...roots(r, 6, 0.95, 1.4, 0.26, 0.4)), { c: '#5a4c3b', v: 0.06, surf: 'bark' })],
}, 3300 + v * 19, l);

/** Stands alone in the fields, and has had all the room it wanted: a cloud on a stick. */
export const fieldelm = (v: number, l: Level): Prop => leafy({
  h: 16, girth: 0.58, from: 0.38, top: 0.7, limbs: 10, reach: 0.33, rise: [0.3, 1.3], crook: 0.45, sub: 1, cone: 0.35, leaf: v === 1 ? ['#46562a', '#7d8f3e', '#b9bb62'] : v === 2 ? ['#3b4a30', '#647648', '#96a266'] : ['#324826', '#587434', '#93a24c'],
  bark: bark('#54483a', '#6b5e4c'), card: 'bough', clump: 2.35, flat: 0.78, n: 16, size: 2.2, heart: 0.56, sway: 0.02, fill: 3, ridge: ridges(mulberry32(v + 2), 4, 0.34),
}, 3400 + v * 11, l);

/** Poplar: planted in a row by somebody who wanted to see the road from far off. */
export function poplar(v: number, l: Level): Prop {
  const r = mulberry32(3500 + v * 7), h = 24, leaf: Leaves = v === 1 ? ['#5a5a26', '#a19a3c', '#d6c65e'] : ['#3c5330', '#6f8a44', '#aab868'], c = crown(), lean = (y: number): V3 => [Math.sin(y * 0.1 + v) * 0.18 + y * 0.012 * (v - 1), y, 0], round: V3 = [0, GROWS ? -2 : 9, 0], n = l === 2 ? 5 : 10;
  if (l === 2) { for (let i = 0; i < n; i++) { const y = 3.6 + i * 3.7, q = 3.6 - Math.abs(i - 1.4) * 0.55; card('bough', lean(y), [0, 1, 0], polar(i * 1.3 + r(), 1), q, 6.4, i > 2 ? c.light : c.mid); } return [pole(20, 0.4, '#5c5648'), ...leaves(c, leaf, { round })]; }
  for (let i = 0; i < n; i++) { const t = i / (n - 1), y = mix(5.2, h - 2.4, t), q = 1.75 * Math.sin(Math.PI * (0.2 + 0.72 * t)) ** 0.8 + 0.25; puff(c, r, lean(y), [q, 2.1, q], { card: 'bough', n: l ? 5 : 26, size: l ? 3.1 : 1.8, lay: 'up', heart: 0.55, from: -1, deep: 0.6 }); }
  const stem = tube([[0, -0.4, 0], [0, 0.4, 0], lean(5), lean(14), lean(23)], [0.72, 0.5, 0.38, 0.24, 0.02], l ? 5 : 8);
  return [part(stem, { c: bark('#625a4a', '#7c7462'), v: 0.05, fade: [0, 5, 0.65], surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(3, 0.022) })];
}

/** Hawthorn of the downs. The wind has been cutting it since it was a hedge; in May nobody minds. */
export const hawthorn = (v: number, l: Level): Prop => leafy({
  h: 6.5, girth: 0.3, from: 0.47, top: 0.64, limbs: 8, reach: 0.36, rise: [0.35, 0.75], crook: 1, sub: 1, lean: [0.34 + v * 0.05, 0.04], cone: 0.2, flare: 0.8, leaf: v === 1 ? ['#3d4c2a', '#667640', '#929a58'] : ['#3a4a28', '#5e7038', '#8b9652'],
  bark: bark('#4b4036', '#6a5f52'), card: 'bough', bloom: v === 0 ? ['#f3ede0', 0.75] : v === 1 ? ['#f3ede0', 0.12] : ['#b53a22', 0.5, 'berries'], clump: 1.12, flat: 0.52, n: 15, size: 1.05, fill: 2, heart: 0.42, sway: 0.03,
}, 3600 + v * 23, l);

/** Orchard: pruned low once, and left alone since. */
export const appletree = (v: number, l: Level): Prop => leafy({
  h: 6.4, girth: 0.3, from: 0.43, top: 0.62, limbs: 9, reach: 0.38, rise: [0.42, 0.95], crook: 0.85, sub: 1, cone: 0.15, flare: 0.7, leaf: ['#3d5226', '#64803a', '#97a754'],
  bark: bark('#574a3e', '#74665a', '#6d7347', 1.5), card: 'bough', ...(v === 2 ? {} : { bloom: v === 0 ? ['#f7e4e2', 0.85] as const : ['#eeb4bc', 0.7] as const }), clump: 1.05, flat: 0.62, n: 17, size: 1.0, fill: 2, heart: 0.32, sway: 0.03,
  ...(v === 2 ? { extra: (b: Bones, r: () => number) => [part(join(...b.tips.flatMap((t) => [0, 1].map(() => stone(r, add(t.at, [(r() - 0.5) * 1.7, -0.3 - r() * 0.4, (r() - 0.5) * 1.7]), GROWS ? [0.058, 0.058, 0.058] : [0.11, 0.11, 0.11], { detail: 0, cuts: 0, rough: 0.02 })))), { c: (f) => (f.nx > 0 ? '#b8322a' : '#c9862f'), v: 0.1, surf: 'none', crease: 80 })] } : {}),
}, 3700 + v * 29, l);

/** Rowan: thin, tough, on stones where nothing else will. The berries are the brightest thing up there. */
export const rowan = (v: number, l: Level): Prop => leafy({
  h: 8.5, girth: 0.21, from: 0.4, top: 0.8, limbs: 9, reach: 0.24, rise: [0.7, 1.5], crook: 0.6, sub: 1, lean: [0.08, 0], cone: 0.4, flare: 0.8, leaf: v === 1 ? ['#5a3a20', '#a0632c', '#cf9440'] : ['#3c5030', '#647c44', '#93a35c'],
  bark: bark('#6b645c', '#8a8278'), card: 'bough', bloom: v === 2 ? ['#e8e2d0', 0.4] : ['#d8401e', 0.8, 'berries'], clump: 1.05, flat: 0.75, n: 14, size: 1.1, fill: 2, heart: 0.22, sway: 0.03,
}, 3800 + v * 31, l);

/** Eastwood Vale: the same oak, beech and birch in the month in which they burn. No two neighbours are of one colour, and none is as bright as a flower. */
const RED: readonly Leaves[] = [['#451a14', '#8c3220', '#b65a2e'], ['#4e1f18', '#983a24', '#bc6432'], ['#40181a', '#7e2a1f', '#a84c2a']], GOLD: readonly Leaves[] = [['#5c4016', '#a5782c', '#d3aa4c'], ['#643618', '#aa5e2a', '#d09246'], ['#553e18', '#967030', '#c49c4a']];
export const redoak = (v: number, l: Level): Prop => leafy({
  h: 24, girth: 1.0, from: 0.31, top: 0.62, limbs: 9, reach: 0.4, rise: [0.45, 1.15], crook: 0.95, sub: 2, droop: 0.06, flare: 0.7, cone: 0.25, leaf: RED[v % 3]!, bark: bark('#463a30', '#5b4c3e', '#5a5a34'), card: 'bough', clump: 2.5, flat: 0.5, n: 13, size: 2.3, inner: 0.3, fill: 3, ridge: ridges(mulberry32(v + 7), 5, 0.3),
  extra: (_b, r) => [part(join(...roots(r, 6, 1.0, 1.6, 0.3, 0.45)), { c: '#473a2e', v: 0.08, surf: 'bark' })],
}, 3900 + v * 13, l);
export const goldbeech = (v: number, l: Level): Prop => leafy({
  h: 24, girth: 0.82, from: 0.36, top: 0.7, limbs: 9, reach: 0.29, rise: [0.32, 1.4], crook: 0.4, sub: 1, cone: 0.32, leaf: GOLD[v % 3]!, bark: bark('#6b675e', '#7d786e', '#66664c'), card: 'bough', clump: 2.6, flat: 0.7, n: 16, size: 2.5, heart: 0.46, fill: 5, ridge: ridges(mulberry32(v + 5), 4, 0.34),
}, 4000 + v * 19, l);
export const goldbirch = (v: number, l: Level): Prop => leafy({
  h: 19, girth: 0.34, from: 0.4, top: 0.86, limbs: 10, reach: 0.18, rise: [0.6, 1.5], crook: 0.4, sub: 1, cone: 0.45, leaf: v === 2 ? ['#6a4418', '#b07a2c', '#d8a848'] : ['#6b5a1c', '#ad9032', '#d8bd58'], bark: bark('#b9b4a6', '#cfcabc', '#4a463f'), card: 'bough', clump: 1.5, flat: 0.8, n: 14, size: 1.5, fill: 2, heart: 0.3, sway: 0.03,
}, 4100 + v * 17, l);

/** The Giant Forest: birches with leaves like silver, and thorns that are in bloom all year. */
export const silverbirch = (v: number, l: Level): Prop => leafy({
  h: 19, girth: 0.34, from: 0.4, top: 0.86, limbs: 10, reach: 0.18, rise: [0.6, 1.5], crook: 0.4, sub: 1, cone: 0.45, leaf: v === 2 ? ['#7c8a78', '#b9c6b4', '#e4ead8'] : ['#6f8470', '#a8bba4', '#dbe5d2'], bark: bark('#b9b4a6', '#cfcabc', '#4a463f'), card: 'bough', clump: 1.5, flat: 0.8, n: 14, size: 1.5, fill: 2, heart: 0.3, sway: 0.03,
}, 4200 + v * 17, l);
export const violetthorn = (v: number, l: Level): Prop => leafy({
  h: 6.5, girth: 0.34, from: 0.36, top: 0.66, limbs: 9, reach: 0.4, rise: [0.35, 0.9], crook: 0.9, sub: 1, cone: 0.2, flare: 0.6, leaf: v === 1 ? ['#6a4a92', '#a27cc8', '#dcc2f0'] : ['#5c4590', '#8f72c4', '#cdb4ec'],
  bark: bark('#4e463e', '#6e675e'), card: 'bough', clump: 1.1, flat: 0.55, n: 14, size: 1.05, fill: 2, heart: 0.36, sway: 0.03,
}, 4300 + v * 23, l);

/** The hawthorn of the capes, late in the year: no blossom, few berries, and leaner than the one on the downs. */
export const windthorn = (v: number, l: Level): Prop => leafy({
  h: 6.5, girth: 0.3, from: 0.44, top: 0.62, limbs: 8, reach: 0.36, rise: [0.3, 0.7], crook: 1, sub: 1, lean: [0.44 + v * 0.05, 0.04], cone: 0.2, flare: 0.8, leaf: v === 1 ? ['#3e4630', '#626a48', '#868a62'] : ['#383f2c', '#59614a', '#7d8260'],
  bark: bark('#4e463e', '#6e675e'), card: 'bough', ...(v === 2 ? { bloom: ['#9a3a26', 0.3, 'berries'] as const } : {}), clump: 1.05, flat: 0.5, n: 13, size: 1.0, fill: 2, heart: 0.36, sway: 0.03,
}, 3650 + v * 23, l);

export const MILD: Readonly<Record<'windthorn' | 'silverbirch' | 'violetthorn' | 'redoak' | 'goldbeech' | 'goldbirch' | 'redwood' | 'mossoak' | 'chestnut' | 'fieldelm' | 'poplar' | 'hawthorn' | 'appletree' | 'rowan', WildEntry>> = {
  redwood: three(redwood), mossoak: three(mossoak), chestnut: three(chestnut), fieldelm: three(fieldelm), poplar: three(poplar), hawthorn: three(hawthorn), appletree: three(appletree), rowan: three(rowan), redoak: three(redoak), goldbeech: three(goldbeech), goldbirch: three(goldbirch), windthorn: three(windthorn), silverbirch: three(silverbirch), violetthorn: three(violetthorn),
};
