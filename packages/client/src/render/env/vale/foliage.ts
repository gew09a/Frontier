import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { card, join, loft, tube, xf, type Poly, type V3 } from '../../materials/geo/index.ts';
import { PAL } from '../../materials/index.ts';
import { vine } from '../kit/curve.ts';
import { createCover, type CoverKind, type Foliage } from '../frontier/foliage.ts';
import { flower, grassTuft, pebble } from '../kit/nature.ts';
import { part, type Prop } from '../kit/prop.ts';
import { PAINTED } from '../../materials/look.ts';
import { FLOWERS, GROWS } from '../../materials/way.ts';
import { SURFACES } from '../../materials/surfaces.ts';
import { FEET_GLSL } from '../feet.ts';
import { WAY_GLSL } from '../frontier/way.ts';
import { blossoms, clover, cobbles, fallen, fern as softFern, rank, shrub, sward, weed } from '../kit/sward.ts';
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
/** What the ground's own shader makes of a spot, so that grass has its colour and ends where the earth begins. */
const LIKE_GROUND = /* glsl */`
uniform sampler2DArray uSurfTint;
${WAY_GLSL}
${FEET_GLSL}
float wornAt( vec2 p, out float road, out float grade, out float n ) {
  vec4 d = textureLod( uSurfTint, vec3( p / 29.0, ${SURFACES.indexOf('earth')}.0 ), 1.0 ); n = d.a;
  vec4 w = texture2D( uMask, ( p + ( vec2( d.a, d.g ) - 0.5 ) * 2.2 - uRect.xy ) / uRect.zw );
  road = ( 1.0 - w.r ) * 8.0; grade = w.a;
  return max( wayShare( road, n ), smoothstep( 0.12, 0.78, w.g ) );
}
vec3 turfOf( vec2 p, vec3 soil, float worn ) {
  float wide = textureLod( uSurfTint, vec3( p.yx / 87.0 + 0.37, ${SURFACES.indexOf('stone')}.0 ), 1.0 ).a;
  vec3 g = soil * ( 0.72 + 0.56 * wide ) * pow( textureLod( uSurfTint, vec3( 0.5, 0.5, ${SURFACES.indexOf('turf')}.0 ), 9.0 ).rgb * 2.0, vec3( 1.19 ) ) * 0.95;
  return mix( g, g * vec3( 1.14, 1.04, 0.84 ), worn * 0.8 );
}
float shadeAt( float off ) { off = max( off, 0.0 ); return 1.0 - 0.34 * exp( - off * 4.2 ) - 0.18 * exp( - off * 1.1 ); }
/** What grows round a trunk or a rock moves closer to it, up to so many metres off. Back comes how gladly it grows there: more below it than above, where roots show and rain runs. Nothing: there is no trunk. */
float ring( inout vec2 p, float reach ) {
  vec3 f = feetAt( p ); if ( f.y < 0.3 || f.x > 3.2 ) return 0.0;
  vec2 g = vec2( feetAt( p + vec2( 0.5, 0.0 ) ).x - feetAt( p - vec2( 0.5, 0.0 ) ).x, feetAt( p + vec2( 0.0, 0.5 ) ).x - feetAt( p - vec2( 0.0, 0.5 ) ).x ); g /= max( length( g ), 0.05 );
  p -= g * ( f.x - reach * ( 0.04 + 0.96 * clamp( f.x / 3.2, 0.0, 1.0 ) ) );
  return 1.0 + clamp( ( hgt( p - g * 0.6 ) - hgt( p + g * 0.9 ) ) * 1.1, -0.45, 0.75 );
}
/** Whatever would stand within two paces of a wall or a trunk stands at its foot instead. */
void gather( inout vec2 p, float near ) {
  float d = feetAt( p ).x; if ( d > 1.9 ) return;
  vec2 g = vec2( feetAt( p + vec2( 0.5, 0.0 ) ).x - feetAt( p - vec2( 0.5, 0.0 ) ).x, feetAt( p + vec2( 0.0, 0.5 ) ).x - feetAt( p - vec2( 0.0, 0.5 ) ).x );
  p -= g / max( length( g ), 0.05 ) * ( d - near );
}
`;
const OWN = `uniform sampler2D uCoverA, uCoverB, uCoverC;\nuniform vec2 uDim;\n${PAINTED ? LIKE_GROUND : ''}`;
const A = 'vec4 ca = texture2D( uCoverA, uv ), cb = texture2D( uCoverB, uv ), cc = texture2D( uCoverC, uv );';

