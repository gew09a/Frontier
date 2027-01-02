import * as THREE from 'three';
import { NEAR_ON } from '@frontier/shared';
import { PLAIN } from '../graphics.ts';
import { LATE, paintLate } from '../order.ts';
import { PAINTED, styleUniforms } from './look.ts';
import { ranked } from './ranked.ts';
import { aroundUniforms, patchContact } from './contact.ts';
import { patchSeeThrough } from '../seeThrough.ts';
import { SHARE_GLSL } from './share.ts';
import { KIT_LAYER, KIT_PARS, KIT_WEAR, kitUniforms, MODELS } from './kitPage.ts';
import { LAND, LAND_HOLES, LAND_LEAF, LAND_PARS, LAND_SIDES, LAND_WEAR, landPages } from './landPage.ts';
import { BLOOM_LAYER, CARD_LAYER, SURFACE_GLSL, surfaceUniforms, thrift } from './surfaces.ts';
import { SOUGHT_GLSL, USED_GLSL, ZONE_LIGHT_GLSL, ZONED, zoneUniforms } from './used.ts';

/**
 * The cel shader. Three patches on MeshToonMaterial so lights, shadows, fog, skinning and
 * instancing all keep working:
 *  1. a three-step ramp evaluated analytically (crisp at any resolution, no ramp texture),
 *  2. `aFx` per-vertex data: x emissive, y cast-glow mask (characters) or wind sway (world), z outline width,
 *  3. for skinned meshes, per-character state (flash, tint, rim, glow colour) read from bone 0.
 *
 * (3) is why every character in the game can share ONE material: the state travels in the bone
 * texture that is uploaded anyway, so no uniforms, no clones and no extra state changes.
 */

/** Uniforms shared by every world material. The environment advances time and wind. */
export const worldUniforms = {
  uTime: { value: 0 },
  /** Under water (env/sunk.ts): how strong the light net is, where the surface lies, seconds, how fast colours go with depth. All zero while the lens is dry. */
  uSunk: { value: new THREE.Vector4(0, 0, 0, 0) },
  uWind: { value: new THREE.Vector3(0.8, 0.35, 1) },
  /** 0 = plain distance fog. 1 = fog hugs the ground, so tall things stay readable across the map. */
  uFogLift: { value: 0 },
  /** 0 by day, 1 by night: for windows one looks out of. The environment sets it. */
  uDark: { value: 0 },
  /** Haze colour toward the enemy (north) and how much of it applies; matches the sky's own northern horizon. */
  uFogNorth: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** The colours of the land, drained: a tint (rgb) and how much of its own colour everything keeps (w). Characters are not touched. */
  uPall: { value: new THREE.Vector4(0.86, 0.88, 0.92, 0.66) },
  /**
   * Air one can look through for kilometres, instead of a fog that ends the world: how thick it is per
   * metre, how thick what lies on the ground is, how fast that thins out with height, and up to which
   * height it lies thickest. All zero: the plain fog of the scene. The continent sets it and takes it back.
   */
  uHaze: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** Towards the sun the air shines: its colour (as on screen), how much. And where the sun is. */
  uHazeSun: { value: new THREE.Vector4(0, 0, 0, 0) },
  uHazeDir: { value: new THREE.Vector3(0, 1, 0) },
  /** Shadows of clouds that travel over a wide land: how dark (0 none), how much of it they cover, and how far they have drifted, metres. */
  uShade: { value: new THREE.Vector4(0, 0.4, 0, 0) },
};

/**
 * Under a giant (env/giants): the crown keeps the sun off but for a few places where it falls through. Her middle, how far the crown reaches and whether there is one at all; how the sun
 * slants, how high the crown begins and where the ground is; and those places. All of it is nothing where no giant is near.
 */
/** Places under the leaves that the sun gets down to, at most: in the Giant Forest more than round a single giant. */
export const GAPS_MOST = NEAR_ON ? 12 : 6;
export const giantShade = { uGiant: { value: new THREE.Vector4() }, uGiantSun: { value: new THREE.Vector4(0, 0, 1, 0) }, uGaps: { value: Array.from({ length: GAPS_MOST }, () => new THREE.Vector3(0, 0, 0.001)) } };

/** Where the player is, so characters can drop outline and shadow far away. The environment keeps it current. */
export const viewFocus = {
  on: false, x: 0, z: 0,
  /** So far from there bodies throw a shadow: as far as the field of shadows reaches. The renderer keeps it current. */
  shade: 26,
};
/** So far off bodies have an ink line, metres: people, and whoever can be fought. It has grown thin to nothing there, so nobody sees it end. */
export const INK_M = { folk: 34, foe: 60 };

const RAMP = /* glsl */`
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float t = dot( normal, lightDirection );
  // Steps sit at t = -0.02 and t = 0.52. The slight slope inside each step keeps neighbouring
  // facets distinguishable; without it large armour plates merge into one flat blob.
  float mid = smoothstep( -0.06, 0.02, t );
  float hi = smoothstep( 0.48, 0.56, t );
  float ramp = mid * 0.60 + hi * 0.34 + 0.10 * clamp( t, -0.4, 1.0 );
  return vec3( max( ramp, 0.0 ) );
}
`;

/** Without hard steps light rolls over a body in two broad tones; how much of the steps is left is for the mood to say. */
const BROAD_RAMP = /* glsl */`
uniform vec4 uBodies;
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float t = dot( normal, lightDirection );
  return vec3( mix( smoothstep( -0.30, 0.42, t ) * 0.62 + smoothstep( 0.30, 1.0, t ) * 0.40, max( 0.0, smoothstep( -0.05, 0.05, t ) * 0.62 + smoothstep( 0.46, 0.60, t ) * 0.32 + 0.10 * clamp( t, -0.4, 1.0 ) ), uBodies.y ) );
}
`;

/**
 * The world is not drawn in steps: light rolls round it softly, a little past the edge, the way it
 * does under a heavy sky. The characters keep their hard steps and ink, and so stand out from it.
 */
const SOFT_LIGHT = /* glsl */`
${PAINTED ? 'uniform vec4 uPaint;\nuniform vec2 uLeaf;\n// 1 for whatever grows.\nfloat grown = 0.0;' : ''}
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float t = dot( normal, lightDirection );
  float soft = mix( max( t, 0.0 ), smoothstep( -0.18, 0.95, t ), 0.55 );
  return vec3( ${PAINTED ? 'mix( soft, 0.12 * clamp( t, 0.0, 1.0 ) + 0.74 * smoothstep( 0.02, 0.17, t ), mix( uPaint.z, uLeaf.y, grown ) )' : 'soft'} );
}
`;

/**
 * Whoever appears or goes does not do it from one picture to the next: he is woven in, pixel by pixel. No sorting, no blending, and
 * the shadow and the ink know nothing of it. It travels with the tint: a whole number of steps, two apiece, on top of a share below one.
 */
export const GONE_STEPS = 31;
export const GONE_FRAG = /* glsl */`
varying float vGone;
void comeOrGo() { if ( vGone > 0.0 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) < vGone ) discard; }
`;
const SKIN_PARS = /* glsl */`
#define GONE_STEPS ${GONE_STEPS}.0
attribute vec4 aFx;
attribute vec3 aSmooth;
varying vec4 vFx;
varying vec3 vSmooth;
varying vec4 vCast;
varying vec4 vRim;
varying vec4 vTint;
varying vec4 vState;
varying float vGone;
`;

