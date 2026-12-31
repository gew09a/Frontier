import { CAVE_PARS, caveUniforms } from '../dungeon/material.ts';
import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { createWorldMaterial, DEAD_GLSL, PAINTED, styleUniforms, USED, ZONED, zoneUniforms } from '../../materials/index.ts';
import { BLOOM_LAYER, SURFACES } from '../../materials/surfaces.ts';
import { WAY_GLSL } from '../frontier/way.ts';
import { bladeShare, bladeUniforms } from '../blades.ts';
import { createCrop, spotted, View, type Crop as Planted } from '../crop.ts';
import { FEET_NEAR_GLSL, feetUniforms } from './feetNear.ts';
import { coverProp, LAWN_MOST, type CoverId } from '../kit/biomes/index.ts';
import { propGeometry } from '../kit/prop.ts';
import { grown } from '../kit/grown/on.ts';
import { GROWN_COVER } from '../kit/grown/table.ts';
import { PETAL, type Foundry } from './foundry.ts';
import { landUniforms } from './ground.ts';
import { WEAR_GLSL, wearUniforms } from './wearNear.ts';
import { COARSE, COVERS, COVER_MOST, FINE, patchUniforms, type Patch } from './patch.ts';

/**
 * Grass, flowers, ferns, heather, pebbles: what covers the ground around the player. A fixed set of
 * tufts of each kind lives on a tile that wraps with his position in the vertex shader, which reads
 * from the patch how high the ground is there, whether the kind grows there and in which colour. So
 * an endless land is planted without the processor ever touching a blade.
 */
const focus = { value: new THREE.Vector2() };
/** The full one round the player and the thin one beyond it; what stands high is, a few paces off, the same tufts of fewer and broader blades; what lies low is not seen as far; and of the lawn that at his feet, and larger tufts further out. */
type Crop = 'full' | 'near' | 'mid' | 'low' | 'wide' | 'lawn' | 'yard' | 'edge';
/** Side of the tile the full crop lives on, and of the wider one that thins out into the distance. */
const TILE = 62, WIDE = 132, EDGE = 190;
/** What is grass takes height, dryness and wind from the look. */
const GRASSY: ReadonlySet<CoverId> = new Set<CoverId>(['lawn', 'grass', 'turfgrass', 'tallgrass', 'plumes']);
/** Side of the tile, tufts on it, and the number the shader knows the crop by. */
const CROPS: Readonly<Record<Crop, readonly [tile: number, mode: number]>> = { full: [TILE, 0], near: [TILE, 4], mid: [TILE, 5], low: [TILE, 6], wide: [WIDE, 1], lawn: [30, 2], yard: [84, 3], edge: [EDGE, 7] }, YARD_N = 7600;
/** Between which distances one stands at all: the shader's own numbers, in PLACE. */
const REACH: Readonly<Record<Crop, readonly [from: number, to: number]>> = { full: [0, 30.5], near: [0, 19], mid: [14, 30.5], low: [0, 24], wide: [18, 63], lawn: [0, 14.6], yard: [6, 41.5], edge: [44, 92] };
/** Everything of leaves and blades: a machine that cannot keep up gets less of it. */
const STONY: ReadonlySet<CoverId> = new Set<CoverId>(['pebbles', 'moss', 'glowcaps']);
/** What stands high enough to be seen from further off. */
const TALL: ReadonlySet<CoverId> = new Set<CoverId>(['tallgrass', 'plumes', 'heather', 'fern', 'reeds', 'flowers', 'bells', 'spires', 'grass']);
/** Least and greatest depth of water a kind stands in. All others only grow on dry land. */
const WET: Partial<Record<CoverId, readonly [number, number]>> = { reeds: [-0.35, 0.7], seagrass: [-0.1, 1.6], ...(PAINTED ? { pebbles: [-9, 0.3] as const } : {}) };
const SCALE: Record<CoverId, readonly [number, number]> = { lawn: [0.75, 1.4], grass: [0.8, 1.7], turfgrass: [0.8, 1.5], tallgrass: [0.65, 1.6], plumes: [0.7, 1.4], flowers: [0.65, 1.35], bells: [0.8, 1.4], spires: [0.8, 1.5], fern: [0.8, 1.9], heather: [0.7, 1.4], reeds: [0.85, 1.5], moss: [0.8, 2.1], clover: [0.9, 1.9], litter: [0.7, 1.5], pebbles: [0.6, 2.4], thornweed: [0.7, 1.5], cinderweed: [0.7, 1.6], seagrass: [0.6, 1.2], glowcaps: [0.8, 1.7] };
/** Petals are painted in this and nothing else is; the shader puts the country's own colour in its place. */
const MARK = PETAL;

