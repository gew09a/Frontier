import { mulberry32 } from '@frontier/shared';
import type { Card } from '../../../materials/surfaces.ts';
import { vine } from '../curve.ts';
import type { Leaves } from '../trees.ts';
import { above, add, arc, card, cards, crown, join, leaves, loft, part, polar, puff, soft, stone, strip, tube, xf, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import type { DressKind, Level, WildEntry } from './types.ts';

/** Bushes one walks through. None is higher than a chest, so that nobody loses a fight in one. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });
interface Mound { r: number; h: number; leaf: Leaves; card: Card; n: number; size: number; lay?: 'any' | 'up'; bloom?: readonly [string, number, Card]; twig?: string; seed: number; glow?: number }
/** A round one: twigs from one root, leaves over them. */
function mound(o: Mound, l: Level): Prop {
  const r = mulberry32(o.seed), c = crown(), out: Prop = [], lobes = l ? 1 : 3;
  if (l === 2) { for (let i = 0; i < 2; i++) card(o.card, polar(i, 0, -0.1), [0, 1, 0], polar(i * 1.6 + 0.4, 1), o.r * 2.2, o.h * 1.25, o.bloom && i ? c.bloom : c.mid); return leaves(c, o.leaf, { round: [0, 0, 0], ...(o.bloom ? { bloom: o.bloom[0] } : {}) }); }
  for (let i = 0; i < lobes; i++) { const q = i ? 0.68 : 1; puff(c, r, polar(i * 2.4 + o.seed, i ? o.r * 0.55 : 0, o.h * 0.42 * q), [o.r * 0.8 * q, o.h * 0.56 * q, o.r * 0.8 * q], { card: o.card, n: Math.round((l ? o.n * 0.32 : o.n) * (i ? 0.5 : 1)), size: o.size * (l ? 1.6 : 1), from: -0.5, ...(o.lay ? { lay: o.lay } : {}), ...(o.bloom ? { bloom: [o.bloom[2], o.bloom[1]] } : {}), heart: 0.34 }); }
  if (o.twig && !l) out.push(part(join(...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + r() * 0.5; return tube([polar(a, 0.03, -0.08), polar(a, o.r * 0.34, o.h * 0.4), polar(a + 0.3, o.r * 0.72, o.h * (0.6 + r() * 0.4))], [0.035, 0.022, 0.006], 3); })), { c: o.twig, v: 0.08, surf: 'none' }));
  return [...out, ...leaves(c, o.leaf, { round: [0, -o.h * 0.2, 0], sway: soft(0.05), ...(o.bloom ? { bloom: o.bloom[0] } : {}), ...(o.glow ? { glow: o.glow } : {}) })];
}
const pick = <T>(list: readonly T[], v: number): T => list[v % list.length]!;