/** Column layout of the state "bone": cast rgb+intensity, rim rgb+strength, tint rgb+amount (plus two for every GONE_STEPS-th of it that is not there, see THERE_GLSL), flash/emissive/highlight/affix (id + 0..0.9 strength or phase, see AFFIX_LOOK) */
const SKIN_BODY = /* glsl */`
{
  mat4 st = getBoneMatrix( 0.0 );
  vCast = st[0]; vRim = st[1]; vTint = st[2]; vState = st[3];
  float gone = floor( vTint.w * 0.5 + 0.01 ); vTint.w -= gone * 2.0; vGone = gone / GONE_STEPS;
  vFx = aFx;
  vSmooth = normalize( normalMatrix * TURNED( ( skinMatrix * vec4( aSmooth, 0.0 ) ).xyz ) );
}
`;

const SKIN_FRAG_PARS = /* glsl */`
varying vec4 vFx;
varying vec3 vSmooth;
varying vec4 vCast;
varying vec4 vRim;
varying vec4 vTint;
varying vec4 vState;
${GONE_FRAG}`;

/** Looks a dungeon master can put on any enemy. They change the paint, not the mesh, so they cost nothing to draw. */
export const AFFIX_LOOK = { swift: 1, burning: 2, armored: 3, frenzied: 4 } as const;
/** Added to the rim strength of whoever can be fought; the strength itself never comes near it. Column 1, w, of the state bone. */
export const FOE = 8;
const SKIN_FRAG_COLOR = /* glsl */`
  comeOrGo();
  float castMask = vFx.y, affixGlow = 0.0;
  int affix = int( floor( vState.w + 0.02 ) );
  float affixK = clamp( ( vState.w - float( affix ) ) / 0.9, 0.0, 1.0 );
  if ( affix > 0 ) {
    float lum = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) );
    if ( affix == 1 ) {
      // Swift: wind-bleached, with single plates catching the light in turn.
      float glint = 1.0 - smoothstep( 0.03, 0.09, abs( fract( vFx.w - affixK + 0.5 ) - 0.5 ) );
      glint *= 1.0 - step( 0.3, vFx.x );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.29, 0.70, 0.68 ) * ( 0.50 + 1.5 * lum ), 0.66 * ( 1.0 - step( 0.3, vFx.x ) ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.80, 1.0, 1.0 ), glint * 0.85 );
      affixGlow = glint * 0.7;
    } else if ( affix == 2 ) {
      // Burning: charred black, and here and there a plate is live coal, each breathing on its own clock.
      float coal = step( 0.80, vFx.w ), breath = 0.5 + 0.5 * sin( 6.2832 * ( affixK + vFx.w * 7.0 ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.050, 0.026, 0.026 ), 0.74 * ( 1.0 - step( 0.5, vFx.x ) ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.46, 0.035, 0.015 ), vec3( 1.0, 0.27, 0.03 ), breath ), coal );
      affixGlow = coal * ( 0.72 + 0.28 * breath );
    } else if ( affix == 3 ) {
      // Armored: slate. Only its own lights keep their colour.
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.17, 0.22, 0.31 ) * ( 0.42 + 1.25 * lum ) * ( 0.88 + 0.24 * vFx.w ), 0.82 * ( 1.0 - step( 0.3, vFx.x ) ) );
    } else {
      // Frenzied: blood up, and everything that glows glows red.
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.35, 0.55, 0.52 ), 0.45 + 0.55 * affixK );
      diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.80, 0.02, 0.02 ), vec3( 1.0, 0.09, 0.05 ), affixK ), step( 0.3, vFx.x ) );
    }
  }
  ${PAINTED ? `
#ifndef MODELLED
  { float grey = dot( diffuseColor.rgb, vec3( 0.30, 0.56, 0.14 ) ); diffuseColor.rgb = mix( mix( vec3( grey ), diffuseColor.rgb, uBodies.w ) * vec3( 0.97, 0.965, 0.95 ) * ( 1.0 - 0.34 * smoothstep( 0.30, 0.85, grey ) ), diffuseColor.rgb, min( vFx.x, 1.0 ) ); }
#endif
  // Whoever can be fought is told from the ground: what is nearly as light as the earth under him turns darker on pale land and paler on
  // dark, and away from its hue. More of it the further off he is; at arm's length he has his own colours.
  if ( uAround.w > 0.0 && vRim.a > 5.0 ) {
    float lies = dot( uAround.rgb, vec3( 0.30, 0.56, 0.14 ) ) + 0.004, own = dot( diffuseColor.rgb, vec3( 0.30, 0.56, 0.14 ) ) + 0.004, much = mix( 0.3, 1.0, smoothstep( 5.0, 20.0, length( vViewPosition ) ) ) * ( 1.0 - min( vFx.x, 1.0 ) );
    float alike = 1.0 - smoothstep( 0.8, 2.2, abs( log2( own / lies ) ) );
    diffuseColor.rgb *= mix( vec3( 1.0 ), clamp( 1.0 - 0.36 * ( uAround.rgb / lies - 1.0 ), 0.62, 1.34 ) * vec3( 1.0, 0.93, 1.0 ) * mix( 1.0, mix( 1.8, 0.54, smoothstep( 0.085, 0.105, lies ) ), alike ), much );
  }` : ''}
  diffuseColor.rgb = mix( diffuseColor.rgb, vCast.rgb, castMask );
`;

const SKIN_FRAG_OUT = /* glsl */`
  // Two things happen with distance. Dark paint is lifted from early on: that is no edge and cannot fray. The lit rim grows broad
  // only beyond twenty metres: closer by one sees the body well enough, and a broad rim is a glowing fringe wherever pixels are large.
  float eyeM = length( vViewPosition ), foe = step( 5.0, vRim.a ), rimK = vRim.a - 8.0 * foe;
  // Only for whoever can be fought. People in a street are to look like people.
  float lifted = foe * smoothstep( 7.0, 28.0, eyeM ), farOff = foe * smoothstep( 20.0, 38.0, eyeM );
  float glow = max( max( vFx.x, affixGlow ) * vState.y, castMask * vCast.a );
  {
    // Glowing facets still need form: hot toward the eye, saturated at the edge.
    float face = max( dot( normal, normalize( vViewPosition ) ), 0.0 );
    vec3 lit = diffuseColor.rgb * ( 0.78 + 0.42 * face + glow * 0.3 );
    lit = mix( lit, vec3( 1.0, 0.93, 0.8 ), 0.5 * castMask * face * face * face );
    outgoingLight = mix( outgoingLight, lit, clamp( glow, 0.0, 1.0 ) );
  }
  {
    vec3 V = normalize( vViewPosition );
    vec3 sn = normalize( vSmooth );
    float f = 1.0 - abs( dot( sn, V ) );
    // Rim favours up-facing edges so it reads as sky light, not as a sticker border.
    float up = 0.55 + 0.45 * dot( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, sn );
    // Forty metres off a body is a few dark pixels in front of dark leaves. The further away, the broader and paler its lit edge.
    float rim = smoothstep( 0.63 - 0.16 * farOff, 0.69 - 0.09 * farOff, f ) * up * ( 1.0 - clamp( glow, 0.0, 1.0 ) );
#ifdef MODELLED
    // Painted edges are light already: a finer one, and only as bright as the light there is.
    rim *= mix( smoothstep( 0.74, 0.86, f ), 1.0, farOff ) * shone;
#endif
    outgoingLight += vRim.rgb * rim * rimK * ${PAINTED ? 'uBodies.x' : '1.0'} * ( 0.22 + 0.05 * farOff + diffuseColor.rgb );
    outgoingLight += diffuseColor.rgb * vState.z * 0.35;
  }
  // Its own colour grows fuller with distance, away from the green and the grey behind it.
  outgoingLight = max( vec3( 0.0 ), mix( vec3( dot( outgoingLight, vec3( 0.3, 0.55, 0.15 ) ) ), outgoingLight, 1.0 + 0.12 * lifted ) );
  // And what is dark on it is lifted, what is light stays: more of its own colour, never a glow. Close by nothing changes.
  outgoingLight *= 1.0 + lifted * 0.6 * ( 1.0 - smoothstep( 0.04, 0.30, dot( outgoingLight, vec3( 0.3, 0.55, 0.15 ) ) ) );
  if ( affix == 3 ) {
    // A hard highlight, one facet at a time: this is plate, not skin.
    vec3 H = normalize( normalize( vViewPosition ) + normalize( ( viewMatrix * vec4( -0.35, 0.80, 0.48, 0.0 ) ).xyz ) );
    outgoingLight += vec3( 0.40, 0.48, 0.60 ) * smoothstep( 0.90, 0.94, dot( normal, H ) ) * ( 1.0 - clamp( glow, 0.0, 1.0 ) );
  }
  outgoingLight = mix( outgoingLight, vTint.rgb * ( 0.18 + 1.1 * dot( outgoingLight, vec3( 0.3, 0.5, 0.2 ) ) ), vTint.a );
  // Struck: every plane jumps a step up in value and keeps its own colour, and the edge lights. The
  // figure stays readable in the very frame that matters; a white cut-out would hide what was hit.
  if ( vState.x > 0.0 ) {
    vec3 V = normalize( vViewPosition );
    float edge = smoothstep( 0.42, 0.74, 1.0 - abs( dot( normalize( vSmooth ), V ) ) ), face = max( dot( normal, V ), 0.0 );
    outgoingLight = outgoingLight * ( 1.0 + 0.95 * vState.x ) + vec3( 0.150, 0.118, 0.080 ) * vState.x * ( 0.35 + 0.65 * face );
    outgoingLight = mix( outgoingLight, vec3( 1.30, 1.10, 0.80 ), edge * vState.x * 0.85 );
  }
`;

