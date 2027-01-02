import * as THREE from 'three';
import { lightUniforms } from '../../env/continent/light.ts';
import { worldUniforms } from '../../materials/index.ts';

/** Leaves that come down all the time, wherever one stands in the vale: one draw, and the card moves them. They live in a box that goes with the lens; whoever walks does not take them along. */
const N = 420, BOX = [64, 26, 64] as const;
export const AUTUMN = ['vec3( 0.50, 0.075, 0.022 )', 'vec3( 0.68, 0.24, 0.03 )', 'vec3( 0.78, 0.46, 0.06 )'] as const;
export function createDrifting(of: readonly [string, string, string] = AUTUMN, much = N): { object: THREE.Mesh; update(dt: number, on: boolean): void; dispose(): void } {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0.62, -0.1, 0.12, -0.62, -0.1, 0.12, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); const seed = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) { const s = Math.sin(i * 78.233 + 3.1) * 43758.5453; seed[i] = s - Math.floor(s); } g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = Math.min(N, much);
  const u = { uTime: worldUniforms.uTime, uWind: worldUniforms.uWind, uSunCol: lightUniforms.uSunCol, uSunDir: lightUniforms.uSunDir, uSkyLow: lightUniforms.uSkyLow, uNight: lightUniforms.uNight, uMuch: { value: 0 } }, m = new THREE.ShaderMaterial({ name: 'drifting-leaves', uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 iSeed; uniform float uTime, uMuch; uniform vec3 uWind, uSunDir; varying vec3 vC; varying float vLit;
void main() {
  vec3 box = vec3( ${BOX.map((v) => v.toFixed(1)).join(', ')} ), p = iSeed.xyz * box; float t = uTime + iSeed.w * 90.0, slow = 0.7 + 0.8 * iSeed.w;
  p += vec3( uWind.x * 2.1 * t, - slow * t, uWind.y * 2.1 * t ) + vec3( sin( t * 0.9 + iSeed.x * 20.0 ), 0.35 * sin( t * 1.7 ), cos( t * 0.8 + iSeed.z * 20.0 ) ) * 1.3;
  p = mod( p - cameraPosition + box * vec3( 0.5, 0.42, 0.5 ), box ) - box * vec3( 0.5, 0.42, 0.5 );
  float a = t * ( 1.3 + iSeed.y ), b = t * 0.9 + iSeed.x * 6.0, size = ( 0.055 + 0.07 * iSeed.z ) * step( iSeed.w, uMuch ) * smoothstep( 0.9, 2.4, length( p ) ); vec3 q = position * size;
  q.yz = mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * q.yz; q.xz = mat2( cos( b ), sin( b ), - sin( b ), cos( b ) ) * q.xz; vec3 n = vec3( sin( b ) * cos( a ), sin( a ), cos( b ) * cos( a ) ); vLit = 0.35 + 0.65 * abs( dot( n, uSunDir ) );
  vC = iSeed.y < 0.34 ? ${of[0]} : iSeed.y < 0.7 ? ${of[1]} : ${of[2]}; gl_Position = projectionMatrix * viewMatrix * vec4( cameraPosition + p + q, 1.0 );
}`, fragmentShader: /* glsl */`varying vec3 vC; varying float vLit; uniform vec3 uSunCol, uSkyLow; uniform float uNight; void main() { gl_FragColor = vec4( vC * ( uSunCol * vLit * 1.25 + uSkyLow * 0.45 ) * mix( 1.0, 0.14, uNight ), 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const object = new THREE.Mesh(g, m); object.name = 'drifting leaves'; object.frustumCulled = false; object.visible = false;
  return { object, update(dt, on) { u.uMuch.value = Math.min(1, Math.max(0, u.uMuch.value + (on ? dt : -dt) / 5)); object.visible = u.uMuch.value > 0.01; }, dispose() { g.dispose(); m.dispose(); } };
}
