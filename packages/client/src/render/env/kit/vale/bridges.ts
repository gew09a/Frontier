import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, lit, rope, timber, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/** Bridges over the Lark. Their origin is the bed of the brook; how high the road lies above it is BRIDGE_UP (shared/vale/brook.ts), and decks.ts walks on the same curve. */
const UP = 1.65, block_: Paint = { c: (f) => (f.g % 7 === 0 ? '#8f8672' : f.g % 3 ? '#b8ae98' : '#a59b86'), v: 0.08, top: 0.12, surf: 'stone' }, moss: Paint = { c: (f) => (f.g % 3 ? '#5f6d38' : '#75834a'), v: 0.13, top: 0.22, surf: 'leaf' }, planks: Paint = { c: (f) => (f.g % 5 ? '#8a7a64' : '#75664f'), v: 0.1, top: 0.14, surf: 'timber' };
/** Height of the way over it, `v` metres from its middle, for a bridge `L` metres to either side that rises by `rise`. */
export const crown = (v: number, L: number, rise: number): number => UP - 0.05 + rise * Math.max(0, 1 - (v / L) ** 2);

/** One arch, as broad as a hay cart and a cross word. The town built it when it still believed that people would go north for pleasure. */
export function stoneBridge(_v: number, d: Detail): Prop {
  const r = mulberry32(31), L = 6.6, W = 2.95, n = d ? 6 : 14, ring: Poly[] = [], walls: Poly[] = [], deck: Poly = { p: [], f: [], g: [] }, out: Prop = [];
  // The way: a strip of setts that rises and falls.
  for (let i = 0; i <= n; i++) { const z = -L - 0.4 + ((2 * L + 0.8) * i) / n, y = crown(Math.min(L, Math.abs(z)), L, 0.55) - 0.02; deck.p.push(-W + 0.2, y, z, W - 0.2, y, z); } for (let i = 0; i < n; i++) { const a = i * 2; deck.f.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); deck.g.push(i, i); }
  out.push(part(deck, { c: (f) => (f.g % 2 ? '#a39a88' : '#958c7a'), v: 0.07, surf: 'brick' }));
  // Cheeks: stone above the arch, and the arch itself in wedges that stand a hand further out.
  const R = 2.75, spring = -0.1, archTop = (z: number): number => (Math.abs(z) < R ? spring + Math.sqrt(R * R - z * z) * 0.62 : -1);
  for (const s of [-1, 1]) {
    const m = d ? 8 : 18; for (let i = 0; i < m; i++) { const z = -L + ((i + 0.5) * 2 * L) / m, w = (2 * L) / m, lo = Math.max(-1.0, archTop(z)), hi = crown(z, L, 0.55); if (hi - lo > 0.05) walls.push(xf(block(0.5, hi - lo, w * 1.02, { y0: 0 }), { p: [s * (W - 0.25), lo, z] })); }
    const k = d ? 7 : 13; for (let i = 0; i < k; i++) { const a = (i + 0.5) / k * Math.PI; ring.push(xf(block(0.62, 0.5, (Math.PI * R * 0.86) / k, { ...(d ? {} : { bev: 0.03 }) }), { p: [s * (W - 0.18), spring + Math.sin(a) * R * 0.62 + 0.16, Math.cos(a) * (R + 0.14)], r: [-(Math.PI / 2 - a) * 0.86, 0, 0] })); }
    // The parapet, knee to hip, with a stone missing where a wagon went too fast.
    const q = d ? 5 : 11; for (let i = 0; i < q; i++) { if (!d && s > 0 && i === 7) continue; const z = -L + ((i + 0.5) * 2 * L) / q, w = (2 * L) / q; walls.push(xf(block(0.42, 0.86 + (d ? 0 : r() * 0.06), w * 0.99, { y0: 0, ...(d ? {} : { bev: 0.04 }) }), { p: [s * (W - 0.2), crown(z, L, 0.55) - 0.05, z], r: [z * -0.026, 0, 0] })); }
    for (const e of [-1, 1]) walls.push(xf(block(0.78, 1.75, 0.78, { y0: -0.6, tx: 0.92, tz: 0.92 }), { p: [s * (W - 0.05), UP - 0.1, e * (L + 0.1)] }), xf(block(0.96, 0.16, 0.96), { p: [s * (W - 0.05), UP + 1.1, e * (L + 0.1)] }));
  }
  walls.push(...[-1, 1].map((e) => xf(block(W * 2 - 0.4, UP + 0.6, L - R - 0.2, { y0: -1.0 }), { p: [0, 0, e * (R + (L - R) / 2 + 0.1)] })));
  out.push(part(join(...walls), block_), part(join(...ring), { ...block_, c: (f) => (f.g % 3 ? '#cbc1aa' : '#b9af99') }));
  out.push(part(xf(loft([{ y: -0.2, r: 0.14 }, { y: 0.14, r: 0.17 }], { n: 6 }), { p: [W - 0.05, UP + 1.45, -L - 0.1] }), lit), part(join(xf(loft([{ y: 0, r: 0.22 }, { y: 0.16, r: 0.04 }], { n: 6 }), { p: [W - 0.05, UP + 1.62, -L - 0.1] })), iron));
  if (!d) out.push(part(join(...Array.from({ length: 13 }, () => { const s = r() < 0.5 ? -1 : 1; return xf(rock(r, 0.16 + r() * 0.2, { detail: 1, cuts: 0, rough: 0.25, squash: [0.45, 0.8, 1.5] }), { p: [s * (W + 0.02), -0.1 + r() * 1.7, (r() - 0.5) * 11] }); })), moss), part(join(...Array.from({ length: 10 }, () => xf(rock(r, 0.2 + r() * 0.3, { detail: 0, cuts: 5 }), { p: [(r() < 0.5 ? -1 : 1) * (3.1 + r() * 0.9), 0.05, (r() - 0.5) * 6] }))), block_));
  return out;
}
/** Two trunks, planks across, a rail on one side and a rope on the other. */
export function plankBridge(v: number, d: Detail): Prop {
  const r = mulberry32(v + 9), L = 5.6, n = d ? 6 : 24, boards: Poly[] = [], beams: Poly[] = [], out: Prop = [];
  for (let i = 0; i < n; i++) { const z = -L + ((i + 0.5) * 2 * L) / n; boards.push(xf(block(3.5 + r() * 0.35, 0.09, ((2 * L) / n) * (d ? 1 : 0.88)), { p: [(r() - 0.5) * 0.14, crown(z, L, 0.22) - 0.05, z], r: [z * 0.012, (r() - 0.5) * 0.04, (r() - 0.5) * 0.015] })); }
  for (const x of [-1.25, 1.25]) beams.push(tube([[x, UP - 0.32, -L - 0.5], [x, UP - 0.1, 0], [x, UP - 0.32, L + 0.5]], [0.24, 0.26, 0.22], d ? 5 : 8));
  for (const z of [-1.9, 1.9]) { for (const x of [-1.35, 1.35]) beams.push(tube([[x * 1.1, -1.1, z], [x, UP - 0.2, z]], [0.17, 0.14], 5)); beams.push(xf(block(3.3, 0.24, 0.24), { p: [0, UP - 0.42, z] })); }
  for (const z of [-5.2, -2.6, 0, 2.6, 5.2]) { beams.push(xf(block(0.14, 1.3, 0.14, { y0: 0 }), { p: [1.72, crown(z, L, 0.22) - 0.1, z] })); if (z % 5.2 === 0) beams.push(tube([[-1.74, crown(z, L, 0.22) - 0.1, z], [-1.8, UP + 1.15, z]], [0.09, 0.07], 5)); }
  beams.push(tube([[1.72, UP + 1.05, -5.4], [1.74, UP + 1.28, 0], [1.72, UP + 1.05, 5.4]], [0.07, 0.07, 0.07], 5));
  out.push(part(join(...boards), planks), part(join(...beams), timber), part(rope([[-1.8, UP + 1.1, -5.2], [-1.82, UP + 0.72, -2.6], [-1.8, UP + 1.1, 0], [-1.82, UP + 0.7, 2.6], [-1.8, UP + 1.1, 5.2]] as V3[], 0.04), { c: '#8d7c5c', v: 0.05, surf: 'none' }));
  return out;
}
/** Where it comes out: a cleft with ferns round it, a lip worn smooth, and coins on the bottom. */
export function springHead(_v: number, d: Detail): Prop {
  const r = mulberry32(8), big: Poly[] = []; for (const [x, y, z, a, b, c] of [[-2.6, 1.6, -1.2, 1.9, 2.6, 1.6], [2.5, 1.4, -1.4, 1.8, 2.3, 1.5], [0, 3.1, -2.2, 2.6, 1.2, 1.4], [-3.6, 0.6, 0.8, 1.2, 1.1, 1.1], [3.5, 0.5, 0.7, 1.1, 1.0, 1.2], [0, 0.4, -2.4, 2.0, 1.6, 0.8]] as const) big.push(xf(rock(r, 1, { detail: d ? 1 : 2, cuts: 12, rough: 0.07, depth: 0.55 }), { p: [x, y, z], s: [a, b, c], r: [0, r() * 3, 0] }));
  const fall: Poly = { p: [], f: [], g: [] }, rows = d ? 3 : 8; for (let i = 0; i <= rows; i++) { const t = i / rows; for (let k = 0; k < 4; k++) fall.p.push((k / 3 - 0.5) * (1.1 + t * 0.5) + Math.sin(i * 2 + k) * 0.05, 2.3 - 2.25 * t ** 1.7, -1.45 + 1.15 * Math.sqrt(t) + Math.sin(k * 2 + i) * 0.04); } for (let i = 0; i < rows; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; fall.f.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); fall.g.push(i * 3 + k, i * 3 + k); }
  const out: Prop = [part(join(...big), { ...block_, c: (f) => (f.ny > 0.62 ? '#7d8450' : f.g % 3 ? '#9c927d' : '#857b68') }), part(fall, { c: (f) => (f.g % 3 === 1 ? '#dbe8e6' : '#a9c4c6'), v: 0.05, glow: 0.12, surf: 'none' })];
  if (!d) out.push(part(join(...Array.from({ length: 12 }, () => { const a = (r() - 0.5) * 3.4; return xf(rock(r, 0.3 + r() * 0.3, { detail: 1, cuts: 0, rough: 0.3, squash: [1.3, 0.5, 1] }), { p: [Math.sin(a) * 2.9, 0.6 + r() * 2.6, -Math.cos(a) * 1.3] }); })), moss), part(join(...Array.from({ length: 9 }, () => { const a = (r() - 0.5) * 2; return xf(rock(r, 0.18 + r() * 0.16, { detail: 0, cuts: 0, squash: [1.6, 0.5, 1.2] }), { p: [Math.sin(a) * 1.7, 0.1, 0.2 + Math.cos(a) * 0.9] }); })), { c: '#e6efec', v: 0.03, surf: 'none' }));
  return out;
}
