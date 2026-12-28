import * as THREE from 'three';
import { PLAIN } from '../../../graphics.ts';
import { createWorldMaterial } from '../../../materials/index.ts';
import { SHARE_GLSL } from '../../../materials/share.ts';
import { LATE } from '../../../order.ts';
import { seeThroughUniforms } from '../../../seeThrough.ts';
import { LAMPS, lampUniforms } from '../material.ts';
import { CRAG_PARS, cragUniforms } from './crag.ts';
import { KIT_LAYER, MODELS } from '../../../materials/kitPage.ts';
import { KEY_GLSL, keyUniforms } from './key.ts';
import { LIT_MOST } from './mason.ts';
import { riverUniforms } from './river.ts';

/**
 * What everything great is drawn with: rock, ground, masonry, timber, in one batch and so in one call. Each corner brings its paint and, kept apart
 * from it, the light that stands still (bake.ts). On top come the great light with its real shadows (key.ts) and the few flames round the player.
 */
export const stoneUniforms = {
  /** How the beds of the rock lie: metres up for each to the east and south; how strongly they are drawn; how much water runs down. */
  uBeds: { value: new THREE.Vector4(0.07, -0.05, 1, 0.8) },
  /** Light nets that wander over whatever looks up (under a sky of water): how strong, how fast. */
  uNets: { value: new THREE.Vector4(0, 1, 0, 0) },
  /** Windows that go out: round which place (x, z), how far round it, how many of them have (0..1); and only those higher than this. */
  uOut: { value: new THREE.Vector4() }, uOutOver: { value: 0 },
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
uniform float uDuck;
uniform vec4 uOut;
uniform float uTime;
uniform float uOutOver;
${PLAIN ? '' : KEY_GLSL}
`;
const CARVED_ROCK = MODELS ? /* glsl */`if ( vLit.a > 0.75 && uCrag.x > 0.5 ) {
    float lie = p.y + uBeds.x * p.x + uBeds.y * p.z + 1.1 * sunkNoise( p.xz * 0.05 ); vec3 n = face3, c = cragAt( p, lie, n );
    // Whole beds of it are paler or darker than the next.
    float bed = lie * 0.16 + 0.8 * sunkNoise( vec2( lie * 0.13, 3.0 ) + p.xz * 0.012 ), f = fract( bed ), tone = mix( sunkHash( vec2( floor( bed ), 7.0 ) ), sunkHash( vec2( floor( bed ) + 1.0, 7.0 ) ), smoothstep( 0.86, 1.0, f ) );
    diffuseColor.rgb = vColor.rgb * c * mix( 1.0, mix( 0.80, 1.18, tone ), flank * uBeds.z ); normal = normalize( ( viewMatrix * vec4( n, 0.0 ) ).xyz ); cragged = 1.0;
    float wet = max( smoothstep( 0.60, 0.80, run ) * flank * uBeds.w, vColor.a );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.40, 0.34 ) * c, 0.30 * smoothstep( 0.70, 0.86, beside ) * flank * uBeds.w * ( 1.0 - wet ) );
    diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.46, 0.52, 0.53 ), wet * 0.9 ); sGloss = mix( 0.10, 0.55, wet );
  } else ` : '';
/** What the corners are too far apart for: beds and runs on rock, joints, chips and lime on what has been hewn, the edge between two grounds. */
const ROCK = PLAIN ? '' : /* glsl */`
{
  vec3 p = vHallAt, face3 = normalize( vTexN.xyz ); float along = abs( face3.x ) > abs( face3.z ) ? p.z : p.x, flank = 1.0 - smoothstep( 0.45, 0.85, abs( vUp ) );
  // Water finds the same ways down for four hundred years: narrow at the top, and it leaves lime beside itself.
  float way = along * 0.85 + 0.35 * sunkNoise( vec2( p.y * 0.5, along ) ), run = sunkNoise( vec2( way, p.y * 0.035 + 5.0 ) ), beside = sunkNoise( vec2( way * 1.3 + 11.0, p.y * 0.05 ) );
  ${CARVED_ROCK}if ( vLit.a > 0.75 ) {
    // Whole beds of it are paler or darker than the next, and never at the same height on two cliffs.
    float lie = p.y + uBeds.x * p.x + uBeds.y * p.z + 9.0 * sunkNoise( p.xz * 0.013 ) + 0.9 * sunkNoise( p.xz * 0.12 ), n = lie * 0.31 + 0.7 * sunkNoise( vec2( lie * 0.23, 3.0 ) ), i = floor( n ), f = fract( n ), tone = sunkHash( vec2( i, 7.0 ) );
    diffuseColor.rgb *= mix( 1.0, mix( 0.72, 1.22, tone ), flank * uBeds.z ) * mix( 1.0, 0.62 + 0.38 * smoothstep( 0.0, 0.07, f ), flank * uBeds.z * smoothstep( 0.35, 0.6, sunkNoise( vec2( p.x + p.z, i * 5.0 ) * 0.11 ) ) );
    // What looks up or hangs over shows no beds.
    Surf g = surfFlat( SURF_MUD, p.xz * 0.5, 1.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb * g.tint * g.open, smoothstep( 0.62, 0.86, abs( vUp ) ) );
    float wet = max( smoothstep( 0.60, 0.80, run ) * flank * uBeds.w, vColor.a );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.40, 0.34 ), 0.34 * smoothstep( 0.70, 0.86, beside ) * flank * uBeds.w * ( 1.0 - wet ) );
    diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.46, 0.52, 0.53 ), wet * 0.9 ); sGloss = mix( sGloss, 1.2, wet );
  } else if ( vLit.a > 0.25 ) {
    // Ground: a second thing over the first, with an edge of its own.
    Surf g = surfFlat( int( vEdge.x + 0.5 ), p.xz, 1.0 ); float much = smoothstep( 0.38, 0.62, vEdge.y + ( sunkNoise( p.xz * 1.9 ) - 0.5 ) * 0.55 + ( g.h - 0.5 ) * 0.3 );
    diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb * g.tint * g.open, much ) * mix( 1.0, 0.72, vColor.a ); sGloss = mix( sGloss, 0.9, vColor.a );
  } else if ( vGlow < 0.3 ) {
${MODELS ? `    // In this light a joint that is painted black is a line drawn with ink.\n    if ( vTexN.w > ${(KIT_LAYER - 0.5).toFixed(1)} ) diffuseColor.rgb = max( diffuseColor.rgb, vColor.rgb * vec3( 0.075, 0.072, 0.064 ) );\n` : ''}    int l = int( vTexN.w - 0.5 ); float near = smoothstep( 46.0, 18.0, length( vViewPosition ) ), hewn = l == SURF_MUD ? 1.0 : 0.0, laid = l == SURF_BRICK ? 1.0 : hewn;
    // Hewn stone lies in drums and blocks, and is chipped where somebody has knocked against it.
    float course = p.y * 1.08 + 0.02 * sunkNoise( vec2( along * 3.0, p.y ) ), seam = smoothstep( 0.0, 0.030, abs( fract( course ) - 0.5 ) ), block = sunkHash( vec2( floor( course + 0.5 ), floor( along * 0.7 ) ) );
${MODELS ? `    if ( hewn > 0.5 && uCrag.x > 0.5 ) { vec3 n = face3, c = hewnAt( p, n ); diffuseColor.rgb = vColor.rgb * mix( vec3( 1.0 ), c, 0.35 + 0.65 * near ); normal = normalize( ( viewMatrix * vec4( n, 0.0 ) ).xyz ); cragged = 0.6 * near; }\n` : ''}    diffuseColor.rgb *= mix( 1.0, mix( 0.48, 1.0, seam ) * mix( 0.86, 1.10, block ), hewn * flank * mix( 0.35, 1.0, near ) );
    float chip = smoothstep( 0.80, 0.88, sunkNoise( vec2( along * 5.3, p.y * 4.7 ) + p.xz * 2.1 ) * 0.62 + 0.38 * sunkNoise( vec2( along, p.y ) * 13.0 ) ); diffuseColor.rgb *= 1.0 - 0.34 * chip * near * laid;
    float streak = smoothstep( 0.52, 0.85, sunkNoise( vec2( along * 3.1, p.y * 0.22 ) ) ), wet = vColor.a * mix( 1.0, 0.35 + 0.9 * streak, flank );
    diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.52, 0.56, 0.56 ), clamp( wet, 0.0, 1.0 ) * 0.7 ); sGloss = mix( sGloss, 1.0, clamp( wet, 0.0, 1.0 ) );
    // Lime where it has dried again.
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.46, 0.44, 0.38 ), 0.30 * laid * flank * smoothstep( 0.74, 0.90, beside ) * smoothstep( 0.02, 0.2, vColor.a + 0.1 ) );
  }
}
`;
const LIT = /* glsl */`
// Windows and flames duck when the bell strikes.
if ( vGlow >= 0.3 ) diffuseColor.rgb *= 1.0 - 0.72 * uDuck;
// A window that has gone out for good: every one has its own turn, and flutters before it goes.
if ( vGlow >= 0.3 && uOut.w > 0.0 && vHallAt.y > uOutOver && distance( vHallAt.xz, uOut.xy ) < uOut.z ) {
  vec3 pane = floor( vHallAt / vec3( 3.65, 7.0, 3.65 ) + 0.5 ); float turn = fract( sin( dot( pane, vec3( 12.99, 45.16, 78.23 ) ) ) * 4375.85 ) * 0.94, late = smoothstep( turn, turn + 0.03, uOut.w );
  diffuseColor.rgb *= mix( 1.0, 0.075, late * ( 1.0 - 0.6 * ( 1.0 - late ) * step( 0.5, fract( uTime * 7.0 + turn * 9.0 ) ) ) );
}
float cragged = 0.0;
${ROCK}
vec3 outgoingLight;
{
  vec3 key = normalize( ( viewMatrix * vec4( 0.42, 0.78, 0.46, 0.0 ) ).xyz ), eye = normalize( vViewPosition ), glint = vec3( 0.0 ), extra = vec3( 0.0 ), lit = vLit.rgb;
  float bump = dot( normal, key ) - dot( nonPerturbedNormal, key ), k = max( 1.0 + bump * ( 0.95 + 0.55 * cragged ), 0.12 ), gloss = sGloss * 0.9 + 0.05;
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
  outgoingLight = diffuseColor.rgb * max( lit + extra * ( 1.0 - 0.8 * uDuck ), lit * 0.5 ) + glint * 0.34;
}
`;
/** A pier between the lens and whoever it follows opens a little round him, and what hangs right before the lens goes. Walls and rock never: the lens stays on this side of them. */
const APART = /* glsl */`if ( uSeeThrough.w > 0.0 && ( vLit.a > 0.1 && vLit.a < 0.3 || vLit.a > 0.8 && vLit.a < 0.95 ) ) {
  float part = vViewPosition.z / max( - uSeeThrough.z, 0.1 ), high = - dot( vViewPosition, uSeeUp.xyz ) - uSeeUp.w, gone = smoothstep( 1.3, 0.7, vViewPosition.z );
  if ( part < 0.95 ) gone = max( gone, smoothstep( 0.95, 0.84, part ) * smoothstep( 1.35, 0.9, length( - vViewPosition.xy - uSeeThrough.xy * part ) / max( part, 0.02 ) ) * smoothstep( 0.15, 0.5, high ) );
  if ( gone * uSeeThrough.w > fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard;
}
`;
let stone: THREE.MeshToonMaterial | null = null;
export function stoneMaterial(): THREE.MeshToonMaterial {
  return (stone ??= createWorldMaterial({ key: 'deep-stone', pall: false, late: LATE.ground, patch: (s) => {
    if (MODELS) Object.assign(s.uniforms, cragUniforms); Object.assign(s.uniforms, lampUniforms, stoneUniforms, keyUniforms, { uDuck: riverUniforms.uDuck, uSeeThrough: seeThroughUniforms.uSeeThrough, uSeeUp: seeThroughUniforms.uSeeUp });
    s.vertexShader = s.vertexShader.replace('void main() {', '#define SHARED\nvarying float vShare;\nattribute vec4 aLit;\nvarying vec3 vHallAt;\nvarying vec4 vLit;\nvarying float vUp;\nvoid main() {').replace('#include <project_vertex>', `${VERT}\n#include <project_vertex>`);
    const cut = s.fragmentShader.replace(/vec3 outgoingLight = [^;]+;/, LIT);
    if (cut === s.fragmentShader) throw new Error('three.js has changed: the stone material does not find its place');
    s.fragmentShader = `#define GLOW_SHAPED\nvarying float vShare;\n${cut.replace('void main() {', `${PARS}\n${CRAG_PARS}\nuniform vec4 uSeeThrough;\nuniform vec4 uSeeUp;\nvoid main() {\n${SHARE_GLSL}\n${APART}`)}`;
  } }));
}
