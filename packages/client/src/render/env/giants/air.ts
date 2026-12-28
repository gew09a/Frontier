import * as THREE from 'three';
import { giants } from '@frontier/shared';
import { HAZE_GLSL, worldUniforms } from '../../materials/index.ts';
import type { Heap } from './crown.ts';
import type { Lamp } from './runner.ts';

/** What hangs in the air round a giant: light that falls through her crown, lamps one sees from the next country, and the flat shape a weak machine shows instead of her. */
const DEEP_GLSL = /* glsl */`
// Beyond 300 m depth is squeezed as everywhere in the world (toon.ts).
void squeeze( float d ) { if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }`;

/** Places where little of her crown lies over the ground: there the sun gets down. From her middle, and how broad. */
export function gapsOf(f: giants.Form, heaps: readonly Heap[], most: number): { x: number; z: number; r: number }[] {
  const { x: X, z: Z, high } = f.giant, far = high * 0.34, spots: { x: number; z: number; v: number }[] = [];
  for (let x = -far; x <= far; x += 7) for (let z = -far; z <= far; z += 7) { const d = Math.hypot(x, z); if (d > far || d < 30) continue; let over = 0; for (const h of heaps) { const e = Math.hypot(h.x - X - x, h.z - Z - z) / h.r; if (e < 1.35) over += 1.35 - e; } spots.push({ x, z, v: over + 0.004 * d }); }
  spots.sort((a, b) => a.v - b.v); const out: { x: number; z: number; r: number }[] = [];
  for (const s of spots) { if (out.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 37)) continue; out.push({ x: s.x, z: s.z, r: 10 + 7 * ((out.length * 0.618) % 1) }); if (out.length === most) break; }
  return out;
}

