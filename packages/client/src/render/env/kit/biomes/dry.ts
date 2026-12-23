import { mulberry32 } from '@frontier/shared';
import type { Leaves } from '../trees.ts';
import { TAU, above, add, arc, blot, bole, card, cards, crown, evenly, join, leaves, loft, mix, part, polar, pole, puff, ridges, stone, strip, tube, xf, type Girth, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import { bark, bones, leafy, wood } from './timber.ts';
import type { Level, WildEntry } from './types.ts';

/** What stands where it hardly ever rains. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });

/** Olive: a trunk like wrung cloth, hollow by now, under silver leaves. */
export const olive = (v: number, l: Level): Prop => leafy({
  h: 8, girth: 0.6, from: 0.34, top: 0.5, limbs: 9, reach: 0.4, rise: [0.5, 1.15], crook: 1.2, sub: 1, cone: 0.15, flare: 0.9, leaf: v === 2 ? ['#3f4a34', '#6f7c58', '#a9b08a'] : ['#48533e', '#7c8a68', '#b9c0a0'],
  bark: (f) => (f.g % 4 === 2 ? '#4a4238' : '#7e7464'), ridge: ridges(mulberry32(v + 31), 6, 0.3), card: 'bough', clump: 1.35, flat: 0.62, n: 15, size: 1.25, heart: 0.34, fill: 2, sway: 0.026, v: 0.1,
}, 5000 + v * 17, l);

/** Juniper of the red country: half of it dead a hundred years, twisted like rope, and the other half as green as ever. */
export function juniper(v: number, l: Level): Prop {
  const seed = 5100 + v * 19, o = { h: 7, girth: 0.42, from: 0.36, top: 0.7, limbs: 8, reach: 0.36, rise: [0.5, 1.2] as const, crook: 1.5, sub: 1, bare: 0.36, cone: 0.3, flare: 1.3 }, b = bones(o, seed), r = mulberry32(seed + 1), c = crown(), leaf: Leaves = ['#2b3a26', '#4c6136', '#7f8d4c'], round: V3 = [b.mid[0], b.mid[1] - 1, b.mid[2]];
  if (l === 2) { blot(c, r, 'bough', b.mid, b.half[0] + 0.7, b.half[1] + 0.6, 6); return [pole(4.4, 0.4, '#7e6654'), ...leaves(c, leaf, { round })]; }
  for (const t of b.tips) if (!t.dead) puff(c, r, add(t.at, [0, 0.1, 0]), [1.0, 0.85, 1.0], { card: 'needles', n: l ? 4 : 24, size: l ? 1.8 : 1.05, lay: 'up', heart: 0.42, from: -1, few: l > 0 });
  return [part(join(...wood(b, l, ridges(mulberry32(seed), 5, 0.35))), { c: (f) => (f.g % 4 === 2 ? '#6b4a38' : '#a08a74'), v: 0.09, top: 0.1, surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(2, 0.02) })];
}

/** The umbrella tree of the savanna. Its shade is worth more than its wood, and is counted so. */
export function umbrella(v: number, l: Level): Prop {
  const seed = 5200 + v * 23, r = mulberry32(seed), h = 11, c = crown(), leaf: Leaves = v === 1 ? ['#5a5a28', '#8c8c3c', '#bcb458'] : ['#3c4c26', '#6a7c36', '#a0a650'], pads: V3[] = [], n = 6 + (v % 2), limbs: Poly[] = [], fork: V3 = [0.35 - v * 0.3, h * 0.36, 0.1];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.6, d = i === 0 ? 0.6 : 3.3 + r() * 1.3; pads.push([fork[0] + Math.sin(a) * d, h * (0.85 + r() * 0.045) + (i === 0 ? 0.7 : 0), fork[2] + Math.cos(a) * d]); }
  const round: V3 = [0, h * 0.45, 0];
  if (l === 2) { for (const p of pads.slice(0, 5)) card('umbrella', add(p, [0, -1.6, 0]), [0, 1, 0], polar(r() * 3, 1), 6.4, 2.8, c.mid); return [pole(h * 0.8, 0.3, '#5c4a38'), ...leaves(c, leaf, { round })]; }
  for (const p of pads) {
    const m: V3 = [mix(fork[0], p[0], 0.5), mix(fork[1], p[1], 0.62), mix(fork[2], p[2], 0.5)];
    limbs.push(tube(l ? [fork, m, p] : [fork, add(m, [(r() - 0.5) * 0.5, -0.3, (r() - 0.5) * 0.5]), add(p, [0, -0.35, 0])], [0.24, 0.13, 0.03], l ? 3 : 5));
    // One roof out of flat pads that run into each other, lace from below and level from above.
    const w = 5.2 + r() * 1.1, N = l ? 2 : 4;
    for (let k = 0; k < N; k++) card('umbrella', add(p, [(r() - 0.5) * 0.9, -w * 0.33, (r() - 0.5) * 0.9]), [(r() - 0.5) * 0.08, 1, (r() - 0.5) * 0.08], polar((k * Math.PI) / N + r() * 0.4, 1), w, w * 0.5, k % 2 ? c.light : c.mid);
    puff(c, r, add(p, [0, 0.05, 0]), [2.3, 0.2, 2.3], { card: 'bough', n: l ? 3 : 10, size: l ? 3.2 : 2.0, lay: 'flat', deep: 0.05 });
    if (!l) for (let k = 0; k < 3; k++) { const a = r() * 6.28; limbs.push(tube([add(m, [0, 0.3, 0]), add(p, polar(a, 1.1, -0.25))], [0.06, 0.015], 3)); }
  }
  const stem = tube([[0, -0.3, 0], [0, 0.25, 0], [fork[0] * 0.2 - 0.12, h * 0.16, 0], fork], [0.56, 0.4, 0.32, 0.27], l ? 5 : 8);
  return [part(join(stem, ...limbs), { c: bark('#5f4c3a', '#7d6850'), v: 0.06, fade: [0, 4, 0.7], surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(5, 0.014) })];
}

