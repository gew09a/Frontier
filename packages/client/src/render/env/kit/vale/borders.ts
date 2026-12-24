import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, iron, lit, plank, rope, timber, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/** The Lookout, Redsash Hold, the Barrowfield, Northwatch and Stillmere: where one looks out, what one shows, what one leaves standing. */
const TAU = Math.PI * 2;
const red: Paint = { c: (f) => (f.g % 5 ? '#a3302a' : '#7d2420'), v: 0.08, top: 0.14, surf: 'cloth' }, old: Paint = { c: (f) => (f.g % 4 ? '#6f665a' : '#5d554b'), v: 0.1, top: 0.16, surf: 'timber' }, tar: Paint = { c: (f) => (f.g % 3 ? '#2f2924' : '#3b332c'), v: 0.08, top: 0.16, surf: 'timber' };
const lichen: Paint = { c: (f) => (f.ny > 0.62 ? '#8f9464' : f.g % 5 === 0 ? '#8d8a7a' : f.g % 3 ? '#757369' : '#64625a'), v: 0.09, top: 0.16, fade: [0, 1.4, 0.7], surf: 'stone' }, bone: Paint = { c: '#c4b898', v: 0.06, top: 0.15 }, pale: Paint = { c: '#b3a47c', v: 0.05, surf: 'none' };

// ── The Lookout ─────────────────────────────────────────────────────────────────
/**
 * Boards laid out over the edge of the rock, four metres into the air, with a glass on three legs at the end of them. There is a
 * rail on both sides. In front there was one too, until the night when somebody leaned on it. Its boards are walked on (vale/decks.ts).
 */
export function outlook(_v: number, d: Detail): Prop {
  const r = mulberry32(12), n = d ? 5 : 26, boards: Poly[] = [], beams: Poly[] = [], posts: Poly[] = [];
  for (let i = 0; i < n; i++) { const w = 11 / n; boards.push(xf(block(4.7 + r() * 0.3, 0.09, w * (d ? 1 : 0.92)), { p: [(r() - 0.5) * 0.12, 0.35, -4 + (i + 0.5) * w], r: [0, (r() - 0.5) * 0.02, 0] })); }
  beams.push(...[-1.9, 0, 1.9].map((x) => xf(block(0.26, 0.3, 11.2), { p: [x, 0.16, 1.5] })), xf(block(5.2, 0.3, 0.3), { p: [0, -0.1, 3.4] }), xf(block(5.2, 0.3, 0.3), { p: [0, -0.1, 6.4] }));
  for (const x of [-1.9, 1.9]) beams.push(tube([[x, 0.05, 6.3], [x * 0.9, -6.5, -0.4]], [0.18, 0.2], d ? 4 : 6), tube([[x, 0.05, 3.3], [x * 0.94, -4.4, -0.6]], [0.16, 0.18], d ? 4 : 6));
  for (const x of [-2.3, 2.3]) { for (const z of [-3.4, -0.6, 2.2, 4.8, 6.8]) posts.push(xf(block(0.13, 1.25, 0.13, { y0: 0.3 }), { p: [x, 0, z] })); posts.push(xf(block(0.1, 0.1, 10.5), { p: [x, 1.46, 1.7] })); if (!d) posts.push(xf(block(0.06, 0.08, 10.3), { p: [x, 0.95, 1.7] })); }
  // In front: a stump of rail on one side, and on the other what is left of it hanging down.
  posts.push(xf(block(1.5, 0.1, 0.1), { p: [-1.55, 1.46, 6.8] }), xf(block(1.4, 0.09, 0.09), { p: [2.0, 0.75, 6.95], r: [0, 0, 1.15] }));
  const out: Prop = [part(join(...boards), plank), part(join(...beams, ...posts), timber)];
  // The glass, the chart, the flag. The flag is the Host's; the pole is older.
  out.push(part(join(...[0, 1, 2].map((i) => tube([[Math.sin(i * 2.1) * 0.42 - 0.7, 0.4, Math.cos(i * 2.1) * 0.42 + 5.2], [-0.7, 1.72, 5.2]], [0.035, 0.03], 4))), timber), part(join(tube([[-0.7, 1.72, 4.75], [-0.7, 1.84, 5.3]], [0.07, 0.085], d ? 5 : 8), tube([[-0.7, 1.84, 5.3], [-0.68, 1.95, 5.95]], [0.1, 0.115], d ? 5 : 8)), brass));
  if (!d) out.push(part(join(xf(block(1.3, 0.07, 0.8), { p: [1.35, 1.12, 1.2], r: [0.12, 0, 0] }), ...[[0.8, 0.95], [1.9, 0.95], [0.8, 1.5], [1.9, 1.5]].map(([x, z]) => xf(block(0.07, 0.72, 0.07, { y0: 0.38 }), { p: [x!, 0, z!] }))), old), part(xf(block(1.05, 0.02, 0.62), { p: [1.35, 1.17, 1.2], r: [0.12, 0.06, 0] }), pale), part(xf(loft([{ y: -0.13, r: 0.1 }, { y: 0.1, r: 0.12 }], { n: 6 }), { p: [-2.3, 1.72, -3.4] }), lit));
  out.push(part(tube([[2.3, 0.2, -3.8], [2.34, 6.6, -3.8]], [0.09, 0.05], 6), old), part(xf(cloth({ w0: 1.3, w1: 1.15, len: 2.5, cols: d ? 1 : 3, rows: d ? 2 : 6, thick: 0.02 }), { p: [1.68, 6.4, -3.8] }), { c: '#5b6068', v: 0.07, surf: 'cloth', sway: (_x, y) => Math.max(0, 6.3 - y) * 0.1 }));
  return out;
}

