import { mulberry32, type Rng } from '@frontier/shared';
import { crate, isFine, weathered, type Cut } from '../../../materials/geo/index.ts';
import { TAU, add, bole, card, cards, evenly, join, loft, mix, part, polar, rock, smooth, stone, tube, unit, xf, type Girth, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import type { Level, WildEntry } from './types.ts';

/** Stone of every country. Frost splits it, wind rounds it, water eats its foot; none of it is a ball. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });

const SKINS = [crate([-1, 0, 1]), crate([-1, -0.55, 0.55, 1]), crate([-1, -0.72, 0, 0.72, 1]), crate([-1, 1])], SIDES: readonly Cut[] = ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as V3[]).map((n) => ({ n, d: 1 }));
/** A slab standing or lying: a box whose corners have been knocked off, each by another blow, and a thousand winters over all of it. */
export function slab(r: Rng, at: V3, s: V3, tilt: V3, detail = 1): Poly {
  let seed = 0; for (let i = 10 * 4 ** detail + 2; i > 0; i--) seed = (seed * 0.37 + r()) % 1;
  const cut = Array.from({ length: 5 }, (): Cut => ({ n: unit([r() * 2 - 1, r() * 1.6 - 0.5, r() * 2 - 1]), d: 0.86 + r() * 0.3 }));
  return xf(weathered(SKINS[isFine() ? (Math.max(...s) > 0.3 ? 2 : 1) : detail < 0 ? 3 : detail]!, [...SIDES, ...cut], 0, 0.028, () => (seed = (seed * 9301.7 + 0.4929) % 1)), { s, r: tilt, p: at });
}
/** Wet and dark at the foot, pale where the sky falls on it, lichen in between. */
const weather = (dark: string, light: string, moss: string | null, mossFrom = 0.72): Paint['c'] => (f) => (moss && f.ny > mossFrom && f.g % 3 ? moss : f.ny > 0.3 || f.g % 7 === 2 ? light : dark);

/** Shattered by frost: plates standing on edge, all leaning the way the mountain pushed them. */
export function crag(v: number, l: Level): Prop {
  const r = mulberry32(8000 + v * 17), n = l ? 3 : 7, tall = mulberry32(v + 77), lean = 0.2 + v * 0.12, yaw = v * 1.1, list: Poly[] = [], rubble: Poly[] = [];
  for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1) - 0.5, H = [5.4, 4.6, 3.9][v]! * (1 - Math.abs(t) * 1.05) * (Math.abs(t) < 0.01 ? 1 : 0.7 + tall() * 0.35), w = 1.25 * (1 - Math.abs(t) * 0.5); list.push(slab(r, [Math.cos(yaw) * t * 2.5, H * 0.42, -Math.sin(yaw) * t * 2.5], [l === 2 ? 0.9 : 0.42 + r() * 0.2, H * 0.55, w], [0, yaw + (r() - 0.5) * 0.24, -lean + (r() - 0.5) * 0.14], l === 2 ? -1 : 1)); }
  if (!l) for (let i = 0; i < 6; i++) { const a = r() * 6.28, z = 0.22 + r() * 0.4; rubble.push(slab(r, polar(a, 1.4 + r() * 0.75, z * 0.3), [z, z * 0.5, z * 0.8], [r() * 0.5, r() * 6, r() * 0.5], 0)); }
  return [part(join(...list, ...rubble), { c: weather('#66686c', '#85868a', '#7d7d5c', 0.8), v: 0.09, top: 0.18, fade: [0, 1.4, 0.68], surf: 'stone' })];
}

