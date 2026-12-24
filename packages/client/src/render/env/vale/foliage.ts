import { mulberry32 } from '@frontier/shared';
import { card, join, loft, tube, xf, type Poly, type V3 } from '../../materials/geo/index.ts';
import { PAINTED, PAL } from '../../materials/index.ts';
import { vine } from '../kit/curve.ts';
import { createCover, type CoverKind, type Foliage } from '../frontier/foliage.ts';
import { flower, grassTuft, pebble } from '../kit/nature.ts';
import { part, type Prop } from '../kit/prop.ts';
import { SHARE, SHARES, type ValeCover } from './land.ts';

/** What grows underfoot, by area. Each kind only exists where its own country is; elsewhere it is not even submitted. */
const soft = (_x: number, y: number): number => Math.max(0, y) ** 1.4 * 0.62;

/** Tall grass out of three crossed cards: undergrowth for next to nothing. */
function tussock(h: number, w: number, seed: number, sway: number, tips = 1): Prop {
  const r = mulberry32(seed), out: Poly = { p: [], f: [], g: [], uv: [], crease: 0 };
  for (let i = 0; i < 3; i++) { const a = i * 1.05 + r() * 0.4, o = (r() - 0.5) * w * 0.35; card('tussock', [Math.cos(a) * o, -0.05, Math.sin(a) * o], [(r() - 0.5) * 0.35, 1, (r() - 0.5) * 0.35], [Math.sin(a), 0, Math.cos(a)], w, h * (0.85 + r() * 0.3), out); }
  return [part(out, { c: '#ffffff', v: 0.06, top: 0, flatUp: true, fade: [0, h * 0.7, 0.55 * tips], sway: (_x, y) => Math.max(0, y) ** 1.4 * sway })];
}

/** Sword-shaped blades bending outward from one root. `w` half width at the middle. */
function fronds(n: number, h: number, w: number, bend: number, seed: number): Poly {
  const r = mulberry32(seed), out: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.5, X = Math.sin(a), Z = Math.cos(a), l = h * (0.75 + r() * 0.45), at = (out_: number, y: number, side: number): V3 => [X * out_ - Z * side, y, Z * out_ + X * side];
    const a0 = at(0.03, -0.03, 0), m0 = at(bend * 0.42, l * 0.72, -w), m1 = at(bend * 0.42, l * 0.72, w), t = at(bend, l * 0.9, 0);
    // Both sides, or half of every fern would be missing.
    out.push({ p: [...a0, ...m0, ...m1, ...t], f: [0, 1, 2, 1, 3, 2, 0, 2, 1, 1, 2, 3], g: [0, 0, 1, 1] });
  }
  return join(...out);
}
const fern = (): Prop => [part(fronds(7, 0.62, 0.085, 0.62, 8), { c: '#ffffff', v: 0.05, top: 0, flatUp: true, fade: [0, 0.5, 0.5], sway: soft })];

/** Bracken: each frond a small fir bough, arching out from one root. */
function bracken(): Prop {
  const r = mulberry32(31), out: Poly = { p: [], f: [], g: [], uv: [], crease: 0 };
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + r() * 0.5, X = Math.sin(a), Z = Math.cos(a), rise = 0.55 + r() * 0.75, l = 0.95 + r() * 0.45; card('conifer', [X * 0.05, -0.04, Z * 0.05], [X, rise, Z], [-X * rise, 1, -Z * rise], l * 0.8, l, out); }
  return [part(out, { c: '#ffffff', v: 0.12, top: 0, flatUp: true, fade: [0, 0.7, 0.45], sway: soft })];
}

