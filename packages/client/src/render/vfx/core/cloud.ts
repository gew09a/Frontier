import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { COMMON_VERT, LEGS, OUTPUT, effectUniforms } from './glsl.ts';
import { RAMP_STEPS } from './ramps.ts';

/**
 * Dust, smoke, spray and gas: the one soft shape among the solids. Still opaque and still writing
 * depth, so clouds need no sorting and never pop when their order changes. What makes them soft is
 * a rounded shade instead of facets, a lumpy body, and a rim that thins out into noise, further the
 * older they get. Half-covered pixels are left to the multisampling of the picture they are drawn in.
 */
const NOISE_SIZE = 64;
/** Three octaves of tiling value noise, stretched to use the whole range. */
function noiseTexture(): THREE.DataTexture {
  const rng = mulberry32(0xc10d), n = NOISE_SIZE, sum = new Float32Array(n * n);
  for (const [cells, amp] of [[8, 1], [16, 0.55], [32, 0.3]] as const) {
    const grid = Float32Array.from({ length: cells * cells }, () => rng()), at = (x: number, y: number): number => grid[(y % cells) * cells + (x % cells)]!;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x / n) * cells, v = (y / n) * cells, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g);
      sum[y * n + x] = sum[y * n + x]! + amp * ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t);
    }
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const tex = new THREE.DataTexture(Uint8Array.from(sum, (v) => ((v - lo) / (hi - lo)) * 255), n, n, THREE.RedFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const VERT = /* glsl */`
attribute vec4 iPos;
attribute vec4 iQuat;
attribute vec4 iSize;
attribute vec2 iLook;
varying vec3 vN;
varying vec3 vEye;
varying vec3 vAt;
flat varying vec3 vLit;
flat varying vec3 vMid;
flat varying vec3 vShade;
flat varying vec2 vLook;
flat varying float vThin;
#include <fog_pars_vertex>
${COMMON_VERT}
${LEGS}
/** Between two tones instead of on one: facets need steps, a round shade does not. */
vec3 rampSoft( float id, float stage ) {
  float s = clamp( stage, 0.0, ${(RAMP_STEPS - 1).toFixed(1)} ), i = min( floor( s ), ${(RAMP_STEPS - 2).toFixed(1)} );
  int o = int( id + 0.5 ) * ${RAMP_STEPS} + int( i );
  return mix( uRamp[ o ], uRamp[ o + 1 ], s - i );
}
void main() {
  float size = max( iSize.x, max( iSize.y, iSize.z ) ), keep = clearOfLegs( iPos.xyz, size );
  // Never two the same, never a ball. The rim is mostly air, so the body is drawn a little wider.
  float lump = 1.2 + 0.08 * sin( position.x * 7.0 + iQuat.x * 9.0 + position.y * 4.0 ) + 0.06 * sin( position.z * 9.0 - position.y * 6.0 + iQuat.y * 9.0 );
  vec3 p = qrot( iQuat, position * lump * iSize.xyz * keep ) + iPos.xyz;
  vN = qrot( iQuat, normal / max( iSize.xyz, vec3( 1e-3 ) ) );
  vEye = cameraPosition - p;
  // Every cloud looks at another corner of the noise, and drifts through it while it lives.
  vAt = position + iQuat.zxy * 0.7;
  // A cloud is mostly holes; a drop the size of a thumb is not.
  vThin = smoothstep( 0.07, 0.3, size );
  vLit = rampSoft( iPos.w, iSize.w - 0.55 );
  vMid = rampSoft( iPos.w, iSize.w + 0.25 );
  vShade = rampSoft( iPos.w, iSize.w + 1.9 );
  vLook = iLook;
  vec4 mvPosition = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
uniform vec3 uSun;
uniform sampler2D uNoise;
varying vec3 vN;
varying vec3 vEye;
varying vec3 vAt;
flat varying vec3 vLit;
flat varying vec3 vMid;
flat varying vec3 vShade;
flat varying vec2 vLook;
flat varying float vThin;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec3 n = normalize( vN );
  float face = dot( n, normalize( vEye ) ), wear = vLook.y;
  // Sheared slices of a flat noise are continuous all round the body and cost one fetch each.
  vec2 at = vAt.xy * 0.34 + vAt.z * vec2( 0.19, 0.26 ) + wear * vec2( 0.05, -0.09 );
  float grain = texture2D( uNoise, at ).r, fine = texture2D( uNoise, at * 2.3 + 0.41 ).r, smoke = mix( grain, fine, 0.38 );
  // Thick in the middle, thin at the rim, like the way through a ball of smoke. Age wears both down.
  float thick = ( face - 0.17 ) * 1.56 - mix( 0.25, 0.92, vThin ) * smoke - wear * wear * mix( 0.2, 0.75, vThin );
  // Whatever the noise says, the outline of the mesh itself must never show.
  thick = min( thick, ( face - mix( 0.0, 0.3, vThin ) ) * 1.3 );
  float stipple = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
  float cover = thick * mix( 7.0, 2.7, vThin ) + ( stipple - 0.5 ) * 0.22;
  if ( cover < 0.12 ) discard;
  float sun = smoothstep( -0.6, 0.9, dot( n, uSun ) ), hot = smoothstep( 0.2, 0.95, face );
  float light = mix( sun, hot, vLook.x ) + ( smoke - 0.5 ) * 0.75 * vThin;
  // Heavy underneath: that is what gives a cloud a body.
  light -= 0.42 * smoothstep( 0.35, -0.7, n.y ) * ( 1.0 - 0.6 * vLook.x );
  vec3 col = light > 0.5 ? mix( vMid, vLit, min( 1.0, light * 2.0 - 1.0 ) ) : mix( vShade, vMid, max( 0.0, light * 2.0 ) );
  gl_FragColor = vec4( col * ( 1.0 + 0.10 * vLook.x ), 1.0 );
  ${OUTPUT}
  gl_FragColor.a = min( 1.0, cover );
}`;

export function cloudMaterial(): { material: THREE.ShaderMaterial; dispose(): void } {
  const noise = noiseTexture();
  const material = new THREE.ShaderMaterial({ name: 'vfx-cloud', vertexShader: VERT, fragmentShader: FRAG, uniforms: effectUniforms({ uNoise: { value: noise } }), fog: true, alphaToCoverage: true });
  return { material, dispose() { material.dispose(); noise.dispose(); } };
}