/** Bottle tree: a cask of water that took eight hundred years to fill, with its roots in the air. */
export function bottletree(v: number, l: Level): Prop {
  const seed = 5300 + v * 29, r = mulberry32(seed), h = 16, c = crown(), leaf: Leaves = ['#4c5a2c', '#7c8c3e', '#aeb45c'], fat = v === 1 ? 1.12 : 1, H = h * 0.62, limbs: Poly[] = [], N = 9, round: V3 = [0, h * 0.6, 0];
  const rings: Girth[] = ([[-0.4, 2.0, 0.24], [0.3, 1.84, 0.16], [1.5, 1.72, 0.08], [3.6, 1.86, 0.05], [6.2, 1.7, 0.04], [8.2, 1.2, 0.08], [H, 0.92, 0.14]] as const).map(([y, q, k]) => ({ p: [Math.sin(y * 0.2 + v) * 0.15, y, 0], r: q * (y > 2 && y < 8 ? fat : 1), k }));
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996 + v, L = 3 + r() * 1.7, y = mix(H - 1.1, H + 0.1, i / N), s: V3 = polar(a, 0.6, y), k: V3 = add(s, polar(a + 0.25, L * 0.55, L * 0.36)), e: V3 = add(s, polar(a - 0.1, L, L * (0.62 + r() * 0.35)));
    if (l !== 2) limbs.push(tube([s, k, e], [0.5, 0.26, 0.05], l ? 4 : 6));
    for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.9 + r() * 0.3, z = 1.3 + r() * 1.1, q = j === 1 ? e : k, f = add(q, polar(b, z, z * (0.6 + r() * 0.4))); if (l === 0) limbs.push(tube([q, add(q, polar(b + 0.3, z * 0.55, z * 0.2)), f], [0.14, 0.08, 0.012], 4)); if (v !== 2 && (l !== 2 || j === 1)) puff(c, r, f, [0.95, 0.5, 0.95], { card: 'bough', n: l === 2 ? 1 : l ? 2 : 6, size: l === 2 ? 2.4 : l ? 1.9 : 1.15, deep: 0.1 }); }
  }
  const skin: Paint = { c: (f) => (f.g % 5 === 1 ? '#8d7a6c' : f.y < 1.4 ? '#7d6656' : '#a08a7a'), v: 0.05, fade: [0, 3, 0.7], surf: 'bark' }, trunk = bole(l === 2 ? rings.filter((_, i) => i % 2 === 0) : rings, l === 2 ? evenly(6) : l ? evenly(9) : ridges(r, 8, 0.4), true);
  if (l === 2) return [part(trunk, { ...skin, surf: 'none' }), ...(v === 2 ? [part(tube([[-3, h * 0.85, 0], [0, H, 0], [3, h * 0.9, 1]], [0.05, 0.6, 0.05], 3), { c: '#8d7a6c', surf: 'none' })] : leaves(c, leaf, { round }))];
  return [part(trunk, skin), part(join(...limbs), { ...skin, fade: undefined }), ...(v === 2 ? [] : leaves(c, leaf, { round, sway: above(9, 0.016) }))];
}