/** Light one can see, from the crown to the ground: a few broad bands and one call. */
export interface Shafts { readonly object: THREE.Mesh; update(strength: number, eye: THREE.Vector3, sun: THREE.Vector3, colour: THREE.Color): void; dispose(): void }
export function createShafts(f: giants.Form, gaps: readonly { x: number; z: number; r: number }[], ground: (x: number, z: number) => number): Shafts {
  const g = new THREE.InstancedBufferGeometry(), pos: number[] = [], idx: number[] = [], N = 6, at = new Float32Array(gaps.length * 4), low = new Float32Array(gaps.length);
  for (let i = 0; i <= N; i++) { pos.push(-1, i / N, 0, 1, i / N, 0); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = gaps.length;
  gaps.forEach((q, i) => { at.set([f.giant.x + q.x, f.giant.z + q.z, q.r, i * 1.7], i * 4); low[i] = ground(f.giant.x + q.x, f.giant.z + q.z); }); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aLow', new THREE.InstancedBufferAttribute(low, 1));
  const top = f.y + f.giant.high * 0.52, uniforms = { uTime: worldUniforms.uTime, uSlope: { value: new THREE.Vector2() }, uTop: { value: top }, uStrength: { value: 0 }, uColour: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({ name: 'giant-shafts', uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, vertexShader: /* glsl */`
attribute vec4 aAt; attribute float aLow; uniform vec2 uSlope; uniform float uTop; varying vec3 vP; varying float vNear;
${DEEP_GLSL}
void main() {
  float t = position.y; vec3 low = vec3( aAt.x, aLow - 1.0, aAt.y ), high = vec3( aAt.x + uSlope.x * ( uTop - aLow ), uTop, aAt.y + uSlope.y * ( uTop - aLow ) ), c = mix( low, high, t ), way = cameraPosition - c, side = normalize( cross( high - low, way ) + vec3( 1e-4 ) );
  // Standing in one there is nothing to see but light on the ground.
  vNear = smoothstep( aAt.z * 0.9, aAt.z * 2.6, length( cross( way, normalize( high - low ) ) ) );
  c += side * position.x * aAt.z * mix( 1.12, 0.8, t ); vP = vec3( position.x, t, aAt.w ); vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z );
}`, fragmentShader: /* glsl */`
varying vec3 vP; varying float vNear; uniform float uTime, uStrength; uniform vec3 uColour;
void main() {
  float x = vP.x, e = 1.0 - x * x, bands = 0.62 + 0.38 * sin( x * 9.0 + vP.z * 5.0 + sin( uTime * 0.05 + vP.z ) * 1.5 ) * sin( x * 4.3 - vP.z * 3.0 + uTime * 0.03 );
  float a = e * e * bands * smoothstep( 0.0, 0.10, vP.y ) * smoothstep( 1.0, 0.55, vP.y ) * uStrength * vNear; if ( a < 0.003 ) discard;
  gl_FragColor = vec4( uColour * a, 1.0 );
  #include <colorspace_fragment>
}` });
  const object = new THREE.Mesh(g, m); object.name = 'giant-shafts'; object.frustumCulled = false; object.renderOrder = 4.2; object.visible = false;
  return {
    object,
    update(strength, eye, sun, colour) {
      const d = Math.hypot(eye.x - f.giant.x, eye.z - f.giant.z), k = strength * (1 - Math.min(1, Math.max(0, (d - 130) / 150))) * Math.min(1, Math.max(0, (sun.y - 0.12) * 5)); object.visible = k > 0.02; if (!object.visible) return;
      uniforms.uStrength.value = k * 0.15; uniforms.uSlope.value.set(sun.x, sun.z).divideScalar(Math.max(0.5, sun.y)); uniforms.uColour.value.copy(colour);
    },
    dispose() { object.removeFromParent(); g.dispose(); m.dispose(); },
  };
}

/** Her lamps as points: at night one counts them from the next country. */
export function createFarLamps(lamps: readonly Lamp[], dark: { value: number }): { readonly object: THREE.Points; dispose(): void } {
  const g = new THREE.BufferGeometry(), px = { value: 1 }; g.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap((l) => [l.x + Math.sin(l.a) * 0.6, l.y, l.z + Math.cos(l.a) * 0.6]), 3));
  const m = new THREE.ShaderMaterial({ name: 'giant-lamps', uniforms: { uPx: px, uNight: dark, uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexShader: /* glsl */`
uniform float uPx, uNight, uTime; varying float vA;
${HAZE_GLSL}
${DEEP_GLSL}
void main() {
  vec4 mv = viewMatrix * vec4( position, 1.0 ); float d = - mv.z; mv.xyz *= 1.0 - min( 0.3, 3.0 / max( d, 1.0 ) ); gl_Position = projectionMatrix * mv; squeeze( d );
  gl_PointSize = uPx * clamp( 1500.0 / max( d, 1.0 ), 5.0, 60.0 );
  vA = smoothstep( 0.08, 0.5, uNight ) * smoothstep( 12.0, 40.0, d ) * ( 1.0 - 0.75 * hazeOf( position - cameraPosition, cameraPosition.y ) ) * ( 0.9 + 0.1 * sin( uTime * 1.7 + position.x ) );
}`, fragmentShader: /* glsl */`
varying float vA;
void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0, o = max( 0.0, 1.0 - r ), core = 1.0 - smoothstep( 0.06, 0.24, r ), a = ( core * 0.9 + pow( o, 4.0 ) * 0.7 + o * o * 0.12 ) * vA; if ( a < 0.004 ) discard; gl_FragColor = vec4( mix( vec3( 1.0, 0.40, 0.09 ), vec3( 1.0, 0.76, 0.40 ), core ) * a, 1.0 );
#include <colorspace_fragment>
}` });
  const object = new THREE.Points(g, m), size = new THREE.Vector2(); object.name = 'giant-lamps'; object.frustumCulled = false; object.renderOrder = 6; object.onBeforeRender = (r) => { px.value = r.getDrawingBufferSize(size).y / 720; };
  return { object, dispose() { object.removeFromParent(); g.dispose(); m.dispose(); } };
}

/**
 * For machines that see 150 m: beyond that she is one flat shape in the colour of the air, a little darker, behind everything else. The way paper hills stand in a theatre.
 */
export const flatUniforms = { uFlat: { value: new THREE.Color() } };
export function createFlat(shape: THREE.BufferGeometry): { readonly object: THREE.Mesh; dispose(): void } {
  const m = new THREE.ShaderMaterial({ name: 'giant-flat', uniforms: flatUniforms, depthWrite: false, fog: false, side: THREE.DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); gl_Position.z = 0.9999 * gl_Position.w; }', fragmentShader: 'uniform vec3 uFlat;\nvoid main() { gl_FragColor = vec4( uFlat, 1.0 ); }' });
  const object = new THREE.Mesh(shape, m); object.name = 'giant-flat'; object.frustumCulled = false; object.renderOrder = 11; // Right after the sky, which is painted last of all that is not to be looked through.
  return { object, dispose() { object.removeFromParent(); shape.dispose(); m.dispose(); } };
}
/** Her outline: strands and boughs as bands that are seen from every side, heaps as ragged discs in three planes. A few hundred triangles. */
export function flatShape(f: giants.Form, heaps: readonly Heap[]): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], p: giants.Knot = { x: 0, y: 0, z: 0, r: 0 };
  for (const s of f.strands) { const from = pos.length / 3; let rows = 0; for (let t = 1; t <= s.knots.length - 1; t += 1) { giants.along(s, t, p); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; pos.push(p.x + Math.sin(a) * p.r, p.y, p.z + Math.cos(a) * p.r); } if (rows++) { const b = from + (rows - 2) * 4; for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; idx.push(b + i, b + k, b + 4 + k, b + i, b + 4 + k, b + 4 + i); } } } }
  for (const h of heaps) for (let q = 0; q < 2; q++) { const m = pos.length / 3, a = q * Math.PI / 2 + h.id, N = 9; pos.push(h.x, h.y, h.z); for (let i = 0; i < N; i++) { const w = (i / N) * Math.PI * 2, r = 1.08 + 0.16 * Math.sin(i * 7.3 + h.id * 3); pos.push(h.x + Math.sin(a) * Math.cos(w) * h.r * r, h.y + Math.sin(w) * h.h * r, h.z + Math.cos(a) * Math.cos(w) * h.r * r); } for (let i = 0; i < N; i++) idx.push(m, m + 1 + i, m + 1 + (i + 1) % N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