// ── Redsash Hold ────────────────────────────────────────────────────────────────
/** A mast from somebody's ship. Every one of them has hung a sash on it, and when one of them does not come back it stays there and goes brown. */
export function sashMast(_v: number, d: Detail): Prop {
  const r = mulberry32(3), H = 11.5, out: Prop = [part(join(tube([[0, -0.6, 0], [0.05, H * 0.6, 0.05], [0.12, H, 0]], [0.3, 0.22, 0.1], d ? 6 : 10), tube([[-3.1, 8.1, 0.2], [0, 8.35, 0.1], [3.1, 8.0, 0.1]], [0.08, 0.13, 0.08], 6), tube([[-2.1, 10.1, 0.1], [2.2, 10.0, 0]], [0.09, 0.08], 6), xf(loft([{ y: 0, r: 0.75 }, { y: 0.5, r: 0.9 }, { y: 0.6, r: 0.82 }], { n: 8 }), { p: [0.05, 8.9, 0.05] })), timber)];
  const bright: Poly[] = [], brown: Poly[] = [], n = d ? 9 : 34;
  for (let i = 0; i < n; i++) { const up = i % 3, w = 0.16 + r() * 0.12, len = 1.0 + r() * 1.7, x = up === 0 ? (r() - 0.5) * 6 : up === 1 ? (r() - 0.5) * 4.2 : (r() - 0.5) * 0.7, y = up === 0 ? 8.1 : up === 1 ? 10 : 2.2 + r() * 4.6, z = up === 2 ? 0.28 : 0.12; (r() < 0.62 ? bright : brown).push(xf(cloth({ w0: d ? w * 1.6 : w, w1: (d ? 1.6 : 1) * w * 1.2, len, cols: 1, rows: d ? 1 : 4, thick: 0.012 }), { p: [x, y, z], r: [0, (r() - 0.5) * 1.6, (r() - 0.5) * 0.16] })); }
  const sway = (_x: number, y: number): number => (y > 8.2 ? Math.max(0, 10 - y) : Math.max(0, 8.1 - y)) * 0.07;
  out.push(part(join(...bright), { ...red, sway }), part(join(...brown), { c: '#5b3a30', v: 0.1, surf: 'cloth', sway }));
  out.push(part(join(...[0, 1, 2, 3].map((i) => { const a = 0.6 + i * 1.571; return rope([[0.08, 8.7, 0], [Math.sin(a) * 2.6, 4.0, Math.cos(a) * 2.6], [Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6]], d ? 0.04 : 0.03); })), { c: '#8a7852', v: 0.05, surf: 'none' }));
  // Round the foot: boots, helmets, a drum. Nobody touches them.
  if (!d) out.push(part(join(...Array.from({ length: 12 }, (_, i) => { const a = i * 0.55, q = 0.75 + r() * 0.5; return xf(i % 3 ? join(xf(block(0.14, 0.34, 0.15, { y0: 0 }), {}), xf(block(0.13, 0.12, 0.32, { y0: 0 }), { p: [0, 0, 0.08] })) : loft([{ y: 0, r: 0.17 }, { y: 0.14, r: 0.16 }, { y: 0.27, r: 0.04 }], { n: 7 }), { p: [Math.sin(a) * q, 0, Math.cos(a) * q], r: [0, r() * 6, 0] }); })), { c: (f) => (f.g % 3 ? '#4b3a2c' : '#5d6066'), v: 0.1, top: 0.16, surf: 'none' }), part(join(xf(loft([{ y: 0, r: 0.42 }, { y: 0.55, r: 0.42 }], { n: 10 }), { p: [-1.05, 0, 0.6] })), { c: (f) => (f.ny > 0.8 ? '#c9b990' : '#8b2f2a'), v: 0.05, surf: 'none' }));
  return out;
}
/** Doors. Church doors, cellar doors, a green one with a brass knocker: a wall made out of everywhere they have been. Four metres a piece. */
export function doorWall(v: number, d: Detail): Prop {
  const r = mulberry32(v * 9 + 2), hues = ['#5a6b4c', '#6d4a34', '#8a5b3a', '#4f6673', '#7d3a30', '#a08a5c', '#54483a', '#6a5a72'], out: Prop = [part(join(...[-2, 2].map((x) => xf(block(0.22, 3.3, 0.22, { y0: -0.4 }), { p: [x, 0, -0.08] })), xf(block(4.2, 0.16, 0.14), { p: [0, 2.3, -0.12] })), timber)], irons: Poly[] = [], ribs: Poly[] = [];
  let x = -1.95, i = v; while (x < 1.75) { const w = Math.min(1.95 - x, 0.8 + r() * 0.42), h = 2.0 + r() * 0.75, tilt = (r() - 0.5) * 0.07, lying = !d && r() < 0.12, at: V3 = [x + w / 2, 0, 0.03 + (i % 2) * 0.05]; out.push(part(xf(block(w * 0.98, h, 0.09, { y0: -0.05 }), { p: at, r: [0, 0, lying ? 0.13 : tilt] }), { c: hues[(i * 3 + v * 4) % hues.length]!, v: 0.08, top: 0.1, surf: 'timber' }));
    if (!d) { ribs.push(xf(block(w * 0.9, 0.12, 0.05), { p: [at[0], h * 0.25, at[2] + 0.06] }), xf(block(w * 0.9, 0.12, 0.05), { p: [at[0], h * 0.75, at[2] + 0.06] })); irons.push(xf(rock(r, 0.06, { detail: 0, cuts: 0 }), { p: [at[0] + w * 0.34, h * 0.48, at[2] + 0.1] }), xf(block(w * 0.5, 0.05, 0.03), { p: [at[0] - w * 0.2, h * 0.75, at[2] + 0.1] })); } x += w; i++; }
  if (!d) out.push(part(join(...ribs), old), part(join(...irons), iron));
  return out;
}
/** Their hall has a roof of carpets, because carpets were what the last wagon had in it. */
export function carpetRoof(_v: number, d: Detail): Prop {
  const W = 9, D = 6.6, posts: Poly[] = [], out: Prop = []; for (const x of [-W / 2, 0, W / 2]) posts.push(tube([[x, -0.3, -D / 2], [x, 2.8, -D / 2]], [0.12, 0.1], 5), tube([[x, -0.3, D / 2], [x, 2.7, D / 2]], [0.12, 0.1], 5), tube([[x, x ? -0.3 : 2.6, 0], [x, 4.3, 0]], [0.14, 0.1], 6)); posts.push(tube([[-W / 2 - 0.5, 4.2, 0], [W / 2 + 0.5, 4.2, 0]], [0.1, 0.1], 5), tube([[-W / 2 - 0.3, 2.7, D / 2], [W / 2 + 0.3, 2.6, D / 2]], [0.08, 0.08], 5));
  out.push(part(join(...posts), timber));
  const hues = ['#8a2f2a', '#3f5260', '#a1803c', '#5d3448', '#4d5a38', '#93402c'], n = 4;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const cols = d ? 2 : 9, rows = d ? 2 : 9, w = W / n + 0.5, x0 = -W / 2 - 0.1 + (i * W) / n - 0.15, p: Poly = { p: [], f: [], g: [] }, hang = 0.5 + ((i * 7 + (s > 0 ? 3 : 0)) % 4) * 0.22, at = (a: number, b: number): V3 => { const u = a / cols, q = b / rows, z = q < 0.82 ? (q / 0.82) * (D / 2 + 0.15) : D / 2 + 0.2, y = q < 0.82 ? 4.32 - (q / 0.82) * 1.55 - 0.2 * Math.sin((q / 0.82) * Math.PI) - 0.1 * Math.sin(u * Math.PI) : 2.72 - ((q - 0.82) / 0.18) * hang; return [x0 + u * w, y + (i % 2) * 0.05, s * z]; };
    for (const l of [0.02, -0.02]) for (let a = 0; a <= cols; a++) for (let b = 0; b <= rows; b++) { const [x, y, z] = at(a, b); p.p.push(x, y + l, z); }
    const m = rows + 1, half = (cols + 1) * m; let g = 0; for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) { const q = a * m + b, e = q + 1, c = q + m, f = c + 1; const up = s > 0 ? [q, e, c, e, f, c] : [q, c, e, e, c, f], dn = s > 0 ? [half + q, half + c, half + e, half + e, half + c, half + f] : [half + q, half + e, half + c, half + e, half + f, half + c]; p.f.push(...up, ...dn); p.g.push(g, g, g + 1, g + 1); g += 2; }
    const hue = hues[(i * 2 + (s > 0 ? 1 : 0)) % hues.length]!; out.push(part(p, { c: (f) => { const u = Math.floor(f.g / 2 / rows), b = Math.floor(f.g / 2) % rows; return d ? hue : u === 0 || u === cols - 1 || b === 0 || b === rows - 1 ? '#8f7a50' : u === 1 || u === cols - 2 || b === 1 || b === rows - 2 ? '#3a2a28' : (u + b) % 3 ? hue : '#a58d5c'; }, v: 0.05, top: 0.12, surf: 'cloth' }));
  }
  if (!d) out.push(part(join(...[-2.6, 0.2, 2.9].map((x) => xf(loft([{ y: -0.15, r: 0.11 }, { y: 0.12, r: 0.13 }], { n: 6 }), { p: [x, 2.35, D / 2] }))), lit));
  return out;
}

