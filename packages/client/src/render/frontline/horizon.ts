import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { lightUniforms } from '../env/continent/light.ts';
import type { Marvel } from '../env/continent/marvels.ts';
import { propGeometry } from '../env/kit/prop.ts';
import { PLAIN } from '../graphics.ts';
import { createWorldMaterial, worldUniforms } from '../materials/index.ts';
import { mountain } from './templeKit.ts';

/**
 * What one sees of the places of the Vhar from the next country: smoke by day, and by night the red under it. Close by, smoke and light are those of the things themselves
 * (puffs.ts, lamps.ts); here one draw call has all there is, and the card moves it. And beyond the distance at which anything built is drawn, the temple stands there still.
 */
export interface Pyre { readonly id: string; readonly x: number; readonly y: number; readonly z: number; readonly size: PyreSize }
export type PyreSize = 'temple' | 'warcamp' | 'works' | 'village' | 'post' | 'ours';
/** How high the smoke goes up, how wide it is where it begins, how black; how large the fire looks; from where on it is this one's smoke and no longer that of the things. */
const LOOKS: Readonly<Record<PyreSize, { high: number; wide: number; soot: number; fire: number; from: number }>> = { temple: { high: 420, wide: 15, soot: 1, fire: 26, from: 560 }, warcamp: { high: 300, wide: 11, soot: 0.95, fire: 15, from: 240 }, works: { high: 200, wide: 7.5, soot: 0.9, fire: 8, from: 170 }, village: { high: 170, wide: 6, soot: 0.8, fire: 8, from: 150 }, post: { high: 150, wide: 5, soot: 0.85, fire: 8, from: 120 }, /** A campfire of our own men. */ ours: { high: 75, wide: 2.8, soot: 0.12, fire: 5, from: 120 } };
const PUFFS = 26;
const VERT = /* glsl */`
attribute vec3 iAt; attribute vec4 iLook; attribute vec4 iWhat; // high, wide, soot, from | which of its column, phase, fire, seed
uniform float uTime, uNight; varying vec2 vP; varying vec4 vC; varying vec2 vMore;
void main() {
  float fire = iWhat.z, k = fract( iWhat.x + uTime / ( 26.0 + iLook.x * 0.22 ) ), d = length( iAt - cameraPosition ), seed = iWhat.w; vP = position.xy;
  vec3 p = iAt; float size, a;
  if ( fire > 0.0 ) { size = max( fire * ( 0.94 + 0.06 * sin( uTime * 6.0 + seed * 9.0 ) * sin( uTime * 3.7 ) ), d * 0.011 ); a = smoothstep( 90.0, 400.0, d ) * ( 0.10 + 0.90 * uNight ); }
  else {
    p.y += iLook.x * pow( k, 0.92 ); float drift = iLook.x * 0.55 * pow( k, 1.5 ); p.xz += vec2( 0.93, 0.36 ) * drift + iLook.y * vec2( sin( seed * 40.0 + uTime * 0.13 ), cos( seed * 23.0 + uTime * 0.11 ) ) * ( 0.25 + 1.1 * k );
    size = iLook.y * ( 0.75 + 5.4 * k ); a = smoothstep( 0.0, 0.05, k ) * pow( 1.0 - k, 0.85 ) * smoothstep( iLook.w, iLook.w * 1.6, d ) * 0.74;
  }
  vC = vec4( iLook.z, k, fire, seed ); vMore = vec2( a, d ); vec4 mv = viewMatrix * vec4( p, 1.0 ); mv.xy += position.xy * size; if ( fire > 0.0 ) mv.z += min( size, d * 0.3 );
  gl_Position = projectionMatrix * mv; float z = - mv.z;
  // As everything on this land that lies further off than that (toon.ts): or it would lie behind the hills it stands before.
  if ( z > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( z / 300.0 ) / 4.1 ) ); }
  if ( a < 0.004 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 );
}`;
const FRAG = /* glsl */`
varying vec2 vP; varying vec4 vC; varying vec2 vMore; uniform float uTime, uNight; uniform vec3 uSkyLow;
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
void main() {
  float r = length( vP ); if ( r > 1.0 ) discard; float add = 0.0;
  if ( vC.z > 0.0 ) { float g = 1.0 - r; add = 1.0; gl_FragColor = vec4( mix( vec3( 0.95, 0.20, 0.045 ), vec3( 1.0, 0.72, 0.34 ), smoothstep( 0.72, 0.95, g ) ), ( g * g * 0.34 + smoothstep( 0.80, 0.94, g ) * 0.8 ) * vMore.x ); }
  else {
    vec2 q = vP * 1.5 + vC.w * 61.7; float k = n2( q ) * 0.62 + n2( q * 2.3 + 5.0 ) * 0.38, a = smoothstep( 0.02, 0.75, 1.0 - r + ( k - 0.5 ) * 0.9 ) * smoothstep( 1.0, 0.75, r );
    vec3 day = mix( vec3( 0.50, 0.47, 0.46 ), vec3( 0.085, 0.07, 0.075 ), vC.x ) * ( 0.8 + 0.5 * smoothstep( -0.5, 0.9, vP.y + ( k - 0.5 ) ) ), night = day * 0.10 + vec3( 0.42, 0.085, 0.02 ) * exp( - vC.y * 9.0 ) * ( 0.6 + 0.4 * smoothstep( 0.4, -0.8, vP.y ) );
    gl_FragColor = vec4( mix( mix( day, night, uNight ), uSkyLow, ( 1.0 - exp( - vMore.y / 3400.0 ) ) * 0.8 ), a * vMore.x );
  }
#include <tonemapping_fragment>
#include <colorspace_fragment>
  // Smoke covers, light only adds: both in one go.
  gl_FragColor = vec4( gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * ( 1.0 - add ) );
}`;
/** Where the last of what is built is drawn (env/continent/built.ts), less a little. */
const BEYOND_M = 1620;

