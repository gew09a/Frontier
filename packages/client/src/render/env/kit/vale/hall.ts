import { BUILDS } from '../../../materials/way.ts';
import { mulberry32 } from '@frontier/shared';
import { block, card, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, plank, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { standing } from '../ways/craft.ts';

/**
 * The great hall of Thornkeep. The roof went first, then the floors. What the last lord had his table on is still
 * there, and so are the places laid for the guests he was expecting. Walls: shared/vale/rooms.ts; gallery: decks.ts.
 */
const TAU = Math.PI * 2;
const box = (x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0): Poly => xf(block(w, h, d, { y0: 0 }), { p: [x, y, z], r: [0, yaw, 0] });
const ASHLAR: Paint = { c: (f) => (f.g % 7 === 2 ? '#5c5765' : f.g % 5 === 1 ? '#827b84' : '#726c78'), v: 0.06, top: 0.18, fade: [0, 5, 0.72], surf: 'brick' };
const PALE: Paint = { c: (f) => (f.g % 4 === 1 ? '#8d8690' : '#9d96a0'), v: 0.05, top: 0.2, surf: 'stone' };
/** A wall along x that has lost its top: [from, to, height there] and holes in it as [middle, width, sill, head]. */
function wallRun(x0: number, x1: number, z: number, th: number, top: (x: number) => number, holes: readonly (readonly [number, number, number, number])[], step: number): Poly[] {
  const cuts = [x0, x1, ...holes.flatMap(([m, w]) => [m - w / 2, m + w / 2])]; for (let x = x0 + step; x < x1; x += step) if (!holes.some(([m, w]) => Math.abs(x - m) < w / 2 + 0.3)) cuts.push(x);
  const xs = [...new Set(cuts.map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b), out: Poly[] = [];
  if (BUILDS) {
    // From end to end in one piece, broken off by the course; over a window a piece of its own.
    const run: (readonly [number, number, number])[] = [], put = (at: readonly (readonly [number, number, number])[]): void => { if (at.length) out.push(xf(standing(at, th), { p: [0, 0, z] })); };
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = xs[i]!, b = xs[i + 1]!, m = (a + b) / 2, h = Math.round(top(m) / 0.3) * 0.3, hole = holes.find(([q, w]) => Math.abs(m - q) < w / 2), up = !hole ? h : hole[2];
      if (up > 0) run.push([a, -0.6, up], [b, -0.6, up]); else put(run.splice(0));
      if (hole && h > hole[3]) put([[a, hole[3], h], [m, hole[3], h], [b, hole[3], h]]);
    }
    put(run); return out;
  }
  for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i]!, b = xs[i + 1]!, m = (a + b) / 2, h = top(m), hole = holes.find(([q, w]) => Math.abs(m - q) < w / 2); if (!hole) { out.push(box(m, -0.6, z, b - a, h + 0.6, th)); continue; } if (hole[2] > 0) out.push(box(m, -0.6, z, b - a, hole[2] + 0.6, th)); if (h > hole[3]) out.push(box(m, hole[3], z, b - a, h - hole[3], th)); }
  return out;
}
const ragged = (seed: number, lo: number, hi: number) => (x: number): number => { const n = Math.sin(x * 0.9 + seed) * 0.5 + Math.sin(x * 2.3 + seed * 1.7) * 0.3 + Math.sin(x * 0.31 - seed) * 0.4; return lo + (hi - lo) * Math.max(0, Math.min(1, 0.5 + n * 0.62)); };
export function thornHall(_v: number, d: Detail): Prop {
  const out: Prop = [], X = 12, Z = 7, step = d ? 3 : BUILDS ? 0.62 : 1.1;
  // South wall with the door and three tall windows over the vale; north wall higher; the west gable; the east side mostly gone.
  const south = wallRun(-X, X, Z, 1.1, ragged(2, 9.2, 12.4), [[3, 3.2, 0, 4.8], [-7, 3.0, 4.6, 8.6], [-2.6, 1.3, 5.4, 8.2], [8.4, 1.3, 3.2, 7.0]], step), north = wallRun(-X, X, -Z, 1.1, ragged(5, 11.5, 15.5), [[-8, 1.3, 5.4, 9.6], [-3.6, 1.3, 5.4, 9.6], [0.8, 1.3, 5.4, 9.6], [5.2, 1.3, 5.4, 9.6]], step);
  const turned = (p: Poly[]): Poly => xf(join(...p), { r: [0, Math.PI / 2, 0] });
  out.push(part(join(...south, ...north, turned(wallRun(-Z, Z, -X, 1.1, (z) => 15.6 - Math.abs(z) * 0.95, [[0, 1.6, 8.4, 12.2]], step)), turned(wallRun(-Z, Z, X, 1.1, ragged(9, 2.6, 6.6), [], step))), ASHLAR));
  // Four towers, no two of a height. The tallest has its lamp lit.
  const n = d ? 8 : 14, tower = (x: number, z: number, h: number, roof: number): void => {
    out.push(part(xf(loft([{ y: -0.8, r: 2.9 }, { y: 1.2, r: 2.5 }, { y: h - 1.4, r: 2.2 }, { y: h - 0.8, r: 2.65 }, { y: h, r: 2.65 }], { n }), { p: [x, 0, z] }), ASHLAR));
    if (roof > 0) out.push(part(xf(loft([{ y: h, r: 3.0 }, { y: h + 0.5, r: 2.75 }, { y: h + roof, r: 0.05 }], { n }), { p: [x, 0, z] }), { c: '#3a4a52', v: 0.08, top: 0.16, surf: 'slate' })); else out.push(part(join(...Array.from({ length: d ? 4 : 7 }, (_, i) => { const a = (i / (d ? 4 : 7)) * TAU; return box(x + Math.sin(a) * 2.2, h - 0.1, z + Math.cos(a) * 2.2, 1.0, i % 3 ? 0.9 : 1.9, 0.7, a); })), ASHLAR));
    if (!d) out.push(part(join(...[0.5, 2.4, 4.6].map((a, i) => box(x + Math.sin(a) * 2.28, h * (0.35 + i * 0.18), z + Math.cos(a) * 2.28, 0.42, 1.3, 0.3, a))), { c: '#15121a', surf: 'none', v: 0 }));
  };
  tower(-X, -Z, 22, 5.2); tower(X, -Z, 17.5, 0); tower(-X, Z, 14, 4.4); tower(X, Z, 6.4, 0);
  out.push(part(BUILDS ? join(box(-X, 18.4, -Z + 2.2, 0.26, 1.15, 0.12), box(-X + 2.2, 18.4, -Z, 0.12, 1.15, 0.26)) : join(box(-X, 18.2, -Z + 2.3, 0.7, 1.7, 0.2), box(-X + 2.3, 18.2, -Z, 0.2, 1.7, 0.7)), { c: '#ffb862', glow: 1, v: 0, surf: 'none' }));
  // Pale stone round the door and the great window; a banner of a house nobody belongs to.
  out.push(part(join(box(1.2, 0, Z + 0.62, 0.5, 5.0, 0.4), box(4.8, 0, Z + 0.62, 0.5, 5.0, 0.4), box(3, 4.8, Z + 0.62, 4.6, 0.6, 0.4), box(-8.75, 4.4, Z + 0.6, 0.4, 4.4, 0.3), box(-5.25, 4.4, Z + 0.6, 0.4, 4.4, 0.3), box(-7, 8.6, Z + 0.6, 4.0, 0.5, 0.3), box(-7, 4.2, Z + 0.62, 4.2, 0.4, 0.5)), PALE));
  out.push(part(xf(cloth({ w0: 1.7, w1: 1.2, len: 5.2, cols: d ? 1 : 3, rows: d ? 2 : 8, thick: 0.03 }), { p: [6.2, 8.8, Z + 0.62] }), { c: '#4b2c52', v: 0.07, surf: 'cloth', sway: (_x, y) => Math.max(0, 8.8 - y) * 0.03 }));
  if (d) return out;
  // Thorns have found the west corner and gone up it.
  const r = mulberry32(91), briar: Poly[] = [];
  for (let i = 0; i < 9; i++) { const x = -11 + i * 1.1 + r() * 0.4, h = 3 + r() * 6; briar.push(tube([[x, -0.2, Z + 0.7], [x + (r() - 0.5) * 1.4, h * 0.4, Z + 0.85], [x + (r() - 0.5) * 2, h * 0.75, Z + 0.7], [x + (r() - 0.5) * 2.6, h, Z + 0.62]], [0.16, 0.12, 0.08, 0.02], 5)); }
  out.push(part(join(...briar), { c: '#3b3038', v: 0.1, top: 0.2, surf: 'bark' }));
  return out;
}
/** The floor of the hall: two rows of columns, a table laid for twenty, and the lord's gallery with a stair up to it. */
export function thornHallIn(_v: number, d: Detail): Prop {
  const out: Prop = [], r = mulberry32(17), G = 4;
  // The gallery is solid below: a cellar, they say. Its front is arcaded, for show.
  out.push(part(join(box(-7.4, -0.3, 4.4, 8.2, G + 0.28, 4.0), box(-7.4, G - 0.12, 4.4, 8.4, 0.14, 4.1)), { ...ASHLAR, fade: [0, 4, 0.8] }));
  // Stair along the west wall, north to south.
  const steps = d ? 5 : 17; out.push(part(join(...Array.from({ length: steps }, (_, i) => { const t = (i + 1) / steps, z = -4.2 + ((i + 0.5) * 6.6) / steps; return box(-10.4, -0.2, z, 1.9, G * t + 0.2, 6.6 / steps + 0.02); })), PALE));
  const shaft = (x: number, z: number, h: number): Poly => xf(loft([{ y: 0, r: 0.62 }, { y: 0.3, r: 0.6 }, { y: 0.42, r: 0.42 }, { y: h, r: 0.36 }], { n: d ? 6 : 10 }), { p: [x, 0, z] });
  out.push(part(join(shaft(-4, -3.2, 6.2), shaft(1.2, -3.2, 3.1), shaft(6.4, -3.2, 5.4), shaft(6.4, 2.6, 1.4), xf(loft([{ y: 0, r: 0.4 }, { y: 3.4, r: 0.36 }], { n: d ? 6 : 10 }), { r: [0, 0.6, Math.PI / 2 - 0.06], p: [9.6, 0.4, 0.8] })), PALE));
  // The table, along the middle; benches; the high chair at its end, pushed back.
  const top = box(1.2, 0.8, 0, 8.6, 0.12, 1.25);
  out.push(part(join(top, ...[-2.4, 1.2, 4.8].map((x) => box(x, 0, 0, 0.24, 0.82, 1.0)), box(1.6, 0.42, 1.05, 7.4, 0.09, 0.36), box(0.6, 0.42, -1.05, 6.0, 0.09, 0.36), ...[-1.6, 1.6, 4.8].flatMap((x) => [box(x, 0, 1.05, 0.1, 0.44, 0.3), box(x - 0.7, 0, -1.05, 0.1, 0.44, 0.3)]), box(-3.9, 0, 0, 0.9, 0.55, 0.9), box(-4.3, 0.5, 0, 0.12, 1.7, 0.95)), { ...plank, c: '#5d4636' }));
  if (d) return out;
  const plates: Poly[] = [], cups: Poly[] = [], wax: Poly[] = [], fl: Poly[] = [];
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const x = -2.6 + i * 0.84; if (r() < 0.2) continue; plates.push(xf(loft([{ y: 0, r: 0.12 }, { y: 0.03, r: 0.17 }], { n: 9 }), { p: [x, 0.92, s * 0.42] })); cups.push(xf(loft([{ y: 0, r: 0.07 }, { y: 0.03, r: 0.025 }, { y: 0.1, r: 0.025 }, { y: 0.13, r: 0.06 }, { y: 0.22, r: 0.07 }], { n: 7 }), { p: [x + 0.26, 0.92, s * 0.34], ...(r() < 0.25 ? { r: [0, r() * 6, Math.PI / 2] as V3 } : {}) })); }
  for (const x of [-1.6, 1.2, 4]) for (let k = 0; k < 3; k++) { const p: V3 = [x + (k - 1) * 0.16, 0.92, (k % 2) * 0.1]; wax.push(xf(loft([{ y: 0, r: 0.05 }, { y: 0.2 + k * 0.05, r: 0.035 }], { n: 5 }), { p })); fl.push(xf(loft([{ y: 0.2 + k * 0.05, r: 0.012 }, { y: 0.26 + k * 0.05, r: 0.03 }, { y: 0.36 + k * 0.05, r: 0.002 }], { n: 4 }), { p })); }
  out.push(part(join(...plates, ...cups), { c: (f) => (f.g % 5 ? '#8f8b86' : '#a5925e'), v: 0.08, top: 0.24, surf: 'metal' }), part(join(...wax), { c: '#cfc6a6', v: 0.04, surf: 'none' }), part(join(...fl), { c: '#9db7ff', glow: 1, v: 0, surf: 'none' }));
  // The wheel of candles has come down on the far end of it. Rafters, where they fell.
  const ring = Array.from({ length: 16 }, (_, i): V3 => [Math.sin((i / 15) * TAU) * 1.35, 0, Math.cos((i / 15) * TAU) * 1.35]);
  out.push(part(xf(join(tube(ring, ring.map(() => 0.08), 4), tube([[-1.35, 0, 0], [1.35, 0, 0]], [0.06, 0.06], 4), tube([[0, 0, -1.35], [0, 0, 1.35]], [0.06, 0.06], 4)), { r: [0.35, 0.3, 0.2], p: [5.6, 1.1, 0.9] }), iron), part(join(tube([[8.2, 0.1, -5.8], [4.2, 4.6, -6.4]], [0.2, 0.17], 5), tube([[10.2, 0.2, 4.2], [7.0, 0.35, 5.8]], [0.2, 0.18], 5), tube([[-1.6, 0.2, -5.9], [2.4, 0.3, -4.9]], [0.18, 0.16], 5)), timber));
  out.push(part(join(...Array.from({ length: 22 }, () => xf(rock(r, 0.22 + r() * 0.42, { detail: 0, cuts: 5 }), { p: [4 + r() * 7, 0.08, (r() - 0.5) * 11], r: [r(), r() * 6, 0] }))), PALE));
  // Up on the gallery: his desk, his letters, a chair turned to the window. From here he watched them come.
  out.push(part(join(box(-9.6, G + 0.72, 5.0, 1.7, 0.1, 0.9), ...[-0.7, 0.7].flatMap((x) => [-0.35, 0.35].map((z) => box(-9.6 + x, G, 5.0 + z, 0.1, 0.74, 0.1))), box(-6.9, G, 4.9, 0.8, 0.5, 0.8), box(-6.9, G + 0.46, 4.5, 0.85, 1.5, 0.1), box(-11.0, G, 3.1, 0.5, 1.9, 1.0)), plank), part(join(...Array.from({ length: 9 }, (_, i) => box(-10.2 + i * 0.14, G + 0.83 + (i % 3) * 0.012, 4.8 + (i % 4) * 0.12, 0.22, 0.012, 0.3, r() * 2))), { c: '#cfc4a2', v: 0.08, surf: 'none' }));
  out.push(part(xf(loft([{ y: 0, r: 0.05 }, { y: 0.24, r: 0.04 }], { n: 5 }), { p: [-9.0, G + 0.82, 5.2] }), { c: '#cfc6a6', surf: 'none' }), part(xf(loft([{ y: 0.24, r: 0.012 }, { y: 0.3, r: 0.034 }, { y: 0.42, r: 0.002 }], { n: 4 }), { p: [-9.0, G + 0.82, 5.2] }), { c: '#9db7ff', glow: 1, v: 0, surf: 'none' }), part(xf(cloth({ w0: 2.6, w1: 2.6, len: 6.4, cols: 3, rows: 5, thick: 0.02 }), { r: [-Math.PI / 2, 0, Math.PI / 2], p: [-2.6, 0.06, 0.1] }), { c: '#4a2a40', v: 0.08, surf: 'cloth' }));
  out.push(part(join(...[-11.2, -9.0, -5.0, -3.45].map((x) => box(x, G, 2.55, 0.16, 1.0, 0.16)), box(-6.2, G + 0.9, 2.55, 5.6, 0.12, 0.14)), timber));
  return out;
}
/** Eight sheaves leaning on each other. */
export function stook(v: number, d: Detail): Prop {
  const r = mulberry32(v + 5), out: Poly[] = [], ties: Poly[] = [], n = d ? 3 : 7;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + v, q = 0.42, x = Math.sin(a) * q, z = Math.cos(a) * q, t = { p: [x, 0, z] as V3, r: [-Math.cos(a) * 0.24, a * 0, Math.sin(a) * 0.24] as V3 }; out.push(xf(loft([{ y: -0.05, r: 0.24 }, { y: 0.5, r: 0.15 }, { y: 0.78, r: 0.13 }, { y: 1.25 + r() * 0.15, r: 0.3 }, { y: 1.42, r: 0.1 }], { n: d ? 5 : 7 }), t)); if (!d) ties.push(xf(loft([{ y: 0.66, r: 0.15 }, { y: 0.74, r: 0.15 }], { n: 7 }), t)); }
  return [part(join(...out), { c: (f) => (f.y > 1.05 ? '#dcb765' : f.g % 4 === 1 ? '#b08c4a' : '#c8a254'), v: 0.1, top: 0.12, fade: [0, 0.7, 0.75], surf: 'thatch', sway: (_x, y) => Math.max(0, y - 0.8) * 0.04 }), ...(d ? [] : [part(join(...ties), { c: '#7d6234', surf: 'none' })])];
}
/** Four metres of a row: cabbages, pumpkins with their leaves, or beans on sticks. */
export function cropRow(v: number, d: Detail): Prop {
  const r = mulberry32(v * 13 + 2), out: Prop = [part(xf(loft([{ y: -2.0, rx: 0.34, rz: 0.13 }, { y: 2.0, rx: 0.34, rz: 0.13 }], { n: 6 }), { r: [0, 0, Math.PI / 2], p: [0, 0.0, 0], s: [1, 1, 1] }), { c: '#6d5238', v: 0.1, surf: 'earth' })];
  if (v === 2) { const n = d ? 3 : 5; out.push(part(join(...Array.from({ length: n }, (_, i) => { const x = -1.7 + (i * 3.4) / (n - 1); return join(...[0, 1, 2].map((k) => tube([[x + Math.sin(k * 2.1) * 0.3, 0, Math.cos(k * 2.1) * 0.3], [x, 1.6, 0]], [0.025, 0.02], 3))); })), timber), part(join(...Array.from({ length: d ? 6 : 24 }, (_, i) => { const x = -1.7 + ((i % n) * 3.4) / (n - 1), y = 0.15 + r() * 1.2, a = r() * TAU, q = 0.3 * (1 - y / 1.7) + 0.06; return xf(rock(r, d ? 0.24 : 0.15, { detail: 0, cuts: 0, rough: 0.3, squash: [1, 0.8, 0.6] }), { p: [x + Math.sin(a) * q, y, Math.cos(a) * q], r: [r(), a, 0] }); })), { c: (f) => (f.ny > 0 ? '#7f9a48' : '#5a7434'), v: 0.12, surf: 'leaf' })); return out; }
  const n = d ? 3 : v ? 4 : 6; for (let i = 0; i < n; i++) { const x = -1.75 + (i * 3.5) / (n - 1) + (r() - 0.5) * 0.12, k = 0.8 + r() * 0.45;
    if (v === 0) out.push(part(xf(join(rock(r, 0.2 * k, { detail: d ? 0 : 1, cuts: 0, rough: 0.08 }), ...(d ? [] : [0, 1, 2, 3, 4].map((q) => xf(rock(r, 0.2 * k, { detail: 0, cuts: 0, squash: [1.1, 0.3, 0.8] }), { p: [Math.sin(q * 1.26) * 0.2 * k, -0.07, Math.cos(q * 1.26) * 0.2 * k], r: [0.4, q * 1.26, 0] })))), { p: [x, 0.25, 0] }), { c: (f) => (f.ny > 0.3 ? '#a6bd7c' : f.g % 3 ? '#7f9c62' : '#6a8a5c'), v: 0.1, surf: 'leaf' }));
    else out.push(part(xf(loft([{ y: 0, r: 0.1 }, { y: 0.07, r: 0.25 * k }, { y: 0.22 * k, r: 0.3 * k }, { y: 0.36 * k, r: 0.2 * k }, { y: 0.4 * k, r: 0.05 }], { n: d ? 6 : 10 }), { p: [x, 0.06, (r() - 0.5) * 0.3], r: [(r() - 0.5) * 0.4, r() * 3, 0] }), { c: (f) => (f.g % 2 ? '#c9762c' : '#d98a36'), v: 0.06, top: 0.14, surf: 'none' })); }
  if (v === 1 && !d) out.push(part(join(...Array.from({ length: 11 }, (_, i) => xf(rock(r, 0.2, { detail: 0, cuts: 0, squash: [1.2, 0.18, 1] }), { p: [-1.9 + i * 0.38, 0.2 + r() * 0.12, (r() - 0.5) * 0.7], r: [r() * 0.5, r() * 6, 0] }))), { c: (f) => (f.ny > 0 ? '#728c42' : '#54702f'), v: 0.12, surf: 'leaf' }));
  return out;
}
/** A stand of grain, waist high and eleven metres by nine: gold in one, still green at the foot in the other. One walks through it. */
export function grain(v: number, d: Detail): Prop {
  const r = mulberry32(v + 612), stalks: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, ears: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, nx = d ? 5 : 11, nz = d ? 4 : 9, out: Prop = [];
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    if (!d && r() < 0.05) continue;
    const x = ((i + 0.5) / nx - 0.5) * 11 + (r() - 0.5) * 0.5, z = ((k + 0.5) / nz - 0.5) * 9 + (r() - 0.5) * 0.4, h = 1.0 + r() * 0.25, lean = Math.sin(x * 0.6 + z * 0.3 + v) * 0.16;
    for (let q = 0; q < (d ? 1 : 2); q++) { const a = q * 1.57 + r() * 0.7; card('tussock', [x, -0.05, z], [lean, 1, 0.12], [Math.sin(a), 0, Math.cos(a)], d ? 2.7 : 1.55, h, (i + k) % 3 ? stalks : ears); }
  }
  const sway = (_x: number, y: number): number => Math.max(0, y) ** 1.4 * 0.5;
  out.push(part(stalks, { c: v ? '#c9b25c' : '#e2ba5e', v: 0.08, top: 0, flatUp: true, fade: [0, 0.8, v ? 0.5 : 0.62], sway }), part(ears, { c: v ? '#b3ad58' : '#cfa24c', v: 0.08, top: 0, flatUp: true, fade: [0, 0.8, 0.55], sway }));
  // Poppies and cornflowers at the edges, because nobody has weeded since the diggers came.
  if (!d) for (const [c, n] of [['#d2503c', 11], ['#6b7fd0', 7]] as const) out.push(part(join(...Array.from({ length: n }, () => { const side = Math.floor(r() * 4), t = (r() - 0.5) * 2, x = side < 2 ? (side ? 5.7 : -5.7) + (r() - 0.5) * 0.7 : t * 5.4, z = side < 2 ? t * 4.4 : (side === 2 ? 4.7 : -4.7) + (r() - 0.5) * 0.7; return xf(rock(r, 0.075, { detail: 0, cuts: 0, squash: [1, 0.6, 1] }), { p: [x, 0.55 + r() * 0.3, z] }); })), { c, v: 0.08, glow: 0.12, surf: 'none', sway }));
  return out;
}