/** Thorn tree: grey sticks and white needles, and in one of them a shrike's larder. */
export function drythorn(v: number, l: Level): Prop {
  const seed = 5400 + v * 31, o = { h: 5.5, girth: 0.22, from: 0.48, top: 0.66, limbs: 9, reach: 0.46, rise: [0.45, 0.95] as const, crook: 1.3, sub: 1, cone: 0.1, lean: [0.06, 0] as const, bare: 0 }, b = bones(o, seed), r = mulberry32(seed + 2), c = crown(), leaf: Leaves = v === 1 ? ['#5c5a34', '#8c874c', '#b8ad6a'] : ['#57483a', '#85725a', '#ac9a7a'], round: V3 = [b.mid[0], b.mid[1] - 1.5, b.mid[2]];
  if (l === 2) { blot(c, r, 'thorn', b.mid, b.half[0] + 0.4, b.half[1] + 0.5, 6); return [pole(3.4, 0.2, '#6a5a4a'), ...leaves(c, leaf, { round })]; }
  for (const t of b.tips) puff(c, r, add(t.at, [0, -0.1, 0]), [0.8, 0.38, 0.8], { card: 'thorn', n: l ? 2 : 7, size: l ? 1.9 : 1.15, deep: 0.05, ...(l ? {} : { lay: 'any' as const }) });
  return [part(join(...wood(b, l, undefined, 6)), { c: bark('#6b5a4a', '#8d7c68'), v: 0.08, surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(1.5, 0.02) })];
}

/** Rounded, ribbed, and set with spines: every cactus is this. */
function rib(path: readonly V3[], radii: readonly number[], n: number): Poly {
  const rings: Girth[] = path.map((p, i) => ({ p, r: radii[i]!, k: 1 }));
  return { ...bole(rings, { a: Array.from({ length: n * 2 }, (_, i) => (i / (n * 2)) * TAU), k: Array.from({ length: n * 2 }, (_, i) => (i % 2 ? -0.13 : 0.09)) }, true), crease: 42 };
}
const FLESH: Paint = { c: (f) => (f.y < 0.7 ? '#75694c' : f.g % 4 < 2 ? '#7b8c62' : '#5a6b48'), v: 0.05, top: 0.16, fade: [0, 1.4, 0.72], surf: 'moss' };
/** Flowers and fruit sit on top like badly pinned hats. */
const buds = (r: () => number, at: readonly V3[], c: string): Prop[number] => part(join(...at.map((p) => xf(loft([{ y: 0, r: 0.035 }, { y: 0.06, r: 0.085 }, { y: 0.1, r: 0.02 }], { n: 5, phase: r() }), { p }))), { c, v: 0.12, surf: 'none' });

/** The tall one with arms. Every arm took seventy years, and is pointing at somebody. */
export function saguaro(v: number, l: Level): Prop {
  const r = mulberry32(5500 + v * 7), h = 7 - v * 0.5, n = l === 2 ? 3 : l ? 4 : 9, parts: Poly[] = [], tops: V3[] = [], column = (path: V3[], q: number): void => { if (l === 2) { parts.push(tube([path[0]!, path[path.length - 1]!], [q, q], 4)); return; } const m = path.length, end = path[m - 1]!; parts.push(rib([...path, add(end, [0, q * 0.55, 0]), add(end, [0, q * 0.85, 0])], [...path.map((_, i) => (i === 0 ? q * 0.86 : q)), q * 0.76, q * 0.3], n)); tops.push(add(end, [0, q * 0.8, 0])); };
  column([[0, -0.3, 0], [0, 0.8, 0], [0.05, h * 0.5, 0], [0.02, h - 0.4, 0]], 0.42);
  const arms = v === 2 ? 1 : 2 + v;
  for (let i = 0; i < arms; i++) { const a = 1.4 + i * 2.7 + r() * 0.5, y = h * (0.36 + i * 0.09), d = 0.95 + r() * 0.3, H = 1.5 + r() * 1.5, s = polar(a, 0.25, y); column(l === 2 ? [polar(a, d, y), polar(a, d, y + H)] : [s, polar(a, d * 0.62, y - 0.02), polar(a, d * 0.95, y + 0.2), polar(a, d, y + 0.62), polar(a, d * 0.98, y + H)], 0.27); }
  const out: Prop = [part(join(...parts), l === 2 ? { ...FLESH, c: '#66775a' } : FLESH)];
  if (!l) out.push(buds(r, tops.flatMap((p) => Array.from({ length: 5 }, (_, i) => add(p, polar(i * 1.26, 0.13, -0.03)))), v === 1 ? '#f2ead6' : '#d8466a'));
  return out;
}