const WORLD_PARS = /* glsl */`
attribute vec3 aFx;
#ifdef SURFACED
attribute vec3 aTex;
attribute vec4 aTexN;
varying vec3 vTex;
varying vec4 vTexN;
varying float vEarth;
${PAINTED && !PLAIN ? 'attribute vec4 aEdge;\nvarying vec4 vEdge;' : ''}
#endif
varying float vGlow;
varying float vFogLift;
varying float vFogNorth;
uniform float uTime;
uniform vec3 uWind;
uniform float uFogLift;
`;

/**
 * Turning parts without a CPU cost: a negative `aFx.y` means "rotate me". Down to -100 it is a wheel
 * in the XY plane whose hub sits at height -aFx.y (windmill sails); below that, an orbit about the
 * prop's own Y axis (floating rings and shards).
 */
export const SPIN_ORBIT = -1000;
const SPIN_FN = /* glsl */`
void spin( inout vec3 p, float hub ) {
  // Anything above -0.5 is sway that rounded to just below zero, not a hub height.
  if ( aFx.y > -0.5 ) return;
  bool orbit = aFx.y < -100.0;
  float a = uTime * ( orbit ? 0.22 : 0.55 ), c = cos( a ), s = sin( a );
  if ( orbit ) p.xz = mat2( c, s, -s, c ) * p.xz;
  else { p.y -= hub; p.xy = mat2( c, s, -s, c ) * p.xy; p.y += hub; }
}
`;

/**
 * On a slope the foot of a thing follows the ground and its body stays upright. By how much the ground rises comes with every
 * instance of a batch, in two places of its matrix that hold nothing else (QuickBatch.setMatrixAt); how much of a model goes
 * along is written into the model (`aFx.z`, Paint.foot). The shadow does the same, or it would lie beside its tree.
 */
const SLOPE = /* glsl */`#include <batching_vertex>
#ifdef USE_BATCHING
vec2 rise = vec2( batchingMatrix[0].w, batchingMatrix[2].w );
batchingMatrix[0].w = batchingMatrix[2].w = 0.0;
#ifdef SHARED
vShare = batchShare( gl_DrawID );
#endif
rise = vec2( dot( rise, batchingMatrix[0].xz ), dot( rise, batchingMatrix[2].xz ) ) / max( abs( batchingMatrix[1].y ), 0.001 ) * min( aFx.z, 1.0 );
#else
const vec2 rise = vec2( 0.0 );
#ifdef SHARED
vShare = 2.0;
#endif
#endif`;
const SLOPE_NORMAL = 'objectNormal.xz -= rise * objectNormal.y;', SLOPE_BODY = 'transformed.y += dot( rise, transformed.xz );';

/** Sway in world space so a field of tufts bends the same way whatever yaw each instance has. */
const SWAY_BODY = /* glsl */`
spin( transformed, -aFx.y );
if ( aFx.y >= 10.0 ) {
  // Fire: licks travel up the tongue, and the whole tongue gutters. Not wind; it moves on a still day too.
  float amp = aFx.y - 10.0, ph = transformed.x * 2.3 + transformed.z * 1.9;
  #ifdef USE_BATCHING
    ph += batchingMatrix[3].x * 0.7 + batchingMatrix[3].z;
  #endif
  transformed.x += sin( uTime * 9.0 - transformed.y * 2.6 + ph ) * amp;
  transformed.z += cos( uTime * 7.3 - transformed.y * 2.2 + ph * 1.3 ) * amp;
  transformed.y += ( sin( uTime * 6.1 + ph ) * 0.6 + sin( uTime * 13.7 + ph * 2.1 ) * 0.4 ) * amp * 1.5;
}${PLAIN ? '' : ` else if ( aFx.y > 0.0 ) {
  #if defined( USE_INSTANCING )
    vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
  #elif defined( USE_BATCHING )
    vec3 wp = ( modelMatrix * batchingMatrix * vec4( transformed, 1.0 ) ).xyz;
  #else
    vec3 wp = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
  #endif
  float gust = sin( uTime * 1.35 + wp.x * 0.32 + wp.z * 0.21 ) * 0.6 + sin( uTime * 3.1 + wp.x * 0.9 - wp.z * 0.7 + wp.y * 1.3 ) * 0.4;
  vec3 push = vec3( uWind.x, -0.12 * abs( gust ), uWind.y ) * ( 0.35 + gust ) * uWind.z * aFx.y;
  #ifdef USE_INSTANCING
    mat3 im = mat3( instanceMatrix );
    push = ( push * im ) / dot( im[1], im[1] );
  #elif defined( USE_BATCHING )
    mat3 im = mat3( batchingMatrix );
    push = ( push * im ) / vec3( dot( im[0], im[0] ), max( dot( im[1], im[1] ), 0.01 ), dot( im[2], im[2] ) );
  #endif
  transformed += push;
}`}
`;

/**
 * Beyond FAR_START, depth is squeezed into what is left of the depth range. Landmarks half a
 * kilometre away then never hit the far plane, whatever the camera uses, and still sort correctly.
 * Evenly by orders of magnitude, up to 18 km: three kilometres off that still tells one metre from the next.
 */
const FAR_BODY = /* glsl */`
{
  float d = -mvPosition.z;
  const float D0 = 300.0;
  if ( d > D0 ) {
    float z0 = ( -projectionMatrix[2][2] * D0 + projectionMatrix[3][2] ) / D0;
    gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / D0 ) / 4.1 ) );
  }
}
`;

