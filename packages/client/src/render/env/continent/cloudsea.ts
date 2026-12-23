import * as THREE from 'three';
import type { Land } from '@frontier/shared';
import { HAZE_GLSL, worldUniforms } from '../../materials/index.ts';
import { smoothstep } from '../noise.ts';
import { lightUniforms } from './light.ts';

/**
 * Clouds that lie against the highest mountains: a lid when one stands below, a sea with islands in it
 * when one has climbed or flown above. A few sheets one over the other, torn by slow noise, thinning
 * out where the rock comes through.
 */
const LEVEL = 318, SHEETS = [-16, -6, 4, 13] as const, STEP = 80;
/** How far the clouds reach beyond the country they belong to, metres. */
const BEYOND = 900;

const VERT = /* glsl */`
attribute vec2 aRoom; // how much of the clouds is here, metres of air under them
varying vec3 vAt;
varying vec2 vRoom;
void main() {
  vec4 w = modelMatrix * vec4( position, 1.0 );
  vAt = w.xyz; vRoom = vec2( aRoom.x, aRoom.y + position.y );
  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  float d = - mv.z;
  if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); }
}`;
const FRAG = /* glsl */`
varying vec3 vAt;
varying vec2 vRoom;
uniform float uTime, uSheet, uLid;
uniform vec3 uLight, uShade, uSunDir, uSunCol, uFog;
${HAZE_GLSL}
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fbm( vec2 p ) { return n2( p ) * 0.5 + n2( p * 2.1 + 3.1 ) * 0.27 + n2( p * 4.3 - 7.0 ) * 0.15 + n2( p * 8.9 + 2.0 ) * 0.08; }
void main() {
  vec2 p = vAt.xz * 0.0042 + vec2( uTime * 0.0052, uTime * 0.0021 );
  float c = fbm( p + 0.6 * fbm( p * 0.7 + uSheet ) ), toSun = fbm( p + uSunDir.xz * 0.16 + 0.6 * fbm( p * 0.7 + uSheet ) );
  // Each sheet is a slice through the same heaps: the higher, the less is left of them.
  float a = smoothstep( 0.30 + uSheet * 0.13, 0.62 + uSheet * 0.13, c + ( vRoom.x - 0.75 ) * 0.9 ) * smoothstep( - 6.0, 34.0, vRoom.y );
  vec3 way = vAt - cameraPosition; float d = length( way );
  // Nobody flies into a wall: what is right before the eye gives way.
  a *= smoothstep( 6.0, 70.0, d ) * uLid;
  if ( a < 0.01 ) discard;
  float up = smoothstep( - 0.10, 0.14, cameraPosition.y - vAt.y > 0.0 ? 1.0 : - 1.0 ), body = clamp( 0.52 + ( c - toSun ) * 3.0 + uSheet * 0.26, 0.0, 1.0 );
  vec3 col = mix( uShade, uLight, mix( body * 0.35, body, up ) ) + uSunCol * 0.18 * body * up;
  gl_FragColor = vec4( col, a * 0.86 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) );
}`;

export interface CloudSea { readonly object: THREE.Group; update(eye: THREE.Vector3, lit: THREE.Color, shade: THREE.Color, fog: THREE.Color): void; dispose(): void }

export function createCloudSea(land: Pick<Land, 'height' | 'region'>): CloudSea {
  const object = new THREE.Group();
  object.name = 'cloudsea';
  // Where the country lies, and a wide soft border around it.
  const N = Math.floor(10240 / STEP) + 1, inside: number[] = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (land.region(-5120 + i * STEP, -5120 + j * STEP) === 'stormcrown') inside.push(i, j);
  if (!inside.length) return { object, update() { /* no such country */ }, dispose() { /* nothing */ } };
  let i0 = N, i1 = 0, j0 = N, j1 = 0; const m = Math.ceil(BEYOND / STEP);
  for (let q = 0; q < inside.length; q += 2) { i0 = Math.min(i0, inside[q]! - m); i1 = Math.max(i1, inside[q]! + m); j0 = Math.min(j0, inside[q + 1]! - m); j1 = Math.max(j1, inside[q + 1]! + m); }
  i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(N - 1, i1); j1 = Math.min(N - 1, j1);
  const w = i1 - i0 + 1, h = j1 - j0 + 1, far = new Float32Array(w * h).fill(1e6), pos = new Float32Array(w * h * 3), room = new Float32Array(w * h * 2), idx: number[] = [];
  for (let q = 0; q < inside.length; q += 2) far[(inside[q + 1]! - j0) * w + inside[q]! - i0] = 0;
  const relax = (q: number, a: number, d: number): void => { if (far[a]! + d < far[q]!) far[q] = far[a]! + d; };
  for (let j = 1; j < h; j++) for (let i = 1; i < w - 1; i++) { const q = j * w + i; relax(q, q - 1, 1); relax(q, q - w, 1); relax(q, q - w - 1, 1.41); relax(q, q - w + 1, 1.41); }
  for (let j = h - 2; j >= 0; j--) for (let i = w - 2; i > 0; i--) { const q = j * w + i; relax(q, q + 1, 1); relax(q, q + w, 1); relax(q, q + w + 1, 1.41); relax(q, q + w - 1, 1.41); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const q = j * w + i, x = -5120 + (i0 + i) * STEP, z = -5120 + (j0 + j) * STEP;
    pos.set([x, 0, z], q * 3); room[q * 2] = 1 - smoothstep(100, BEYOND, far[q]! * STEP); room[q * 2 + 1] = LEVEL - land.height(x, z);
    if (i > 0 && j > 0 && Math.max(room[q * 2]!, room[(q - 1) * 2]!, room[(q - w) * 2]!, room[(q - w - 1) * 2]!) > 0.05) idx.push(q - w - 1, q, q - w, q - w - 1, q - 1, q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRoom', new THREE.BufferAttribute(room, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const shared = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uSunDir: lightUniforms.uSunDir, uSunCol: lightUniforms.uSunCol, uLight: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uLid: { value: 1 } };
  const sheets = SHEETS.map((y, i) => {
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'continent-cloudsea', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...shared, uSheet: { value: i } } }));
    mesh.position.y = LEVEL + y; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); object.add(mesh);
    return mesh;
  });
  let above: boolean | null = null;
  return {
    object,
    update(eye, lit, shade, fog) {
      shared.uLight.value.copy(lit); shared.uShade.value.copy(shade); shared.uFog.value.copy(fog).convertLinearToSRGB();
      // The far ones first, seen from whichever side one is on.
      const up = eye.y > LEVEL;
      if (up !== above) { above = up; sheets.forEach((s, i) => { s.renderOrder = up ? 3 + i * 0.1 : 3.5 - i * 0.1; }); }
    },
    dispose() { object.removeFromParent(); g.dispose(); for (const s of sheets) (s.material as THREE.Material).dispose(); },
  };
}