/** What a field throws up: a block the frost has split, most of it still down there, and the pieces that came off it. */
export function fieldstone(v: number, l: Level): Prop {
  const r = mulberry32(8060 + v * 13), out: Poly[] = [], d = l ? 0 : 1;
  if (v === 0) { out.push(slab(r, [0, 0.55, 0], [1.3, 1.0, 0.92], [0.16, 0.4, -0.34], d)); if (l < 2) out.push(slab(r, [1.0, 0.18, 0.62], [0.62, 0.42, 0.5], [-0.3, 1.3, 0.5], d)); }
  else if (v === 1) out.push(slab(r, [-0.58, 0.72, 0.05], [0.56, 1.12, 0.98], [0.06, 0.16, 0.24], d), slab(r, [0.62, 0.42, -0.08], [0.5, 0.8, 0.86], [-0.05, -0.1, -0.42], d));
  else { out.push(slab(r, [0, 0.22, 0], [1.35, 0.52, 1.05], [0.05, 0.7, 0.07], d)); out.push(slab(r, [-0.22, 0.86, 0.1], [0.92, 0.36, 0.76], [-0.12, 1.5, 0.16], d)); }
  if (!l) for (let i = 0; i < 4; i++) { const z = 0.16 + r() * 0.24; out.push(slab(r, polar(r() * 6.28, 1.25 + r() * 0.55, z * 0.25), [z, z * 0.5, z * 0.8], [r() * 0.6, r() * 6, r() * 0.6], 0)); }
  return [part(join(...out), { c: weather('#6d6a62', '#8f8b7f', '#6c7242', 0.8), v: 0.08, top: 0.18, fade: [0, 0.9, 0.62], surf: 'stone' })];
}

/** Granite pillows, stacked by nobody. */
export function tor(v: number, l: Level): Prop {
  const r = mulberry32(8100 + v * 19), out: Poly[] = [], stacks = l === 2 ? 1 : 2 + (v === 1 ? 1 : 0);
  for (let k = 0; k < stacks; k++) {
    const p = k ? polar(k * 2.6 + v, 1.45) : [0, 0, 0] as V3, m = k ? 2 : l === 2 ? 2 : 4 - (v === 2 ? 1 : 0), fat = l === 2 ? 1.75 : 1; let y = -0.25;
    for (let i = 0; i < m; i++) { const w = (k ? 1.2 : 2.15) * (1 - i * 0.2) * (0.85 + r() * 0.3), h = (k ? 0.62 : 0.76) * fat * (0.8 + r() * 0.4); out.push(xf(loft([{ y: 0, rx: w * 0.72, rz: w * 0.6, sq: 0.3 }, { y: h * 0.35, rx: w, rz: w * 0.84, sq: 0.34 }, { y: h * 1.1, rx: w * 1.02, rz: w * 0.86, sq: 0.34 }, { y: h * 1.6, rx: w * 0.8, rz: w * 0.66, sq: 0.25 }, { y: h * 1.76, rx: w * 0.4, rz: w * 0.34 }], { n: l === 2 ? 5 : l ? 7 : 14 }), { p: [p[0] + (r() - 0.5) * 0.9 * Math.min(1, i), y, p[2] + (r() - 0.5) * 0.9 * Math.min(1, i)], r: [(r() - 0.5) * 0.26, r() * 6, (r() - 0.5) * 0.26] })); y += h * 1.62; }
  }
  if (!l) for (let i = 0; i < 4; i++) { const z = 0.3 + r() * 0.35; out.push(stone(r, polar(i * 1.7 + r(), 2.0 + r() * 0.5, z * 0.3), [z, z * 0.7, z * 0.9])); }
  return [part(join(...out), { c: weather('#7e7970', '#9c968a', '#8a8a56', 0.86), v: 0.08, top: 0.18, fade: [0, 1.6, 0.66], surf: 'stone' })];
}