/** The others: a stand of organ pipes, a family of barrels, and prickly pear as high as a rider. */
export function cactus(v: number, l: Level): Prop {
  const r = mulberry32(5600 + v * 7), out: Poly[] = [], tops: V3[] = [];
  if (v === 0) for (let i = 0; i < (l === 2 ? 4 : 11); i++) { const a = i * 2.39996, d = 0.2 + 0.72 * Math.sqrt(i / 11), H = 3.5 * (1 - 0.45 * d) * (0.72 + r() * 0.3), p = polar(a, d), t = add(polar(a, d * 1.25), [0, H, 0]); if (l === 2) { out.push(tube([p, t], [0.24, 0.2], 3)); continue; } out.push(rib([add(p, [0, -0.2, 0]), polar(a, d * 1.1, H * 0.4), t, add(t, [0, 0.12, 0])], [0.15, 0.18, 0.165, 0.06], l ? 3 : 6)); tops.push(add(t, [0, 0.08, 0])); }
  else if (v === 1) for (let i = 0; i < (l === 2 ? 2 : 6); i++) { const a = i * 1.35 + r(), d = i ? 0.68 + r() * 0.34 : 0.1, q = i ? 0.26 + r() * 0.24 : 0.72, p = polar(a, d), H = q * 1.7; if (l === 2) { out.push(loft([{ y: 0, r: q * 0.8 }, { y: H * 0.5, r: q }, { y: H, r: q * 0.4 }], { n: 6 })); break; } out.push(rib([add(p, [0, -0.1, 0]), add(p, [0, H * 0.25, 0]), add(p, [0, H * 0.62, 0]), add(p, [0, H * 0.9, 0]), add(p, [0, H, 0])], [q * 0.72, q, q * 0.96, q * 0.6, q * 0.16], l ? 5 : 11)); for (let k = 0; k < 5; k++) tops.push(add(p, polar(k * 1.26, q * 0.3, H * 0.97))); }
  else {
    // Pads: flat, oval, each growing out of the rim of another.
    const pad = (p: V3, a: number, tilt: number, z: number, depth: number): void => {
      out.push(xf(loft([{ y: 0, rx: 0.08 * z, rz: 0.05 * z }, { y: 0.32 * z, rx: 0.3 * z, rz: 0.075 * z }, { y: 0.66 * z, rx: 0.31 * z, rz: 0.07 * z }, { y: 0.92 * z, rx: 0.13 * z, rz: 0.04 * z }], { n: l === 2 ? 4 : l ? 5 : 8 }), { r: [0, a, tilt], p }));
      const e: V3 = [p[0] - Math.sin(tilt) * Math.cos(a) * 0.86 * z, p[1] + Math.cos(tilt) * 0.86 * z, p[2] + Math.sin(tilt) * Math.sin(a) * 0.86 * z];
      if (!depth) { tops.push(e); return; }
      for (const s of l === 2 ? [1] : [-1, 1]) if (depth > 1 || r() < 0.8) pad(add(e, [0, -0.08 * z, 0]), a + s * (0.4 + r() * 0.5), tilt + s * (0.35 + r() * 0.35), z * (0.74 + r() * 0.18), depth - 1);
    };
    for (let i = 0; i < (l === 2 ? 1 : l ? 2 : 5); i++) pad(polar(i * 1.26 + r() * 0.5, 0.42, -0.08), i * 1.26 + r(), (r() - 0.5) * 0.5, l === 2 ? 1.5 : 1.12, l === 2 ? 1 : 2);
  }
  const p: Prop = [part(join(...out), v === 2 ? { ...FLESH, c: (f) => (f.g % 3 ? '#80906a' : '#66785a') } : FLESH)];
  if (!l) p.push(buds(r, tops, ['#e8a8bc', '#f0c03a', '#c8285a'][v]!));
  return p;
}

