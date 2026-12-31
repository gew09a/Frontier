import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import type { Spot } from '@frontier/shared/frontline';
import { lightUniforms } from '../env/continent/light.ts';
import type { Marvel } from '../env/continent/marvels.ts';
import { worldUniforms } from '../materials/index.ts';
import { ROWS, TOP, edge } from './portalShape.ts';

/**
 * The wound in the air. Through it one sees the world that was lost, and it is really over there: whoever walks past sees another street of it.
 * The air of this one has broken like a glaze: plates of sky hang round the hole, some still in place and some adrift, and cracks run on from it.
 */
/** 0 to 1: somebody is coming through (refuge/index.ts): the lip flares and light runs over what is seen in it. */
export const portalStir = { value: 0 };
const PARS = /* glsl */`
uniform float uTime, uNight, uStir; uniform vec3 uSkyLow, uSkyHigh;
vec3 aired( vec3 c, float d ) { return mix( c, uSkyLow, ( 1.0 - exp( - d / 3200.0 ) ) * 0.72 ); }`;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const HOLE_VERT = /* glsl */`
attribute float aIn; varying vec3 vAt, vWay; varying float vIn, vFar;
void main() { vAt = position; vIn = aIn; vec4 w = modelMatrix * vec4( position, 1.0 ); vWay = ( vec4( w.xyz - cameraPosition, 0.0 ) * modelMatrix ).xyz; vFar = length( vWay ); gl_Position = projectionMatrix * viewMatrix * w; }`;
const HOLE_FRAG = /* glsl */`
varying vec3 vAt, vWay; varying float vIn, vFar;${PARS}
float h1( float n ) { return fract( sin( n * 91.345 ) * 47453.5453 ); }
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
/** A row of roofs, towers among them, some of them already broken off. */
float roofs( float x, float w, float tall, float s ) { float c = floor( x / w ), f = fract( x / w ) - 0.5, k = h1( c + s ), t = tall * ( 0.35 + 0.65 * k * k ); if ( k > 0.72 ) return abs( f ) < 0.24 ? t * 1.5 + ( h1( c + s * 3.0 ) > 0.45 ? ( 0.24 - abs( f ) ) * w * 2.6 : sin( f * 40.0 ) * 1.2 ) : t * 0.45; return t * 0.6 + max( 0.0, 0.42 - abs( f ) ) * w * 0.55; }
void main() {
  // Always away from whoever looks, from whichever side.
  vec3 way = normalize( vWay ); float into = max( abs( way.z ), 0.04 ); vec2 slide = vec2( way.x * sign( way.z ) , way.y ) / into; vec2 at = vec2( vAt.x * sign( way.z ), vAt.y );
  float up = way.y;
  float smoke = n2( vec2( slide.x * 1.3 + uTime * 0.012, slide.y * 3.0 ) ) * 0.6 + n2( vec2( slide.x * 3.1 - uTime * 0.02, slide.y * 7.0 ) ) * 0.4;
  vec3 col = mix( vec3( 1.0, 0.47, 0.13 ), vec3( 0.105, 0.05, 0.05 ), smoothstep( -0.03, 0.42, slide.y + ( smoke - 0.5 ) * 0.28 ) );
  col = mix( col, vec3( 0.018, 0.014, 0.022 ), smoothstep( 0.22, 0.85, slide.y + smoke * 0.3 ) );
  // Where the sun was.
  vec2 sun = slide - vec2( 0.16, 0.50 ); float sd = length( sun ); col += vec3( 1.0, 0.58, 0.25 ) * 0.75 * exp( - abs( sd - 0.105 ) * 34.0 ) * ( 0.7 + 0.3 * smoke ); col *= mix( 0.06, 1.0, smoothstep( 0.095, 0.104, sd ) );
  // What came for them. One takes it for a hill, until one has looked twice.
  vec2 q = at + slide * 420.0; float x0 = 66.0 + 34.0 * sin( uTime * 0.017 ), body = 176.0 * exp( - pow( abs( q.x - x0 - q.y * 0.18 * sin( uTime * 0.05 ) ) / 34.0, 1.7 ) ) + 10.0 * sin( q.x * 0.21 + uTime * 0.08 ); col = mix( col, vec3( 0.075, 0.045, 0.05 ), smoothstep( 5.0, -5.0, q.y - body ) * 0.9 );
  for ( int i = 0; i < 3; i ++ ) {
    float fi = float( i ), d = 230.0 - fi * 82.0; q = at + slide * d; float top = roofs( q.x + fi * 37.0, 13.0 - fi * 2.0, 44.0 - fi * 8.0, 3.0 + fi * 7.0 ), on = smoothstep( 0.5, -0.5, q.y - top );
    vec3 wall = mix( vec3( 0.36, 0.165, 0.075 ), vec3( 0.075, 0.05, 0.052 ), 0.3 + fi * 0.35 ); vec2 w = vec2( floor( q.x / 1.6 ), floor( q.y / 2.3 ) ), g = fract( q / vec2( 1.6, 2.3 ) ); float lit = step( 0.93, h2( w + fi * 9.0 ) ) * step( 0.3, g.x ) * step( g.x, 0.72 ) * step( 0.25, g.y ) * step( g.y, 0.8 ) * ( 0.6 + 0.4 * sin( uTime * ( 2.0 + 5.0 * h2( w ) ) + w.x ) );
    // It burns at its foot, and the smoke stands before it.
    wall += vec3( 1.0, 0.42, 0.1 ) * exp( - max( q.y, 0.0 ) * 0.075 ) * ( 0.22 + 0.3 * n2( vec2( q.x * 0.09, uTime * 0.5 + fi ) ) ); col = mix( col, wall + vec3( 1.0, 0.6, 0.22 ) * lit * 0.9, on );
  }
  // The street they came by.
  if ( slide.y < - 0.001 ) { float t = at.y / max( - slide.y, 0.001 ); vec2 g = vec2( at.x + slide.x * t, t ); float street = smoothstep( 4.4, 3.4, abs( g.x ) ), stones = 0.75 + 0.25 * step( 0.12, fract( g.y * 0.55 ) ) * step( 0.1, fract( g.x * 0.62 + 0.5 * floor( g.y * 0.55 ) ) ); vec3 ground = mix( vec3( 0.10, 0.065, 0.055 ), vec3( 0.27, 0.19, 0.155 ) * stones, street ); col = mix( ground, vec3( 0.75, 0.33, 0.1 ), 1.0 - exp( - t / 95.0 ) ); }
  // Ash. It falls over there and not here.
  for ( int i = 0; i < 3; i ++ ) { float fi = float( i ), d = 3.0 + fi * 7.0; q = at + slide * d; q += vec2( 0.5 * sin( uTime * 0.5 + q.y * 0.4 + fi ), uTime * ( 0.75 + fi * 0.2 ) ); vec2 c = floor( q * 1.4 ), f = fract( q * 1.4 ) - 0.5; vec2 o = vec2( h2( c + fi ), h2( c + 7.0 + fi ) ) - 0.5; float s = step( 0.62, h2( c + 3.0 * fi ) ) * smoothstep( 0.085, 0.03, length( f - o * 0.7 ) ); col = mix( col, h2( c + 5.0 ) > 0.86 ? vec3( 1.0, 0.55, 0.2 ) : vec3( 0.52, 0.47, 0.44 ), s * 0.8 ); }
  // The lip: white where it is thinnest, and it breathes.
  float breath = 0.85 + 0.15 * sin( uTime * 0.9 + vAt.y * 0.35 ); col += vec3( 1.0, 0.80, 0.52 ) * ( 1.5 * exp( - vIn * 4.2 ) + ( 0.30 + 0.5 * uStir ) * exp( - vIn * 0.75 ) ) * breath * ( 1.0 + 0.7 * uStir );
  if ( uStir > 0.0 ) { float ring = sin( length( at - vec2( 0.0, 1.6 ) ) * 1.7 - uTime * 5.0 ); col += vec3( 1.0, 0.74, 0.44 ) * uStir * ( 0.22 + 0.20 * smoothstep( 0.2, 1.0, ring ) ) * exp( - at.y * 0.16 ); }
  gl_FragColor = vec4( mix( col, uSkyLow, ( 1.0 - exp( - vFar / 4200.0 ) ) * 0.5 ), 1.0 );${END}}`;
