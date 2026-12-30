import * as THREE from 'three';
import type { EnvironmentView } from '../../contracts.ts';
import { HAZE_GLSL, worldUniforms } from '../../render/materials/index.ts';
import { lightUniforms } from '../../render/env/continent/light.ts';
import { dice, soft, type P3 } from './kit.ts';

/** What one sees through: clouds one can fly between, falling water, light in the air, lamps, and water that lies still. All of it in the light and the haze of the moment. */
const now = { uFogC: { value: new THREE.Color() }, uLit: { value: new THREE.Color('#fff4e0') }, uUnder: { value: new THREE.Color('#93a3b8') }, uSunC: { value: new THREE.Color('#ffe8c0') }, uHigh: { value: new THREE.Color('#4a86bc') }, uPx: { value: 1 } };
export function airNow(env: { object: THREE.Object3D; air?: { cloud: THREE.Color; under: THREE.Color; sun: THREE.DirectionalLight }; sun: EnvironmentView['sun'] }, fog: THREE.Fog, sea = false, empty = false): void {
  if (empty) for (const o of env.object.children) if (o.name !== 'air') o.visible = false;
  const c = env.object.getObjectByName('cloudsea'); if (c && !sea) c.visible = false;
  now.uFogC.value.copy(fog.color).convertLinearToSRGB(); if (env.air) { now.uLit.value.copy(env.air.cloud).convertLinearToSRGB(); now.uUnder.value.copy(env.air.under).convertLinearToSRGB(); }
  now.uSunC.value.copy(env.sun.color).convertLinearToSRGB(); now.uHigh.value.copy(lightUniforms.uSkyHigh.value).convertLinearToSRGB();
}
const shared = { ...now, uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uSunDir: lightUniforms.uSunDir, uNight: lightUniforms.uNight };
/** Beyond 300 m depth is squeezed as everywhere in the world (toon.ts). */
export const SQUEEZE = /* glsl */`
void squeeze( float d ) { if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }
`;
const HAZED = /* glsl */`
uniform vec3 uFogC;
vec3 hazed( vec3 c, vec3 way ) { return mix( c, hazeColour( uFogC, way ), hazeOf( way, cameraPosition.y ) ); }
`;
let grain: THREE.DataTexture | null = null;
/** Soft noise that fits onto itself, in four sizes one over the other (r), and its finer half (g). */
export function noise(): THREE.DataTexture {
  if (grain) return grain; const S = 256, d = new Uint8Array(S * S * 4), at = (x: number, y: number, P: number, o: number): number => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (m: number, n: number): number => soft(((m % P) + P) % P + 0.0, o, ((n % P) + P) % P + 0.0); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0, f = 0, a = 0.5; for (let o = 0; o < 5; o++) { const P = 4 << o, v = at((x / S) * P, (y / S) * P, P, o * 5 + 1); s += a * v; if (o > 1) f += a * 4 * v; a *= 0.5; } const i = (y * S + x) * 4; d[i] = 128 + 127 * Math.max(-1, Math.min(1, s * 1.3)); d[i + 1] = 128 + 127 * Math.max(-1, Math.min(1, f * 0.9)); d[i + 2] = 128; d[i + 3] = 255; }
  grain = new THREE.DataTexture(d, S, S); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = THREE.LinearFilter; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.needsUpdate = true; return grain;
}