const hazel = (v: number, l: Level): Prop => mound({ r: 1.05, h: 1.35, leaf: pick<Leaves>([['#3a5426', '#648438', '#9cb052'], ['#44582a', '#7c8f40', '#b4b85c'], ['#33482a', '#567240', '#889c54']], v), card: 'bough', n: 22, size: 0.85, twig: '#5a4a38', seed: 11_000 + v }, l);
/** Brambles, blackthorn and honeysuckle in one: the dark hedge a wood grows for itself where the light comes in. */
const thicket = (v: number, l: Level): Prop => mound({ r: 1.35, h: 1.3, leaf: pick<Leaves>([['#1c2c1a', '#32492a', '#546a36'], ['#20301e', '#3a4f2c', '#66743a'], ['#2a2c1c', '#4a4a2a', '#7c6a36']], v), card: v === 1 ? 'thorn' : 'bough', n: 27, size: 0.86, bloom: ['#5a2434', 0.22, 'berries'], twig: '#4a3c30', seed: 11_300 + v }, l);
const gorse = (v: number, l: Level): Prop => mound({ r: 0.95, h: 1.05, leaf: ['#2f4022', '#4d6430', '#6f8440'], card: 'needles', n: 22, size: 0.7, lay: 'up', bloom: ['#f0c224', [0.7, 0.5, 0.3][v]!, 'blossom'], twig: '#4e4232', seed: 11_020 + v }, l);
const heatherbush = (v: number, l: Level): Prop => mound({ r: 0.7, h: 0.55, leaf: ['#3c3a2c', '#565240', '#726a4e'], card: 'heather', n: 16, size: 0.62, lay: 'up', bloom: [pick(['#9a5698', '#b87ab0', '#7c4488'], v), 0.8, 'heather'], seed: 11_040 + v }, l);
/** Mountain pine that never dared to stand up. */
const dwarfpine = (v: number, l: Level): Prop => mound({ r: 1.35, h: 0.95, leaf: ['#24332a', '#3f5638', '#6a7e48'], card: 'needles', n: 26, size: 0.95, lay: 'up', twig: '#5c4a3c', seed: 11_060 + v }, l);
/** Bilberry, dwarf birch, bearberry: ankle high, and by September the whole tundra is on fire with it. */
const berrybush = (v: number, l: Level): Prop => mound({ r: 0.75, h: 0.55, leaf: pick<Leaves>([['#5c2418', '#a03c22', '#cc6a34'], ['#6a3a18', '#b06a26', '#d89a40'], ['#38442a', '#5e6e38', '#8a9448']], v), card: 'bough', n: 15, size: 0.5, bloom: [v === 2 ? '#3c4a8c' : '#d8382a', 0.35, 'berries'], seed: 11_080 + v }, l);
const sage = (v: number, l: Level): Prop => mound({ r: 0.75, h: 0.75, leaf: ['#58604c', '#8a927a', '#b4b89c'], card: v === 1 ? 'spire' : 'bough', n: 18, size: 0.58, lay: 'up', bloom: ['#9a86c0', v === 1 ? 1 : 0.15, 'spire'], twig: '#77695a', seed: 11_100 + v }, l);
const drybush = (v: number, l: Level): Prop => mound({ r: 0.85, h: 0.85, leaf: pick<Leaves>([['#6a5636', '#9c8250', '#c4aa70'], ['#5e4c36', '#8a7050', '#ae946a'], ['#5a5a34', '#86864a', '#b0ac66']], v), card: v === 1 ? 'thorn' : 'twigs', n: 15, size: 0.8, twig: '#7a664a', seed: 11_120 + v }, l);
/** Hibiscus and its relations. */
const laurel = (v: number, l: Level): Prop => mound({ r: 1.0, h: 1.25, leaf: ['#1f4422', '#3c7030', '#72a040'], card: 'bough', n: 20, size: 0.85, bloom: [pick(['#e83a4a', '#f27ab0', '#f6b23a'], v), 0.4, 'blossom'], twig: '#5a4a36', seed: 11_140 + v }, l);
const blightbush = (v: number, l: Level): Prop => mound({ r: 0.85, h: 0.8, leaf: pick<Leaves>([['#5a4a30', '#8c7a3e', '#b0a052'], ['#4c3a36', '#785850', '#9a7a60']], v), card: 'twigs', n: 14, size: 0.75, bloom: ['#c8b23a', 0.3, 'berries'], glow: 0.3, twig: '#5c4a44', seed: 11_160 + v }, l);