const SPOT = 'float road, grade, n, worn = wornAt( b, road, grade, n ); vec3 foot = feetAt( b );';
/** Short here and long there, in drifts, and shorter where people walk. */
const TALLNESS = 'float tall = n1( b * 0.10 + 3.0 ) * 0.62 + n1( b * 0.34 ) * 0.38;';
const GREEN = 'vec3 g = turfOf( b, gc.rgb, worn ) * shadeAt( foot.x ); g = mix( g, g * vec3( 1.22, 1.08, 0.76 ), 0.7 * smoothstep( 0.50, 0.82, n1( b * 0.19 + 9.0 ) ) );';
/** Ground without gaps: what grows, lies and gathers between everything else. In place of the kinds of the same name, or besides them. */
const LUSH: CoverKind[] = [
  {
    name: 'sward', prop: sward(3, 7, 0.36, 0.015, 0.25, 0.5, 3), count: 7600, tile: 30, scale: [0.72, 1.35], anywhere: true, thin: true, grass: true,
    live: `${A} ${SPOT} ${TALLNESS} alive = step( 0.05, gc.a ) * step( r, gc.a * 2.6 ) * step( r * 0.80 + 0.10, 1.0 - worn ) * step( 0.06, foot.x ) * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) * ( 0.70 + 0.85 * smoothstep( 0.32, 0.78, tall ) ) * ( 1.0 - 0.45 * worn );`,
    tint: `${GREEN} vColor.rgb = color.rgb * g * ( 1.24 + 0.34 * h1( b ) );`,
  },
  {
    // Further off the same, fewer and larger, until one sees only the colour.
    name: 'vale-grass', prop: sward(11, 8, 0.42, 0.022, 0.38, 0.55, 5), count: 5600, tile: 66, scale: [0.95, 1.8], anywhere: true, thin: true, grass: true,
    live: `${A} ${SPOT} ${TALLNESS} alive = step( 0.05, gc.a ) * step( r, gc.a * 2.2 ) * step( r * 0.80 + 0.14, 1.0 - worn ) * step( 0.10, foot.x ) * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) * ( 0.70 + 0.85 * smoothstep( 0.32, 0.78, tall ) ) * smoothstep( 7.0, 13.0, length( b - uFocus ) );`,
    tint: `${GREEN} vColor.rgb = color.rgb * g * ( 1.22 + 0.30 * h1( b ) );`,
  },
  {
    // Rank grass where nobody mows: islands of it in the open, and all along the ways.
    name: 'tussock', prop: rank(9), count: 1300, tile: 62, scale: [0.6, 1.25], anywhere: true, thin: true, grass: true,
    live: `${A} ${SPOT} float isle = smoothstep( 0.56, 0.66, n1( b * 0.13 + 13.0 ) * 0.7 + n1( b * 0.5 ) * 0.3 ) + 0.55 * smoothstep( 2.8, 3.6, road ) * ( 1.0 - smoothstep( 4.4, 6.2, road ) ); alive = step( r, gc.a * 1.6 ) * step( h1( b + 2.0 ), isle ) * step( worn, 0.35 ) * step( 0.2, foot.x ) * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) );`,
    tint: `${GREEN} g = mix( g, g * vec3( 1.30, 1.12, 0.72 ), 0.55 * smoothstep( 0.4, 0.8, n1( b * 0.2 ) ) ); vColor.rgb = color.rgb * g * ( 1.12 + 0.28 * h1( b ) );`,
  },
  {
    name: 'vale-flower', prop: blossoms(9, 9), count: 1300, tile: 58, scale: [0.85, 1.35], anywhere: true, thin: true,
    live: `${A} ${SPOT} alive = smoothstep( 0.0, 0.2, step( 0.60, n1( b * 0.085 + 50.0 ) * 0.72 + n1( b * 0.4 ) * 0.28 ) ) * step( r, cb.a * 0.9 + 0.12 * ca.g ) * step( 0.2, gc.a ) * step( worn, 0.4 ) * step( 0.2, foot.x );`,
    tint: 'float q = n1( b * 0.045 + 9.0 ), s = h1( b + 3.0 ); vec3 pet = q < 0.36 ? vec3( 0.80, 0.78, 0.68 ) : q < 0.56 ? vec3( 0.78, 0.58, 0.14 ) : q < 0.64 ? vec3( 0.66, 0.15, 0.10 ) : vec3( 0.33, 0.36, 0.72 ); pet = s > 0.86 ? vec3( 0.80, 0.78, 0.68 ) : pet; vColor.rgb = color.r > 0.9 && color.b > 0.9 ? color.rgb * pet : color.r < 0.2 ? turfOf( b, gc.rgb, 0.0 ) : color.rgb;',
  },
  {
    name: 'clover', prop: clover(5), count: 1400, tile: 44, scale: [0.8, 1.6], anywhere: true, thin: true,
    live: `${A} ${SPOT} alive = step( 0.55, n1( b * 0.16 + 71.0 ) * 0.7 + n1( b * 0.6 ) * 0.3 ) * step( r, gc.a * 1.5 + 0.25 * smoothstep( 0.1, 0.4, worn ) ) * step( 0.04, gc.a ) * step( worn, 0.72 ) * step( 0.1, foot.x );`,
    tint: `${GREEN} vColor.rgb = color.rgb * g * vec3( 0.86, 1.10, 0.86 ) * ( 0.98 + 0.24 * h1( b ) );`,
  },
  {
    // On the edge of every way, where feet and wheels thin out the grass.
    name: 'weed', prop: weed(4), count: 1300, tile: 44, scale: [0.45, 0.95], anywhere: true, thin: true,
    live: `${A} ${SPOT} alive = step( r, 0.10 + 0.75 * smoothstep( 0.05, 0.3, worn ) * smoothstep( 0.85, 0.5, worn ) ) * step( 0.02, gc.a ) * step( 0.1, foot.x ) * step( 1.7 + 0.8 * r, road ) * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) );`,
    tint: `${GREEN} vColor.rgb = color.rgb * g * vec3( 0.94, 1.04, 0.86 ) * ( 0.92 + 0.22 * h1( b ) );`,
  },
  {
    // At the foot of every wall, rock and post.
    name: 'footgrass', prop: sward(23, 9, 0.40, 0.017, 0.17, 0.6, 3), count: 2000, tile: 46, scale: [0.6, 1.4], anywhere: true, thin: true, grass: true,
    live: `${A} gather( b, 0.06 + 0.26 * r * r ); ${SPOT} alive = step( abs( foot.x - 0.2 ), 0.24 ) * step( h1( b + 1.0 ), 0.95 - 0.55 * wayShare( road, n ) ) * step( foot.z, 0.3 ) * step( 0.36, n1( b * 0.45 + 5.0 ) + 0.25 * gc.a ) * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) * ( 0.7 + 0.5 * n1( b * 0.7 ) );`,
    tint: `${GREEN} vColor.rgb = color.rgb * mix( g, vec3( 0.150, 0.175, 0.070 ), 0.55 * smoothstep( 0.2, 0.7, worn ) ) * ( 1.10 + 0.3 * h1( b ) );`,
  },
  {
    // Round every trunk, stump and rock, thicker below it than above: grass that nobody can mow there.
    name: 'ringgrass', prop: rank(31, 0.52), count: 1700, tile: 44, scale: [0.6, 1.3], anywhere: true, thin: true, grass: true,
    live: `${A} float glad = ring( b, 1.5 ); ${SPOT} alive = step( h1( b + 1.0 ), glad * ( 0.42 + 0.55 * n1( b * 0.30 + 15.0 ) ) ) * step( worn, 0.42 ) * step( 0.03, foot.x ) * step( 0.02, gc.a ) * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) * ( 0.65 + 0.4 * glad );`,
    tint: `${GREEN} vColor.rgb = color.rgb * g * ( 1.06 + 0.30 * h1( b ) );`,
  },
  {
    // Ferns in the shade of a wood, brambles and seedlings everywhere else.
    name: 'ringfern', prop: softFern(23, 6, 0.55), count: 700, tile: 44, scale: [0.6, 1.25], anywhere: true, thin: true,
    live: `${A} float glad = ring( b, 1.7 ); ${SPOT} alive = step( h1( b + 4.0 ), glad * max( ca.g, 0.8 * cc.r ) * ( 0.35 + 0.8 * n1( b * 0.22 + 35.0 ) ) ) * step( worn, 0.35 ) * step( 0.05, foot.x ) * ( 0.7 + 0.35 * glad );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.130, 0.205, 0.068 ), vec3( 0.265, 0.300, 0.095 ), h1( b ) ) * shadeAt( foot.x );',
  },
  {
    name: 'ringbush', prop: shrub(3), count: 620, tile: 48, scale: [0.65, 1.7], anywhere: true, thin: true,
    live: `${A} float glad = ring( b, 1.25 ); ${SPOT} alive = step( h1( b + 7.0 ), glad * 0.85 * smoothstep( 0.34, 0.62, n1( b * 0.27 + 55.0 ) ) * ( 1.0 - 0.8 * cc.g ) ) * step( worn, 0.30 ) * step( 0.08, foot.x ) * step( 0.02, gc.a ) * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) * ( 0.65 + 0.4 * glad );`,
    tint: 'float q = n1( b * 0.15 + 3.0 ); vec3 bush = mix( vec3( 0.125, 0.180, 0.060 ), vec3( 0.250, 0.270, 0.085 ), h1( b ) ); bush = mix( bush, vec3( 0.330, 0.170, 0.060 ), 0.75 * step( 0.80, q ) ); vColor.rgb = color.r > 0.5 || color.g > color.r ? color.rgb * bush * 1.15 : color.r - color.b > 0.02 ? color.rgb : color.rgb * bush * 1.15;',
  },
  {
    name: 'footstone', prop: cobbles(5), count: 650, tile: 46, scale: [0.6, 1.5], anywhere: true,
    live: `${A} gather( b, 0.08 + 0.45 * r ); ${SPOT} alive = step( abs( foot.x - 0.3 ), 0.34 ) * step( foot.z, 0.3 ) * step( 0.42, n1( b * 0.5 + 25.0 ) );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.95, 0.92, 0.88 ), gc.rgb * 1.7, 0.5 ) * ( 0.75 + 0.35 * h1( b ) );',
  },
  {
    // Under every tree, and thick on the floor of a wood.
    name: 'fallen', prop: fallen(7), count: 1500, tile: 44, scale: [0.75, 1.35], anywhere: true, thin: true,
    live: `${A} ${SPOT} float crown = foot.y * ( 1.0 - smoothstep( 0.6, 3.3, foot.x ) ); alive = step( r, max( crown * 0.95, 0.42 * ca.g + 0.30 * cc.r ) * ( 0.4 + 0.9 * n1( b * 0.33 + 8.0 ) ) ) * step( 0.05, foot.x ) * step( wayShare( road, n ), 0.8 );`,
    tint: 'float q = h1( b + 6.0 ), k = n1( b * 0.08 + 33.0 ); vec3 leaf = mix( vec3( 0.250, 0.145, 0.062 ), vec3( 0.360, 0.235, 0.085 ), q ); leaf = mix( leaf, vec3( 0.300, 0.110, 0.050 ), 0.7 * step( 0.72, k ) ); vColor.rgb = color.rgb * mix( leaf, gc.rgb, 0.18 ) * ( 0.8 + 0.4 * q ) * shadeAt( foot.x );',
  },
  {
    name: 'vale-pebble', prop: cobbles(8), count: 300, tile: 62, scale: [0.5, 1.5], anywhere: true,
    live: `${A} ${SPOT} alive = step( r, 0.10 + 0.55 * cb.b + 0.2 * ca.a + 0.55 * smoothstep( 0.15, 0.5, worn ) * smoothstep( 1.0, 0.6, worn ) ) * step( 0.1, foot.x );`,
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.95, 0.92, 0.88 ), gc.rgb * 1.6, 0.5 ) * ( 0.78 + 0.35 * h1( b ) );',
  },
];
/** These are drawn by the ones above. */
const GONE: ReadonlySet<string> = new Set(['verge', 'kerb']);
const CLASSIC: CoverKind[] = [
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
];
/** Ferns are fronds, not swords. */
const softer = (k: CoverKind): CoverKind => (k.name === 'fern' ? { ...k, prop: softFern(6, 6), count: 520, scale: [0.6, 1.25], thin: true } : k.name === 'bluebell' ? { ...k, prop: blossoms(61, 11, 1.3, 0.95), count: 1600, scale: [0.85, 1.3], thin: true } : k.name === 'bracken' ? { ...k, prop: softFern(14, 7, 0.8), count: 420, scale: [0.55, 1.2], thin: true } : k);
/** What is tall or bright enough to be missed further out, and how many of each: the tile there is seven times as large. */
const FAR: Readonly<Record<string, number>> = { 'vale-grass': 9000, tussock: 5200, 'vale-flower': 1500, wheat: 5200, fern: 900, bracken: 800, heather: 3000, moorgrass: 2200, reeds: 1600 };
export const COVER_KINDS: CoverKind[] = PAINTED ? [...CLASSIC.filter((k) => !GONE.has(k.name) && !LUSH.some((l) => l.name === k.name)).map(softer), ...LUSH].map((k) => ({ ...k, far: FAR[k.name], ...(FLOWERS < 1 && k.name.includes('flower') ? { count: Math.max(1, Math.round(k.count * FLOWERS)), scale: [k.scale[0] * 0.8, k.scale[1] * 0.8] as const } : {}), ...(GROWS && k.name === 'mushroom' ? { scale: [0.3, 0.6] as const, tint: `${k.tint} vColor.rgb = mix( vec3( dot( vColor.rgb, vec3( 0.333 ) ) ), vColor.rgb, 0.3 ) * vec3( 0.80, 0.66, 0.50 );` } : {}) })) : CLASSIC;
/** Where shade is laid down beforehand, plants stand in it as well. */
for (const k of COVER_KINDS) k.tint += ' vColor.rgb *= 1.0 - max( uDim.x, 0.5 * smoothstep( uDim.y - 9.0, uDim.y + 7.0, distance( vPos, cameraPosition ) ) ) * 0.9 * cc.b;';
const at = (name: string) => COVER_KINDS.findIndex((k) => k.name === name);
const GRASS = at('vale-grass'), SWARD = at('sward'), FLOWER = at('vale-flower'), WHEAT = at('wheat'), FERN = at('fern'), MUSHROOM = at('mushroom'), REEDS = at('reeds'), GLOWCAP = at('glowcap'), COBWEB = at('cobweb'), BRAMBLE = at('bramble'), BRACKEN = at('bracken'), BLUEBELL = at('bluebell'), HEATHER = at('heather'), MOORGRASS = at('moorgrass');

