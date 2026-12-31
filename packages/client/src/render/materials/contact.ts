import * as THREE from 'three';
import { MODELS } from './kitPage.ts';
import { PAINTED } from './look.ts';
import { usedTone } from './used.ts';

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
/** The colour of the ground round the player, and how much whoever can be fought is told from it (toon.ts): a brown boar on brown earth has to be found. */
export const aroundUniforms = { uAround: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0) } };
/** Call every frame, with where he stands. It turns slowly: nobody changes colour by crossing a path. */
export function feelGround(x: number, z: number, dt: number): void {
  const t = soilUniforms.uSoilC.value as THREE.DataTexture | null, u = aroundUniforms.uAround.value, at = soilUniforms.uSoilAt.value, { uSoil } = soilUniforms;
  if (!t || uSoil.value.z === 0 || !(t.image?.data instanceof Uint8Array || t.image?.data instanceof Float32Array)) { u.w = 0; return; }
  const { data, width, height } = t.image as unknown as { data: Uint8Array | Float32Array; width: number; height: number }, one = data instanceof Uint8Array ? 1 / 255 : 1, sum = [0, 0, 0];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.785, r = i === 8 ? 0 : i % 2 ? 9 : 18, px = Math.round((x + Math.sin(a) * r - at.x) * at.z * (width - 1)), pz = Math.round((z + Math.cos(a) * r - at.y) * at.w * (height - 1)), o = (Math.min(height - 1, Math.max(0, pz)) * width + Math.min(width - 1, Math.max(0, px))) * 4;
    for (let c = 0; c < 3; c++) { const v = data[o + c]! * one; sum[c]! += (uSoil.value.y || t.colorSpace === THREE.SRGBColorSpace ? v * v : v) / 9; }
  }
  // As it looks in this zone, not as it was painted.
  const [r, g, b] = usedTone(sum[0]!, sum[1]!, sum[2]!), k = u.w ? 1 - Math.exp(-dt * 0.8) : 1; u.set(u.x + (r - u.x) * k, u.y + (g - u.y) * k, u.z + (b - u.z) * k, 1);
}
export function noSoil(): void { aroundUniforms.uAround.value.w = 0; soilUniforms.uSoil.value.z = 0; soilUniforms.uSoilH.value = soilUniforms.uSoilC.value = null; }

/** The room the player is in (env/showers.ts): no rain falls there, and no grass climbs up the legs of its tables. */
export const roofUniforms = { /** Middle, half width and half depth; nothing: no roof. */ uRoof: { value: new THREE.Vector4() }, /** Cosine and sine of its turn; between which heights it is dry. */ uRoofAt: { value: new THREE.Vector4(1, 0, 0, 0) } };

const VERT_PARS = /* glsl */`
uniform highp sampler2D uSoilH;
uniform vec4 uSoilAt, uSoil, uRoof, uRoofAt;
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
  vec2 q = ( at.xz - uSoilAt.xy ) * uSoilAt.zw, in_ = at.xz - uRoof.xy; in_ = vec2( in_.x * uRoofAt.x - in_.y * uRoofAt.y, in_.x * uRoofAt.y + in_.y * uRoofAt.x );
  if ( uRoof.z > 0.0 && abs( in_.x ) < uRoof.z - 0.25 && abs( in_.y ) < uRoof.w - 0.25 && at.y > uRoofAt.z && at.y < uRoofAt.w ) q.x = -1.0;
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
  diffuseColor.rgb = mix( diffuseColor.rgb, dirt * 0.60, up * ${MODELS ? '( kitBump.z > 0.5 ? 0.34 : 0.72 )' : '0.72'} );
  diffuseColor.rgb *= 1.0 - seen * mix( 0.12, 1.0, stands ) * ( 0.34 * exp( - y * 11.0 ) + 0.16 * exp( - y * 2.6 ) );
}
`;

/** For materials of things that stand on the ground. After the surface has been laid on, before the pall. */
export function patchContact(s: THREE.WebGLProgramParametersWithUniforms): void {
  if (!PAINTED) return;
  Object.assign(s.uniforms, soilUniforms, roofUniforms);
  s.vertexShader = s.vertexShader.replace('void main() {', `${VERT_PARS}\nvoid main() {`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${VERT}`);
  s.fragmentShader = s.fragmentShader.replace('void main() {', `${FRAG_PARS}\nvoid main() {`).replace('// CONTACT', FRAG);
}
