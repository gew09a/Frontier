import * as THREE from 'three';
import { PLAIN } from '../../graphics.ts';
import { createWorldMaterial, DEAD_GLSL, inLook, LAND_GLSL, OTHER, PAINTED, PUDDLE_GLSL, USED } from '../../materials/index.ts';
import { LATE } from '../../order.ts';
import { WAY_GLSL } from '../frontier/way.ts';
import { CAVE_PARS, caveHole, caveUniforms } from '../dungeon/material.ts';
import { FEET_NEAR_GLSL, feetUniforms } from './feetNear.ts';
import { GROUND_GLSL, groundUniforms } from './groundPictures.ts';
import { BANKS_M, WITHIN_M } from './build.ts';
import { CELL } from './grid.ts';
import { lightUniforms } from './light.ts';
import { BASALT_GLSL } from './melt.ts';
import { NEAR_M, UNDER_N } from './planting.ts';
import { LAND_HALF, NEAR_ON, NEAR_SHOWN } from '@frontier/shared';
import { WEAR_GLSL, wearUniforms } from './wearNear.ts';

/**
 * How the land is painted. One material for every chunk: the paint travels in the vertices, the
 * pictures come from one array, and what is far away slides onto the coarser grid by itself.
 */
export const FIGURE_MOST = 72;
export const landUniforms = {
  /** The eye the chunks were chosen for. Not the camera's: both have to agree on who is far. */
  uEye: { value: new THREE.Vector3() },
  /** Squares between one level of detail and the next (see select.ts). */
  uReach: { value: 88 },
  /** Roads near the player: red how close to one (1 in the middle), green settled ground, blue how finished, alpha firelight. */
  uNear: { value: null as THREE.Texture | null },
  /** Where that picture lies: x, z of its corner, metres it covers, and one over it. */
  uNearAt: { value: new THREE.Vector4(0, 0, 640, 1 / 640) },
  /** Roads of the whole land, small. */
  uFar: { value: null as THREE.Texture | null },
  /** What lies in the shade of trees: squares of 256 m, eight by eight of them, each in the layer its place says (woods.ts). How far out it holds. */
  uUnder: { value: null as THREE.DataArrayTexture | null }, uUnderEnd: { value: 700 },
  /** A picture cut into the turf (shared/realm/figures.ts): its strokes as x, z from and to, and the box they lie in as middle and halves. */
  uFigure: { value: Array.from({ length: FIGURE_MOST }, () => new THREE.Vector4()) }, uFigureN: { value: 0 }, uFigureBox: { value: new THREE.Vector4(1e6, 1e6, 1, 1) },
  /** 0..1: how hot the cracks are just now. */
  uHeat: { value: 1 },
};

/** Shared by land and water: where a vertex is now, between its own grid and the coarser one. */
export const SLIDE = /* glsl */`
uniform vec3 uEye;
uniform float uReach;
float slide( vec3 w, float cell ) { float end = cell * uReach; return smoothstep( end * 0.70, end * 0.96, distance( w, uEye ) ); }
`;

const VERT_PARS = /* glsl */`
attribute vec2 aH;
attribute vec4 aN;
attribute vec4 aTone, aRock, aShareA, aShareB, aCrown, aMore, aBank;
varying vec3 vWorld;
varying vec3 vUp, vFace;
varying vec3 vTone, vRock, vCrown;
varying vec4 vA, vB;
varying vec4 vMore; // snow, heat, wet, beds
varying vec4 vBank; // how near to lava, how near to running water (BANKS_M in build.ts), under a wall, how flat the river lies
varying float vWood, vTorn;
const vec3 aFx = vec3( 0.0 );
${SLIDE}
${LAND_GLSL}
vec3 landN;
`;
const VERT = /* glsl */`
{
  float cell = abs( position.y );
  vec3 w = vec3( modelMatrix[3][0] + position.x, aH.x, modelMatrix[3][2] + position.z );
  float k = slide( w, cell );
  w.y = mix( aH.x, aH.y, k ) - step( position.y, 0.0 ) * ( cell * 1.6 + 0.6 );
  vec2 f = mix( aN.xy, aN.zw, k );
  landN = vec3( f.x, sqrt( max( 0.0, 1.0 - dot( f, f ) ) ), f.y );
  transformed = vec3( position.x, w.y, position.z );
  // Painted by the slope of a wider piece of ground than it is lit by, or a narrow edge across the squares would come out as a saw.
  vWorld = w; vFace = landN; vUp = vec3( aN.z, sqrt( max( 0.0, 1.0 - dot( aN.zw, aN.zw ) ) ), aN.w );
}
vTone = wayLand( aTone.rgb * aTone.rgb ); vRock = aRock.rgb * aRock.rgb; vCrown = wayLand( aCrown.rgb * aCrown.rgb ); vWood = aCrown.a; vTorn = aMore.z;
vA = aShareA; vB = aShareB; vMore = vec4( aMore.xy, aTone.a, aRock.a ); vBank = aBank;
`;

/**
 * Earth that people have trodden bare. The land draws its roads and tracks with it, and a town its lanes and yards (paving.ts): one
 * country, one dust, and where the one ends in the other nobody sees a seam. `lot`: which of its shades; `rut`: how much of what lies below.
 */
export const DIRT_GLSL = /* glsl */`
float landSnow( vec3 tone ) { return smoothstep( 0.34, 0.55, dot( tone, vec3( 0.30, 0.56, 0.14 ) ) ) * smoothstep( 0.70, 0.84, min( tone.r, min( tone.g, tone.b ) ) / max( tone.r, max( tone.g, max( tone.b, 0.01 ) ) ) ); }
vec3 landDirt( vec3 tone, float lot, float snowy, float snow, float rut ) {
  // Dust of the country, as light as its own soil: pale on the downs, black in the Gloam.
  float day = clamp( dot( tone, vec3( 0.30, 0.56, 0.14 ) ) * 5.2, 0.26, 1.15 );
  vec3 dirt = mix( tone * vec3( 1.22, 0.98, 0.78 ), mix( vec3( 0.250, 0.182, 0.114 ), vec3( 0.440, 0.338, 0.220 ), lot ) * day, 0.58 * ( 1.0 - snow * 0.7 ) );
  // Where the soil is all but black, a way is the paler for the feet on it, or nobody would find it.
  dirt *= 1.0 + 0.7 * ( 1.0 - smoothstep( 0.035, 0.12, day / 5.2 ) );
  // Over snow a road is trodden snow, grey, and only in the ruts a little of what lies below.
  return mix( dirt, tone * mix( vec3( 0.50, 0.53, 0.59 ), vec3( 0.42, 0.38, 0.34 ), rut ), snowy );
}
`;

const FRAG_PARS = /* glsl */`
varying vec3 vWorld;
varying vec3 vUp, vFace;
varying vec3 vTone, vRock, vCrown;
varying vec4 vA, vB, vMore, vBank;
varying float vWood, vTorn;
uniform sampler2D uNear, uFar;
uniform vec4 uNearAt, uFigureBox;
uniform vec4 uFigure[ ${FIGURE_MOST} ];
uniform int uFigureN;
uniform float uHeat, uUnderEnd;
uniform mediump sampler2DArray uUnder;
uniform float uTime, uNight, uShimmer;
uniform vec3 uSkyLow;
${PAINTED ? DIRT_GLSL : ''}${USED ? DEAD_GLSL : ''}
${BASALT_GLSL}
vec3 landGlow = vec3( 0.0 );
float mirror = 0.0;
float ribAt( vec2 f, float blur ) { return texture( uSurfTint, vec3( f, float( SURF_EARTH ) ), blur ).a * 0.6 + texture( uSurfTint, vec3( f * vec2( 0.31, 0.22 ) + 0.4, float( SURF_STONE ) ), blur ).a * 0.4; }
${WEAR_GLSL}
/** Stone once more and finer, for the last twenty metres. Read from the one side it faces most: what is a finger wide shows no seam there, and three sides of it cost a waterfall a quarter of its picture. */
Surf gritAt( vec3 p, vec3 n ) {
  vec3 w = abs( n ), q = p / ( SURF_TILE[ SURF_STONE ] * 0.62 ); bool top = w.y >= max( w.x, w.z ), side_ = w.x > w.z; vec3 m = top ? vec3( 1.0 ) : vec3( 1.0, -1.0, 1.0 );
  vec3 dx = dFdx( q ) * m, dy = dFdy( q ) * m; q *= m; vec2 at = top ? q.xz : side_ ? q.zy : q.xy, ax = top ? dx.xz : side_ ? dx.zy : dx.xy, ay = top ? dy.xz : side_ ? dy.zy : dy.xy;
  vec4 c = textureGrad( uSurfTint, vec3( at, float( SURF_STONE ) ), ax, ay ), b = textureGrad( uSurfBump, vec3( at, float( SURF_STONE ) ), ax, ay ); vec2 d = b.rg - 0.50196;
  return Surf( surfTint( c.rgb, SURF_STONE ), c.a, b.b, ( top ? vec3( d.x, 0.0, d.y ) : side_ ? vec3( 0.0, - d.y, d.x ) : vec3( d.x, - d.y, 0.0 ) ) * 2.0 * SURF_STEEP[ SURF_STONE ] );
}
vec4 wayAt( vec2 p ) {
  vec4 far = vec4( texture2D( uFar, ( p + ${ LAND_HALF.toFixed( 1 ) } ) / ${ ( 2 * LAND_HALF ).toFixed( 1 ) } ).r, 0.0, 0.0, 0.0 );
  vec2 q = ( p - uNearAt.xy ) * uNearAt.w, e = abs( q - 0.5 );
  float in_ = 1.0 - smoothstep( 0.46, 0.495, max( e.x, e.y ) );
  return in_ > 0.0 ? mix( far, texture2D( uNear, q ), in_ ) : far;
}
`;

