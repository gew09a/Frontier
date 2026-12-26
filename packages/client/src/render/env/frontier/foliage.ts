import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { createWorldMaterial, PAINTED, styleUniforms } from '../../materials/index.ts';
import { bladeShare, bladeUniforms } from '../blades.ts';
import { createCrop, spotted, View, type Crop } from '../crop.ts';
import { flower, grassTuft, pebble, propGeometry, type Prop } from '../kit/index.ts';
import type { GroundData } from './ground.ts';
import { tube } from '../../materials/geo/index.ts';
import { part } from '../kit/prop.ts';
import { PAL } from '../../materials/index.ts';

/**
 * Ground cover that exists only around the player. A fixed set of tufts lives on a tile that wraps
 * with the player's position in the vertex shader, which also reads ground height, colour and mask:
 * endless meadow, zero CPU, zero uploads, and nothing grows on roads or in town.
 */
const focus = { value: new THREE.Vector2() };

const PARS = (k: CoverKind, own: string) => /* glsl */`
uniform sampler2D uHeight, uGroundColor, uMask;
uniform vec4 uRect;
uniform vec2 uFocus;
${k.grass ? 'uniform vec4 uGrass;' : ''}
uniform vec2 uBlades;
uniform float uMuch;
uniform float uTile, uFrom;
#define TILE uTile
float hgt( vec2 p ) {
  // Exactly Heightfield.height(): same grid, same diagonal.
  vec2 g = clamp( ( p - uRect.xy ) / 2.5, vec2( 0.0 ), vec2( textureSize( uHeight, 0 ) ) - 1.0001 ), c = floor( g ), f = g - c;
  ivec2 i = ivec2( c );
  float a = texelFetch( uHeight, i, 0 ).r, b = texelFetch( uHeight, i + ivec2( 1, 0 ), 0 ).r, d = texelFetch( uHeight, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( uHeight, i + ivec2( 1, 1 ), 0 ).r;
  return f.x >= f.y ? a + ( b - a ) * f.x + ( e - b ) * f.y : a + ( e - d ) * f.x + ( d - a ) * f.y;
}
float h1( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5453 ); }
float n1( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + vec2( 1, 1 ) ), f.x ), f.y ); }
${own}
vec3 vSpot;
vec3 vPos;
`;

/** Runs first: decides where this instance is, whether it lives, and what colour it takes. */
const PLACE = (k: CoverKind) => /* glsl */`
{
  vec2 b = instanceMatrix[3].xz;
  b += floor( ( uFocus - b ) / TILE + 0.5 ) * TILE;
  vec2 uv = ( b - uRect.xy ) / uRect.zw;
  vec4 m = texture2D( uMask, uv ), gc = texture2D( uGroundColor, uv );
  float r = h1( floor( b * 3.0 ) + 0.5 ), alive;
  ${k.live}
  ${k.anywhere ? '' : 'alive *= step( m.g, 0.4 ) * step( ( 1.0 - m.r ) * 8.0, 60.0 ) * step( 2.7 + r * 0.8, ( 1.0 - m.r ) * 8.0 );'}
  alive *= step( 0.0, uv.x ) * step( uv.x, 1.0 ) * step( 0.0, uv.y ) * step( uv.y, 1.0 );
  ${k.grass ? 'alive *= step( h1( b * 1.7 + 11.0 ) * 1.25, uGrass.y );' : ''}
  // Where less grows, the last ones in the list (their place in it stands in the matrix, see crop.ts) are small, and smaller, and then gone.
  alive *= clamp( ( uMuch * 1.1 - instanceMatrix[3].y ) * 10.0, 0.0, 1.0 );
  // Shrink toward the edge of the tile, so nothing pops in.
  float edge = 1.0 - smoothstep( ${k.from ? '0.32' : '0.36'} * uBlades.y, 0.49 * uBlades.y, length( b - uFocus ) / TILE );
  ${k.from ? `// Each comes up at another moment where the thick of it ends, and sinks at another where nobody can tell a tuft from the ground any more.
  edge = smoothstep( 0.0, 0.3, edge * smoothstep( 0.33 * uFrom, 0.47 * uFrom, length( b - uFocus ) / uBlades.y ) - 0.7 * h1( b * 2.3 + 7.0 ) ) * 1.5;` : ''}
  vSpot = vec3( b, alive * edge );
  vPos = vec3( b.x, hgt( b ), b.y );
  ${k.tint}
  ${k.grass ? `{
    // Pale at the tips where the wind goes over it.
    float up = smoothstep( 0.05, 0.34, position.y ), gust = smoothstep( 0.35, 1.0, sin( dot( b, vec2( 0.21, 0.09 ) ) - uTime * 1.1 + n1( b * 0.09 ) * 5.0 ) ) * smoothstep( 1.0, 2.0, uGrass.z );
    vColor.rgb = mix( vColor.rgb, vColor.rgb * vec3( 1.55, 1.38, 1.02 ) + vec3( 0.03, 0.03, 0.012 ), up * ( uGrass.w * 0.6 + gust * 0.55 ) );
  }` : ''}
}
`;

