import * as THREE from 'three';
import type { Land } from '@frontier/shared';
import { HAZE_GLSL, worldUniforms } from '../../materials/index.ts';
import { smoothstep } from '../noise.ts';
import { lightUniforms } from './light.ts';
import { heightFor } from './planting.ts';

/**
 * Clouds that lie against the highest mountains: a lid when one stands below, a sea with islands in it
 * when one has climbed or flown above. A surface of heaps with the sun on one side of them and blue
 * shade in the creases, thinning out where rock comes through and toward the edge, and a torn veil over it.
 */
const LEVEL = 312, STEP = 40;
/** How high the heaps stand over the troughs, metres, and how far the clouds reach beyond the country they belong to. */
const SWELL = 46, BEYOND = 900, /** From so far outside of it the clouds are drawn with a quarter of the corners. */ PLAIN_M = 2200;

const NOISE = /* glsl */`
uniform float uTime;
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
// Round on top, sharp where two heaps meet.
float lump( vec2 p ) { float v = abs( n2( p ) * 2.0 - 1.0 ); return v * ( 2.0 - v ); }
vec2 drift( vec2 w ) { return w + vec2( uTime * 1.3, uTime * 0.5 ); }
float broad( vec2 w ) { vec2 p = drift( w ); p += 60.0 * vec2( n2( p / 310.0 + 3.0 ), n2( p / 310.0 + 9.0 ) ); return lump( p / 330.0 ) * 0.58 + lump( p / 150.0 + 7.3 ) * 0.42; }
`;
const VERT = /* glsl */`
attribute vec2 aRoom; // how much of the clouds is here, metres of air under them
varying vec3 vAt;
varying vec2 vRoom;
varying float vHeap;
varying vec2 vLean;
${NOISE}
void main() {
  vec4 w = modelMatrix * vec4( position, 1.0 );
  float tall = ${SWELL.toFixed(1)} * smoothstep( 0.1, 0.8, aRoom.x );
  vHeap = broad( w.xz );
  vLean = ( vec2( broad( w.xz + vec2( 30.0, 0.0 ) ), broad( w.xz + vec2( 0.0, 30.0 ) ) ) - vHeap ) * tall / 30.0;
  w.y += ( vHeap - 0.45 ) * tall;
  vAt = w.xyz; vRoom = vec2( aRoom.x, aRoom.y + w.y - ${LEVEL.toFixed(1)} );
  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  float d = - mv.z;
  if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); }
}`;
const FRAG = /* glsl */`
varying vec3 vAt;
varying vec2 vRoom;
varying float vHeap;
varying vec2 vLean;
uniform vec3 uLight, uShade, uSunDir, uSunCol, uFog;
uniform float uVeil;
${HAZE_GLSL}
${NOISE}
// far: 1 near by, 0 where small lumps would only flicker.
float fine( vec2 w, float far ) { vec2 p = drift( w ) + 14.0 * vec2( n2( w / 60.0 ), n2( w / 60.0 + 5.0 ) ); return lump( p / 62.0 + 2.1 ) * 9.0 * ( 0.35 + 0.65 * far ) + lump( p / 27.0 + 4.4 ) * 4.2 * far + lump( p / 11.0 ) * 1.6 * far * far; }
void main() {
  vec3 way = vAt - cameraPosition; float d = length( way );
  // Whoever is about to enter sees them give way, not end in a wall.
  float near_ = smoothstep( 8.0, 90.0, d ), sharp = 1.0 - smoothstep( 500.0, 2600.0, d );
  #ifdef VEIL
    float torn = n2( drift( vAt.xz ) / 210.0 + 40.0 ) * 0.6 + n2( drift( vAt.xz ) / 80.0 + 11.0 ) * 0.28 + n2( drift( vAt.xz ) / 31.0 ) * 0.12;
    float a = smoothstep( 0.52, 0.86, torn ) * 0.5 * near_ * smoothstep( 0.25, 0.8, vRoom.x ) * smoothstep( 0.0, 30.0, vRoom.y );
    if ( a < 0.01 ) discard;
    vec3 col = mix( uShade, uLight, 0.86 );
  #else
    float f0 = fine( vAt.xz, sharp ), e = 5.0 + 9.0 * ( 1.0 - sharp );
    vec2 g = vec2( fine( vAt.xz + vec2( e, 0.0 ), sharp ) - f0, fine( vAt.xz + vec2( 0.0, e ), sharp ) - f0 ) / e;
    vec3 n = normalize( vec3( - vLean.x - g.x, 1.0, - vLean.y - g.y ) );
    // Around the rock and at the edge they come apart in rags.
    float rag = vHeap * 0.5 + f0 / 30.0, a = smoothstep( 0.10, 0.42, vRoom.x * 1.15 - 0.55 + rag ) * smoothstep( - 3.0, 26.0, vRoom.y + ( rag - 0.5 ) * 26.0 ) * near_;
    if ( a < 0.01 ) discard;
    float lit = clamp( dot( n, uSunDir ) * 0.72 + 0.28, 0.0, 1.0 ), deep = smoothstep( 0.05, 0.62, vHeap + f0 * 0.018 );
    vec3 col = mix( uShade * 0.92, uLight * 0.97, clamp( lit * 1.05 + 0.02, 0.0, 1.0 ) * mix( 0.45, 1.0, deep ) ) + uSunCol * 0.20 * lit * lit * deep;
    // The light comes through where they are thin and stand against it.
    col += uSunCol * 0.35 * pow( max( dot( way / d, uSunDir ), 0.0 ), 5.0 ) * ( 1.0 - deep * 0.5 );
    // From below they are a dark ceiling; from some way off, a white collar round the mountain.
    if ( ! gl_FrontFacing ) col = mix( mix( uShade, uLight, 0.55 + 0.3 * deep ), mix( uShade * 0.8, uShade * 1.25, deep ), smoothstep( 0.10, 0.45, abs( way.y ) / d ) );
  #endif
  gl_FragColor = vec4( col, a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) );
}`;