function reeds(): Prop {
  const r = mulberry32(12), tails: Poly[] = [], stems: Poly[] = [];
  for (let i = 0; i < 2; i++) { const a = i * 2.6 + r(), x = Math.sin(a) * 0.12, z = Math.cos(a) * 0.12, h = 1.35 + r() * 0.3; stems.push(tube([[x, -0.1, z], [x * 1.5, h, z * 1.5]], [0.013, 0.009], 3)); tails.push(xf(loft([{ y: -0.16, r: 0.02 }, { y: -0.12, r: 0.047 }, { y: 0.12, r: 0.043 }, { y: 0.2, r: 0.004 }], { n: 4, capTop: false }), { p: [x * 1.5, h, z * 1.5] })); }
  return [...tussock(1.45, 1.0, 12, 0.14), part(join(...stems), { c: '#8d8a4a', sway: (_x, y) => Math.max(0, y) * 0.16 }), part(join(...tails), { c: '#6b4226', v: 0.08, sway: (_x, y) => Math.max(0, y) * 0.16 })];
}

function mushrooms(cap: string, glow: number): Prop {
  const r = mulberry32(3), stems: Poly[] = [], caps: Poly[] = [];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + r(), d = i ? 0.13 + r() * 0.05 : 0, k = i ? 0.55 + r() * 0.25 : 1, p: V3 = [Math.sin(a) * d, 0, Math.cos(a) * d];
    stems.push(xf(loft([{ y: -0.03, r: 0.034 }, { y: 0.17, r: 0.024 }], { n: 5, capTop: false, capBot: false }), { p, s: k }));
    caps.push(xf(loft([{ y: 0.14, r: 0.04 }, { y: 0.15, r: 0.125 }, { y: 0.21, r: 0.095 }, { y: 0.26, r: 0.012 }], { n: 6 }), { p, s: k }));
  }
  return [part(join(...stems), { c: glow ? '#8fa4d8' : PAL.cream, v: 0.05 }), part(join(...caps), { c: cap, v: 0.07, top: 0.2, glow: glow ? (f) => (f.ny < -0.1 ? glow : glow * 0.55) : 0 })];
}

/** A cobweb on the ground: spokes and two rings, hardly thicker than a line. */
function cobweb(): Prop {
  const out: Poly = { p: [], f: [], g: [] }, line = (a: V3, b: V3, w: number) => {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, x = (-dz / l) * w, z = (dx / l) * w, i = out.p.length / 3;
    out.p.push(a[0] - x, a[1], a[2] - z, a[0] + x, a[1], a[2] + z, b[0] + x, b[1], b[2] + z, b[0] - x, b[1], b[2] - z); out.f.push(i, i + 1, i + 2, i, i + 2, i + 3); out.g.push(i, i);
  };
  const n = 7, at = (i: number, d: number): V3 => { const a = (i / n) * 6.283; return [Math.sin(a) * d * (1 + 0.18 * Math.sin(i * 2.4)), 0.05 + 0.05 * (1 - d), Math.cos(a) * d * (1 + 0.18 * Math.cos(i * 1.9))]; };
  for (let i = 0; i < n; i++) { line([0, 0.12, 0], at(i, 1), 0.007); for (const d of [0.34, 0.62, 0.88]) if ((i * 5 + d * 10) % 4 > 0.8) line(at(i, d), at(i + 1, d), 0.006); }
  return [part(out, { c: '#8f949c', v: 0, top: 0, flatUp: true, glow: 0.12, surf: 'none' })];
}

/** Nine stems with a nodding head each, the cheapest flower there is: it only counts by the hundred, and only if one can see it from a horse. */
function bells(): Prop {
  const r = mulberry32(61), green: Poly = { p: [], f: [], g: [] }, heads: Poly = { p: [], f: [], g: [] };
  const both = (o: Poly, pts: readonly number[]): void => { const i = o.p.length / 3, g = o.g.length, n = pts.length / 3; o.p.push(...pts, ...pts); for (let k = 1; k + 1 < n; k++) { o.f.push(i, i + k, i + k + 1, i + n, i + n + k + 1, i + n + k); o.g.push(g, g + 1); } };
  for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.42, x = Math.sin(a) * d, z = Math.cos(a) * d, h = 0.26 + r() * 0.16, t = r() * 6.283, u = Math.sin(t), w = Math.cos(t), lean = 0.05 + r() * 0.05; both(green, [x - w * 0.013, -0.03, z + u * 0.013, x + w * 0.013, -0.03, z - u * 0.013, x + u * lean, h, z + w * lean]); if (i % 3 === 0) both(green, [x - w * 0.03, -0.03, z + u * 0.03, x + w * 0.03, -0.03, z - u * 0.03, x + u * 0.2, h * 0.62, z + w * 0.2]); const s = 0.085 + r() * 0.035, hx = x + u * (lean + 0.03), hz = z + w * (lean + 0.03); both(heads, [hx, h + 0.05, hz, hx - w * s, h - 0.05, hz + u * s, hx, h - 0.17, hz, hx + w * s, h - 0.05, hz - u * s]); }
  return [part(green, { c: PAL.leaf, sway: soft, flatUp: true }), part(heads, { c: '#ffffff', v: 0.05, sway: soft, flatUp: true })];
}

