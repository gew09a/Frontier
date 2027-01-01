import { mulberry32 } from '@frontier/shared';
import { vine } from '../curve.ts';
import { BONE } from './bones.ts';
import { caps } from './cover.ts';
import { slab } from './rocks.ts';
import { splinter } from './strange.ts';
import { add, card, cards, join, loft, part, polar, stone, tube, xf, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import type { DressKind, Level, WildEntry } from './types.ts';

/** Small things that lie about: stones, bones, wood, fungi, and what the water leaves behind. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });

/** A handful of stones of one country. `flat` for slabs, `round` for what water has rolled. */
function heap(seed: number, l: Level, paint: Paint, o: { n: number; size: number; kind: 'round' | 'slab' | 'rough'; spread: number }): Prop {
  const r = mulberry32(seed), out: Poly[] = [], n = l === 2 ? 1 : l ? Math.ceil(o.n / 3) : o.n;
  for (let i = 0; i < n; i++) { const z = o.size * (i ? 0.28 + r() * 0.5 : 1), p = i ? polar(i * 2.4 + r(), o.spread * (0.5 + r() * 0.6), z * 0.22) : [0, z * 0.3, 0] as V3; out.push(o.kind === 'slab' ? slab(r, p, [z, z * (0.25 + r() * 0.25), z * (0.6 + r() * 0.3)], [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7], 0) : stone(r, p, [z * 1.1, z * (o.kind === 'round' ? 0.62 : 0.8), z * 0.95], { detail: l || i > 1 ? 0 : 1, cuts: o.kind === 'round' ? 1 : 6, rough: o.kind === 'round' ? 0.05 : 0.09 })); }
  return [part(join(...out), { top: 0.16, v: 0.1, fade: [0, o.size * 0.5, 0.66], ...paint, ...(l === 2 ? { surf: 'none' as const, glow: 0 } : {}) })];
}
const stones = (v: number, l: Level): Prop => heap(12_000 + v, l, { c: (f) => (f.ny > 0.7 ? '#8f8c82' : '#74726c'), surf: 'stone' }, { n: 7, size: 0.42, kind: v === 1 ? 'round' : 'slab', spread: 0.75 });
const mossstones = (v: number, l: Level): Prop => heap(12_010 + v, l, { c: (f) => (f.ny > 0.35 ? (f.g % 3 ? '#5f7c34' : '#7f9444') : '#5c5a50'), surf: v === 1 ? 'stone' : 'moss' }, { n: 6, size: 0.55, kind: 'rough', spread: 0.85 });
const redstones = (v: number, l: Level): Prop => heap(12_020 + v, l, { c: (f) => (f.ny > 0.7 ? '#a0735a' : f.g % 4 === 1 ? '#71412f' : '#85503d'), surf: 'redrock' }, { n: 7, size: 0.4, kind: v === 1 ? 'rough' : 'slab', spread: 0.75 });
const blackstones = (v: number, l: Level): Prop => heap(12_030 + v, l, { c: (f) => (f.ny > 0.7 ? '#5e5858' : '#3a3536'), surf: 'stone' }, { n: 7, size: 0.42, kind: 'rough', spread: 0.75 });
const emberstones = (v: number, l: Level): Prop => heap(12_040 + v, l, { c: (f) => (f.ny > 0.6 ? '#4a4242' : '#322c2d'), surf: 'lava', glow: 0.07 }, { n: 5, size: 0.5, kind: 'rough', spread: 0.8 });
const icechips = (v: number, l: Level): Prop => heap(12_050 + v, l, { c: (f) => (f.ny > 0.6 ? '#d8ecf6' : '#8cc6e0'), surf: 'ice', glow: 0.13 }, { n: 7, size: 0.4, kind: 'slab', spread: 0.75 });
function saltplates(v: number, l: Level): Prop {
  const r = mulberry32(12_060 + v), out: Poly[] = [];
  // Pushed up where two plates of the crust met.
  for (let i = 0; i < (l === 2 ? 1 : l ? 3 : 7); i++) { const x = (i - 3) * 0.34; out.push(slab(r, [x, 0.08, (r() - 0.5) * 0.3], [0.3 + r() * 0.14, 0.035, 0.36], [(i % 2 ? 1 : -1) * (0.3 + r() * 0.5), r() * 0.8, (r() - 0.5) * 0.3], 0)); }
  return [part(join(...out), { c: (f) => (f.ny < 0 ? '#c4a898' : '#efe8dc'), v: 0.05, top: 0.1, surf: l === 2 ? 'none' : 'salt' })];
}
const BUD: readonly (readonly [string, string])[] = [['#8a6cd8', '#d8c4ff'], ['#3aaeb0', '#c4f4ee'], ['#d08a3c', '#ffe4ac']];
function crystalbuds(v: number, l: Level): Prop {
  const r = mulberry32(12_070 + v), out: Poly[] = [], [a1, b1] = BUD[v]!;
  for (let i = 0; i < (l === 2 ? 2 : l ? 3 : 8); i++) { const a = i * 2.4 + r(), d = i ? 0.1 + r() * 0.3 : 0, H = i ? 0.22 + r() * 0.4 : 0.85; out.push(splinter(H, H * 0.14 + 0.02, polar(a, d), [Math.cos(a) * (0.2 + d), 0, -Math.sin(a) * (0.2 + d)], 5)); }
  return [part({ ...join(...out), crease: 18 }, { c: (f) => (f.ny > 0.25 ? b1 : a1), v: 0.12, glow: 0.27, surf: l === 2 ? 'none' : 'ice' })];
}

function twigs(v: number, l: Level): Prop {
  const r = mulberry32(12_080 + v), out: Poly[] = [];
  for (let i = 0; i < (l === 2 ? 1 : l ? 2 : 5); i++) { const a = r() * 6.28, L = 0.55 + r() * 0.75, p = polar(r() * 6.28, r() * 0.4, 0.05), e = add(p, polar(a, L, 0.03 + r() * 0.1)), m = add(p, polar(a + 0.25, L * 0.5, 0.06)); out.push(tube([p, m, e], [0.05, 0.035, 0.01], l ? 3 : 5)); if (!l) out.push(tube([m, add(m, polar(a + 0.9, L * 0.35, 0.12))], [0.024, 0.005], 3)); }
  return [part(join(...out), { c: ['#5a4634', '#6e5c48', '#473a30'][v]!, v: 0.1, top: 0.2, surf: 'bark' })];
}
/** Bleached, smooth, and from somewhere else. */
function driftwood(v: number, l: Level): Prop {
  const r = mulberry32(12_090 + v), L = 1.5 + v * 0.3, p: V3[] = [[-L * 0.6, 0.1, 0], [-L * 0.15, 0.2, 0.1], [L * 0.3, 0.15, -0.05], [L * 0.7, 0.36, 0.12]], out: Poly[] = [l ? tube(p, [0.16, 0.14, 0.1, 0.02], 4) : vine(p, [0.18, 0.15, 0.11, 0.02], 7, 3)];
  if (l !== 2) for (let i = 0; i < 3; i++) { const s = p[i]!, a = r() * 6.28; out.push(tube([s, add(s, polar(a, 0.28, 0.2)), add(s, polar(a + 0.4, 0.5, 0.42 + r() * 0.2))], [0.075, 0.05, 0.01], l ? 3 : 5)); }
  return [part(join(...out), { c: (f) => (f.g % 6 === 1 ? '#8d8272' : '#b0a694'), v: 0.07, top: 0.16, fade: [0, 0.3, 0.7], surf: l === 2 ? 'none' : 'timber' })];
}
function bones(v: number, l: Level): Prop {
  const r = mulberry32(12_100 + v), out: Poly[] = [], small = (p: V3, a: number, L: number): void => { const e = add(p, polar(a, L, 0.02)); out.push(tube([p, add(p, polar(a, L * 0.5, 0.05)), e], [0.045, 0.03, 0.045], l ? 3 : 5)); if (!l) out.push(stone(r, p, [0.07, 0.05, 0.06], { detail: 0, cuts: 0 }), stone(r, e, [0.065, 0.05, 0.06], { detail: 0, cuts: 0 })); };
  if (v === 0) { for (let i = 0; i < (l === 2 ? 1 : 4); i++) small(polar(r() * 6.28, r() * 0.5, 0.06), r() * 6.28, 0.45 + r() * 0.35); } else {
    // A flank of something that lay down here: spine and ribs.
    const n = l === 2 ? 2 : l ? 4 : 7, k = v === 1 ? 1 : 0.7;
    out.push(tube([[-0.9 * k, 0.12, 0], [0, 0.22 * k, 0.05], [0.9 * k, 0.1, 0]], [0.05, 0.075, 0.05], l ? 3 : 5));
    for (let i = 0; i < n; i++) { const x = (-0.65 + (1.3 * i) / Math.max(1, n - 1)) * k, h = k * (0.75 - Math.abs(x) * 0.35); out.push((l ? tube : (p: V3[], w: number[], s: number) => vine(p, w, s, 2))([[x, 0.18, 0], [x + 0.05, h * 0.85, 0.22 * k], [x + 0.08, h * 0.75, 0.55 * k], [x + 0.05, h * 0.2, 0.78 * k]], [0.04, 0.036, 0.03, 0.01], l ? 3 : 4)); }
  }
  return [part(join(...out), BONE(l, 0.4))];
}
/** Something with horns. It lies where the vultures left it, looking along +z. */
function skull(v: number, l: Level): Prop {
  const r = mulberry32(12_110 + v), out: Poly[] = [xf(loft([{ y: -0.26, rx: 0.13, rz: 0.12 }, { y: -0.08, rx: 0.2, rz: 0.17 }, { y: 0.12, rx: 0.15, rz: 0.14 }, { y: 0.42, rx: 0.09, rz: 0.085, z: -0.03 }, { y: 0.52, rx: 0.06, rz: 0.05, z: -0.04 }], { n: l === 2 ? 5 : l ? 6 : 10 }), { r: [Math.PI / 2 + 0.12, 0, 0], p: [0, 0.19, 0] })];
  for (const s of [-1, 1]) { const p: V3[] = v === 1 ? [[s * 0.14, 0.3, -0.12], [s * 0.34, 0.5, -0.3], [s * 0.42, 0.34, -0.48], [s * 0.5, 0.14, -0.28]] : v === 0 ? [[s * 0.16, 0.28, -0.1], [s * 0.5, 0.3, -0.12], [s * 0.72, 0.48, -0.06], [s * 0.74, 0.7, 0.02]] : [[s * 0.1, 0.32, -0.16], [s * 0.2, 0.62, -0.32], [s * 0.34, 0.92, -0.36], [s * 0.3, 1.22, -0.26]]; out.push(l ? tube(p, [0.055, 0.045, 0.03, 0.005], 3) : vine(p, [0.06, 0.05, 0.032, 0.004], 6, 3)); if (v === 2 && !l) for (const [y, z] of [[0.62, -0.32], [0.92, -0.36]] as const) out.push(tube([[s * (0.2 + (y - 0.62) * 0.4), y, z], [s * (0.36 + (y - 0.62) * 0.3), y + 0.16, z + 0.24]], [0.028, 0.004], 4)); }
  const out2: Prop = [part(join(...out), { ...BONE(l, 0.3), c: (f) => (f.y > 0.34 && Math.abs(f.x) > 0.2 ? '#7c6a52' : f.y < 0.08 ? '#94805e' : '#d8ccae') })];
  if (!l) out2.push(part(join(...[-1, 1].map((s) => stone(r, [s * 0.15, 0.24, 0.06], [0.045, 0.055, 0.075], { detail: 0, cuts: 0 }))), { c: '#2e251e', v: 0, surf: 'none' }));
  return out2;
}

const mushrooms = (v: number, l: Level): Prop => (l === 2 ? caps(13_000 + v, 1, 0.3, 0.2, ['#a8402c', '#b88a54', '#c8b08a'][v]!, '#d8ccb0', 0, 4) : caps(13_000 + v, l ? 2 : 6, [0.32, 0.24, 0.42][v]!, [0.15, 0.17, 0.12][v]!, ['#a8402c', '#b88a54', '#c8b08a'][v]!, '#d8ccb0', 0, l ? 5 : 9));
const gloomshrooms = (v: number, l: Level): Prop => { const c = ['#5fe0e4', '#a88af6', '#6ac0f8'][v]!; return l === 2 ? caps(13_010 + v, 1, 0.45, 0.24, c, '#7a86a4', 0.75, 4) : caps(13_010 + v, l ? 3 : 8, [0.5, 0.34, 0.7][v]!, [0.17, 0.22, 0.13][v]!, c, '#7a86a4', 0.75, l ? 5 : 8); };
/** It is not a plant. It is not quite an animal either. */
function pustules(v: number, l: Level): Prop {
  const r = mulberry32(12_120 + v), out: Poly[] = [], eyes: Poly[] = [];
  for (let i = 0; i < (l === 2 ? 1 : l ? 3 : 9); i++) { const a = i * 2.4 + r(), z = i ? 0.1 + r() * 0.16 : 0.34, p = polar(a, i ? 0.26 + r() * 0.42 : 0, 0), n = l ? 5 : 9; out.push(xf(loft([{ y: -0.08, r: z * 1.15 }, { y: z * 0.35, r: z }, { y: z * 0.95, r: z * 0.66 }, { y: z * 1.1, r: z * 0.4 }], { n, capTop: false }), { p })); eyes.push(xf(loft([{ y: z * 1.04, r: z * 0.44 }, { y: z * (i % 3 ? 1.22 : 1.0), r: z * 0.2 }], { n }), { p })); }
  return [part(join(...out), { c: (f) => (f.y < 0.1 ? '#6a4038' : f.g % 3 ? '#a05a40' : '#8a4a44'), v: 0.1, top: 0.1, surf: l === 2 ? 'none' : 'moss' }), part(join(...eyes), { c: '#d8c040', v: 0.12, glow: 0.45, surf: 'none' })];
}

/** Rafts of pads, one in three with a flower. y = 0 is the surface of the water. */
function lilypads(v: number, l: Level): Prop {
  const r = mulberry32(12_130 + v), pads: Poly[] = [], petals: Poly[] = [], n = l === 2 ? 2 : l ? 4 : 7;
  for (let i = 0; i < n; i++) { const q = 0.3 + r() * 0.24, p = polar(i * 2.4 + v, i ? 0.35 + 0.16 * i : 0), m = l ? 6 : 10, turn = r() * 6, pp: number[] = [p[0], 0.035, p[2]], f: number[] = [], g: number[] = []; for (let k = 0; k <= m; k++) { const a = turn + 0.25 + (k / m) * 5.78; pp.push(p[0] + Math.sin(a) * q, 0.045 + (k % 3 ? 0 : 0.018), p[2] + Math.cos(a) * q); } for (let k = 1; k <= m; k++) { f.push(0, k, k + 1); g.push(k % 3); } pads.push({ p: pp, f, g }); if (!l && i % 3 === v % 3) for (const [c, lean, h] of [[7, 0.95, 0.26], [5, 0.45, 0.24]] as const) for (let k = 0; k < c; k++) petals.push(xf(loft([{ y: 0, r: 0.018 }, { y: h * 0.5, rx: 0.06, rz: 0.016 }, { y: h, r: 0.004 }], { n: 4, capTop: false, capBot: false }), { r: [lean, (k / c) * 6.283 + lean, 0], p: [p[0], 0.05, p[2]] })); }
  return [part(join(...pads), { c: (f) => (f.g % 3 ? '#3f6034' : '#64803c'), v: 0.1, top: 0.08, surf: 'none' }), ...(petals.length ? [part(join(...petals), { c: ['#eedce4', '#f4ecc4', '#e4a4c4'][v]!, v: 0.04, surf: 'none' as const })] : [])];
}
/** Papyrus: green fireworks on sticks. */
function papyrus(v: number, l: Level): Prop {
  const r = mulberry32(12_140 + v), stems: Poly[] = [], heads = cards(), sway = (_x: number, y: number): number => Math.max(0, y) * 0.045;
  for (let i = 0; i < (l === 2 ? 2 : l ? 4 : 9); i++) { const p = polar(i * 2.4, 0.42 * Math.sqrt(i / 9)), H = 1.5 + r() * 0.8, e: V3 = [p[0] * 1.9 + (r() - 0.5) * 0.3, H, p[2] * 1.9 + (r() - 0.5) * 0.3]; stems.push(tube([add(p, [0, -0.3, 0]), e], [0.024, 0.015], 3)); for (let k = 0; k < (l ? 1 : 3); k++) card('tussock', add(e, [0, -0.05, 0]), [(r() - 0.5) * 0.5, 1, (r() - 0.5) * 0.5], polar(k * 1.05 + r(), 1), 0.95, 0.55, heads); }
  return [part(join(...stems), { c: '#5e7a34', v: 0.1, surf: 'none', sway }), part(heads, { c: '#86a044', v: 0.14, top: 0, flatUp: true, sway })];
}
/** Knees of the swamp cypress: nobody knows what it needs them for. */
function knees(v: number, l: Level): Prop {
  const r = mulberry32(12_150 + v), out: Poly[] = [];
  for (let i = 0; i < (l === 2 ? 2 : l ? 3 : 7); i++) { const H = 0.3 + r() * 0.75, q = 0.1 + H * 0.12, k = (r() - 0.5) * 0.15; out.push(xf(loft([{ y: -0.4, r: q * 1.7 }, { y: 0.02, r: q * 1.3 }, { y: H * 0.5, r: q * 0.85, x: k }, { y: H * 0.88, r: q * 0.62, x: k }, { y: H, r: q * 0.25, x: k }], { n: l ? 4 : 7, phase: r() * 6 }), { p: polar(i * 2.4 + v, i ? 0.25 + r() * 0.6 : 0) })); }
  return [part(join(...out), { c: (f) => (f.y < 0.16 ? '#3c3626' : f.ny > 0.5 ? '#8a7258' : '#6a5c4a'), v: 0.08, surf: l === 2 ? 'none' : 'bark' })];
}
/** Breathing roots of the mangroves: a bed of nails, dark with mud. */
function breathers(v: number, l: Level): Prop {
  const r = mulberry32(12_160 + v), out: Poly[] = [];
  for (let i = 0; i < (l === 2 ? 3 : l ? 7 : 20); i++) { const p = polar(i * 2.39996, 0.95 * Math.sqrt(i / 20)), H = 0.14 + r() * 0.28; out.push(tube([add(p, [0, -0.1, 0]), add(p, [(r() - 0.5) * 0.08, H, (r() - 0.5) * 0.08])], [0.024, 0.009], 3)); }
  return [part(join(...out), { c: (f) => (f.g % 5 === 1 ? '#6a5c48' : '#4a4234'), v: 0.12, surf: 'none' })];
}
function seaweed(v: number, l: Level): Prop {
  const r = mulberry32(12_170 + v), c = cards();
  // Thrown down by the last tide, and drying.
  for (let i = 0; i < (l ? 1 : 3); i++) { const a = r() * 6.28, z = 0.8 + r() * 0.4; card('kelp', polar(a + 3.14, z * 0.4, 0.03 + i * 0.02), [Math.sin(a), 0.02, Math.cos(a)], [0, 1, 0], z * 0.85, z, c); }
  return [part(c, { c: ['#4c4a24', '#6a5430', '#3e5a34'][v]!, v: 0.14, top: 0, flatUp: true })];
}
/** Weed the sea has thrown together on the flats: a low heap as high as a knee, straps hanging down over it and trailing off one way, as the water went. */
function wrack(v: number, l: Level): Prop {
  const r = mulberry32(12_175 + v), long = 0.62 + v * 0.14, high = 0.24 + r() * 0.1, out: Poly[] = [stone(r, [0, high * 0.18, 0], [long, high, long * 0.62], { detail: l ? 0 : 1 })], run = r() * 0.8;
  if (l < 2) for (let i = 0; i < (l ? 5 : 15); i++) {
    const a = i * 2.39996 + r() * 0.5, up = polar(a, 0.1 + r() * 0.16, high * (0.95 + r() * 0.25)), far = long * (0.95 + r() * 0.5) + (Math.cos(a - run) > 0.4 ? 0.35 + r() * 0.35 : 0), b = a + (r() - 0.5) * 0.7;
    out.push(tube([up, polar((a + b) / 2, far * 0.52, high * (0.62 + r() * 0.2)), polar(b, far * 0.82, 0.07 + r() * 0.03), polar(b + (r() - 0.5) * 0.6, far, 0.015)], [0.035, 0.055, 0.05, 0.012], l ? 3 : 4, 0.5));
  }
  const [dark, mid, pale] = [['#2b2a18', '#454122', '#665a2c'], ['#33261a', '#523c22', '#74562e'], ['#26301c', '#3c4a26', '#5c6430']][v]!;
  return [part(join(...out), { c: (f) => (f.ny < 0.15 ? dark! : f.g % 4 === 1 ? pale! : mid!), v: 0.16, top: 0.12, fade: [0, high, 0.55], surf: l === 2 ? 'none' : 'leather' })];
}
/** A forest, seen by a fish. */
function kelp(v: number, l: Level): Prop {
  const r = mulberry32(12_180 + v), c = cards();
  for (let i = 0; i < (l === 2 ? 1 : l ? 2 : 4); i++) { const p = polar(i * 1.8 + v, i * 0.22, -0.1), z = 2.6 + r() * 1.8; card('kelp', p, [(r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3], polar(i * 0.8 + r(), 1), z * 0.5, z, c); }
  return [part(c, { c: ['#5c6a2c', '#7a7034', '#46643c'][v]!, v: 0.14, top: 0, flatUp: true, fade: [0, 2.4, 0.55], sway: (_x, y) => Math.max(0, y) * 0.16 })];
}
/** Scallops, whelks, a starfish. */
function shells(v: number, l: Level): Prop {
  const r = mulberry32(12_190 + v), whorl: Poly[] = [], star: Poly[] = [], n = l === 2 ? 1 : l ? 2 : 5;
  for (let i = 0; i < n; i++) { const p = polar(i * 2.4 + r(), i ? 0.12 + r() * 0.4 : 0, 0.02), z = 0.07 + r() * 0.07, a = r() * 6.28; if (i % 2 === v % 2) whorl.push(xf(loft([{ y: 0, r: z * 0.35 }, { y: z * 0.5, r: z * 0.8 }, { y: z * 1.2, r: z * 0.5 }, { y: z * 1.7, r: z * 0.24 }, { y: z * 2.1, r: 0.004 }], { n: l ? 4 : 7 }), { p, r: [1.3, a, 0] })); else { const ribs = l ? 5 : 8, pp: number[] = [0, 0.015, -z * 0.9], f: number[] = [], g: number[] = []; for (let k = 0; k <= ribs; k++) { const b = -1.25 + (2.5 * k) / ribs; pp.push(Math.sin(b) * z * 1.5, k % 2 ? 0.05 : 0.02, Math.cos(b) * z * 1.5 - z * 0.9); } for (let k = 1; k <= ribs; k++) { f.push(0, k, k + 1); g.push(k); } whorl.push(xf({ p: pp, f, g }, { p, r: [0, a, 0] })); } }
  if (!l && v !== 1) for (let k = 0; k < 5; k++) { const a = k * 1.2566 + v; star.push(tube([[0.42, 0.03, 0.2], add([0.42, 0.045, 0.2], polar(a, 0.1)), add([0.42, 0.015, 0.2], polar(a, 0.2))], [0.045, 0.034, 0.006], 4, 0.55)); }
  return [part(join(...whorl), { c: (f) => (f.g % 3 === 0 ? '#e8d4c0' : f.g % 3 === 1 ? '#d8a890' : '#f0e8dc'), v: 0.08, surf: 'none' }), ...(star.length ? [part(join(...star), { c: v ? '#8a5a9c' : '#d8683c', v: 0.1, surf: 'none' as const })] : [])];
}
/** A crack with light in it, and at most one lick of flame: a row of them would be candles. */
function firecrack(v: number, l: Level): Prop {
  const r = mulberry32(12_200 + v), n = l ? 3 : 7, L = 1.5 + v * 0.3, lips: Poly[] = [], glow: Poly = { p: [], f: [], g: [] }, tongues: Poly[] = [], mid: V3[] = Array.from({ length: n + 1 }, (_, i) => [(i / n - 0.5) * L * 2, 0.035, (r() - 0.5) * 0.4]);
  mid.forEach((p, i) => { const w = 0.16 * Math.sin((i / n) * Math.PI) + 0.01; glow.p.push(p[0], p[1], p[2] - w, p[0], p[1], p[2] + w); if (i < n) { glow.f.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); glow.g.push(i, i); } if (!l && i && i < n) for (const s of [-1, 1]) lips.push(stone(r, [p[0], 0.02, p[2] + s * (w + 0.12)], [0.24, 0.12 + r() * 0.08, 0.13], { detail: 0 })); if (!l && i === 3 && v !== 1) tongues.push(xf(loft([{ y: 0, r: 0.07 }, { y: 0.16, r: 0.085 }, { y: 0.38, r: 0.045 }, { y: 0.62 + r() * 0.3, r: 0.004 }], { n: 5, capBot: false }), { p })); });
  return [part(glow, { c: (f) => (f.g % 2 ? '#e8702a' : '#c8451a'), glow: 0.8, v: 0.05, surf: 'none', flatUp: true }), ...(lips.length ? [part(join(...lips), { c: '#332c2c', v: 0.1, top: 0.14, surf: 'stone' as const })] : []), ...(tongues.length ? [part(join(...tongues), { c: (f) => (f.y > 0.3 ? '#ff8a2a' : '#ffc860'), glow: 0.9, v: 0.05, surf: 'none' as const, sway: (_x: number, y: number) => 10 + Math.max(0, y) * 0.11 })] : [])];
}
export const SMALL = {
  stones: three(stones), mossstones: three(mossstones), redstones: three(redstones), blackstones: three(blackstones), emberstones: three(emberstones), icechips: three(icechips), saltplates: three(saltplates), crystalbuds: three(crystalbuds),
  twigs: three(twigs), driftwood: three(driftwood), bones: three(bones), skull: three(skull), mushrooms: three(mushrooms), gloomshrooms: three(gloomshrooms), pustules: three(pustules),
  lilypads: three(lilypads), papyrus: three(papyrus), knees: three(knees), breathers: three(breathers), seaweed: three(seaweed), wrack: three(wrack), kelp: three(kelp), shells: three(shells), firecrack: three(firecrack),
} satisfies Partial<Record<DressKind, WildEntry>>;
