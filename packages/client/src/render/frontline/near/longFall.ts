import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { lightUniforms } from '../../env/continent/light.ts';
import { worldUniforms } from '../../materials/index.ts';

/**
 * A fall four hundred metres high, seen from everywhere in its country. What the land does for the falls of its rivers (env/continent/falls.ts) lies on the rock and ends nine hundred metres off; this one leaves the edge, comes down free in two veils that
 * tear into comets, and stands in its own mist. Its light is that of the hour: white at noon, gold in the evening.
 */
export interface FallPlace { readonly x: number; readonly z: number; /** Out of the wall, one metre long. */ readonly out: readonly [number, number]; readonly pool: number; readonly half: number }
const FAR = /* glsl */`float depth = - ( viewMatrix * vec4( p, 1.0 ) ).z; if ( depth > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( depth / 300.0 ) / 4.1 ) ); }`;
const NOISE = /* glsl */`float h2( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
uniform vec3 uSunCol, uSkyLow, uSkyHigh; uniform float uNight;
vec3 litBy( float sun ) { return ( uSunCol * ( 0.62 + 0.42 * sun ) + uSkyHigh * 0.16 + uSkyLow * 0.24 ) * mix( 1.0, 0.20, uNight ); }`;
const VEIL_V = /* glsl */`attribute vec3 aFall; varying vec3 vFall; varying float vD; void main() { vec3 p = position; vFall = aFall; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); vD = length( p - cameraPosition ); ${FAR} }`;
const VEIL_F = /* glsl */`varying vec3 vFall; varying float vD; uniform float uTime, uHigh; ${NOISE}
void main() {
  // vFall: across in metres, down in metres, which veil.
  float t = uTime, x = vFall.x, y = vFall.y, s = vFall.z * 31.7, k = y / uHigh, half_ = mix( 21.0, 52.0, pow( k, 0.75 ) ) * ( vFall.z > 0.5 ? 1.0 : 0.66 ), coarse = smoothstep( 500.0, 2200.0, vD );
  float sway = ( n2( vec2( y / 90.0 - t * 0.16, s ) ) - 0.5 ) * 9.0 * k, u = ( x - sway ) / half_;
  float comets = n2( vec2( x / 3.4 + s, ( y - t * 27.0 ) / 46.0 ) ), strands = n2( vec2( x / 0.95 + s * 2.0, ( y - t * 36.0 ) / 24.0 ) ), big = n2( vec2( x / 8.0 + s, ( y - t * 19.0 ) / 85.0 ) );
  float body = mix( 0.40 * comets + 0.28 * strands + 0.42 * big, 0.62 * big + 0.46 * comets, coarse ), rim = 1.0 - smoothstep( 0.42, 1.0, abs( u ) + ( body - 0.5 ) * 0.55 );
  float a = rim * smoothstep( 0.16, 0.58, body + 0.36 * ( 1.0 - k ) + 0.26 * ( 1.0 - abs( u ) ) + 0.18 * coarse ) * smoothstep( 0.0, 0.012, k ) * mix( 1.0, 0.72, k ); a *= vFall.z > 0.5 ? 0.66 : 0.96;
  vec3 c = litBy( body ) * mix( vec3( 0.70, 0.79, 0.88 ), vec3( 1.06 ), smoothstep( 0.22, 0.70, body ) );
  c = mix( c, uSkyLow, ( 1.0 - exp( - vD / 7800.0 ) ) * 0.75 ); gl_FragColor = vec4( c, clamp( a, 0.0, 1.0 ) );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const MIST_V = /* glsl */`attribute vec3 iAt; attribute vec4 iHow; uniform float uTime; varying vec2 vP; varying vec3 vM; void main() {
  float k = fract( iHow.y + uTime / iHow.z ), size = iHow.x * ( 0.55 + 0.95 * k ); vec3 p = iAt; p.y += iHow.w * k; p.xz += vec2( 0.5, 0.86 ) * 26.0 * k * sign( iHow.w ); vP = position.xy; vM = vec3( iHow.y, smoothstep( 0.0, 0.22, k ) * pow( 1.0 - k, 1.25 ), length( p - cameraPosition ) );
  vec4 mv = viewMatrix * vec4( p, 1.0 ); mv.xy += position.xy * size * vec2( 1.25, 1.0 ); gl_Position = projectionMatrix * mv; ${FAR} }`;
const MIST_F = /* glsl */`varying vec2 vP; varying vec3 vM; uniform float uTime; ${NOISE}
void main() { float r = length( vP ); if ( r > 1.0 ) discard; float n = n2( vP * 1.9 + vM.x * 53.0 + uTime * 0.05 ) * 0.65 + n2( vP * 4.3 + vM.x * 17.0 - uTime * 0.04 ) * 0.35; float a = smoothstep( 1.0, 0.25, r + ( n - 0.5 ) * 0.7 ) * vM.y * 0.36 * smoothstep( 12.0, 70.0, vM.z ); gl_FragColor = vec4( mix( litBy( n ), uSkyLow, ( 1.0 - exp( - vM.z / 7800.0 ) ) * 0.75 ), a );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function createLongFall(f: FallPlace): { object: THREE.Group; dispose(): void } {
  const object = new THREE.Group(); object.name = 'the long fall'; const [dx, dz] = f.out, sx = dz, sz = -dx, high = (m: number, u = 0): number => contHeight(f.x + dx * m + sx * u, f.z + dz * m + sz * u);
  // Where the edge is, and how far out of it the rock still stands at each height.
  let lip = -30; for (let m = -30; m < 90; m += 1) if (high(m) > f.pool + 250 && high(m + 3) < high(m) - 6) { lip = m; break; } const top = high(lip - 2) + 1.2, H = top - f.pool; const clear = (y: number): number => { let o = 0; for (const u of [-10, 0, 9, 18]) for (let m = lip; m < lip + 110; m += 2) if (high(m, u) > y - 1) o = Math.max(o, m + 2 - lip); return o; };
  const smooth = (v: number): number => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
  const ROWS = 54, COLS = 8, pos: number[] = [], fall: number[] = [], index: number[] = []; let rock_ = 0;
  for (const veil of [1, 0]) { const from = pos.length / 3; rock_ = 0; for (let j = 0; j <= ROWS; j++) { const k = (j / ROWS) ** 1.15, y = top - H * k; rock_ = Math.max(rock_, clear(y)); const out = lip + smooth(k / 0.012) * Math.max(rock_ + 3.5 - veil * 0.8, 1 + 9 * Math.sqrt(k)) + (veil ? 0 : 2.2 * k), half = (24 + 42 * k) * (veil ? 1 : 0.8); for (let i = 0; i <= COLS; i++) { const u = (i / COLS * 2 - 1) * half; pos.push(f.x + dx * (out - 0.008 * u * u / 4 * (1 - k)) + sx * u, y, f.z + dz * (out - 0.008 * u * u / 4 * (1 - k)) + sz * u); fall.push(u, H * k, veil); if (i && j) { const q = from + j * (COLS + 1) + i; index.push(q - COLS - 2, q - COLS - 1, q, q - COLS - 2, q, q - 1); } } } }
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sheet.setAttribute('aFall', new THREE.Float32BufferAttribute(fall, 3)); sheet.setIndex(index); sheet.computeBoundingSphere();
  const light = { uTime: worldUniforms.uTime, uSunCol: lightUniforms.uSunCol, uSkyLow: lightUniforms.uSkyLow, uSkyHigh: lightUniforms.uSkyHigh, uNight: lightUniforms.uNight }, water = new THREE.ShaderMaterial({ name: 'long-fall', uniforms: { ...light, uHigh: { value: H } }, vertexShader: VEIL_V, fragmentShader: VEIL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const quads = new THREE.InstancedBufferGeometry(); quads.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); quads.setIndex([0, 1, 2, 2, 1, 3]); const at: number[] = [], how: number[] = [], foot = lip + rock_ + 8, N = 34, rnd = (q: number): number => { const s = Math.sin(q * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < N; i++) { const low = i < 24, u = (rnd(i) - 0.5) * (low ? 130 : 44), o = foot + (low ? rnd(i + 50) * 62 - 8 : -4), y = low ? f.pool + 2 + rnd(i + 90) * 10 : f.pool + H * (0.10 + 0.5 * rnd(i + 90)); at.push(f.x + dx * o + sx * u, y, f.z + dz * o + sz * u); how.push(low ? 26 + 26 * rnd(i + 20) : 15 + 12 * rnd(i + 20), rnd(i + 70), low ? 17 + 12 * rnd(i + 33) : 9 + 5 * rnd(i + 33), low ? 46 + 60 * rnd(i + 44) : -(40 + 40 * rnd(i + 44))); }
  quads.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3)); quads.setAttribute('iHow', new THREE.InstancedBufferAttribute(new Float32Array(how), 4)); quads.instanceCount = N; quads.boundingSphere = new THREE.Sphere(new THREE.Vector3(f.x + dx * foot, f.pool + H * 0.3, f.z + dz * foot), 260);
  const mist = new THREE.ShaderMaterial({ name: 'long-fall-mist', uniforms: light, vertexShader: MIST_V, fragmentShader: MIST_F, transparent: true, depthWrite: false }), a = new THREE.Mesh(sheet, water), b = new THREE.Mesh(quads, mist); a.renderOrder = 6; b.renderOrder = 7; for (const m of [a, b]) m.matrixAutoUpdate = false; object.add(a, b);
  return { object, dispose() { sheet.dispose(); quads.dispose(); water.dispose(); mist.dispose(); } };
}
