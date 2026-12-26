import type { Rng } from '@frontier/shared';
import { GROWS } from '../../materials/way.ts';
import { card, join, rock, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { Card } from '../../materials/surfaces.ts';
import { part, type Prop } from './prop.ts';

/**
 * What people plant: hedges, ivy, tubs and beds. Close by all of it is leaves, never a lump painted green;
 * a dark heart inside keeps one from seeing through.
 */
const none = (): Poly => ({ p: [], f: [], g: [], uv: [], crease: 0 });
const TAU = Math.PI * 2;
/** Half as light, and colder: what one sees of leaves behind leaves. */
const dim = (c: string): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.46 + 7).toString(16).padStart(2, '0')).join('')}`;

/** Two cards crossed, growing at `at`. */
export function stand(r: Rng, kind: Card, at: V3, w: number, h: number, into: Poly, lean = 0.25): void {
  const a = r() * TAU, up: V3 = [(r() - 0.5) * lean, 1, (r() - 0.5) * lean];
  for (const q of [0, 1]) card(kind, at, up, [Math.sin(a + q * 1.4), 0, Math.cos(a + q * 1.4)], w, h, into);
}
/** Leaves in three shades, so that a clump has light on it. */
interface Shades { low: Poly; mid: Poly; high: Poly }
const shades = (): Shades => ({ low: none(), mid: none(), high: none() });
function painted(s: Shades, c: readonly [string, string, string], more: Partial<Paint>): Prop {
  return ([[s.low, c[0]], [s.mid, c[1]], [s.high, c[2]]] as const).filter(([p]) => p.f.length > 0).map(([p, hex]) => part(p, { c: hex, v: 0.14, top: 0, ...more }));
}

/** A clipped hedge along x: `hx` half its length, `h` high, `hz` half as thick as it is. */
export function hedgerow(r: Rng, hx: number, h: number, hz: number, c: readonly [string, string, string]): Prop {
  const s = shades(), hearts: Poly[] = [], n = Math.max(3, Math.round(hx * 2.2)), sway = (_x: number, y: number): number => Math.max(0, y - 0.3) * 0.03, cols = Math.round(hx * 5.6);
  for (let i = 0; i < n; i++) hearts.push(xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0.16, size: 0.1 }), { s: [(hx / n) * 1.5, h * (GROWS ? 0.38 : 0.44), hz * (GROWS ? 0.6 : 0.74)], p: [-hx * 0.88 + (i * hx * 1.76) / (n - 1), h * 0.42, 0] }));
  for (let i = 0; i < cols; i++) {
    const x = -hx * 0.97 + (i * hx * 1.94) / (cols - 1), end = Math.abs(x) > hx * 0.9 ? Math.sign(x) * 0.8 : 0;
    for (const z of [-1, 1]) for (const [y, into] of [[0.02, s.low], [0.38, s.mid]] as const) { const k = 0.5 + r() * 0.2; card(r() < 0.8 ? 'broadleaf' : 'twigs', [x + (r() - 0.5) * 0.16, h * y + r() * 0.1, z * hz * (0.62 + r() * 0.12)], [end + (r() - 0.5) * 0.4, 1, z * (0.25 + r() * 0.35)], [end * 0.6 + (r() - 0.5) * 0.7, 0.2, z], k, k, into); }
    const k = 0.42 + r() * 0.18; card(r() < 0.75 ? 'broadleaf' : 'twigs', [x, h * 0.66 + r() * 0.06, (r() - 0.5) * hz], [end * 0.7 + (r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.9], [r() - 0.5, 0.3, r() - 0.5], k, k, s.high);
  }
  return [part(join(...hearts), { c: GROWS ? dim(c[0]) : c[0], v: 0.06, top: 0.1, sway, surf: 'leaf' }), ...painted(s, c, { sway, round: [0, h * 0.1, 0] })];
}

/** Something that climbs, flat on a wall that looks to +z: leaves over leaves, thinning out towards the top. `at(t)`: middle, height and half width of it. */
export function creeper(r: Rng, n: number, at: (t: number) => readonly [x: number, y: number, w: number], c: readonly [string, string, string], size = 0.52): Prop {
  const s = shades();
  for (let i = 0; i < n; i++) {
    const t = r() ** 0.85, [x, y, w] = at(t), u = (r() - 0.5) * 2, k = size * (0.7 + r() * 0.6), a = r() * TAU, tone = r();
    card(tone < 0.55 ? 'broadleaf' : tone < 0.85 ? (GROWS ? 'canopy' : 'clover') : 'hanging', [x + u * w, y - k * 0.3, 0.03 + r() * 0.07], [Math.sin(a) * 0.8, tone < 0.85 ? Math.cos(a) * 0.5 + 0.35 : -1, 0.16 + r() * 0.2], [(r() - 0.5) * 0.6, (r() - 0.5) * 0.5, 1], k, k, tone < 0.3 ? s.low : tone < 0.72 ? s.mid : s.high);
  }
  // Lit like the wall it hangs on, a little rounded.
  return painted(s, c, { round: [0, at(0.5)[1], -3.2], sway: () => 0.006 });
}

/** A bed or a tub: low leaves at the rim, then what is in flower. `spots` over the ground. */
export function planted(r: Rng, spots: readonly V3[], flowers: Card, h: number, leaf: readonly [string, string, string], bloom: string): Prop {
  const s = shades(), top = none(), mid: V3 = [0, (spots[0]?.[1] ?? 0) - h * 0.8, 0], sway = (_x: number, y: number): number => Math.max(0, y - 0.15) * 0.22;
  spots.forEach((p, i) => {
    if (i % 5 < 2) stand(r, i % 2 ? 'broadleaf' : 'clover', p, h * 0.85, h * 0.62, i % 3 ? s.mid : s.low, 0.9);
    else stand(r, flowers, p, h * (0.8 + r() * 0.35), h * (0.8 + r() * 0.4), top);
  });
  return [...painted(s, leaf, { sway, round: mid }), part(top, { c: leaf[1], v: 0.12, top: 0, sway, round: mid, bloom })];
}
/** Heads of cabbage and whatever stands in the row behind them. */
export function vegetables(r: Rng, low: readonly V3[], tall: readonly V3[], kind: Card, c: readonly [string, string, string]): Prop {
  const s = shades(), hearts: Poly[] = [];
  for (const p of low) { const k = 0.2 + r() * 0.09; hearts.push(xf(rock(r, k * 0.55, { detail: 0, cuts: 0, rough: 0.06 }), { p: [p[0], p[1] + k * 0.42, p[2]] })); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); card('bigleaf', [p[0] - Math.sin(a) * 0.02, p[1] - 0.02, p[2] - Math.cos(a) * 0.02], [Math.sin(a) * 0.75, 1, Math.cos(a) * 0.75], [Math.sin(a), -0.6, Math.cos(a)], k * 2.5, k * 1.9, i ? s.mid : s.low); } }
  for (const p of tall) stand(r, kind, p, 0.42 + r() * 0.12, 0.62 + r() * 0.22, s.high);
  return [part(join(...hearts), { c: c[1], v: 0.12, top: 0.2, surf: 'leaf' }), ...painted(s, c, { round: [0, -2, 0], sway: (_x, y) => Math.max(0, y - 0.2) * 0.12 })];
}