/** One program for all kinds: what differs is in uniforms, or every new country would cost a shader in the middle of a ride. */
const PARS = /* glsl */`
${CAVE_PARS}
// Where the hill is cut open nothing grows in the air.
float caveOpen( vec2 b ) { vec4 cv; return caveAt( vec3( b.x, 0.0, b.y ), cv ) && cv.a > -0.5 && cv.b < cv.g && cv.b > cv.r - 0.9 ? 0.0 : 1.0; }
uniform sampler2D uPatchH, uPatchC, uNear;
uniform mediump sampler2DArray uPatchK;
uniform vec4 uPatchAt, uNearAt;
uniform vec2 uCover;
uniform vec4 uCrop; // side of the tile, least and greatest depth of water, first layer of its patches
uniform float uWideCrop;
uniform float uSpan; // so many times further out everything close by goes over into what is further off
#define TILE uCrop.x
#define WET uCrop.yz
#define SLOT uCrop.w
float coverH( vec2 p ) {
  // Exactly the ground's own triangles.
  vec2 g = clamp( ( p - uPatchAt.xy ) / 2.0, vec2( 0.0 ), vec2( ${(FINE - 1.001).toFixed(3)} ) ), c = floor( g ), f = g - c;
  ivec2 i = ivec2( c );
  float a = texelFetch( uPatchH, i, 0 ).r, b = texelFetch( uPatchH, i + ivec2( 1, 0 ), 0 ).r, d = texelFetch( uPatchH, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( uPatchH, i + ivec2( 1, 1 ), 0 ).r;
  return f.x >= f.y ? a + ( b - a ) * f.x + ( e - b ) * f.y : a + ( e - d ) * f.x + ( d - a ) * f.y;
}
float cHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec3 vSpot;
vec3 vPos;
${PAINTED ? `
uniform sampler2DArray uSurfTint;
uniform vec4 uGrass;
uniform float uGrassy;
/** Stones are dark where water has been over them. */
uniform float uStony;
uniform vec2 uBlades;
/** What share of the kind may stand. Whoever comes early in the list is there wherever little grows, so a kind that is rare here costs little. */
uniform float uKeep;
${WAY_GLSL}
${FEET_NEAR_GLSL}
${WEAR_GLSL}
vec2 awayFrom( vec2 p ) { vec2 g = vec2( feetAt( p + vec2( 0.5, 0.0 ) ).x - feetAt( p - vec2( 0.5, 0.0 ) ).x, feetAt( p + vec2( 0.0, 0.5 ) ).x - feetAt( p - vec2( 0.0, 0.5 ) ).x ); return g / max( length( g ), 0.05 ); }
/** Everything that grows in a country grows thicker round trunks and rocks, below them more than above, and along the foot of walls. Back comes how gladly; below nothing for whoever has been moved to a wall. */
float gather( inout vec2 p, float dice ) {
  vec3 f = feetAt( p );
  if ( f.y > 0.3 && f.x < 3.2 ) { vec2 g = awayFrom( p ); p -= g * ( f.x - 1.7 * ( 0.04 + 0.96 * clamp( f.x / 3.2, 0.0, 1.0 ) ) ); return 1.0 + clamp( ( coverH( p - g * 0.6 ) - coverH( p + g * 0.9 ) ) * 1.1, -0.45, 0.75 ); }
  if ( f.y <= 0.3 && f.x < 1.7 && dice < 0.6 ) { p -= awayFrom( p ) * ( f.x - 0.08 - 0.3 * dice ); return -1.0; }
  return 0.0;
}
` : ''}
`;
const PLACE = /* glsl */`
{
  vec2 b = instanceMatrix[3].xz;
  b += floor( ( uCover - b ) / TILE + 0.5 ) * TILE;
  ${PAINTED ? 'float glad = gather( b, cHash( floor( b * 6.0 ) + 2.5 ) );' : ''}
  vec2 q = ( b - uPatchAt.xy ) * uPatchAt.w, k = ( q * ${(COARSE - 1).toFixed(1)} + 0.5 ) / ${COARSE.toFixed(1)};
  vec4 dark = textureLod( uPatchK, vec3( k, SLOT ), 0.0 ), light = textureLod( uPatchK, vec3( k, SLOT + 1.0 ), 0.0 ), petal = textureLod( uPatchK, vec3( k, SLOT + 2.0 ), 0.0 );
  vec4 soil = textureLod( uPatchC, ( q * ${(FINE - 1).toFixed(1)} + 0.5 ) / ${FINE.toFixed(1)}, 0.0 ), way = textureLod( uNear, ( b - uNearAt.xy ) * uNearAt.w, 0.0 );
  float r = ${PAINTED ? 'instanceMatrix[3].y' : 'cHash( floor( b * 5.0 ) + 0.5 )'}, dice = cHash( floor( b * 7.0 ) + 9.5 ), deep = ( petal.a * 255.0 - 128.0 ) / 64.0, d = length( b - uCover );
  float alive = ${PAINTED ? 'clamp( ( ( dark.a * 1.02 - 0.004 ) * ( 1.0 + 1.3 * max( glad, 0.0 ) + step( glad, -0.5 ) ) * uKeep - r ) * 30.0, 0.0, 1.0 )' : 'step( r, ( dark.a * 1.02 - 0.004 ) )'} * step( dice, soil.a * 1.1 ) * step( WET.x, deep ) * step( deep, WET.y );
  float road = ( 1.0 - way.r ) * 8.0;
  ${PAINTED ? `vec4 drift = textureLod( uSurfTint, vec3( b / 31.0, ${SURFACES.indexOf('earth')}.0 ), 1.0 ); vec3 foot = feetAt( b );
  way = textureLod( uNear, ( b + ( vec2( drift.a, drift.g ) - 0.5 ) * 2.0 - uNearAt.xy ) * uNearAt.w, 0.0 ); road = ( 1.0 - way.r ) * 8.0;
  vec4 wear = wearAt( b ); float fine_ = textureLod( uSurfTint, vec3( b / 4.7 + 0.43, ${SURFACES.indexOf('earth')}.0 ), 1.0 ).a;
  // The ground's own noise (TREAD in ground.ts): where it shows bare earth nothing stands.
  float tread = smoothstep( 0.34, 0.72, wear.x + ( drift.a - 0.5 ) * 0.44 + ( fine_ - 0.5 ) * 0.40 ), worn = max( max( wayShare( road, drift.a ), smoothstep( 0.12, 0.78, way.g ) ), tread );
  // Between the stones of a street nothing gets up again; only right against a wall nobody treads on it.
  alive *= 1.0 - step( 0.4, way.g ) * step( 0.5, way.b ) * step( 0.4, foot.x );
  alive *= step( 0.05, foot.x ) * step( foot.z, 0.35 ) * ( glad < -0.5 ? step( wayShare( road, drift.a ), 0.6 ) * 0.85 : step( cHash( floor( b * 5.0 ) + 0.5 ) * 0.8 + 0.12, 1.0 - worn ) * ( 1.0 - 0.4 * worn ) * ( 1.0 + 0.25 * glad ) );` : 'alive *= step( way.g, 0.36 + 0.1 * dice ) * step( 2.7 + r * 0.8, road );'}
  ${PAINTED ? `{
    float white = step( 0.58, min( soil.r, min( soil.g, soil.b ) ) ), fallen = 0.86 * smoothstep( 0.22, 0.80, wear.y + ( drift.a - 0.5 ) * 0.62 + ( drift.g - 0.5 ) * 0.55 ), burnt = smoothstep( 0.44, 0.80, wear.z + ( drift.a - 0.5 ) * 0.40 );
    // Shorter and thinner for a pace or two before it gives up; gone under rubble and cinders, but for the few that come up between the stones.
    alive *= ( 1.0 - 0.42 * uGrassy * max( smoothstep( 0.03, 0.34, wear.x ), smoothstep( 0.03, 0.40, max( wear.y * 0.5, wear.z * 0.8 ) ) ) ) * mix( step( burnt * 1.05, dice ), 1.0, uStony ) * mix( step( fallen * 0.82, dice ), 1.0, uStony );
    // Where no scythe and no sheep gets at it, close to walls and fences and behind them, it stands higher; under a drift of snow it does not stand at all.
    float kept = max( ( 1.0 - smoothstep( 0.45, 2.2, foot.x ) ) * step( foot.y, 0.3 ), wear.w * 0.7 ) * ( 1.0 - worn ) * ( 1.0 - smoothstep( 0.03, 0.25, wear.x ) );
    alive *= ( 1.0 + kept * ( 0.25 + 0.42 * uGrassy ) * ( 0.6 + 0.8 * dice ) ) * ( 1.0 - white * smoothstep( 0.45, 0.8, wear.w ) * 0.8 );
  }` : ''}
  alive *= step( 0.0, q.x ) * step( q.x, 1.0 ) * step( 0.0, q.y ) * step( q.y, 1.0 );
  ${PAINTED ? 'd /= uBlades.y;' : ''}
  float e = d / uSpan, wider = ( uSpan - 1.0 ) / 0.7;
  // One tuft sinks where the other comes up, in the same place.
  if ( uWideCrop > 6.5 ) alive *= smoothstep( 0.0, 0.2, smoothstep( 45.0 + 12.0 * wider, 60.0 + 14.0 * wider, d ) * ( 1.0 - smoothstep( 74.0, 91.0, d ) ) - dice * 0.8 ) * ( 1.75 + 0.45 * dice );
  else if ( uWideCrop > 5.5 ) alive *= 1.0 - smoothstep( 16.5, 24.0, e );
  else if ( uWideCrop > 4.5 ) alive *= smoothstep( 14.0, 18.0, e ) * ( 1.0 - smoothstep( 23.0, 30.5, e ) );
  else if ( uWideCrop > 3.5 ) alive *= 1.0 - smoothstep( 15.0, 19.0, e );
  else if ( uWideCrop > 2.5 ) alive *= smoothstep( 7.0, 13.0, e ) * ( 1.0 - smoothstep( 31.0, 41.5, e ) );
  else if ( uWideCrop > 1.5 ) alive *= 1.0 - smoothstep( 10.5, 14.6, e );
  else if ( uWideCrop > 0.5 ) {
    // Where the full crop ends, fewer and larger ones carry it on.
    float keep = smoothstep( 19.0, 27.0, e ) * ( 1.0 - smoothstep( 44.0 + 13.0 * wider, 63.0 + 14.0 * wider, d ) ), size = 1.35 + 0.35 * dice;
    // Each one grows as he comes closer and sinks again behind him: none is there all at once.
    alive *= ${PAINTED ? 'smoothstep( 0.0, 0.16, keep - dice * 0.84 )' : 'step( dice, keep )'} * size;
  } else {
    // Shrink toward the edge of the tile, so nothing pops in.
    alive *= 1.0 - smoothstep( 23.0, 30.5, e );
  }
  ${PAINTED ? '// Along water the stones are larger ones.\n  alive *= 1.0 + uStony * 1.9 * dice * dice * smoothstep( -0.75, -0.2, deep );' : ''}
  alive *= caveOpen( b );
  vSpot = vec3( b, alive );
  vPos = vec3( b.x, coverH( b ), b.y );
  float shade = cHash( floor( b * 3.0 ) + 4.5 );
  vec3 paint = mix( dark.rgb * dark.rgb, light.rgb * light.rgb, shade * 0.7 + 0.3 * cHash( floor( b * 0.16 ) ) );
  paint = mix( paint, soil.rgb * soil.rgb * ( 1.05 + 0.3 * shade ), ${PAINTED ? 'max( light.a, uGrassy * 0.42 )' : 'light.a'} );
  ${PAINTED ? `paint *= 1.0 - 0.42 * uStony * smoothstep( -0.42, -0.06, deep );
  {
    float off = max( foot.x, 0.0 ), wide = textureLod( uSurfTint, vec3( b.yx / 97.0 + 0.37, ${SURFACES.indexOf('stone')}.0 ), 1.0 ).a; paint *= ( 1.0 - 0.34 * exp( - off * 4.2 ) - 0.18 * exp( - off * 1.1 ) ) * mix( 1.0, 0.78 + 0.44 * wide, uGrassy );
    // Pale at the tips where the wind goes over it.
    float up = smoothstep( 0.05, 0.34, position.y ), gust = smoothstep( 0.35, 1.0, sin( dot( b, vec2( 0.21, 0.09 ) ) - uTime * 1.1 + cHash( floor( b * 0.08 ) ) * 3.0 ) ) * smoothstep( 1.0, 2.0, uGrass.z );
    paint = mix( paint, paint * vec3( 1.55, 1.38, 1.02 ) + vec3( 0.03, 0.03, 0.012 ), up * uGrassy * ( uGrass.w * 0.6 + gust * 0.5 ) );
${USED ? `    // Dead where the ground says so (materials/used.ts), and single dead ones everywhere.
    { float dead = max( deadGrass( drift.a, wide, fine_, max( smoothstep( 0.02, 0.35, wear.x ), smoothstep( 5.0, 2.0, road ) ) ), 0.8 * uUsed * step( 0.86, dice ) ); paint = mix( paint, dot( paint, vec3( 0.30, 0.56, 0.14 ) ) * STRAW, dead * uGrassy * 0.72 ); }
` : ''}  }` : ''}
  if ( color.r > 0.55 && color.g < 0.12 && color.b > 0.55 ) vColor.rgb = petal.rgb * petal.rgb * color.r;
  else if ( min( color.r, min( color.g, color.b ) ) > 0.28 ) vColor.rgb = color.rgb * paint;
  else vColor.rgb = color.rgb;
  vCoverPetal = petal.rgb;
}
`;