function bramble(): Prop {
  const r = mulberry32(17), stems: Poly[] = [], twigs: Poly = { p: [], f: [], g: [], uv: [], crease: 0 };
  for (let i = 0; i < 3; i++) { const a = i * 2.2 + r(), X = Math.sin(a), Z = Math.cos(a), l = 0.5 + r() * 0.35; stems.push(vine([[0, -0.05, 0], [X * l * 0.3, 0.34 + r() * 0.16, Z * l * 0.3], [X * l * 0.85, 0.36, Z * l * 0.85], [X * l * 1.1, 0.08, Z * l * 1.1]], [0.026, 0.022, 0.016, 0.004], 4, 3)); }
  for (let i = 0; i < 3; i++) { const a = i * 1.05; card('twigs', [0, -0.05, 0], [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7], [Math.sin(a), 0, Math.cos(a)], 0.95, 0.75, twigs); }
  return [part(join(...stems), { c: '#4a3d44', v: 0.1, top: 0.25, surf: 'bark' }), part(twigs, { c: '#74525c', v: 0.12, top: 0, flatUp: true, sway: soft })];
}

/** Shares by area out of the cover textures; `hy` is the ground's height where a plant stands. */
const OWN = 'uniform sampler2D uCoverA, uCoverB, uCoverC;\nuniform float uDim;';
const A = 'vec4 ca = texture2D( uCoverA, uv ), cb = texture2D( uCoverB, uv ), cc = texture2D( uCoverC, uv );';

/** Painted look: a handful of flowers from one root, broad enough to be seen from the saddle, over a few low leaves. */
function posy(): Prop {
  const r = mulberry32(77), out: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }, stems: Poly[] = [], heads: Poly[] = [], hearts: Poly[] = [];
  for (let i = 0; i < 2; i++) card('tussock', [0, -0.04, 0], [0, 1, 0], [Math.sin(i * 1.6), 0, Math.cos(i * 1.6)], 0.42, 0.26, out);
  for (let i = 0; i < 6; i++) { const a = i * 2.4 + r(), d = 0.05 + 0.2 * Math.sqrt(i / 6), h = 0.2 + r() * 0.12, x = Math.sin(a) * d, z = Math.cos(a) * d, k = 0.055 + r() * 0.02; stems.push(tube([[x * 0.5, -0.03, z * 0.5], [x, h, z]], [0.012, 0.009], 3)); heads.push(xf(loft([{ y: 0, r: k * 0.35 }, { y: 0.022, r: k }, { y: 0.04, r: k * 0.55 }], { n: 6, capBot: false }), { r: [(r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7], p: [x, h, z] })); hearts.push(xf(loft([{ y: 0.035, r: k * 0.36 }, { y: 0.055, r: k * 0.12 }], { n: 5 }), { p: [x, h, z] })); }
  return [part(out, { c: PAL.leaf, v: 0, top: 0, flatUp: true, sway: soft }), part(join(...stems), { c: PAL.leaf, flatUp: true, sway: soft }), part(join(...heads), { c: '#ffffff', v: 0.03, flatUp: true, sway: soft }), part(join(...hearts), { c: PAL.brass, sway: soft })];
}

