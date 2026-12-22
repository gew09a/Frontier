import * as THREE from 'three';
import { COMMON_VERT, HASH, LEGS, OUTPUT_BLENDED, effectUniforms, instanceBuffer, paintBlending } from './glsl.ts';

/**
 * Swept bands: blade trails, shock crescents, sound rings. A band lives in its own xz plane
 * (0 rad = +z, growing toward +x, like yaw) and is described by where its tail and head are, so a
 * slash is one band whose head races ahead of its tail.
 */
export const ArcStyle = {
  /** Blade trail: thin at the tail, full at the head, streaked along the motion. */
  slash: 0,
  /** Closed or even band, broken into chunks as it erodes. */
  ring: 1,
  /** Fat in the middle, pointed at both ends: the front of a shock wave. */
  crescent: 2,
} as const;
export type ArcStyleId = (typeof ArcStyle)[keyof typeof ArcStyle];

export interface Arcs {
  readonly object: THREE.Mesh;
  /** `lift` tilts the band: the outer edge rises by `lift` metres over the inner one. */
  put(x: number, y: number, z: number, q: THREE.Quaternion, radius: number, width: number, tail: number, head: number, ramp: number, stage: number, erode: number, lift: number, style: ArcStyleId, seed: number): void;
  flush(): void;
  readonly count: number;
  dispose(): void;
}

const SEGMENTS = 40;
export const ARC_TRIANGLES = SEGMENTS * 2;
const CAPACITY = 64;

const VERT = /* glsl */`
attribute vec4 iPos;
attribute vec4 iQuat;
attribute vec4 iArc;
attribute vec4 iLook;
attribute float iStyle;
varying vec2 vUv;
flat varying vec4 vShape;
flat varying float vLen;
varying vec3 vAt;
flat varying vec3 vHot;
flat varying vec3 vMid;
flat varying vec3 vLow;
#include <fog_pars_vertex>
${COMMON_VERT}
void main() {
  float u = position.x, v = position.y;
  float ang = mix( iArc.z, iArc.w, u );
  float prof = 1.0;
  if ( iStyle < 0.5 ) prof = pow( u, 0.55 ) * ( 1.0 - 0.75 * smoothstep( 0.93, 1.0, u ) );
  else if ( iStyle > 1.5 ) prof = pow( max( sin( u * 3.14159265 ), 0.0 ), 0.7 );
  float w = iArc.y * prof;
  // Crescents pull their tips back, so the front edge bulges.
  float back = iStyle > 1.5 ? ( 1.0 - prof ) * iArc.y * 0.7 : 0.0;
  float r = iArc.x - back - w * ( 1.0 - v );
  vec3 local = vec3( sin( ang ) * r, iLook.z * ( v - 0.35 ) * prof, cos( ang ) * r );
  vec3 p = qrot( iQuat, local ) + iPos.xyz;
  vUv = vec2( u, v );
  vShape = vec4( iLook.x, iLook.y, iStyle, iLook.w );
  vLen = abs( iArc.w - iArc.z ) * iArc.x;
  vHot = rampAt( iPos.w, iLook.x ); vMid = rampAt( iPos.w, iLook.x + 1.0 ); vLow = rampAt( iPos.w, iLook.x + 2.0 );
  vAt = p;
  vec4 mvPosition = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
varying vec2 vUv;
flat varying vec4 vShape;
flat varying float vLen;
varying vec3 vAt;
flat varying vec3 vHot;
flat varying vec3 vMid;
flat varying vec3 vLow;
#include <common>
#include <fog_pars_fragment>
${HASH}
${LEGS}
void main() {
  float u = vUv.x, v = vUv.y, erode = vShape.y, seed = vShape.w;
  float aaV = fwidth( v ) * 1.2;
  float a = smoothstep( 0.0, aaV, v ) * ( 1.0 - smoothstep( 1.0 - aaV, 1.0, v ) );
  // Three flat tones across the band, the hot one on the cutting edge.
  float edge = vShape.z < 0.5 ? 0.80 : 0.66;
  vec3 col = v > edge ? vHot : ( v > 0.40 ? vMid : vLow );
  float add = v > edge ? 0.35 : 0.15;
  if ( vShape.z < 0.5 ) {
    // Streaks run along the motion; the old end tears off lane by lane.
    float lane = floor( v * 7.0 );
    float n = hash1( lane + seed );
    float cut = erode * 1.35 + ( n - 0.5 ) * 0.42 * ( 0.35 + erode );
    float aa = fwidth( u ) * 1.5;
    a *= smoothstep( cut - aa, cut + aa, u );
    a *= v > 0.40 ? 1.0 : 0.8;
  } else {
    // Rings break into angular chunks instead of fading.
    float n = vnoise( vec2( u * max( vLen, 1.0 ) * 1.3 + seed, v * 1.6 + seed * 3.1 ) );
    float t = erode * 1.25 - 0.12;
    float aa = fwidth( n ) * 1.2;
    a *= smoothstep( t - aa, t + aa, n );
  }
  a *= mix( 0.1, 1.0, clearOfLegs( vAt, 0.0 ) );
  if ( a < 0.01 ) discard;
  ${OUTPUT_BLENDED}
}`;

export function createArcs(): Arcs {
  const geo = new THREE.InstancedBufferGeometry();
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    pos.push(i / SEGMENTS, 0, 0, i / SEGMENTS, 1, 0);
    if (i < SEGMENTS) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const buf = instanceBuffer(geo, CAPACITY, [['iPos', 4], ['iQuat', 4], ['iArc', 4], ['iLook', 4], ['iStyle', 1]]);
  const mat = paintBlending(new THREE.ShaderMaterial({ name: 'vfx-arc', vertexShader: VERT, fragmentShader: FRAG, uniforms: effectUniforms(), fog: true, side: THREE.DoubleSide }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'vfx-arcs';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  mesh.renderOrder = 6;
  let drawn = 0;
  return {
    object: mesh,
    put(x, y, z, q, radius, width, tail, head, ramp, stage, erode, lift, style, seed) {
      const o = buf.next();
      if (o < 0) return;
      const d = buf.data;
      d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = ramp;
      d[o + 4] = q.x; d[o + 5] = q.y; d[o + 6] = q.z; d[o + 7] = q.w;
      d[o + 8] = radius; d[o + 9] = width; d[o + 10] = tail; d[o + 11] = head;
      d[o + 12] = stage; d[o + 13] = erode; d[o + 14] = lift; d[o + 15] = seed;
      d[o + 16] = style;
    },
    flush() { drawn = buf.count; buf.flush(mesh); },
    get count() { return drawn; },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}