/** What gathers where something stands, in the country's own colours: soil and small stones heaped against it, leaves and roots round a trunk, green in the joints of a street, and less light. */
const AT_FEET = /* glsl */`
  if ( dist < 90.0 ) {
    vec3 foot = feetAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 0.5 ); float off = max( foot.x, 0.0 );
    if ( off < 3.4 ) {
      float tree = smoothstep( 0.55, 0.95, foot.y ), snowy = smoothstep( 0.15, 0.6, vMore.x );
      Surf earth = surfFlat( SURF_EARTH, wp, 1.2 );
      float heap = ( 1.0 - smoothstep( 0.0, mix( 0.75, 1.9, tree ), off + ( earth.h - 0.5 ) * 0.5 ) ) * ( 1.0 - 0.8 * foot.z ) * ( 1.0 - 0.6 * snowy ), k = surfEdge( s, earth, heap * 0.82, 0.30 );
      vec3 own = vTone * vec3( 0.80, 0.70, 0.58 ), heaped = mix( mix( own, vec3( 0.165, 0.122, 0.078 ), 0.35 ), col * 0.80, 0.40 );
      heaped = mix( heaped, mix( mix( own, vec3( 0.170, 0.112, 0.056 ), 0.45 ), col * 0.75, 0.35 + 0.3 * n ), tree );
      heaped = mix( heaped, mix( vec3( 0.120, 0.135, 0.058 ), col * 0.8, 0.55 ), smoothstep( 0.45, 0.6, grade ) * smoothstep( 0.4, 0.9, worn ) * ( 1.0 - snowy ) );
      col = mix( col, heaped, k ); s = surfOver( s, earth, heap * 0.82, 0.30 ); gloss *= 1.0 - 0.6 * k; landGlow *= 1.0 - k;
      // Under the eaves and along every wall the ground is never dry: a dark band, wider here and narrower there, and green at its rim.
      float damp = ( 1.0 - smoothstep( 0.10, 1.15 + ( n - 0.5 ) * 1.3 + ( earth.h - 0.5 ) * 0.6, off ) ) * step( foot.y, 0.3 ) * ( 1.0 - foot.z ) * ( 1.0 - 0.7 * snowy );
      col = mix( col, mix( col, vec3( dot( col, vec3( 0.34, 0.50, 0.16 ) ) ) * vec3( 0.92, 1.02, 0.72 ), 0.35 ) * 0.52, damp * 0.82 * ( 1.0 - smoothstep( 60.0, 90.0, dist ) ) ); gloss = mix( gloss, 0.7, damp * 0.4 );
      col *= 1.0 - ( 0.38 * exp( - off * 4.2 ) + 0.18 * exp( - off * 1.1 ) ) * ( 1.0 - smoothstep( 50.0, 90.0, dist ) );
    }
  }
`;
/** A hillside is never one colour: broad patches of its own, darker and cooler where it stays damp, paler where the sun has been, with soft edges and nothing smaller than a pace. */
const DRIFTS = /* glsl */`{
    float a = smoothstep( 0.40, 0.60, n * 0.62 + drift.g * 0.38 ), b = smoothstep( 0.52, 0.70, texture( uSurfTint, vec3( wp / 13.0 + 0.61, float( SURF_EARTH ) ) ).a * 0.6 + wide * 0.4 ), live = turfy * mid_;
    col = mix( col, mix( col * vec3( 0.80, 0.88, 0.86 ), col * vec3( 1.13, 1.07, 0.93 ), a ), live * 0.85 );
    col = mix( col, col * vec3( 1.20, 1.08, 0.82 ), b * live * 0.45 );
  }`;
/** Tired grass and dust for a pace or two along every way. */
const DUSTY = /* glsl */`{
    float tired = ( smoothstep( 4.6, 2.2, road + ( n - 0.5 ) * 2.0 ) + max( smoothstep( 0.02, 0.45, way.g ), smoothstep( 0.03, 0.40, wear.x ) ) ) * 0.5 * near_ * ( 1.0 - 0.8 * vMore.x );
    col = mix( col, col * vec3( 1.12, 1.03, 0.86 ), tired * 0.6 );
  }`;

/**
 * Under trees lies what has come down from them, on the turf in some places and through and through in others: the crowns' own shade (woods.ts) says where.
 * It begins in tongues out in the meadow and has closed after a few trunks, so a wood has no line round it.
 */
const WOOD_FLOOR = /* glsl */`float canopy = 0.0;
  if ( dist < uUnderEnd ) { vec2 sq_ = floor( wp / ${NEAR_M.toFixed(1)} ); canopy = texture( uUnder, vec3( wp / ${NEAR_M.toFixed(1)} - sq_, mod( sq_.x, ${UNDER_N.toFixed(1)} ) + ${UNDER_N.toFixed(1)} * mod( sq_.y, ${UNDER_N.toFixed(1)} ) ) ).r; }
  if ( canopy > 0.008 && near_ > 0.0 ) {
    float t = smoothstep( 0.10, 0.40, sqrt( canopy ) * 0.72 + ( n - 0.5 ) * 0.50 + ( wide - 0.5 ) * 0.30 - 0.06 ) * near_ * ( 1.0 - 0.62 * snowy_ ) * ( 1.0 - 0.7 * crusty );
    if ( t > 0.01 ) {
      Surf leaf = groundFlat( GR_LITTER, wp ); float lum = dot( vTone, vec3( 0.30, 0.56, 0.14 ) ), k = surfEdge( s, leaf, t * 0.92, 0.42 );
      // Last year's leaves and this year's needles, as light as the country's own soil, and damp where it is thickest.
      vec3 mould = mix( vTone * vec3( 0.92, 0.76, 0.60 ), vec3( 1.42, 0.92, 0.48 ) * lum, 0.52 ) * ( 0.62 + 0.52 * leaf.h ) * ( 1.0 - 0.22 * smoothstep( 0.5, 1.0, canopy ) );
      col = mix( col, mould, k * 0.92 ); s = surfOver( s, leaf, t * 0.92, 0.42 ); turfy *= 1.0 - 0.8 * k;
    }
  }`;
/** What has fallen off a wall that nobody mends: broken stone in its own colour, thick at its foot, single pieces of it further out in the grass. */
const FALLEN = /* glsl */`vec4 wear = dist < 240.0 ? wearAt( wp ) : vec4( 0.0 );
  if ( wear.y > 0.03 ) {
    float t = smoothstep( 0.22, 0.74, wear.y + ( n - 0.5 ) * 0.62 + ( drift.g - 0.5 ) * 0.55 ); t *= 1.0 - 0.72 * ( 1.0 - snowy_ ) * smoothstep( 0.50, 0.60, texture( uSurfTint, vec3( wp.yx / 6.1 + 0.29, float( SURF_EARTH ) ) ).a ) * smoothstep( 1.0, 0.55, wear.y );
    if ( t > 0.01 ) {
      Surf peb = groundFlat( GR_GRAVEL, wp ); float k = surfEdge( s, peb, t, 0.44 ) * ( 1.0 - 0.72 * snowy_ );
      col = mix( col, mix( vRock * 1.10, vec3( dot( vRock, vec3( 0.36, 0.50, 0.14 ) ) ) * vec3( 1.10, 1.03, 0.92 ), 0.45 ) * ( 0.58 + 0.66 * peb.h ), k * 0.94 ); s = surfOver( s, peb, t * ( 1.0 - 0.72 * snowy_ ), 0.44 ); gloss = mix( gloss, 0.3, k ); turfy *= 1.0 - k;
    }
  }`;
