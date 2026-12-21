import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import { worldUniforms } from '../materials/index.ts';

/** Drifting pollen and rising embers. Motion is a pure function of time in the vertex shader: zero CPU, zero uploads. */
const VERT = /* glsl */`
attribute vec4 aMote; // phase, speed, size, ember 0/1
uniform float uTime;
varying vec4 vCol;
void main() {
  float t = uTime * aMote.y + aMote.x * 40.0, life = fract( t * 0.1 + aMote.x );
  vec3 p = position;
  float e = aMote.w;
  p.y += mix( 0.4 + sin( t * 0.7 ) * 0.35, life * 5.5, e );
  p.x += sin( t * 0.6 + aMote.x * 20.0 ) * mix( 1.1, 0.35 + life * 0.9, e ) + mix( 0.0, life * 1.4, e );
  p.z += cos( t * 0.47 + aMote.x * 33.0 ) * mix( 1.1, 0.4, e );
  vec4 mv = modelViewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp( aMote.z * projectionMatrix[1][1] * 420.0 / max( 0.5, -mv.z ), 1.0, 14.0 );
  float fade = mix( 0.35 + 0.35 * sin( t * 1.3 ), sin( 3.14159 * life ) * ( 0.7 + 0.3 * sin( t * 9.0 ) ), e );
  fade *= smoothstep( 1.0, 3.0, -mv.z ) * ( 1.0 - smoothstep( 30.0, 46.0, -mv.z ) );
  vCol = vec4( mix( vec3( 1.0, 0.93, 0.62 ), mix( vec3( 1.0, 0.72, 0.25 ), vec3( 1.0, 0.25, 0.08 ), life ), e ), fade * mix( 0.5, 1.0, e ) );
}`;
const FRAG = /* glsl */`
varying vec4 vCol;
void main() {
  vec2 q = abs( gl_PointCoord - 0.5 );
  // Diamond, not disc: matches the faceted world.
  float a = 1.0 - smoothstep( 0.32, 0.5, q.x + q.y );
  if ( a * vCol.a < 0.02 ) discard;
  gl_FragColor = vec4( vCol.rgb, a * vCol.a );
  #include <colorspace_fragment>
}`;

export interface MoteField { x: number; z: number; w: number; d: number; n: number; ember: boolean }

export function createMotes(fields: readonly MoteField[], height: (x: number, z: number) => number, rnd: Rng): THREE.Points {
  const pos: number[] = [], data: number[] = [];
  for (const f of fields) for (let i = 0; i < f.n; i++) {
    const x = f.x + (rnd() - 0.5) * f.w, z = f.z + (rnd() - 0.5) * f.d;
    pos.push(x, height(x, z) + 0.1, z);
    data.push(rnd(), 0.6 + rnd() * 0.9, (f.ember ? 0.045 : 0.032) * (0.7 + rnd() * 0.8), f.ember ? 1 : 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aMote', new THREE.Float32BufferAttribute(data, 4));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ name: 'motes', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime } }));
  p.name = 'motes';
  p.frustumCulled = false;
  p.renderOrder = 11;
  return p;
}