/** World height comes back out of view space, so it is right for plain, instanced and batched meshes alike. Below zero: what the haze of the continent does not take of it (Paint.clear). */
const FOG_VERT = /* glsl */`
#include <fog_vertex>
vFogLift = uFogLift * max( FOG_BASE, smoothstep( 6.0, 42.0, cameraPosition.y + dot( viewMatrix[1].xyz, mvPosition.xyz ) ) );
if ( aFx.z > 4.0 && uFogLift == 0.0 ) vFogLift = 5.0 - aFx.z;
vFogNorth = smoothstep( 0.05, 0.95, -dot( viewMatrix[2].xyz, normalize( mvPosition.xyz ) ) );
`;
const PLAIN_FOG = THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(', 'fogFactor *= 1.0 - max( vFogLift, 0.0 ) * 0.62 * exp( -vFogDepth / 900.0 );\n\tgl_FragColor.rgb = mix(')
  .replace('fogColor,', 'mix( fogColor, uFogNorth.rgb, uFogNorth.a * vFogNorth ),');

/** Haze lies in the valleys and thins out upwards; what is far fades into the colour of the horizon, and towards the sun into its light. */
export const HAZE_GLSL = /* glsl */`
uniform vec4 uHaze;
uniform vec4 uHazeSun;
uniform vec3 uHazeDir;
/** Share of what is there that the air takes away, and its colour. \`way\` from the eye to the thing, in the world. */
float hazeOf( vec3 way, float eyeY ) {
  // What lies on the ground is as thick as it gets below uHaze.w.
  float d = length( way ), a = max( 0.0, eyeY - uHaze.w ) * uHaze.z, b = max( 0.0, eyeY + way.y - uHaze.w ) * uHaze.z, lying = abs( a - b ) > 0.01 ? ( exp( - min( a, b ) ) - exp( - max( a, b ) ) ) / abs( a - b ) : exp( - a );
  return 1.0 - exp( - d * uHaze.x - d * uHaze.y * lying );
}
vec3 hazeColour( vec3 fog, vec3 way ) { return mix( fog, uHazeSun.rgb, uHazeSun.a * pow( max( dot( normalize( way ), uHazeDir ), 0.0 ), 6.0 ) ); }
`;
/** What water does to whatever is in it: red goes first with every metre over it, and the waves lay a moving net of light on what looks up. */
export const SUNK_GLSL = /* glsl */`
uniform vec4 uSunk;
float sunkHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float sunkNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( sunkHash( i ), sunkHash( i + vec2( 1, 0 ) ), f.x ), mix( sunkHash( i + vec2( 0, 1 ) ), sunkHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
vec3 underWater( vec3 c, vec3 p, float facing ) {
  float d = uSunk.y - p.y;
  if ( d < 0.0 ) return c;
  vec2 q = p.xz + p.y * 0.35;
  float net = 1.0 - 3.4 * abs( sunkNoise( q * 0.85 + vec2( uSunk.z * 0.30, uSunk.z * 0.07 ) ) - sunkNoise( q * 0.85 + vec2( 4.0 - uSunk.z * 0.11, 9.0 + uSunk.z * 0.26 ) ) );
  net = smoothstep( 0.45, 0.95, net ) * uSunk.x * exp( - d * 0.13 ) * smoothstep( 0.05, 0.6, d ) * facing;
  // Deeper than that nothing gets any redder or darker: one still has to see what one is doing.
  return c * exp( - min( d, 13.0 ) * uSunk.w * vec3( 1.0, 0.34, 0.26 ) ) * ( 1.0 + 0.95 * net ) + vec3( 0.020, 0.032, 0.026 ) * net;
}
`;
/** Soft patches some hundred metres across. Only the light of the sun is kept off, never that of the sky. */
const SHADE_GLSL = /* glsl */`
uniform vec4 uShade;
float shadeHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float shadeNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( shadeHash( i ), shadeHash( i + vec2( 1, 0 ) ), f.x ), mix( shadeHash( i + vec2( 0, 1 ) ), shadeHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float underClouds( vec2 at ) {
  vec2 p = ( at + uShade.zw ) / 520.0;
  float c = shadeNoise( p ) * 0.68 + shadeNoise( p * 3.1 + 5.0 ) * 0.32;
  return 1.0 - uShade.x * smoothstep( 0.04, 0.20, c - 0.80 + uShade.y * 0.62 );
}
`;
/** Of the light of the sun and of the sky, how much is left at a place under a giant. */
const GIANT_GLSL = /* glsl */`
uniform vec4 uGiant, uGiantSun;
uniform vec3 uGaps[ ${GAPS_MOST} ];
vec2 underGiant( vec3 p ) {
  float up = ( p.y - uGiantSun.w ) / ( uGiantSun.z - uGiantSun.w ); vec2 q = p.xz - uGiant.xy + uGiantSun.xy * max( 0.0, uGiantSun.z - p.y ); float d = length( q ) / uGiant.z;
  if ( d > 1.12 || up > 1.0 ) return vec2( 1.0 );
  ${PLAIN ? 'float lid = smoothstep( 1.05, 0.8, d ) * ( 1.0 - smoothstep( 0.7, 1.0, up ) ); return vec2( 1.0 - 0.72 * lid, 1.0 - 0.18 * lid );' : `
  float big = shadeNoise( q / 21.0 ), leaf = shadeNoise( q / 2.6 + 9.0 ), lid = smoothstep( 1.06, 0.88, d + big * 0.18 - 0.05 + leaf * 0.05 ) * ( 1.0 - smoothstep( 0.72, 1.0, up ) ), sun = 0.0;
  for ( int i = 0; i < ${GAPS_MOST}; i ++ ) sun = max( sun, smoothstep( 1.0, 0.80, length( q - uGaps[ i ].xy ) / uGaps[ i ].z + ( leaf - 0.5 ) * 0.34 + ( big - 0.5 ) * 0.5 ) );
  // Single leaves let single spots through, as large as a room by the time they get down here.
  sun = max( sun, 0.62 * smoothstep( 0.60, 0.70, shadeNoise( q / 6.3 + 4.0 ) * 0.62 + leaf * 0.38 ) );
  return vec2( 1.0 + lid * ( sun * 1.28 - 1.0 ) * 0.95, 1.0 - lid * ( 0.24 - 0.22 * sun ) );`}
}
`;
/** What does not get down through leaves comes down green. */
const UNDER_GIANT = /* glsl */`
if ( uGiant.w > 0.0 ) {
  vec2 through = underGiant( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz ); reflectedLight.directDiffuse *= through.x;
  // Nor does colour fade there as it does out in the haze: green is green under leaves, and violet violet.
  float below = 1.0 - smoothstep( 0.72, 1.0, through.y ); vec3 left = reflectedLight.indirectDiffuse * mix( vec3( 1.0 ), vec3( 0.93, 1.06, 0.84 ), below ) * through.y; reflectedLight.indirectDiffuse = max( vec3( 0.0 ), mix( vec3( dot( left, vec3( 0.30, 0.56, 0.14 ) ) ), left, 1.0 + 0.32 * below ) );
}
`;
const SHADE = PLAIN ? UNDER_GIANT : /* glsl */`${UNDER_GIANT}
if ( uShade.x > 0.0 ) reflectedLight.directDiffuse *= underClouds( ( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz ).xz );
`;
/** Where one sees a hundred and fifty metres the plain fog of the scene says it all (render/graphics.ts). */
const PLAIN_AIR = `#ifdef USE_FOG
if ( uSunk.w > 0.0 ) gl_FragColor.rgb = underWater( gl_FragColor.rgb, cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, clamp( ( vec4( normal, 0.0 ) * viewMatrix ).y * 0.8 + 0.35, 0.0, 1.0 ) );
#endif
${THREE.ShaderChunk.fog_fragment}`;
const FOG_FRAG = PLAIN ? PLAIN_AIR : `#ifdef USE_FOG
if ( uHaze.x > 0.0 ) {
  vec3 hazeWay = - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz;
  if ( uSunk.w > 0.0 ) gl_FragColor.rgb = underWater( gl_FragColor.rgb, hazeWay + cameraPosition, clamp( ( vec4( normal, 0.0 ) * viewMatrix ).y * 0.8 + 0.35, 0.0, 1.0 ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColour( fogColor, hazeWay ), hazeOf( hazeWay, cameraPosition.y ) * ( 1.0 + min( vFogLift, 0.0 ) ) );
} else {
${PLAIN_FOG}
}
#endif`;

/**
 * Cast shadows get the same hard step as the ramp; PCF blur would smear airbrush gradients across
 * facets. On facets the light only grazes, the ramp already darkens and the shadow map only adds
 * stair-stepped acne, so it is faded out there.
 */
const STEPPED_LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(/\? (getShadow\([^;]*\)) : 1\.0;/g, '? mix( 1.0, smoothstep( 0.30, 0.62, $1 ), smoothstep( 0.10, 0.40, dot( geometryNormal, directLight.direction ) ) ) : 1.0;');

/** Grazing light is where shadow maps go wrong; the falloff is dark there anyway. */
const SOFT_LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(/\? (getShadow\([^;]*\)) : 1\.0;/g, '? mix( 1.0, $1, smoothstep( 0.02, 0.30, dot( geometryNormal, directLight.direction ) ) ) : 1.0;');

function patchRamp(fragment: string, soft: boolean): string {
  return fragment.replace('#include <gradientmap_pars_fragment>', soft ? SOFT_LIGHT : PAINTED ? BROAD_RAMP : RAMP).replace('#include <lights_fragment_begin>', soft || PAINTED ? SOFT_LIGHTS : STEPPED_LIGHTS);
}

const SKIN_FOG = `if ( uSunk.w > 0.0 ) gl_FragColor.rgb = underWater( gl_FragColor.rgb, cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, clamp( ( vec4( normal, 0.0 ) * viewMatrix ).y * 0.8 + 0.35, 0.0, 1.0 ) );\n${THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(', `${PLAIN ? 'fogFactor = mix( fogFactor * 0.55, 1.0, smoothstep( 0.80, 1.0, fogFactor ) );' : 'fogFactor *= 0.55;'}\n\tgl_FragColor.rgb = mix(`)}`;

/** What a body brings along whose colours are pictures and not numbers at its corners (modelled.ts): GLSL for the places where the two differ. */
export interface Modelled { name: string; uniforms: Record<string, THREE.IUniform>; vertexPars: string; vertex: string; pars: string; colour: string; normal: string; ramp: string; light: string }
export function createCharacterMaterial(by?: Modelled): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: !by, shadowSide: THREE.FrontSide, side: by ? THREE.DoubleSide : THREE.FrontSide });
  m.name = by?.name ?? 'toon-character';
  if (by) m.defines = { ...m.defines, MODELLED: '' };
  m.onBeforeCompile = (s) => {
    if (by) Object.assign(s.uniforms, by.uniforms, ZONED ? zoneUniforms : {});
    s.uniforms.uSunk = worldUniforms.uSunk; Object.assign(s.uniforms, giantShade, { uShade: worldUniforms.uShade });
    if (PAINTED) { s.uniforms.uBodies = styleUniforms.uBodies; s.uniforms.uAround = aroundUniforms.uAround; }
    s.vertexShader = ranked(s.vertexShader)
      .replace('void main() {', `${by ? by.vertexPars : ''}${by ? SKIN_PARS.replace('attribute vec4 aFx;', 'const vec4 aFx = vec4( 0.0, 0.0, 1.0, 0.5 );') : SKIN_PARS}\nvoid main() {`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n${SKIN_BODY}${by?.vertex ?? ''}`);
    s.fragmentShader = (by ? s.fragmentShader.replace('#include <gradientmap_pars_fragment>', `uniform vec4 uBodies;\n${by.ramp}`).replace('#include <lights_fragment_begin>', SOFT_LIGHTS) : patchRamp(s.fragmentShader, false))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${UNDER_GIANT}`)
      .replace('void main() {', `${SKIN_FRAG_PARS}\n${SUNK_GLSL}\n${SHADE_GLSL}\n${GIANT_GLSL}${PAINTED ? 'uniform vec4 uAround;\n' : ''}${by?.pars ?? ''}${by && ZONED ? 'uniform vec4 uZoneShade, uZoneBounce, uZoneEdge; uniform float uZoneFoe;' : ''}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${by?.colour ?? ''}${SKIN_FRAG_COLOR}`)
      .replace('#include <opaque_fragment>', `${by?.light ?? ''}${by && ZONED ? ZONE_LIGHT_GLSL : ''}${SKIN_FRAG_OUT}\n#include <opaque_fragment>`)
      .replace('#include <normal_fragment_maps>', by ? `#include <normal_fragment_maps>\n${by.normal}` : PAINTED ? '#include <normal_fragment_maps>\nnormal = normalize( mix( normal, normalize( vSmooth ), 0.72 - 0.35 * uBodies.y ) );' : '#include <normal_fragment_maps>')
      // The air swallows a hill before it swallows whoever stands in front of it.
      .replace('#include <fog_fragment>', SKIN_FOG);
  };
  m.customProgramCacheKey = () => `frontier-${m.name}`;
  return m;
}