/** What the classic world has none of: the first to go where there is no proper card. */
const EXTRAS = ['clover', 'weed', 'footgrass', 'ringgrass', 'ringfern', 'ringbush', 'footstone', 'fallen'].map(at).filter((i) => i >= 0);
export interface ValeFoliage extends Foliage { /** Which kinds are worth drawing from here. Call after a few metres, not every frame. */ survey(x: number, z: number): void; /** Half as much of it, for a machine without a proper card. */ sparse(on: boolean): void }

export function createValeFoliage(cover: ValeCover): ValeFoliage {
  const f = createCover(cover.uniforms, COVER_KINDS, OWN), here = new Float32Array(SHARES), most = new Float32Array(SHARES), close = new Float32Array(SHARES), on = (v: number) => (v > 0.05 ? 1 : 0);
  let half = false;
  return {
    ...f,
    sparse(v) { half = v; },
    survey(x, z) {
      most.fill(0); close.fill(0);
      // As far as the furthest tuft stands, or a whole field of wheat would come up in front of somebody at once.
      for (let i = 0; i < 25; i++) {
        const a = i * 0.785 + (i > 7 && i < 16 ? 0.39 : 0), d = i === 24 ? 0 : i > 15 ? 25 : i > 7 ? 50 : 75;
        cover.shares(x + Math.sin(a) * d, z + Math.cos(a) * d, here);
        for (let k = 0; k < SHARES; k++) { const v = here[k]!; if (v > most[k]!) most[k] = v; if (d < 60 && v > close[k]!) close[k] = v; }
      }
      // What does not go on beyond its tile is not looked for any further.
      const m = most, dark = Math.max(here[SHARE.web]!, here[SHARE.blight]!, here[SHARE.stone]!);
      f.share(GRASS, 1 - 0.7 * dark); if (PAINTED) { const k = half ? 0.45 : 1; f.share(SWARD, half ? 0 : 1 - 0.7 * dark); f.share(GRASS, k * (1 - 0.7 * dark)); for (const i of EXTRAS) f.share(i, half ? 0.2 : 1); f.share(at('tussock'), half ? 0.5 : 1); } f.share(FLOWER, dark > 0.8 ? 0 : half ? 0.5 : 1);
      f.share(WHEAT, on(m[SHARE.farm]!)); f.share(FERN, on(m[SHARE.forest]!)); f.share(MUSHROOM, on(close[SHARE.forest]!)); f.share(BLUEBELL, on(close[SHARE.forest]!));
      f.share(REEDS, on(m[SHARE.shore]!)); f.share(GLOWCAP, on(close[SHARE.web]!)); f.share(COBWEB, on(close[SHARE.web]!)); f.share(BRAMBLE, on(close[SHARE.blight]!));
      f.share(BRACKEN, on(Math.max(m[SHARE.forest]!, m[SHARE.pine]!))); f.share(HEATHER, on(m[SHARE.heath]!)); f.share(MOORGRASS, on(m[SHARE.heath]!));
    },
  };
}
/** A country where nothing grows underfoot (render/graphics.ts). */
export const NO_FOLIAGE: ValeFoliage = { object: new THREE.Group(), share() {}, update() {}, beyond() {}, span() {}, survey() {}, sparse() {}, dispose() {} };