/** Set up on end by people nobody remembers. One is holed, and there are stories about that. */
export function menhir(v: number, l: Level): Prop {
  const r = mulberry32(8200 + v * 23), H = [4.7, 4.1, 3.2][v]!, paint: Paint = { c: (f) => (f.y < 0.9 && f.g % 3 ? '#5e6a3c' : f.g % 6 === 1 ? '#8d887c' : f.ny > 0.5 ? '#8a8a5c' : '#716c62'), v: 0.07, top: 0.16, fade: [0, 1.6, 0.66], surf: 'stone' };
  if (v === 2) {
    // The holed stone: a ring as thick as an arm is long, one can crawl through it.
    const n = l === 2 ? 6 : l ? 9 : 16, ring: Poly = { p: [], f: [], g: [], crease: 50 }, m = 4; let g = 0;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, out = 1.12 + 0.12 * Math.sin(i * 2.3) + (Math.cos(a) < -0.5 ? 0.5 : 0); for (const [q, z] of [[0.46, 0.2], [out, 0.27], [out, -0.27], [0.46, -0.2]] as const) ring.p.push(Math.sin(a) * q, 1.55 + Math.cos(a) * q, z); }
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + ((k + 1) % m), c = ((i + 1) % n) * m + k, d = ((i + 1) % n) * m + ((k + 1) % m); ring.f.push(a, d, b, a, c, d); ring.g.push(g, g); g++; }
    return [part(ring, paint)];
  }
  const main = xf(loft([{ y: -0.6, rx: 0.8, rz: 0.46, sq: 0.6 }, { y: H * 0.12, rx: 0.78, rz: 0.44, sq: 0.6 }, { y: H * 0.45, rx: 0.7, rz: 0.4, sq: 0.55, x: 0.05 }, { y: H * 0.8, rx: 0.58, rz: 0.34, sq: 0.5, x: 0.1 }, { y: H * 0.97, rx: 0.36, rz: 0.24, sq: 0.4, x: v ? 0.24 : 0.02 }, { y: H, rx: 0.16, rz: 0.12, x: v ? 0.3 : 0.04 }], { n: l === 2 ? 4 : l ? 6 : 10 }), { r: [0.03, 0, (v ? -1 : 1) * 0.055] }), out: Prop = [part(main, paint)];
  if (!l) {
    // A spiral, cut in and almost gone.
    const line: V3[] = Array.from({ length: 22 }, (_, i) => { const a = i * 0.72, q = 0.05 + i * 0.0155; return [Math.sin(a) * q + 0.06, H * 0.56 + Math.cos(a) * q, 0.43 - 0.03 * (H * 0.56 / H)]; });
    out.push(part(tube(line, [0.026], 3, 0.5), { c: '#3f3b36', v: 0, surf: 'none' }), part(join(...[0, 1, 2].map((i) => stone(r, polar(i * 2.2 + 0.5, 0.75, 0.05), [0.26, 0.2, 0.22], { detail: 0 }))), { c: '#7b766b', v: 0.1, surf: 'stone' }));
  }
  return out;
}

/** What the winter has done to a boulder: half of it is somewhere under there. */
export function snowrock(v: number, l: Level): Prop {
  const r = mulberry32(8300 + v * 29), s: V3 = [1.75, 1.35, 1.5], main = stone(r, [0, 0.8, 0], s, { detail: l === 2 ? 0 : l ? 1 : 2, cuts: 8, yaw: v }), out: Prop = [part(l ? main : join(main, stone(r, [1.2, 0.3, 0.9], [0.8, 0.62, 0.7])), { c: (f) => (f.ny > 0.5 ? '#e2eaf2' : f.g % 7 === 2 ? '#7d8590' : '#5e6570'), v: 0.07, top: 0.1, fade: [0, 1, 0.75], surf: 'stone' })];
  const cap = (at: V3, w: number, h: number, d: number): Poly => xf(loft([{ y: -0.12, rx: w * 1.02, rz: d * 1.02 }, { y: h * 0.25, rx: w * 1.08, rz: d * 1.06 }, { y: h * 0.75, rx: w * 0.78, rz: d * 0.76 }, { y: h, rx: w * 0.3, rz: d * 0.3 }], { n: l === 2 ? 6 : l ? 8 : 13, capBot: true }), { p: at, r: [0.05, v, 0.08] });
  // Thicker on the side away from the wind, and drifted up behind.
  const white = [cap([0.14, 1.5, 0], 1.22, 0.42, 1.02)]; if (l !== 2) white.push(xf(loft([{ y: -0.3, rx: 1.9, rz: 1.5 }, { y: 0.35, rx: 1.2, rz: 1.0, x: -0.2 }, { y: 0.8, rx: 0.45, rz: 0.5, x: -0.5 }], { n: l ? 7 : 12 }), { p: [1.25, 0, 0.2] })); if (!l) white.push(cap([1.25, 0.72, 0.95], 0.55, 0.3, 0.5));
  out.push(part(join(...white), { c: '#e4ecf4', v: 0.02, top: 0.05, surf: 'snow' }));
  if (!l) out.push(part(join(...Array.from({ length: 9 }, (_, i) => { const a = i * 0.62 + v, L = 0.18 + r() * 0.42; return tube([add(polar(a, 1.13, 1.6), [0.12, 0, 0]), add(polar(a, 1.13, 1.6 - L), [0.12, 0, 0])], [0.045, 0.004], 4); })), { c: '#b8d4e8', v: 0.04, glow: 0.12, surf: 'none' }));
  return out;
}

