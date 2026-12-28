import * as THREE from 'three';
import { HAZE_GLSL, worldUniforms } from '../../../materials/index.ts';
import { dice } from './dice.ts';
import { NOISE2, riverUniforms } from './river.ts';

/** Water that comes down a long way: a rope at the top, rags at the foot, and a cloud where it lands. Two calls, near or far. Colours as they appear on the screen. */
export interface FallPlan { x: number; z: number; /** From where to where. */ top: number; foot: number; /** Half as thick as this where it begins. */ r: number; pale: string; dark: string; /** What lights it from below, and how high that reaches, metres. */ glow: string; reach: number }
const VERT = /* glsl */`
uniform float uTime, uHigh, uFull;
attribute float aShell;
varying vec2 vRound;
varying vec3 vAt;
varying float vShell, vFace;
${NOISE2}
void main() {
  float down = 1.0 - position.y; vRound = vec2( atan( position.x, position.z ) / 6.2832 + 0.5, down ); vShell = aShell;
  float wild = rNoise( vec2( vRound.x * 7.0 + aShell * 3.0, down * 6.0 - uTime * 1.7 ) ) - 0.5, r = ( 1.0 + 0.55 * down * down + aShell * ( 0.10 + 0.30 * down ) + wild * ( 0.10 + 0.75 * down ) ) * mix( 0.45, 1.0, uFull );
  vec3 p = vec3( position.x * r + sin( down * 3.0 + uTime * 0.3 ) * 0.4 * down, position.y * uHigh, position.z * r ); vec4 w = modelMatrix * vec4( p, 1.0 ); vAt = w.xyz;
  vFace = abs( dot( normalize( vec3( position.x, 0.0, position.z ) ), normalize( ( cameraPosition - w.xyz ) * vec3( 1.0, 0.0, 1.0 ) + 1e-4 ) ) );
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */`
varying vec2 vRound;
varying vec3 vAt;
varying float vShell, vFace;
uniform float uTime, uFull, uReach, uFoot;
uniform vec3 uPale, uDark, uGlow, uFog;
${NOISE2}
${HAZE_GLSL}
void main() {
  // Threads drawn out by the fall, thick ones and fine ones. They are as long at the seam as anywhere: the round is a whole number of them.
  float down = vRound.y, run = sqrt( down + 0.02 ) * 9.0 - uTime * ( 1.25 + 0.2 * vShell ), a = vRound.x * 6.2832;
  vec2 round = vec2( cos( a ), sin( a ) ) * 4.2;
  float s = rNoise( round + vec2( vShell * 5.0, run ) + vec2( 0.0, sin( down * 7.0 + vShell ) * 0.4 ) ) * 0.55 + rNoise( round * 2.9 + vec2( 7.0, run * 1.7 ) ) * 0.45, need = mix( 0.66, 0.22 + 0.19 * vShell + 0.10 * down, uFull ), there = smoothstep( need, need + 0.20, s ) * smoothstep( 0.0, 0.30, vFace + 0.10 );
  if ( there < 0.02 ) discard;
  float low = clamp( 1.0 - ( vAt.y - uFoot ) / uReach, 0.0, 1.0 ), thick = smoothstep( need, 1.0, s );
  vec3 c = mix( uDark, uPale, 0.25 + 0.75 * thick ) * mix( 1.0, 0.82, down ) + uGlow * low * low * ( 0.35 + 0.65 * s ), way = vAt - cameraPosition;
  // Whoever stands under it sees out through it, and not a white sheet.
  gl_FragColor = vec4( mix( c, hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) * 0.5 ), there * mix( 0.97, 0.5, step( 0.5, vShell ) ) * mix( 0.07, 1.0, smoothstep( 2.5, 9.0, length( way ) ) ) );
}`;
const SPRAY_VERT = /* glsl */`
attribute vec4 aAt;
uniform float uTime, uFull;
varying vec2 vUv;
varying float vA, vHigh;
varying vec3 vAt;
void main() {
  float t = fract( uTime * ( 0.10 + 0.07 * aAt.w ) + aAt.w * 7.0 ), size = ( 2.2 + 4.5 * t ) * mix( 0.5, 1.0, uFull ); vUv = uv * 2.0 - 1.0; vHigh = aAt.y * t * ( 1.4 - t );
  vAt = ( modelMatrix * vec4( aAt.x * ( 0.5 + 1.3 * t ), 0.4 + vHigh, aAt.z * ( 0.5 + 1.3 * t ), 1.0 ) ).xyz; vA = smoothstep( 0.0, 0.18, t ) * ( 1.0 - t ) * mix( 0.35, 1.0, uFull );
  vec4 v = viewMatrix * vec4( vAt, 1.0 ); v.xy += position.xy * size; gl_Position = projectionMatrix * v;
}`;
const SPRAY_FRAG = /* glsl */`
varying vec2 vUv;
varying float vA, vHigh;
varying vec3 vAt;
uniform vec3 uPale, uGlow, uFog;
${HAZE_GLSL}
void main() { float a = smoothstep( 1.0, 0.1, length( vUv ) ) * vA * 0.26; vec3 way = vAt - cameraPosition; a *= smoothstep( 1.5, 7.0, length( way ) ); if ( a < 0.004 ) discard; gl_FragColor = vec4( mix( uPale * 0.72 + uGlow * exp( - vHigh * 0.2 ), hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) * 0.5 ), a ); }`;
const seen = (hex: string): THREE.Color => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
export interface FallView { readonly object: THREE.Group; /** 1 all of it, 0 a few threads. */ full: number; update(fog: THREE.Color): void; dispose(): void }
export function createFall(p: FallPlan): FallView {
  const object = new THREE.Group(), high = p.top - p.foot, pos: number[] = [], shell: number[] = [], idx: number[] = [], N = 30, M = 26, SPRAY = 46;
  for (const [s, k] of [[0, 0.72], [1, 1]] as const) { const base = pos.length / 3; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; pos.push(Math.sin(a) * p.r * k, 1 - j / M, Math.cos(a) * p.r * k); shell.push(s); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = base + j * (N + 1) + i; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aShell', new THREE.Float32BufferAttribute(shell, 1)); geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, high / 2, 0), high * 0.62);
  const u = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, ...riverUniforms, uFog: { value: new THREE.Color() }, uHigh: { value: high }, uFull: { value: 1 }, uReach: { value: p.reach }, uFoot: { value: p.foot }, uPale: { value: seen(p.pale) }, uDark: { value: seen(p.dark) }, uGlow: { value: seen(p.glow) } };
  const water = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, uniforms: u })); water.renderOrder = 4; water.name = 'fall';
  const quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(2, 2), at = new Float32Array(SPRAY * 4); for (let i = 0; i < SPRAY; i++) { const a = dice(i, 1, 1) * 6.283, r = p.r * (0.7 + 0.9 * dice(i, 2, 1)); at.set([Math.sin(a) * r, 3 + 9 * dice(i, 3, 1), Math.cos(a) * r, dice(i, 4, 1)], i * 4); }
  quad.index = plane.index; quad.setAttribute('position', plane.getAttribute('position')); quad.setAttribute('uv', plane.getAttribute('uv')); quad.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); quad.instanceCount = SPRAY; quad.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 0), p.r * 4 + 14);
  const mist = new THREE.Mesh(quad, new THREE.ShaderMaterial({ vertexShader: SPRAY_VERT, fragmentShader: SPRAY_FRAG, transparent: true, depthWrite: false, uniforms: u })); mist.renderOrder = 6; mist.name = 'spray';
  object.position.set(p.x, p.foot, p.z); object.add(water, mist);
  return { object, get full() { return u.uFull.value; }, set full(v) { u.uFull.value = v; }, update(c) { u.uFog.value.copy(c).convertLinearToSRGB(); }, dispose() { geo.dispose(); (water.material as THREE.Material).dispose(); quad.dispose(); (mist.material as THREE.Material).dispose(); object.removeFromParent(); } };
}
