import * as THREE from 'three';
import { held } from '@frontier/shared/frontline';
import { dice } from '../../../env/giants/skin.ts';
import { HAZE_GLSL, worldUniforms } from '../../../materials/index.ts';
import { lightUniforms } from '../../../env/continent/light.ts';

/** Smoke over the fires of the Vhar: grey columns that lean with the wind and come apart under the crowns. One call for all of them; seen from far off, and hardly there for whoever stands beside the fire. */
const PUFFS = 9;
export function createSmoke(): { readonly mesh: THREE.Mesh; dispose(): void } {
  const list = held.SMOKE, n = list.length * PUFFS, g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), how = new Float32Array(n * 3); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  list.forEach(([x, y, z, high], i) => { for (let k = 0; k < PUFFS; k++) { at.set([x, y, z, high], (i * PUFFS + k) * 4); how.set([(k + dice(i * 7 + k) * 0.6) / PUFFS, dice(i * 13 + k * 3) * 30, dice(i * 3 + k * 5)], (i * PUFFS + k) * 3); } });
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(how, 3));
  const u = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uSunCol: lightUniforms.uSunCol, uSkyLow: lightUniforms.uSkyLow, uNight: lightUniforms.uNight, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };
  const m = new THREE.ShaderMaterial({ name: 'forest-smoke', uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, vertexShader: /* glsl */`
attribute vec4 aAt; attribute vec3 aHow; uniform float uTime; varying vec4 vP; varying vec3 vWay;
void main() {
  float t = fract( aHow.x + uTime * 0.021 ), h = aAt.w * t, r = aAt.w * ( 0.045 + 0.15 * t ); vec3 c = aAt.xyz + vec3( 0.0, 2.0 + h, 0.0 ) + vec3( 0.5, 0.0, 0.28 ) * h * t * 0.9 + vec3( sin( t * 7.0 + aHow.y ), 0.0, cos( t * 6.0 + aHow.y ) ) * r * 0.35;
  vec3 way = c - cameraPosition, side = normalize( vec3( - way.z, 0.0, way.x ) + 1e-4 ), up = normalize( cross( side, way ) ); float far = length( way ), a = aHow.y + uTime * 0.05 * ( aHow.z - 0.5 ), s = sin( a ), k = cos( a ); vec2 q = vec2( position.x * k - position.y * s, position.x * s + position.y * k );
  c += ( side * q.x + up * q.y ) * r; vP = vec4( position.xy, smoothstep( 0.0, 0.10, t ) * smoothstep( 1.0, 0.45, t ) * smoothstep( r * 0.8, r * 3.0, far ), aHow.y ); vWay = c - cameraPosition; vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv;
  if ( - mv.z > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( - mv.z / 300.0 ) / 4.1 ) ); } if ( far > 1500.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
}`, fragmentShader: /* glsl */`
varying vec4 vP; varying vec3 vWay; uniform vec3 uSunCol, uSkyLow, fogColor; uniform float uNight; ${HAZE_GLSL}
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
void main() { float d = length( vP.xy ), n = n2( vP.xy * 1.7 + vP.w ) * 0.6 + n2( vP.xy * 4.1 + vP.w * 2.0 ) * 0.4, a = smoothstep( 1.0, 0.25, d + 0.35 * ( n - 0.5 ) ) * vP.z * 0.42; if ( a < 0.005 ) discard;
  vec3 c = ( uSunCol * 0.085 + uSkyLow * 0.17 ) * ( 0.62 + 0.6 * n + 0.25 * vP.y ) * ( 1.0 - 0.7 * uNight ); gl_FragColor = vec4( mix( c, hazeColour( fogColor, vWay ), hazeOf( vWay, cameraPosition.y ) ), a );
#include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'smoke of the forest'; mesh.frustumCulled = false; mesh.renderOrder = 4.3; return { mesh, dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); } };
}