// ── The Barrowfield ─────────────────────────────────────────────────────────────
/** Older than the graves, and older than the barrows. They lean the way the wind has blown since. */
export function menhir(v: number, d: Detail): Prop {
  const r = mulberry32(v * 17 + 4), h = [4.6, 3.4, 5.6, 2.7][v]!, out: Prop = [part(xf(rock(r, 1, { detail: d ? 1 : 2, cuts: 9, rough: 0.12, depth: 0.62 }), { p: [0.1, h * 0.46, 0], s: [0.95, h * 0.62, 0.55], r: [0.05, v, 0.09 + v * 0.02] }), lichen)];
  if (!d) out.push(part(join(...Array.from({ length: 5 }, () => { const a = r() * TAU; return xf(rock(r, 0.2 + r() * 0.2, { detail: 0, cuts: 4 }), { p: [Math.sin(a) * 1.0, 0.05, Math.cos(a) * 0.8] }); })), lichen), ...(v === 2 ? [part(join(...[1.2, 1.7, 2.3].map((y, i) => xf(loft([{ y: 0, r: 0.24 - i * 0.03 }, { y: 0.03, r: 0.24 - i * 0.03 }], { n: 10 }), { p: [0.05 + i * 0.05, y, 0.6 - i * 0.03], r: [Math.PI / 2 - 0.08, 0, 0] }))), { c: '#3f3d38', v: 0.04, surf: 'none' })] : []));
  return out;
}
/** Two of them, and a third laid across: whoever goes in under it is counted, says Cassian, and whoever comes out as well, and the numbers have never agreed. */
export function barrowDoor(_v: number, d: Detail): Prop {
  const r = mulberry32(66), big = (x: number, y: number, s: V3, turn: V3): Poly => xf(rock(r, 1, { detail: d ? 1 : 2, cuts: 10, rough: 0.1, depth: 0.6 }), { p: [x, y, 0], s, r: turn }), out: Prop = [part(join(big(-3.3, 2.5, [1.15, 3.7, 0.95], [0, 0.3, 0.05]), big(3.3, 2.4, [1.1, 3.6, 0.95], [0, -0.4, -0.06]), big(0.1, 5.7, [5.0, 0.85, 1.05], [0.03, 0.02, 0.03])), lichen)];
  // Skulls along the top, a lantern on a chain, and offerings at both feet.
  out.push(part(join(...(d ? [-2, 0.4, 2.2] : [-3.1, -2.2, -1.1, 0.1, 1.0, 2.3, 3.2]).map((x, i) => join(xf(rock(r, 0.24, { detail: 1, cuts: 0, squash: [0.85, 1, 1.05] }), { p: [x, 6.42 - (x * 0.2) ** 2 * 1.5 + Math.sin(i * 2) * 0.05, 0.3] }), xf(block(0.2, 0.15, 0.16), { p: [x, 6.22 - (x * 0.2) ** 2 * 1.5, 0.47] })))), bone));
  out.push(part(xf(loft([{ y: -0.26, r: 0.15 }, { y: 0.16, r: 0.18 }], { n: 6 }), { p: [0, 3.9, 0] }), { ...lit, c: '#a9d6c4' }), part(join(tube([[0, 5.1, 0], [0, 4.2, 0]], [0.025, 0.025], 4), xf(loft([{ y: 0, r: 0.24 }, { y: 0.16, r: 0.05 }], { n: 6 }), { p: [0, 4.08, 0] }), xf(block(0.32, 0.05, 0.32), { p: [0, 3.62, 0] })), iron));
  if (!d) out.push(part(join(...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => xf(loft([{ y: 0, r: 0.07 }, { y: 0.2 + (i % 3) * 0.1, r: 0.055 }], { n: 6 }), { p: [s * (2.2 + (i % 2) * 0.24), 0, 0.75 + i * 0.16] })))), pale), part(join(...[-1, 1].flatMap((s) => [0, 2].map((i) => xf(loft([{ y: 0, r: 0.02 }, { y: 0.05, r: 0.04 }, { y: 0.14, r: 0.005 }], { n: 5 }), { p: [s * (2.2 + (i % 2) * 0.24), 0.22 + (i % 3) * 0.1, 0.75 + i * 0.16] })))), lit));
  return out;
}
/** Somebody has to find the way home: a lantern on a crook, twice as tall as a man, with a green light in it. */
export function graveLight(v: number, d: Detail): Prop {
  const H = 3.9 + v * 0.4; return [part(join(tube([[0, -0.4, 0], [0.04, H * 0.75, 0], [0.12, H, 0], [0.5, H + 0.28, 0], [0.86, H + 0.02, 0]], [0.075, 0.06, 0.05, 0.045, 0.035], d ? 4 : 6), xf(loft([{ y: 0, r: 0.2 }, { y: 0.16, r: 0.04 }], { n: 6 }), { p: [0.86, H - 0.2, 0] }), xf(block(0.28, 0.04, 0.28), { p: [0.86, H - 0.62, 0] })), iron), part(xf(loft([{ y: -0.18, r: 0.11 }, { y: 0.18, r: 0.13 }], { n: 6 }), { p: [0.86, H - 0.4, 0] }), { ...lit, c: '#a9d6c4' }), part(xf(rock(mulberry32(v + 4), 0.42, { detail: d ? 0 : 1, cuts: 5, squash: [1, 0.6, 1] }), { p: [0, 0.05, 0] }), lichen)];
}