/** Ground that feet have worn round whatever stands here and between one thing and the next. Its rim is the noise's, of two sizes: tongues of grass reach in, and bare spots lie out in the grass. */
const TREAD = /* glsl */`if ( wear.x > 0.02 ) {
    float tuft_ = texture( uSurfTint, vec3( wp / 4.7 + 0.43, float( SURF_EARTH ) ) ).a;
    settled = max( settled, 0.97 * smoothstep( 0.34, 0.72, wear.x + ( n - 0.5 ) * 0.44 + ( tuft_ - 0.5 ) * 0.40 + ( wide - 0.5 ) * 0.16 ) ); worn = max( worn, settled );
  }
  `;
/** What fire has done, and what the wind has laid down since: soot and cinders, then snow, sand or dead leaves in the lee, whichever the country has to give. It lies on everything, on trodden ground a little less. */
const DRIFTED = /* glsl */`if ( wear.z > 0.03 ) {
    // A little of it is only dirt: ground that is never dry and never clean, the darker the more feet have been at it.
    float churn = texture( uSurfTint, vec3( wp / 2.9 + 0.17, float( SURF_EARTH ) ) ).a, grime = smoothstep( 0.05, 0.42, wear.z + ( churn - 0.5 ) * 0.34 + ( n - 0.5 ) * 0.18 ) * ( 1.0 - smoothstep( 90.0, 220.0, dist ) * 0.4 );
    col = mix( col, col * mix( vec3( 0.60, 0.54, 0.50 ), vec3( 0.46, 0.41, 0.38 ), smoothstep( 0.42, 0.62, churn ) ), grime * ( 0.45 + 0.55 * worn ) ); gloss = mix( gloss, 0.75, grime * worn * 0.6 );
    float k = smoothstep( 0.50, 0.94, wear.z + ( n - 0.5 ) * 0.40 + ( drift.g - 0.5 ) * 0.36 );
    float fleck = texture( uSurfTint, vec3( wp / 1.3, float( SURF_EARTH ) ) ).a;
    col = mix( col, mix( vec3( 0.026, 0.023, 0.022 ), vec3( 0.17, 0.16, 0.155 ), smoothstep( 0.60, 0.80, fleck ) * 0.75 ) + col * 0.16, k * 0.86 ); gloss *= 1.0 - k; landGlow *= 1.0 - k;
  }
  if ( wear.w > 0.03 ) {
    float white = max( vA.w, vMore.x ), sandy = vA.z, gone_ = 1.0 - 0.72 * worn * ( 1.0 - 0.5 * white );
    int of_ = white > 0.35 ? GR_SNOW : sandy > 0.30 ? GR_SAND : GR_LITTER;
    float k = smoothstep( 0.36, 0.84, wear.w + ( n - 0.5 ) * 0.52 + ( drift.g - 0.5 ) * 0.44 ) * gone_ * ( 1.0 - 0.6 * smoothstep( 0.2, 0.6, vA.w * ( 1.0 - white ) ) );
    if ( k > 0.01 ) {
      Surf blown = groundFlat( of_, wp ); float e = surfEdge( s, blown, k, 0.40 ), lum = dot( vTone, vec3( 0.30, 0.56, 0.14 ) );
      vec3 what = of_ == GR_LITTER ? mix( vTone * vec3( 0.94, 0.80, 0.62 ), vec3( 1.40, 0.90, 0.46 ) * lum, 0.5 ) * ( 0.62 + 0.60 * blown.h ) : vTone * ( of_ == GR_SNOW ? 1.0 : 1.10 );
      col = mix( col, what, e * ( of_ == GR_LITTER ? 0.74 : 0.94 ) ); s = surfOver( s, blown, k, 0.40 ); gloss *= 1.0 - 0.5 * e;
    }
  }
  `;

/**
 * Where a way comes to a village every cart keeps to the same two ruts, and they have grown deep: dark and damp at the bottom, their rims thrown up and dry,
 * here and there with water in them. Between them and beside them what the wheels leave alone is green. Not on cobbles, and not where the ground is a yard.
 */
const CARTS = /* glsl */`if ( road < 3.4 && dist < 88.0 && grade < 0.5 ) {
      float own_ = rutAt( wp + ( vec2( drift.g, n ) - 0.5 ) * 0.7 ), cart = ( 1.0 - smoothstep( 0.22, 0.72, way.g ) ) * ( 1.0 - smoothstep( 60.0, 86.0, dist ) ) * smoothstep( 0.26, 0.44, wide * 0.55 + n * 0.45 );
      float deep = smoothstep( 0.50, 0.80, own_ ) * cart, rim_ = smoothstep( 0.16, 0.36, own_ ) * ( 1.0 - smoothstep( 0.40, 0.58, own_ ) ) * cart;
      dirt = mix( dirt, dirt * vec3( 0.42, 0.38, 0.36 ), deep * 0.94 ); dirt *= 1.0 + 0.24 * rim_; rut = max( rut, deep );
      // Between the wheels, where only the horse goes.
      worn *= 1.0 - 0.62 * cart * step( 0.004, own_ ) * ( 1.0 - smoothstep( 0.10, 0.30, own_ ) ) * ( 1.0 - smoothstep( 0.0, 1.0, road ) ) * ( 1.0 - snowy_ ) * smoothstep( 0.40, 0.55, wide * 0.5 + drift.g * 0.5 );
    }`;

/**
 * A land that is used (materials/used.ts). Bare earth is no smooth floor: damp dark stains with frayed rims, dust trodden pale between them, its own drawing deeper, and the tops of
 * small stones where they have worked their way up. In the meadows the grass is dead in places, the more the nearer to where people go, and here and there it is gone.
 */
const WORN_LAND = /* glsl */`{
    float open_ = ( 1.0 - steep ) * ( 1.0 - snowy_ ), tuft_ = texture( uSurfTint, vec3( wp / 4.7 + 0.43, float( SURF_EARTH ) ) ).a, bare_ = worn * ( 1.0 - smoothstep( 0.36, 0.60, grade ) ) * open_ * uUsed;
    if ( bare_ > 0.01 ) {
      float small_ = texture( uSurfTint, vec3( wp.yx / 1.9 + 0.57, float( SURF_EARTH ) ) ).a, by_ = 1.0 - smoothstep( 40.0, 140.0, dist );
      float stain = smoothstep( 0.47, 0.60, n * 0.34 + tuft_ * 0.42 + mix( 0.5, small_, by_ ) * 0.24 ), dust_ = smoothstep( 0.50, 0.66, wide * 0.40 + ( 1.0 - tuft_ ) * 0.60 );
      col *= mix( vec3( 1.0 ), vec3( 0.62, 0.57, 0.55 ), stain * bare_ * 0.85 ); col *= 1.0 + 0.14 * dust_ * ( 1.0 - stain ) * bare_;
      s.tint = max( vec3( 0.25 ), mix( vec3( 1.0 ), s.tint, 1.0 + 0.9 * bare_ * by_ ) ); s.slope *= 1.0 + 0.5 * bare_; gloss = mix( gloss, 0.62, stain * bare_ * 0.5 );
      float lie_ = smoothstep( 0.46, 0.60, small_ * 0.45 + drift.g * 0.55 ) * bare_ * ( 1.0 - smoothstep( 22.0, 60.0, dist ) );
      if ( lie_ > 0.02 ) { Surf peb = groundFlat( GR_GRAVEL, wp ); float k = smoothstep( 0.56, 0.70, peb.h ) * lie_; col = mix( col, mix( vRock, vec3( dot( vRock, vec3( 0.34, 0.50, 0.16 ) ) ), 0.4 ) * ( 0.62 + 0.60 * peb.h ), k * 0.85 ); s.slope = mix( s.slope, peb.slope, k ); }
    }
    float grassy_ = turfy * open_ * ( 1.0 - worn ) * mid_ * ( 1.0 - 0.6 * smoothstep( 60.0, 320.0, dist ) );
    if ( grassy_ > 0.01 ) {
      float dead = deadGrass( n, wide, tuft_, max( smoothstep( 0.02, 0.35, wear.x ), smoothstep( 5.0, 2.0, road ) ) ), lum = dot( col, vec3( 0.30, 0.56, 0.14 ) );
      col = mix( col, lum * STRAW, dead * grassy_ * 0.62 ); col = mix( col, lum * vec3( 1.20, 0.96, 0.62 ) * 0.88, smoothstep( 0.80, 1.0, dead ) * grassy_ * smoothstep( 0.52, 0.62, tuft_ ) * 0.6 );
    }
  }
  `;

const FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vWorld.xz;
  float dist = vViewPosition.z, near_ = 1.0 - smoothstep( 70.0, 220.0, dist ), mid_ = 1.0 - smoothstep( 500.0, 1600.0, dist );
  // The same pictures many times larger: slow drifts of tone, so that no meadow is a carpet.
  vec4 drift = texture( uSurfTint, vec3( wp / 31.0, float( SURF_EARTH ) ) );
  float n = drift.a, wide = texture( uSurfTint, vec3( wp.yx / 97.0 + 0.37, float( SURF_STONE ) ) ).a, vast = texture( uSurfTint, vec3( wp / 610.0 + 0.11, float( SURF_STONE ) ) ).a;
  // From a kilometre off a picture of thirty metres would be seen side by side all over a mountain: there larger ones take its place.
  { float away = smoothstep( 500.0, 1500.0, length( vWorld - cameraPosition ) ); if ( away > 0.004 ) { n = mix( n, texture( uSurfTint, vec3( wp.yx / 263.0 + 0.61, float( SURF_EARTH ) ) ).a, away ); wide = mix( wide, texture( uSurfTint, vec3( wp / 431.0 + 0.23, float( SURF_STONE ) ) ).a, away ); } }

  // The two pictures that count most here, one laid over the other by the height of their own stones.
  // From which side it is seen. Mostly the rounded normal says so, and the triangle itself only puts in a word near by: on a narrow cliff the rounded one looks
  // somewhere else and its picture would be drawn out into hair, but where the triangles had the say, neighbours took their pictures from different sides and stood out as a saw.
  vec3 side = normalize( cross( dFdx( vWorld ), dFdy( vWorld ) ) ); side = normalize( mix( normalize( vFace ) * 1.6 + ( side.y < 0.0 ? - side : side ), vUp, smoothstep( 120.0, 320.0, dist ) ) );
  bool bank = min( vUp.y, side.y ) < ${inLook('0.76', '0.86')} && dist < 320.0;
  float w[ 8 ];
  w[ 0 ] = vA.x; w[ 1 ] = vA.y; w[ 2 ] = vA.z; w[ 3 ] = vA.w; w[ 4 ] = vB.x; w[ 5 ] = vB.y; w[ 6 ] = vB.z; w[ 7 ] = vB.w;
  int p0 = 0, p1 = 1; float w0 = -1.0, w1 = -1.0;
  for ( int i = 0; i < 8; i ++ ) { if ( w[ i ] > w0 ) { p1 = p0; w1 = w0; p0 = i; w0 = w[ i ]; } else if ( w[ i ] > w1 ) { p1 = i; w1 = w[ i ]; } }
  Surf s; if ( bank ) s = groundRound( p0, vWorld, side ); else s = groundFlat( p0, wp );
  float gloss = GR_GLOSS[ p0 ], turfy = p0 == GR_TURF ? 1.0 : 0.0, crusty = p0 == GR_CRUST ? 1.0 : 0.0;
  if ( w1 > 0.04 ) {
    Surf o; if ( bank ) o = groundRound( p1, vWorld, side ); else o = groundFlat( p1, wp );
    // Patches a few metres across, not a mixture: here there is moss, and there there is not.
    float t = clamp( w1 / ( w0 + w1 ) + ( n - 0.5 ) * 0.9 + ( wide - 0.5 ) * 0.5, 0.0, 1.0 ), e = surfEdge( s, o, t, 0.16 );
    s = surfOver( s, o, t, 0.16 ); gloss = mix( gloss, GR_GLOSS[ p1 ], e );
    turfy = mix( turfy, p1 == GR_TURF ? 1.0 : 0.0, e ); crusty = mix( crusty, p1 == GR_CRUST ? 1.0 : 0.0, e );
  }
  ${PAINTED ? `// Cracked earth lies open only here and there; in between dust has filled the joints.
  float dust = ( p0 == GR_CRACKED ? 1.0 : p1 == GR_CRACKED ? 0.6 : 0.0 ) * mix( 0.30, 1.0, smoothstep( 0.42, 0.66, n * 0.62 + wide * 0.46 ) );
  s.slope *= 1.0 - 0.78 * dust; s.tint = mix( s.tint, vec3( 1.0 ), 0.72 * dust ); s.open = mix( s.open, 1.0, 0.85 * dust );` : ''}
  vec3 col = vTone * ( 0.70 + 0.42 * wide + 0.20 * vast );
  ${PAINTED ? `// Snow, by its colour: light, and of no colour. In the sun it stays below white, or nothing on it could be read.
  float snowy_ = smoothstep( 0.34, 0.55, dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) ) * smoothstep( 0.70, 0.84, min( vTone.r, min( vTone.g, vTone.b ) ) / max( vTone.r, max( vTone.g, max( vTone.b, 0.01 ) ) ) );
  col *= 1.0 - 0.11 * snowy_;` : ''}
  ${PAINTED ? DRIFTS : ''}
  // Bare soil where the grass has given up.
  float worn_ = turfy * smoothstep( 0.92, 1.25, n + wide * 0.72 ) * mid_;
  col = mix( col, col * vec3( 0.92, 0.72, 0.56 ), worn_ * 0.75 );
  ${PAINTED ? WOOD_FLOOR : ''}
  // From above a wood is its crowns; beyond the last single tree, the ground itself wears them.
  float roof = vWood * smoothstep( 90.0, 420.0, dist );
  if ( roof > 0.0 ) {
    float lump = texture( uSurfTint, vec3( wp / 52.0, float( SURF_COBBLE ) ) ).a, lump2 = texture( uSurfTint, vec3( wp / 131.0 + 0.3, float( SURF_COBBLE ) ) ).a;
    vec3 leaf = vCrown * ( 0.50 + 0.62 * mix( lump, 0.55, smoothstep( 1500.0, 4000.0, dist ) ) + 0.32 * lump2 );
    col = mix( col, leaf, roof ); s.tint = mix( s.tint, vec3( 1.0 ), roof ); s.open = mix( s.open, 1.0, roof ); s.slope *= 1.0 - roof; gloss *= 1.0 - roof;
  }

  // Heat: the cracks of the crust go down to where it is still soft.
  if ( vMore.y > 0.02 ) {
    float seam = ( 1.0 - smoothstep( 0.02, 0.16, s.h ) ) * crusty, breath = 0.72 + 0.28 * sin( uTime * 0.7 + wp.x * 0.11 + wp.y * 0.07 + wide * 9.0 );
    // Only here and there, where it has not had time yet: a field of it glowing in every joint is a floor with lamps under it.
    float hot = seam * smoothstep( 0.60, 0.74, vMore.y * 0.30 + wide * 0.44 + vast * 0.24 + vBank.x * 0.06 ) * breath * uHeat;
    landGlow = ember( hot * 0.45 ) * hot * 0.8 * ( 0.35 + 0.65 * mid_ );
  }

  // Where worlds were torn: pieces of three of them side by side, frost, ember and something that is not ground, and light where they do not meet.
  if ( vTorn > 0.02 ) {
    float k = smoothstep( 0.12, 0.55, vTorn ), m = vast * 0.5 + texture( uSurfTint, vec3( wp.yx / 230.0 + 0.62, float( SURF_EARTH ) ) ).a * 0.5 + ( wide - 0.5 ) * 0.10 + ( n - 0.5 ) * 0.05;
    float frost = smoothstep( 0.545, 0.56, m ), deep = smoothstep( 0.455, 0.44, m ), seam = ( 1.0 - smoothstep( 0.02, 0.15, s.h ) );
    vec3 piece = mix( col * vec3( 1.10, 0.86, 0.78 ), vec3( 0.36, 0.46, 0.56 ) * ( 0.72 + 0.5 * n ), frost * 0.82 );
    piece = mix( piece, vec3( 0.050, 0.040, 0.085 ) * ( 0.6 + 1.0 * wide ), deep * 0.86 );
    gloss = mix( gloss, mix( gloss, 0.9, max( frost, deep ) ), k );
    float rim = max( 1.0 - smoothstep( 0.0, 0.011, abs( m - 0.552 ) ), 1.0 - smoothstep( 0.0, 0.011, abs( m - 0.448 ) ) ), beat = 0.62 + 0.38 * sin( uTime * 0.8 + wp.x * 0.05 - wp.y * 0.04 );
    col = mix( col, piece * ( 1.0 - 0.6 * rim ), k );
    landGlow += k * ( rim * rim * beat * mix( vec3( 0.55, 0.16, 0.85 ), vec3( 0.12, 0.72, 0.90 ), step( 0.5, m ) ) * 0.85
      + seam * beat * near_ * ( deep * vec3( 0.32, 0.12, 0.70 ) + ( 1.0 - frost ) * ( 1.0 - deep ) * vec3( 0.75, 0.24, 0.05 ) ) * 0.55 );
  }

  // ── Beside lava: first the black rock it has built its own banks of, in tongues where it once ran over; then cinders; then ash. ──
  float brink = ( 1.0 - vBank.x ) * ${BANKS_M.lava.toFixed(1)}, burnt = 0.0;
  if ( vBank.x > 0.004 ) {
    float off = brink + ( wide - 0.5 ) * 13.0 + ( n - 0.5 ) * 5.0;
    float tongue = smoothstep( 0.52, 0.57, texture( uSurfTint, vec3( wp / 71.0 + 0.23, float( SURF_EARTH ) ) ).a * 0.62 + wide * 0.38 ) * ( 1.0 - smoothstep( 22.0, 40.0, brink ) );
    float rock_ = max( 1.0 - smoothstep( 5.0, 9.0, off ), tongue );
    Surf clink; if ( bank ) clink = groundRound( GR_CRUST, vWorld, side ); else clink = groundFlat( GR_CRUST, wp );
    burnt = 1.0 - smoothstep( 9.0, 34.0, off );
    float grey = dot( col, vec3( 0.30, 0.56, 0.14 ) ); col = mix( col, mix( vec3( grey ), col, 0.45 ) * min( 1.0, 0.062 / max( grey, 0.01 ) ) * vec3( 1.03, 0.98, 0.97 ), burnt );
    float k = surfEdge( s, clink, rock_, 0.22 );
    col = mix( col, basalt( clink, 0.3 + 0.7 * wide ), k ); s = surfOver( s, clink, rock_, 0.22 ); gloss = mix( gloss, 0.4, k ); crusty = mix( crusty, 1.0, k ); turfy *= 1.0 - max( k, burnt );
    // Warm still where it stood last: a few cracks, no more, and at night a little light from the stream itself.
    landGlow *= smoothstep( 14.0, 4.0, off );
    landGlow += vec3( 0.42, 0.040, 0.004 ) * ( 1.0 - smoothstep( 0.02, 0.07, clink.h ) ) * k * smoothstep( 4.0, 0.5, off ) * smoothstep( 0.46, 0.60, n ) * uHeat * ( 0.45 + 0.55 * uNight );
    landGlow += vec3( 0.150, 0.034, 0.005 ) * exp( - brink / 3.6 ) * ( 0.08 + 0.92 * uNight ) * ( 0.25 + 0.75 * s.h );
  } else landGlow *= 0.5;
  // The picture of the crust has embers painted into its joints. Cold rock has none: what glows there glows by itself.
  s.tint = mix( s.tint, vec3( dot( s.tint, vec3( 0.34, 0.50, 0.16 ) ) ) * vec3( 1.03, 1.0, 0.98 ), crusty * 0.88 );

  // The same gravel lies at the water and under a wall. Down a bank it takes six looks into the pictures, so it is read once, and only where some of it shows.
  Surf gravel = s; bool read_ = false;
  // ── Beside running water. No two stretches of a bank are alike: shingle on the inside of a bend and here and there on a straight one, bare wet earth where the water eats into it,
  // and for the rest grass down to the water, greener than anywhere else. What lies under the water is shingle everywhere. ──
  if ( vBank.y > 0.004 ) {
    float off = ( 1.0 - vBank.y ) * ${(BANKS_M.river + WITHIN_M).toFixed(1)} - ${WITHIN_M.toFixed(1)}, icy = smoothstep( 0.2, 0.7, vMore.x ), tuft = texture( uSurfTint, vec3( wp / 5.3 + 0.19, float( SURF_EARTH ) ) ).a;
    // Which of them it is changes over some tens of metres, and so does how wide it lies. From above its edge is soft, close by it is made of tufts.
    float lies = ( vBank.w - 0.5 ) * 1.3 + ( vast - 0.5 ) * 2.2 + ( wide - 0.5 ) * 2.0, out_ = off + ( n - 0.5 ) * 5.0 + ( tuft - 0.5 ) * mix( 1.5, 4.5, near_ );
    float under = smoothstep( 0.90, 1.0, vMore.z ) * smoothstep( 1.5, - 0.5, off ), broad = mix( - 6.0, 10.0, smoothstep( - 0.05, 0.75, lies ) ), bare = mix( - 5.0, 4.0, smoothstep( 0.05, 0.50, - lies + ( n - 0.5 ) * 0.8 ) );
    col = mix( col, col * vec3( 0.78, 0.98, 0.70 ), turfy * smoothstep( 20.0, 4.0, off + ( wide - 0.5 ) * 14.0 ) * ( 1.0 - icy ) * 0.65 );
    float mud = ( 1.0 - smoothstep( - 1.6, 2.4, out_ - max( bare, broad + 1.0 ) ) ) * ( 1.0 - icy ); col = mix( col, vTone * vec3( 0.56, 0.49, 0.42 ), mud * 0.66 ); turfy *= 1.0 - mud;
    // Its edge is no edge: grass comes up in it in tufts, and further on single stones lie in the grass.
    float bar = max( under, 1.0 - smoothstep( - 3.0, 3.0, out_ - broad ) ) * 0.98;
    if ( bar > 0.001 ) {
    if ( bank ) gravel = groundRound( GR_GRAVEL, vWorld, side ); else gravel = groundFlat( GR_GRAVEL, wp ); read_ = true;
    Surf peb = gravel; float k = surfEdge( s, peb, bar, 0.46 );
    vec3 stones = mix( mix( vRock * 1.3, vec3( 0.230, 0.212, 0.184 ), 0.5 ), vTone * vec3( 1.05, 0.92, 0.76 ), 0.18 + 0.44 * smoothstep( 0.40, 0.62, wide * 0.6 + n * 0.4 ) );
    // Under a bank of grass the shallows are dark with earth and roots: pale stones all along the edge would draw a line round the river.
    stones = mix( stones, vTone * vec3( 0.50, 0.46, 0.38 ), 0.80 * under * ( 1.0 - smoothstep( - 0.10, 0.45, lies + ( n - 0.5 ) * 0.8 ) ) );
    col = mix( col, mix( stones * ( 0.70 + 0.55 * peb.h ), vTone * 0.8, icy * 0.75 ), k ); s = surfOver( s, peb, bar, 0.46 ); gloss = mix( gloss, 0.5, k );
    }
  }

  // ── At the foot of a wall: what has come down from it, in the wall's own colour, thick against it and thinning out. ──
  if ( vBank.z > 0.02 ) {
    float t = clamp( vBank.z * 1.25 + ( n - 0.5 ) * 0.75 + ( wide - 0.5 ) * 0.6 - 0.12, 0.0, 1.0 ) * smoothstep( 0.0, 0.25, vBank.z );
    if ( t > 0.001 ) {
    if ( ! read_ ) { if ( bank ) gravel = groundRound( GR_GRAVEL, vWorld, side ); else gravel = groundFlat( GR_GRAVEL, wp ); }
    Surf peb = gravel; float k = surfEdge( s, peb, t, 0.34 ) * ( 1.0 - 0.75 * smoothstep( 0.2, 0.7, vMore.x ) );
    col = mix( col, mix( vRock * 1.12, vTone * 0.9, 0.30 ) * ( 0.66 + 0.60 * peb.h ), k ); s = surfOver( s, peb, t * ( 1.0 - 0.75 * smoothstep( 0.2, 0.7, vMore.x ) ), 0.34 ); gloss = mix( gloss, 0.3, k ); turfy *= 1.0 - k;
    }
  }

  ${PAINTED ? FALLEN : ''}
  // Rock wherever it is too steep to stand: whoever sees a hillside sees where he gets up (the limit is a slope of 0.84, an upward part of 0.766).
  float steep = smoothstep( 0.815, 0.735, vUp.y + ( n - 0.5 ) * 0.075 + ( wide - 0.5 ) * 0.05 );
  if ( steep > 0.0 ) {
    Surf crag = surfRound( SURF_STONE, vWorld * vec3( 1.0, 1.35, 1.0 ), side, 2.6 );
    // From close by the same stone again, four times finer: with one's nose at it a crack is a finger wide and not a ditch.
    float by = ( 1.0 - smoothstep( 7.0, 20.0, dist ) ) * 0.8 * smoothstep( 0.02, 0.25, steep );
    if ( by > 0.01 ) { Surf grit = gritAt( vWorld.yxz * 1.13 + 3.7, side.yxz ); crag.tint = mix( crag.tint, mix( vec3( 1.0 ), crag.tint, 0.55 ) * grit.tint, by ); crag.open = mix( crag.open, mix( 1.0, crag.open, 0.6 ) * grit.open, by ); crag.slope = mix( crag.slope, crag.slope * 0.6 + grit.slope.yxz * 0.9, by ); }
    float k = surfEdge( s, crag, steep, 0.2 ), beds = vMore.w;
    // Beds of paler and darker stone, dipping a little, with a dark seam under every one. Large ones far away, or they would only flicker.
    float dip = vWorld.x * 0.045 - vWorld.z * 0.03 + ( n - 0.5 ) * 1.6 + wide * 3.0;
    float lay = ( vWorld.y + dip ) * 0.42, bed = fract( lay ), dice = fract( sin( floor( lay ) * 43.7 ) * 917.3 );
    float lay2 = ( vWorld.y + dip * 1.4 + vast * 14.0 ) * 0.085, bed2 = fract( lay2 ), dice2 = fract( sin( floor( lay2 ) * 78.2 ) * 531.7 );
    float fine = mix( 1.0, ( 0.74 + 0.5 * dice ) * ( 0.62 + 0.38 * smoothstep( 0.0, 0.24, bed ) ), beds * ( 1.0 - smoothstep( 180.0, 600.0, dist ) ) );
    float bold = mix( 1.0, ( 0.72 + 0.56 * dice2 ) * ( 0.74 + 0.26 * smoothstep( 0.0, 0.16, bed2 ) ), beds * ( 1.0 - 0.7 * smoothstep( 500.0, 1500.0, dist ) ) );
    // Water has run down it since before there were people: ribs, and dark clefts between them.
    // Which way the wall looks is asked of the rounded slope, and where it looks between the two the one picture fades into the other.
    float look_ = smoothstep( 0.30, 0.70, abs( vUp.x ) / max( abs( vUp.x ) + abs( vUp.z ), 1e-4 ) ), blur = 1.4 * near_, rib = 0.0, wall_ = smoothstep( 0.72, 0.56, vUp.y );
    // Every few metres a harder bed stands out. They run on round every corner, and what has been washed out of the wall below one is not what has been washed out above it:
    // the clefts begin anew at every ledge, or they would hang down the whole mountain like a curtain.
    float lay3 = ( vWorld.y + dip * 0.55 + wide * 7.0 + ( drift.g - 0.5 ) * 2.4 ) * 0.215, bed3 = fract( lay3 ), dice3 = fract( sin( floor( lay3 ) * 61.3 ) * 811.7 ), shift = ( dice3 - 0.5 ) * 0.52 * wall_ * ( 1.0 - smoothstep( 350.0, 1100.0, dist ) );
    if ( look_ > 0.004 ) rib += look_ * ribAt( vec2( ( vWorld.z + vWorld.x * 0.3 ) * 0.026 + shift, vWorld.y * 0.009 ), blur );
    if ( look_ < 0.996 ) rib += ( 1.0 - look_ ) * ribAt( vec2( ( vWorld.x + vWorld.z * 0.3 ) * 0.026 + shift, vWorld.y * 0.009 ), blur );
    // From kilometres off the picture of the clefts would be seen to repeat, forty times over one mountain: there it is taken six times larger.
    float afar = smoothstep( 450.0, 1300.0, dist );
    if ( afar > 0.004 ) rib = mix( rib, mix( ribAt( vec2( vWorld.x * 0.0041 + vWorld.z * 0.0013, vWorld.y * 0.0023 + vWorld.z * 0.0007 ), 0.0 ), ribAt( vec2( vWorld.z * 0.0041 + vWorld.x * 0.0013, vWorld.y * 0.0023 + vWorld.x * 0.0007 ), 0.0 ), look_ ), afar );
    vec3 rock = max( vRock * ( 1.0 - 0.15 * burnt ), vec3( 0.066, 0.056, 0.054 ) * burnt ) * fine * bold * mix( 1.0, 0.56 + 0.86 * smoothstep( 0.22, 0.78, rib ), smoothstep( 0.80, 0.5, vUp.y ) * ( 1.0 - 0.45 * smoothstep( 700.0, 2400.0, dist ) ) ) * ( 0.8 + 0.4 * n );
    // Between two ledges it has come apart into blocks, each a little lighter or darker than the next, with a joint between them.
    float held3 = wall_ * ( 0.45 + 0.55 * dice3 ) * smoothstep( 0.36, 0.58, n * 0.45 + texture( uSurfTint, vec3( wp.yx / 19.0 + 0.7, float( SURF_STONE ) ) ).a * 0.55 ), seen3 = 1.0 - smoothstep( 260.0, 700.0, dist );
    if ( wall_ * seen3 > 0.01 ) {
      float u = ( look_ > 0.5 ? vWorld.z + vWorld.x * 0.3 : vWorld.x + vWorld.z * 0.3 ) + ( drift.g - 0.5 ) * 2.6 + ( n - 0.5 ) * 2.0, one = ( u + dice3 * 23.0 ) / ( 3.2 + 5.5 * fract( dice3 * 7.7 ) ), side_ = fract( one ), lot = fract( sin( floor( one ) * 37.1 + floor( lay3 ) * 11.9 ) * 437.5 ), sure = wall_ * seen3 * smoothstep( 0.0, 0.5, abs( look_ * 2.0 - 1.0 ) );${NEAR_ON ? '\n      // Chalk has no joints: what is as white as that stands in one piece, with its beds and its clefts only.\n      sure *= 1.0 - smoothstep( 0.60, 0.72, dot( vRock, vec3( 0.30, 0.56, 0.14 ) ) );' : ''}
      rock *= 1.0 + ( lot - 0.5 ) * 0.46 * sure;
      rock *= 1.0 - 0.40 * sure * ( 1.0 - smoothstep( 0.0, 0.045 + 0.05 * lot, min( side_, 1.0 - side_ ) ) ) * smoothstep( 0.30, 0.55, lot * 0.6 + n * 0.5 );
    }
    // Dust and a little of what grows above lie on every ledge, and below it is its shadow.
    vec3 dust_ = vTone * min( 0.95, 2.1 * dot( vRock, vec3( 0.30, 0.56, 0.14 ) ) / max( dot( vTone, vec3( 0.30, 0.56, 0.14 ) ), 0.01 ) );
    rock *= 1.0 - 0.46 * held3 * seen3 * smoothstep( 0.60, 0.78, bed3 ) * ( 1.0 - smoothstep( 0.80, 0.83, bed3 ) );
    rock = mix( rock, mix( rock * 1.45, dust_, 0.45 ), held3 * seen3 * smoothstep( 0.80, 0.84, bed3 ) * ( 1.0 - smoothstep( 0.93, 1.0, bed3 ) ) * 0.72 );
    // In a wood moss sits on every ledge of it and comes down in the damp clefts.
    rock = mix( rock, vTone * vec3( 0.62, 0.86, 0.40 ), smoothstep( 0.25, 0.7, vWood ) * smoothstep( 0.42, 0.66, vUp.y + ( rib - 0.5 ) * 0.5 ) * smoothstep( 0.45, 0.62, n * 0.6 + wide * 0.4 ) * 0.7 * ( 1.0 - vMore.x ) );
    // Whatever leans back far enough holds a little of what grows above, or a little snow.
    rock = mix( rock, vTone * 0.85, smoothstep( 0.44, 0.74, vUp.y ) * smoothstep( 0.35, 0.68, n + ( rib - 0.5 ) * 0.4 ) * 0.75 );
    col = mix( col, rock, k ); s = surfOver( s, crag, steep, 0.2 ); gloss = mix( gloss, 0.4, k ); landGlow *= 1.0 - k;
  }

  // ── Where people walk ──
  vec4 way = wayAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 2.0 * near_ );
  float road = ( 1.0 - way.r ) * 8.0, settled = smoothstep( ${inLook('0.12, 0.78', '0.22, 0.72')}, way.g ), grade = way.b, worn = max( ${inLook('wayShare( road, n )', '1.0 - smoothstep( 1.75, 3.15, road )')}, settled );
  ${PAINTED ? `// Its edge frays, and between the ruts, where neither hoof nor wheel goes, what grows beside it has come back.
  worn = max( wayShare( road + ( wide - 0.5 ) * 1.1, n ), settled );
  float back_ = ( 1.0 - smoothstep( 0.16, 0.52, road + ( drift.g - 0.5 ) * 0.5 ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 0.30, 0.45, grade ) ) * ( 1.0 - smoothstep( 35.0, 110.0, dist ) );
  worn *= 1.0 - 0.66 * back_ * smoothstep( 0.40, 0.58, n * 0.6 + wide * 0.4 );` : ''}
  ${PAINTED ? TREAD + DUSTY : ''}
  if ( worn > 0.0 ) {
    Surf soil = surfFlat( SURF_EARTH, wp, 1.2 );
    // Trodden earth has the colour of the country, darker, and a brown of its own.
    vec3 dirt = mix( vTone * vec3( 0.80, 0.70, 0.60 ), mix( vec3( 0.150, 0.108, 0.074 ), vec3( 0.262, 0.196, 0.138 ), clamp( n * 0.8 + wide * 0.4 - 0.1, 0.0, 1.0 ) ), 0.62 * ( 1.0 - vMore.x * 0.7 ) );
    float rut = ( 1.0 - smoothstep( 0.10, 0.42, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 26.0, 90.0, dist ) );
    ${PAINTED ? 'dirt = landDirt( vTone, clamp( n * 0.9 + wide * 0.4 - 0.15, 0.0, 1.0 ), snowy_, vMore.x, rut * 0.6 + 0.35 * n );' : ''}
    dirt *= 1.0 - ${inLook('0.32', '0.34')} * rut;${USED ? '\n    dirt *= 1.0 - 0.34 * uUsed * rut * smoothstep( 0.36, 0.56, drift.g * 0.5 + wide * 0.5 );' : ''}
    ${PAINTED ? CARTS : ''}
    ${PAINTED ? `// Small stones thrown to the side, along both rims.
    float thrown = smoothstep( 1.35, 2.2, road + ( n - 0.5 ) * 1.2 ) * smoothstep( 0.44, 0.62, drift.g * 0.5 + wide * 0.5 ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 30.0, 90.0, dist ) ) * ( 1.0 - snowy_ );
    if ( thrown > 0.01 ) { Surf peb = groundFlat( GR_GRAVEL, wp ); float g = surfEdge( soil, peb, thrown * 0.8, 0.3 ); dirt = mix( dirt, mix( dirt, vRock * 1.2, 0.55 ) * ( 0.70 + 0.55 * peb.h ), g ); soil = surfOver( soil, peb, thrown * 0.8, 0.3 ); }` : ''}
    float t = surfEdge( s, soil, worn, ${inLook('0.34', '0.22')} ), lies = worn, wet = 0.5 + 0.3 * rut;
    Surf under = soil;
    if ( grade > ${inLook('0.36', '0.45')} ) {
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${inLook('1.25', '1.7')} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      float laid = smoothstep( ${inLook('0.40, 0.64', '0.45, 0.6')}, grade + ${inLook('( n - 0.5 ) * 0.16', '0.0')} ) * ( 1.0 - ${inLook('0.5', '0.8')} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${inLook('0.06 + 0.86', '0.30 + 0.62')} * laid, ${inLook('0.36', '0.10')} );
      dirt = mix( dirt * ${inLook('mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )', '0.8')}, st, up ); under = surfOver( soil, stones, ${inLook('0.06 + 0.86', '0.30 + 0.62')} * laid, ${inLook('0.36', '0.10')} ); wet = mix( wet, 0.5, up );
      ${PAINTED ? `// It has no edge but its last stones: they lie singly in the grass, the high ones furthest out, and between them it has come up again.
      float loose = laid * ( 1.0 - smoothstep( 60.0, 140.0, dist ) ) * ( 1.0 - snowy_ ); lies = mix( worn, smoothstep( 0.44, 0.62, worn * ( 0.72 + 0.62 * worn ) + ( stones.h - 0.62 ) * 0.95 + ( n - 0.5 ) * 0.34 ), loose ); t = mix( t, lies, loose );` : ''}
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, lies, ${inLook('0.34', '0.22')} ); gloss = mix( gloss, wet, t ); landGlow *= 1.0 - t;
  }
  ${PAINTED ? DRIFTED + AT_FEET : ''}${USED && PAINTED ? WORN_LAND : ''}
  // Chalk, where somebody has cut a picture into the hill. Asked only inside its box, so it costs nobody else anything.
  vec2 fig = abs( wp - uFigureBox.xy );
  if ( uFigureN > 0 && fig.x < uFigureBox.z && fig.y < uFigureBox.w ) {
    float best = 1e6;
    for ( int i = 0; i < uFigureN; i ++ ) { vec4 g = uFigure[ i ]; vec2 ba = g.zw - g.xy, pa = wp - g.xy, q = pa - ba * clamp( dot( pa, ba ) / max( dot( ba, ba ), 0.001 ), 0.0, 1.0 ); best = min( best, dot( q, q ) ); }
    // Four paces wide, ragged where the turf leans over it; from afar the edge is as soft as one point of the picture.
    float soft = max( 0.16, fwidth( wp.x ) + fwidth( wp.y ) ), k = 1.0 - smoothstep( 1.8 - soft * 0.5, 1.8 + soft, sqrt( best ) + ( n - 0.5 ) * 0.7 * near_ );
    col = mix( col, vec3( 0.80, 0.78, 0.70 ) * ( 0.86 + 0.2 * n ), k * 0.94 ); gloss *= 1.0 - k; landGlow *= 1.0 - k; s.tint = mix( s.tint, vec3( 1.0 ), k * 0.6 ); s.open = mix( s.open, 1.0, k * 0.5 );
  }
  // The shore: dark and shining where water has just been.
  float damp_ = smoothstep( 0.15, 0.8, vMore.z + ( n - 0.5 ) * 0.25 );
  col *= 1.0 - 0.46 * damp_; gloss = mix( gloss, 1.0, damp_ * 0.8 );
  ${NEAR_ON || NEAR_SHOWN ? `// Where the tide has left a whole shore of it, it lies as flat as water and shows the sky to whoever looks along it.
  if ( damp_ > 0.05 ) mirror = 0.55 * damp_ * smoothstep( 0.992, 0.9992, vUp.y ) * smoothstep( 0.42, 0.04, ( cameraPosition.y - vWorld.y ) / max( dist, 1.0 ) + ( n - 0.5 ) * 0.10 );` : ''}
  ${PAINTED ? `// Rain stands in the hollows of ways and yards, and here and there in the grass, and only where it is flat.
  #ifndef THRIFTY
  if ( uRained.x > 0.01 ) sPuddle = puddleAt( wp, max( worn, crusty * 0.5 ), vUp.y, dist ) * ( 1.0 - snowy_ );
  #endif` : ''}
  // Under trees less of the sky gets through. Beyond the player's surroundings this is all the shadow there is.
  if ( dist < uUnderEnd ) {
    ${PAINTED ? '' : `vec2 sq = floor( wp / ${NEAR_M.toFixed(1)} ); float canopy = texture( uUnder, vec3( wp / ${NEAR_M.toFixed(1)} - sq, mod( sq.x, ${UNDER_N.toFixed(1)} ) + ${UNDER_N.toFixed(1)} * mod( sq.y, ${UNDER_N.toFixed(1)} ) ) ).r;`}
    col *= 1.0 - 0.56 * canopy * smoothstep( 8.0, 60.0, dist ) * ( 1.0 - smoothstep( uUnderEnd * 0.75, uUnderEnd, dist ) );
  }
  // Lamps and fires: by day one hardly sees what they throw on the ground, at night it is all there is.
  col += ( col + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * way.a * way.a * ( ${OTHER ? '0.04 + 4.06' : '0.7 + 3.4'} * uNight );
  // Over hot plains the air mirrors the sky wherever one looks along the ground: water that is never there when one comes.
  if ( uShimmer > 0.05 && vUp.y > 0.985 ) {
    float fall = ( cameraPosition.y - vWorld.y ) / max( dist, 1.0 ), wave = texture( uSurfTint, vec3( wp / vec2( 260.0, 190.0 ) + vec2( uTime * 0.012, uTime * 0.02 ), float( SURF_EARTH ) ) ).a;
    ${NEAR_ON || NEAR_SHOWN ? 'mirror = max( mirror, ' : 'mirror = '}uShimmer * smoothstep( 90.0, 260.0, dist ) * ( 1.0 - smoothstep( 900.0, 1700.0, dist ) ) * smoothstep( 0.030, 0.008, fall + ( wave - 0.5 ) * 0.022 ) * smoothstep( 0.985, 0.997, vUp.y )${NEAR_ON || NEAR_SHOWN ? ' )' : ''};
  }
  // Pictures blur into their average far away; the bumps would only shimmer.
  diffuseColor.rgb = col * mix( vec3( 1.0 ), s.tint * s.open, 0.30 + 0.70 * near_ );
  sPos = vWorld; sSlope = s.slope * near_; sGloss = gloss;
}
`;

/** The same for very weak machines (render/graphics.ts): the colours come with the corners, and there are six looks into pictures instead of forty. What one finds one's way by is all there: ways, yards and cobbles, snow, rock where it is too steep, the shore, embers. */
const PLAIN_PARS = /* glsl */`
varying vec3 vWorld;
varying vec3 vUp, vFace;
varying vec3 vTone, vRock, vCrown;
varying vec4 vA, vB, vMore, vBank;
varying float vWood, vTorn;
uniform sampler2D uNear, uFar;
uniform vec4 uNearAt, uFigureBox;
uniform vec4 uFigure[ ${FIGURE_MOST} ];
uniform int uFigureN;
uniform float uHeat, uUnderEnd, uTime, uNight;
uniform mediump sampler2DArray uUnder;
uniform vec3 uSkyLow;
${DIRT_GLSL}
vec3 landGlow = vec3( 0.0 );
const float mirror = 0.0;
vec4 wayAt( vec2 p ) {
  vec2 q = ( p - uNearAt.xy ) * uNearAt.w, e = abs( q - 0.5 );
  return max( e.x, e.y ) < 0.495 ? texture2D( uNear, q ) : vec4( texture2D( uFar, ( p + ${ LAND_HALF.toFixed( 1 ) } ) / ${ ( 2 * LAND_HALF ).toFixed( 1 ) } ).r, 0.0, 0.0, 0.0 );
}
`;
const PLAIN_FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vWorld.xz; float dist = vViewPosition.z;
  vec4 drift = texture( uSurfTint, vec3( wp / 31.0, float( SURF_EARTH ) ) );
  float n = drift.a, snowy_ = landSnow( vTone );
  Surf s = surfFlat( vA.z > 0.5 ? SURF_SAND : snowy_ > 0.5 ? SURF_SNOW : SURF_TURF, wp, 1.0 );
  vec3 col = vTone * ( 0.72 + 0.56 * n ) * ( 1.0 - 0.11 * snowy_ );
  if ( dist < uUnderEnd ) { vec2 sq_ = floor( wp / ${NEAR_M.toFixed(1)} ); float canopy = texture( uUnder, vec3( wp / ${NEAR_M.toFixed(1)} - sq_, mod( sq_.x, ${UNDER_N.toFixed(1)} ) + ${UNDER_N.toFixed(1)} * mod( sq_.y, ${UNDER_N.toFixed(1)} ) ) ).r; col = mix( col, col * vec3( 0.62, 0.56, 0.48 ), canopy ); }
  col = mix( col, vCrown * 0.85, vWood * smoothstep( 90.0, 420.0, dist ) );
  // Beside lava and where it is hot still: black rock, and embers in it.
  float brink = ( 1.0 - vBank.x ) * ${BANKS_M.lava.toFixed(1)}, burnt = vBank.x > 0.004 ? 1.0 - smoothstep( 9.0, 34.0, brink + ( n - 0.5 ) * 12.0 ) : 0.0;
  col = mix( col, vec3( 0.060, 0.055, 0.056 ) * ( 0.6 + 0.8 * n ), burnt * 0.9 );
  landGlow = vec3( 0.42, 0.055, 0.006 ) * max( smoothstep( 0.35, 0.8, vMore.y ) * smoothstep( 0.60, 0.72, n ), ( 1.0 - smoothstep( 0.0, 5.0, brink ) ) * step( 0.004, vBank.x ) * 0.6 ) * uHeat * 0.7;
  if ( vTorn > 0.02 ) { float beat = 0.62 + 0.38 * sin( uTime * 0.8 + wp.x * 0.05 ), rim = 1.0 - smoothstep( 0.0, 0.03, abs( n - 0.5 ) ); landGlow += smoothstep( 0.12, 0.55, vTorn ) * rim * beat * vec3( 0.40, 0.18, 0.70 ); }
  // Along running water the shingle.
  if ( vBank.y > 0.004 ) { float bar = 1.0 - smoothstep( 0.0, 4.5, ( 1.0 - vBank.y ) * ${(BANKS_M.river + WITHIN_M).toFixed(1)} - ${WITHIN_M.toFixed(1)} + ( n - 0.5 ) * 9.0 - mix( - 5.0, 7.0, vBank.w ) ); col = mix( col, mix( vRock * 1.2, vTone * 0.8, 0.35 ), bar * 0.8 ); }
  col = mix( col, vRock * ( 0.66 + 0.60 * n ), clamp( vBank.z * 0.9, 0.0, 0.8 ) );
  float steep = smoothstep( 0.815, 0.735, vUp.y + ( n - 0.5 ) * 0.075 );
  if ( steep > 0.0 ) {
    float lay = ( vWorld.y + vWorld.x * 0.045 - vWorld.z * 0.03 + n * 1.6 ) * 0.42, dice = fract( sin( floor( lay ) * 43.7 ) * 917.3 );
    Surf crag = surfRound( SURF_STONE, vWorld, vUp, 2.6 );
    col = mix( col, vRock * mix( 1.0, 0.70 + 0.52 * dice, vMore.w ) * ( 0.7 + 0.6 * n ), steep ); s = surfOver( s, crag, steep, 0.2 ); landGlow *= 1.0 - steep;
  }
  vec4 way = wayAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 2.0 );
  float road = ( 1.0 - way.r ) * 8.0, settled = smoothstep( 0.12, 0.78, way.g ), grade = way.b, worn = max( wayShare( road, n ), settled );
  if ( worn > 0.0 ) {
    vec3 dirt = landDirt( vTone, n, snowy_, vMore.x, 0.35 * n ) * ( 1.0 - 0.32 * ( 1.0 - smoothstep( 0.10, 0.42, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) );
    float laid = smoothstep( 0.40, 0.64, grade ); bool cobbled = laid > 0.5;
    Surf under = surfFlat( cobbled ? SURF_COBBLE : SURF_EARTH, wp, 1.2 );
    dirt = mix( dirt, mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ), laid );
    float t = surfEdge( s, under, worn, 0.3 );
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, 0.3 ); landGlow *= 1.0 - t;
  }
  vec2 fig = abs( wp - uFigureBox.xy );
  if ( uFigureN > 0 && fig.x < uFigureBox.z && fig.y < uFigureBox.w ) {
    float best = 1e6;
    for ( int i = 0; i < uFigureN; i ++ ) { vec4 g = uFigure[ i ]; vec2 ba = g.zw - g.xy, pa = wp - g.xy, q = pa - ba * clamp( dot( pa, ba ) / max( dot( ba, ba ), 0.001 ), 0.0, 1.0 ); best = min( best, dot( q, q ) ); }
    col = mix( col, vec3( 0.80, 0.78, 0.70 ), 0.94 * ( 1.0 - smoothstep( 1.7, 2.3, sqrt( best ) ) ) );
  }
  col *= 1.0 - 0.46 * smoothstep( 0.15, 0.8, vMore.z );
  col += ( col + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * way.a * way.a * ( 0.7 + 3.4 * uNight );
  diffuseColor.rgb = col * mix( vec3( 1.0 ), s.tint, 0.30 + 0.55 * ( 1.0 - smoothstep( 40.0, 130.0, dist ) ) );
}
`;