export interface CloudSea { readonly object: THREE.Group; /** 0..1: how deep in the clouds the eye is. */ readonly within: number; /** How thick they lie over a place, 0..1. */ over(x: number, z: number): number; update(eye: THREE.Vector3, lit: THREE.Color, shade: THREE.Color, fog: THREE.Color): void; dispose(): void }

export function createCloudSea(land: Pick<Land, 'height' | 'region' | 'sampleGrid'>): CloudSea {
  const object = new THREE.Group();
  object.name = 'cloudsea';
  // Where the country lies, and a wide soft border around it.
  const N = Math.floor(10240 / STEP) + 1, inside: number[] = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (land.region(-5120 + i * STEP, -5120 + j * STEP) === 'stormcrown') inside.push(i, j);
  if (!inside.length) return { object, within: 0, over: () => 0, update() { /* no such country */ }, dispose() { /* nothing */ } };
  let i0 = N, i1 = 0, j0 = N, j1 = 0; const m = Math.ceil(BEYOND / STEP);
  for (let q = 0; q < inside.length; q += 2) { i0 = Math.min(i0, inside[q]! - m); i1 = Math.max(i1, inside[q]! + m); j0 = Math.min(j0, inside[q + 1]! - m); j1 = Math.max(j1, inside[q + 1]! + m); }
  i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(N - 1, i1); j1 = Math.min(N - 1, j1);
  const w = i1 - i0 + 1, h = j1 - j0 + 1, far = new Float32Array(w * h).fill(1e6), pos = new Float32Array(w * h * 3), room = new Float32Array(w * h * 2), idx: number[] = [], plain: number[] = [];
  for (let q = 0; q < inside.length; q += 2) far[(inside[q + 1]! - j0) * w + inside[q]! - i0] = 0;
  const relax = (q: number, a: number, d: number): void => { if (far[a]! + d < far[q]!) far[q] = far[a]! + d; };
  for (let j = 1; j < h; j++) for (let i = 1; i < w - 1; i++) { const q = j * w + i; relax(q, q - 1, 1); relax(q, q - w, 1); relax(q, q - w - 1, 1.41); relax(q, q - w + 1, 1.41); }
  for (let j = h - 2; j >= 0; j--) for (let i = w - 2; i > 0; i--) { const q = j * w + i; relax(q, q + 1, 1); relax(q, q + w, 1); relax(q, q + w + 1, 1.41); relax(q, q + w - 1, 1.41); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const q = j * w + i, x = -5120 + (i0 + i) * STEP, z = -5120 + (j0 + j) * STEP;
    pos.set([x, 0, z], q * 3); room[q * 2] = 1 - smoothstep(100, BEYOND, far[q]! * STEP); room[q * 2 + 1] = LEVEL - heightFor(land, x, z);
    if (i > 0 && j > 0 && Math.max(room[q * 2]!, room[(q - 1) * 2]!, room[(q - w) * 2]!, room[(q - w - 1) * 2]!) > 0.05) idx.push(q - w - 1, q, q - w, q - w - 1, q - 1, q);
    // From another country one heap is as large as a thumbnail: every second corner will do.
    if (i > 1 && j > 1 && !(i & 1) && !(j & 1) && Math.max(room[q * 2]!, room[(q - 2) * 2]!, room[(q - w * 2) * 2]!, room[(q - w * 2 - 2) * 2]!) > 0.05) plain.push(q - w * 2 - 2, q, q - w * 2, q - w * 2 - 2, q - 2, q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRoom', new THREE.BufferAttribute(room, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const far_ = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) far_.setAttribute(k, a); far_.setIndex(plain); far_.boundingSphere = g.boundingSphere; const box = new THREE.Box2(new THREE.Vector2(-5120 + i0 * STEP + BEYOND, -5120 + j0 * STEP + BEYOND), new THREE.Vector2(-5120 + i1 * STEP - BEYOND, -5120 + j1 * STEP - BEYOND)), at = new THREE.Vector2();
  const shared = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uSunDir: lightUniforms.uSunDir, uSunCol: lightUniforms.uSunCol, uLight: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uFog: { value: new THREE.Color() } };
  const sheets = [0, 1].map((veil) => {
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'continent-cloudsea', vertexShader: VERT, fragmentShader: FRAG, defines: veil ? { VEIL: 1 } : {}, transparent: true, depthWrite: !veil, side: THREE.DoubleSide, uniforms: shared }));
    mesh.position.y = LEVEL + veil * 34; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); object.add(mesh);
    return mesh;
  });
  let above: boolean | null = null, within = 0;
  return {
    object,
    get within() { return within; },
    over(x, z) { const ci = Math.round((x + 5120) / STEP) - i0, cj = Math.round((z + 5120) / STEP) - j0; return ci < 0 || cj < 0 || ci >= w || cj >= h ? 0 : smoothstep(0.02, 0.2, room[(cj * w + ci) * 2]!); },
    update(eye, lit, shade, fog) {
      shared.uLight.value.copy(lit); shared.uShade.value.copy(shade); shared.uFog.value.copy(fog).convertLinearToSRGB();
      { const shown = box.distanceToPoint(at.set(eye.x, eye.z)) > PLAIN_M ? far_ : g; if (sheets[0]!.geometry !== shown) for (const s of sheets) s.geometry = shown; }
      // The far one first, seen from whichever side one is on.
      const up = eye.y > LEVEL + 20;
      if (up !== above) { above = up; sheets.forEach((s, i) => { s.renderOrder = up ? 3 + i * 0.1 : 3.5 - i * 0.1; }); }
      const ci = Math.round((eye.x + 5120) / STEP) - i0, cj = Math.round((eye.z + 5120) / STEP) - j0, q = cj * w + ci;
      within = ci < 0 || cj < 0 || ci >= w || cj >= h ? 0 : smoothstep(0.3, 0.8, room[q * 2]!) * smoothstep(4, 40, room[q * 2 + 1]!) * (1 - smoothstep(14, 40, Math.abs(eye.y - LEVEL)));
    },
    dispose() { object.removeFromParent(); g.dispose(); far_.dispose(); for (const s of sheets) (s.material as THREE.Material).dispose(); },
  };
}