/**
 * One sort of plant. `live` sets `alive` from `b` (where it stands), `r` (its dice), `gc` (ground colour,
 * grass density) and `m` (road, settled, rot, grade); `tint` may repaint it.
 */
export interface CoverKind { name: string; prop: Prop; count: number; tile: number; /** It goes on beyond its tile, sparser and in larger tufts: how many of them. */ far?: number; /** Side of the tile this one goes on from. */ from?: number; scale: readonly [number, number]; live: string; tint: string; /** It says itself what it thinks of roads and yards. */ anywhere?: boolean; /** Single leaves, to be seen from below as well. */ thin?: boolean; /** Grass: as high, as thick and as dry as the mood wants it. */ grass?: boolean }

/** How far into the scorched north a tuft stands. */
const ASH = 'float ashOf( vec2 p ) { float w = sin( p.x * 0.045 + 0.9 ) * 14.0 + sin( p.x * 0.013 - p.y * 0.02 ) * 12.0; return 1.0 - smoothstep( -95.0, 5.0, p.y + w ); }';
const KINDS: readonly CoverKind[] = [
  {
    name: 'grass', prop: grassTuft(3, 0.46, 4), count: 3500, tile: 62, scale: [0.75, 1.6],
    live: 'float ash = ashOf( b ); alive = step( r, gc.a * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) );',
    tint: 'vColor.rgb = color.rgb * mix( gc.rgb * 1.32, vec3( 0.62, 0.55, 0.16 ), 0.18 * ( 1.0 - ash ) ) * ( 0.92 + 0.3 * h1( b ) );',
  },
  {
    name: 'flower', prop: flower(9, '#ffffff'), count: 280, tile: 62, scale: [0.85, 1.35],
    live: 'float ash = ashOf( b ); alive = step( 0.56, n1( b * 0.13 + 50.0 ) ) * step( ash, 0.12 ) * step( m.b, 0.1 );',
    tint: 'float q = n1( b * 0.05 ); vec3 pet = q < 0.4 ? vec3( 1.0, 0.87, 0.62 ) : q < 0.62 ? vec3( 0.87, 0.32, 0.17 ) : vec3( 0.34, 0.69, 0.62 ); vColor.rgb = color.g > 0.8 ? color.rgb * pet : color.rgb;',
  },
  {
    name: 'pebble', prop: pebble(5), count: 190, tile: 62, scale: [0.6, 2.2],
    live: 'float ash = ashOf( b ); alive = step( r, 0.75 );',
    tint: 'vColor.rgb = color.rgb * mix( vec3( 0.95, 0.92, 0.88 ), gc.rgb * 1.5, 0.45 + 0.35 * ash ) * ( 0.75 + 0.4 * h1( b ) );',
  },
  {
    // The north's answer to grass: charred stalks with a coal at the tip.
    name: 'cinderweed', prop: cinderweed(), count: 420, tile: 62, scale: [0.7, 1.7],
    live: 'float ash = ashOf( b ); alive = step( r, ( smoothstep( 0.45, 0.85, ash ) + smoothstep( 0.3, 0.6, m.b ) ) * smoothstep( 0.35, 0.65, n1( b * 0.11 ) ) );',
    tint: '',
  },
];

function cinderweed(): Prop {
  const r = mulberry32(6), stalks = [0, 1, 2, 3].map((i) => { const a = i * 1.7 + r(), h = 0.34 + r() * 0.3, o = 0.05 + r() * 0.08; return { a, h, o }; });
  const sway = (_x: number, y: number) => Math.max(0, y) * 0.22;
  return stalks.flatMap(({ a, h, o }, i) => {
    const X = Math.sin(a), Z = Math.cos(a), tip = [X * o * 3, h, Z * o * 3] as const;
    const out: Prop = [part(tube([[X * o, -0.04, Z * o], [X * o * 1.6, h * 0.6, Z * o * 1.6], tip], [0.02, 0.013, 0.007], 3), { c: PAL.coal, sway, v: 0.1 })];
    if (i % 2 === 0) out.push(part(tube([[tip[0], tip[1] - 0.02, tip[2]], [tip[0] * 1.15, tip[1] + 0.07, tip[2] * 1.15]], [0.026, 0.003], 4), { c: PAL.ember, glow: 0.8, sway, v: 0 }));
    return out;
  });
}

export interface Foliage {
  readonly object: THREE.Group;
  update(x: number, z: number, density: number, camera?: THREE.Camera | null): void;
  /** Share of one kind to draw from now on, on top of the density. 0 costs nothing at all. */
  share(kind: number, k: number): void;
  /** Share of what stands beyond the tiles, for a machine that has room for it. */
  beyond(k: number): void;
  /** So many times larger tiles, as densely planted, up to SPAN_MOST metres: whatever sinks where they end does so further out. Planted anew for it. */
  span(k: number): void;
  dispose(): void;
}