export interface Cover {
  readonly object: THREE.Group;
  /** Call every frame. `share`: how much of it all to draw, 0..1. `most`: triangles it may cost; where ten kinds grow side by side, each has to give a little. */
  update(x: number, z: number, share: number, most: number, camera: THREE.Camera | null, /** Share of what stands furthest out. */ outer?: number): void;
  /** Everything that grows here, at once and in its final number: for somebody who has just arrived. */
  ripen(): void;
  /** For a card with room: so many times further out before the grass gets coarser, 1 to 1.7. Everything is planted anew for it, a kind a picture. */
  span(k: number): void;
  dispose(): void;
}

export function createGroundCover(patch: Patch, /** Who fetches somebody else's tufts (kit/grown). */ foundry: Foundry | null = null): Cover {
  const object = new THREE.Group(), view = new View(), made: { crop: Planted; mat: THREE.Material; n: number; slot: number; wide: Crop; keep: { value: number }; tris: number; blades: boolean; /** What keeps the soil covered gives way last. */ lawn: boolean; /** The same tufts once more: they cost nothing beyond the near ones. */ twin: boolean; edge: boolean }[] = [], missing: { slot: number; wide: Crop }[] = [];
  object.name = 'foliage';
  const geos = new Map<string, THREE.BufferGeometry>();
  COVERS.forEach((id, slot) => { for (const wide of (id === 'lawn' ? ['lawn', 'yard'] : TALL.has(id) ? (PAINTED ? ['near', 'mid', 'wide', 'edge'] : ['full', 'wide']) : [PAINTED ? 'low' : 'full']) as Crop[]) missing.push({ slot, wide }); });

  let thin = 1, settled = false, far = 1;
  /** Planted for another reach than the one wanted now: one after the other makes way, a kind a picture. */
  const old: typeof made = [];
  const renew = (): void => { const f = old.shift()!, i = made.indexOf(f); if (i >= 0) made.splice(i, 1); f.crop.dispose(); f.mat.dispose(); if (f.wide !== 'edge' || far > 1) make(f.slot, f.wide); else missing.push({ slot: f.slot, wide: f.wide }); };
  /** Ours stand there until theirs have come, and then give way one after the other. */
  const asked = new Set<string>(); let over = false;
  const askFor = (id: CoverId, slot: number): void => {
    if (!foundry || !grown.on || !(id in GROWN_COVER) || asked.has(id)) return; asked.add(id); const got: THREE.BufferGeometry[] = [];
    for (const d of [0, 1] as const) foundry.cast(`cover:${id as keyof typeof GROWN_COVER}`, -1, d, (g) => { got[d] = g; if (over || !got[0] || !got[1]) { if (over) g.dispose(); return; } for (const [k, s] of [[id, got[0]], [`${id}:far`, got[1]]] as const) { const was = geos.get(k); if (was) geos.set(`${k}:was`, was); geos.set(k, s); } old.push(...made.filter((f) => f.slot === slot && !old.includes(f))); });
  };
  /** Kinds are made when they first grow somewhere near. */
  const make = (slot: number, wide: Crop): void => {
    const id = COVERS[slot]!, [side, mode] = CROPS[wide], outer = wide === 'edge' || wide === 'wide', k = wide === 'edge' ? 1 : wide === 'wide' ? 1 + (far - 1) * 0.26 : far, tile = side * k, n = Math.round((wide === 'lawn' ? LAWN_MOST : wide === 'yard' ? YARD_N : COVER_MOST.get(id)! * (wide === 'wide' ? 1.5 : wide === 'edge' ? 1.7 : 1)) * k * k), rnd = mulberry32(31337 + slot * 97 + (mode > 3 ? 0 : mode) * 11), [lo, hi] = SCALE[id];
    const keep = { value: 1 };
    const [dry, deep] = WET[id] ?? [-9, 0.02], crop = new THREE.Vector4(tile, dry, deep, slot * 3);
    const mat = createWorldMaterial({
      key: 'continent-cover', leafy: true,
      patch: (sh) => {
        Object.assign(sh.uniforms, patchUniforms, caveUniforms, ZONED ? { uEarth: zoneUniforms.uStraw } : {}, { uCover: focus, uNear: landUniforms.uNear, uNearAt: landUniforms.uNearAt, uCrop: { value: crop }, uWideCrop: { value: mode }, uSpan: { value: far } }, PAINTED ? { uKeep: keep, uStony: { value: STONY.has(id) ? 1 : 0 }, ...feetUniforms, ...wearUniforms, ...bladeUniforms, uGrass: styleUniforms.uGrass, uGrassy: { value: id === 'plumes' ? 0.45 : id === 'tallgrass' ? 0.75 : GRASSY.has(id) ? 1 : 0 } } : {});
        // Lit from above whichever side one sees: a blade of grass has no dark side.
        if (PAINTED) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
        sh.vertexShader = spotted(sh.vertexShader)
          .replace('void main() {', `${PARS}${USED ? DEAD_GLSL : ''}\nvec3 vCoverPetal;\nvoid main() {`)
          .replace('#include <color_vertex>', `#include <color_vertex>\n${PLACE}`)
          .replace('vTex = aTex; vTexN = aTexN;', `vTex = aTex; vTexN = aTexN; if ( aTexN.w > ${(BLOOM_LAYER - 0.5).toFixed(1)} ) vTexN.xyz = max( vCoverPetal * 127.0, vec3( 1.0 ) );`)
          .replace('#include <project_vertex>', `vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z${PAINTED ? ' * vec3( uBlades.x, mix( 1.0, uGrass.x, uGrassy ), uBlades.x )' : ''} + vPos;\nvec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );\ngl_Position = projectionMatrix * mvPosition;`)
          .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4( wpos, 1.0 );')
          // Wind phase must come from the wrapped position, not from the tile.
          .replace('vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;', 'vec3 wp = vPos + transformed;');
      },
    });
    if (PAINTED) mat.side = THREE.DoubleSide;
    const plainer = PAINTED && (wide === 'yard' || wide === 'wide' || wide === 'mid' || wide === 'edge'), model = `${id}${plainer ? ':far' : ''}`; let g = geos.get(model);
    if (!g) { g = propGeometry(coverProp(id, MARK, plainer)); geos.set(model, g); askFor(id, slot); }
    const spots = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) spots.set([(rnd() - 0.5) * tile, (rnd() - 0.5) * tile, rnd() * 6.283, lo + (hi - lo) * rnd() ** 1.5], i * 4);
    const planted = createCrop(g, mat, spots, tile, REACH[wide][0] * (outer ? 1 : far), outer ? tile * 0.49 : REACH[wide][1] * far); planted.mesh.name = `cover-${id}`;
    object.add(planted.mesh);
    made.push({ crop: planted, mat, n, slot, wide, keep, tris: (g.index?.count ?? g.getAttribute('position').count) / 3, blades: PAINTED && !STONY.has(id), lawn: id === 'lawn', twin: wide === 'mid', edge: wide === 'edge' });
  };

  return {
    object,
    update(x, z, share, most, camera, outer = 1) {
      focus.value.set(x, z); view.look(x, z, camera);
      object.visible = share > 0.01;
      if (!object.visible) return;
      if (old.length) renew();
      else for (let i = 0; i < missing.length; i++) if (patch.there[missing[i]!.slot]! > 0.02 && (missing[i]!.wide !== 'edge' || outer > 0)) { const w = missing.splice(i, 1)[0]!; make(w.slot, w.wide); break; }
      // Nobody submits what cannot stand here: of a kind that is rare in this country only the first few are looked at. Round trunks more grows than elsewhere.
      let sum = 0, bed = 0;
      const part = (f: (typeof made)[number]): number => { const t = patch.there[f.slot]!; return t <= 0.02 ? 0 : PAINTED ? Math.min(1, t * 1.9) : 1; };
      for (const f of made) if (f.lawn) bed += f.n * f.tris * part(f); else if (!f.twin) sum += f.n * f.tris * part(f) * (f.edge ? outer : 1);
      // Slowly, so that nobody sees a meadow blink when one more kind comes into reach.
      const want = Math.min(1, Math.max(most * 0.3, most - bed) / Math.max(1, sum));
      if (!settled) { thin = want; settled = true; } else thin += Math.max(-0.012, Math.min(0.0025, want - thin));
      // Tufts are in random order, so drawing fewer thins evenly.
      for (const f of made) { const k = share * (f.lawn ? Math.min(1, (most * 0.7) / Math.max(1, bed)) : thin) * (f.blades ? bladeShare() : 1) * (f.edge ? outer : 1); f.keep.value = k; f.crop.show(Math.round(f.n * part(f) * k), view); }
    },
    span(k) {
      if (k === far || !PAINTED) return; far = k;
      old.length = 0; old.push(...made);
    },
    ripen() {
      while (old.length) renew();
      for (let i = missing.length - 1; i >= 0; i--) if (patch.there[missing[i]!.slot]! > 0.02 && (missing[i]!.wide !== 'edge' || far > 1)) { const w = missing.splice(i, 1)[0]!; make(w.slot, w.wide); }
      settled = false;
    },
    dispose() { over = true; object.removeFromParent(); for (const f of made) { f.crop.dispose(); f.mat.dispose(); } for (const g of geos.values()) g.dispose(); },
  };
}