/**
 * Glowing facets. In the batched world large ones (furnace mouths, tower coals) keep a hue shift from
 * hot centre to orange edge; pushed past 1.0 they would all clip to the same flat yellow.
 */
const GLOW = /* glsl */`
#if ${PLAIN ? '0' : 'NUM_HEMI_LIGHTS'} > 0
if ( paned > 0.0 ) outgoingLight += paned * hemisphereLights[ 0 ].skyColor * ( 0.012 + 0.16 * pow( 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 ), 3.0 ) );
#endif
#ifdef GLOW_SHAPED
  outgoingLight = mix( outgoingLight, diffuseColor.rgb * mix( vec3( 0.92, 0.72, 0.62 ), vec3( 1.12, 1.08, 1.0 ), pow( max( dot( normal, normalize( vViewPosition ) ), 0.0 ), 1.5 ) ), min( glowing, 1.0 ) );
#else
  outgoingLight = mix( outgoingLight, diffuseColor.rgb * ( 1.0 + glowing * 0.6 ), min( glowing, 1.0 ) );
#endif
`;

/** Paint, then what it is painted on, then the pall over the land. */
const FULL_WEAR = /* glsl */`
glowing = vGlow;
${PAINTED ? 'grown = GROWN;' : ''}
// More than three: a window in somebody's wall, or a lamp (way.ts). By day a pane is the darkest thing in a street and shows a little of the sky.
if ( vGlow > 2.5 ) {
  float lamp = step( 4.2, vGlow ), on = mix( smoothstep( 0.04, 0.30, uDark ) * step( vGlow, 3.34 ), smoothstep( 0.01, 0.16, uDark ), lamp ); on = max( on, ( 1.0 - lamp ) * 0.62 * ( 1.0 - step( 3.065, vGlow ) ) );
  diffuseColor.rgb = mix( mix( vec3( 0.016, 0.018, 0.020 ), vec3( 0.110, 0.088, 0.058 ), lamp ), diffuseColor.rgb, on ); glowing = on * mix( 0.26 + 0.9 * fract( vGlow * 7.0 ), 1.0, lamp ); paned = ( 1.0 - lamp ) * ( 1.0 - on );
}
// More than one: glass with the day behind it. When that has gone, it is a dark pane with a candle in it.
else if ( vGlow > 1.5 ) { glowing = vGlow - 1.0; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.030, 0.045, 0.095 ) + diffuseColor.rgb * 0.10, uDark ); }
#ifdef SURFACED
${LAND_WEAR}${KIT_WEAR}if ( vTexN.w > 0.5 && dot( vTexN.xyz, vTexN.xyz ) > 100.0 ) {
  if ( vTexN.w > ${(CARD_LAYER - 0.5).toFixed(1)} ) {
    vec3 k = cardAt( vTex );
    if ( k.y < 0.0 ) discard;
    ${PAINTED ? 'grown = 1.0; k.x = mix( 1.0, k.x, uLeaf.x );' : ''}
    diffuseColor.rgb *= k.x;
    if ( vTexN.w > ${(BLOOM_LAYER - 0.5).toFixed(1)} ) {
      // The colour travels as its square root, or dark ones would come in steps. Only the bloom glows, never the leaves.
      vec3 b = vTexN.xyz / 127.0;
      diffuseColor.rgb = mix( diffuseColor.rgb, b * b * ( 0.35 + 0.5 * k.x ), k.z );
      glowing *= k.z;${ZONED ? ' petals = k.z;' : ''}
    }
  } else {
  int l = int( vTexN.w - 0.5 );
  ${PAINTED ? 'if ( l == SURF_LEAF || l == SURF_MOSS ) grown = 1.0;' : ''}
  sPos = vTex;
  Surf f = surfRound( l, vTex, vTexN.xyz, 1.0 );
  // Earth thrown up round a foot ends in clods, not in a line: the thinner it lies, the fewer of them are left.
  #ifdef EARTHY
  if ( vEarth > 0.0 && f.h * 0.85 + 0.1 > vEarth * 1.7 ) discard;
  #endif
  diffuseColor.rgb *= f.tint * f.open;
  sSlope = f.slope; sGloss = SURF_GLOSS[ l ] * ( 0.35 + 0.65 * f.h );
#ifdef PAINTED
  if ( vEdge.z > 0.0 ) {
    // How far it is to the nearest edge of this face, in metres. The last hand's breadth is rounded off and catches the light.
    vec2 q = vEdge.zw * ( 1.0 - abs( vEdge.xy ) );
    float e = min( q.x, q.y ), wide = clamp( min( vEdge.z, vEdge.w ) * 0.42, 0.012, 0.075 ), px = max( fwidth( e ), 1e-5 ), seen = clamp( wide / ( px * 1.6 ) - 0.25, 0.0, 1.0 );
    float t = 1.0 - clamp( e / wide, 0.0, 1.0 ), worn = smoothstep( 0.30, 0.78, t + ( f.h - 0.5 ) * 0.5 ) * seen * min( SURF_RIM[ l ] * uPaint.y, 1.0 );
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.50, 1.46, 1.38 ) + vec3( 0.010, 0.009, 0.007 ), worn );
    sFall = vec2( dFdx( e ), dFdy( e ) ) * t * seen * 0.85 * min( 1.0, SURF_RIM[ l ] * 2.2 );
  } else {
    // An edge that is broken in the model is round already and wants only the light: it lies where the face turns away within a few centimetres.
    float px = max( length( fwidth( vTex ) ), 1e-5 ), turns = length( fwidth( normalize( vTexN.xyz ) ) ) / px, worn = smoothstep( 13.0, 34.0, turns + ( f.h - 0.5 ) * 14.0 ) * clamp( 0.030 / px - 0.35, 0.0, 1.0 ) * min( SURF_RIM[ l ] * uPaint.y, 1.0 );
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.42, 1.39, 1.32 ) + vec3( 0.010, 0.009, 0.007 ), worn );
  }
#endif
  if ( l == SURF_LAVA ) {
    // A faint glow in the paint means that it is still hot below: then the cracks show it, and nothing else does.
    float heat = smoothstep( 0.02, 0.18, vGlow ), deep = 1.0 - smoothstep( 0.05, 0.30, f.h ), breath = 0.82 + 0.18 * sin( uPulse * 0.9 + vTex.x * 1.7 + vTex.z * 1.3 );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.55, 0.045, 0.012 ), vec3( 1.0, 0.36, 0.05 ), deep * deep ) * breath, deep * heat );
    glowing = deep * heat; sGloss *= 1.0 - deep;
  }
  }
}
#endif
// CONTACT
#ifndef NO_PALL
diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.30, 0.56, 0.14 ) ) ), diffuseColor.rgb, mix( uPall.w${PAINTED ? ' * uPaint.w' : ''}, 1.0, min( glowing, 1.0 ) ) ) * mix( uPall.rgb, vec3( 1.0 ), min( glowing, 1.0 ) );${ZONED ? '\n#ifndef SOUGHT\ndiffuseColor.rgb = usedLand( diffuseColor.rgb, ( 1.0 - min( glowing, 1.0 ) ) * ( 1.0 - petals ) );\n#endif' : ''}
#endif
`;