function snowbush(v: number, l: Level): Prop {
  const r = mulberry32(11_180 + v), c = crown(), out: Prop = [], w = 0.85 - v * 0.1;
  puff(c, r, [0, 0.42, 0], [w, 0.5, w], { card: 'twigs', n: l === 2 ? 2 : l ? 4 : 13, size: l ? 1.2 : 0.75, from: -0.3 }); out.push(...leaves(c, ['#38443c', '#56645a', '#75806e'], { round: [0, -0.3, 0] }));
  out.push(part(join(...Array.from({ length: l === 2 ? 1 : l ? 2 : 4 }, (_, i) => xf(loft([{ y: -0.06, r: 1 }, { y: 0.1, r: 1.05 }, { y: 0.28, r: 0.7 }, { y: 0.36, r: 0.2 }], { n: l ? 6 : 10 }), { p: polar(i * 1.9 + v, i ? w * 0.5 : 0, i ? 0.42 : 0.62), s: i ? 0.4 : 0.55 }))), { c: '#e4ecf4', v: 0.02, top: 0.05, surf: l === 2 ? 'none' : 'snow' }));
  return out;
}
/** It died standing, let go, and has been travelling since. */
function tumbleweed(v: number, l: Level): Prop {
  const c = cards(), r = mulberry32(11_200 + v), z = 1.0 - v * 0.15, hoops: Poly[] = [];
  for (let i = 0; i < (l === 2 ? 2 : l ? 3 : 6); i++) card('thorn', [0, -0.02, 0], [(r() - 0.5) * 0.5, 1, (r() - 0.5) * 0.5], polar(i * 0.55 + r() * 0.3, 1), z, z, c);
  if (!l) for (let i = 0; i < 5; i++) { const a = i * 0.63; hoops.push(vine(Array.from({ length: 7 }, (_, k): V3 => { const b = (k / 6) * 5.6 + i; return [Math.sin(a) * Math.cos(b) * z * 0.44, z * 0.46 + Math.sin(b) * z * 0.42, Math.cos(a) * Math.cos(b) * z * 0.44]; }), [0.014], 3, 2)); }
  return [part(c, { c: '#a08254', v: 0.16, top: 0, round: [0, z * 0.45, 0] }), ...(hoops.length ? [part(join(...hoops), { c: '#8a6c44', v: 0.1, surf: 'none' as const })] : [])];
}
/** Sword leaves round a heart; and once in its life, a mast. */
function agave(v: number, l: Level): Prop {
  const r = mulberry32(11_220 + v), out: Poly[] = [], n = l === 2 ? 7 : l ? 10 : 24, z = v === 2 ? 0.7 : 0.95, edge: Poly[] = [];
  for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996, up = 0.18 + 1.5 * t, L = z * (1 - 0.35 * t), d: V3 = [Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)], s: V3 = [Math.cos(a), 0, -Math.sin(a)], w = 0.085, at = (u: number, k: number, y: number): V3 => add(add([0, 0.02, 0], d, L * u), [s[0] * k, y - L * u * u * 0.12, s[2] * k]), p = [at(0.02, -w * 0.7, 0), at(0.02, w * 0.7, 0), at(0.5, -w, 0.03), at(0.5, w, 0.03), at(1, 0, 0.05), at(0.02, 0, -0.05), at(0.5, 0, -0.045)]; out.push({ p: p.flat(), f: [0, 6, 2, 0, 5, 6, 5, 1, 3, 5, 3, 6, 2, 6, 4, 6, 3, 4, 0, 2, 3, 0, 3, 1, 2, 4, 3], g: [0, 0, 1, 1, 2, 3, 4, 4, 4] }); if (!l && i % 2) edge.push(tube([at(0.93, 0, 0.045), at(1.05, 0, 0.055)], [0.014, 0.002], 3)); }
  const res: Prop = [part({ ...join(...out), crease: 30 }, { c: (f) => (f.ny < 0 ? '#7c9080' : v === 1 ? '#b8ba7c' : '#a4baa2'), v: 0.09, top: 0.08, fade: [0, 0.4, 0.72], surf: 'none' })];
  if (edge.length) res.push(part(join(...edge), { c: '#4a3428', surf: 'none' }));
  if (v === 1 && l !== 2) { const H = 3.1, mast = tube([[0, 0, 0], [0.06, H * 0.6, 0], [0.1, H, 0.04]], [0.05, 0.035, 0.014], l ? 3 : 5), plates: Poly[] = []; for (let i = 0; i < (l ? 2 : 11); i++) { const y = H * (0.55 + 0.42 * (i / 11)), a = i * 2.4, k = 0.42 * (1.3 - i / 11); plates.push(xf(loft([{ y: 0, r: 0.1 }, { y: 0.07, r: 0.17 }, { y: 0.13, r: 0.06 }], { n: 6 }), { p: add(polar(a, k), [0.08, y, 0]) }), tube([[0.07, y - 0.05, 0], add(polar(a, k), [0.08, y, 0])], [0.018, 0.012], 3)); } res.push(part(join(mast, ...plates), { c: (f) => (f.y > H * 0.55 && f.ny > 0.2 ? '#e8c050' : '#8a7a4c'), v: 0.1, surf: 'none', sway: above(1, 0.02) })); }
  return res;
}
function pricklypear(v: number, l: Level): Prop {
  const r = mulberry32(11_240 + v), pads: Poly[] = [], fruit: Poly[] = [];
  const pad = (p: V3, a: number, tilt: number, z: number, depth: number): void => { pads.push(xf(loft([{ y: 0, rx: 0.07 * z, rz: 0.05 * z }, { y: 0.34 * z, rx: 0.3 * z, rz: 0.08 * z }, { y: 0.7 * z, rx: 0.3 * z, rz: 0.07 * z }, { y: 0.92 * z, rx: 0.13 * z, rz: 0.04 * z }], { n: l ? 5 : 8 }), { r: [0, a, tilt], p })); const e: V3 = [p[0] - Math.sin(tilt) * Math.cos(a) * 0.85 * z, p[1] + Math.cos(tilt) * 0.85 * z, p[2] + Math.sin(tilt) * Math.sin(a) * 0.85 * z]; if (!depth) { if (!l) fruit.push(stone(r, e, [0.055, 0.08, 0.055], { detail: 0, cuts: 0 })); return; } for (const s of [-1, 1]) if (r() < 0.8) pad(add(e, [0, -0.06 * z, 0]), a + s * (0.4 + r() * 0.5), tilt + s * (0.4 + r() * 0.3), z * 0.82, depth - 1); };
  for (let i = 0; i < (l === 2 ? 1 : 3); i++) pad(polar(i * 2.1 + r(), 0.2, -0.05), i * 2.1, (r() - 0.5) * 0.8, 0.62, l === 2 ? 0 : 1);
  return [part(join(...pads), { c: (f) => (f.g % 3 ? '#80926a' : '#66785a'), v: 0.07, top: 0.14, fade: [0, 0.5, 0.7], surf: 'moss' }), ...(fruit.length ? [part(join(...fruit), { c: pick(['#c83a5a', '#e8b83a', '#d0603a'], v), v: 0.1, surf: 'none' as const })] : [])];
}
/** Taro, banana, ginger: leaves one can shelter under. */
function bigleaf(v: number, l: Level): Prop {
  const r = mulberry32(11_260 + v), dark = cards(), light = cards(), stalks: Poly[] = [], z = 1.5;
  if (v === 1) {
    // Banana: long paddles that arch over.
    for (let i = 0; i < (l === 2 ? 3 : l ? 4 : 8); i++) { const a = i * 2.39996 + r() * 0.4; strip('bigleaf', arc([0, 0.35, 0], a, 1.5 + r() * 0.5, 0.95, 0.75, l ? 2 : 4), 0.95, l ? 0 : 0.3, i % 2 ? light : dark, 1); }
    if (!l) stalks.push(tube([[0, -0.1, 0], [0, 0.5, 0]], [0.13, 0.08], 7));
  } else for (let i = 0; i < (l === 2 ? 2 : l ? 3 : 6); i++) { const a = i * 1.1 + v, out = i < 3 ? 0.25 : 0.75; card('bigleaf', polar(a, 0.06, -0.06), [Math.sin(a) * out, 1, Math.cos(a) * out], [-Math.sin(a) + (r() - 0.5) * 0.6, 0.55, -Math.cos(a) + (r() - 0.5) * 0.6], z * (0.75 + r() * 0.35), z * (0.8 + r() * 0.3), i % 2 ? light : dark); }
  const paint = (c: string): Paint => ({ c, v: 0.12, top: 0, round: [0, -0.4, 0], fade: [0, 0.8, 0.5], sway: soft(0.07) });
  return [part(dark, paint('#2f6a30')), part(light, paint(v === 2 ? '#8a9a3c' : '#5c9238')), ...(stalks.length ? [part(join(...stalks), { c: '#7c8444', v: 0.08, surf: 'none' as const })] : [])];
}
function fernclump(v: number, l: Level): Prop {
  const r = mulberry32(11_280 + v), dark = cards(), light = cards(), n = l === 2 ? 4 : l ? 5 : 11;
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + r() * 0.3, L = 1.15 + r() * 0.45; strip('frond', arc([0, -0.03, 0], a, L, 0.95 - 0.3 * (i / n), 0.85, l ? 1 : 3), L * 0.42, l ? 0 : 0.22, i % 3 ? dark : light, 0.9); }
  const paint = (c: string): Paint => ({ c, v: 0.12, top: 0, round: [0, -0.5, 0], fade: [0, 0.6, 0.5], sway: soft(0.08) });
  return [part(dark, paint(['#3c6428', '#4a7030', '#355a2c'][v]!)), part(light, paint(['#6e9438', '#8aa040', '#5c8434'][v]!))];
}
/** Stems as thick as a wrist, thorns as long as a finger; it grows over whatever stops moving. From afar a low brown tangle with some leaves left, never a spider. */
function thornbush(v: number, l: Level): Prop {
  const r = mulberry32(11_300 + v), stems: Poly[] = [], spikes: Poly[] = [], tangle = mound({ r: 0.95, h: 0.8, leaf: pick<Leaves>([['#4a4034', '#766748', '#97895c'], ['#4c3a38', '#7a5c4a', '#a07a56'], ['#454434', '#6c6c48', '#90905e']], v), card: 'twigs', n: 21, size: 0.7, seed: 11_310 + v }, l);
  if (l) return tangle;
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.4, L = 0.55 + r() * 0.45, h = 0.5 + r() * 0.4, p: V3[] = [polar(a, 0.05, -0.1), polar(a, L * 0.35, h), polar(a + 0.3, L * 0.95, h * 0.85), polar(a + 0.45, L * 1.25, 0.02)]; stems.push(vine(p, [0.045, 0.038, 0.028, 0.008], 4, 3)); for (let k = 0; k < 4; k++) { const t = 0.15 + k * 0.2, j = Math.min(2, Math.floor(t * 3)), u = t * 3 - j, q: V3 = [p[j]![0] + (p[j + 1]![0] - p[j]![0]) * u, p[j]![1] + (p[j + 1]![1] - p[j]![1]) * u + 0.03, p[j]![2] + (p[j + 1]![2] - p[j]![2]) * u], b = r() * 6.28; spikes.push(tube([q, add(q, [Math.sin(b) * 0.1, 0.09, Math.cos(b) * 0.1])], [0.017, 0.001], 3)); } }
  return [part(join(...stems), { c: '#5a4a40', v: 0.1, top: 0.2, surf: 'bark' }), part(join(...spikes), { c: '#a3937c', v: 0.08, surf: 'none' }), ...tangle];
}
/** A bush after the fire: the shape is still there. */
function cinderbush(v: number, l: Level): Prop {
  const r = mulberry32(11_320 + v), twigs: Poly[] = [], coals: Poly[] = [], c = cards();
  for (let i = 0; i < (l === 2 ? 3 : l ? 5 : 11); i++) { const a = i * 2.4 + r(), h = 0.5 + r() * 0.6, d = 0.3 + r() * 0.5, tip = polar(a + 0.3, d, h); twigs.push(tube([polar(a, 0.05, -0.08), polar(a, d * 0.5, h * 0.55), tip], [0.035, 0.022, 0.005], 3)); if (!l && i % 3 === 0) coals.push(stone(r, tip, [0.028, 0.03, 0.028], { detail: 0, cuts: 0 })); }
  if (!l) for (let i = 0; i < 2; i++) card('thorn', [0, -0.03, 0], [(r() - 0.5) * 0.4, 1, (r() - 0.5) * 0.4], polar(i * 1.5, 1), 1.0, 0.85, c);
  return [part(join(...twigs), { c: (f) => (f.ny > 0.4 ? '#6e6866' : '#2b2624'), v: 0.1, surf: 'none' }), ...(c.f.length ? [part(c, { c: '#3a3432', v: 0.1, top: 0, round: [0, -0.3, 0] })] : []), ...(coals.length ? [part(join(...coals), { c: '#ff7028', glow: 0.8, v: 0.1, surf: 'none' as const })] : [])];
}
export const BUSHES = { thicket: three(thicket),
  hazel: three(hazel), gorse: three(gorse), heatherbush: three(heatherbush), dwarfpine: three(dwarfpine), berrybush: three(berrybush), snowbush: three(snowbush), sage: three(sage), drybush: three(drybush), tumbleweed: three(tumbleweed), agave: three(agave),
  pricklypear: three(pricklypear), laurel: three(laurel), bigleaf: three(bigleaf), fernclump: three(fernclump), thornbush: three(thornbush), cinderbush: three(cinderbush), blightbush: three(blightbush),
} satisfies Partial<Record<DressKind, WildEntry>>;