/** Painted look: a tuft of three broad blades' cards, a flower one can see, and most of the ground left alone. */
interface Fewer { count: number; scale: readonly [number, number]; prop?: () => Prop; live?: string; tint?: string }
/** Where tufts stand together: islands some paces across, with nothing between them. */
const ISLANDS = (from: number): string => ` alive *= smoothstep( ${from.toFixed(2)}, ${(from + 0.05).toFixed(2)}, n1( b * 0.17 + 7.0 ) * 0.7 + n1( b * 0.52 ) * 0.3 );`;
const SPARSE: Readonly<Record<string, Fewer>> = {
  'vale-grass': { count: 1900, scale: [0.7, 1.35], prop: () => tussock(0.46, 0.72, 3, 0.4, 1.1), live: ISLANDS(0.43), tint: ' vColor.rgb = color.rgb * gc.rgb * ( 1.22 + 0.24 * h1( b ) );' },
  tussock: { count: 520, scale: [0.9, 1.7], live: ISLANDS(0.52), tint: ' vColor.rgb = color.rgb * mix( gc.rgb * 1.38, vec3( 0.46, 0.50, 0.16 ), 0.25 * h1( b ) );' },
  'vale-flower': { count: 420, scale: [1.0, 1.7], prop: posy, live: ' alive *= step( 0.58, n1( b * 0.23 + 21.0 ) );' }, 'vale-pebble': { count: 40, scale: [1.6, 3.2] }, kerb: { count: 110, scale: [2.6, 5.5] }, verge: { count: 420, scale: [0.9, 1.6], live: ISLANDS(0.50), tint: ' vColor.rgb = color.rgb * gc.rgb * ( 1.25 + 0.25 * h1( b ) );' },
  wheat: { count: 1900, scale: [1.0, 1.4], tint: ' vColor.rgb = color.rgb * mix( vec3( 0.72, 0.50, 0.15 ), vec3( 0.93, 0.70, 0.26 ), n1( b * 0.23 ) ) * ( 0.94 + 0.12 * h1( b ) );' }, fern: { count: 240, scale: [0.45, 0.8], prop: bracken, tint: ' vColor.rgb = color.rgb * mix( vec3( 0.190, 0.300, 0.080 ), vec3( 0.310, 0.400, 0.120 ), h1( b ) );' }, bracken: { count: 230, scale: [0.6, 1.05], tint: ' vColor.rgb = color.rgb * mix( vec3( 0.170, 0.290, 0.085 ), vec3( 0.520, 0.320, 0.100 ), smoothstep( 0.62, 0.95, n1( b * 0.11 + 4.0 ) * 0.75 + h1( b ) * 0.35 ) );' }, bluebell: { count: 420, scale: [1.0, 1.7], prop: posy, live: ISLANDS(0.50) }, heather: { count: 900, scale: [1.0, 1.9] }, moorgrass: { count: 480, scale: [0.9, 1.7] }, mushroom: { count: 60, scale: [1.0, 2.0] }, reeds: { count: 700, scale: [0.9, 1.6] }, glowcap: { count: 130, scale: [1.4, 3] },
};
const sparser = (k: CoverKind): CoverKind => { const f = SPARSE[k.name]; return !PAINTED || !f ? k : { ...k, count: f.count, scale: f.scale, prop: f.prop?.() ?? k.prop, live: k.live + (f.live ?? ''), tint: k.tint + (f.tint ?? '') }; };