/** For very weak machines: paint, one picture of what it is painted on, windows by day and by night, the pall. */
const PLAIN_WEAR = /* glsl */`
glowing = vGlow;
if ( vGlow > 2.5 ) {
  float lamp = step( 4.2, vGlow ), on = mix( smoothstep( 0.04, 0.30, uDark ) * step( vGlow, 3.34 ), smoothstep( 0.01, 0.16, uDark ), lamp ); on = max( on, ( 1.0 - lamp ) * 0.62 * ( 1.0 - step( 3.065, vGlow ) ) );
  diffuseColor.rgb = mix( mix( vec3( 0.016, 0.018, 0.020 ), vec3( 0.110, 0.088, 0.058 ), lamp ), diffuseColor.rgb, on ); glowing = on * mix( 0.26 + 0.9 * fract( vGlow * 7.0 ), 1.0, lamp );
} else if ( vGlow > 1.5 ) { glowing = vGlow - 1.0; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.030, 0.045, 0.095 ) + diffuseColor.rgb * 0.10, uDark ); }
#ifdef SURFACED
if ( vTexN.w > 0.5 && dot( vTexN.xyz, vTexN.xyz ) > 100.0 ) {
  if ( vTexN.w > ${(CARD_LAYER - 0.5).toFixed(1)} ) {
    vec3 k = cardAt( vTex );
    if ( k.y < 0.0 ) discard;
    ${PAINTED ? 'grown = 1.0; k.x = mix( 1.0, k.x, uLeaf.x );' : ''}
    diffuseColor.rgb *= k.x;
    if ( vTexN.w > ${(BLOOM_LAYER - 0.5).toFixed(1)} ) { vec3 b = vTexN.xyz / 127.0; diffuseColor.rgb = mix( diffuseColor.rgb, b * b * ( 0.35 + 0.5 * k.x ), k.z ); glowing *= k.z; ${ZONED ? 'petals = k.z; ' : ''}}
  } else {
    int l = int( vTexN.w - 0.5 );
    ${PAINTED ? 'if ( l == SURF_LEAF || l == SURF_MOSS ) grown = 1.0;' : ''}
    Surf f = surfRound( l, vTex, vTexN.xyz, 1.0 );
    #ifdef EARTHY
    if ( vEarth > 0.0 && f.h * 0.85 + 0.1 > vEarth * 1.7 ) discard;
    #endif
    diffuseColor.rgb *= f.tint;
    if ( l == SURF_LAVA ) { float heat = smoothstep( 0.02, 0.18, vGlow ), deep = 1.0 - smoothstep( 0.05, 0.30, f.h ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.55, 0.045, 0.012 ), vec3( 1.0, 0.36, 0.05 ), deep * deep ), deep * heat ); glowing = deep * heat; }
  }
}
#endif
#ifndef NO_PALL
diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.30, 0.56, 0.14 ) ) ), diffuseColor.rgb, mix( uPall.w${PAINTED ? ' * uPaint.w' : ''}, 1.0, min( glowing, 1.0 ) ) ) * mix( uPall.rgb, vec3( 1.0 ), min( glowing, 1.0 ) );${ZONED ? '\n#ifndef SOUGHT\ndiffuseColor.rgb = usedLand( diffuseColor.rgb, ( 1.0 - min( glowing, 1.0 ) ) * ( 1.0 - petals ) );\n#endif' : ''}
#endif
`;
const WEAR = PLAIN ? PLAIN_WEAR : FULL_WEAR;