// ── Northwatch ──────────────────────────────────────────────────────────────────
/** The shields of the watch, on a rail before the hall. Those who are out have theirs with them. Those that are hung in black will not be fetched. */
export function shieldRail(v: number, d: Detail): Prop {
  const r = mulberry32(v + 8), out: Prop = [part(join(...[-2, 0, 2].map((x) => xf(block(0.15, 1.95, 0.15, { y0: -0.35 }), { p: [x, 0, 0] })), xf(block(4.2, 0.12, 0.14), { p: [0, 1.52, 0] }), xf(block(4.1, 0.1, 0.1), { p: [0, 0.62, 0] })), timber)], faces: Poly[] = [], rims: Poly[] = [], black: Poly[] = [];
  for (let i = 0; i < 6; i++) { if ((i + v) % 5 === 3) continue; const x = -1.66 + i * 0.665, dead = (i * 3 + v) % 4 === 1, t = { p: [x, 1.08, 0.14] as V3, r: [Math.PI / 2 - 0.14, 0, 0] as V3 }; faces.push(xf(loft([{ y: 0, r: 0.3 }, { y: 0.07, r: 0.24 }, { y: 0.11, r: 0.02 }], { n: d ? 7 : 12 }), t)); if (!d) rims.push(xf(loft([{ y: -0.02, r: 0.33 }, { y: 0.04, r: 0.33 }, { y: 0.04, r: 0.28 }], { n: 12, capTop: false }), t), xf(rock(r, 0.08, { detail: 0, cuts: 0 }), { p: [x, 1.08, 0.27] })); if (dead) black.push(xf(cloth({ w0: 0.5, w1: 0.44, len: 0.95, cols: 2, rows: d ? 1 : 4, thick: 0.02 }), { p: [x, 1.58, 0.3], r: [0.04, 0, 0] })); }
  out.push(part(join(...faces), { c: (f) => (Math.floor(Math.atan2(f.y - 1.08, 0.001 + f.x - Math.round((f.x + 1.66) / 0.665) * 0.665 + 1.66) * 1.28 + 8) % 2 ? '#38566a' : '#c2b28c'), v: 0.05, top: 0.1, surf: 'none' }), part(join(...black), { c: '#1f1c22', v: 0.05, surf: 'cloth', sway: (_x, y) => Math.max(0, 1.5 - y) * 0.05 })); if (rims.length) out.push(part(join(...rims), iron));
  return out;
}
/** The map of the vale on a cartwheel, under a sail. Red pins are the Host, blue pins are the watch. They have run out of red. */
export function warTable(_v: number, d: Detail): Prop {
  const r = mulberry32(21), out: Prop = [part(join(xf(loft([{ y: 0.86, r: 1.35 }, { y: 0.98, r: 1.35 }], { n: d ? 9 : 16 }), {}), tube([[0, -0.1, 0], [0, 0.88, 0]], [0.26, 0.2], 7), xf(block(1.5, 0.12, 0.2), { p: [0, 0.06, 0] }), xf(block(0.2, 0.12, 1.5), { p: [0, 0.06, 0] })), plank), part(xf(loft([{ y: 0, r: 1.16 }, { y: 0.015, r: 1.16 }], { n: d ? 7 : 11 }), { p: [0, 0.985, 0], r: [0, 0.3, 0] }), { c: (f) => (f.ny > 0.5 ? '#cdbd92' : '#a89a74'), v: 0.05, surf: 'none' })];
  out.push(part(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => tube([[x * 2.3, -0.2, z * 1.9], [x * 2.2, z > 0 ? 2.95 : 2.35, z * 1.85]], [0.09, 0.07], 5)))), timber)); const S = d ? 2 : 6, p: Poly = { p: [], f: [], g: [] }, at = (i: number, k: number): V3 => { const u = i / S, w = k / S; return [-2.5 + u * 5, 2.32 + w * 0.62 - 0.3 * Math.sin(u * Math.PI) * Math.sin(w * Math.PI), -2.1 + w * 4.2]; };
  for (const l of [0.025, -0.025]) for (let i = 0; i <= S; i++) for (let k = 0; k <= S; k++) { const [x, y, z] = at(i, k); p.p.push(x, y + l, z); } const m = S + 1, half = m * m; let g = 0; for (let i = 0; i < S; i++) for (let k = 0; k < S; k++) { const a = i * m + k, b = a + 1, c = a + m, e = c + 1; p.f.push(a, b, c, b, e, c, half + a, half + c, half + b, half + b, half + c, half + e); p.g.push(g, g, g + 1, g + 1); g += 2; }
  out.push(part(p, { c: (f) => (f.x > -0.5 && f.x < 0.5 ? '#c2b28c' : '#38566a'), v: 0.06, top: 0.14, surf: 'cloth' }));
  if (!d) { const pins = (hue: string, n: number, sx: number): Prop[number] => part(join(...Array.from({ length: n }, () => { const a = r() * TAU, q = r() * 0.9; return xf(loft([{ y: 0, r: 0.012 }, { y: 0.12, r: 0.03 }, { y: 0.17, r: 0.01 }], { n: 5 }), { p: [Math.sin(a) * q + sx, 1.0, Math.cos(a) * q * 0.8 - 0.1] }); })), { c: hue, v: 0.03, surf: 'none' }); out.push(pins('#a8322a', 15, 0.05), pins('#38708c', 5, -0.3), part(join(...[[1.9, 0.6], [-1.8, 0.8], [0.4, 1.95]].map(([x, z]) => xf(join(loft([{ y: 0.42, r: 0.24 }, { y: 0.5, r: 0.24 }], { n: 7 }), ...[0, 2.1, 4.2].map((a) => tube([[Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22], [Math.sin(a) * 0.12, 0.44, Math.cos(a) * 0.12]], [0.03, 0.03], 4))), { p: [x!, 0, z!] }))), old), part(join(tube([[-2.1, 2.2, 1.8], [-1.7, 2.1, 1.5]], [0.02, 0.02], 4)), iron), part(xf(loft([{ y: -0.14, r: 0.1 }, { y: 0.1, r: 0.12 }], { n: 6 }), { p: [0.7, 1.15, -0.6] }), lit)); }
  return out;
}