export interface Puff { x: number; y: number; z: number; /** Half as wide and half as high. */ w: number; h: number; dense?: number }
/** Clouds: every puff a soft heap that turns to the eye, lit from where the sun is. `fade`: metres before the eye within which they thin out. */
export function clouds(list: readonly Puff[], o: { fade?: number; lit?: string; under?: string; flat?: number } = {}): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(), n = list.length, at = new Float32Array(n * 4), size = new Float32Array(n * 3); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const A = new THREE.InstancedBufferAttribute(at, 4), Z = new THREE.InstancedBufferAttribute(size, 3); g.setAttribute('aAt', A); g.setAttribute('aSize', Z);
  const own = { uNoise: { value: noise() }, uFade: { value: o.fade ?? 60 }, uFlat: { value: o.flat ?? 0.55 }, ...(o.lit ? { uLit: { value: new THREE.Color(o.lit).convertLinearToSRGB() } } : {}), ...(o.under ? { uUnder: { value: new THREE.Color(o.under).convertLinearToSRGB() } } : {}) };
  const m = new THREE.ShaderMaterial({ name: 'concept-clouds', uniforms: { ...shared, ...own }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: /* glsl */`
attribute vec4 aAt; attribute vec3 aSize; varying vec2 vP; varying vec3 vWay; varying vec4 vK; varying vec2 vSun; uniform vec3 uSunDir; uniform float uFade;
${SQUEEZE}
void main() {
  vec3 c = ( modelMatrix * vec4( aAt.xyz, 1.0 ) ).xyz, to = normalize( cameraPosition - c ), r = normalize( cross( vec3( 0.0, 1.0, 0.0 ), to ) ), u = cross( to, r );
  vec3 p = c + r * position.x * aSize.x + u * position.y * aSize.y; vP = position.xy; vWay = p - cameraPosition; vK = vec4( aAt.w, aSize.z * smoothstep( uFade * 0.35, uFade * 1.6, length( c - cameraPosition ) ), aSize.x / aSize.y, 0.0 ); vSun = vec2( dot( uSunDir, r ), dot( uSunDir, u ) );
  vec4 mv = viewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z );
}`, fragmentShader: /* glsl */`
varying vec2 vP; varying vec3 vWay; varying vec4 vK; varying vec2 vSun; uniform sampler2D uNoise; uniform vec3 uLit, uUnder, uSunC, uSunDir; uniform float uFlat, uNight;
${HAZE_GLSL}
${HAZED}
float heap( vec2 p ) { vec2 q = vec2( p.x * sqrt( vK.z ), p.y / sqrt( vK.z ) ) * 0.42 + vK.x; float n = texture2D( uNoise, q ).r - 0.5, f = texture2D( uNoise, q * 2.7 + 0.31 ).r - 0.5; vec2 e = p; if ( e.y < 0.0 ) e.y *= mix( 1.0, 1.7, uFlat ); return 1.0 - length( e ) * 1.12 + n * 1.25 + f * 0.42; }
void main() {
  float h = heap( vP ), a = smoothstep( 0.02, 0.55, h ) * vK.y * smoothstep( 1.0, 0.80, max( abs( vP.x ), abs( vP.y ) ) ); if ( a < 0.01 ) discard;
  float k = heap( vP + normalize( vSun + 1e-4 ) * 0.16 ), light = clamp( 0.50 + ( h - k ) * 1.5 + dot( vP, vSun ) * 0.42 + vP.y * 0.22, 0.0, 1.0 ), through = pow( max( dot( normalize( vWay ), uSunDir ), 0.0 ), 5.0 );
  vec3 c = mix( uUnder, uLit, smoothstep( 0.18, 0.86, light ) ); c += uSunC * through * ( 0.10 + 0.34 * ( 1.0 - a ) ) * ( 1.0 - uNight );
  gl_FragColor = vec4( hazed( c, vWay ), a );
}` });
  const mesh = new THREE.Mesh(g, m), eye = new THREE.Vector3(); mesh.frustumCulled = false; mesh.renderOrder = 7;
  const lay = (order: readonly number[]): void => { order.forEach((i, k) => { const q = list[i]!; at.set([q.x, q.y, q.z, (i * 0.377) % 1], k * 4); size.set([q.w, q.h, q.dense ?? 0.8], k * 3); }); A.needsUpdate = Z.needsUpdate = true; }; lay(list.map((_, i) => i));
  mesh.onBeforeRender = (_r, _s, cam) => { mesh.worldToLocal(eye.setFromMatrixPosition(cam.matrixWorld)); lay(list.map((q, i) => [i, (q.x - eye.x) ** 2 + (q.y - eye.y) ** 2 + (q.z - eye.z) ** 2] as const).sort((a, b) => b[1] - a[1]).map((q) => q[0])); }; return mesh;
}
/** One cloud out of many puffs, broad and flat below. */
export function bank(x: number, y: number, z: number, w: number, h: number, seed: number, n = 9, dense = 0.75): Puff[] { const r = dice(seed * 77 + 5), out: Puff[] = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * w, k = 1 - (d / w) * 0.6, s = w * (0.32 + 0.3 * r()) * k; out.push({ x: x + Math.sin(a) * d, y: y + (r() - 0.25) * h * k, z: z + Math.cos(a) * d * 0.6, w: s * 1.5, h: Math.max(h * 0.6, s * 0.62), dense: dense * (0.6 + 0.4 * r()) }); } return out; }