/** Wet stone, slate and iron catch the sky. Never a hard spot: there is no clear sun to make one. */
const SHINE = PLAIN ? '' : /* glsl */`
#if NUM_DIR_LIGHTS > 0
${PAINTED ? `#ifdef THRIFTY
outgoingLight *= 1.0 - 0.17 * uRained.x;
#else
// Rain: whatever looks up gets darker and takes a little of the sky, and in the puddles there is all of it, with rings where drops fall.
if ( uRained.x > 0.01 ) {
  vec3 toEye = normalize( vViewPosition ), upwards = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; float looksUp = max( dot( normal, upwards ), 0.0 ), graze = pow( 1.0 - max( dot( normal, toEye ), 0.0 ), 3.0 ), flat_ = 1.0 - max( dot( upwards, toEye ), 0.0 );
  vec3 overhead = hemisphereLights[ 0 ].skyColor * 0.30; overhead = mix( vec3( dot( overhead, vec3( 0.30, 0.56, 0.14 ) ) ), overhead, 0.42 );
  outgoingLight *= 1.0 - uRained.x * ( 0.08 + 0.15 * looksUp );
  outgoingLight += uRained.x * overhead * graze * ( 0.10 + 0.34 * looksUp ) * ( 0.35 + 0.65 * min( sGloss * 1.6, 1.0 ) );
  outgoingLight = mix( outgoingLight * ( 1.0 - 0.40 * sPuddle ), overhead * vec3( 0.80, 0.84, 0.88 ), sPuddle * ( 0.17 + 0.64 * flat_ * flat_ * flat_ * flat_ ) );
  outgoingLight += overhead * sSplash * 0.42;
}
#endif
` : ''}if ( sGloss * uWet > 0.01 ) {
  vec3 eye = normalize( vViewPosition ), h = normalize( eye + directionalLights[ 0 ].direction );
  float up = max( dot( normal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), 0.0 ), rim = pow( 1.0 - max( dot( normal, eye ), 0.0 ), 4.0 );
  outgoingLight += sGloss * uWet * ( directionalLights[ 0 ].color * pow( max( dot( normal, h ), 0.0 ), 36.0 ) * 0.10 + hemisphereLights[ 0 ].skyColor * rim * ( 0.25 + 0.75 * up ) * 0.13 );
}
#endif
`;

export interface WorldVariant {
  key: string;
  /** Opens up between the camera and the player. For anything tall enough to hide someone; never the ground. */
  seeThrough?: boolean;
  /** Fog lift every fragment gets whatever its height, so buildings outlast the ground they stand on. */
  fogBase?: number;
  /** False: no surface textures; smoke, light and water. A mesh without the attributes is drawn plain anyway. */
  surfaced?: boolean;
  /** False: the pall over the land does not touch it. */
  pall?: boolean;
  /** Grass and what grows with it: no ink. */
  leafy?: boolean;
  /** It stands on the ground and takes up some of its colour there (contact.ts). */
  grounded?: boolean;
  /** Most of what wears this lies behind the rest: when it is painted, see order.ts. */
  late?: number;
  /** Among them are some whose leaves have one side only (landPage.ts). */
  sides?: boolean;
  /** Somebody looks for it: the zone leaves it its own colours, and lifts them (used.ts). */
  sought?: boolean;
  /** Extra shader edits, applied last. */
  patch?: (s: THREE.WebGLProgramParametersWithUniforms) => void;
}

