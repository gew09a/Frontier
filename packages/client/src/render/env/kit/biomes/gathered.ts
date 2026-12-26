import { mulberry32 } from '@frontier/shared';
import type { Leaves } from '../trees.ts';
import { slab } from './rocks.ts';
import { add, between, card, cards, crown, join, leaves, loft, part, polar, soft, stone, tube, xf, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import type { DressKind, Level, WildEntry } from './types.ts';

/**
 * What gathers where something stands (continent/skirts.ts says where). Nobody bumps into any of it, so whatever is hard and lies where feet can get is no higher than a
 * shin (LOW_M): only within arm's reach of what it leans on, where nobody walks, it is higher. What it is: drifts in the lee, dead leaves, nettles where no scythe reaches, ivy up a wall,
 * and the beams of a house that has burnt. All of them have their back to what they lean on, at z = 0, and come out of it towards +z.
 */
/** A hollow slope against a wall, long and low, thin at both ends: as wind leaves it. */
function slope(r: () => number, long: number, out: number, high: number, nx: number, nz: number, /** How high it is, as a share, so far out. */ fall: (v: number) => number = (v) => (v < 0.16 ? 0.82 + 1.1 * v : (1 - (v - 0.16) / 0.84) ** 1.7)): Poly {
  const p: number[] = [], f: number[] = [], g: number[] = [], lean = (r() - 0.5) * 0.5, bite = r() * 6;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = (i / nx) * 2 - 1, v = j / nz, end = Math.max(0, 1 - Math.abs(u + lean * (1 - Math.abs(u))) ** 2.2), far = out * (0.72 + 0.28 * end) * (0.96 + 0.07 * Math.sin(u * 5 + bite)), y = high * end * fall(v);
    p.push(u * long * 0.5, j === nz || i === 0 || i === nx ? -0.07 : y * (0.94 + r() * 0.1), -0.12 + v * far);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; f.push(a, c, b, b, c, d); g.push(0, 0); }
  return { p, f, g, crease: 180 };
}
/** Snow, pale sand, red sand, ash. `seed % 4` says which. */
const DRIFTS = [['#dce7f0', 'snow'], ['#d3b27c', 'sand'], ['#ad7450', 'sand'], ['#4a4342', 'sand']] as const;
function drift(v: number, l: Level): Prop {
  const r = mulberry32(12_500 + v), [c, surf] = DRIFTS[v % 4]!, big = v >= 4;
  return [part(slope(r, big ? 4.6 : 3.4, big ? 1.5 : 1.1, big ? 0.40 : 0.26, l === 2 ? 2 : l ? 4 : 9, l === 2 ? 1 : l ? 2 : 5), { c, v: 0.015, top: 0.04, surf: l === 2 ? 'none' : surf })];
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
  const r = mulberry32(12_560 + v), c = crown(), out: Prop = [], long = 2.1, tongues = 4 + (v % 2), n = l === 2 ? 10 : l ? 58 : 72, stalks: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.floor(r() * tongues), mid = ((t + 0.5) / tongues - 0.5) * long, high = 0.7 + 1.35 * ((t * 0.618 + v * 0.37) % 1), y = high * r() ** 1.5, wide = 0.40 * (1 - y / high) + 0.07, x = mid + (r() - 0.5) * 2 * wide, s = (l === 2 ? 0.8 : l ? 0.42 : 0.44) * (0.75 + r() * 0.5) * (1 - 0.4 * (y / high)), a = (r() - 0.5) * 2.6;
    // Sprays of it lie flat on the wall, most of them climbing, each a little off it.
    card('bough', [x - Math.sin(a) * s * 0.4, y - Math.cos(a) * s * 0.4, 0.02 + r() * 0.12 * (1 - y / 2.6)], [Math.sin(a), Math.cos(a), (r() - 0.3) * 0.25], [(r() - 0.5) * 0.7, 0.15 + r() * 0.35, 1], s, s, y > high * 0.66 ? c.light : r() < 0.42 ? c.dark : c.mid);
  }
  if (!l) for (let t = 0; t < tongues; t++) { const x = ((t + 0.5) / tongues - 0.5) * long, h = 0.6 + 1.2 * ((t * 0.618 + v * 0.37) % 1); stalks.push(tube([[x, -0.1, 0.04], [x + (r() - 0.5) * 0.3, h * 0.5, 0.03], [x + (r() - 0.5) * 0.4, h, 0.02]], [0.032, 0.02, 0.007], 3)); }
  if (stalks.length) out.push(part(join(...stalks), { c: '#4c3f30', surf: 'none' }));
  return [...out, ...leaves(c, pick<Leaves>([['#22361f', '#385528', '#5c7a36'], ['#263a22', '#43602c', '#72843a'], ['#3a2c1e', '#5a4a26', '#8a5a2c'], ['#1f2b34', '#364a56', '#587080']], v), { round: [0, 0.6, -1.4], sway: soft(0.01) })];
}
/** Hewn stone out of a wall that has come down: grey, sandstone, burnt, red, and what they build with in the ice. `seed % 5` says which. */
const HEWN = [['#827e74', '#5d5a53'], ['#bb9d70', '#8c714e'], ['#524c4b', '#2d2927'], ['#a0664c', '#724430'], ['#a4c1d3', '#6a8ca4']] as const;
function masonry(v: number, l: Level): Prop {
  const r = mulberry32(12_600 + v), [light, dark] = HEWN[v % 5]!, out: Poly[] = [], n = l === 2 ? 1 : l ? 4 : 8;
  for (let i = 0; i < n; i++) {
    // The first few lie on a heap, the rest where they have rolled to; all of them a hand deep in the ground.
    const w = (0.21 + r() * 0.13) * (i < 3 ? 1.15 : 1), h = 0.085 + r() * 0.04, a = i * 2.4 + r(), d = i === 0 ? 0 : i < 3 ? 0.5 : 0.7 + r() * 0.75;
    out.push(slab(r, polar(a, d, h * 0.55), [w, h, w * (0.62 + r() * 0.2)], [(r() - 0.5) * 0.36, r() * 6.28, (r() - 0.5) * 0.36], -1));
  }
  if (!l) for (let i = 0; i < 7; i++) { const z = 0.05 + r() * 0.07, a = r() * 6.28, m = 0.4 + r() * 1.1; out.push(slab(r, polar(a, m, z * 0.3), [z * 1.3, z * 0.7, z], [r(), r() * 6, r()], -1)); }
  return [part(join(...out), { c: (f) => (f.ny > 0.6 ? light : f.g % 7 === 3 ? light : dark), v: 0.1, top: 0.12, fade: [-0.05, 0.3, 0.62], surf: l === 2 ? 'none' : 'stone' })];
}
/** What lies along the foot of a wall that has come down: earth and mortar with its stones sunk in it, grass and moss come up over both. `seed % 5` as for hewn stone. */
function rubbleheap(v: number, l: Level): Prop {
  const r = mulberry32(12_620 + v), [light, dark] = HEWN[v % 5]!, green = v % 5 !== 2 && v % 5 !== 4, out: Poly[] = [], c = crown(), long = 3.4, deep = 2.2, high = 0.62, n = l === 2 ? 2 : l ? 5 : 12, lie = (u: number, d: number): number => high * (1 - u * u) * (d < 0.2 ? 1 - 2.7 * d : 0.46 * (1 - (d - 0.2) / 0.8) ** 1.2);
  for (let i = 0; i < n; i++) {
    const u = ((i + r() * 0.8) / n) * 2 - 1, d = r() ** 1.3, w = (0.18 + r() * 0.2) * (1.15 - 0.4 * d) * (l === 2 ? 1.6 : 1), y = Math.min(0.24, lie(u, d));
    out.push(slab(r, [u * long * 0.48, y - 0.05, d * deep * 0.86], [w * 1.15, Math.min(0.085, w * (0.4 + r() * 0.2)), w * 0.8], [(r() - 0.5) * 0.26, r() * 6.28, (r() - 0.5) * 0.26], -1));
  }
  const mound = part(slope(r, long, deep, high, l === 2 ? 2 : l ? 4 : 8, l === 2 ? 1 : l ? 3 : 6, (v_) => lie(0, v_) / high), { c: green ? (f) => (f.g % 3 ? '#454d32' : '#4c4536') : between(light, dark, 0.7), v: 0.1, top: 0.08, surf: l === 2 ? 'none' : green ? 'moss' : 'earth' });
  if (green && l < 2) for (let i = 0; i < (l ? 4 : 13); i++) { const u = r() * 1.7 - 0.85, d = r(), a = r() * 6.28, h = 0.3 + r() * 0.34; card(i % 3 ? 'tussock' : 'bough', [u * long * 0.5, lie(u, d) - 0.06, d * deep * 0.8], [(r() - 0.5) * 0.4, 1, (r() - 0.3) * 0.4], [Math.sin(a), 0, Math.cos(a)], h * 1.2, h, i % 2 ? c.mid : c.light); }
  return [mound, part(join(...out), { c: (f) => (f.ny > 0.6 || f.g % 7 === 3 ? light : dark), v: 0.1, top: 0.12, surf: l === 2 ? 'none' : 'stone' }), ...leaves(c, ['#3a4a26', '#5d7036', '#8a9048'], { round: [0, -0.4, 0], sway: soft(0.2) })];
}
/** Roots and runners over whatever lies there, in countries that take everything back. */
function creepers(v: number, l: Level): Prop {
  const r = mulberry32(12_640 + v), c = crown(), stalks: Poly[] = [], n = l === 2 ? 2 : l ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const a = ((i + r() * 0.7) / n - 0.5) * 2.9, L = 1.5 + r() * 1.7, w = (0.075 + r() * 0.055) * (l === 2 ? 1.4 : 1), b = a + (r() - 0.5) * 0.9;
    stalks.push(tube([[Math.sin(a) * 0.1, 0.75 - 0.06 * i, 0.02], polar(a, 0.3, 0.08 + r() * 0.05), add(polar((a + b) / 2, L * 0.6), [0, i % 2 ? 0.1 : -0.03, 0]), polar(b, L, -0.1)], [w, w * 0.85, w * 0.6, 0.03], l === 2 ? 3 : l ? 4 : 5));
    if (l < 2) for (let k = 0; k < (l ? 2 : 6); k++) { const t = 0.15 + r() * 0.8, q = polar(a + (b - a) * t, L * t, 0.05); card('bough', add(q, [(r() - 0.5) * 0.3, 0.02, 0]), [(r() - 0.5) * 1.6, 0.5, (r() - 0.2) * 1.4], [(r() - 0.5) * 0.6, 1, (r() - 0.5) * 0.6], 0.46, 0.46, k % 2 ? c.mid : c.dark); }
  }
  return [part(join(...stalks), { c: ['#5a4934', '#4b4233', '#66543c'][v]!, v: 0.08, top: 0.12, surf: l === 2 ? 'none' : 'bark' }), ...leaves(c, ['#263a20', '#456030', '#6e8a3e'], { round: [0, -0.6, 0] })];
}
/** One tussock of the long grass that stands along ways and where a wood ends: green, ripe, grey, blue. `seed % 4` says which. */
const STRAW: readonly Leaves[] = [['#3c5228', '#63803a', '#a2a856'], ['#7a6632', '#a88f48', '#dcc47e'], ['#6b7060', '#9a9c84', '#cac8ac'], ['#2c3e4c', '#4d687c', '#86a0aa']];
function tussock(v: number, l: Level): Prop {
  const r = mulberry32(12_660 + v), c = crown(), n = l === 2 ? 2 : l ? 5 : 17;
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = i ? 0.1 + r() * 0.36 : 0, h = (0.62 + r() * 0.42) * (1 - d * 0.5) * (l ? 1.1 : 1); card('tussock', polar(a, d, -0.05), [Math.sin(a) * 0.5 * d + (r() - 0.5) * 0.2, 1, Math.cos(a) * 0.5 * d + (r() - 0.5) * 0.2], [Math.sin(a * 1.7), 0, Math.cos(a * 1.7)], h * 0.95, h, i % 3 === 0 ? c.dark : i % 3 === 1 ? c.mid : c.light); }
  return leaves(c, STRAW[v % 4]!, { round: [0, -0.7, 0], sway: soft(0.3) });
}
/** A tree that is waiting for one of the large ones to fall: broad leaves, one that has turned already, a fir, and one that has given up. `seed % 4` says which. */
function sapling(v: number, l: Level): Prop {
  const r = mulberry32(12_680 + v), k = v % 4, c = crown(), stems: Poly[] = [], n = v >= 4 ? 2 : 1, out: Prop = [];
  for (let q = 0; q < n; q++) {
    const at = q ? polar(r() * 6.28, 0.7) : [0, 0, 0] as V3, H = (q ? 1.35 : 2.0) * (0.9 + r() * 0.14), lean = (r() - 0.5) * 0.3;
    stems.push(tube([add(at, [0, -0.1, 0]), add(at, [lean * 0.4, H * 0.5, 0]), add(at, [lean, H * (k === 3 ? 1 : 0.9), 0])], [0.035, 0.024, 0.006], l ? 3 : 4));
    if (k === 3) { if (l < 2) for (let i = 0; i < (l ? 2 : 6); i++) { const y = H * (0.35 + 0.1 * i), a = i * 2.4; stems.push(tube([add(at, [lean * 0.6, y, 0]), add(add(at, [lean * 0.6, y + 0.24, 0]), polar(a, 0.4 - i * 0.04))], [0.014, 0.003], 3)); } continue; }
    const m = l === 2 ? 2 : l ? 6 : 17;
    for (let i = 0; i < m; i++) { const t = i / m, y = H * (k === 2 ? 0.12 + 0.72 * t : 0.36 + 0.44 * t), a = i * 2.4 + r(), w = (k === 2 ? 0.62 * (1 - t * 0.72) : 0.56 * (1 - Math.abs(t - 0.4) * 0.6)) * (l ? 1.4 : 1); card(k === 2 ? 'needles' : 'bough', add(at, [lean * (y / H) + Math.sin(a) * 0.05, y, Math.cos(a) * 0.05]), [Math.sin(a), k === 2 ? 0.1 : 0.75, Math.cos(a)], [(r() - 0.5) * 0.4, 1, (r() - 0.5) * 0.4], w, w * 1.05, t > 0.6 ? c.light : i % 2 ? c.mid : c.dark); }
  }
  out.push(part(join(...stems), { c: k === 3 ? '#6e655a' : '#5b4a38', surf: 'none', sway: soft(0.02) }));
  return [...out, ...leaves(c, ([['#38552a', '#5f8038', '#94a850'], ['#7a4a1e', '#b0702a', '#d8a040'], ['#22382a', '#3c5836', '#647e44'], ['#5a5040', '#7a6c50', '#9a8a64']] as const)[k]!, { round: [0, 0.8, 0], sway: soft(0.05) })];
}
/** A bough the last storm has brought down, as long as two men, its twigs still on it. */
function deadbough(v: number, l: Level): Prop {
  const r = mulberry32(12_700 + v), out: Poly[] = [], L = 3.2 + v * 0.5, bend = (r() - 0.5) * 0.9, on = (t: number): V3 => [Math.sin(t * 2.4) * bend, 0.05 + 0.10 * Math.sin(t * Math.PI), (t - 0.5) * L];
  out.push(tube([on(0), on(0.33), on(0.66), on(1)], [0.15, 0.115, 0.075, 0.015], l === 2 ? 3 : l ? 4 : 6));
  for (let i = 0; i < (l === 2 ? 0 : l ? 3 : 9); i++) { const t = 0.2 + 0.08 * i, a = (i % 2 ? 1 : -1) * (0.7 + r() * 0.5), k = (0.6 + r() * 0.9) * (1 - t * 0.5), p = on(t), up = 0.04 + r() * 0.12, q = add(p, [Math.sin(a) * k, up * k, Math.cos(a) * k]); out.push(tube([p, add(p, [Math.sin(a) * k * 0.5, up * k * 0.7, Math.cos(a) * k * 0.45]), q], [0.05, 0.03, 0.006], l ? 3 : 4)); if (!l) out.push(tube([add(p, [Math.sin(a) * k * 0.5, up * k * 0.7, Math.cos(a) * k * 0.45]), add(q, [0.2, 0.12, -0.2])], [0.02, 0.004], 3)); }
  return [part(join(...out), { c: (f) => (f.ny > 0.45 ? ['#7d7566', '#6b6a4c', '#857864'][v % 3]! : '#4a4036'), v: 0.09, surf: l === 2 ? 'none' : 'bark' })];
}
/** Where an army has cut its wood: a stump, its chips, and what of the tree nobody wanted. */
function stumps(v: number, l: Level): Prop {
  const r = mulberry32(12_720 + v), H = 0.18 + r() * 0.07, w = 0.36 + v * 0.07, out: Prop = [], chips: Poly[] = [];
  out.push(part(loft([{ y: -0.1, r: w * 1.45 }, { y: 0.1, r: w * 1.12 }, { y: H, r: w }], { n: l ? 6 : 11, capTop: false }), { c: '#5c4b39', v: 0.1, surf: l === 2 ? 'none' : 'bark' }), part(loft([{ y: H - 0.02, r: w * 0.98 }, { y: H + 0.05, r: w * 0.8 }], { n: l ? 6 : 11 }), { c: (f) => (f.ny > 0.6 ? '#c8a670' : '#a88452'), v: 0.05, surf: l === 2 ? 'none' : 'timber' }));
  if (!l) { for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = w * 1.5 + r() ** 1.5 * 1.3, z = 0.05 + r() * 0.07; chips.push(slab(r, polar(a, d, 0.025), [z * 1.7, z * 0.3, z], [(r() - 0.5) * 0.7, r() * 6.28, (r() - 0.5) * 0.7], -1)); } out.push(part(join(...chips), { c: (f) => (f.ny > 0.5 ? '#c9a873' : '#8f7046'), v: 0.12, surf: 'none' })); }
  if (l < 2) out.push(part(join(...Array.from({ length: l ? 1 : 3 }, (_, i) => { const a = r() * 6.28, p = polar(a, w * 1.6 + 0.3, 0.08); return tube([p, add(p, polar(a + 1.3 + r(), 0.7 + r() * 0.5, 0.1))], [0.07, 0.03 + i * 0.01], 5); })), { c: '#6a5844', v: 0.08, surf: 'bark' }));
  return out;
}
/** What people leave round a fire: chips of wood, gnawed bones, burnt sticks, a cracked pot. */
function campwaste(v: number, l: Level): Prop {
  const r = mulberry32(12_740 + v), wood: Poly[] = [], bone: Poly[] = [], coal: Poly[] = [], at = (): V3 => polar(r() * 6.28, r() ** 0.7 * 1.5);
  for (let i = 0; i < (l === 2 ? 1 : l ? 4 : 11); i++) { const z = (0.026 + r() * 0.036) * (l ? 1.7 : 1); wood.push(slab(r, add(at(), [0, 0.004, 0]), [z * 2.1, z * 0.35, z * 0.7], [(r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.4], -1)); }
  if (l < 2) for (let i = 0; i < (l ? 1 : 2); i++) { const p = add(at(), [0, 0.005, 0]), a = r() * 6.28; bone.push(tube([p, add(p, polar(a, 0.09, 0.008)), add(p, polar(a, 0.2))], [0.028, 0.013, 0.025], 4)); }
  if (l < 2) for (let i = 0; i < (l ? 1 : 3); i++) { const p = add(at(), [0, 0.01, 0]), a = r() * 6.28; coal.push(tube([p, add(p, polar(a, 0.22 + r() * 0.26, r() * 0.02))], [0.026, 0.012], 4)); }
  return [part(join(...wood), { c: (f) => (f.ny > 0.5 ? '#7a6445' : '#4f3f2c'), v: 0.16, surf: 'none' }), ...(bone.length ? [part(join(...bone), { c: '#9a907a', v: 0.1, surf: 'none' })] : []), ...(coal.length ? [part(join(...coal), { c: '#231f1d', v: 0.1, surf: 'none' })] : [])];
}
/** What leans on the wall of a house, or is piled against it: split wood, a ladder and planks, a barrel and a bucket, a broken wheel. `seed % 4` says which. */
function leaning(v: number, l: Level): Prop {
  const r = mulberry32(12_760 + v), k = v % 4, a: Poly[] = [], b: Poly[] = [], sides = l ? 4 : 6;
  if (k === 0) { const cols = l === 2 ? 2 : l ? 5 : 9, rows = l === 2 ? 1 : l ? 3 : 6, W = 1.9, H = 1.05, w = W / cols / 2, h = H / rows / 2; for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j > rows - 2 ? 2 : 0); i++) { const x = -W / 2 + w * (2 * i + 1 + (j % 2) * 0.5), y = h * (2 * j + 1); (i * 7 + j * 3) % 4 ? a.push(tube([[x, y, 0.02], [x, y, 0.31 + r() * 0.04]], [Math.min(w, h) * 1.04, Math.min(w, h)], l ? 3 : 4)) : b.push(tube([[x, y, 0.02], [x, y, 0.32 + r() * 0.05]], [Math.min(w, h) * 1.04, Math.min(w, h)], l ? 3 : 4)); } }
  else if (k === 1) { for (const x of [-0.24, 0.24]) a.push(tube([[x, 0, 0.42], [x, 2.15, 0.05]], [0.045, 0.036], 4)); if (l < 2) for (let i = 1; i < 7; i++) b.push(tube([[-0.24, i * 0.31, 0.42 - i * 0.053], [0.24, i * 0.31, 0.42 - i * 0.053]], [0.026, 0.026], 3)); for (let i = 0; i < (l === 2 ? 1 : 3); i++) { const x = 0.62 + i * 0.17; a.push(slab(r, [x, 0.92 - i * 0.07, 0.2 + i * 0.03], [0.07, 0.95 - i * 0.07, 0.018], [-0.2, 0, (r() - 0.5) * 0.12], -1)); } }
  else if (k === 2) { a.push(xfz(loft([{ y: 0, r: 0.16 }, { y: 0.17, r: 0.195 }, { y: 0.48, r: 0.195 }, { y: 0.66, r: 0.155 }], { n: sides + 4 }), 0.19)); if (l < 2) { b.push(xfz(loft([{ y: 0, r: 0.12 }, { y: 0.24, r: 0.15 }], { n: sides + 2 }), 0.2, 0.46)); b.push(tube([[-0.55, 0, 0.4], [-0.5, 1.45, 0.05]], [0.024, 0.02], 4)); } }
  else { const R = 0.56, y = R * 0.93, rim: V3[] = Array.from({ length: l ? 7 : 12 }, (_, i) => { const q = (i / (l ? 6 : 11)) * 6.283; return [Math.cos(q) * R, y + Math.sin(q) * R, 0.34 - (y + Math.sin(q) * R) * 0.22]; }); a.push(tube(rim, rim.map(() => 0.045), 4)); if (l < 2) for (let i = 0; i < 5; i++) { const q = i * 1.05 + 0.3; b.push(tube([[0, y, 0.34 - y * 0.22], [Math.cos(q) * R, y + Math.sin(q) * R, 0.34 - (y + Math.sin(q) * R) * 0.22]], [0.03, 0.024], 3)); } b.push(tube([[0.72, 0, 0.4], [0.8, 1.6, 0.05]], [0.026, 0.02], 4)); }
  const paint = (c: readonly [string, string]): Paint => ({ c: (f) => (f.nz > 0.7 && k === 0 ? c[0] : f.g % 5 === 1 ? c[0] : c[1]), v: 0.12, top: 0.06, fade: [0, 0.5, 0.7], surf: l === 2 ? 'none' : 'timber' });
  return [part(join(...a), paint(k === 0 ? ['#b8945f', '#7a6044'] : ['#83705a', '#6a5743'])), ...(b.length ? [part(join(...b), paint(k === 0 ? ['#a27c4a', '#69503a'] : ['#77654f', '#594936']))] : [])];
}
const xfz = (q: Poly, z: number, x = 0): Poly => xf(q, { p: [x, 0, z] });
/** Beams of a roof that has come down in flames, charcoal and a drift of ash between them. */
function charred(v: number, l: Level): Prop {
  const r = mulberry32(12_580 + v), beams: Poly[] = [], n = l === 2 ? 1 : l ? 3 : 5;
  for (let i = 0; i < n; i++) { const a = i * 1.1 + r() * 1.4, L = 0.7 + r() * 0.75, w = 0.075 + r() * 0.05, m = polar(r() * 6.28, i ? 0.35 : 0, 0.045 + i * 0.016), up = i === n - 1 ? 0.13 : 0.02 + r() * 0.08, p: V3 = add(m, polar(a, -L)), q: V3 = add(m, polar(a, L, up)); beams.push(tube([[p[0], -0.04, p[2]], add(m, [0, up * 0.45, 0]), q], [w, w * 0.92, w * 0.38], l === 2 ? 3 : 4)); }
  const out: Prop = [part({ ...join(...beams), crease: 30 }, { c: (f) => (f.g % 5 === 1 ? '#3b3532' : f.ny > 0.75 ? '#2c2826' : '#1a1716'), v: 0.12, surf: l === 2 ? 'none' : 'timber' })];
  if (!l) { const bits: Poly[] = []; for (let i = 0; i < 9; i++) { const s = 0.05 + r() * 0.08; bits.push(stone(r, polar(r() * 6.28, 0.3 + r() * 1.0, s * 0.3), [s * 1.3, s, s], { detail: 0, cuts: 4 })); } out.push(part(join(...bits), { c: (f) => (f.ny > 0.5 ? '#565050' : '#1d1a1a'), v: 0.1, surf: 'none' })); }
  return out;
}
export const GATHERED = { drift: { variants: 8, build: drift }, leafdrift: { variants: 3, build: leafdrift }, nettles: { variants: 3, build: nettles }, ivy: { variants: 4, build: ivy }, charred: { variants: 3, build: charred }, masonry: { variants: 10, build: masonry }, rubbleheap: { variants: 10, build: rubbleheap }, creepers: { variants: 3, build: creepers }, tussock: { variants: 8, build: tussock }, sapling: { variants: 8, build: sapling }, deadbough: { variants: 3, build: deadbough }, stumps: { variants: 3, build: stumps }, campwaste: { variants: 3, build: campwaste }, leaning: { variants: 8, build: leaning } } satisfies Partial<Record<DressKind, WildEntry>>;