/** Rough column: strata that stand out or fall back, on a section that is nothing like a circle. */
export function pillar(r: Rng, o: { h: number; at(t: number): { x: number; z: number; r: number }; levels: number; n: number; ledge: number; wide?: number; lumps?: number; /** Grooves from top to bottom, as a share of the radius. */ flutes?: number }): Poly {
  const n = o.n, turn = r() * 6, lump = Array.from({ length: n }, (_, i) => 1 + (o.lumps ?? 0.16) * (Math.sin(turn + (i / n) * TAU * 2) * 0.6 + Math.sin(turn * 1.7 + (i / n) * TAU * 3) * 0.5 + (r() - 0.5) * 0.5) + (o.flutes ?? 0) * (i % 2 ? 0.7 : -1)), rings: Girth[] = [];
  for (let i = 0; i <= o.levels; i++) { const t = i / o.levels, q = o.at(t), k = 1 + (i % 2 ? 1 : -1) * o.ledge * (0.4 + r() * 0.8); rings.push({ p: [q.x, -0.6 + (o.h + 0.6) * t, q.z], r: q.r * k }); }
  const p = bole(rings, evenly(n, turn), true);
  for (let j = 0; j <= o.levels; j++) for (let i = 0; i < n; i++) { const a = (j * n + i) * 3, c = rings[j]!.p, k = lump[i]! * (0.96 + r() * 0.08); p.p[a] = c[0] + (p.p[a]! - c[0]) * k * (o.wide ?? 1); p.p[a + 1]! += (r() - 0.5) * (o.h / o.levels) * 0.3 * (j ? 1 : 0); p.p[a + 2] = c[2] + (p.p[a + 2]! - c[2]) * k; }
  return { ...p, crease: 38 };
}

/** What the sea has left standing of a headland. Grass on its head, and generations of birds down its sides. */
export function seastack(v: number, l: Level): Prop {
  const r = mulberry32(8400 + v * 31), H = [21, 17, 24][v]!, bend = [0.6, -1.2, 0.3][v]!, big = pillar(r, { h: H, levels: l === 2 ? 4 : l ? 6 : 15, n: l === 2 ? 6 : l ? 8 : 15, ledge: 0.07, wide: 1.2, at: (t) => ({ x: bend * t * t * 2, z: 0, r: mix(4.0, 2.5, t ** 0.7) * (t < 0.12 ? 0.94 : 1) * (t > 0.94 ? 0.8 : 1) }) }), out: Prop = [];
  const paint: Paint = { c: (f) => (f.y < 1.6 ? '#2f332f' : f.y > H * 0.45 && f.ny > 0.3 && f.g % 3 ? '#c4c2b4' : f.g % 5 === 1 ? '#8c877c' : '#6b6860'), v: 0.09, top: 0.16, fade: [0, 5, 0.68], surf: 'redrock' };
  const rest: Poly[] = []; if (l !== 2) { const a = 2 + v; rest.push(xf(pillar(r, { h: H * 0.42, levels: l ? 4 : 8, n: l ? 6 : 10, ledge: 0.07, at: (t) => ({ x: 0, z: 0, r: mix(1.7, 0.7, t) }) }), { p: polar(a, 3.2) })); if (!l) for (let i = 0; i < 6; i++) { const z = 0.6 + r() * 0.8; rest.push(stone(r, polar(r() * 6.28, 3.6 + r() * 0.8, z * 0.2), [z, z * 0.7, z])); } }
  out.push(part(join(big, ...rest), paint));
  const top: V3 = [bend * 2, H - 0.25, 0];
  out.push(part(xf(loft([{ y: -0.4, r: 2.15 }, { y: 0.25, r: 2.0 }, { y: 0.6, r: 1.1 }], { n: l === 2 ? 5 : l ? 8 : 12 }), { p: top, s: [1.2, 1, 1] }), { c: '#6f7c44', v: 0.08, top: 0.1, surf: 'turf' }));
  if (!l) { const g = cards(); for (let i = 0; i < 9; i++) { const a = i * 0.7, q = add(top, polar(a, 2.05, 0.1)); card('tussock', q, [Math.sin(a) * 0.7, 0.5, Math.cos(a) * 0.7], [Math.cos(a), 0, -Math.sin(a)], 1.7, 1.0, g); } out.push(part(g, { c: '#8a8c50', v: 0.12, top: 0, round: add(top, [0, -2, 0]) })); }
  return out;
}

