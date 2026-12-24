import * as THREE from 'three';
import { PAINTED } from './look.ts';

/**
 * Nothing looks put down on a plate: whatever stands somewhere takes up the colour of the ground it stands on, over the lowest
 * hand's breadths, and gets darker right at its foot. Houses, rocks, trunks, posts and carts all alike, because the shader does it:
 * it knows the ground's height and colour under every point. The country one is in says where to read them.
 */
export const soilUniforms = {
  /** Heights, corner by corner (never filtered), and the colour of the ground. */
  uSoilH: { value: null as THREE.Texture | null }, uSoilC: { value: null as THREE.Texture | null },
  /** Corner of both pictures, and one over their sides. */
  uSoilAt: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** Metres from corner to corner of the heights; 1 if colours are kept as square roots; 0 while there is nothing to read; how strong. */
  uSoil: { value: new THREE.Vector4(2.5, 0, 0, 1) },
};
/** What stands in it is joined to this ground from now on. */
export function setSoil(height: THREE.Texture, colour: THREE.Texture, at: THREE.Vector4, cell: number, roots: boolean): void {
  soilUniforms.uSoilH.value = height; soilUniforms.uSoilC.value = colour; soilUniforms.uSoilAt.value.copy(at); soilUniforms.uSoil.value.set(cell, roots ? 1 : 0, 1, 1);
}
export function noSoil(): void { soilUniforms.uSoil.value.z = 0; soilUniforms.uSoilH.value = soilUniforms.uSoilC.value = null; }

const VERT_PARS = /* glsl */`
uniform highp sampler2D uSoilH;
uniform vec4 uSoilAt, uSoil;
varying vec4 vSoil; // x, z; metres above the ground; how much of an upright face it is
float soilY( vec2 p ) {
  // The ground's own triangles, or a wall would start a hand's breadth beside it.
  vec2 most = vec2( textureSize( uSoilH, 0 ) ), g = clamp( ( p - uSoilAt.xy ) / uSoil.x, vec2( 0.0 ), most - 1.0001 ), c = floor( g ), f = g - c;
  ivec2 i = ivec2( c );
  float a = texelFetch( uSoilH, i, 0 ).r, b = texelFetch( uSoilH, i + ivec2( 1, 0 ), 0 ).r, d = texelFetch( uSoilH, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( uSoilH, i + ivec2( 1, 1 ), 0 ).r;
  return f.x >= f.y ? a + ( b - a ) * f.x + ( e - b ) * f.y : a + ( e - d ) * f.x + ( d - a ) * f.y;
}
`;
const VERT = /* glsl */`
vSoil = vec4( 0.0, 0.0, 99.0, 0.0 );
if ( uSoil.z > 0.0 && gl_Position.w < 70.0 ) {
  vec4 at = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    at = batchingMatrix * at;
  #endif
  #ifdef USE_INSTANCING
    at = instanceMatrix * at;
  #endif
  at = modelMatrix * at;
  vec2 q = ( at.xz - uSoilAt.xy ) * uSoilAt.zw;
  if ( min( q.x, q.y ) > 0.0 && max( q.x, q.y ) < 1.0 ) vSoil = vec4( at.xz, at.y - soilY( at.xz ), 1.0 - abs( dot( normalize( transformedNormal ), ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) );
}
`;
const FRAG_PARS = /* glsl */`
uniform sampler2D uSoilC;
uniform vec4 uSoilAt, uSoil;
varying vec4 vSoil;
`;
const FRAG = /* glsl */`
if ( uSoil.z > 0.0 && vSoil.z < 1.1 && glowing < 0.3 ) {
  vec3 dirt = texture2D( uSoilC, ( vSoil.xy - uSoilAt.xy ) * uSoilAt.zw ).rgb; dirt = mix( dirt, dirt * dirt, uSoil.y );
  float ragged = texture( uSurfTint, vec3( ( vSoil.x + vSoil.y ) * 0.31, vSoil.z * 0.55 + ( vSoil.x - vSoil.y ) * 0.11, float( SURF_EARTH ) ) ).a - 0.5, seen = 1.0 - smoothstep( 34.0, 62.0, vViewPosition.z );
  // Splashed and grown over: thick at the foot, gone at the height of a knee. A floor one walks on has none of it.
  float stands = smoothstep( 0.25, 0.6, vSoil.w ), y = max( vSoil.z, 0.0 ), up = ( 1.0 - smoothstep( 0.03, 0.46, y + ragged * 0.34 ) ) * stands * seen;
  diffuseColor.rgb = mix( diffuseColor.rgb, dirt * 0.60, up * 0.72 );
  diffuseColor.rgb *= 1.0 - seen * mix( 0.12, 1.0, stands ) * ( 0.34 * exp( - y * 11.0 ) + 0.16 * exp( - y * 2.6 ) );
}
`;

/** For materials of things that stand on the ground. After the surface has been laid on, before the pall. */
export function patchContact(s: THREE.WebGLProgramParametersWithUniforms): void {
  if (!PAINTED) return;
  Object.assign(s.uniforms, soilUniforms);
  s.vertexShader = s.vertexShader.replace('void main() {', `${VERT_PARS}\nvoid main() {`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${VERT}`);
  s.fragmentShader = s.fragmentShader.replace('void main() {', `${FRAG_PARS}\nvoid main() {`).replace('// CONTACT', FRAG);
}