export interface Fall { /** Where it goes over the edge, down to where it ends. */ from: P3; to: P3; wide: number; /** How much wider at the foot. */ spread?: number; /** Share of its way after which it goes to mist, 0..1 (1: it arrives). */ whole?: number; /** How far it is thrown out from the edge, metres, and which way (yaw, radians). */ out?: number; yaw?: number }
/** Falling water: a curtain that tears into strands and then into mist. */
export function falls(list: readonly Fall[], o: { bright?: number } = {}): THREE.Mesh {
  const at: number[] = [], uv: number[] = [], k: number[] = [], idx: number[] = []; list.forEach((f, n) => {
    const N = 26, U = 6, [ax, ay, az] = f.from, [bx, by, bz] = f.to, yaw = f.yaw ?? 0, len = ay - by, ox = Math.sin(yaw), oz = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (let layer = 0; layer < 2; layer++) { const first = at.length / 3; for (let i = 0; i <= N; i++) { const t = (i / N) ** 1.3, w = f.wide * (1 + (f.spread ?? 0.8) * t) * (layer ? 0.62 : 1), throw_ = (f.out ?? 6) * Math.sqrt(t) * (layer ? 1.5 : 1); for (let j = 0; j <= U; j++) { const u = (j / U) * 2 - 1; at.push(ax + (bx - ax) * t + ox * throw_ + sx * u * w, ay - len * t, az + (bz - az) * t + oz * throw_ + sz * u * w); uv.push(u, t); k.push(len, n * 0.731 + layer * 0.37, f.whole ?? 0.6, f.wide); } } for (let i = 0; i < N; i++) for (let j = 0; j < U; j++) { const a = first + i * (U + 1) + j; idx.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 4)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ name: 'concept-falls', uniforms: { ...shared, uNoise: { value: noise() }, uBright: { value: o.bright ?? 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: /* glsl */`
attribute vec2 aUv; attribute vec4 aK; varying vec2 vUv; varying vec4 vK; varying vec3 vWay;
${SQUEEZE}
void main() { vUv = aUv; vK = aK; vec4 w = modelMatrix * vec4( position, 1.0 ); vWay = w.xyz - cameraPosition; vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; squeeze( - mv.z ); }`, fragmentShader: /* glsl */`
varying vec2 vUv; varying vec4 vK; varying vec3 vWay; uniform sampler2D uNoise; uniform float uTime, uBright, uNight; uniform vec3 uLit, uUnder, uSunC, uSunDir;
${HAZE_GLSL}
${HAZED}
void main() {
  float t = vUv.y, m = t * vK.x, x = vUv.x * vK.w; vec2 q = vec2( x / 22.0 + vK.y, ( m - uTime * 14.0 ) / 260.0 );
  float broad = texture2D( uNoise, q ).r, fine = texture2D( uNoise, vec2( x / 6.0 + vK.y * 3.0, ( m - uTime * 17.0 ) / 120.0 ) ).r, gone = smoothstep( vK.z * 0.35, 1.0, t / max( vK.z, 0.01 ) * 0.72 );
  float body = broad * 0.62 + fine * 0.38, a = smoothstep( 0.36 + 0.26 * gone, 0.66 + 0.26 * gone, body + 0.14 * ( 1.0 - gone ) ) * ( 1.0 - smoothstep( 0.55, 1.0, abs( vUv.x ) + ( fine - 0.5 ) * 0.5 ) ) * mix( 1.0, 0.0, smoothstep( 0.72, 1.0, t * mix( 1.0, 0.0, step( 0.999, vK.z ) ) ) ) * mix( 0.90, 0.40, gone );
  if ( a < 0.01 ) discard; float shine = smoothstep( 0.42, 0.72, fine + 0.10 );
  vec3 c = mix( mix( uUnder, vec3( 0.70, 0.82, 0.90 ), 0.6 ), mix( uLit, vec3( 0.93, 0.97, 1.0 ), 0.7 ), 0.15 + 0.85 * shine ) * uBright; c += uSunC * 0.12 * pow( max( dot( normalize( vWay ), uSunDir ), 0.0 ), 3.0 );
  gl_FragColor = vec4( hazed( c * mix( 1.0, 0.35, uNight ), vWay ), a );
}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; return mesh;
}

export interface Beam { from: P3; to: P3; r: number; r2?: number; k?: number }
/** Light one can see in the air, from where it comes in to where it lands. */
export function beams(list: readonly Beam[], colour: string, strength = 0.2): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(), pos: number[] = [], idx: number[] = [], N = 6; for (let i = 0; i <= N; i++) { pos.push(-1, i / N, 0, 1, i / N, 0); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = list.length; g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => [...b.from, b.r])), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => [...b.to, b.r2 ?? b.r * 1.3])), 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(list.map((b) => b.k ?? 1)), 1));
  const m = new THREE.ShaderMaterial({ name: 'concept-beams', uniforms: { uC: { value: new THREE.Color(colour).multiplyScalar(strength) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`
attribute vec4 aA, aB; attribute float aS; varying vec4 vP;
${SQUEEZE}
void main() { vec3 a = ( modelMatrix * vec4( aA.xyz, 1.0 ) ).xyz, b = ( modelMatrix * vec4( aB.xyz, 1.0 ) ).xyz, c = mix( a, b, position.y ), way = cameraPosition - c, side = normalize( cross( b - a, way ) + 1e-4 ); c += side * position.x * mix( aA.w, aB.w, position.y ); vP = vec4( position.x, position.y, aS, dot( aA.xyz, vec3( 0.13, 0.31, 0.71 ) ) ); vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z ); }`, fragmentShader: /* glsl */`
varying vec4 vP; uniform vec3 uC;
void main() { float x = vP.x, e = 1.0 - x * x, band = 0.66 + 0.34 * sin( x * 8.0 + vP.w ) * sin( x * 3.7 - vP.w * 2.0 ); gl_FragColor = vec4( uC * e * e * band * vP.z * smoothstep( 1.0, 0.45, vP.y ) * smoothstep( 0.0, 0.05, vP.y ), 1.0 );
#include <colorspace_fragment>
}` }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 8; return mesh;
}

export interface Lamp { at: P3; /** Metres across its shine. */ r?: number; c?: string; k?: number }
/** The shine round lamps, fires, crystals. */
export function halos(list: readonly Lamp[], c = '#ffb060', k = 1): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = list.length; const t = new THREE.Color();
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => [...l.at, l.r ?? 3])), 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => { t.set(l.c ?? c).multiplyScalar((l.k ?? 1) * k); return [t.r, t.g, t.b]; })), 3));
  const m = new THREE.ShaderMaterial({ name: 'concept-halos', uniforms: { uHaze: shared.uHaze, uHazeSun: shared.uHazeSun, uHazeDir: shared.uHazeDir }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`
attribute vec4 aAt; attribute vec3 aC; varying vec2 vP; varying vec3 vC;
${HAZE_GLSL}
${SQUEEZE}
void main() { vec4 w = modelMatrix * vec4( aAt.xyz, 1.0 ); vec3 way = w.xyz - cameraPosition; vec4 mv = viewMatrix * w; float d = - mv.z; mv.xyz *= 1.0 - min( 0.3, aAt.w * 0.3 / max( d, 1.0 ) ); mv.xy += position.xy * max( aAt.w, d * 0.0022 ); vP = position.xy; vC = aC * ( 1.0 - 0.8 * hazeOf( way, cameraPosition.y ) ) * smoothstep( aAt.w * 1.2, aAt.w * 7.0, d ); gl_Position = projectionMatrix * mv; squeeze( d ); }`, fragmentShader: /* glsl */`
varying vec2 vP; varying vec3 vC; void main() { float r = length( vP ), o = max( 0.0, 1.0 - r ), core = 1.0 - smoothstep( 0.03, 0.16, r ); gl_FragColor = vec4( vC * ( core * 1.2 + pow( o, 5.0 ) * 0.8 + o * o * 0.16 ), 1.0 );
#include <colorspace_fragment>
}` }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 9; return mesh;
}

/** Still or running water of our own, wherever the land has none: it mirrors the sky, and the sun on its waves. Flat, y as laid. `wave`: how rough, 0..1. */
export function water(g: THREE.BufferGeometry, o: { deep?: string; shallow?: string; wave?: number; size?: number; alpha?: number; glow?: string; low?: string; high?: string; sun?: number } = {}): THREE.Mesh {
  const own = { uNoise: { value: noise() }, uDeep: { value: new THREE.Color(o.deep ?? '#1d4a52') }, uShallow: { value: new THREE.Color(o.shallow ?? '#3f8482') }, uWave: { value: o.wave ?? 0.5 }, uSize: { value: o.size ?? 1 }, uAlpha: { value: o.alpha ?? 1 }, uGlow: { value: new THREE.Color(o.glow ?? '#000000') }, uShine: { value: o.sun ?? 1 }, ...(o.high ? { uHigh: { value: new THREE.Color(o.high).convertLinearToSRGB() } } : {}), uLow: o.low ? { value: new THREE.Color(o.low).convertLinearToSRGB() } : shared.uFogC };
  const m = new THREE.ShaderMaterial({ name: 'concept-water', uniforms: { ...shared, ...own }, transparent: (o.alpha ?? 1) < 1, depthWrite: true, side: THREE.DoubleSide, vertexShader: /* glsl */`
varying vec3 vW;
${SQUEEZE}
void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; squeeze( - mv.z ); }`, fragmentShader: /* glsl */`
varying vec3 vW; uniform sampler2D uNoise; uniform vec3 uDeep, uShallow, uGlow, uSunDir, uSunC, uHigh, uLow; uniform float uWave, uSize, uAlpha, uShine, uTime, uNight;
${HAZE_GLSL}
${HAZED}
vec3 disp( vec3 c ) { return pow( max( c, vec3( 0.0 ) ), vec3( 0.4545 ) ); }
void main() {
  vec3 way = vW - cameraPosition, v = normalize( way ); float d = length( way ); vec2 p = vW.xz / uSize; const float E = 0.004;
  vec2 a = p / 37.0 + uTime * 0.004, b = p.yx / 11.0 - uTime * 0.007, c = p / 3.1 + uTime * 0.012;
  #define SLOPE( q, ch ) vec2( texture2D( uNoise, q + vec2( E, 0.0 ) ).ch - texture2D( uNoise, q - vec2( E, 0.0 ) ).ch, texture2D( uNoise, q + vec2( 0.0, E ) ).ch - texture2D( uNoise, q - vec2( 0.0, E ) ).ch )
  vec2 s = SLOPE( a, r ) * 1.5 + SLOPE( b, r ).yx * 1.1 + SLOPE( c, g ) * 0.6 * exp( - d / 160.0 );
  vec3 n = normalize( vec3( - s.x * uWave, 0.22 + 0.25 * smoothstep( 100.0, 1800.0, d ), - s.y * uWave ) ), r = reflect( v, n ); r.y = abs( r.y );
  float f = 0.03 + 0.92 * pow( 1.0 - max( dot( - v, n ), 0.0 ), 4.0 ), patch_ = texture2D( uNoise, p / 210.0 ).r;
  vec3 body = disp( mix( uDeep, uShallow, smoothstep( 0.35, 0.75, patch_ ) ) ), sky = mix( uLow, uHigh, smoothstep( 0.02, 0.6, r.y ) );
  vec3 col = mix( body, sky, clamp( f, 0.0, 1.0 ) ) + disp( uGlow ) * 0.5 * f; float h = max( dot( r, uSunDir ), 0.0 ); col += uSunC * ( pow( h, 420.0 ) * 1.1 + pow( h, 40.0 ) * 0.22 ) * uShine;
  gl_FragColor = vec4( hazed( col, way ), mix( uAlpha, 1.0, clamp( f * 1.3, 0.0, 1.0 ) ) );
}` });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 1; return mesh;
}
/** Makes any other material stand at the right depth among the things of the world. */
export function deep<T extends THREE.Material>(m: T): T { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', `${SQUEEZE}\nvoid main() {`).replace('#include <fog_vertex>', '#include <fog_vertex>\nsqueeze( - mvPosition.z );'); }; m.customProgramCacheKey = () => `concept-deep-${m.type}`; return m; }
/** What stands at a still water, once more upside down: put it under a `water` of some `alpha`. Not for people (their bones do not follow), and without what has `userData.dry` (grass and reeds, whose dark side would show). */
export function mirrored(list: readonly THREE.Object3D[], y = 0): THREE.Group { const g = new THREE.Group(); for (const o of list) { if (o.userData.dry) continue; const c = o.clone(true); c.traverse((q) => { q.castShadow = false; q.receiveShadow = false; if (q instanceof THREE.InstancedMesh) q.frustumCulled = false; }); g.add(c); } g.scale.y = -1; g.position.y = 2 * y; return g; }
/** Rings of light on water: where, how wide, how many. */
export function ripples(list: readonly { at: P3; r: number; n?: number; k?: number }[], colour: string, strength = 1): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.instanceCount = list.length; g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => [...l.at, l.r])), 4)); g.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => [l.n ?? 4, l.k ?? 1])), 2));
  const m = new THREE.ShaderMaterial({ name: 'concept-ripples', uniforms: { uC: { value: new THREE.Color(colour).multiplyScalar(strength) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`
attribute vec4 aAt; attribute vec2 aN; varying vec2 vP; varying vec2 vN;
${SQUEEZE}
void main() { vP = position.xz; vN = aN; vec4 mv = viewMatrix * modelMatrix * vec4( aAt.xyz + vec3( position.x, 0.0, position.z ) * aAt.w, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z ); }`, fragmentShader: /* glsl */`
varying vec2 vP; varying vec2 vN; uniform vec3 uC; void main() { float r = length( vP ); if ( r > 1.0 ) discard; float w = fract( r * vN.x - 0.15 ), line = pow( 1.0 - abs( w * 2.0 - 1.0 ), 9.0 ), a = ( line * ( 1.0 - r ) + 0.10 * pow( 1.0 - r, 3.0 ) ) * vN.y; gl_FragColor = vec4( uC * a, 1.0 );
#include <colorspace_fragment>
}` }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; return mesh;
}
