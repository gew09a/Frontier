import { mulberry32 } from '@frontier/shared';
import type { Leaves } from '../trees.ts';
import { slab } from './rocks.ts';
import { add, card, cards, crown, join, leaves, part, polar, soft, stone, tube, type Poly, type Prop, type V3 } from './shapes.ts';
import type { DressKind, Level, WildEntry } from './types.ts';

/**
 * What gathers where something stands (continent/skirts.ts says where): drifts in the lee, dead leaves, nettles where no scythe reaches, ivy up a wall,
 * and the beams of a house that has burnt. All of them have their back to what they lean on, at z = 0, and come out of it towards +z.
 */
/** A hollow slope against a wall, long and low, thin at both ends: as wind leaves it. */
function slope(r: () => number, long: number, out: number, high: number, nx: number, nz: number): Poly {
  const p: number[] = [], f: number[] = [], g: number[] = [], lean = (r() - 0.5) * 0.5, bite = r() * 6;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = (i / nx) * 2 - 1, v = j / nz, end = Math.max(0, 1 - Math.abs(u + lean * (1 - Math.abs(u))) ** 2.2), far = out * (0.55 + 0.45 * end) * (0.9 + 0.16 * Math.sin(u * 4 + bite)), y = high * end * (v < 0.16 ? 0.82 + 1.1 * v : (1 - (v - 0.16) / 0.84) ** 1.7);
    p.push(u * long * 0.5, j === nz || i === 0 || i === nx ? -0.07 : y * (0.94 + r() * 0.1), -0.12 + v * far);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; f.push(a, c, b, b, c, d); g.push(0, 0); }
  return { p, f, g, crease: 180 };
}
/** Snow, pale sand, red sand, ash. `seed % 4` says which. */
const DRIFTS = [['#dce7f0', 'snow'], ['#d3b27c', 'sand'], ['#ad7450', 'sand'], ['#4a4342', 'sand']] as const;
function drift(v: number, l: Level): Prop {
  const r = mulberry32(12_500 + v), [c, surf] = DRIFTS[v % 4]!, big = v >= 4;
  return [part(slope(r, big ? 3.4 : 2.5, big ? 1.7 : 1.25, big ? 0.62 : 0.42, l === 2 ? 2 : l ? 4 : 9, l === 2 ? 1 : l ? 2 : 5), { c, v: 0.015, top: 0.04, surf: l === 2 ? 'none' : surf })];
}
/** Last year's leaves, blown together. */
function leafdrift(v: number, l: Level): Prop {
  const r = mulberry32(12_520 + v), top = cards(), under = cards(), long = 2.2 + v * 0.3, n = l === 2 ? 2 : l ? 6 : 20;
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, d = 0.05 + r() ** 1.4 * 1.05 * (1 - u * u * 0.7), y = 0.26 * (1 - u * u) * Math.max(0, 1 - d); card('litter', [u * long * 0.5, y + 0.01 * (i % 5), d - 0.3], [(r() - 0.5) * 0.4, 0.02, 1], [(r() - 0.5) * 0.3, 1, 0.24], 0.62 + r() * 0.3 + (l ? 0.4 : 0), 0.58 + r() * 0.3 + (l ? 0.3 : 0), i % 3 ? top : under); }
  const heap = part(slope(r, long, 1.0, 0.26, l === 2 ? 2 : l ? 4 : 7, l === 2 ? 1 : l ? 2 : 4), { c: ['#5a3d22', '#4c3820', '#61441f'][v]!, v: 0.05, top: 0.05, surf: l === 2 ? 'none' : 'leaf' });
  return [heap, part(top, { c: ['#8a5c2c', '#7c5a30', '#96662a'][v]!, v: 0.16, flatUp: true }), ...(under.f.length ? [part(under, { c: '#54391f', v: 0.12, flatUp: true })] : [])];
}
const pick = <T>(list: readonly T[], v: number): T => list[v % list.length]!;
/** Nettles, docks and whatever else comes up where the ground is rich and nobody mows: a row of them, breast high at the wall and lower before it. */
function nettles(v: number, l: Level): Prop {
  const r = mulberry32(12_540 + v), c = crown(), n = l === 2 ? 3 : l ? 9 : 34, long = 1.7;
  for (let i = 0; i < n; i++) {
    const u = ((i + r() * 0.9) / n) * 2 - 1, d = 0.08 + r() * 0.62, h = (0.98 - 0.55 * d) * (1 - 0.45 * u * u) * (0.72 + r() * 0.42), a = r() * 6.283, w = h * (l ? 0.8 : 0.46);
    card(i % 4 === 3 ? 'bough' : 'spire', [u * long * 0.5, -0.05, d], [(r() - 0.5) * 0.34, 1, (r() - 0.3) * 0.34], [Math.sin(a), 0, Math.cos(a)], w, h, i % 3 === 0 ? c.dark : i % 3 === 1 ? c.mid : c.light);
  }
  // Broad leaves low down, before the stalks.
  if (l < 2) for (let i = 0; i < (l ? 2 : 6); i++) { const a = (r() - 0.5) * 1.8, u = (r() - 0.5) * long; card('bigleaf', [u, 0, 0.42 + r() * 0.3], [Math.sin(a), 0.75, Math.cos(a)], [-Math.sin(a), 0.7, -Math.cos(a)], 0.34, 0.46, c.mid); }
  return leaves(c, pick<Leaves>([['#2c4224', '#486630', '#6f8a40'], ['#33462a', '#52693a', '#7d8f4c'], ['#2a3f28', '#416034', '#668244']], v), { round: [0, -0.5, -0.4], sway: soft(0.12) });
}
/** Up a wall that nobody has pointed for thirty years: thick at the foot, in tongues further up, its last runners by themselves. */
function ivy(v: number, l: Level): Prop {
  const r = mulberry32(12_560 + v), c = crown(), out: Prop = [], long = 2.1, tongues = 4 + (v % 2), n = l === 2 ? 8 : l ? 46 : 78, stalks: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.floor(r() * tongues), mid = ((t + 0.5) / tongues - 0.5) * long, high = 0.7 + 1.35 * ((t * 0.618 + v * 0.37) % 1), y = high * r() ** 1.5, wide = 0.40 * (1 - y / high) + 0.07, x = mid + (r() - 0.5) * 2 * wide, s = (l === 2 ? 0.7 : l ? 0.46 : 0.40) * (0.75 + r() * 0.5) * (1 - 0.45 * (y / high)), a = r() * 6.283;
    // Leaves lie on the wall like slates, each a little off it.
    card('clover', [x - Math.sin(a) * s * 0.5, y - Math.cos(a) * s * 0.5, 0.03 + r() * 0.1 * (1 - y / 2.6)], [Math.sin(a), Math.cos(a), (r() - 0.5) * 0.3], [(r() - 0.5) * 0.7, 0.15 + r() * 0.35, 1], s, s, y > high * 0.66 ? c.light : r() < 0.42 ? c.dark : c.mid);
  }
  if (!l) for (let t = 0; t < tongues; t++) { const x = ((t + 0.5) / tongues - 0.5) * long, h = 0.6 + 1.2 * ((t * 0.618 + v * 0.37) % 1); stalks.push(tube([[x, -0.1, 0.04], [x + (r() - 0.5) * 0.3, h * 0.5, 0.03], [x + (r() - 0.5) * 0.4, h, 0.02]], [0.032, 0.02, 0.007], 3)); }
  if (stalks.length) out.push(part(join(...stalks), { c: '#4c3f30', surf: 'none' }));
  return [...out, ...leaves(c, pick<Leaves>([['#22361f', '#385528', '#5c7a36'], ['#263a22', '#43602c', '#72843a'], ['#3a2c1e', '#5a4a26', '#8a5a2c']], v), { round: [0, 0.6, -1.4], sway: soft(0.01) })];
}
/** Hewn stone out of a wall that has come down: grey, sandstone, burnt, red, and what they build with in the ice. `seed % 5` says which. */
const HEWN = [['#908c81', '#67645c'], ['#bb9d70', '#8c714e'], ['#524c4b', '#2d2927'], ['#a0664c', '#724430'], ['#a4c1d3', '#6a8ca4']] as const;
function masonry(v: number, l: Level): Prop {
  const r = mulberry32(12_600 + v), [light, dark] = HEWN[v % 5]!, out: Poly[] = [], n = l === 2 ? 1 : l ? 4 : 8;
  for (let i = 0; i < n; i++) {
    // The first few lie on a heap, the rest where they have rolled to; all of them a hand deep in the ground.
    const w = (0.2 + r() * 0.16) * (i < 3 ? 1.15 : 1), h = w * (0.52 + r() * 0.16), a = i * 2.4 + r(), d = i === 0 ? 0 : i < 3 ? 0.42 : 0.6 + r() * 0.75, flat = i > 2 || i === 0;
    out.push(slab(r, polar(a, d, flat ? h * 0.45 : h * 1.05), [w, h, w * (0.62 + r() * 0.2)], [(r() - 0.5) * (flat ? 0.4 : 0.9), r() * 6.28, (r() - 0.5) * (flat ? 0.4 : 0.9)], -1));
  }
  if (!l) for (let i = 0; i < 7; i++) { const z = 0.05 + r() * 0.07, a = r() * 6.28, m = 0.4 + r() * 1.1; out.push(slab(r, polar(a, m, z * 0.3), [z * 1.3, z * 0.7, z], [r(), r() * 6, r()], -1)); }
  return [part(join(...out), { c: (f) => (f.ny > 0.6 ? light : f.g % 7 === 3 ? light : dark), v: 0.1, top: 0.12, fade: [-0.05, 0.3, 0.62], surf: l === 2 ? 'none' : 'stone' })];
}
/** Beams of a roof that has come down in flames, charcoal and a drift of ash between them. */
function charred(v: number, l: Level): Prop {
  const r = mulberry32(12_580 + v), beams: Poly[] = [], n = l === 2 ? 1 : l ? 3 : 5;
  for (let i = 0; i < n; i++) { const a = i * 1.1 + r() * 1.4, L = 0.7 + r() * 0.75, w = 0.075 + r() * 0.05, m = polar(r() * 6.28, i ? 0.35 : 0, 0.07 + i * 0.05), up = i === n - 1 ? 0.55 : 0.05 + r() * 0.12, p: V3 = add(m, polar(a, -L)), q: V3 = add(m, polar(a, L, up)); beams.push(tube([[p[0], -0.04, p[2]], add(m, [0, up * 0.45, 0]), q], [w, w * 0.92, w * 0.38], l === 2 ? 3 : 4)); }
  const out: Prop = [part({ ...join(...beams), crease: 30 }, { c: (f) => (f.g % 5 === 1 ? '#3b3532' : f.ny > 0.75 ? '#2c2826' : '#1a1716'), v: 0.12, surf: l === 2 ? 'none' : 'timber' })];
  if (!l) { const bits: Poly[] = []; for (let i = 0; i < 9; i++) { const s = 0.05 + r() * 0.08; bits.push(stone(r, polar(r() * 6.28, 0.3 + r() * 1.0, s * 0.3), [s * 1.3, s, s], { detail: 0, cuts: 4 })); } out.push(part(join(...bits), { c: (f) => (f.ny > 0.5 ? '#565050' : '#1d1a1a'), v: 0.1, surf: 'none' })); }
  return out;
}
export const GATHERED = { drift: { variants: 8, build: drift }, leafdrift: { variants: 3, build: leafdrift }, nettles: { variants: 3, build: nettles }, ivy: { variants: 3, build: ivy }, charred: { variants: 3, build: charred }, masonry: { variants: 10, build: masonry } } satisfies Partial<Record<DressKind, WildEntry>>;