/** Toon material for anything that is not a character. Variants share the ramp, wind, fog and depth code. */
export function createWorldMaterial(v: WorldVariant): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, shadowSide: THREE.FrontSide });
  m.name = `toon-${v.key}`;
  if (v.late) paintLate(m, v.late);
  m.onBeforeCompile = (s) => {
    // The same clock twice: fragment shaders of others already declare uTime for themselves.
    s.uniforms.uTime = s.uniforms.uPulse = worldUniforms.uTime;
    s.uniforms.uWind = worldUniforms.uWind;
    s.uniforms.uFogLift = worldUniforms.uFogLift; s.uniforms.uDark = worldUniforms.uDark;
    s.uniforms.uFogNorth = worldUniforms.uFogNorth;
    s.uniforms.uPall = worldUniforms.uPall; s.uniforms.uSunk = worldUniforms.uSunk;
    s.uniforms.uHaze = worldUniforms.uHaze; s.uniforms.uHazeSun = worldUniforms.uHazeSun; s.uniforms.uHazeDir = worldUniforms.uHazeDir; s.uniforms.uShade = worldUniforms.uShade;
    Object.assign(s.uniforms, surfaceUniforms, giantShade); if (ZONED) Object.assign(s.uniforms, zoneUniforms); if (MODELS) Object.assign(s.uniforms, kitUniforms); if (LAND) Object.assign(s.uniforms, landPages); s.uniforms.uInkless = styleUniforms.uInkless; s.uniforms.uLeaf = styleUniforms.uLeaf;
    const defines = `${thrift.on ? '#define THRIFTY\n' : ''}${PAINTED ? `#define GROWN ${v.leafy ? '1.0' : '0.0'}\n` : ''}${v.surfaced === false ? '' : '#define SURFACED\n'}${v.pall === false ? '#define NO_PALL\n' : ''}${v.sought ? '#define SOUGHT\n' : ''}${v.seeThrough ? '#define EARTHY\n#define SHARED\nvarying float vShare;\n' : ''}`;
    s.vertexShader = s.vertexShader
      .replace('void main() {', `${defines}${WORLD_PARS}\n${SPIN_FN}\nvoid main() {`)
      .replace('#include <batching_vertex>', SLOPE)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nspin( objectNormal, 0.0 );\n${SLOPE_NORMAL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlow = aFx.x;\n#ifdef SURFACED\nvTex = aTex; vTexN = aTexN; vEarth = aFx.z > 4.0 ? 0.0 : aFx.z - 1.0;\n${PAINTED && !PLAIN ? 'vEdge = aEdge * 0.001;' : ''}\n#endif\n${SLOPE_BODY}\n${SWAY_BODY}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${FAR_BODY}`)
      .replace('#include <fog_vertex>', FOG_VERT.replace('FOG_BASE', (v.fogBase ?? 0).toFixed(3)));
    s.fragmentShader = patchRamp(s.fragmentShader, true)
      .replace('void main() {', `${defines}varying float vGlow;\nfloat glowing = 0.0, paned = 0.0;\n${ZONED ? `float petals = 0.0;${USED_GLSL}` : ''}uniform float uPulse;\nuniform float uDark;\nvarying float vFogLift;\nvarying float vFogNorth;\nuniform vec4 uFogNorth;\nuniform vec4 uPall;\n${PAINTED ? 'uniform float uInkless;' : ''}\n${HAZE_GLSL}\n${SUNK_GLSL}\n${SHADE_GLSL}\n${GIANT_GLSL}\n#ifdef SURFACED\nvarying vec3 vTex;\nvarying vec4 vTexN;\nvarying float vEarth;\n${PAINTED && !PLAIN ? 'varying vec4 vEdge;' : ''}\n#endif\n${SURFACE_GLSL}${v.surfaced === false ? '' : KIT_PARS + LAND_PARS}\nvoid main() {${v.sides ? `\n${LAND_SIDES}` : ''}`)
      .replace('#include <alphatest_fragment>', `${WEAR}\n#include <alphatest_fragment>`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = surfBend( normal, gl_FrontFacing ? 1.0 : - 1.0 );' + (MODELS && v.surfaced !== false ? '\nnormal = kitBend( normal );' : ''))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${SHADE}`)
      .replace('#include <opaque_fragment>', `${v.sought ? SOUGHT_GLSL : ''}${SHINE}\n${GLOW}\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', PAINTED ? `${FOG_FRAG}\n#ifdef SURFACED\nif ( vTexN.w > ${(CARD_LAYER - 0.5).toFixed(1)}${MODELS ? ` && vTexN.w < ${(KIT_LAYER - 0.5).toFixed(1)}` : ''}${LAND_LEAF} ) gl_FragColor.a = 1.0 - 0.8 * uInkless;\n#endif${v.leafy ? '\ngl_FragColor.a = 1.0 - uInkless;' : v.seeThrough ? '\n// No line round every pixel of what is coming or going.\nif ( vShare < 1.5 ) gl_FragColor.a = 1.0 - uInkless;' : ''}` : FOG_FRAG);
    if (v.seeThrough) s.fragmentShader = s.fragmentShader.replace('void main() {', `void main() {\n${SHARE_GLSL}`);
    if (v.grounded && !PLAIN) patchContact(s);
    if (v.seeThrough) patchSeeThrough(s);
    // A crown is lit as a whole: which side of a leaf one sees makes no difference.
    if (v.sides) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
    v.patch?.(s);
  };
  m.customProgramCacheKey = () => `frontier-toon-${v.key}`;
  return m;
}

let characterMaterial: THREE.MeshToonMaterial | null = null;
let worldMaterial: THREE.MeshToonMaterial | null = null;
let structureMaterial: THREE.MeshToonMaterial | null = null;
let batchMaterial: THREE.MeshToonMaterial | null = null;
let structureDepth: THREE.MeshDepthMaterial | null = null;
let sidedMaterial: THREE.MeshToonMaterial | null = null;

/** The one material every character shares. Never clone or dispose it per instance. */
/** `for_`: a second one of the same, for those who are drawn many at once (characters/ranks.ts). */
export function toonCharacterMaterial(for_: 'one' | 'ranks' = 'one'): THREE.MeshToonMaterial {
  return for_ === 'one' ? (characterMaterial ??= createCharacterMaterial()) : (rankMaterial ??= createCharacterMaterial());
}
let rankMaterial: THREE.MeshToonMaterial | null = null;

let ghostMaterial: THREE.MeshToonMaterial | null = null;
/**
 * Whoever is nobody's enemy in a place where everybody else is: like breath on glass, warm and pale, bright where his outline is and hardly there in the middle. He has a
 * lamp of his own; what the place is lit by does not reach him.
 */
export const ghostCharacterMaterial = (): THREE.MeshToonMaterial => (ghostMaterial ??= createGhostMaterial());
export function createGhostMaterial(by?: Modelled): THREE.MeshToonMaterial {
  const m = createCharacterMaterial(by), was = m.onBeforeCompile.bind(m); m.name = by ? 'toon-model-ghost' : 'toon-ghost'; m.transparent = true; m.depthWrite = true;
  m.onBeforeCompile = (s, r) => { was(s, r); const i = s.fragmentShader.lastIndexOf('}'); s.fragmentShader = `${s.fragmentShader.slice(0, i)}
  { float edge = pow( 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 ), 1.6 ), paint = dot( diffuseColor.rgb, vec3( 0.30, 0.59, 0.11 ) ), hot = step( 1.02, max( gl_FragColor.r, gl_FragColor.g ) );
    vec3 breath = mix( vec3( 0.80, 0.70, 0.52 ), vec3( 1.0, 0.92, 0.74 ), edge ) * ( 0.55 + 1.1 * paint );
    gl_FragColor = vec4( mix( breath, gl_FragColor.rgb, hot ), mix( 0.34 + 0.56 * edge, 1.0, hot ) ); }
}`; };
  return m;
}

/** Opaque world material: ground scenery, foliage, distant landmarks. Works with InstancedMesh and BatchedMesh. */
export function toonWorldMaterial(): THREE.MeshToonMaterial {
  return (worldMaterial ??= createWorldMaterial({ key: 'world', late: LATE.far }));
}

/** For buildings, walls, gates, towers and trees: same look, but it opens up between the camera and the player. */
export function toonStructureMaterial(): THREE.MeshToonMaterial {
  return (structureMaterial ??= createWorldMaterial({ key: 'structure', seeThrough: true, grounded: true, fogBase: 0.3 }));
}

/** For what lies there to be taken (render/crafts). Where a zone has no colours of its own it is the one of buildings. */
export function toonSoughtMaterial(): THREE.MeshToonMaterial {
  return ZONED ? (soughtMaterial ??= createWorldMaterial({ key: 'sought', seeThrough: true, grounded: true, fogBase: 0.3, sought: true })) : toonStructureMaterial();
}
let soughtMaterial: THREE.MeshToonMaterial | null = null;

/** The frontier's batched buildings: the structure material plus shaped glow. */
/** `sides`: for a kind that somebody plays whose leaves have one side only (env/kit/grown). */
export function toonBatchMaterial(sides = false): THREE.MeshToonMaterial {
  if (sides && LAND) return (sidedMaterial ??= Object.assign(createWorldMaterial({ key: 'batch-sides', seeThrough: true, grounded: true, fogBase: 0.3, sides: true, patch: (s) => { s.fragmentShader = `#define GLOW_SHAPED\n${s.fragmentShader}`; } }), { side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }));
  return (batchMaterial ??= createWorldMaterial({ key: 'batch', seeThrough: true, grounded: true, fogBase: 0.3, patch: (s) => { s.fragmentShader = `#define GLOW_SHAPED\n${s.fragmentShader}`; } }));
}

/** Shadow pass for the same meshes, so sails and banners cast the shadow of where they are now. */
export function structureDepthMaterial(): THREE.MeshDepthMaterial {
  if (structureDepth) return structureDepth;
  const m = new THREE.MeshDepthMaterial();
  m.name = 'structure-depth';
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = worldUniforms.uTime;
    s.uniforms.uWind = worldUniforms.uWind;
    s.uniforms.uCards = surfaceUniforms.uCards; if (LAND) s.uniforms.uLandPaint = landPages.uLandPaint;
    s.vertexShader = s.vertexShader
      .replace('void main() {', `#define SHARED\nvarying float vShare;\nattribute vec3 aFx;\nattribute vec3 aTex;\nattribute vec4 aTexN;\nvarying vec4 vCard;\nuniform float uTime;\nuniform vec3 uWind;\n${SPIN_FN}\nvoid main() {\nvCard = vec4( aTex, aTexN.w );`)
      .replace('#include <batching_vertex>', SLOPE)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${SLOPE_BODY}\n${SWAY_BODY}`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vCard;\nvarying float vShare;\nuniform sampler2DArray uCards;\n${LAND ? 'uniform sampler2DArray uLandPaint;\n' : ''}void main() {\n${SHARE_GLSL}\n${LAND_HOLES}\nif ( vCard.w > ${(CARD_LAYER - 0.5).toFixed(1)}${MODELS ? ` && vCard.w < ${(KIT_LAYER - 0.5).toFixed(1)}` : ''} && texture( uCards, vCard.xyz ).g < 0.42 ) discard;`);
  };
  m.customProgramCacheKey = () => 'frontier-structure-depth';
  return (structureDepth = m);
}
