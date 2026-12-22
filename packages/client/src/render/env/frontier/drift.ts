import * as THREE from 'three';
import { frontierHeight, type Rng } from '@frontier/shared';
import { worldUniforms } from '../../materials/index.ts';

/** Pollen in the south, embers in the north, always around the player. Same wrapping trick as the grass. */
const VERT = /* glsl */`
attribute vec4 aMote; // phase, speed, size, -
uniform float uTime;
uniform vec3 uFocusY;
uniform float uSiege;
varying vec4 vCol;
float ashOf( vec2 p ) { float w = sin( p.x * 0.045 + 0.9 ) * 14.0 + sin( p.x * 0.013 - p.y * 0.02 ) * 12.0; return 1.0 - smoothstep( -95.0, 5.0, p.y + w ); }
void main() {
  const float TILE = 56.0;
  vec3 b = position;
  b.xz += floor( ( uFocusY.xz - b.xz ) / TILE + 0.5 ) * TILE;
  float e = step( aMote.w, max( smoothstep( 0.35, 0.8, ashOf( b.xz ) ), uSiege * 0.55 ) ), fall = ( 1.0 - e ) * step( aMote.w, uSiege * 1.6 ), t = uTime * aMote.y + aMote.x * 40.0, life = fract( t * 0.1 + aMote.x );
  vec3 p = vec3( b.x, uFocusY.y, b.z );
  p.y += mix( 0.6 + b.y + sin( t * 0.7 ) * 0.4, -0.4 + life * 6.5, e );
  // Burnt flakes come down where pollen used to hang.
  p.y = mix( p.y, uFocusY.y + 7.0 * ( 1.0 - life ), fall );
  p.x += life * 2.2 * fall;
  p.x += sin( t * 0.6 + aMote.x * 20.0 ) * mix( 1.1, 0.4 + life, e ) + life * 1.8 * e;
  p.z += cos( t * 0.47 + aMote.x * 33.0 ) * mix( 1.1, 0.4, e );
  vec4 mv = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp( aMote.z * projectionMatrix[1][1] * 420.0 / max( 0.5, -mv.z ), 1.0, 13.0 );
  float fade = mix( 0.3 + 0.3 * sin( t * 1.3 ), sin( 3.14159 * life ) * ( 0.75 + 0.25 * sin( t * 9.0 ) ), e );
  fade *= smoothstep( 1.0, 3.0, -mv.z ) * ( 1.0 - smoothstep( 20.0, 27.0, distance( b.xz, uFocusY.xz ) ) );
  vCol = vec4( mix( mix( vec3( 1.0, 0.93, 0.62 ), vec3( 0.55, 0.47, 0.46 ), fall ), mix( vec3( 1.0, 0.72, 0.25 ), vec3( 1.0, 0.25, 0.08 ), life ), e ), fade * mix( 0.45, 1.0, e ) );
}`;
const FRAG = /* glsl */`
varying vec4 vCol;
void main() {
  vec2 q = abs( gl_PointCoord - 0.5 );
  float a = 1.0 - smoothstep( 0.32, 0.5, q.x + q.y );
  if ( a * vCol.a < 0.02 ) discard;
  gl_FragColor = vec4( vCol.rgb, a * vCol.a );
  #include <colorspace_fragment>
}`;

export interface Drift { readonly mesh: THREE.Points; update(x: number, z: number, siege: number): void; dispose(): void }

export function createDrift(rnd: Rng, count = 230): Drift {
  const pos = new Float32Array(count * 3), mote = new Float32Array(count * 4), focus = { value: new THREE.Vector3() }, siegeU = { value: 0 };
  for (let i = 0; i < count; i++) {
    pos.set([(rnd() - 0.5) * 56, rnd() * 2.6, (rnd() - 0.5) * 56], i * 3);
    mote.set([rnd(), 0.6 + rnd() * 0.9, 0.032 * (0.8 + rnd() * 0.9), rnd()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aMote', new THREE.BufferAttribute(mote, 4));
  const mat = new THREE.ShaderMaterial({ name: 'drift', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime, uFocusY: focus, uSiege: siegeU } });
  const mesh = new THREE.Points(g, mat);
  mesh.name = 'drift'; mesh.frustumCulled = false; mesh.renderOrder = 11;
  return { mesh, update(x, z, siege) { siegeU.value += (siege - siegeU.value) * 0.02; focus.value.set(x, frontierHeight(x, z), z); }, dispose() { g.dispose(); mat.dispose(); } };
}