// ── Stillmere ───────────────────────────────────────────────────────────────────
/** Boards on piles, three paces to a piece, for shores that cannot make up their mind. One walks on them (vale/decks.ts). */
export function boardwalk(v: number, d: Detail): Prop {
  const r = mulberry32(v + 33), n = d ? 4 : 13, L = 6, boards: Poly[] = [], piles: Poly[] = []; for (let i = 0; i < n; i++) { if (!d && v === 1 && i === 7) continue; const w = L / n; boards.push(xf(block(2.15 + r() * 0.2, 0.08, w * (d ? 1 : 0.88)), { p: [(r() - 0.5) * 0.1, 0.36 + (r() - 0.5) * 0.02, -L / 2 + (i + 0.5) * w], r: [0, (r() - 0.5) * 0.05, (r() - 0.5) * 0.02] })); }
  for (const z of [-2.2, 1.0]) for (const s of [-1, 1]) piles.push(tube([[s * 1.02, -2.6, z], [s * 1.0, 0.5 + r() * (r() < 0.4 ? 0.9 : 0.2), z]], [0.13, 0.11], d ? 4 : 6)); piles.push(...[-0.75, 0.75].map((x) => xf(block(0.14, 0.16, L), { p: [x, 0.24, 0] })));
  return [part(join(...boards), { c: (f) => (f.g % 5 ? '#8b8172' : '#756b5d'), v: 0.1, top: 0.16, surf: 'timber' }), part(join(...piles), tar)];
}
/** The way into the village: a boat sawn in two, both halves on end, and between them a net with floats of green glass. */
export function lakeGate(_v: number, d: Detail): Prop {
  const out: Prop = [], H = 5.4; for (const s of [-1, 1]) {
    const n = d ? 5 : 9, k = d ? 4 : 7, p: Poly = { p: [], f: [], g: [] }, at = (i: number, j: number): V3 => { const t = i / n, a = (j / k - 0.5) * Math.PI, w = 1.0 * Math.sqrt(Math.max(0.01, 1 - t ** 2.2)); return [s * (3.1 + 0.0) + Math.sin(a) * w * 0.95, -0.2 + t * (H + 0.2), -Math.cos(a) * w * 0.8 + 0.2 + t * 0.5]; };
    for (const l of [1, 0.9]) for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const [x, y, z] = at(i, j); p.p.push(s * 3.1 + (x - s * 3.1) * l, y, z + (1 - l) * 0.7); }
    const m = k + 1, half = (n + 1) * m; let g = 0; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * m + j, b = a + 1, c = a + m, e = c + 1; p.f.push(a, c, b, b, c, e, half + a, half + b, half + c, half + b, half + e, half + c); p.g.push(g, g, g + 1, g + 1); g += 2; }
    out.push(part(p, { c: (f) => (f.g % 4 < 2 ? (s > 0 ? '#3f5f6b' : '#6b4a35') : (s > 0 ? '#36525d' : '#5a3e2c')), v: 0.08, top: 0.1, surf: 'timber' }), part(join(...(d ? [0.9] : [0.7, 1.7, 2.7, 3.6]).map((y) => xf(block(1.7 * Math.sqrt(1 - (y / H) ** 2.2), 0.09, 0.3), { p: [s * 3.1, y, 0.1 + y * 0.09] })), tube([[s * 3.1, -0.3, -0.72], [s * 3.1, H * 0.6, -0.4], [s * 3.1, H + 0.3, 0.62]], [0.1, 0.09, 0.05], 5)), old));
  }
  // The net between them, higher than a mast is carried, and the floats in it.
  const sag = (x: number, k: number): V3 => [x, 5.05 - k * 0.42 - 0.75 * (1 - (x / 3.1) ** 2) + k * 0.12 * (x / 3.1) ** 2, 0.55], net: Poly[] = [], cols = d ? 6 : 14; for (let k = 0; k < (d ? 2 : 4); k++) net.push(rope(Array.from({ length: cols + 1 }, (_, i) => sag(-3.1 + (i / cols) * 6.2, k)), k ? 0.014 : 0.035)); if (!d) for (let i = 1; i < cols; i++) net.push(rope([sag(-3.1 + (i / cols) * 6.2, 0), sag(-3.1 + ((i + 0.4) / cols) * 6.2, 3)], 0.012));
  out.push(part(join(...net), { c: '#8d7c5c', v: 0.05, surf: 'none' })); const r = mulberry32(2); out.push(part(join(...[-2.4, -1.5, -0.6, 0.4, 1.3, 2.3].map((x, i) => { const [a, b, c] = sag(x, i % 2 ? 3 : 2.3); return xf(rock(r, 0.17, { detail: 1, cuts: 0, rough: 0 }), { p: [a, b - 0.1, c + 0.05] }); })), { c: (f) => (f.x > 0 ? '#5fa595' : '#7fb8a0'), v: 0.05, top: 0.4, glow: 0.16, surf: 'none' }));
  if (!d) out.push(part(xf(loft([{ y: -0.16, r: 0.11 }, { y: 0.12, r: 0.13 }], { n: 6 }), { p: [-2.1, 2.5, 0.35] }), lit), part(xf(block(1.9, 0.5, 0.08), { p: [3.1, 1.6, 0.75], r: [0.05, 0, 0.03] }), plank), part(join(...[0.08, -0.1].map((y, i) => xf(block(1.3 - i * 0.4, 0.06, 0.02), { p: [3.05, 1.6 + y, 0.8] }))), pale));
  return out;
}
/** Sails hung up to dry between a mast and the ground: brown, ochre, one with a patch in the shape of a fish. */
export function dryingSail(v: number, d: Detail): Prop {
  const H = 6.6, hue = ['#8a4a30', '#b08a48', '#6b5a48'][v]!, S = d ? 2 : 7, p: Poly = { p: [], f: [], g: [] }, at = (i: number, k: number): V3 => { const t = i / S, u = k / S, w = 3.6 * (1 - t * 0.94); return [0.16 + u * w, 1.0 + t * (H - 1.5) + u * 0.5 * (1 - t), 0.35 * Math.sin(u * Math.PI) * Math.sin(t * Math.PI + 0.4)]; };
  for (const l of [0.02, -0.02]) for (let i = 0; i <= S; i++) for (let k = 0; k <= S; k++) { const [x, y, z] = at(i, k); p.p.push(x, y, z + l); } const m = S + 1, half = m * m; let g = 0; for (let i = 0; i < S; i++) for (let k = 0; k < S; k++) { const a = i * m + k, b = a + 1, c = a + m, e = c + 1; p.f.push(a, b, c, b, e, c, half + a, half + c, half + b, half + b, half + c, half + e); p.g.push(g, g, g + 1, g + 1); g += 2; }
  const out: Prop = [part(join(tube([[0, -0.6, 0], [0.04, H, 0]], [0.12, 0.06], 6), tube([[0.05, 1.0, 0], [3.9, 1.5, 0]], [0.06, 0.05], 5)), old), part(p, { c: (f) => (!d && v === 1 && f.y > 2.3 && f.y < 3.2 && f.x > 0.9 && f.x < 1.9 ? '#7a5a34' : hue), v: 0.06, top: 0.1, surf: 'cloth', sway: (x, y) => Math.max(0, x - 0.2) * 0.03 * Math.max(0, H - y) * 0.25 })];
  out.push(part(join(rope([[0.04, H, 0], [-1.2, 3, 0.8], [-2.3, 0, 1.5]], 0.025), rope([[0.04, H, 0], [-1.2, 3, -0.9], [-2.2, 0, -1.7]], 0.025), rope([[3.85, 1.5, 0], [4.3, 0, 0.3]], 0.025)), { c: '#8d7c5c', v: 0.05, surf: 'none' }));
  return out;
}
/** The watch's kettle: three spears that are no good for anything else, a chain, and stew. There is always somebody who says that yesterday's was better. */
export function watchKettle(_v: number, d: Detail): Prop {
  const r = mulberry32(5), out: Prop = [part(join(...[0, 1, 2].map((i) => { const a = 0.5 + i * 2.094; return tube([[Math.sin(a) * 1.05, -0.1, Math.cos(a) * 1.05], [-Math.sin(a) * 0.12, 2.35, -Math.cos(a) * 0.12]], [0.05, 0.035], d ? 4 : 6); })), timber), part(join(tube([[0, 2.1, 0], [0, 1.15, 0]], [0.025, 0.025], 4), xf(loft([{ y: -0.42, r: 0.24 }, { y: -0.2, r: 0.46 }, { y: 0.05, r: 0.42 }, { y: 0.12, r: 0.47 }, { y: 0.1, r: 0.4 }], { n: d ? 7 : 12, capTop: false }), { p: [0, 1.0, 0] })), iron), part(xf(loft([{ y: 0, r: 0.4 }, { y: 0.02, r: 0.39 }], { n: 9 }), { p: [0, 1.03, 0] }), { c: '#8a5a2c', v: 0.06, surf: 'none' })];
  out.push(part(join(...Array.from({ length: d ? 2 : 5 }, (_, i) => xf(tube([[-0.42, 0, 0], [0.42, 0.06, 0]], [0.08, 0.06], 5), { p: [0, 0.1, 0], r: [0, i * 1.3, 0] }))), { c: '#2b2320', v: 0.06, surf: 'none' }), part(join(...Array.from({ length: 3 }, (_, i) => xf(loft([{ y: 0, r: 0.13 }, { y: 0.16, r: 0.16 }, { y: 0.5 + i * 0.08, r: 0.01 }], { n: 5 }), { p: [Math.sin(i * 2.1) * 0.14, 0.1, Math.cos(i * 2.1) * 0.14] }))), { c: '#ff9a35', v: 0.1, glow: 1.1, surf: 'none' }));
  if (!d) out.push(part(join(xf(block(1.5, 0.07, 0.42), { p: [1.75, 0.55, 0.3], r: [0, 0.9, 0] }), xf(block(0.3, 0.55, 0.3, { y0: 0 }), { p: [1.55, 0, 0.55] }), xf(block(0.3, 0.55, 0.3, { y0: 0 }), { p: [1.95, 0, 0.05] }), ...Array.from({ length: 5 }, (_, i) => xf(loft([{ y: 0, r: 0.07 }, { y: 0.08, r: 0.12 }], { n: 7 }), { p: [1.42 + i * 0.16, 0.59, 0.66 - i * 0.18 + r() * 0.04] })), tube([[0.25, 1.1, 0.1], [0.62, 1.72, 0.3]], [0.03, 0.025], 4)), plank));
  return out;
}