/** Side of the tile of what stands further out. */
const FAR_TILE = 170;
/** And of the largest near one. */
const SPAN_MOST = 104;
/** So much more or less of a kind from one picture to the next, at most. */
const GROWS = 0.012;

export const createFoliage = (g: GroundData): Foliage => createCover(g.uniforms, KINDS, ASH);

/** `own`: GLSL the kinds may call, and whatever uniforms it needs are taken from `uniforms`. */
export function createCover(uniforms: GroundData['uniforms'], kinds: readonly CoverKind[], own: string): Foliage {
  const object = new THREE.Group(), view = new View(), made: { crop: Crop; mat: THREE.Material; n: number; /** What share is wanted, and how far that is by now. */ k: number; now: number; much: { value: number }; thin: boolean; /** Goes on from the one of this number. */ of: number; side: number; geo: THREE.BufferGeometry; from: { value: number }; plant(by: number): { crop: Crop; n: number } }[] = [];
  object.name = 'foliage';
  const rnd = mulberry32(31337);
  let further = 0, spanned = 1, first = true;
  /** Those which are still planted for another span: one a picture, or everybody would wait for all of them. */
  const old: typeof made = [];
  const reach = (side: number): number => Math.max(1, Math.min(spanned, SPAN_MOST / side));
  const renew = (): void => { const f = old.shift()!; if (f.of < 0) { f.crop.dispose(); Object.assign(f, f.plant(reach(f.side))); } else f.from.value = made[f.of]!.side * reach(made[f.of]!.side); };
  const all = [...kinds.map((k) => ({ k, of: -1 })), ...kinds.flatMap((k, i) => (k.far ? [{ k: { ...k, name: `${k.name}-far`, count: k.far, tile: FAR_TILE, from: k.tile }, of: i }] : []))];
  for (const { k, of } of all) {
    const much = { value: 1 }, tile = { value: k.tile }, from = { value: k.from ?? 0 };
    const mat = createWorldMaterial({
      key: `cover-${k.name}`, leafy: true,
      patch: (sh) => {
        Object.assign(sh.uniforms, uniforms, { uFocus: focus, uMuch: much, uTile: tile, uFrom: from }, bladeUniforms, PAINTED ? { uGrass: styleUniforms.uGrass } : {});
        sh.vertexShader = spotted(sh.vertexShader)
          .replace('void main() {', `${PARS(k, own)}\nvoid main() {`)
          .replace('#include <color_vertex>', `#include <color_vertex>\n${PLACE(k)}`)
          .replace('#include <project_vertex>', `vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z${k.grass ? ' * vec3( uBlades.x, uGrass.x, uBlades.x )' : ''} + vPos;\nvec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );\ngl_Position = projectionMatrix * mvPosition;`)
          .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4( wpos, 1.0 );')
          // Wind phase must come from the wrapped position, not from the tile.
          .replace('vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;', 'vec3 wp = vPos + transformed;');
        // Lit from above whichever side one sees: a blade of grass has no dark side.
        if (k.thin) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
      },
    });
    if (k.thin) mat.side = THREE.DoubleSide;
    const geo = propGeometry(k.prop), plant = (by: number): { crop: Crop; n: number } => {
      const n = Math.round(k.count * by * by), side = (tile.value = k.tile * by), spots = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const size = k.scale[0] + (k.scale[1] - k.scale[0]) * rnd() ** 1.5;
        spots.set([(rnd() - 0.5) * side, (rnd() - 0.5) * side, rnd() * 6.283, size], i * 4);
      }
      const crop = createCrop(geo, mat, spots, side, k.from ? k.from * 0.33 * 0.72 : 0, side * 0.49); crop.mesh.name = k.name; object.add(crop.mesh);
      return { crop, n };
    };
    made.push({ ...plant(1), mat, k: 1, now: -1, much, thin: k.thin === true, of, side: k.tile, from, plant, geo });
  }
  return {
    object,
    update(x, z, density, camera) {
      focus.value.set(x, z); view.look(x, z, camera);
      if (first) while (old.length) renew(); else if (old.length) renew(); first = false;
      // Instances are in random order, so drawing fewer thins evenly. Used inside walls, where little grows anyway.
      for (const f of made) {
        const want = f.of < 0 ? f.k : made[f.of]!.k * further;
        f.now = f.now < 0 ? want : f.now + Math.max(-GROWS, Math.min(GROWS, want - f.now)); f.much.value = density * f.now * (f.thin ? bladeShare() : 1);
        f.crop.show(Math.min(f.n, Math.round(f.n * f.much.value * 1.1)), view);
      }
    },
    share(kind, k) { made[kind]!.k = k; },
    beyond(k) { further = k; },
    span(by) { if (by !== spanned) { spanned = by; old.length = 0; old.push(...made); } },
    dispose() { for (const f of made) { f.crop.dispose(); f.geo.dispose(); f.mat.dispose(); } },
  };
}