const PLATE_VERT = /* glsl */`
attribute vec3 aMid; attribute vec4 aDrift; attribute float aHot; uniform float uTime; varying vec3 vN, vTo; varying float vHot, vY;
void main() {
  float s = sin( uTime * aDrift.x + aDrift.y ), a = aDrift.z * s, c = cos( a ), n = sin( a ); vec3 p = position - aMid, m = normal; p.xz = mat2( c, n, - n, c ) * p.xz; m.xz = mat2( c, n, - n, c ) * m.xz; p += aMid + vec3( 0.0, aDrift.w * s, 0.0 );
  vec4 w = modelMatrix * vec4( p, 1.0 ); vN = normalize( mat3( modelMatrix ) * m ); vTo = w.xyz - cameraPosition; vHot = aHot; vY = p.y; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** Each plate shows the sky it belonged to: from where it hangs now that is another piece of it. */
const PLATE_FRAG = /* glsl */`
varying vec3 vN, vTo; varying float vHot, vY;${PARS}
void main() { vec3 n = normalize( vN ) * ( gl_FrontFacing ? 1.0 : - 1.0 ), r = reflect( normalize( vTo ), n ); float h = clamp( r.y * 0.5 + 0.5, 0.0, 1.0 ); vec3 c = mix( uSkyLow, uSkyHigh, h ) * ( 0.40 + 0.30 * h ) * mix( 1.0, 1.15, uNight ); c *= 0.86 + 0.14 * sin( vY * 0.9 + n.x * 5.0 ); c = mix( c, vec3( 1.0, 0.66, 0.34 ), 0.85 * vHot * vHot ); gl_FragColor = vec4( aired( c, length( vTo ) ), 1.0 );${END}}`;
/** Never thinner than an eye can see: the great one is what one knows the place by from two hills away. */
const CRACK_VERT = /* glsl */`attribute float aHot; attribute vec3 aOff; varying float vHot; varying vec3 vTo; void main() { vHot = aHot; float d = length( ( modelMatrix * vec4( position, 1.0 ) ).xyz - cameraPosition ); vec4 w = modelMatrix * vec4( position + vec3( aOff.xy * max( aOff.z, d * 0.0013 * smoothstep( 0.02, 0.16, aOff.z ) ), 0.0 ), 1.0 ); vTo = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`;
const CRACK_FRAG = /* glsl */`varying float vHot; varying vec3 vTo;${PARS}
void main() { float k = vHot * ( 0.75 + 0.25 * sin( uTime * 1.3 + vHot * 9.0 ) ) * ( 0.55 + 0.45 * uNight ); gl_FragColor = vec4( vec3( 1.0, 0.86, 0.64 ) * 1.25, k * exp( - length( vTo ) / 2600.0 ) );${END}}`;

function hole(): THREE.BufferGeometry {
  // Seven points across: distance to the lip has to be known inside as well.
  const pos: number[] = [], deep: number[] = [], idx: number[] = [], N = 8;
  for (let i = 0; i <= ROWS; i++) { const y = (i / ROWS) * TOP, a = edge(-1, i), b = edge(1, i); for (let k = 0; k <= N; k++) { const t = k / N; pos.push(a + (b - a) * t, y - 0.05, 0); deep.push(i === ROWS ? 0 : Math.min(t, 1 - t) * (b - a) * 0.9); if (i && k) { const q = i * (N + 1) + k; idx.push(q - N - 2, q - N - 1, q, q - N - 2, q, q - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aIn', new THREE.Float32BufferAttribute(deep, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
function plates(): THREE.BufferGeometry {
  const r = mulberry32(5), pos: number[] = [], nor: number[] = [], mid: number[] = [], drift: number[] = [], hot: number[] = [];
  const plate = (x: number, y: number, z: number, size: number, yaw: number, pitch: number, loose: number, side: number): void => {
    // Four to six corners, as glaze breaks; a finger's length thick, so that its edge can be seen.
    const n = 4 + Math.floor(r() * 3), e = new THREE.Euler(pitch, yaw, (r() - 0.5) * 0.9, 'YXZ'), at = new THREE.Vector3(x, y, z), ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + r() * 0.7, d = size * (0.6 + r() * 0.5); return [Math.cos(a) * d * 0.72, Math.sin(a) * d * 1.25] as const; }), T = 0.09 + size * 0.03;
    const p3 = (i: number, f: number): THREE.Vector3 => new THREE.Vector3(ring[i % n]![0], ring[i % n]![1], f * T).applyEuler(e).add(at), d4 = [0.25 + r() * 0.35, r() * 6.28, loose * 0.5, loose * 0.55], tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, h: readonly [number, number, number]): void => { const m = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(); for (const [v, k] of [[a, h[0]], [b, h[1]], [c, h[2]]] as const) { pos.push(v.x, v.y, v.z); nor.push(m.x, m.y, m.z); mid.push(x, y, z); drift.push(...d4); hot.push(k); } };
    // Hot on the side towards the hole.
    const warm = (i: number): number => Math.max(0, Math.min(1, 0.45 - side * ring[i % n]![0] / size)) * (1 - loose * 0.6);
    for (let i = 1; i + 1 < n; i++) { tri(p3(0, 1), p3(i, 1), p3(i + 1, 1), [warm(0), warm(i), warm(i + 1)]); tri(p3(0, -1), p3(i + 1, -1), p3(i, -1), [warm(0), warm(i + 1), warm(i)]); }
    for (let i = 0; i < n; i++) { const a = p3(i, 1), b = p3(i + 1, 1), c = p3(i + 1, -1), d = p3(i, -1), k = 0.35 + warm(i) * 0.6; tri(a, d, c, [k, k, k]); tri(a, c, b, [k, k, k]); }
  };
  for (const s of [-1, 1] as const) for (let i = 3; i < ROWS; i += 1 + Math.floor(r() * 2)) { const t = i / ROWS, size = 0.8 + r() * 1.5 * (1 - t * 0.4), back = r() < 0.5 ? -1 : 1; plate(edge(s, i) + s * size * 0.42, t * TOP, back * (0.2 + r() * 0.5), size, back * s * (0.35 + r() * 0.75), (r() - 0.5) * 0.5, 0, s); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, t = 0.16 + r() * 0.95, row = Math.min(ROWS, Math.round(t * ROWS)); plate(edge(s, row) + s * (2.6 + r() * r() * 8.5), t * TOP, (r() - 0.5) * 6, 0.35 + r() * 1.1, r() * 6.28, (r() - 0.5) * 1.6, 0.4 + r() * 0.6, s); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['aMid', mid, 3], ['aDrift', drift, 4], ['aHot', hot, 1]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.computeBoundingSphere(); return g;
}
function cracks(): THREE.BufferGeometry {
  const r = mulberry32(23), pos: number[] = [], hot: number[] = [], off: number[] = [];
  const quad = (x: number, y: number, X: number, Y: number, w: number, W: number, k: number, K: number): void => { const l = Math.hypot(X - x, Y - y) || 1, nx = -(Y - y) / l, ny = (X - x) / l; for (const [px, py, s, q, h] of [[x, y, -1, w, k], [x, y, 1, w, k], [X, Y, 1, W, K], [x, y, -1, w, k], [X, Y, 1, W, K], [X, Y, -1, W, K]] as const) { pos.push(px, py, 0); off.push(nx * s, ny * s, q); hot.push(h); } };
  const run = (x: number, y: number, a: number, w: number, left: number, k: number): void => { while (left > 0 && y > 0.6) { const l = 0.7 + r() * 1.5, b = a + (r() - 0.5) * 0.95, X = x + Math.cos(b) * l, Y = y + Math.sin(b) * l, K = Math.max(0, k - l / 15); quad(x, y, X, Y, w, w * 0.8, k, K); if (r() < 0.36) run(X, Y, b + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), w * 0.6, left * 0.5, K * 0.8); x = X; y = Y; k = K; w *= 0.86; left -= l; } };
  for (const s of [-1, 1] as const) for (let i = 6; i < ROWS; i += 5) run(edge(s, i), (i / ROWS) * TOP, s > 0 ? (r() - 0.35) * 0.9 : Math.PI - (r() - 0.35) * 0.9, 0.12, 5 + r() * 8, 0.95);
  // The great one runs on into the sky, and shorter ones leave it.
  let x = edge(1, ROWS), y = TOP - 0.3; for (let left = 82, whole = left; left > 0;) { const l = 2.2 + r() * 3.6, a = Math.PI / 2 + (r() - 0.5) * 0.85 - x * 0.02, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, t = left / whole, T = Math.max(0, (left - l) / whole); quad(x, y, X, Y, 0.1 + 0.26 * t, 0.1 + 0.26 * T, Math.min(1, t * 2.2), Math.min(1, T * 2.2)); if (r() < 0.62) run(X, Y, a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.6), 0.16 * (0.4 + t), 5 + r() * 9 * t, 0.9 * Math.min(1, t * 2)); x = X; y = Y; left -= l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aOff', new THREE.Float32BufferAttribute(off, 3)); g.setAttribute('aHot', new THREE.Float32BufferAttribute(hot, 1)); g.computeBoundingSphere(); g.boundingSphere!.radius += 6; return g;
}

/** Stands at `at` on ground of height `y`, looking the way people come out of it. */
export function createPortal(at: Spot, y: number): Marvel {
  const object = new THREE.Group(), u = { uStir: portalStir, uTime: worldUniforms.uTime, uNight: lightUniforms.uNight, uSkyLow: lightUniforms.uSkyLow, uSkyHigh: lightUniforms.uSkyHigh }, both = THREE.DoubleSide;
  const m = [new THREE.Mesh(hole(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: HOLE_VERT, fragmentShader: HOLE_FRAG, side: both })), new THREE.Mesh(plates(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: PLATE_VERT, fragmentShader: PLATE_FRAG, side: both })), new THREE.Mesh(cracks(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: CRACK_VERT, fragmentShader: CRACK_FRAG, side: both, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))];
  object.name = 'portal'; object.position.set(at.x, y, at.z); object.rotation.y = at.yaw; object.add(...m); object.updateMatrixWorld(true);
  return { id: 'portal', object, dispose() { for (const q of m) { q.geometry.dispose(); q.material.dispose(); } } };
}