export interface Horizon extends Marvel { set(list: readonly Pyre[], temples: readonly { x: number; y: number; z: number; yaw: number }[]): void }
export function createHorizon(): Horizon {
  const object = new THREE.Group(); object.name = 'horizon'; let was = ''; const quads = new THREE.InstancedBufferGeometry(); quads.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); quads.setIndex([0, 1, 2, 2, 1, 3]); quads.instanceCount = 0;
  const smoke = new THREE.ShaderMaterial({ name: 'horizon', uniforms: { uTime: worldUniforms.uTime, uNight: lightUniforms.uNight, uSkyLow: lightUniforms.uSkyLow }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), air = new THREE.Mesh(quads, smoke); air.frustumCulled = false; air.renderOrder = 9; air.name = 'horizon smoke'; air.visible = false; if (!PLAIN) object.add(air);
  let stone: THREE.Material | null = null, shape: THREE.BufferGeometry | null = null; const far: THREE.Mesh[] = [];
  const temple = (): THREE.Mesh => {
    shape ??= propGeometry(mountain('vhar_temple', false, 1)); stone ??= createWorldMaterial({ key: 'far-temple', patch: (s) => { s.fragmentShader = s.fragmentShader.replace('void main() {', `void main() {\nif ( length( vViewPosition ) < ${BEYOND_M.toFixed(1)} ) discard;`); } });
    const m = new THREE.Mesh(shape, stone), all = shape.index!.count; m.name = 'far temple'; m.onBeforeRender = (_r, _s, camera) => { shape!.setDrawRange(0, camera.position.distanceTo(m.position) > BEYOND_M - 60 ? all : 0); }; return m;
  };
  return {
    id: 'horizon', object,
    set(list, temples) {
      const word = JSON.stringify([list, temples]); if (word === was) return; was = word; const n = list.length * (PUFFS + 1), at = new Float32Array(n * 3), look = new Float32Array(n * 4), what = new Float32Array(n * 4); let i = 0;
      for (const p of list) { const l = LOOKS[p.size], r = mulberry32(Math.round(p.x * 3 + p.z)); for (let k = 0; k <= PUFFS; k++, i++) { at.set([p.x, p.y, p.z], i * 3); look.set([l.high, l.wide, l.soot, l.from], i * 4); what.set([k / PUFFS, 0, k === PUFFS ? l.fire : 0, r()], i * 4); } }
      quads.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 3)); quads.setAttribute('iLook', new THREE.InstancedBufferAttribute(look, 4)); quads.setAttribute('iWhat', new THREE.InstancedBufferAttribute(what, 4)); quads.instanceCount = n; air.visible = n > 0;
      while (far.length < temples.length) { const m = temple(); far.push(m); object.add(m); } while (far.length > temples.length) far.pop()!.removeFromParent();
      temples.forEach((t, k) => { far[k]!.position.set(t.x, t.y, t.z); far[k]!.rotation.y = t.yaw; far[k]!.updateMatrixWorld(true); });
    },
    dispose() { quads.dispose(); smoke.dispose(); shape?.dispose(); stone?.dispose(); },
  };
}