/** Columns with six sides, poured once and cooled slowly. */
export function basalt(v: number, l: Level): Prop {
  const r = mulberry32(8500 + v * 37), out: Poly[] = [], w = l ? 0.52 : 0.39, rows = l === 2 ? 1 : l ? 2 : 3, lean = (v - 1) * 0.1;
  for (let i = -rows; i <= rows; i++) for (let k = -rows; k <= rows; k++) {
    const x = (i + k * 0.5) * w * 1.76, z = k * w * 1.52, d = Math.hypot(x, z); if (d > 2.15 || (l === 1 && (i + k) % 2) || (l === 2 && i && k)) continue;
    const H = Math.max(0.5, [7, 5, 6][v]! * (1 - (d / 2.7) ** 1.6) * (d < 0.1 ? 0.97 : 0.55 + r() * 0.42)), ww = l === 1 ? w * 1.5 : l === 2 ? w * 1.7 : w;
    out.push(xf(loft([{ y: -0.4, r: ww }, { y: H - 0.05, r: ww }, { y: H, r: ww * 0.93 }].slice(0, l === 2 ? 2 : 3), { n: l === 2 ? 4 : 6, phase: 0 }), { p: [x, 0, z], r: [0, 0, lean] }));
  }
  // Some have fallen, and lie like cut logs.
  if (!l) for (let i = 0; i < 3; i++) { const a = i * 2 + v; out.push(xf(loft([{ y: 0, r: w * 0.94 }, { y: 1.1 + r() * 0.8, r: w * 0.94 }], { n: 6 }), { p: polar(a, 1.7, 0.34), r: [Math.PI / 2 - 0.1, a + 0.8, 0] })); }
  return [part({ ...join(...out), crease: 20 }, { c: (f) => (f.ny > 0.8 ? (f.g % 3 ? '#6a6c70' : '#7a7a5c') : f.g % 4 === 1 ? '#54565e' : '#42444c'), v: 0.12, top: 0.12, fade: [0, 1.6, 0.66], surf: 'stone' })];
}