const TRUNK: Paint = { c: (f) => (f.g % 9 < 4 ? '#8a7052' : '#6e583f'), v: 0.1, fade: [0, 2, 0.72], surf: 'thatch' };
export interface Palm { h: number; girth: number; /** How far the top has wandered sideways. */ lean: number; bow: number; fronds: number; reach: number; leaf: Leaves; /** Dead fronds hanging under the crown. */ skirt: number; seed: number; fruit?: string; rings?: number }
/** A palm: a stem of old scars and a fountain on it. */
export function palm(o: Palm, l: Level): Prop {
  const r = mulberry32(o.seed), top: V3 = [o.lean, o.h * 0.86, o.lean * 0.15], at = (t: number): V3 => [o.lean * (o.bow * t + (1 - o.bow) * t * t), o.h * 0.86 * t, o.lean * 0.15 * t], round: V3 = [top[0], top[1] - 2.2, top[2]], green = cards(), pale = cards(), dead = cards();
  if (l === 2) { for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.4; strip('palm', arc(top, a, o.reach, 0.55, 0.85, 1), 1.6, 0, i % 2 ? green : pale); } return [part(tube([at(0), at(0.55), top], [o.girth * 1.2, o.girth, o.girth * 0.8], 3), { c: '#7c6448', surf: 'none' }), part(green, { c: o.leaf[1], v: 0.1, top: 0, round }), part(pale, { c: o.leaf[2], v: 0.1, top: 0, round })]; }
  const n = l ? 9 : o.fronds, N = l ? 4 : o.rings ?? 13, radii: number[] = [], path: V3[] = [];
  // Every frond that fell left a collar.
  for (let i = 0; i <= N; i++) { const t = i / N, q = o.girth * (1.0 - 0.22 * t) * (i === 0 ? 1.7 : i === 1 ? 1.2 : 1); path.push(at(t)); radii.push(q); if (!l && i < N) { path.push(at((i + 0.86) / N)); radii.push(q * 1.13); } }
  for (let i = 0; i < n; i++) {
    const t = i / n, a = i * 2.39996 + r() * 0.3, rise = mix(1.15, 0.12, t ** 0.8), droop = mix(0.85, 1.05, t) * (0.85 + r() * 0.3);
    strip('palm', arc(add(top, [0, 0.1, 0]), a, o.reach * (0.84 + r() * 0.26), rise, droop, l ? 2 : 5), o.reach * 0.34, l ? 0 : 0.5, i % 3 === 0 ? pale : green, 0.9);
  }
  for (let i = 0; i < (l ? Math.ceil(o.skirt / 3) : o.skirt); i++) strip('palm', arc(add(top, [0, -0.2, 0]), i * 1.7 + r(), o.reach * 0.5, -0.4, 1.35 + r() * 0.4, 2), o.reach * 0.24, 0, dead);
  const sway = above(o.h * 0.3, 0.02), out: Prop = [part(tube(path, radii, l ? 5 : 8), TRUNK), part(green, { c: o.leaf[1], v: 0.12, top: 0, round, sway }), part(pale, { c: o.leaf[2], v: 0.12, top: 0, round, sway })];
  if (dead.f.length) out.push(part(dead, { c: '#8d6e42', v: 0.14, top: 0, round, sway }));
  if (o.fruit && !l) out.push(part(join(...Array.from({ length: 4 }, (_, i) => { const a = i * 1.6 + r(), s = add(top, polar(a, 0.2, -0.05)); return join(tube([s, add(s, polar(a, 0.45, -0.1)), add(s, polar(a, 0.6, -0.8))], [0.03, 0.025, 0.02], 3), ...[0, 1, 2].map((k) => stone(r, add(s, polar(a + (k - 1) * 0.25, 0.6, -0.85 - k * 0.16)), [0.17, 0.26, 0.17], { detail: 0, cuts: 0, rough: 0.06 }))); })), { c: o.fruit, v: 0.12, surf: 'none', crease: 80 }));
  return out;
}
/** Date palm: straight, shaggy, and somebody's inheritance. */
export const datepalm = (v: number, l: Level): Prop => palm({ h: 13 - v * 0.6, girth: 0.33, lean: [0.4, -0.9, 1.5][v]!, bow: 0.7, fronds: 24, reach: 4.1, leaf: ['#3a5236', '#68844c', '#a0ac68'], skirt: v === 1 ? 14 : 6, seed: 5700 + v * 7, fruit: '#a8541e' }, l);

export const DRY: Readonly<Record<'olive' | 'juniper' | 'umbrella' | 'bottletree' | 'drythorn' | 'saguaro' | 'cactus' | 'datepalm', WildEntry>> = {
  olive: three(olive), juniper: three(juniper), umbrella: three(umbrella), bottletree: three(bottletree), drythorn: three(drythorn), saguaro: three(saguaro), cactus: three(cactus), datepalm: three(datepalm),
};
