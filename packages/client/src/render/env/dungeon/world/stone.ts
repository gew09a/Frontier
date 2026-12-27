import * as THREE from 'three';
import { PLAIN } from '../../../graphics.ts';
import { createWorldMaterial } from '../../../materials/index.ts';
import { LATE } from '../../../order.ts';
import { LAMPS, lampUniforms } from '../material.ts';
import { KEY_GLSL, keyUniforms } from './key.ts';
import { LIT_MOST } from './mason.ts';

/**
 * What everything great is drawn with: rock, ground, masonry, timber, in one batch and so in one call. Each corner brings its paint and, kept apart
 * from it, the light that stands still (bake.ts). On top come the great light with its real shadows (key.ts) and the few flames round the player.
 */
export const stoneUniforms = {
  /** How the beds of the rock lie: metres up for each to the east and south; how strongly they are drawn; how much water runs down. */
  uBeds: { value: new THREE.Vector4(0.07, -0.05, 1, 0.8) },
  /** Light nets that wander over whatever looks up (under a sky of water): how strong, how fast. */
  uNets: { value: new THREE.Vector4(0, 1, 0, 0) },
};
const VERT = /* glsl */`
{
  vec4 wq = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    wq = batchingMatrix * wq;
  #endif
  vHallAt = ( modelMatrix * wq ).xyz;
  vLit = vec4( aLit.rgb * aLit.rgb * ${LIT_MOST.toFixed(1)}, aLit.a );
  vColor.rgb = color.rgb * color.rgb;
  vUp = objectNormal.y;
}
`;
const PARS = /* glsl */`
varying vec3 vHallAt;
varying vec4 vLit;
varying float vUp;
uniform vec4 uLampAt[${LAMPS}];
uniform vec4 uLampHue[${LAMPS}];
uniform vec4 uBeds;
uniform vec4 uNets;
${PLAIN ? '' : KEY_GLSL}
`;
/** Beds and streaks: what the corners are too far apart for. */
const ROCK = PLAIN ? '' : /* glsl */`
if ( vLit.a > 0.5 ) {
  vec3 p = vHallAt, face3 = normalize( vTexN.xyz );
  float wall = 1.0 - smoothstep( 0.45, 0.85, abs( vUp ) ), lie = p.y + uBeds.x * p.x + uBeds.y * p.z + 1.1 * sunkNoise( p.xz * 0.11 ) + 0.25 * sunkNoise( p.xz * 0.6 );
  // Thin beds and thick ones, each a shade of its own, and the dark line where one lies on the other.
  float n = lie * 0.9 + 0.6 * sunkNoise( vec2( lie * 0.7, 3.0 ) ), i = floor( n ), f = fract( n ), tone = sunkHash( vec2( i, 7.0 ) ), line = smoothstep( 0.0, 0.10, f ) * smoothstep( 1.0, 0.94, f );
  float shows = wall * uBeds.z * smoothstep( 0.28, 0.6, sunkNoise( vec2( p.x + p.z, p.y ) * 0.13 + i ) );
  diffuseColor.rgb *= mix( 1.0, mix( 0.80, 1.16, tone ), wall * uBeds.z * 0.8 ) * mix( 1.0, 0.55 + 0.45 * line, shows );
  // Water comes out of the joints and runs down: dark, and it shines.
  float along = abs( face3.x ) > abs( face3.z ) ? p.z : p.x, run = sunkNoise( vec2( along * 0.85 + 0.35 * sunkNoise( vec2( p.y * 0.5, along ) ), p.y * 0.035 + 5.0 ) ), wet = max( smoothstep( 0.60, 0.78, run ) * wall * uBeds.w, vColor.a );
  diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.50, 0.55, 0.56 ), wet * 0.85 );
  sGloss = mix( sGloss, 1.1, wet );
} else {
  if ( vLit.a > 0.25 ) {
    // Ground: a second thing over the first, with an edge of its own.
    Surf g = surfFlat( int( vEdge.x + 0.5 ), vHallAt.xz, 1.0 );
    float much = smoothstep( 0.38, 0.62, vEdge.y + ( sunkNoise( vHallAt.xz * 1.9 ) - 0.5 ) * 0.55 + ( g.h - 0.5 ) * 0.3 );
    diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb * g.tint * g.open, much );
  }
  sGloss = mix( sGloss, 0.9, vColor.a );
  diffuseColor.rgb *= mix( 1.0, 0.72, vColor.a );
}
`;
const LIT = /* glsl */`
${ROCK}
vec3 outgoingLight;
{
  vec3 key = normalize( ( viewMatrix * vec4( 0.42, 0.78, 0.46, 0.0 ) ).xyz ), eye = normalize( vViewPosition ), glint = vec3( 0.0 ), extra = vec3( 0.0 ), lit = vLit.rgb;
  float bump = dot( normal, key ) - dot( nonPerturbedNormal, key ), k = max( 1.0 + bump * 0.95, 0.12 ), gloss = sGloss * 0.9 + 0.05;
  #if NUM_DIR_LIGHT_SHADOWS > 0
    k *= mix( 0.45, 1.0, receiveShadow ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1.0, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0 );
  #endif
  lit *= k;
  // Nothing shines quite evenly on wet stone.
  glint += lit * pow( 1.0 - max( dot( normal, eye ), 0.0 ), 3.0 ) * 0.5 * gloss;
${PLAIN ? '' : /* glsl */`
  if ( uKeyDir.w > 0.5 ) {
    vec3 to = ( viewMatrix * vec4( uKeyDir.xyz, 0.0 ) ).xyz; float face = dot( normal, to );
    if ( face > 0.0 ) {
      float sun = keyAt( vHallAt + uKeyDir.xyz * 0.12 ) * smoothstep( 0.0, 0.12, face );
      if ( uNets.x > 0.0 ) {
        // Under water light comes in a net, and the net wanders.
        vec2 q = ( vHallAt.xz + uKeyDir.xz * vHallAt.y ) * 0.16; float t = uPulse * uNets.y;
        float net = 1.0 - 3.2 * abs( sunkNoise( q + vec2( t * 0.10, t * 0.03 ) + sunkNoise( q * 0.7 ) ) - sunkNoise( q * 1.13 + vec2( 4.0 - t * 0.05, 9.0 + t * 0.09 ) ) );
        sun *= 1.0 - 0.35 * uNets.x + 1.5 * uNets.x * smoothstep( 0.30, 0.95, net );
      }
      lit += uKeyHue * face * sun; glint += uKeyHue * pow( max( dot( normal, normalize( to + eye ) ), 0.0 ), 34.0 ) * sun * gloss * 0.5;
    }
  }