const KINDS: CoverKind[] = ([
  {
    name: 'vale-grass', prop: grassTuft(3, 0.46, 4), count: 4800, tile: 62, scale: [0.8, 1.8],
    live: `${A} alive = step( r, gc.a * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) );`,
    // Dead and pale among the graves, long and dark under the oaks.
    tint: 'vec3 g = mix( gc.rgb * 1.36, vec3( 0.34, 0.38, 0.13 ), 0.30 * cb.a ); g = mix( g, vec3( 0.24, 0.23, 0.18 ), cb.r * 0.6 ); vColor.rgb = color.rgb * g * ( 0.9 + 0.32 * h1( b ) );',
  },
  {
    // Rank grass where nobody mows: between the fields, under the trees, along every wall.
    name: 'tussock', prop: tussock(0.62, 0.85, 9, 0.32), count: 1700, tile: 62, scale: [0.65, 1.75],
    live: `${A} alive = step( r * 0.7 + 0.12, gc.a * ( 0.25 + n1( b * 0.11 + 13.0 ) ) ) * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) );`,
    tint: 'vec3 g = mix( gc.rgb * 1.5, vec3( 0.52, 0.47, 0.20 ), 0.10 + 0.5 * smoothstep( 0.45, 0.9, n1( b * 0.2 ) ) ); g = mix( g, vec3( 0.27, 0.255, 0.20 ), cb.r * 0.6 ); vColor.rgb = color.rgb * g * ( 0.85 + 0.35 * h1( b ) );',
  },
  {
    name: 'vale-flower', prop: flower(9, '#ffffff'), count: 900, tile: 62, scale: [0.95, 1.75],
    live: `${A} alive = step( 0.44, n1( b * 0.10 + 50.0 ) ) * step( r, cb.a + 0.15 * ca.g ) * step( 0.25, gc.a );`,
    tint: 'float q = n1( b * 0.06 + 9.0 ), s = h1( b + 3.0 ); vec3 pet = q < 0.32 ? vec3( 0.95, 0.93, 0.84 ) : q < 0.52 ? vec3( 0.98, 0.74, 0.14 ) : q < 0.66 ? vec3( 0.86, 0.14, 0.09 ) : vec3( 0.34, 0.40, 0.92 ); pet = s > 0.84 ? vec3( 0.95, 0.93, 0.84 ) : s < 0.08 ? vec3( 0.90, 0.48, 0.66 ) : pet; vColor.rgb = color.g > 0.8 ? color.rgb * pet : color.rgb;',
  },
  {
    name: 'vale-pebble', prop: pebble(5), count: 320, tile: 62, scale: [0.6, 2.4],
    live: `${A} alive = step( r, 0.28 + 0.6 * cb.b + 0.2 * ca.a + 0.2 * cb.r );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.95, 0.92, 0.88 ), gc.rgb * 1.5, 0.5 ) * ( 0.75 + 0.4 * h1( b ) );',
  },
  {
    name: 'wheat', prop: tussock(0.98, 0.95, 4, 0.5, 0.8), count: 2600, tile: 52, scale: [0.9, 1.3],
    live: `${A} alive = step( 0.3 + r * 0.3, ca.r );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.60, 0.42, 0.14 ), vec3( 0.86, 0.64, 0.25 ), n1( b * 0.23 ) ) * ( 0.88 + 0.26 * h1( b ) );',
  },
  {
    name: 'fern', prop: fern(), count: 620, tile: 62, scale: [0.7, 1.7],
    // Not everywhere: a wood has hollows full of it, and others that have none.
    live: `${A} float P = n1( b * 0.028 + 17.0 ); alive = step( 0.42 + r * 0.4, ca.g * ( 0.55 + 0.75 * n1( b * 0.15 ) ) * smoothstep( 0.54, 0.42, P ) );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.120, 0.190, 0.062 ), vec3( 0.270, 0.300, 0.090 ), h1( b ) );',
  },
  {
    // Knee deep under the old trees, and rust red by now.
    name: 'bracken', prop: bracken(), count: 520, tile: 62, scale: [0.5, 1.05],
    live: `${A} float P = n1( b * 0.028 + 17.0 ); alive = step( 0.5 + r * 0.35, max( ca.g * smoothstep( 0.36, 0.48, P ) * smoothstep( 0.66, 0.56, P ), cc.r * 0.95 * smoothstep( 0.62, 0.5, n1( b * 0.031 + 44.0 ) ) ) * ( 0.35 + 1.0 * n1( b * 0.09 + 60.0 ) ) );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.130, 0.230, 0.070 ), vec3( 0.430, 0.250, 0.080 ), smoothstep( 0.62, 0.95, n1( b * 0.11 + 4.0 ) * 0.75 + h1( b ) * 0.35 ) );',
  },
  {
    // Under the old beeches, where the light comes down: bluebells in one hollow, white garlic in the next. One smells it before one sees it.
    name: 'bluebell', prop: bells(), count: 1500, tile: 50, scale: [0.8, 1.3],
    live: `${A} float P = n1( b * 0.028 + 17.0 ); alive = step( 0.3 + r * 0.4, ca.g * smoothstep( 0.44, 0.56, P ) * ( 0.6 + 0.6 * n1( b * 0.21 ) ) );`,
    tint: 'float q = n1( b * 0.019 + 5.0 ); vec3 pet = q < 0.52 ? mix( vec3( 0.20, 0.22, 0.74 ), vec3( 0.42, 0.34, 0.86 ), h1( b + 3.0 ) ) : vec3( 0.90, 0.93, 0.86 ); vColor.rgb = color.r > 0.93 && color.b > 0.93 ? color.rgb * pet : color.rgb * mix( vec3( 1.0 ), vec3( 0.7, 1.0, 0.6 ), 0.5 );',
  },
  {
    name: 'heather', prop: tussock(0.46, 0.8, 27, 0.12, 0.8), count: 1500, tile: 62, scale: [0.7, 1.5],
    live: `${A} alive = step( 0.35 + r * 0.45, cc.g * ( 0.35 + 0.95 * n1( b * 0.13 + 81.0 ) ) );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.270, 0.130, 0.220 ), vec3( 0.560, 0.300, 0.450 ), h1( b ) * 0.6 + 0.4 * n1( b * 0.3 ) );',
  },
  {
    // Bleached grass of the moor, long enough to lie down in the wind.
    name: 'moorgrass', prop: tussock(0.8, 0.9, 33, 0.5), count: 900, tile: 62, scale: [0.7, 1.5],
    live: `${A} alive = step( 0.4 + r * 0.4, cc.g * ( 1.15 - 0.8 * n1( b * 0.13 + 81.0 ) ) );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.400, 0.330, 0.180 ), vec3( 0.640, 0.540, 0.310 ), h1( b ) );',
  },
  {
    name: 'mushroom', prop: mushrooms('#ffffff', 0), count: 150, tile: 62, scale: [0.9, 2.1],
    live: `${A} alive = step( 0.5, ca.g ) * step( 0.5, n1( b * 0.2 + 7.0 ) );`,
    tint: 'vec3 k = n1( b * 0.07 ) > 0.5 ? vec3( 0.30, 0.06, 0.045 ) : vec3( 0.23, 0.15, 0.09 ); vColor.rgb = color.r > 0.93 && color.b > 0.93 ? color.rgb * k : color.rgb;',
  },
  {
    name: 'reeds', prop: reeds(), count: 1100, tile: 62, scale: [0.7, 1.35],
    live: `${A} float hy = hgt( b ); alive = step( 0.6, ca.a ) * step( -0.62, hy ) * step( hy, 0.42 ) * step( 0.42 + 0.2 * r, n1( b * 0.12 + 20.0 ) );`,
    tint: 'if ( color.g > 0.35 ) vColor.rgb = color.rgb * mix( vec3( 0.200, 0.250, 0.090 ), vec3( 0.400, 0.370, 0.160 ), h1( b ) );',
  },
  {
    name: 'glowcap', prop: mushrooms('#8aa6d8', 0.7), count: 170, tile: 62, scale: [0.9, 2.4],
    live: `${A} alive = step( 0.55, ca.b ) * step( 0.52, n1( b * 0.16 + 31.0 ) );`,
    tint: 'vColor.rgb = color.rgb * ( h1( b ) > 0.6 ? vec3( 1.25, 0.72, 1.1 ) : vec3( 1.0 ) );',
  },
  {
    name: 'cobweb', prop: cobweb(), count: 120, tile: 62, scale: [0.6, 1.5],
    live: `${A} alive = step( 0.6, ca.b ) * step( r, 0.8 );`,
    tint: '',
  },
  {
    name: 'bramble', prop: bramble(), count: 330, tile: 62, scale: [0.8, 2.0],
    live: `${A} alive = step( 0.3 + r * 0.5, cb.g ) * step( 0.34, n1( b * 0.14 + 3.0 ) );`,
    tint: '',
  },
  {
    // Nobody mows the verge: rank grass and docks on either side of every road, so that one can see from afar where it runs.
    name: 'verge', prop: tussock(0.78, 0.9, 41, 0.3), count: 1500, tile: 58, scale: [0.6, 1.5],
    live: `${A} float off = ( 1.0 - m.r ) * 8.0; alive = step( off, 4.7 ) * step( r * 0.75, 1.0 - smoothstep( 3.0, 4.7, off ) ) * step( 0.2, gc.a + ca.r );`,
    tint: 'vec3 g = mix( gc.rgb * 1.3, vec3( 0.46, 0.46, 0.17 ), 0.35 * h1( b + 5.0 ) ); vColor.rgb = color.rgb * g * ( 0.82 + 0.35 * h1( b ) );',
  },
  {
    // Stones that somebody has thrown out of the ruts, for a few hundred years.
    name: 'kerb', prop: pebble(23), count: 620, tile: 58, scale: [1.6, 4.6],
    live: `${A} float off = ( 1.0 - m.r ) * 8.0; alive = step( off, 3.9 ) * step( r, 0.62 );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 1.25, 1.2, 1.1 ), gc.rgb * 1.7, 0.35 ) * ( 0.8 + 0.4 * h1( b ) );',
  },
] as CoverKind[]).map(sparser);
/** Where shade is laid down beforehand, plants stand in it as well. */
for (const k of KINDS) k.tint += ' vColor.rgb *= 1.0 - uDim * 0.9 * cc.b;';
const at = (name: string) => KINDS.findIndex((k) => k.name === name);
const GRASS = at('vale-grass'), FLOWER = at('vale-flower'), WHEAT = at('wheat'), FERN = at('fern'), MUSHROOM = at('mushroom'), REEDS = at('reeds'), GLOWCAP = at('glowcap'), COBWEB = at('cobweb'), BRAMBLE = at('bramble'), BRACKEN = at('bracken'), BLUEBELL = at('bluebell'), HEATHER = at('heather'), MOORGRASS = at('moorgrass');

export interface ValeFoliage extends Foliage { /** Which kinds are worth drawing from here. Call after a few metres, not every frame. */ survey(x: number, z: number): void }

export function createValeFoliage(cover: ValeCover): ValeFoliage {
  const f = createCover(cover.uniforms, KINDS, OWN), here = new Float32Array(SHARES), most = new Float32Array(SHARES), on = (v: number) => (v > 0.05 ? 1 : 0);
  return {
    ...f,
    survey(x, z) {
      most.fill(0);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.785, d = i === 8 ? 0 : 27;
        cover.shares(x + Math.sin(a) * d, z + Math.cos(a) * d, here);
        for (let k = 0; k < SHARES; k++) if (here[k]! > most[k]!) most[k] = here[k]!;
      }
      const m = most, dark = Math.max(here[SHARE.web]!, here[SHARE.blight]!, here[SHARE.stone]!);
      f.share(GRASS, 1 - 0.7 * dark); f.share(FLOWER, dark > 0.8 ? 0 : 1);
      f.share(WHEAT, on(m[SHARE.farm]!)); f.share(FERN, on(m[SHARE.forest]!)); f.share(MUSHROOM, on(m[SHARE.forest]!)); f.share(BLUEBELL, on(m[SHARE.forest]!));
      f.share(REEDS, on(m[SHARE.shore]!)); f.share(GLOWCAP, on(m[SHARE.web]!)); f.share(COBWEB, on(m[SHARE.web]!)); f.share(BRAMBLE, on(m[SHARE.blight]!));
      f.share(BRACKEN, on(Math.max(m[SHARE.forest]!, m[SHARE.pine]!))); f.share(HEATHER, on(m[SHARE.heath]!)); f.share(MOORGRASS, on(m[SHARE.heath]!));
    },
  };
}