export function createLandMaterial(): THREE.MeshToonMaterial {
  const m = createWorldMaterial({
    key: 'continent-ground', surfaced: false, late: LATE.ground,
    patch: (s) => {
      Object.assign(s.uniforms, landUniforms, groundUniforms, PAINTED ? { ...feetUniforms, ...wearUniforms } : {}, caveUniforms, { uNight: lightUniforms.uNight, uShimmer: lightUniforms.uShimmer, uSkyLow: lightUniforms.uSkyLow });
      s.vertexShader = s.vertexShader.replace('attribute vec3 aFx;', VERT_PARS)
        // The shape first: normals are asked for before positions.
        .replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/, `vec3 transformed;\n${VERT}\nvec3 objectNormal = landN;`)
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = ( viewMatrix * vec4( landN, 0.0 ) ).xyz;')
        .replace('#include <begin_vertex>', '');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${PLAIN ? PLAIN_PARS + WAY_GLSL : `${GROUND_GLSL}\n${FRAG_PARS}\n${PAINTED ? PUDDLE_GLSL + WAY_GLSL + FEET_NEAR_GLSL : ''}`}\n${CAVE_PARS}\nvoid main() {`)
        .replace('#include <color_fragment>', `${caveHole('vWorld')}${PLAIN ? PLAIN_FRAG : FRAG}`)
        .replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight + landGlow, uSkyLow * 0.96, mirror * 0.8 );\n#include <opaque_fragment>');
    },
  });
  m.vertexColors = false;
  return m;
}
/** Metres of the smallest square, for whoever has to stand on it. */
export const LAND_CELL = CELL;