`}
  for ( int i = 0; i < ${LAMPS}; i ++ ) {
    vec3 to = uLampAt[ i ].xyz - vHallAt; float d = length( to ), fall = max( 1.0 - d / uLampAt[ i ].w, 0.0 );
    if ( fall <= 0.0 ) continue;
    vec3 dir = ( viewMatrix * vec4( to / d, 0.0 ) ).xyz; float face = max( dot( normal, dir ), 0.0 );
    // What never got its light does not tremble with it either.
    extra += uLampHue[ i ].rgb * ( uLampHue[ i ].w + 0.16 ) * face * fall * fall;
    glint += uLampHue[ i ].rgb * pow( max( dot( normal, normalize( dir + eye ) ), 0.0 ), 42.0 ) * fall * step( 0.0, face ) * 0.5 * gloss;
  }
  outgoingLight = diffuseColor.rgb * max( lit + extra, lit * 0.5 ) + glint * 0.34;
}
`;
let stone: THREE.MeshToonMaterial | null = null;
export function stoneMaterial(): THREE.MeshToonMaterial {
  return (stone ??= createWorldMaterial({ key: 'deep-stone', pall: false, late: LATE.ground, patch: (s) => {
    Object.assign(s.uniforms, lampUniforms, stoneUniforms, keyUniforms);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 aLit;\nvarying vec3 vHallAt;\nvarying vec4 vLit;\nvarying float vUp;\nvoid main() {').replace('#include <project_vertex>', `${VERT}\n#include <project_vertex>`);
    const cut = s.fragmentShader.replace(/vec3 outgoingLight = [^;]+;/, LIT);
    if (cut === s.fragmentShader) throw new Error('three.js has changed: the stone material does not find its place');
    s.fragmentShader = `#define GLOW_SHAPED\n${cut.replace('void main() {', `${PARS}\nvoid main() {`)}`;
  } }));
}