/** Limestone the rain has eaten into a tower. It carries a garden on its head, and lets it hang down. */
export function karst(v: number, l: Level): Prop {
  const r = mulberry32(8600 + v * 41), H = [19, 15, 22][v]!, body = pillar(r, { h: H, levels: l === 2 ? 4 : l ? 6 : 13, n: l === 2 ? 6 : l ? 9 : 22, ledge: 0.06, lumps: 0.2, flutes: l ? 0 : 0.13, at: (t) => ({ x: Math.sin(t * 2 + v) * 0.8, z: Math.cos(t * 2.4 + v) * 0.5, r: 3.3 * (t < 0.08 ? 0.86 : mix(1.04, 0.62, smooth(0.1, 1, t))) * (1 + 0.05 * Math.sin(t * 13 + v)) }) }), top: V3 = [Math.sin(2 + v) * 0.8, H, Math.cos(2.4 + v) * 0.5], green = cards(), pale = cards(), hang = cards(), n = l === 2 ? 4 : l ? 7 : 20;
  for (let i = 0; i < n; i++) { const a = i * 2.4 + v, d = 1.9 * Math.sqrt((i + 0.5) / n), z = l === 2 ? 4.4 : l ? 3.2 : 1.7 + r() * 0.9; card(l === 2 || i % 3 ? 'bough' : 'bigleaf', add(top, polar(a, d, -0.5)), [Math.sin(a) * 0.55, 1, Math.cos(a) * 0.55], polar(a + 1.2 + r(), 1), z, z, i % 2 ? green : pale); }
  if (!l) {
    for (let i = 0; i < 15; i++) { const a = r() * 6.28, y = H * (0.35 + r() * 0.55), t = y / H, q = 3.5 * mix(1, 0.5, smooth(0.45, 1, t)) * 1.02; card('bough', add([Math.sin(t * 2 + v) * 0.8, y, Math.cos(t * 2.4 + v) * 0.5], polar(a, q * 0.95)), [Math.sin(a), 0.55, Math.cos(a)], [Math.cos(a), 0.4, -Math.sin(a)], 1.7, 1.6, green); }
    for (let i = 0; i < 16; i++) { const a = i * 0.4 + r() * 0.3, q = 1.95 + r() * 0.35; card('hanging', add(top, polar(a, q, 0.1)), [Math.sin(a) * 0.12, -1, Math.cos(a) * 0.12], polar(a, 1), 2.0, 3 + r() * 5, hang); }
  }
  const round: V3 = add(top, [0, -4, 0]), out: Prop = [part(body, { c: (f) => (f.y < 1.2 ? '#6e705e' : f.ny > 0.5 ? '#6f7c48' : f.g % 6 === 1 ? '#7e7a6c' : f.g % 6 === 4 ? '#c2bfae' : '#a3a090'), v: 0.1, top: 0.14, fade: [0, 4, 0.64], surf: 'redrock' }), part(green, { c: '#446e2e', v: 0.14, top: 0, round }), part(pale, { c: '#74983c', v: 0.14, top: 0, round })];
  if (hang.f.length) out.push(part(hang, { c: '#4f7434', v: 0.16, top: 0, round }));
  return out;
}

