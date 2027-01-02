import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { FOREST_SPOTS } from '@frontier/shared/frontline';
import { lightUniforms } from '../../../env/continent/light.ts';
import { dice } from '../../../env/giants/skin.ts';
import { GAPS_MOST, giantShade, HAZE_GLSL, worldUniforms } from '../../../materials/index.ts';
import { BEAMS } from './roofLaid.ts';

/**
 * The light under the crowns. Leaves keep the sun off the ground, and where they part it comes down: in the clearings, over the river, and at a few places out of the leaves themselves as a shaft as wide as a house, soft to all sides and no brighter than the air. What is in the shade and
 * what is not says the same uniform that darkens the ground under a giant of the first world (materials/toon.ts, `uGiant`), only that here its middle goes with the player; the spots themselves stay where they are all day.
 */
/** So high over the ground the leaves are that keep the light off, and so far round the player it is reckoned. */
const ROOF_M = 170, ROUND_M = 950;
/** Where the sun comes down: worked out once, with the land (scripts/worldgen/forest-light.ts). */
interface Spot { readonly x: number; readonly z: number; readonly y: number; readonly r: number }
const spot = ([x, z, y, r]: readonly [number, number, number, number]): Spot => ({ x, z, y, r }), CLEAR: readonly Spot[] = FOREST_SPOTS.map(spot), /** Here `y` is the height of the leaves it comes out of (scripts/worldgen/forest-roof.ts). */ OUT_OF: readonly Spot[] = BEAMS.map(([x, y, z, r]) => ({ x, y, z, r }));
/** So many shafts are there at a time, and so far off the last of them fades. */
const SHAFTS = 4, SHAFT_M = 480;
const SQUEEZE = /* glsl */`
// Beyond 300 m depth is squeezed as everywhere in the world (toon.ts).
void squeeze( float d ) { if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }
float hash1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float soft1( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash1( i ), hash1( i + vec2( 1, 0 ) ), f.x ), mix( hash1( i + vec2( 0, 1 ) ), hash1( i + vec2( 1, 1 ) ), f.x ), f.y ); }`;
const quads = (n: number, tall: number): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(), pos: number[] = [], idx: number[] = []; for (let i = 0; i <= tall; i++) { pos.push(-1, i / tall, 0, 1, i / tall, 0); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = n; return g; };
interface Shafts { readonly mesh: THREE.Mesh; readonly from: THREE.InstancedBufferAttribute; readonly to: THREE.InstancedBufferAttribute; readonly uMuch: { value: number } }
function shafts(): Shafts {
  const g = quads(SHAFTS, 8), from = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 4), 4), to = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 4), 4), uMuch = { value: 0 }; g.setAttribute('aFrom', from); g.setAttribute('aTo', to);
  const u = { uMuch, uTime: worldUniforms.uTime, uSunCol: lightUniforms.uSunCol, uSkyLow: lightUniforms.uSkyLow };
  const m = new THREE.ShaderMaterial({ name: 'forest-shafts', uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, vertexShader: /* glsl */`
attribute vec4 aFrom, aTo; varying vec4 vP; ${SQUEEZE}
void main() {
  float t = position.y; vec3 dir = normalize( aFrom.xyz - aTo.xyz ), c = mix( aTo.xyz, aFrom.xyz, t ), way = cameraPosition - c, side = normalize( cross( dir, way ) + vec3( 1e-4 ) ); float off = length( cross( way, dir ) ), far = length( way.xz );
  // Standing in one there is nothing to see but light on the ground; and far off they are haze.
  float seen = smoothstep( aFrom.w * 0.9, aFrom.w * 3.2, off ) * ( 1.0 - smoothstep( ${(SHAFT_M * 0.6).toFixed(1)}, ${SHAFT_M.toFixed(1)}, far ) );
  c += side * position.x * aFrom.w * mix( 1.9, 1.0, t ); vP = vec4( position.x, t, seen, aTo.w ); vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z ); if ( seen < 0.01 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
}`, fragmentShader: /* glsl */`
varying vec4 vP; uniform vec3 uSunCol, uSkyLow; uniform float uMuch, uTime; ${SQUEEZE.slice(SQUEEZE.indexOf('float hash1'))}
void main() {
  // Nowhere an edge: across it swells and sinks, at the top it begins far down in the leaves, and before it reaches the ground it has gone into the air over it.
  float x = vP.x, soft = exp( - 5.5 * x * x ) * ( 1.0 - x * x ), bands = 0.62 + 0.56 * soft1( vec2( x * 2.3 + vP.w * 9.0 + uTime * 0.015, vP.y * 0.5 + vP.w ) ), a = soft * bands * smoothstep( 0.0, 0.34, vP.y ) * smoothstep( 0.94, 0.50, vP.y ) * vP.z * uMuch; if ( a < 0.003 ) discard;
  // Laid over what is behind it, not added to it: leaves in the sun stay leaves.
  gl_FragColor = vec4( uSunCol * 0.52 + uSkyLow * 0.24, a );
#include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'shafts of the forest'; mesh.frustumCulled = false; mesh.renderOrder = 4.2; return { mesh, from, to, uMuch };
}
/** Banks of mist over the water and in the hollows: soft pictures that face the lens. */
function mist(list: readonly { x: number; y: number; z: number; wide: number; high: number }[]): { mesh: THREE.Mesh; u: { uMuch: { value: number } } } {
  const g = quads(list.length, 1); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => [b.x, b.y, b.z, b.wide])), 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b, i) => [b.high, i * 3.71])), 2));
  const u = { uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uTime: worldUniforms.uTime, uMuch: { value: 0 }, uSunCol: lightUniforms.uSunCol, uSkyLow: lightUniforms.uSkyLow, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };
  const m = new THREE.ShaderMaterial({ name: 'forest-mist', uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, vertexShader: /* glsl */`
attribute vec4 aAt; attribute vec2 aHow; varying vec4 vP; varying vec3 vWay; ${SQUEEZE}
void main() { vec3 c = aAt.xyz, way = c - cameraPosition, side = normalize( vec3( - way.z, 0.0, way.x ) ); float far = length( way ), seen = smoothstep( aAt.w * 0.35, aAt.w * 1.5, far ) * ( 1.0 - smoothstep( 700.0, 1100.0, far ) ); c += side * position.x * aAt.w + vec3( 0.0, ( position.y - 0.3 ) * aHow.x, 0.0 );
  vP = vec4( position.x, position.y * 2.0 - 1.0, seen, aHow.y ); vWay = c - cameraPosition; vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z ); if ( seen < 0.01 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`, fragmentShader: /* glsl */`
varying vec4 vP; varying vec3 vWay; uniform vec3 uSunCol, uSkyLow, fogColor; uniform float uMuch, uTime; ${HAZE_GLSL} ${SQUEEZE.slice(SQUEEZE.indexOf('float hash1'))}
void main() { vec2 q = vP.xy * vec2( 2.4, 1.2 ) + vec2( vP.w + uTime * 0.008, vP.w ); float d = 1.0 - smoothstep( 0.1, 1.0, length( vP.xy ) ), n = soft1( q ) * 0.55 + soft1( q * 2.2 + 3.1 ) * 0.3 + soft1( q * 4.6 + 7.7 ) * 0.15, a = d * smoothstep( 0.2, 0.75, n + d * 0.25 ) * vP.z * uMuch; if ( a < 0.004 ) discard;
  gl_FragColor = vec4( mix( uSunCol * 0.30 + uSkyLow * 0.62, hazeColour( fogColor, vWay ), hazeOf( vWay, cameraPosition.y ) * 0.7 ), a );
#include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'mist of the forest'; mesh.frustumCulled = false; mesh.renderOrder = 4.1; return { mesh, u };
}

export interface ForestLight { readonly object: THREE.Group; update(x: number, z: number, here: boolean, dt: number): void; dispose(): void }
export function createForestLight(): ForestLight {
  const object = new THREE.Group(), rays = shafts(); object.name = 'light of the forest';
  const low = CLEAR.filter((s) => s.y < 90).slice(0, 26), banks = mist(low.map((s, i) => ({ x: s.x + 30 * (dice(i) - 0.5), y: s.y + 7, z: s.z + 30 * (dice(i * 3) - 0.5), wide: 46 + 0.35 * s.r, high: 24 + 14 * dice(i * 5) }))); object.add(rays.mesh, banks.mesh);
  let much = 0, eyeX = Infinity, eyeZ = Infinity, ground = 0, chosen: Spot[] = [], beams: Spot[] = [], slantX = 9, slantZ = 9; const { uGiant, uGiantSun, uGaps } = giantShade, near = (l: readonly Spot[], x: number, z: number, n: number): Spot[] => l.map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) - s.r })).sort((a, b) => a.d - b.d).slice(0, n).map((q) => q.s);
  return {
    object,
    update(x, z, here, dt) {
      much = Math.min(1, Math.max(0, much + (here ? dt : -dt) / 2.5)); object.visible = much > 0.01; uGiant.value.w = object.visible ? 1 : 0; if (!object.visible) return;
      if (Math.hypot(x - eyeX, z - eyeZ) > 8) { eyeX = x; eyeZ = z; beams = near(OUT_OF, x, z, SHAFTS); chosen = near(CLEAR, x, z, GAPS_MOST - 4); slantX = 9; }
      ground += (contHeight(x, z) - ground) * (Math.abs(contHeight(x, z) - ground) > 60 ? 1 : Math.min(1, dt)); const sun = lightUniforms.uSunDir.value, s = Math.max(0.62, sun.y), sx = sun.x / s, sz = sun.z / s, roof = ground + ROOF_M, day = 1 - lightUniforms.uNight.value;
      uGiant.value.set(eyeX, eyeZ, ROUND_M * (0.3 + 0.7 * much), 1); uGiantSun.value.set(sx, sz, roof, ground - 30);
      for (let i = 0; i < GAPS_MOST; i++) { const b = beams[i - GAPS_MOST + 4]; if (b) { uGaps.value[i]!.set(b.x - eyeX + sx * (roof - b.y), b.z - eyeZ + sz * (roof - b.y), b.r * 1.25); continue; } const g = chosen[i]; if (g) uGaps.value[i]!.set(g.x - eyeX + sx * (roof - g.y), g.z - eyeZ + sz * (roof - g.y), g.r); else uGaps.value[i]!.set(0, 0, 0.001); }
      // Where each of them comes down goes with the sun.
      if (Math.hypot(sx - slantX, sz - slantZ) > 0.004) { slantX = sx; slantZ = sz; for (let i = 0; i < SHAFTS; i++) { const b = beams[i]; if (!b) { rays.from.setXYZW(i, 0, 0, 0, 0); continue; } let y = contHeight(b.x, b.z); for (let k = 0; k < 2; k++) y = contHeight(b.x - sx * (b.y - y), b.z - sz * (b.y - y)); rays.from.setXYZW(i, b.x, b.y, b.z, b.r); rays.to.setXYZW(i, b.x - sx * (b.y - y), y, b.z - sz * (b.y - y), dice(b.x) * 7); } rays.from.needsUpdate = rays.to.needsUpdate = true; }
      rays.uMuch.value = 0.42 * much * day * Math.min(1, Math.max(0, (sun.y - 0.1) * 5)); banks.u.uMuch.value = 0.30 * much * (0.35 + 0.65 * day);
    },
    dispose() { uGiant.value.w = 0; object.removeFromParent(); object.traverse((m) => { if (m instanceof THREE.Mesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); },
  };
}