// ── Ways up ─────────────────────────────────────────────────────────────────────
/** One step of a stair that was made for processions. Each lies on its own piece of hill, so the whole follows the ground and sags where that has gone. */
export function broadStep(v: number, d: Detail): Prop {
  const r = mulberry32(v * 7 + 3), slab: Paint = { c: (f) => (f.ny > 0.7 ? (f.g % 5 === 0 ? '#7f8064' : '#928b80') : '#6e685f'), v: 0.08, top: 0.12, surf: 'stone' }, b = d ? {} : { bev: 0.05 }, cut = [0.4, -0.9, 1.3][v]!, W = 2.7, parts: Poly[] = [];
  if (v !== 2) parts.push(xf(block(W + cut, 0.62, 1.3, { y0: -0.42, ...b }), { p: [-(W - cut) / 2 - 0.03, 0, 0], r: [0, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05] }));
  parts.push(xf(block(W - cut, 0.62, 1.28, { y0: -0.42, ...b }), { p: [(W + cut) / 2 + 0.03, -0.03, (r() - 0.5) * 0.1], r: [(r() - 0.5) * 0.08, (r() - 0.5) * 0.12, (r() - 0.5) * 0.08] }));
  if (v === 2) parts.push(...Array.from({ length: d ? 2 : 5 }, (_, i) => xf(block(0.4 + r() * 0.7, 0.35, 0.4 + r() * 0.5, b), { p: [-2.3 + i * 0.6, 0.02, (r() - 0.5) * 0.9], r: [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5] })));
  return [part(join(...parts), slab)];
}
/** A log across a footpath with stones behind it: how people who carry things up a hill every day make a hill shorter. */
export function logStep(v: number, d: Detail): Prop {
  const r = mulberry32(v + 41), w = 1.25; return [part(join(tube([[-w - 0.15, 0.04, 0], [w + 0.1, 0.06 + v * 0.02, 0.04]], [0.13, 0.115], d ? 4 : 7), ...[-w + 0.1, w - 0.15].map((x) => xf(block(0.09, 0.5, 0.09, { y0: -0.3 }), { p: [x, 0, 0.17] }))), { c: (f) => (Math.abs(f.nx) > 0.8 ? '#a07f55' : '#5d4b38'), v: 0.1, top: 0.12, surf: 'timber' }), ...(d ? [] : [part(join(...Array.from({ length: 7 }, (_, i) => xf(rock(r, 0.13 + r() * 0.08, { detail: 0, cuts: 3, squash: [1.3, 0.5, 1] }), { p: [-w + 0.2 + i * 0.36, 0.05, -0.22 - r() * 0.14] }))), { c: '#8d877a', v: 0.08, top: 0.14, surf: 'stone' } as Paint)])];
}
