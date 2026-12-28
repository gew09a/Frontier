import * as THREE from 'three';
import { giants } from '@frontier/shared';
import { HAZE_GLSL, worldUniforms } from '../../materials/index.ts';

/**
 * What tells how large she is: birds that are only a stroke before her leaves, and shreds of cloud that hang on her at half her height and hide nothing. Both are one call each, and move by
 * the world's clock in the shader alone.
 */
const DEEP_GLSL = /* glsl */`
void squeeze( float d ) { if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }`;
const dice = (n: number): number => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
export interface Life { readonly object: THREE.Group; update(day: number, sun: THREE.Color, air: THREE.Color, d: number): void; dispose(): void }
export function createLife(f: giants.Form): Life {
  const object = new THREE.Group(), v = f.giant.high / 320, base = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uLight: { value: new THREE.Color() }, uAir: { value: new THREE.Color() }, uShown: { value: 1 } }; object.name = 'giant-life';
  // ── Birds: two wings, four corners each, in loose companies ──
  const B = 34, wing = new THREE.InstancedBufferGeometry(), at = new Float32Array(B * 4), how = new Float32Array(B * 4);
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.42, 0, 0, -0.38, -1, 0, 0.05, -1.75, 0, -0.32, 1, 0, 0.05, 1.75, 0, -0.32], 3)); wing.setIndex([0, 2, 1, 1, 2, 3, 0, 1, 4, 1, 5, 4]); wing.instanceCount = B;
  for (let i = 0; i < B; i++) { const c = Math.floor(i / 7), r = (58 + 105 * dice(c * 3 + 1)) * v; at.set([r + 16 * dice(i), f.y + (96 + 200 * dice(c * 7 + 2)) * v + 14 * dice(i * 3), dice(c * 5) * 6.283 + dice(i * 7) * 0.5, (c % 2 ? 1 : -1) * (8 + 3 * dice(c)) / r], i * 4); how.set([5 + 3 * dice(i * 11), dice(i * 13) * 6.283, 0.75 + 0.5 * dice(c * 17), 6 + 9 * dice(i * 19)], i * 4); }
  wing.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); wing.setAttribute('aHow', new THREE.InstancedBufferAttribute(how, 4));
  const birds = new THREE.Mesh(wing, new THREE.ShaderMaterial({ name: 'giant-birds', uniforms: { ...base, uMid: { value: new THREE.Vector2(f.giant.x, f.giant.z) } }, side: THREE.DoubleSide, fog: false, vertexShader: /* glsl */`
attribute vec4 aAt, aHow; uniform float uTime; uniform vec2 uMid; varying vec3 vWay; varying float vUp;
${DEEP_GLSL}
void main() {
  // Round and round, now nearer and now further, a few beats and then a long glide.
  float a = aAt.z + uTime * aAt.w, r = aAt.x + sin( a * 2.0 + aHow.y ) * aHow.w, y = aAt.y + sin( a * 3.0 + aHow.y * 2.0 ) * aHow.w * 0.5, beat = sin( uTime * aHow.x + aHow.y ) * smoothstep( - 0.2, 0.5, sin( uTime * 0.6 + aHow.y * 3.0 ) );
  vec3 along = vec3( cos( a ), 0.0, - sin( a ) ) * sign( aAt.w ), out_ = vec3( sin( a ), 0.0, cos( a ) ); float s = aHow.z * 1.25, flap = abs( position.x ) * ( 0.18 + 0.62 * beat );
  vec3 side = normalize( out_ + vec3( 0.0, - 0.35, 0.0 ) ), p = vec3( uMid.x, y, uMid.y ) + out_ * r + ( side * position.x + along * position.z + vec3( 0.0, flap, 0.0 ) ) * s;
  vWay = p - cameraPosition; vUp = 0.72 + 0.28 * beat; vec4 mv = viewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z );
}`, fragmentShader: /* glsl */`
varying vec3 vWay; varying float vUp; uniform vec3 uLight, uAir;
${HAZE_GLSL}
void main() { gl_FragColor = vec4( uLight * vUp, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb = mix( gl_FragColor.rgb, uAir, hazeOf( vWay, cameraPosition.y ) ); }` }));
  // ── Shreds of cloud ──
  const W = 11, quad = new THREE.InstancedBufferGeometry(), spot = new Float32Array(W * 4), form = new Float32Array(W * 4);
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); quad.instanceCount = W;
  for (let i = 0; i < W; i++) { const a = i * 2.4 + dice(i), r = mix3(36, 132, dice(i * 3 + 1)) * v, long = mix3(44, 96, dice(i * 5)) * v; spot.set([r, f.y + mix3(112, 236, dice(i * 7 + 2)) * v, a, 0.0016 + 0.0022 * dice(i * 9)], i * 4); form.set([long, long * (0.13 + 0.09 * dice(i * 11)), dice(i * 13) * 50, 0.40 + 0.35 * dice(i * 17)], i * 4); }
  quad.setAttribute('aSpot', new THREE.InstancedBufferAttribute(spot, 4)); quad.setAttribute('aForm', new THREE.InstancedBufferAttribute(form, 4));
  const shreds = new THREE.Mesh(quad, new THREE.ShaderMaterial({ name: 'giant-shreds', uniforms: { ...base, uMid: { value: new THREE.Vector2(f.giant.x, f.giant.z) } }, transparent: true, depthWrite: false, fog: false, vertexShader: /* glsl */`
attribute vec4 aSpot, aForm; uniform float uTime; uniform vec2 uMid; varying vec2 vP; varying vec3 vWay; varying float vSeed, vA;
${DEEP_GLSL}
void main() {
  float a = aSpot.z + uTime * aSpot.w; vec3 c = vec3( uMid.x + sin( a ) * aSpot.x, aSpot.y, uMid.y + cos( a ) * aSpot.x ), way = cameraPosition - c; float d = length( way ); vec3 side = normalize( vec3( way.z, 0.0, - way.x ) + 1e-4 );
  // From below one looks along them: they grow thin and go.
  float flat_ = abs( way.y ) / d; vA = aForm.w * smoothstep( 60.0, 190.0, d ) * ( 1.0 - smoothstep( 0.45, 0.8, flat_ ) );
  vec3 p = c + side * position.x * aForm.x + vec3( 0.0, position.y * aForm.y, 0.0 ); vP = position.xy; vSeed = aForm.z; vWay = p - cameraPosition; vec4 mv = viewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z );
}`, fragmentShader: /* glsl */`
varying vec2 vP; varying vec3 vWay; varying float vSeed, vA; uniform float uTime, uShown; uniform vec3 uLight, uAir;
${HAZE_GLSL}
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
void main() {
  vec2 p = vP * vec2( 3.4, 1.5 ) + vSeed; p.x += uTime * 0.012; float n = n2( p ) * 0.6 + n2( p * 2.3 + 7.0 ) * 0.28 + n2( p * 5.1 + 3.0 ) * 0.12, body = ( 1.0 - vP.x * vP.x ) * ( 1.0 - vP.y * vP.y );
  float a = smoothstep( 0.30, 0.78, body * 0.72 + ( n - 0.5 ) * 0.9 ) * vA * uShown; if ( a < 0.006 ) discard;
  gl_FragColor = vec4( uLight * ( 0.86 + 0.14 * vP.y ), 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor = vec4( mix( gl_FragColor.rgb, uAir, hazeOf( vWay, cameraPosition.y ) ), a ); }` }));
  birds.frustumCulled = shreds.frustumCulled = false; shreds.renderOrder = 3.9; object.add(birds, shreds);
  const night = new THREE.Color('#3a4a70');
  return {
    object,
    update(day, sun, air, d) { base.uLight.value.copy(sun).lerp(night, 1 - day).multiplyScalar(0.55 + 0.45 * day); base.uAir.value.copy(air).convertLinearToSRGB(); birds.visible = day > 0.15 && d < 1500; shreds.visible = d < 4200; },
    dispose() { object.removeFromParent(); wing.dispose(); quad.dispose(); (birds.material as THREE.Material).dispose(); (shreds.material as THREE.Material).dispose(); },
  };
}
const mix3 = (a: number, b: number, t: number): number => a + (b - a) * t;