const RED: Paint = { c: (f) => (f.g % 6 === 1 ? '#c98a5c' : f.g % 6 === 4 ? '#8c4630' : f.ny > 0.7 ? '#bd7850' : '#aa5c3a'), v: 0.07, top: 0.14, surf: 'redrock' };
const red = (l: Level, y = 1.5): Paint => ({ ...RED, fade: [0, y, 0.72] });
/** Red country: the same beds run through every one of them. */
export function mesarock(v: number, l: Level): Prop {
  const r = mulberry32(8700 + v * 43), out: Poly[] = [pillar(r, { h: [3.9, 3.0, 2.3][v]!, levels: l === 2 ? 2 : l ? 4 : 8, n: l === 2 ? 5 : l ? 7 : 13, ledge: 0.075, wide: [1.05, 1.25, 1.35][v]!, lumps: 0.22, at: (t) => ({ x: 0.15 * t, z: 0, r: [1.85, 1.65, 1.55][v]! * (t > 0.9 ? 0.72 : 1 - 0.1 * t) }) })];
  if (l !== 2) out.push(xf(pillar(r, { h: 1.7, levels: l ? 3 : 5, n: l ? 6 : 9, ledge: 0.08, at: (t) => ({ x: 0, z: 0, r: 0.85 * (t > 0.8 ? 0.7 : 1) }) }), { p: polar(1 + v * 2, 1.55) }));
  if (!l) for (let i = 0; i < 6; i++) { const z = 0.2 + r() * 0.35; out.push(slab(r, polar(r() * 6.28, 2 + r() * 0.5, z * 0.25), [z, z * 0.5, z * 0.8], [r() * 0.4, r() * 6, r() * 0.4], 0)); }
  return [part(join(...out), red(l))];
}
/** A soft neck under a hard hat. Every winter somebody bets on when it will fall. */
export function hoodoo(v: number, l: Level): Prop {
  const r = mulberry32(8800 + v * 47), out: Poly[] = [], build = (at: V3, H: number, q: number, tilt: number): void => {
    const neck = (t: number): number => q * (1.14 - 0.5 * smooth(0, 0.8, t) + 0.09 * Math.sin(t * 15 + v)), top = { x: tilt * H, z: tilt * H * 0.3 };
    out.push(xf(pillar(r, { h: H * 0.8, levels: l === 2 ? 3 : l ? 5 : 13, n: l === 2 ? 5 : l ? 7 : 12, ledge: 0.1, lumps: 0.12, at: (t) => ({ x: top.x * t * 0.8, z: top.z * t * 0.8, r: neck(t) }) }), { p: at }));
    // The hat: a slab of harder stone, never quite level.
    out.push(xf(loft([{ y: 0, rx: q * 0.7, rz: q * 0.62, sq: 0.35 }, { y: H * 0.02, rx: q * 1.16, rz: q * 0.92, sq: 0.6 }, { y: H * 0.075, rx: q * 1.22, rz: q * 0.98, sq: 0.65 }, { y: H * 0.085, rx: q * 0.92, rz: q * 0.8, sq: 0.55 }, { y: H * 0.14, rx: q * 0.86, rz: q * 0.7, sq: 0.5 }, { y: H * 0.15, rx: q * 0.6, rz: q * 0.5, sq: 0.4 }], { n: l === 2 ? 6 : l ? 8 : 13, phase: r() }), { p: add(at, [top.x * 0.8, H * 0.785, top.z * 0.8]), r: [(r() - 0.5) * 0.2, r() * 6, 0.06 + r() * 0.12] }));
  };
  build([0, 0, 0], [10, 8.2, 9][v]!, [1.35, 1.6, 1.25][v]!, [0.02, -0.04, 0.05][v]!);
  if (l !== 2 && v !== 1) build(polar(2 + v, 1.7), [5.4, 0, 6.4][v]!, 0.72, 0.03);
  if (!l) for (let i = 0; i < 5; i++) { const z = 0.2 + r() * 0.35; out.push(slab(r, polar(r() * 6.28, 1.7 + r() * 0.6, z * 0.25), [z, z * 0.5, z * 0.8], [r() * 0.4, r() * 6, r() * 0.4], 0)); }
  return [part(join(...out), { ...red(l, 3), c: (f) => (f.y > [10, 8.2, 9][v]! * 0.785 ? (f.g % 4 ? '#8a4a34' : '#a4634a') : f.g % 7 === 1 ? '#dba67a' : f.g % 7 === 4 ? '#a4583a' : '#c07a54') })];
}
/** A town of a million, and not one window. */
export function termite(v: number, l: Level): Prop {
  const r = mulberry32(8900 + v * 53), out: Poly[] = [], n = l === 2 ? 2 : [5, 4, 7][v]!;
  for (let i = 0; i < n; i++) { const p = i ? polar(i * 2.4 + v, 0.3 + r() * 0.3) : [0, 0, 0] as V3, H = [3.7, 3.0, 2.2][v]! * (i ? 0.45 + r() * 0.4 : 1), q = i ? 0.3 + r() * 0.14 : 0.62; out.push(xf(loft([{ y: -0.3, r: q * 1.5 }, { y: H * 0.15, r: q * 1.12 }, { y: H * 0.45, r: q * 0.86 }, { y: H * 0.75, r: q * 0.6 }, { y: H * 0.94, r: q * 0.32 }, { y: H, r: q * 0.1 }], { n: l === 2 ? 4 : l ? 5 : 9, phase: r() * 6 }), { p, r: [(r() - 0.5) * 0.14, 0, (r() - 0.5) * 0.14] })); }
  return [part(join(...out), { c: (f) => (f.y < 0.5 ? '#8e5432' : f.g % 5 === 1 ? '#b87850' : '#a4643e'), v: 0.07, top: 0.1, fade: [0, 1.2, 0.72], surf: 'earth' })];
}
export const ROCKS: Readonly<Record<'crag' | 'tor' | 'menhir' | 'snowrock' | 'seastack' | 'basalt' | 'karst' | 'mesarock' | 'hoodoo' | 'termite', WildEntry>> = {
  crag: three(crag), tor: three(tor), menhir: three(menhir), snowrock: three(snowrock), seastack: three(seastack), basalt: three(basalt), karst: three(karst), mesarock: three(mesarock), hoodoo: three(hoodoo), termite: three(termite),
};
