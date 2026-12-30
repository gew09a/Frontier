import * as THREE from 'three';
import { createOutlineMaterial } from './outline.ts';
import { createCharacterMaterial, createGhostMaterial, type Modelled } from './toon.ts';
import type { Book } from '../models/book.ts';

/**
 * How bodies are drawn whose colours are painted pictures (render/models). It is the one character shader (toon.ts), so sun, night, lamps, fog,
 * water, blows and everything else that can happen to a body happen to these too; different is only where colour and slope come from, and how light
 * lies on it: hand painted planes want light that rolls over them once, not three hard steps, and their shade leans warm instead of going grey.
 *
 * Everybody shares one material here, too. What tells one from the other, his colours, travels with his bones (models/dress.ts).
 */
const VERT_PARS = /* glsl */`
attribute vec4 aTurn;
attribute vec2 aAt;
attribute vec4 aPage;
varying vec4 vTurn;
varying vec2 vAt;
flat varying vec4 vPage;
uniform vec4 uPlace[ 16 ];
`;
const ROW = /* glsl */`
{ int layer = int( aPage.x + 0.5 );
#ifdef USE_INSTANCING
  vPage = vec4( uPlace[ layer >> 2 ][ layer & 3 ], aPage.yz, aRow );
#else
  vPage = vec4( uPlace[ layer >> 2 ][ layer & 3 ], aPage.yz, -1.0 );
#endif
}
  vAt = aAt;
`;
const VERT = `${ROW}
  vTurn = vec4( normalMatrix * TURNED( ( skinMatrix * vec4( aTurn.xyz, 0.0 ) ).xyz ), aTurn.w );
`;
/** Of the page: its layer, the bone with the colours of this skin, the bone with what is true for the whole body, and whose bones. */
const PAINT = /* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray uPage, uDye;
uniform highp sampler2D boneTexture;
varying vec2 vAt;
flat varying vec4 vPage;
vec4 kept( float bone, int column ) {
  int i = int( bone + 0.5 ) * 4 + column;
  if ( vPage.w > -0.5 ) return texelFetch( boneTexture, ivec2( i, int( vPage.w + 0.5 ) ), 0 );
  int w = textureSize( boneTexture, 0 ).x;
  return texelFetch( boneTexture, ivec2( i % w, i / w ), 0 );
}
/** Colour of this point, and in w how much of it is light of its own. */
vec4 painted() {
  // His picture is not on this card yet.
  if ( vPage.x < -0.5 ) discard;
  vec3 at = vec3( vAt, vPage.x ), c = texture( uPage, at ).rgb;
  vec4 dye = texture( uDye, at ), first = kept( vPage.y, 0 ), whole = kept( vPage.z, 0 );
  float own = 0.0;
  if ( first.w > 0.5 ) { vec4 hue = kept( vPage.z, 1 ); if ( hue.w > 0.5 ) dye.rgb = hue.rgb * max( dye.r, max( dye.g, dye.b ) ); own = smoothstep( 0.10, 0.45, max( dye.r, max( dye.g, dye.b ) ) ); c = mix( c, dye.rgb, own ); }
  else {
    vec4 second = kept( vPage.y, 1 );
    // What is coloured already under a colour somebody has picked: only how light it is counts then, and what is hardly coloured (a badge, a hem) stays pale.
    if ( second.w > 0.5 ) { float hi = max( c.r, max( c.g, c.b ) ), full = hi > 0.0 ? 1.0 - min( c.r, min( c.g, c.b ) ) / hi : 0.0, k = smoothstep( 0.30, 0.55, full ); c = mix( c, vec3( hi * 1.45 ), dye.r * k ); first.rgb = mix( mix( first.rgb, vec3( dot( first.rgb, vec3( 0.3333 ) ) ) + 0.55, 0.8 ), first.rgb, k ); }
    c *= mix( vec3( 1.0 ), first.rgb, dye.r ) * mix( vec3( 1.0 ), second.rgb, dye.g ) * mix( vec3( 1.0 ), kept( vPage.y, 2 ).rgb, dye.b ) * mix( vec3( 1.0 ), kept( vPage.y, 3 ).rgb, dye.a );
  }
  // A tint moves the hue and leaves every plane as light as it was against the next (characters/tint.ts does the same to our own). What is light on a dark body is horn, tooth and claw, and keeps its own colour (coat.x: from which lightness on); the rest may also be paler or darker (coat.y).
  if ( whole.w > 0.0 ) {
    const vec3 L = vec3( 0.2126, 0.7152, 0.0722 ); vec4 coat = kept( vPage.z, 2 );
    float l = dot( c, L ), t = max( 0.02, dot( whole.rgb, L ) ), bend = clamp( 1.0 - 0.27 * log2( t / 0.16 ), 0.66, 1.22 ), fur = ( 1.0 - own ) * ( coat.x > 0.0 ? 1.0 - smoothstep( coat.x, coat.x * 2.0, l ) : 1.0 );
    c = mix( c, min( vec3( 1.0 ), whole.rgb / t * pow( max( l, 1e-4 ), bend ) ), min( 1.0, whole.w ) * fur ) * mix( 1.0, coat.y > 0.0 ? coat.y : 1.0, fur );
  }
  return vec4( c, own );
}
`;
const PARS = `${PAINT}
uniform sampler2DArray uBump;
uniform vec4 uTaste;
varying vec4 vTurn;
vec4 dressed = vec4( 0.0, 0.0, 1.0, 0.5 );
#define vFx dressed
`;
const COLOUR = /* glsl */`
{
  vec4 p = painted(); dressed.x = p.w;
  vec3 c = max( vec3( 0.0 ), mix( vec3( dot( p.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), p.rgb, uTaste.y ) ) * uTaste.x;
  // Pale skin and fair hair keep their shape instead of burning out in one colour.
  float top = max( c.r, max( c.g, c.b ) ); if ( top > 0.42 ) c *= ( 0.42 + 0.40 * ( 1.0 - exp( ( 0.42 - top ) / 0.40 ) ) ) / top;
  diffuseColor.rgb = mix( c, p.rgb, p.w );
}
`;
const NORMAL = /* glsl */`
{
  vec2 slope = ( texture( uBump, vec3( vAt, vPage.x ) ).rg * 2.0 - 1.0 ) * 1.1;
  vec3 along = vTurn.xyz - normal * dot( normal, vTurn.xyz ); float l = dot( along, along );
  if ( l > 1e-4 ) { along /= sqrt( l ); vec3 up = cross( normal, along ) * ( vTurn.w < 0.0 ? -1.0 : 1.0 ) * faceDirection; normal = normalize( along * slope.x + up * slope.y + normal * sqrt( max( 0.05, 1.0 - dot( slope, slope ) ) ) ); }
}
`;
/** One soft roll of light from the shoulder to the hip; how much of a hard step there is in it is a matter of taste (w). */
const RAMP = /* glsl */`
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float w = dot( normal, lightDirection ) * 0.5 + 0.5;
  return vec3( mix( smoothstep( 0.02, 1.14, w ) * 1.12, smoothstep( 0.496, 0.564, w ) * 1.02, uTaste.w ) );
}
`;
/** What the sun does not reach leans warm, never grey. */
const LIGHT = /* glsl */`
float shone = clamp( dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3( 0.3333 ) ) / max( 0.02, dot( diffuseColor.rgb, vec3( 0.3333 ) ) ) * 0.9, 0.05, 1.0 );
{
  float lit = dot( reflectedLight.directDiffuse, vec3( 0.3333 ) ) / max( 1e-4, dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3( 0.3333 ) ) ), ruddy = 1.0 - smoothstep( 0.50, 0.72, diffuseColor.g / max( diffuseColor.r, 0.01 ) );
  outgoingLight *= mix( vec3( 1.0 ), vec3( 1.10, 0.96, 0.90 ), uTaste.z * ruddy * ( 1.0 - smoothstep( 0.10, 0.60, lit ) ) );
}
`;

/** How light, how full in colour, how warm in the shade, how hard the edge of the shade. */
export const taste = { uTaste: { value: new THREE.Vector4(1.24, 1.16, 1, 0) } };
export interface ModelPaints { one: { paint: THREE.Material; ink: THREE.Material }; ranks: { paint: THREE.Material; ink: THREE.Material }; ghost(): THREE.Material }
let made: ModelPaints | null = null;
/** For one body, and a second set for many at once, as for our own (toonCharacterMaterial). */
export function modelPaints(book: Book): ModelPaints {
  if (made) return made;
  const by: Modelled = { name: 'toon-model', uniforms: { ...book.uniforms, ...taste }, vertexPars: VERT_PARS, vertex: VERT, pars: PARS, colour: COLOUR, normal: NORMAL, ramp: `uniform vec4 uTaste;\n${RAMP}`, light: LIGHT };
  by.pars = by.pars.replace('uniform vec4 uTaste;\n', '');
  const line = { name: 'outline-model', uniforms: book.uniforms, vertexPars: VERT_PARS.replace('attribute vec4 aTurn;\n', '').replace('varying vec4 vTurn;\n', ''), vertex: ROW, pars: PAINT };
  let ghost: THREE.Material | null = null;
  return (made = { one: { paint: createCharacterMaterial(by), ink: createOutlineMaterial(line) }, ranks: { paint: createCharacterMaterial(by), ink: createOutlineMaterial(line) }, ghost: () => (ghost ??= createGhostMaterial(by)) });
}
